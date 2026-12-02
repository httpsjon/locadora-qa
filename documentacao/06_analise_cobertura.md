# 6. Relatório e Análise de Cobertura de Código (`Seção 5.6 / Etapa 7`)

## 6.1 Ferramenta e Configuração
* **Ferramenta:** Istanbul (embutido no Jest `^30.5.2`).
* **Comando executado (`EX-05`):** `npm run test:cov` (`cross-env NODE_OPTIONS=--experimental-vm-modules jest --coverage`).
* **Evidência completa:** resumo salvo em [`evidencias/execucoes/ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) e relatório HTML navegável preservado em [`evidencias/cobertura/lcov-report/index.html`](../evidencias/cobertura/lcov-report/index.html).

---

## 6.2 Resultados Obtidos (Execução `EX-05` — 61/61 testes aprovados)

**Figura 1 – Resumo real de cobertura obtido via Istanbul/Jest (`EX-05`)**

| Arquivo | % Stmts (Instruções) | % Branch (Ramificações) | % Funcs (Funções) | % Lines (Linhas) | Linhas não cobertas |
|---|---:|---:|---:|---:|---|
| **Todos os arquivos (`All files`)** | **86.52%** | **77.88%** | **97.36%** | **86.62%** | — |
| [`src/app.js`](../src/app.js) | 85.00% | 25.00% | 50.00% | 85.00% | `40-42` |
| [`src/config/db.js`](../src/config/db.js) | 100.00% | 50.00% | 100.00% | 100.00% | `7-10` *(branches de fallback)* |
| [`src/controllers/clienteController.js`](../src/controllers/clienteController.js) | 84.09% | 81.13% | 100.00% | 84.09% | `45, 73, 82, 132, 138, 152-153, 181-182, 206, 220-221, 243-244` |
| [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js) | 83.76% | 69.62% | 100.00% | 83.55% | `110, 196, 199, 202, 205, 228, 233, 244-245, 257-258, 296-297, 306, 319-320, 351-352, 389, 401-402, 437-438, 479, 512` |
| [`src/services/clienteService.js`](../src/services/clienteService.js) | **95.23%** | **85.71%** | **100.00%** | **95.00%** | `16` |
| [`src/services/locacaoService.js`](../src/services/locacaoService.js) | **95.91%** | **92.30%** | **100.00%** | **97.87%** | `54` |

Fonte: Saída real de `npm run test:cov` em [`evidencias/execucoes/ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt).

---

## 6.3 Interpretação Técnica dos Indicadores

1. **Regras de negócio (`src/services/locacaoService.js` — 97.87% linhas / 92.30% branches; `src/services/clienteService.js` — 95.00% linhas / 85.71% branches):**
   * Todas as funções (`100% Funcs`) dos dois serviços foram exercitadas pelos 36 testes unitários (`CT-01`–`CT-12`, `R1`–`R6`, `DV-01`–`DV-06`, `DA-01`–`DA-05`, `CPF-01`–`CPF-07`).
   * Permaneceram sem execução apenas duas linhas defensivas de entrada fora de tipo esperado: linha `54` de `locacaoService.js` (fallback final de `normalizarDataIso` quando o parâmetro não é `Date` nem `string`) e linha `16` de `clienteService.js` (`typeof cpf !== 'string'`).
2. **Controladores HTTP (`clienteController.js` — 84.09% linhas; `locacaoController.js` — 83.55% linhas):**
   * Todas as funções (`100% Funcs`) de ambos os controladores foram executadas nos 25 testes de integração (`IT-01`–`IT-25`).
   * As linhas não cobertas concentram-se em três grupos objetivos:
     1. Blocos `catch` de erro `HTTP 500` por falha inesperada do MySQL (`73, 82, 181-182, 243-244` em `clienteController.js`; `110, 296-297, 351-352, 437-438, 479, 512` em `locacaoController.js`);
     2. Validações defensivas de ID inválido (`req.params.id <= 0` ou não numérico) e registro `404` em `PUT`/`DELETE`/`POST` de edição/exclusão/devolução ainda sem casos específicos na suíte de integração (`132, 138, 152-153, 206, 220-221` em `clienteController.js`; `228, 233, 244-245, 257-258, 306, 319-320, 389, 401-402` em `locacaoController.js`);
     3. Ramos secundários de validação em `validarAtualizacaoLocacao` (`196, 199, 202, 205` em `locacaoController.js`, para edição tentando selecionar console/cliente inexistente ou cliente com pendência) e UF inválida (`45` em `clienteController.js`).
3. **Configuração e inicialização (`src/app.js` — 85.00% e `src/config/db.js` — 100.00% linhas / 50.00% branches):**
   * Em `app.js`, as linhas `40-42` correspondem ao `app.listen` dentro de `if (process.env.NODE_ENV !== 'test')`, intencionalmente não executadas no Jest porque o Supertest consome `app` diretamente.
   * Em `db.js`, os branches `50%` refletem o fornecimento de `DB_HOST`, `DB_USER` e `DB_NAME` via `.env`.
4. **Limitação conceitual e escopo:**
   * A camada de interface web (`public/app.js`) executa no navegador e não entra na estatística de cobertura do Jest/Istanbul; além disso, como observado nos defeitos `DEF-01` e `DEF-06`, alta cobertura unitária não substitui os testes de integração com o schema real do MySQL.
