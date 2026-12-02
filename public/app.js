const consolesGrid = document.getElementById('consoles-grid');
const selectCliente = document.getElementById('select-cliente');
const inputDataDevolucao = document.getElementById('input-data-devolucao');
const btnConfirmar = document.getElementById('btn-confirmar');
const btnAtualizar = document.getElementById('btn-atualizar');
const formLocacao = document.getElementById('form-locacao');
const feedback = document.getElementById('feedback');
const feedbackListaLocacoes = document.getElementById('feedback-lista-locacoes');
const tabelaLocacoes = document.getElementById('tabela-locacoes');

const resumoConsole = document.getElementById('resumo-console');
const resumoDiaria = document.getElementById('resumo-diaria');
const resumoDias = document.getElementById('resumo-dias');
const resumoDesconto = document.getElementById('resumo-desconto');
const resumoTotal = document.getElementById('resumo-total');

const tabButtons = document.querySelectorAll('.tab-button[data-tab]');
const tabPanels = {
  locacao: document.getElementById('tab-locacao'),
  clientes: document.getElementById('tab-clientes')
};

const formCliente = document.getElementById('form-cliente');
const tituloFormCliente = document.getElementById('titulo-form-cliente');
const btnCancelarEdicaoCliente = document.getElementById('btn-cancelar-edicao-cliente');
const btnCadastrarCliente = document.getElementById('btn-cadastrar-cliente');
const btnAtualizarClientes = document.getElementById('btn-atualizar-clientes');
const feedbackCliente = document.getElementById('feedback-cliente');
const feedbackListaClientes = document.getElementById('feedback-lista-clientes');
const tabelaClientes = document.getElementById('tabela-clientes');

const inputClienteNome = document.getElementById('cliente-nome');
const inputClienteCpf = document.getElementById('cliente-cpf');
const inputClienteTelefone = document.getElementById('cliente-telefone');
const inputClienteEmail = document.getElementById('cliente-email');
const inputClienteRua = document.getElementById('cliente-rua');
const inputClienteNumero = document.getElementById('cliente-numero');
const inputClienteBairro = document.getElementById('cliente-bairro');
const inputClienteCidade = document.getElementById('cliente-cidade');
const inputClienteEstado = document.getElementById('cliente-estado');

const modalLocacao = document.getElementById('modal-locacao');
const tituloModalLocacao = document.getElementById('titulo-modal-locacao');
const formEditarLocacao = document.getElementById('form-editar-locacao');
const editLocacaoCliente = document.getElementById('edit-locacao-cliente');
const editLocacaoConsole = document.getElementById('edit-locacao-console');
const editLocacaoData = document.getElementById('edit-locacao-data');
const editLocacaoHint = document.getElementById('edit-locacao-hint');
const editLocacaoDias = document.getElementById('edit-locacao-dias');
const editLocacaoTotal = document.getElementById('edit-locacao-total');
const feedbackEditarLocacao = document.getElementById('feedback-editar-locacao');
const btnSalvarLocacao = document.getElementById('btn-salvar-locacao');
const btnFecharModalLocacao = document.getElementById('btn-fechar-modal-locacao');
const btnCancelarModalLocacao = document.getElementById('btn-cancelar-modal-locacao');

const modalDevolucao = document.getElementById('modal-devolucao-antecipada');
const tituloModalDevolucao = document.getElementById('titulo-modal-devolucao');
const formDevolucaoAntecipada = document.getElementById('form-devolucao-antecipada');
const devolucaoCliente = document.getElementById('devolucao-cliente');
const devolucaoConsole = document.getElementById('devolucao-console');
const devolucaoPrevista = document.getElementById('devolucao-prevista');
const devolucaoValor = document.getElementById('devolucao-valor');
const devolucaoDataEfetiva = document.getElementById('devolucao-data-efetiva');
const devolucaoHint = document.getElementById('devolucao-hint');
const feedbackDevolucao = document.getElementById('feedback-devolucao-antecipada');
const btnConfirmarDevolucao = document.getElementById('btn-confirmar-devolucao');
const btnFecharModalDevolucao = document.getElementById('btn-fechar-modal-devolucao');
const btnCancelarModalDevolucao = document.getElementById('btn-cancelar-modal-devolucao');

const MS_POR_DIA = 1000 * 60 * 60 * 24;

