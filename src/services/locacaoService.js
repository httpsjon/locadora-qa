export function calcularValorLocacao({ valor_diaria, dias }) {
  if (typeof valor_diaria !== 'number' || valor_diaria <= 0) {
    throw new Error('Valor da diária inválido');
  }

  if (!Number.isInteger(dias) || dias < 1 || dias > 30) {
    throw new Error('Quantidade de dias deve ser entre 1 e 30');
  }

  let total = valor_diaria * dias;

  // Desconto progressivo por período de locação
  if (dias >= 15) {
    total *= 0.85; // 15% de desconto para quinzena ou mais
  } else if (dias >= 7) {
    total *= 0.90; // 10% de desconto para semana ou mais
  }

  return Number(total.toFixed(2));
}

export function validarElegibilidadeLocacao({ clienteExiste, possuiLocacaoEmAberto, consoleDisponivel }) {
  if (!clienteExiste) {
    return { permitido: false, motivo: 'Cliente não cadastrado no sistema' };
  }

  if (possuiLocacaoEmAberto) {
    return { permitido: false, motivo: 'Cliente possui locação em aberto ou atrasada' };
  }

  if (!consoleDisponivel) {
    return { permitido: false, motivo: 'Console indisponível no estoque' };
  }

  return { permitido: true, motivo: 'Locação autorizada' };
}

function normalizarDataIso(data) {
  if (!data) return null;

  if (data instanceof Date) {
    if (Number.isNaN(data.getTime())) return null;
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  if (typeof data === 'string') {
    const match = data.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
  }

  return null;
}

export function verificarDevolucaoVencida({ status, data_devolucao_prevista, data_atual }) {
  if (status !== 'Alugado') {
    return status;
  }

  const dataPrevistaIso = normalizarDataIso(data_devolucao_prevista);
  const dataAtualIso = normalizarDataIso(data_atual || new Date());

  if (!dataPrevistaIso || !dataAtualIso) {
    return status;
  }

  return dataPrevistaIso < dataAtualIso ? 'Disponivel' : status;
}

export function validarDevolucaoAntecipada({
  consoleStatus,
  data_locacao,
  data_devolucao_prevista,
  data_devolucao_efetiva,
  valor_total
}) {
  if (consoleStatus !== 'Alugado') {
    return { permitido: false, motivo: 'Esta locação não está ativa para devolução' };
  }

  const dataLocacaoIso = normalizarDataIso(data_locacao);
  const dataPrevistaIso = normalizarDataIso(data_devolucao_prevista);
  const dataEfetivaIso = normalizarDataIso(data_devolucao_efetiva || new Date());

  if (!dataLocacaoIso || !dataPrevistaIso || !dataEfetivaIso) {
    return { permitido: false, motivo: 'Data de devolução informada é inválida' };
  }

  if (dataEfetivaIso < dataLocacaoIso) {
    return { permitido: false, motivo: 'A data de devolução não pode ser anterior à data da locação' };
  }

  if (dataEfetivaIso >= dataPrevistaIso) {
    return { permitido: false, motivo: 'A devolução antecipada deve ocorrer antes da data prevista' };
  }

  return {
    permitido: true,
    valor_total_mantido: Number(valor_total),
    reembolso: 0,
    data_devolucao_efetiva: dataEfetivaIso
  };
}