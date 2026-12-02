import { formatarCpfPadrao, validarCpf } from '../../src/services/clienteService.js';

describe('Serviço de Cliente — Validação de CPF', () => {
  test('CPF-01: Deve aceitar CPF válido formatado no padrão 000.000.000-00', () => {
    const resultado = validarCpf('529.982.247-25');

    expect(resultado).toEqual({
      valido: true,
      cpfFormatado: '529.982.247-25'
    });
  });

  test('CPF-02: Deve aceitar CPF válido apenas com 11 dígitos e retornar formatado', () => {
    const resultado = validarCpf('52998224725');

    expect(resultado).toEqual({
      valido: true,
      cpfFormatado: '529.982.247-25'
    });
  });

  test('CPF-03: Deve rejeitar CPF com menos de 11 dígitos', () => {
    const resultado = validarCpf('123.456.789-0');

    expect(resultado).toEqual({
      valido: false,
      motivo: 'CPF inválido. Informe 11 dígitos no padrão 000.000.000-00'
    });
  });

  test('CPF-04: Deve rejeitar CPF contendo letras ou pontuação incorreta', () => {
    const resultado = validarCpf('529.982.247-2a');

    expect(resultado.valido).toBe(false);
    expect(resultado.motivo).toBe('CPF inválido. Informe 11 dígitos no padrão 000.000.000-00');
  });

  test('CPF-05: Deve rejeitar CPF com todos os dígitos iguais', () => {
    const resultado = validarCpf('111.111.111-11');

    expect(resultado).toEqual({
      valido: false,
      motivo: 'CPF inválido. Não são permitidos todos os dígitos iguais'
    });
  });

  test('CPF-06: Deve rejeitar CPF com dígitos verificadores inválidos', () => {
    const resultado = validarCpf('529.982.247-99');

    expect(resultado).toEqual({
      valido: false,
      motivo: 'CPF inválido. Verifique os dígitos informados'
    });
  });

  test('CPF-07: Deve formatar corretamente 11 dígitos com formatarCpfPadrao', () => {
    expect(formatarCpfPadrao('11144477735')).toBe('111.444.777-35');
  });
});
