import pool from '../config/db.js';
import {
  calcularValorLocacao,
  validarDevolucaoAntecipada,
  validarElegibilidadeLocacao,
  verificarDevolucaoVencida
} from '../services/locacaoService.js';

export async function atualizarStatusConsolesVencidos(executor = pool) {
  const [rows] = await executor.query(
    `SELECT
       c.id_console,
       c.status,
       DATE_FORMAT(l.data_devolucao_prevista, '%Y-%m-%d') AS data_devolucao_prevista,
       DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS data_atual
     FROM console c
     INNER JOIN (
       SELECT il.id_console, MAX(l.id_locacao) AS ultima_locacao_id
       FROM item_locacao il
       INNER JOIN locacao l ON il.id_locacao = l.id_locacao
       GROUP BY il.id_console
     ) ult ON c.id_console = ult.id_console
     INNER JOIN locacao l ON l.id_locacao = ult.ultima_locacao_id
     WHERE c.status = ?`,
    ['Alugado']
  );

  const idsParaLiberar = rows
    .filter((row) => verificarDevolucaoVencida(row) === 'Disponivel')
    .map((row) => row.id_console);

  if (idsParaLiberar.length === 0) {
    return [];
  }

  const placeholders = idsParaLiberar.map(() => '?').join(', ');
  await executor.query(
    `UPDATE console SET status = ? WHERE id_console IN (${placeholders}) AND status = ?`,
    ['Disponivel', ...idsParaLiberar, 'Alugado']
  );

  return idsParaLiberar;
}

async function verificarDadosLocacao(connection, id_cliente, id_console) {
  const [clientes] = await connection.query(
    'SELECT id_cliente FROM cliente WHERE id_cliente = ?',
    [id_cliente]
  );
  const clienteExiste = clientes.length > 0;

  let possuiLocacaoEmAberto = false;
  if (clienteExiste) {
    const [emAberto] = await connection.query(
      `SELECT COUNT(*) AS abertas
       FROM locacao l
       INNER JOIN item_locacao il ON l.id_locacao = il.id_locacao
       INNER JOIN console c ON il.id_console = c.id_console
       WHERE l.id_cliente = ? AND c.status = ?`,
      [id_cliente, 'Alugado']
    );
    possuiLocacaoEmAberto = Number(emAberto[0].abertas) > 0;
  }

  const [consoles] = await connection.query(
    'SELECT id_console, id_filial, valor_diaria, status FROM console WHERE id_console = ?',
    [id_console]
  );

  return {
    clienteExiste,
    possuiLocacaoEmAberto,
    itemConsole: consoles[0] || null
  };
}

async function registrarLocacao(connection, {
  id_cliente,
  id_console,
  id_filial,
  dias,
  valor_total,
  valor_diaria
}) {
  const [resLocacao] = await connection.query(
    `INSERT INTO locacao (id_cliente, id_filial, data_locacao, data_devolucao_prevista, valor_total, dias)
     VALUES (?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL ? DAY), ?, ?)`,
    [id_cliente, id_filial, dias, valor_total, dias]
  );

  const id_locacao = resLocacao.insertId;

  await connection.query(
    'INSERT INTO item_locacao (id_locacao, id_console, preco_diaria_aplicado) VALUES (?, ?, ?)',
    [id_locacao, id_console, valor_diaria]
  );

  await connection.query(
    'UPDATE console SET status = ? WHERE id_console = ?',
    ['Alugado', id_console]
  );

  return id_locacao;
}

function tratarErroLocacao(res, error) {
  if (error.message.includes('Quantidade de dias') || error.message.includes('Valor da diária')) {
    return res.status(400).json({ erro: error.message });
  }
  return res.status(500).json({ erro: 'Erro interno ao processar locação', detalhe: error.message });
}