let consoles = [];
let clientesLista = [];
let locacoesLista = [];
let consoleSelecionadoId = null;
let clienteEmEdicaoId = null;
let locacaoEmEdicao = null;
let locacaoParaDevolucao = null;

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function obterHojeLocal() {
  const agora = new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

function parseDataIsoLocal(dataStr) {
  if (!dataStr) return null;
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  if (!ano || !mes || !dia) return null;
  return new Date(ano, mes - 1, dia);
}

function formatarDataInput(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function adicionarDias(dataBase, dias) {
  const copia = new Date(dataBase.getFullYear(), dataBase.getMonth(), dataBase.getDate());
  copia.setDate(copia.getDate() + dias);
  return copia;
}

function calcularDiasEntre(dataBase, dataAlvoStr) {
  const alvo = parseDataIsoLocal(dataAlvoStr);
  if (!dataBase || !alvo) return null;
  return Math.round((alvo - dataBase) / MS_POR_DIA);
}

function calcularPreviewValor(valorDiaria, dias) {
  let percentualDesconto = 0;
  if (dias >= 15) {
    percentualDesconto = 15;
  } else if (dias >= 7) {
    percentualDesconto = 10;
  }

  const totalBruto = valorDiaria * dias;
  const total = Number((totalBruto * (1 - percentualDesconto / 100)).toFixed(2));
  return { total, percentualDesconto };
}

function configurarLimitesData() {
  const hoje = obterHojeLocal();
  const minData = adicionarDias(hoje, 1);
  const maxData = adicionarDias(hoje, 30);

  inputDataDevolucao.min = formatarDataInput(minData);
  inputDataDevolucao.max = formatarDataInput(maxData);
  if (!inputDataDevolucao.value) {
    inputDataDevolucao.value = formatarDataInput(adicionarDias(hoje, 3));
  }
}

function exibirFeedback(elemento, tipo, mensagem) {
  elemento.hidden = false;
  elemento.className = `feedback ${tipo}`;
  elemento.textContent = mensagem;
}

function limparElementoFeedback(elemento) {
  elemento.hidden = true;
  elemento.textContent = '';
}

function alternarAba(nomeAba) {
  tabButtons.forEach((botao) => {
    const ativa = botao.dataset.tab === nomeAba;
    botao.classList.toggle('active', ativa);
    botao.setAttribute('aria-selected', String(ativa));
  });

  Object.entries(tabPanels).forEach(([chave, painel]) => {
    painel.hidden = chave !== nomeAba;
  });
}

function formatarCpf(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  return digitos
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function validarCpfFront(cpf) {
  const texto = cpf.trim();
  if (!/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(texto)) {
    return { valido: false, motivo: 'CPF inválido. Informe 11 dígitos no padrão 000.000.000-00.' };
  }

  const digitos = texto.replace(/\D/g, '');
  if (/^(\d)\1{10}$/.test(digitos)) {
    return { valido: false, motivo: 'CPF inválido. Não são permitidos todos os dígitos iguais.' };
  }

  const calcDv = (pesoInicial) => {
    let soma = 0;
    for (let i = 0; i < pesoInicial - 1; i += 1) {
      soma += Number(digitos[i]) * (pesoInicial - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  if (calcDv(10) !== Number(digitos[9]) || calcDv(11) !== Number(digitos[10])) {
    return { valido: false, motivo: 'CPF inválido. Verifique os dígitos informados.' };
  }

  return { valido: true };
}

function formatarTelefone(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 10) {
    return digitos
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digitos
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

function obterClasseStatus(status) {
  if (status === 'Disponivel') return 'status-disponivel';
  if (status === 'Alugado') return 'status-alugado';
  return 'status-manutencao';
}

function fecharMenusAcoes() {
  document.querySelectorAll('.action-dropdown:not([hidden])').forEach((menu) => {
    menu.hidden = true;
  });
  document.querySelectorAll('.btn-kebab[aria-expanded="true"]').forEach((botao) => {
    botao.setAttribute('aria-expanded', 'false');
  });
}

function posicionarDropdown(botao, menu) {
  const rect = botao.getBoundingClientRect();
  menu.style.left = '0px';
  menu.style.top = '0px';
  menu.hidden = false;

  const menuRect = menu.getBoundingClientRect();
  const espacoAbaixo = window.innerHeight - rect.bottom;
  const top = espacoAbaixo >= menuRect.height + 8
    ? rect.bottom + 4
    : Math.max(8, rect.top - menuRect.height - 4);
  const left = Math.max(8, rect.right - menuRect.width);

  menu.style.top = `${top}px`;
  menu.style.left = `${left}px`;
}

function criarIconeTresPontinhos() {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');

  for (const cy of [5, 12, 19]) {
    const circle = document.createElementNS(svgNs, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', String(cy));
    circle.setAttribute('r', '2');
    svg.appendChild(circle);
  }

  return svg;
}

function criarItemMenuAcao(texto, classeExtra, onClick, disabled = false, title = '') {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = `action-item${classeExtra ? ` ${classeExtra}` : ''}`;
  item.setAttribute('role', 'menuitem');
  item.disabled = disabled;
  if (title) item.title = title;
  item.textContent = texto;
  item.addEventListener('click', () => {
    if (disabled) return;
    fecharMenusAcoes();
    onClick();
  });
  return item;
}

function criarMenuAcoes({ label, itens }) {
  const container = document.createElement('div');
  container.className = 'action-menu';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'btn-kebab';
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-label', label);
  trigger.appendChild(criarIconeTresPontinhos());

  const menu = document.createElement('div');
  menu.className = 'action-dropdown';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  menu.append(
    ...itens.map((item) =>
      criarItemMenuAcao(item.texto, item.classe || '', item.onClick, Boolean(item.disabled), item.title || '')
    )
  );

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    const estavaAberto = !menu.hidden;
    fecharMenusAcoes();

    if (!estavaAberto) {
      trigger.setAttribute('aria-expanded', 'true');
      posicionarDropdown(trigger, menu);
    }
  });

  container.append(trigger, menu);
  return container;
}

function renderizarConsoles() {
  consolesGrid.replaceChildren();

  if (consoles.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'empty-state';
    vazio.textContent = 'Nenhum console cadastrado.';
    consolesGrid.appendChild(vazio);
    return;
  }

  for (const item of consoles) {
    const disponivel = item.status === 'Disponivel';
    const selecionado = item.id_console === consoleSelecionadoId && disponivel;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `console-card${selecionado ? ' selected' : ''}`;
    card.disabled = !disponivel;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(selecionado));

    const top = document.createElement('div');
    top.className = 'console-card-top';

    const nome = document.createElement('span');
    nome.className = 'console-name';
    nome.textContent = item.modelo;

    const badge = document.createElement('span');
    badge.className = `status-badge ${obterClasseStatus(item.status)}`;
    badge.textContent = item.status;

    top.append(nome, badge);

    const filial = document.createElement('div');
    filial.className = 'console-meta';
    filial.textContent = `${item.filial_nome} • Série ${item.numero_serie}`;

    card.append(top, filial);

    if (item.status === 'Alugado' && item.data_devolucao_prevista) {
      const retorno = document.createElement('div');
      retorno.className = 'console-return';
      retorno.textContent = `Previsão de retorno: ${formatarDataBr(item.data_devolucao_prevista)}`;
      card.appendChild(retorno);
    }

    const preco = document.createElement('div');
    preco.className = 'console-price';
    preco.textContent = `${formatarMoeda(item.valor_diaria)} / dia`;

    card.appendChild(preco);

    card.addEventListener('click', () => {
      consoleSelecionadoId = item.id_console;
      limparElementoFeedback(feedback);
      renderizarConsoles();
      atualizarResumo();
    });

    consolesGrid.appendChild(card);
  }
}

function atualizarResumo() {
  const item = consoles.find((c) => c.id_console === consoleSelecionadoId && c.status === 'Disponivel');
  const dias = calcularDiasEntre(obterHojeLocal(), inputDataDevolucao.value);
  const diasValidos = Number.isInteger(dias) && dias >= 1 && dias <= 30;
  const clienteSelecionado = Boolean(selectCliente.value);

  if (!item) {
    resumoConsole.textContent = 'Nenhum selecionado';
    resumoDiaria.textContent = '—';
    resumoDias.textContent = diasValidos ? `${dias} dia(s)` : 'Data inválida';
    resumoDesconto.textContent = '—';
    resumoTotal.textContent = 'R$ 0,00';
    btnConfirmar.disabled = true;
    return;
  }

  resumoConsole.textContent = `${item.modelo} (${item.filial_nome})`;
  resumoDiaria.textContent = formatarMoeda(item.valor_diaria);

  if (!diasValidos) {
    resumoDias.textContent = 'Selecione entre 1 e 30 dias';
    resumoDesconto.textContent = '—';
    resumoTotal.textContent = 'R$ 0,00';
    btnConfirmar.disabled = true;
    return;
  }

  const { total, percentualDesconto } = calcularPreviewValor(Number(item.valor_diaria), dias);
  resumoDias.textContent = `${dias} dia(s)`;
  resumoDesconto.textContent = percentualDesconto > 0 ? `${percentualDesconto}%` : 'Sem desconto';
  resumoTotal.textContent = formatarMoeda(total);
  btnConfirmar.disabled = !clienteSelecionado;
}

function renderizarSelectClientes(selectEl, clientes, idSelecionadoPreferido = null, incluirPlaceholder = true) {
  const valorAtual = idSelecionadoPreferido ? String(idSelecionadoPreferido) : selectEl.value;
  selectEl.replaceChildren();

  if (incluirPlaceholder) {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Selecione um cliente...';
    selectEl.appendChild(placeholder);
  }

  for (const cliente of clientes) {
    const option = document.createElement('option');
    option.value = String(cliente.id_cliente);
    option.textContent = `${cliente.nome} (${cliente.cpf})`;
    selectEl.appendChild(option);
  }

  if (valorAtual && clientes.some((c) => String(c.id_cliente) === valorAtual)) {
    selectEl.value = valorAtual;
  }
}

function iniciarEdicaoCliente(cliente) {
  clienteEmEdicaoId = cliente.id_cliente;
  tituloFormCliente.textContent = `Editar Cliente #${cliente.id_cliente}`;
  btnCadastrarCliente.textContent = 'Salvar Alterações';
  btnCancelarEdicaoCliente.hidden = false;
  limparElementoFeedback(feedbackCliente);

  inputClienteNome.value = cliente.nome || '';
  inputClienteCpf.value = formatarCpf(cliente.cpf || '');
  inputClienteTelefone.value = cliente.telefone ? formatarTelefone(cliente.telefone) : '';
  inputClienteEmail.value = cliente.email || '';
  inputClienteRua.value = cliente.rua || '';
  inputClienteNumero.value = cliente.numero || '';
  inputClienteBairro.value = cliente.bairro || '';
  inputClienteCidade.value = cliente.cidade || '';
  inputClienteEstado.value = cliente.estado || '';

  inputClienteNome.focus();
}

function encerrarEdicaoCliente() {
  clienteEmEdicaoId = null;
  tituloFormCliente.textContent = 'Cadastrar Novo Cliente';
  btnCadastrarCliente.textContent = 'Cadastrar Cliente';
  btnCancelarEdicaoCliente.hidden = true;
  formCliente.reset();
}

async function removerCliente(cliente) {
  limparElementoFeedback(feedbackListaClientes);
  const confirmado = window.confirm(`Deseja realmente excluir o cliente "${cliente.nome}" (#${cliente.id_cliente})?`);
  if (!confirmado) return;

  try {
    const response = await fetch(`/clientes/${cliente.id_cliente}`, { method: 'DELETE' });
    const dados = await response.json();

    if (!response.ok) {
      exibirFeedback(feedbackListaClientes, 'error', dados.erro || 'Não foi possível excluir o cliente.');
      return;
    }

    if (clienteEmEdicaoId === cliente.id_cliente) {
      encerrarEdicaoCliente();
    }

    exibirFeedback(feedbackListaClientes, 'success', `Cliente "${cliente.nome}" excluído com sucesso.`);
    await carregarClientes();
  } catch {
    exibirFeedback(feedbackListaClientes, 'error', 'Erro de comunicação com o servidor.');
  }
}

function renderizarTabelaClientes(clientes) {
  tabelaClientes.replaceChildren();

  if (clientes.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'empty-state';
    td.textContent = 'Nenhum cliente cadastrado.';
    tr.appendChild(td);
    tabelaClientes.appendChild(tr);
    return;
  }

  for (const cli of clientes) {
    const tr = document.createElement('tr');
    const cidadeUf = cli.cidade && cli.estado ? `${cli.cidade}/${cli.estado}` : '—';
    const valores = [
      `#${cli.id_cliente}`,
      cli.nome,
      cli.cpf,
      cli.telefone || '—',
      cli.email || '—',
      cidadeUf
    ];

    for (const texto of valores) {
      const td = document.createElement('td');
      td.textContent = texto;
      tr.appendChild(td);
    }

    const tdAcoes = document.createElement('td');
    const acoes = document.createElement('div');
    acoes.className = 'actions-cell';
    acoes.appendChild(
      criarMenuAcoes({
        label: `Ações do cliente ${cli.nome}`,
        itens: [
          { texto: 'Editar', onClick: () => iniciarEdicaoCliente(cli) },
          { texto: 'Excluir', classe: 'action-item-danger', onClick: () => removerCliente(cli) }
        ]
      })
    );
    tdAcoes.appendChild(acoes);
    tr.appendChild(tdAcoes);

    tabelaClientes.appendChild(tr);
  }
}

async function carregarClientes(idSelecionadoPreferido = null) {
  const res = await fetch('/clientes');
  clientesLista = await res.json();
  renderizarSelectClientes(selectCliente, clientesLista, idSelecionadoPreferido, true);
  renderizarTabelaClientes(clientesLista);
  atualizarResumo();
}

async function carregarConsoles() {
  const res = await fetch('/consoles');
  consoles = await res.json();

  if (!consoles.some((c) => c.id_console === consoleSelecionadoId && c.status === 'Disponivel')) {
    const primeiroDisponivel = consoles.find((c) => c.status === 'Disponivel');
    consoleSelecionadoId = primeiroDisponivel ? primeiroDisponivel.id_console : null;
  }

  renderizarConsoles();
  atualizarResumo();
}

function formatarDataBr(valor) {
  if (!valor) return '—';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [ano, mes, dia] = valor.split('-');
    return `${dia}/${mes}/${ano}`;
  }
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleDateString('pt-BR');
}

function atualizarPreviewModalLocacao() {
  if (!locacaoEmEdicao) return;
  const dataBase = parseDataIsoLocal(locacaoEmEdicao.data_locacao_iso) || obterHojeLocal();
  const dias = calcularDiasEntre(dataBase, editLocacaoData.value);
  const itemConsole = consoles.find((c) => c.id_console === Number(editLocacaoConsole.value));

  if (!itemConsole || !Number.isInteger(dias) || dias < 1 || dias > 30) {
    editLocacaoDias.textContent = 'Selecione entre 1 e 30 dias';
    editLocacaoTotal.textContent = 'R$ 0,00';
    btnSalvarLocacao.disabled = true;
    return;
  }

  const { total } = calcularPreviewValor(Number(itemConsole.valor_diaria), dias);
  editLocacaoDias.textContent = `${dias} dia(s)`;
  editLocacaoTotal.textContent = formatarMoeda(total);
  btnSalvarLocacao.disabled = false;
}

function abrirModalEdicaoLocacao(locacao) {
  locacaoEmEdicao = locacao;
  limparElementoFeedback(feedbackEditarLocacao);
  tituloModalLocacao.textContent = `Editar Locação #${locacao.id_locacao}`;

  renderizarSelectClientes(editLocacaoCliente, clientesLista, locacao.id_cliente, false);

  editLocacaoConsole.replaceChildren();
  for (const item of consoles) {
    const disponivelOuAtual = item.status === 'Disponivel' || item.id_console === locacao.id_console;
    const option = document.createElement('option');
    option.value = String(item.id_console);
    option.disabled = !disponivelOuAtual;
    option.textContent = `${item.modelo} (${item.filial_nome}) — ${formatarMoeda(item.valor_diaria)}/dia`;
    editLocacaoConsole.appendChild(option);
  }
  if (locacao.id_console) {
    editLocacaoConsole.value = String(locacao.id_console);
  }

  const dataBase = parseDataIsoLocal(locacao.data_locacao_iso) || obterHojeLocal();
  editLocacaoData.min = formatarDataInput(adicionarDias(dataBase, 1));
  editLocacaoData.max = formatarDataInput(adicionarDias(dataBase, 30));
  editLocacaoData.value = locacao.data_devolucao_iso || formatarDataInput(adicionarDias(dataBase, Number(locacao.dias) || 1));
  editLocacaoHint.textContent = `Data da locação: ${formatarDataBr(locacao.data_locacao_iso || locacao.data_locacao)} (1 a 30 dias).`;

  atualizarPreviewModalLocacao();
  modalLocacao.hidden = false;
}

function fecharModalEdicaoLocacao() {
  locacaoEmEdicao = null;
  modalLocacao.hidden = true;
  limparElementoFeedback(feedbackEditarLocacao);
}

function podeDevolverAntecipado(locacao) {
  if (!locacao.ativa || !locacao.data_devolucao_iso) return false;
  return formatarDataInput(obterHojeLocal()) < locacao.data_devolucao_iso;
}

function atualizarResumoDevolucao() {
  if (!locacaoParaDevolucao) return;
  const prevista = parseDataIsoLocal(locacaoParaDevolucao.data_devolucao_iso);
  const diasAntecipados = calcularDiasEntre(parseDataIsoLocal(devolucaoDataEfetiva.value), locacaoParaDevolucao.data_devolucao_iso);

  if (!prevista || !Number.isInteger(diasAntecipados) || diasAntecipados < 1) {
    devolucaoHint.textContent = 'Informe uma data anterior à devolução prevista.';
    btnConfirmarDevolucao.disabled = true;
    return;
  }

  devolucaoHint.textContent = `Antecipação de ${diasAntecipados} dia(s) antes do prazo previsto (sem reembolso).`;
  btnConfirmarDevolucao.disabled = false;
}

function abrirModalDevolucaoAntecipada(locacao) {
  locacaoParaDevolucao = locacao;
  limparElementoFeedback(feedbackDevolucao);
  tituloModalDevolucao.textContent = `Devolução Antecipada — Locação #${locacao.id_locacao}`;
  devolucaoCliente.textContent = locacao.cliente_nome || `Cliente #${locacao.id_cliente}`;
  devolucaoConsole.textContent = locacao.console_modelo || `Console #${locacao.id_console}`;
  devolucaoPrevista.textContent = formatarDataBr(locacao.data_devolucao_iso || locacao.data_devolucao_prevista);
  devolucaoValor.textContent = formatarMoeda(locacao.valor_total);

  const dataMin = parseDataIsoLocal(locacao.data_locacao_iso) || obterHojeLocal();
  const dataPrevista = parseDataIsoLocal(locacao.data_devolucao_iso) || obterHojeLocal();
  const dataMax = adicionarDias(dataPrevista, -1);
  const hoje = obterHojeLocal();

  devolucaoDataEfetiva.min = formatarDataInput(dataMin);
  devolucaoDataEfetiva.max = formatarDataInput(dataMax);
  const padrao = hoje >= dataMin && hoje <= dataMax ? hoje : dataMax;
  devolucaoDataEfetiva.value = formatarDataInput(padrao);

  atualizarResumoDevolucao();
  modalDevolucao.hidden = false;
}

function fecharModalDevolucaoAntecipada() {
  locacaoParaDevolucao = null;
  modalDevolucao.hidden = true;
  limparElementoFeedback(feedbackDevolucao);
}

async function removerLocacao(locacao) {
  limparElementoFeedback(feedbackListaLocacoes);
  const confirmado = window.confirm(`Deseja realmente excluir a locação #${locacao.id_locacao}?`);
  if (!confirmado) return;

  try {
    const response = await fetch(`/locacoes/${locacao.id_locacao}`, { method: 'DELETE' });
    const dados = await response.json();

    if (!response.ok) {
      exibirFeedback(feedbackListaLocacoes, 'error', dados.erro || 'Não foi possível excluir a locação.');
      return;
    }

    exibirFeedback(feedbackListaLocacoes, 'success', `Locação #${locacao.id_locacao} excluída com sucesso.`);
    await Promise.all([carregarConsoles(), carregarLocacoes()]);
  } catch {
    exibirFeedback(feedbackListaLocacoes, 'error', 'Erro de comunicação com o servidor.');
  }
}

async function carregarLocacoes() {
  const res = await fetch('/locacoes');
  locacoesLista = await res.json();
  tabelaLocacoes.replaceChildren();

  if (locacoesLista.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 10;
    td.className = 'empty-state';
    td.textContent = 'Nenhuma locação registrada.';
    tr.appendChild(td);
    tabelaLocacoes.appendChild(tr);
    return;
  }

  for (const loc of locacoesLista) {
    const tr = document.createElement('tr');
    const valores = [
      `#${loc.id_locacao}`,
      loc.cliente_nome || `Cliente #${loc.id_cliente}`,
      loc.console_modelo || (loc.id_console ? `Console #${loc.id_console}` : '—'),
      loc.filial_nome || `Filial #${loc.id_filial}`,
      formatarDataBr(loc.data_locacao_iso || loc.data_locacao),
      formatarDataBr(loc.data_devolucao_iso || loc.data_devolucao_prevista),
      `${loc.dias} dia(s)`,
      formatarMoeda(loc.valor_total)
    ];

    for (const texto of valores) {
      const td = document.createElement('td');
      td.textContent = texto;
      tr.appendChild(td);
    }

    const tdStatus = document.createElement('td');
    const badgeStatus = document.createElement('span');
    badgeStatus.className = `status-badge ${loc.ativa ? 'status-em-aberto' : 'status-finalizada'}`;
    badgeStatus.textContent = loc.ativa ? 'Em Aberto' : 'Finalizada';
    tdStatus.appendChild(badgeStatus);
    tr.appendChild(tdStatus);

    const permiteAntecipar = podeDevolverAntecipado(loc);
    const itensMenu = [
      {
        texto: 'Antecipar devolução',
        disabled: !permiteAntecipar,
        title: permiteAntecipar
          ? 'Registrar devolução antecipada sem reembolso'
          : 'Disponível apenas para locações Em Aberto antes da data prevista',
        onClick: () => abrirModalDevolucaoAntecipada(loc)
      },
      { texto: 'Editar', onClick: () => abrirModalEdicaoLocacao(loc) },
      { texto: 'Excluir', classe: 'action-item-danger', onClick: () => removerLocacao(loc) }
    ];

    const tdAcoes = document.createElement('td');
    const acoes = document.createElement('div');
    acoes.className = 'actions-cell';
    acoes.appendChild(
      criarMenuAcoes({
        label: `Ações da locação #${loc.id_locacao}`,
        itens: itensMenu
      })
    );
    tdAcoes.appendChild(acoes);
    tr.appendChild(tdAcoes);

    tabelaLocacoes.appendChild(tr);
  }
}

tabButtons.forEach((botao) => {
  botao.addEventListener('click', () => {
    alternarAba(botao.dataset.tab);
  });
});

inputClienteCpf.addEventListener('input', () => {
  inputClienteCpf.value = formatarCpf(inputClienteCpf.value);
});

inputClienteTelefone.addEventListener('input', () => {
  inputClienteTelefone.value = formatarTelefone(inputClienteTelefone.value);
});

inputClienteEstado.addEventListener('input', () => {
  inputClienteEstado.value = inputClienteEstado.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
});

document.querySelectorAll('.chip[data-dias]').forEach((botao) => {
  botao.addEventListener('click', () => {
    const dias = Number(botao.dataset.dias);
    inputDataDevolucao.value = formatarDataInput(adicionarDias(obterHojeLocal(), dias));
    limparElementoFeedback(feedback);
    atualizarResumo();
  });
});

selectCliente.addEventListener('change', () => {
  limparElementoFeedback(feedback);
  atualizarResumo();
});

inputDataDevolucao.addEventListener('change', () => {
  limparElementoFeedback(feedback);
  atualizarResumo();
});

btnAtualizar.addEventListener('click', async () => {
  limparElementoFeedback(feedback);
  limparElementoFeedback(feedbackListaLocacoes);
  await Promise.all([carregarConsoles(), carregarLocacoes()]);
});

btnAtualizarClientes.addEventListener('click', async () => {
  limparElementoFeedback(feedbackCliente);
  limparElementoFeedback(feedbackListaClientes);
  await carregarClientes();
});

btnCancelarEdicaoCliente.addEventListener('click', () => {
  limparElementoFeedback(feedbackCliente);
  encerrarEdicaoCliente();
});

editLocacaoConsole.addEventListener('change', atualizarPreviewModalLocacao);
editLocacaoData.addEventListener('change', atualizarPreviewModalLocacao);
btnFecharModalLocacao.addEventListener('click', fecharModalEdicaoLocacao);
btnCancelarModalLocacao.addEventListener('click', fecharModalEdicaoLocacao);

modalLocacao.addEventListener('click', (event) => {
  if (event.target === modalLocacao) {
    fecharModalEdicaoLocacao();
  }
});

devolucaoDataEfetiva.addEventListener('change', atualizarResumoDevolucao);
btnFecharModalDevolucao.addEventListener('click', fecharModalDevolucaoAntecipada);
btnCancelarModalDevolucao.addEventListener('click', fecharModalDevolucaoAntecipada);

modalDevolucao.addEventListener('click', (event) => {
  if (event.target === modalDevolucao) {
    fecharModalDevolucaoAntecipada();
  }
});

formDevolucaoAntecipada.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!locacaoParaDevolucao) return;
  limparElementoFeedback(feedbackDevolucao);
  btnConfirmarDevolucao.disabled = true;

  try {
    const response = await fetch(`/locacoes/${locacaoParaDevolucao.id_locacao}/devolucao-antecipada`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data_devolucao_efetiva: devolucaoDataEfetiva.value
      })
    });

    const dados = await response.json();

    if (!response.ok) {
      exibirFeedback(feedbackDevolucao, 'error', dados.erro || 'Não foi possível registrar a devolução antecipada.');
      return;
    }

    const idDevolvido = locacaoParaDevolucao.id_locacao;
    fecharModalDevolucaoAntecipada();
    exibirFeedback(
      feedbackListaLocacoes,
      'success',
      `Devolução antecipada da locação #${idDevolvido} confirmada! Console disponível novamente. Valor mantido sem reembolso: ${formatarMoeda(dados.valor_total)}.`
    );
    await Promise.all([carregarConsoles(), carregarLocacoes()]);
  } catch {
    exibirFeedback(feedbackDevolucao, 'error', 'Erro de comunicação com o servidor.');
  } finally {
    btnConfirmarDevolucao.disabled = false;
  }
});

