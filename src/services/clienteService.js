function calcularDigitoVerificador(digitos, pesoInicial) {
  let soma = 0;
  for (let i = 0; i < pesoInicial - 1; i += 1) {
    soma += Number(digitos[i]) * (pesoInicial - i);
  }
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

export function formatarCpfPadrao(digitos) {
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9, 11)}`;
}

export function validarCpf(cpf) {
  if (typeof cpf !== 'string') {
    return { valido: false, motivo: 'CPF inválido. Informe 11 dígitos no padrão 000.000.000-00' };
  }

  const texto = cpf.trim();
  const formatoValido = /^\d{11}$/.test(texto) || /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(texto);
  if (!formatoValido) {
    return { valido: false, motivo: 'CPF inválido. Informe 11 dígitos no padrão 000.000.000-00' };
  }

  const digitos = texto.replace(/\D/g, '');
  if (/^(\d)\1{10}$/.test(digitos)) {
    return { valido: false, motivo: 'CPF inválido. Não são permitidos todos os dígitos iguais' };
  }

  const dv1 = calcularDigitoVerificador(digitos, 10);
  const dv2 = calcularDigitoVerificador(digitos, 11);

  if (dv1 !== Number(digitos[9]) || dv2 !== Number(digitos[10])) {
    return { valido: false, motivo: 'CPF inválido. Verifique os dígitos informados' };
  }

  return { valido: true, cpfFormatado: formatarCpfPadrao(digitos) };
}
