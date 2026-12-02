import pool from '../config/db.js';
import { validarCpf } from '../services/clienteService.js';

function limparTexto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function extrairEndereco(origem) {
  return {
    rua: limparTexto(origem.rua),
    numero: limparTexto(origem.numero),
    bairro: limparTexto(origem.bairro),
    cidade: limparTexto(origem.cidade),
    estado: limparTexto(origem.estado).toUpperCase()
  };
}

function extrairDadosCadastro(body) {
  const dados = body && typeof body === 'object' ? body : {};
  const origemEndereco = dados.endereco && typeof dados.endereco === 'object' ? dados.endereco : dados;

  return {
    nome: limparTexto(dados.nome),
    cpf: limparTexto(dados.cpf),
    telefone: limparTexto(dados.telefone) || null,
    email: limparTexto(dados.email) || null,
    endereco: extrairEndereco(origemEndereco)
  };
}

function validarDadosCadastro(dados) {
  const { nome, cpf, endereco } = dados;
  const { rua, numero, bairro, cidade, estado } = endereco;

  if (!nome || !cpf || !rua || !numero || !bairro || !cidade || !estado) {
    return 'Nome, CPF e endereço completo (rua, número, bairro, cidade e estado) são obrigatórios';
  }

  const validacaoCpf = validarCpf(cpf);
  if (!validacaoCpf.valido) {
    return validacaoCpf.motivo;
  }

  if (!/^[A-Z]{2}$/.test(estado)) {
    return 'Estado (UF) deve conter exatamente 2 letras';
  }

  dados.cpf = validacaoCpf.cpfFormatado;
  return null;
}

export async function listarClientes(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
         c.id_cliente,
         c.id_endereco,
         c.nome,
         c.cpf,
         c.telefone,
         c.email,
         e.rua,
         e.numero,
         e.bairro,
         e.cidade,
         e.estado
       FROM cliente c
       INNER JOIN endereco e ON c.id_endereco = e.id_endereco
       ORDER BY c.nome, c.id_cliente`
    );
    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro ao listar clientes', detalhe: error.message });
  }
}

function tratarErroCliente(res, error, acao) {
  if (error.code === 'ER_DUP_ENTRY') {
    const campoDuplicado = error.message.includes('email') ? 'E-mail' : 'CPF';
    return res.status(409).json({ erro: `${campoDuplicado} já cadastrado no sistema` });
  }
  return res.status(500).json({ erro: `Erro interno ao ${acao} cliente`, detalhe: error.message });
}

export async function criarCliente(req, res) {
  const dados = extrairDadosCadastro(req.body);
  const erroValidacao = validarDadosCadastro(dados);

  if (erroValidacao) {
    return res.status(400).json({ erro: erroValidacao });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { rua, numero, bairro, cidade, estado } = dados.endereco;
    const [resEndereco] = await connection.query(
      'INSERT INTO endereco (rua, numero, bairro, cidade, estado) VALUES (?, ?, ?, ?, ?)',
      [rua, numero, bairro, cidade, estado]
    );

    const id_endereco = resEndereco.insertId;
    const [resCliente] = await connection.query(
      'INSERT INTO cliente (id_endereco, nome, cpf, telefone, email) VALUES (?, ?, ?, ?, ?)',
      [id_endereco, dados.nome, dados.cpf, dados.telefone, dados.email]
    );

    await connection.commit();

    return res.status(201).json({
      id_cliente: resCliente.insertId,
      id_endereco,
      nome: dados.nome,
      cpf: dados.cpf,
      telefone: dados.telefone,
      email: dados.email,
      endereco: dados.endereco
    });
  } catch (error) {
    await connection.rollback();
    return tratarErroCliente(res, error, 'cadastrar');
  } finally {
    connection.release();
  }
}

export async function atualizarCliente(req, res) {
  const id_cliente = Number(req.params.id);
  if (!Number.isInteger(id_cliente) || id_cliente <= 0) {
    return res.status(400).json({ erro: 'ID do cliente inválido' });
  }

  const dados = extrairDadosCadastro(req.body);
  const erroValidacao = validarDadosCadastro(dados);
  if (erroValidacao) {
    return res.status(400).json({ erro: erroValidacao });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [clientes] = await connection.query(
      'SELECT id_cliente, id_endereco FROM cliente WHERE id_cliente = ?',
      [id_cliente]
    );

    if (clientes.length === 0) {
      await connection.rollback();
      return res.status(404).json({ erro: 'Cliente não encontrado' });
    }

    const { id_endereco } = clientes[0];
    const { rua, numero, bairro, cidade, estado } = dados.endereco;

    await connection.query(
      'UPDATE endereco SET rua = ?, numero = ?, bairro = ?, cidade = ?, estado = ? WHERE id_endereco = ?',
      [rua, numero, bairro, cidade, estado, id_endereco]
    );

    await connection.query(
      'UPDATE cliente SET nome = ?, cpf = ?, telefone = ?, email = ? WHERE id_cliente = ?',
      [dados.nome, dados.cpf, dados.telefone, dados.email, id_cliente]
    );

    await connection.commit();

    return res.status(200).json({
      id_cliente,
      id_endereco,
      nome: dados.nome,
      cpf: dados.cpf,
      telefone: dados.telefone,
      email: dados.email,
      endereco: dados.endereco
    });
  } catch (error) {
    await connection.rollback();
    return tratarErroCliente(res, error, 'atualizar');
  } finally {
    connection.release();
  }
}

async function removerEnderecoSeOrfao(connection, id_endereco) {
  const [clientesMesmoEnd] = await connection.query(
    'SELECT COUNT(*) AS total FROM cliente WHERE id_endereco = ?',
    [id_endereco]
  );
  const [filiaisMesmoEnd] = await connection.query(
    'SELECT COUNT(*) AS total FROM filial WHERE id_endereco = ?',
    [id_endereco]
  );

  if (Number(clientesMesmoEnd[0].total) === 0 && Number(filiaisMesmoEnd[0].total) === 0) {
    await connection.query('DELETE FROM endereco WHERE id_endereco = ?', [id_endereco]);
  }
}

export async function excluirCliente(req, res) {
  const id_cliente = Number(req.params.id);
  if (!Number.isInteger(id_cliente) || id_cliente <= 0) {
    return res.status(400).json({ erro: 'ID do cliente inválido' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [clientes] = await connection.query(
      'SELECT id_cliente, id_endereco FROM cliente WHERE id_cliente = ?',
      [id_cliente]
    );

    if (clientes.length === 0) {
      await connection.rollback();
      return res.status(404).json({ erro: 'Cliente não encontrado' });
    }

    const [locacoes] = await connection.query(
      'SELECT COUNT(*) AS total FROM locacao WHERE id_cliente = ?',
      [id_cliente]
    );

    if (Number(locacoes[0].total) > 0) {
      await connection.rollback();
      return res.status(409).json({
        erro: 'Não é possível excluir cliente que possui locações registradas'
      });
    }

    await connection.query('DELETE FROM cliente WHERE id_cliente = ?', [id_cliente]);
    await removerEnderecoSeOrfao(connection, clientes[0].id_endereco);

    await connection.commit();

    return res.status(200).json({ mensagem: 'Cliente excluído com sucesso', id_cliente });
  } catch (error) {
    await connection.rollback();
    return tratarErroCliente(res, error, 'excluir');
  } finally {
    connection.release();
  }
}