formLocacao.addEventListener('submit', async (event) => {
  event.preventDefault();
  limparElementoFeedback(feedback);

  const item = consoles.find((c) => c.id_console === consoleSelecionadoId && c.status === 'Disponivel');
  const dias = calcularDiasEntre(obterHojeLocal(), inputDataDevolucao.value);

  if (!item || !selectCliente.value || !Number.isInteger(dias) || dias < 1 || dias > 30) {
    exibirFeedback(
      feedback,
      'error',
      'Selecione um cliente, um console disponível e uma data de devolução válida (1 a 30 dias).'
    );
    return;
  }

  btnConfirmar.disabled = true;

  try {
    const response = await fetch('/locacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_cliente: Number(selectCliente.value),
        id_console: item.id_console,
        id_filial: item.id_filial,
        dias
      })
    });

    const dados = await response.json();

    if (!response.ok) {
      exibirFeedback(feedback, 'error', dados.erro || 'Não foi possível concluir a locação.');
      return;
    }

    exibirFeedback(
      feedback,
      'success',
      `Locação #${dados.id_locacao} confirmada! Total: ${formatarMoeda(dados.valor_total)} para ${dados.dias} dia(s).`
    );

    await Promise.all([carregarConsoles(), carregarLocacoes()]);
  } catch {
    exibirFeedback(feedback, 'error', 'Erro de comunicação com o servidor.');
  } finally {
    atualizarResumo();
  }
});

