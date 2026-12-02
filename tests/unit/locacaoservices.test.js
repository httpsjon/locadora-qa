import {
  calcularValorLocacao,
  validarDevolucaoAntecipada,
  validarElegibilidadeLocacao,
  verificarDevolucaoVencida
} from '../../src/services/locacaoService.js';

describe('Serviço de Locação — Cálculo de Valores (Caixa-Preta e Caixa-Branca)', () => {
  test('CT-01: Deve calcular valor integral no limite inferior válido (1 dia)', () => {
    // Arrange
    const entrada = { valor_diaria: 50, dias: 1 };

    // Act
    const resultado = calcularValorLocacao(entrada);

    // Assert
    expect(resultado).toBe(50.00);
  });

  test('CT-02: Deve calcular valor integral no limite superior sem desconto (6 dias)', () => {
    // Arrange
    const entrada = { valor_diaria: 100, dias: 6 };

    // Act
    const resultado = calcularValorLocacao(entrada);

    // Assert
    expect(resultado).toBe(600.00);
  });

  test('CT-03: Deve aplicar 10% de desconto no limite inferior da faixa semanal (7 dias)', () => {
    // Arrange
    const entrada = { valor_diaria: 100, dias: 7 };

    // Act
    const resultado = calcularValorLocacao(entrada);

    // Assert
    expect(resultado).toBe(630.00);
  });

  test('CT-04: Deve manter 10% de desconto no limite superior da faixa semanal (14 dias)', () => {
    // Arrange
    const entrada = { valor_diaria: 100, dias: 14 };

    // Act
    const resultado = calcularValorLocacao(entrada);

    // Assert
    expect(resultado).toBe(1260.00);
  });

  test('CT-05: Deve aplicar 15% de desconto no limite inferior da faixa quinzenal (15 dias)', () => {
    // Arrange
    const entrada = { valor_diaria: 100, dias: 15 };

    // Act
    const resultado = calcularValorLocacao(entrada);

    // Assert
    expect(resultado).toBe(1275.00);
  });

  test('CT-06: Deve aplicar 15% de desconto no limite máximo permitido (30 dias)', () => {
    // Arrange
    const entrada = { valor_diaria: 100, dias: 30 };

    // Act
    const resultado = calcularValorLocacao(entrada);

    // Assert
    expect(resultado).toBe(2550.00);
  });

  test('CT-07: Deve lançar erro quando dias for menor que 1 (limite inferior inválido = 0)', () => {
    // Arrange
    const entrada = { valor_diaria: 50, dias: 0 };

    // Act & Assert
    expect(() => calcularValorLocacao(entrada)).toThrow('Quantidade de dias deve ser entre 1 e 30');
  });

  test('CT-08: Deve lançar erro quando dias for maior que 30 (limite superior inválido = 31)', () => {
    // Arrange
    const entrada = { valor_diaria: 50, dias: 31 };

    // Act & Assert
    expect(() => calcularValorLocacao(entrada)).toThrow('Quantidade de dias deve ser entre 1 e 30');
  });

  test('CT-09: Deve lançar erro quando o valor da diária for zero', () => {
    // Arrange
    const entrada = { valor_diaria: 0, dias: 5 };

    // Act & Assert
    expect(() => calcularValorLocacao(entrada)).toThrow('Valor da diária inválido');
  });

  test('CT-10: Deve lançar erro quando o valor da diária não for numérico', () => {
    // Arrange
    const entrada = { valor_diaria: '50', dias: 5 };

    // Act & Assert
    expect(() => calcularValorLocacao(entrada)).toThrow('Valor da diária inválido');
  });

  test('CT-11: Deve lançar erro quando o valor da diária for negativo', () => {
    // Arrange
    const entrada = { valor_diaria: -10, dias: 5 };

    // Act & Assert
    expect(() => calcularValorLocacao(entrada)).toThrow('Valor da diária inválido');
  });

  test('CT-12: Deve lançar erro quando dias não for um número inteiro', () => {
    // Arrange
    const entrada = { valor_diaria: 50, dias: 7.5 };

    // Act & Assert
    expect(() => calcularValorLocacao(entrada)).toThrow('Quantidade de dias deve ser entre 1 e 30');
  });
});