export async function criarLocacao(req, res) {
  const { id_cliente, id_console, id_filial = 1, dias } = req.body;

  if (!id_cliente || !id_console || dias === undefined) {
    return res.status(400).json({ erro: 'id_cliente, id_console e dias são obrigatórios' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await atualizarStatusConsolesVencidos(connection);

    const { clienteExiste, possuiLocacaoEmAberto, itemConsole } =
      await verificarDadosLocacao(connection, id_cliente, id_console);

    if (!itemConsole) {
      await connection.rollback();
      return res.status(404).json({ erro: 'Console não encontrado' });
    }

    const elegibilidade = validarElegibilidadeLocacao({
      clienteExiste,
      possuiLocacaoEmAberto,
      consoleDisponivel: itemConsole.status === 'Disponivel'
    });

    if (!elegibilidade.permitido) {
      await connection.rollback();
      return res.status(clienteExiste ? 422 : 404).json({ erro: elegibilidade.motivo });
    }

    const diasNum = Number(dias);
    const valor_total = calcularValorLocacao({
      valor_diaria: Number(itemConsole.valor_diaria),
      dias: diasNum
    });

    const id_locacao = await registrarLocacao(connection, {
      id_cliente,
      id_console,
      id_filial,
      dias: diasNum,
      valor_total,
      valor_diaria: itemConsole.valor_diaria
    });

    await connection.commit();

    return res.status(201).json({
      id_locacao,
      id_cliente,
      id_console,
      dias,
      valor_total,
      status_console: 'Alugado'
    });
  } catch (error) {
    await connection.rollback();
    return tratarErroLocacao(res, error);
  } finally {
    connection.release();
  }
}

async function buscarLocacaoAtual(connection, id_locacao) {
  const [rows] = await connection.query(
    `SELECT l.id_locacao, l.id_cliente, l.id_filial, il.id_console
     FROM locacao l
     LEFT JOIN item_locacao il ON l.id_locacao = il.id_locacao
     WHERE l.id_locacao = ?
     LIMIT 1`,
    [id_locacao]
  );
  return rows[0] || null;
}

async function validarAtualizacaoLocacao(connection, { locacaoAtual, novoClienteId, novoConsoleId }) {
  const { clienteExiste, possuiLocacaoEmAberto, itemConsole } =
    await verificarDadosLocacao(connection, novoClienteId, novoConsoleId);

  if (!itemConsole) {
    return { statusErro: 404, erro: 'Console não encontrado' };
  }
  if (!clienteExiste) {
    return { statusErro: 404, erro: 'Cliente não cadastrado no sistema' };
  }
  if (novoClienteId !== locacaoAtual.id_cliente && possuiLocacaoEmAberto) {
    return { statusErro: 422, erro: 'Cliente possui locação em aberto ou atrasada' };
  }
  if (novoConsoleId !== locacaoAtual.id_console && itemConsole.status !== 'Disponivel') {
    return { statusErro: 422, erro: 'Console indisponível no estoque' };
  }

  return { itemConsole };
}

async function sincronizarConsolesAposEdicao(connection, consoleAnteriorId, novoConsoleId) {
  if (consoleAnteriorId && consoleAnteriorId !== novoConsoleId) {
    await connection.query(
      'UPDATE console SET status = ? WHERE id_console = ? AND status = ?',
      ['Disponivel', consoleAnteriorId, 'Alugado']
    );
  }
  await connection.query(
    'UPDATE console SET status = ? WHERE id_console = ?',
    ['Alugado', novoConsoleId]
  );
  await atualizarStatusConsolesVencidos(connection);
}

export async function atualizarLocacao(req, res) {
  const id_locacao = Number(req.params.id);
  if (!Number.isInteger(id_locacao) || id_locacao <= 0) {
    return res.status(400).json({ erro: 'ID da locação inválido' });
  }

  const { id_cliente, id_console, dias } = req.body;
  if (dias === undefined) {
    return res.status(400).json({ erro: 'Quantidade de dias é obrigatória' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await atualizarStatusConsolesVencidos(connection);

    const locacaoAtual = await buscarLocacaoAtual(connection, id_locacao);
    if (!locacaoAtual) {
      await connection.rollback();
      return res.status(404).json({ erro: 'Locação não encontrada' });
    }

    const novoClienteId = id_cliente ? Number(id_cliente) : locacaoAtual.id_cliente;
    const novoConsoleId = id_console ? Number(id_console) : locacaoAtual.id_console;
    const validacao = await validarAtualizacaoLocacao(connection, {
      locacaoAtual,
      novoClienteId,
      novoConsoleId
    });

    if (validacao.erro) {
      await connection.rollback();
      return res.status(validacao.statusErro).json({ erro: validacao.erro });
    }

    const diasNum = Number(dias);
    const { itemConsole } = validacao;
    const valor_total = calcularValorLocacao({
      valor_diaria: Number(itemConsole.valor_diaria),
      dias: diasNum
    });

    await connection.query(
      `UPDATE locacao
       SET id_cliente = ?,
           id_filial = ?,
           data_devolucao_prevista = DATE_ADD(DATE(data_locacao), INTERVAL ? DAY),
           valor_total = ?,
           dias = ?
       WHERE id_locacao = ?`,
      [novoClienteId, itemConsole.id_filial, diasNum, valor_total, diasNum, id_locacao]
    );

    await connection.query(
      'UPDATE item_locacao SET id_console = ?, preco_diaria_aplicado = ? WHERE id_locacao = ?',
      [novoConsoleId, itemConsole.valor_diaria, id_locacao]
    );

    await sincronizarConsolesAposEdicao(connection, locacaoAtual.id_console, novoConsoleId);
    await connection.commit();

    return res.status(200).json({
      id_locacao,
      id_cliente: novoClienteId,
      id_console: novoConsoleId,
      id_filial: itemConsole.id_filial,
      dias: diasNum,
      valor_total
    });
  } catch (error) {
    await connection.rollback();
    return tratarErroLocacao(res, error);
  } finally {
    connection.release();
  }
}

export async function excluirLocacao(req, res) {
  const id_locacao = Number(req.params.id);
  if (!Number.isInteger(id_locacao) || id_locacao <= 0) {
    return res.status(400).json({ erro: 'ID da locação inválido' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [locacoes] = await connection.query(
      'SELECT id_locacao FROM locacao WHERE id_locacao = ?',
      [id_locacao]
    );
    if (locacoes.length === 0) {
      await connection.rollback();
      return res.status(404).json({ erro: 'Locação não encontrada' });
    }

    const [itens] = await connection.query(
      'SELECT id_console FROM item_locacao WHERE id_locacao = ?',
      [id_locacao]
    );

    await connection.query('DELETE FROM locacao WHERE id_locacao = ?', [id_locacao]);

    for (const item of itens) {
      const [posteriores] = await connection.query(
        `SELECT COUNT(*) AS total
         FROM item_locacao il
         INNER JOIN locacao l ON il.id_locacao = l.id_locacao
         WHERE il.id_console = ? AND l.id_locacao > ? AND l.data_devolucao_prevista >= CURDATE()`,
        [item.id_console, id_locacao]
      );

      if (Number(posteriores[0].total) === 0) {
        await connection.query(
          'UPDATE console SET status = ? WHERE id_console = ? AND status = ?',
          ['Disponivel', item.id_console, 'Alugado']
        );
      }
    }

    await connection.commit();

    return res.status(200).json({ mensagem: 'Locação excluída com sucesso', id_locacao });
  } catch (error) {
    await connection.rollback();
    return res.status(500).json({ erro: 'Erro ao excluir locação', detalhe: error.message });
  } finally {
    connection.release();
  }
}

async function buscarDadosDevolucaoAntecipada(connection, id_locacao) {
  const [rows] = await connection.query(
    `SELECT
       l.id_locacao,
       l.id_cliente,
       l.valor_total,
       l.dias,
       DATE_FORMAT(l.data_locacao, '%Y-%m-%d') AS data_locacao_iso,
       DATE_FORMAT(l.data_devolucao_prevista, '%Y-%m-%d') AS data_devolucao_iso,
       DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS data_atual,
       il.id_console,
       c.status AS console_status,
       (
         SELECT MAX(l2.id_locacao)
         FROM item_locacao il2
         INNER JOIN locacao l2 ON il2.id_locacao = l2.id_locacao
         WHERE il2.id_console = il.id_console
       ) AS ultima_locacao_id
     FROM locacao l
     LEFT JOIN item_locacao il ON l.id_locacao = il.id_locacao
     LEFT JOIN console c ON il.id_console = c.id_console
     WHERE l.id_locacao = ?
     LIMIT 1`,
    [id_locacao]
  );
  return rows[0] || null;
}

export async function devolverLocacaoAntecipada(req, res) {
  const id_locacao = Number(req.params.id);
  if (!Number.isInteger(id_locacao) || id_locacao <= 0) {
    return res.status(400).json({ erro: 'ID da locação inválido' });
  }

  const dataInformada = req.body?.data_devolucao_efetiva;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await atualizarStatusConsolesVencidos(connection);

    const locacao = await buscarDadosDevolucaoAntecipada(connection, id_locacao);
    if (!locacao) {
      await connection.rollback();
      return res.status(404).json({ erro: 'Locação não encontrada' });
    }

    const locacaoMaisRecente = locacao.id_locacao === locacao.ultima_locacao_id;
    const resultado = validarDevolucaoAntecipada({
      consoleStatus: locacaoMaisRecente ? locacao.console_status : 'Finalizada',
      data_locacao: locacao.data_locacao_iso,
      data_devolucao_prevista: locacao.data_devolucao_iso,
      data_devolucao_efetiva: dataInformada || locacao.data_atual,
      valor_total: locacao.valor_total
    });

    if (!resultado.permitido) {
      await connection.rollback();
      const statusHttp = resultado.motivo.includes('inválida') ? 400 : 422;
      return res.status(statusHttp).json({ erro: resultado.motivo });
    }

    await connection.query(
      'UPDATE console SET status = ? WHERE id_console = ?',
      ['Disponivel', locacao.id_console]
    );

    await connection.commit();

    return res.status(200).json({
      id_locacao,
      id_console: locacao.id_console,
      status_console: 'Disponivel',
      data_devolucao_efetiva: resultado.data_devolucao_efetiva,
      valor_total: resultado.valor_total_mantido,
      reembolso: resultado.reembolso,
      mensagem: 'Devolução antecipada registrada. Não há reembolso pelos dias restantes.'
    });
  } catch (error) {
    await connection.rollback();
    return res.status(500).json({ erro: 'Erro ao registrar devolução antecipada', detalhe: error.message });
  } finally {
    connection.release();
  }
}

export async function listarLocacoes(req, res) {
  try {
    await atualizarStatusConsolesVencidos(pool);
    const [rows] = await pool.query(
      `SELECT
         l.*,
         DATE_FORMAT(l.data_locacao, '%Y-%m-%d') AS data_locacao_iso,
         DATE_FORMAT(l.data_devolucao_prevista, '%Y-%m-%d') AS data_devolucao_iso,
         cli.nome AS cliente_nome,
         f.nome AS filial_nome,
         il.id_console,
         c.modelo AS console_modelo,
         il.preco_diaria_aplicado,
         CASE
           WHEN c.status = 'Alugado'
             AND DATE(l.data_locacao) <= CURDATE()
             AND l.data_devolucao_prevista >= CURDATE()
             AND l.id_locacao = (
               SELECT MAX(l2.id_locacao)
               FROM item_locacao il2
               INNER JOIN locacao l2 ON il2.id_locacao = l2.id_locacao
               WHERE il2.id_console = il.id_console
             )
           THEN 1
           ELSE 0
         END AS ativa
       FROM locacao l
       LEFT JOIN cliente cli ON l.id_cliente = cli.id_cliente
       LEFT JOIN filial f ON l.id_filial = f.id_filial
       LEFT JOIN item_locacao il ON l.id_locacao = il.id_locacao
       LEFT JOIN console c ON il.id_console = c.id_console
       ORDER BY l.id_locacao DESC`
    );
    return res.status(200).json(rows.map((row) => ({ ...row, ativa: Boolean(row.ativa) })));
  } catch (error) {
    return res.status(500).json({ erro: 'Erro ao listar locações', detalhe: error.message });
  }
}

export async function listarConsoles(req, res) {
  try {
    await atualizarStatusConsolesVencidos(pool);
    const [rows] = await pool.query(
      `SELECT
         c.id_console,
         c.id_filial,
         f.nome AS filial_nome,
         c.modelo,
         c.numero_serie,
         c.valor_diaria,
         c.status,
         CASE
           WHEN c.status = 'Alugado' THEN (
             SELECT DATE_FORMAT(l.data_devolucao_prevista, '%Y-%m-%d')
             FROM item_locacao il
             INNER JOIN locacao l ON il.id_locacao = l.id_locacao
             WHERE il.id_console = c.id_console
             ORDER BY l.id_locacao DESC
             LIMIT 1
           )
           ELSE NULL
         END AS data_devolucao_prevista
       FROM console c
       INNER JOIN filial f ON c.id_filial = f.id_filial
       ORDER BY c.modelo, c.id_console`
    );
    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro ao listar consoles', detalhe: error.message });
  }
}