formEditarLocacao.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!locacaoEmEdicao) return;
  limparElementoFeedback(feedbackEditarLocacao);

  const dataBase = parseDataIsoLocal(locacaoEmEdicao.data_locacao_iso) || obterHojeLocal();
  const dias = calcularDiasEntre(dataBase, editLocacaoData.value);

  if (!Number.isInteger(dias) || dias < 1 || dias > 30) {
    exibirFeedback(feedbackEditarLocacao, 'error', 'Selecione uma data entre 1 e 30 dias após a locação.');
    return;
  }

  btnSalvarLocacao.disabled = true;

  try {
    const response = await fetch(`/locacoes/${locacaoEmEdicao.id_locacao}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_cliente: Number(editLocacaoCliente.value),
        id_console: Number(editLocacaoConsole.value),
        dias
      })
    });

    const dados = await response.json();

    if (!response.ok) {
      exibirFeedback(feedbackEditarLocacao, 'error', dados.erro || 'Não foi possível atualizar a locação.');
      return;
    }

    const idAtualizado = locacaoEmEdicao.id_locacao;
    fecharModalEdicaoLocacao();
    exibirFeedback(
      feedbackListaLocacoes,
      'success',
      `Locação #${idAtualizado} atualizada! Novo total: ${formatarMoeda(dados.valor_total)} (${dados.dias} dia(s)).`
    );
    await Promise.all([carregarConsoles(), carregarLocacoes()]);
  } catch {
    exibirFeedback(feedbackEditarLocacao, 'error', 'Erro de comunicação com o servidor.');
  } finally {
    btnSalvarLocacao.disabled = false;
  }
});

