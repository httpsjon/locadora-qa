# 5. Análise de Caixa-Branca, Testes Automatizados e Integração (`Etapas 5, 6 e 9`)

## 5.1 Análise de Caixa-Branca (`Etapa 5`)

### Componente 1: `calcularValorLocacao` — [`src/services/locacaoService.js`](../src/services/locacaoService.js#L1-L20)
```js
 1: export function calcularValorLocacao({ valor_diaria, dias }) {
 2:   if (typeof valor_diaria !== 'number' || valor_diaria <= 0) {
 3:     throw new Error('Valor da diária inválido');
 4:   }
 6:   if (!Number.isInteger(dias) || dias < 1 || dias > 30) {
 7:     throw new Error('Quantidade de dias deve ser entre 1 e 30');
 8:   }
10:   let total = valor_diaria * dias;
13:   if (dias >= 15) {
14:     total *= 0.85;
15:   } else if (dias >= 7) {
16:     total *= 0.90;
17:   }
19:   return Number(total.toFixed(2));
20: }
```
* **Estruturas condicionais e condições lógicas:**
  1. Linha 2: `typeof valor_diaria !== 'number' || valor_diaria <= 0` — condição composta por curto-circuito (`CT-10` exercita `'50'`; `CT-09` e `CT-11` exercitam `0` e `-10`).
  2. Linha 6: `!Number.isInteger(dias) || dias < 1 || dias > 30` — condição tripla (`CT-12` exercita `7.5`; `CT-07` exercita `0`; `CT-08` exercita `31`).
  3. Linhas 13–17: cadeia `if (dias >= 15)` / `else if (dias >= 7)` / ramo implícito `else` (`1–6` dias), exercitados respectivamente por `CT-05`/`CT-06`, `CT-03`/`CT-04` e `CT-01`/`CT-02`.

### Componente 2: `validarElegibilidadeLocacao` — [`src/services/locacaoService.js`](../src/services/locacaoService.js#L22-L36)
* Possui 4 saídas (`early returns`) em ordem estrita de prioridade: `!clienteExiste` $\rightarrow$ `possuiLocacaoEmAberto` $\rightarrow$ `!consoleDisponivel` $\rightarrow$ autorizado.
* Além de `R1`–`R4` (um caso por retorno), `R5` e `R6` comprovam a precedência quando múltiplas restrições ocorrem simultaneamente.

### Componente 3: `verificarDevolucaoVencida` e `validarDevolucaoAntecipada` — [`src/services/locacaoService.js`](../src/services/locacaoService.js#L38-L105)
```js
57: export function verificarDevolucaoVencida({ status, data_devolucao_prevista, data_atual }) {
58:   if (status !== 'Alugado') return status;
62:   const dataPrevistaIso = normalizarDataIso(data_devolucao_prevista);
63:   const dataAtualIso = normalizarDataIso(data_atual || new Date());
65:   if (!dataPrevistaIso || !dataAtualIso) return status;
69:   return dataPrevistaIso < dataAtualIso ? 'Disponivel' : status;
70: }
```
* **Caminhos internos analisados:**
  * `normalizarDataIso` trata três ramos: entrada ausente, instância `Date` (verificando `Number.isNaN`) e `string` via regex `/^(\d{4}-\d{2}-\d{2})/` (a linha `54`, fallback final para outros tipos, permaneceu sem execução nos testes diretos).
  * `verificarDevolucaoVencida` separa explicitamente `<` (`'Disponivel'`) de `===` e `>` (`'Alugado'`), exercitados em `DV-01`–`DV-06`.
  * `validarDevolucaoAntecipada` (linhas 72–105) implementa 5 caminhos (`early returns` nas linhas 79, 87, 91, 95 e retorno de sucesso nas linhas 99–104), todos cobertos por `DA-01`–`DA-05`, garantindo `reembolso: 0` e preservação integral de `valor_total`.