describe('Serviço de Locação — Tabela de Decisão de Elegibilidade', () => {
  test('R1: Deve autorizar locação quando cliente existe, sem pendências e console disponível', () => {
    // Arrange
    const entrada = {
      clienteExiste: true,
      possuiLocacaoEmAberto: false,
      consoleDisponivel: true
    };

    // Act
    const resultado = validarElegibilidadeLocacao(entrada);

    // Assert
    expect(resultado).toEqual({ permitido: true, motivo: 'Locação autorizada' });
  });

  test('R2: Deve recusar locação quando cliente não está cadastrado', () => {
    // Arrange
    const entrada = {
      clienteExiste: false,
      possuiLocacaoEmAberto: false,
      consoleDisponivel: true
    };

    // Act
    const resultado = validarElegibilidadeLocacao(entrada);

    // Assert
    expect(resultado).toEqual({ permitido: false, motivo: 'Cliente não cadastrado no sistema' });
  });

  test('R3: Deve recusar locação quando cliente possui locação em aberto ou atrasada', () => {
    // Arrange
    const entrada = {
      clienteExiste: true,
      possuiLocacaoEmAberto: true,
      consoleDisponivel: true
    };

    // Act
    const resultado = validarElegibilidadeLocacao(entrada);

    // Assert
    expect(resultado).toEqual({ permitido: false, motivo: 'Cliente possui locação em aberto ou atrasada' });
  });

  test('R4: Deve recusar locação quando console está indisponível', () => {
    // Arrange
    const entrada = {
      clienteExiste: true,
      possuiLocacaoEmAberto: false,
      consoleDisponivel: false
    };

    // Act
    const resultado = validarElegibilidadeLocacao(entrada);

    // Assert
    expect(resultado).toEqual({ permitido: false, motivo: 'Console indisponível no estoque' });
  });

  test('R5: Deve priorizar bloqueio por pendência do cliente mesmo com console indisponível', () => {
    // Arrange
    const entrada = {
      clienteExiste: true,
      possuiLocacaoEmAberto: true,
      consoleDisponivel: false
    };

    // Act
    const resultado = validarElegibilidadeLocacao(entrada);

    // Assert
    expect(resultado).toEqual({ permitido: false, motivo: 'Cliente possui locação em aberto ou atrasada' });
  });

  test('R6: Deve priorizar bloqueio por cliente não cadastrado mesmo com outras restrições', () => {
    // Arrange
    const entrada = {
      clienteExiste: false,
      possuiLocacaoEmAberto: true,
      consoleDisponivel: false
    };

    // Act
    const resultado = validarElegibilidadeLocacao(entrada);

    // Assert
    expect(resultado).toEqual({ permitido: false, motivo: 'Cliente não cadastrado no sistema' });
  });
});

