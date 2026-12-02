import request from 'supertest';
import app from '../../src/app.js';
import pool from '../../src/config/db.js';

describe('Integração API + MySQL — Fluxo de Locação', () => {
  let enderecoTesteId;
  let filialTesteId;
  let clienteTesteId;
  let consoleDisponivelId;
  let consoleExtraDisponivelId;
  let consoleAlugadoId;
  const clientesExtrasCriados = [];
  const enderecosExtrasCriados = [];

  beforeAll(async () => {
    // 1. Cria endereço usando exatamente as colunas do DER (sem cep)
    const [resEndereco] = await pool.query(
      'INSERT INTO endereco (rua, numero, bairro, cidade, estado) VALUES (?, ?, ?, ?, ?)',
      ['Rua Teste QA', '100', 'Centro', 'Natal', 'RN']
    );
    enderecoTesteId = resEndereco.insertId;

    // 2. Cria filial vinculada ao endereço
    const [resFilial] = await pool.query(
      'INSERT INTO filial (id_endereco, nome, telefone) VALUES (?, ?, ?)',
      [enderecoTesteId, 'Filial Teste QA', '8433330000']
    );
    filialTesteId = resFilial.insertId;

    // 3. Cria cliente vinculado ao endereço
    const [resCliente] = await pool.query(
      'INSERT INTO cliente (id_endereco, nome, cpf, telefone, email) VALUES (?, ?, ?, ?, ?)',
      [enderecoTesteId, 'Cliente Teste QA', '111.444.777-35', '84999990000', 'qa.teste@ficticio.com']
    );
    clienteTesteId = resCliente.insertId;

    // 4. Cria consoles de teste vinculados à filial
    const [resConsole1] = await pool.query(
      'INSERT INTO console (id_filial, modelo, numero_serie, valor_diaria, status) VALUES (?, ?, ?, ?, ?)',
      [filialTesteId, 'PlayStation 5 QA', 'SN-QA-001', 100.00, 'Disponivel']
    );
    consoleDisponivelId = resConsole1.insertId;

    const [resConsole2] = await pool.query(
      'INSERT INTO console (id_filial, modelo, numero_serie, valor_diaria, status) VALUES (?, ?, ?, ?, ?)',
      [filialTesteId, 'Xbox Series X QA', 'SN-QA-002', 90.00, 'Alugado']
    );
    consoleAlugadoId = resConsole2.insertId;

    const [resConsole3] = await pool.query(
      'INSERT INTO console (id_filial, modelo, numero_serie, valor_diaria, status) VALUES (?, ?, ?, ?, ?)',
      [filialTesteId, 'Nintendo Switch QA', 'SN-QA-003', 60.00, 'Disponivel']
    );
    consoleExtraDisponivelId = resConsole3.insertId;
  });

  afterEach(async () => {
    await pool.query(
      'DELETE FROM item_locacao WHERE id_locacao IN (SELECT id_locacao FROM locacao WHERE id_cliente = ?)',
      [clienteTesteId]
    );
    await pool.query('DELETE FROM locacao WHERE id_cliente = ?', [clienteTesteId]);
    await pool.query(
      'UPDATE console SET status = ? WHERE id_console IN (?, ?)',
      ['Disponivel', consoleDisponivelId, consoleExtraDisponivelId]
    );
    await pool.query(
      'UPDATE console SET status = ? WHERE id_console = ?',
      ['Alugado', consoleAlugadoId]
    );

    while (clientesExtrasCriados.length > 0) {
      const id = clientesExtrasCriados.pop();
      await pool.query('DELETE FROM cliente WHERE id_cliente = ?', [id]);
    }
    while (enderecosExtrasCriados.length > 0) {
      const id = enderecosExtrasCriados.pop();
      await pool.query('DELETE FROM endereco WHERE id_endereco = ?', [id]);
    }
  });

  afterAll(async () => {
    // Limpa na ordem inversa das chaves estrangeiras
    await pool.query(
      'DELETE FROM item_locacao WHERE id_locacao IN (SELECT id_locacao FROM locacao WHERE id_cliente = ?)',
      [clienteTesteId]
    );
    await pool.query('DELETE FROM locacao WHERE id_cliente = ?', [clienteTesteId]);
    await pool.query(
      'DELETE FROM console WHERE id_console IN (?, ?, ?)',
      [consoleDisponivelId, consoleAlugadoId, consoleExtraDisponivelId]
    );
    await pool.query('DELETE FROM cliente WHERE id_cliente = ?', [clienteTesteId]);
    await pool.query('DELETE FROM filial WHERE id_filial = ?', [filialTesteId]);
    await pool.query('DELETE FROM endereco WHERE id_endereco = ?', [enderecoTesteId]);
    await pool.end();
  });

  test('IT-01: Deve registrar locação, aplicar desconto semanal (10%), gravar item_locacao e atualizar console', async () => {
    // Arrange
    const payload = {
      id_cliente: clienteTesteId,
      id_console: consoleDisponivelId,
      id_filial: filialTesteId,
      dias: 7
    };

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send(payload);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.valor_total).toBe(630.00);

    const [consoles] = await pool.query('SELECT status FROM console WHERE id_console = ?', [consoleDisponivelId]);
    expect(consoles[0].status).toBe('Alugado');

    const [itens] = await pool.query(
      'SELECT preco_diaria_aplicado FROM item_locacao WHERE id_locacao = ?',
      [response.body.id_locacao]
    );
    expect(Number(itens[0].preco_diaria_aplicado)).toBe(100.00);
  });

  test('IT-02: Deve bloquear nova locação (HTTP 422) quando o cliente já possui locação Ativa', async () => {
    // Arrange: cria previamente uma locação ativa para o cliente
    await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 3
      });

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleExtraDisponivelId,
        id_filial: filialTesteId,
        dias: 3
      });

    // Assert
    expect(response.status).toBe(422);
    expect(response.body.erro).toBe('Cliente possui locação em aberto ou atrasada');
  });

  test('IT-03: Deve responder status OK no endpoint GET /health', async () => {
    // Act
    const response = await request(app).get('/health');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'OK' });
  });

  test('IT-04: Deve listar locações cadastradas no endpoint GET /locacoes', async () => {
    // Arrange
    const criacao = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 2
      });

    // Act
    const response = await request(app).get('/locacoes');

    // Assert
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.some((loc) => loc.id_locacao === criacao.body.id_locacao)).toBe(true);
  });

  test('IT-05: Deve retornar HTTP 400 quando campos obrigatórios não forem informados', async () => {
    // Arrange
    const payloadIncompleto = { id_cliente: clienteTesteId };

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send(payloadIncompleto);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.erro).toBe('id_cliente, id_console e dias são obrigatórios');
  });

  test('IT-06: Deve retornar HTTP 404 quando o console não for encontrado', async () => {
    // Arrange
    const payload = {
      id_cliente: clienteTesteId,
      id_console: 999999,
      id_filial: filialTesteId,
      dias: 2
    };

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send(payload);

    // Assert
    expect(response.status).toBe(404);
    expect(response.body.erro).toBe('Console não encontrado');
  });

  test('IT-07: Deve retornar HTTP 404 quando o cliente não estiver cadastrado', async () => {
    // Arrange
    const payload = {
      id_cliente: 999999,
      id_console: consoleDisponivelId,
      id_filial: filialTesteId,
      dias: 2
    };

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send(payload);

    // Assert
    expect(response.status).toBe(404);
    expect(response.body.erro).toBe('Cliente não cadastrado no sistema');
  });

  test('IT-08: Deve retornar HTTP 422 quando o console estiver indisponível no estoque', async () => {
    // Arrange
    const payload = {
      id_cliente: clienteTesteId,
      id_console: consoleAlugadoId,
      id_filial: filialTesteId,
      dias: 3
    };

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send(payload);

    // Assert
    expect(response.status).toBe(422);
    expect(response.body.erro).toBe('Console indisponível no estoque');
  });

  test('IT-09: Deve retornar HTTP 400 quando a quantidade de dias for inválida na API', async () => {
    // Arrange
    const payload = {
      id_cliente: clienteTesteId,
      id_console: consoleDisponivelId,
      id_filial: filialTesteId,
      dias: 0
    };

    // Act
    const response = await request(app)
      .post('/locacoes')
      .send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.erro).toBe('Quantidade de dias deve ser entre 1 e 30');
  });

  test('IT-10: Deve listar consoles com filial, status e previsão de retorno quando alugado em GET /consoles', async () => {
    // Arrange: cria uma locação para preencher data_devolucao_prevista no console disponível
    await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 4
      });

    // Act
    const response = await request(app).get('/consoles');

    // Assert
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const alugado = response.body.find((c) => c.id_console === consoleDisponivelId);
    const disponivel = response.body.find((c) => c.id_console === consoleExtraDisponivelId);

    expect(alugado).toBeDefined();
    expect(alugado.filial_nome).toBe('Filial Teste QA');
    expect(alugado.status).toBe('Alugado');
    expect(alugado.data_devolucao_prevista).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    expect(disponivel).toBeDefined();
    expect(disponivel.status).toBe('Disponivel');
    expect(disponivel.data_devolucao_prevista).toBeNull();
  });

  test('IT-11: Deve listar clientes cadastrados no endpoint GET /clientes', async () => {
    // Act
    const response = await request(app).get('/clientes');

    // Assert
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.some((cli) => cli.id_cliente === clienteTesteId && cli.nome === 'Cliente Teste QA')).toBe(true);
  });

  test('IT-12: Deve servir a página inicial da interface em GET /', async () => {
    // Act
    const response = await request(app).get('/');

    // Assert
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/html/);
    expect(response.text).toContain('Aluguel de Consoles');
  });

  test('IT-13: Deve alterar status de Alugado para Disponivel quando data_devolucao_prevista for menor que a data atual', async () => {
    // Arrange: registra uma locação vencida (ontem) com console em status Alugado
    const [resLoc] = await pool.query(
      `INSERT INTO locacao (id_cliente, id_filial, data_locacao, data_devolucao_prevista, valor_total, dias)
       VALUES (?, ?, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY), ?, ?)`,
      [clienteTesteId, filialTesteId, 200.00, 2]
    );
    await pool.query(
      'INSERT INTO item_locacao (id_locacao, id_console, preco_diaria_aplicado) VALUES (?, ?, ?)',
      [resLoc.insertId, consoleDisponivelId, 100.00]
    );
    await pool.query(
      'UPDATE console SET status = ? WHERE id_console = ?',
      ['Alugado', consoleDisponivelId]
    );

    // Act
    const response = await request(app).get('/consoles');

    // Assert
    expect(response.status).toBe(200);
    const consoleAtualizado = response.body.find((c) => c.id_console === consoleDisponivelId);
    expect(consoleAtualizado.status).toBe('Disponivel');
    expect(consoleAtualizado.data_devolucao_prevista).toBeNull();

    const [rows] = await pool.query('SELECT status FROM console WHERE id_console = ?', [consoleDisponivelId]);
    expect(rows[0].status).toBe('Disponivel');
  });

  test('IT-14: Deve manter status Alugado quando data_devolucao_prevista for igual à data atual', async () => {
    // Arrange: registra uma locação com devolução prevista para hoje
    const [resLoc] = await pool.query(
      `INSERT INTO locacao (id_cliente, id_filial, data_locacao, data_devolucao_prevista, valor_total, dias)
       VALUES (?, ?, DATE_SUB(CURDATE(), INTERVAL 2 DAY), CURDATE(), ?, ?)`,
      [clienteTesteId, filialTesteId, 200.00, 2]
    );
    await pool.query(
      'INSERT INTO item_locacao (id_locacao, id_console, preco_diaria_aplicado) VALUES (?, ?, ?)',
      [resLoc.insertId, consoleDisponivelId, 100.00]
    );
    await pool.query(
      'UPDATE console SET status = ? WHERE id_console = ?',
      ['Alugado', consoleDisponivelId]
    );

    // Act
    const response = await request(app).get('/consoles');

    // Assert
    expect(response.status).toBe(200);
    const consoleAtual = response.body.find((c) => c.id_console === consoleDisponivelId);
    expect(consoleAtual.status).toBe('Alugado');
    expect(consoleAtual.data_devolucao_prevista).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('IT-15: Deve cadastrar cliente e endereço via POST /clientes e listá-lo em GET /clientes', async () => {
    // Arrange
    const sufixo = String(Date.now()).slice(-6);
    const base = `900${sufixo}`;
    const calcDv = (pesoInicial, digitosStr) => {
      let soma = 0;
      for (let i = 0; i < pesoInicial - 1; i += 1) {
        soma += Number(digitosStr[i]) * (pesoInicial - i);
      }
      const resto = (soma * 10) % 11;
      return resto === 10 ? 0 : resto;
    };
    const dv1 = calcDv(10, base);
    const dv2 = calcDv(11, `${base}${dv1}`);
    const cpfUnico = `900.${sufixo.slice(0, 3)}.${sufixo.slice(3, 6)}-${dv1}${dv2}`;

    const payload = {
      nome: 'Cliente Novo QA',
      cpf: cpfUnico,
      telefone: '(84) 98888-7777',
      email: `novo.qa.${sufixo}@ficticio.com`,
      endereco: {
        rua: 'Rua dos Testes',
        numero: '42',
        bairro: 'Centro',
        cidade: 'Mossoró',
        estado: 'rn'
      }
    };

    // Act
    const response = await request(app).post('/clientes').send(payload);
    if (response.body?.id_cliente) clientesExtrasCriados.push(response.body.id_cliente);
    if (response.body?.id_endereco) enderecosExtrasCriados.push(response.body.id_endereco);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.nome).toBe('Cliente Novo QA');
    expect(response.body.cpf).toBe(cpfUnico);
    expect(response.body.endereco.estado).toBe('RN');

    const listagem = await request(app).get('/clientes');
    expect(listagem.status).toBe(200);
    expect(
      listagem.body.some(
        (cli) => cli.id_cliente === response.body.id_cliente && cli.cidade === 'Mossoró' && cli.estado === 'RN'
      )
    ).toBe(true);
  });

  test('IT-16: Deve retornar HTTP 409 ao cadastrar cliente com CPF já existente', async () => {
    // Arrange: usa o mesmo CPF do clienteTesteId (mesmo sem pontuação deve normalizar e detectar duplicidade)
    const payload = {
      nome: 'Duplicado QA',
      cpf: '11144477735',
      endereco: {
        rua: 'Rua B',
        numero: '10',
        bairro: 'Centro',
        cidade: 'Natal',
        estado: 'RN'
      }
    };

    // Act
    const response = await request(app).post('/clientes').send(payload);

    // Assert
    expect(response.status).toBe(409);
    expect(response.body.erro).toBe('CPF já cadastrado no sistema');
  });

  test('IT-17: Deve retornar HTTP 400 quando dados obrigatórios do cliente estiverem ausentes', async () => {
    // Act
    const response = await request(app)
      .post('/clientes')
      .send({ nome: 'Incompleto' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.erro).toBe(
      'Nome, CPF e endereço completo (rua, número, bairro, cidade e estado) são obrigatórios'
    );
  });

  test('IT-18: Deve retornar HTTP 400 quando CPF estiver fora do padrão de dígitos', async () => {
    // Act
    const response = await request(app)
      .post('/clientes')
      .send({
        nome: 'CPF Curto QA',
        cpf: '123.456',
        endereco: {
          rua: 'Rua C',
          numero: '5',
          bairro: 'Centro',
          cidade: 'Natal',
          estado: 'RN'
        }
      });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.erro).toBe('CPF inválido. Informe 11 dígitos no padrão 000.000.000-00');
  });

  test('IT-19: Deve retornar HTTP 400 quando CPF possuir dígitos verificadores inválidos ou repetidos', async () => {
    // Act
    const respRepetido = await request(app)
      .post('/clientes')
      .send({
        nome: 'CPF Repetido QA',
        cpf: '111.111.111-11',
        endereco: {
          rua: 'Rua D',
          numero: '6',
          bairro: 'Centro',
          cidade: 'Natal',
          estado: 'RN'
        }
      });

    const respDvInvalido = await request(app)
      .post('/clientes')
      .send({
        nome: 'CPF DV Inválido QA',
        cpf: '529.982.247-00',
        endereco: {
          rua: 'Rua D',
          numero: '6',
          bairro: 'Centro',
          cidade: 'Natal',
          estado: 'RN'
        }
      });

    // Assert
    expect(respRepetido.status).toBe(400);
    expect(respRepetido.body.erro).toBe('CPF inválido. Não são permitidos todos os dígitos iguais');

    expect(respDvInvalido.status).toBe(400);
    expect(respDvInvalido.body.erro).toBe('CPF inválido. Verifique os dígitos informados');
  });

  test('IT-20: Deve atualizar dados e endereço de um cliente via PUT /clientes/:id', async () => {
    // Arrange: usa CPF válido único 529.982.247-25
    const criado = await request(app)
      .post('/clientes')
      .send({
        nome: 'Antes Edição QA',
        cpf: '529.982.247-25',
        telefone: '(84) 99999-0001',
        email: 'antes.edicao.qa@ficticio.com',
        endereco: {
          rua: 'Rua Antiga',
          numero: '10',
          bairro: 'Centro',
          cidade: 'Natal',
          estado: 'RN'
        }
      });
    clientesExtrasCriados.push(criado.body.id_cliente);
    enderecosExtrasCriados.push(criado.body.id_endereco);

    // Act
    const atualizado = await request(app)
      .put(`/clientes/${criado.body.id_cliente}`)
      .send({
        nome: 'Depois Edição QA',
        cpf: '529.982.247-25',
        telefone: '(84) 98888-0002',
        email: 'depois.edicao.qa@ficticio.com',
        endereco: {
          rua: 'Av. Nova',
          numero: '200',
          bairro: 'Tirol',
          cidade: 'Mossoró',
          estado: 'rn'
        }
      });

    // Assert
    expect(atualizado.status).toBe(200);
    expect(atualizado.body.nome).toBe('Depois Edição QA');
    expect(atualizado.body.endereco.cidade).toBe('Mossoró');
    expect(atualizado.body.endereco.estado).toBe('RN');
  });

  test('IT-21: Deve excluir cliente sem locações e bloquear exclusão (409) de cliente com locações', async () => {
    // Arrange: cria uma locação no clienteTesteId para testar bloqueio
    await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 2
      });

    const respBloqueio = await request(app).delete(`/clientes/${clienteTesteId}`);
    expect(respBloqueio.status).toBe(409);
    expect(respBloqueio.body.erro).toBe('Não é possível excluir cliente que possui locações registradas');

    // Arrange: cria cliente sem locações para exclusão com sucesso
    const criado = await request(app)
      .post('/clientes')
      .send({
        nome: 'Cliente Excluir QA',
        cpf: '529.982.247-25',
        endereco: {
          rua: 'Rua Sem Locação',
          numero: '1',
          bairro: 'Centro',
          cidade: 'Natal',
          estado: 'RN'
        }
      });

    // Act
    const respExclusao = await request(app).delete(`/clientes/${criado.body.id_cliente}`);

    // Assert
    expect(respExclusao.status).toBe(200);
    expect(respExclusao.body.id_cliente).toBe(criado.body.id_cliente);
  });

  test('IT-22: Deve editar locação (trocar console e dias) via PUT /locacoes/:id', async () => {
    // Arrange
    const criacao = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 2
      });

    // Act: altera para o consoleExtraDisponivelId (diária 60.00) e 7 dias (10% desconto -> 378.00)
    const edicao = await request(app)
      .put(`/locacoes/${criacao.body.id_locacao}`)
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleExtraDisponivelId,
        dias: 7
      });

    // Assert
    expect(edicao.status).toBe(200);
    expect(edicao.body.id_console).toBe(consoleExtraDisponivelId);
    expect(edicao.body.dias).toBe(7);
    expect(edicao.body.valor_total).toBe(378.00);

    const [cAntigo] = await pool.query('SELECT status FROM console WHERE id_console = ?', [consoleDisponivelId]);
    const [cNovo] = await pool.query('SELECT status FROM console WHERE id_console = ?', [consoleExtraDisponivelId]);
    expect(cAntigo[0].status).toBe('Disponivel');
    expect(cNovo[0].status).toBe('Alugado');
  });

  test('IT-23: Deve excluir locação via DELETE /locacoes/:id e liberar console para Disponivel', async () => {
    // Arrange
    const criacao = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 3
      });

    // Act
    const exclusao = await request(app).delete(`/locacoes/${criacao.body.id_locacao}`);

    // Assert
    expect(exclusao.status).toBe(200);
    expect(exclusao.body.id_locacao).toBe(criacao.body.id_locacao);

    const [consolesDb] = await pool.query('SELECT status FROM console WHERE id_console = ?', [consoleDisponivelId]);
    expect(consolesDb[0].status).toBe('Disponivel');
  });

  test('IT-24: Deve registrar devolução antecipada, liberar console e manter valor_total sem reembolso', async () => {
    // Arrange: cria locação de 10 dias (100/dia com 10% desconto = 900.00)
    const criacao = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 10
      });

    const listagemAntes = await request(app).get('/locacoes');
    const locAntes = listagemAntes.body.find((l) => l.id_locacao === criacao.body.id_locacao);
    expect(locAntes.ativa).toBe(true);

    // Act: devolve hoje (antes dos 10 dias previstos)
    const devolucao = await request(app)
      .post(`/locacoes/${criacao.body.id_locacao}/devolucao-antecipada`)
      .send({});

    // Assert
    expect(devolucao.status).toBe(200);
    expect(devolucao.body.status_console).toBe('Disponivel');
    expect(devolucao.body.valor_total).toBe(900.00);
    expect(devolucao.body.reembolso).toBe(0);

    const listagemDepois = await request(app).get('/locacoes');
    const locDepois = listagemDepois.body.find((l) => l.id_locacao === criacao.body.id_locacao);
    expect(locDepois.ativa).toBe(false);

    const [consolesDb] = await pool.query('SELECT status FROM console WHERE id_console = ?', [consoleDisponivelId]);
    expect(consolesDb[0].status).toBe('Disponivel');

    const [locDb] = await pool.query('SELECT valor_total, dias FROM locacao WHERE id_locacao = ?', [criacao.body.id_locacao]);
    expect(Number(locDb[0].valor_total)).toBe(900.00);
    expect(Number(locDb[0].dias)).toBe(10);

    // O cliente e o console ficam liberados para nova locação imediatamente
    const novaLocacao = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 2
      });
    expect(novaLocacao.status).toBe(201);
  });

  test('IT-25: Deve bloquear segunda tentativa de devolução antecipada para locação já devolvida (HTTP 422)', async () => {
    // Arrange
    const criacao = await request(app)
      .post('/locacoes')
      .send({
        id_cliente: clienteTesteId,
        id_console: consoleDisponivelId,
        id_filial: filialTesteId,
        dias: 5
      });

    await request(app)
      .post(`/locacoes/${criacao.body.id_locacao}/devolucao-antecipada`)
      .send({});

    // Act
    const segundaTentativa = await request(app)
      .post(`/locacoes/${criacao.body.id_locacao}/devolucao-antecipada`)
      .send({});

    // Assert
    expect(segundaTentativa.status).toBe(422);
    expect(segundaTentativa.body.erro).toBe('Esta locação não está ativa para devolução');
  });
});