### Componente 4: `validarCpf` — [`src/services/clienteService.js`](../src/services/clienteService.js#L14-L38)
```js
14: export function validarCpf(cpf) {
15:   if (typeof cpf !== 'string') {
16:     return { valido: false, motivo: 'CPF inválido. Informe 11 dígitos no padrão 000.000.000-00' };
17:   }
19:   const texto = cpf.trim();
20:   const formatoValido = /^\d{11}$/.test(texto) || /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(texto);
21:   if (!formatoValido) { ... }
25:   const digitos = texto.replace(/\D/g, '');
26:   if (/^(\d)\1{10}$/.test(digitos)) { ... }
30:   const dv1 = calcularDigitoVerificador(digitos, 10);
31:   const dv2 = calcularDigitoVerificador(digitos, 11);
33:   if (dv1 !== Number(digitos[9]) || dv2 !== Number(digitos[10])) { ... }
37:   return { valido: true, cpfFormatado: formatarCpfPadrao(digitos) };
38: }
```
* **Como a estrutura interna guiou os testes:** a verificação em estágios motivou casos separados para cada filtro: formato com 11 dígitos sem máscara (`CPF-02`) e com máscara (`CPF-01`), tamanho insuficiente (`CPF-03`), letras (`CPF-04`), dígitos repetidos (`CPF-05`) e falha de dígito verificador (`CPF-06`). A linha `16` (`typeof cpf !== 'string'`) permaneceu não coberta por não haver teste unitário passando tipo não-string diretamente para `validarCpf`.

### Componente 5: Controladores HTTP — [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js) e [`src/controllers/clienteController.js`](../src/controllers/clienteController.js)
* **Dependências entre componentes:**
  * `locacaoController.js` orquestra `atualizarStatusConsolesVencidos`, `criarLocacao`, `atualizarLocacao`, `excluirLocacao`, `devolverLocacaoAntecipada`, `listarLocacoes` e `listarConsoles` com transações MySQL (`pool.getConnection()`, `beginTransaction()`, `commit()`, `rollback()`).
  * `clienteController.js` orquestra `listarClientes`, `criarCliente`, `atualizarCliente` e `excluirCliente`, delegando validação de CPF a `clienteService.js` e limpando endereços órfãos em `removerEnderecoSeOrfao`.

---

## 5.2 Implementação dos Testes Automatizados (`Seção 5.5 / Etapa 6`)
* **Framework e justificativa:** **Jest `^30.5.2`** (executado com `NODE_OPTIONS=--experimental-vm-modules` para ES Modules) + **Supertest `^7.3.2`** + **Istanbul** (`--coverage`).
* **Arquivos de teste:**
  * [`tests/unit/locacaoservices.test.js`](../tests/unit/locacaoservices.test.js): **29 testes unitários** (`CT-01`–`CT-12`, `R1`–`R6`, `DV-01`–`DV-06`, `DA-01`–`DA-05`) no padrão **AAA (Arrange, Act, Assert)**.
  * [`tests/unit/clienteService.test.js`](../tests/unit/clienteService.test.js): **7 testes unitários** (`CPF-01`–`CPF-07`) no padrão **AAA**.
  * [`tests/integration/locacaoApi.test.js`](../tests/integration/locacaoApi.test.js): **25 testes de integração** HTTP + MySQL (`IT-01`–`IT-25`), isolados com `beforeAll`, `afterEach` e `afterAll`.
* **Comandos de execução:**
  * `npm test` — executa as 3 suítes (61 testes).
  * `npm run test:cov` — executa as 3 suítes e gera relatório de cobertura em `coverage/`.

---

## 5.3 Testes de Componentes e Integração (`Etapa 9`)
* **Testes de componente isolado:** `locacaoService.js` e `clienteService.js` são testados sem dependência de banco ou rede.
* **Interação entre componentes na integração (`locacaoApi.test.js`):**
  1. Supertest envia requisições HTTP (`GET`, `POST`, `PUT`, `DELETE`) para `app` ([`src/app.js`](../src/app.js)).
  2. As rotas acionam `locacaoController.js` e `clienteController.js`.
  3. Os controllers utilizam as funções puras dos services e executam transações no MySQL via `pool` ([`src/config/db.js`](../src/config/db.js)).
  4. As asserções validam tanto o contrato HTTP/JSON quanto o estado persistido nas tabelas `endereco`, `cliente`, `console`, `locacao` e `item_locacao`.
* **Observação de escopo:** não há integração com serviços externos de terceiros além do MySQL local; a camada visual em `public/app.js` foi verificada manualmente no navegador.