describe('Serviço de Locação — Liberação Automática por Data de Devolução', () => {
  test('DV-01: Deve mudar status de Alugado para Disponivel quando data_devolucao_prevista for menor que data_atual', () => {
    const novoStatus = verificarDevolucaoVencida({
      status: 'Alugado',
      data_devolucao_prevista: '2026-10-28',
      data_atual: '2026-12-02'
    });

    expect(novoStatus).toBe('Disponivel');
  });

  test('DV-02: Deve manter Alugado quando data_devolucao_prevista for igual à data_atual', () => {
    const novoStatus = verificarDevolucaoVencida({
      status: 'Alugado',
      data_devolucao_prevista: '2026-12-02',
      data_atual: '2026-12-02'
    });

    expect(novoStatus).toBe('Alugado');
  });

  test('DV-03: Deve manter Alugado quando data_devolucao_prevista for maior que data_atual', () => {
    const novoStatus = verificarDevolucaoVencida({
      status: 'Alugado',
      data_devolucao_prevista: '2026-12-05',
      data_atual: '2026-12-02'
    });

    expect(novoStatus).toBe('Alugado');
  });

  test('DV-04: Deve manter status original quando console não estiver Alugado', () => {
    const statusManutencao = verificarDevolucaoVencida({
      status: 'Manutencao',
      data_devolucao_prevista: '2026-10-01',
      data_atual: '2026-12-02'
    });

    expect(statusManutencao).toBe('Manutencao');
  });

  test('DV-05: Deve manter Alugado quando data_devolucao_prevista for nula ou inválida', () => {
    const novoStatus = verificarDevolucaoVencida({
      status: 'Alugado',
      data_devolucao_prevista: null,
      data_atual: '2026-12-02'
    });

    expect(novoStatus).toBe('Alugado');
  });

  test('DV-06: Deve aceitar instâncias de Date na comparação', () => {
    const novoStatus = verificarDevolucaoVencida({
      status: 'Alugado',
      data_devolucao_prevista: new Date(2026, 9, 28),
      data_atual: new Date(2026, 11, 2)
    });

    expect(novoStatus).toBe('Disponivel');
  });
});

describe('Serviço de Locação — Devolução Antecipada sem Reembolso', () => {
  test('DA-01: Deve autorizar devolução antecipada e manter valor_total integral sem reembolso', () => {
    const resultado = validarDevolucaoAntecipada({
      consoleStatus: 'Alugado',
      data_locacao: '2026-12-01',
      data_devolucao_prevista: '2026-12-10',
      data_devolucao_efetiva: '2026-12-03',
      valor_total: 810.00
    });

    expect(resultado).toEqual({
      permitido: true,
      valor_total_mantido: 810.00,
      reembolso: 0,
      data_devolucao_efetiva: '2026-12-03'
    });
  });

  test('DA-02: Deve bloquear devolução antecipada quando console não estiver Alugado', () => {
    const resultado = validarDevolucaoAntecipada({
      consoleStatus: 'Disponivel',
      data_locacao: '2026-12-01',
      data_devolucao_prevista: '2026-12-10',
      data_devolucao_efetiva: '2026-12-03',
      valor_total: 500
    });

    expect(resultado).toEqual({
      permitido: false,
      motivo: 'Esta locação não está ativa para devolução'
    });
  });

  test('DA-03: Deve bloquear quando data de devolução for igual ou posterior à prevista', () => {
    const resultado = validarDevolucaoAntecipada({
      consoleStatus: 'Alugado',
      data_locacao: '2026-12-01',
      data_devolucao_prevista: '2026-12-10',
      data_devolucao_efetiva: '2026-12-10',
      valor_total: 500
    });

    expect(resultado).toEqual({
      permitido: false,
      motivo: 'A devolução antecipada deve ocorrer antes da data prevista'
    });
  });

  test('DA-04: Deve bloquear quando data de devolução for anterior à data da locação', () => {
    const resultado = validarDevolucaoAntecipada({
      consoleStatus: 'Alugado',
      data_locacao: '2026-12-02',
      data_devolucao_prevista: '2026-12-10',
      data_devolucao_efetiva: '2026-12-01',
      valor_total: 500
    });

    expect(resultado).toEqual({
      permitido: false,
      motivo: 'A data de devolução não pode ser anterior à data da locação'
    });
  });

  test('DA-05: Deve rejeitar data de devolução inválida', () => {
    const resultado = validarDevolucaoAntecipada({
      consoleStatus: 'Alugado',
      data_locacao: '2026-12-02',
      data_devolucao_prevista: '2026-12-10',
      data_devolucao_efetiva: 'data-invalida',
      valor_total: 500
    });

    expect(resultado).toEqual({
      permitido: false,
      motivo: 'Data de devolução informada é inválida'
    });
  });
});