formCliente.addEventListener('submit', async (event) => {
  event.preventDefault();
  limparElementoFeedback(feedbackCliente);

  const validacaoCpf = validarCpfFront(inputClienteCpf.value);
  if (!validacaoCpf.valido) {
    exibirFeedback(feedbackCliente, 'error', validacaoCpf.motivo);
    inputClienteCpf.focus();
    return;
  }

  btnCadastrarCliente.disabled = true;

  try {
    const payload = {
      nome: inputClienteNome.value,
      cpf: inputClienteCpf.value,
      telefone: inputClienteTelefone.value,
      email: inputClienteEmail.value,
      endereco: {
        rua: inputClienteRua.value,
        numero: inputClienteNumero.value,
        bairro: inputClienteBairro.value,
        cidade: inputClienteCidade.value,
        estado: inputClienteEstado.value
      }
    };

    const editando = clienteEmEdicaoId !== null;
    const url = editando ? `/clientes/${clienteEmEdicaoId}` : '/clientes';
    const method = editando ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const dados = await response.json();

    if (!response.ok) {
      exibirFeedback(feedbackCliente, 'error', dados.erro || 'Não foi possível salvar os dados do cliente.');
      return;
    }

    encerrarEdicaoCliente();
    exibirFeedback(
      feedbackCliente,
      'success',
      editando
        ? `Cliente "${dados.nome}" (#${dados.id_cliente}) atualizado com sucesso!`
        : `Cliente "${dados.nome}" (#${dados.id_cliente}) cadastrado com sucesso!`
    );
    await Promise.all([carregarClientes(dados.id_cliente), carregarLocacoes()]);
  } catch {
    exibirFeedback(feedbackCliente, 'error', 'Erro de comunicação com o servidor.');
  } finally {
    btnCadastrarCliente.disabled = false;
  }
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.action-menu')) {
    fecharMenusAcoes();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    fecharMenusAcoes();
  }
});

window.addEventListener('scroll', fecharMenusAcoes, true);
window.addEventListener('resize', fecharMenusAcoes);

async function inicializar() {
  configurarLimitesData();
  try {
    await Promise.all([carregarClientes(), carregarConsoles(), carregarLocacoes()]);
  } catch {
    exibirFeedback(feedback, 'error', 'Erro ao carregar dados iniciais do servidor.');
  }
}

inicializar();
