# 3. Plano de Testes (`Seção 5.3`)

## 3.1 Objetivos dos Testes
* Verificar a conformidade das regras de negócio puras (`REQ-01`, `REQ-02`, `REQ-09`, `REQ-11` e `REQ-13`) sob técnicas de caixa-preta e caixa-branca.
* Validar a integração real entre a API Express e o banco MySQL (`REQ-03` a `REQ-06`, `REQ-10`, `REQ-12` e `REQ-13`), assegurando atomicidade transacional (`COMMIT`/`ROLLBACK`) e consistência do estoque de consoles.
* Monitorar qualidade estrutural do código por meio de cobertura de código (`Istanbul`) e complexidade ciclomática (`ESLint`).

---

## 3.2 Escopo da Avaliação
* **Dentro do escopo automatizado (Jest + Supertest + ESLint):**
  * Serviços de regras puras: [`src/services/locacaoService.js`](../src/services/locacaoService.js) e [`src/services/clienteService.js`](../src/services/clienteService.js)
  * Controladores HTTP e transações SQL: [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js) e [`src/controllers/clienteController.js`](../src/controllers/clienteController.js)
  * Rotas e servidor estático Express: [`src/app.js`](../src/app.js)
  * Pool de conexão e schema MySQL: [`src/config/db.js`](../src/config/db.js) e [`database/init.sql`](../database/init.sql)
* **Dentro do escopo de verificação manual em navegador:**
  * Interface web em [`public/index.html`](../public/index.html), [`public/styles.css`](../public/styles.css) e [`public/app.js`](../public/app.js) (seleção de console, conversão de data de devolução em `dias`, exibição de status `Em Aberto`/`Finalizada`, menu retrátil `⋮`, modais e aba de cadastro de clientes).
* **Fora do escopo:**
  * Testes E2E automatizados de navegador (Selenium/Playwright) e testes de carga/desempenho.

---

## 3.3 Tipos e Técnicas de Teste Aplicados
| Nível / Tipo | Técnica | Justificativa |
|---|---|---|
| **Testes Unitários (Caixa-Preta)** | Particionamento de Equivalência, Análise de Valor Limite (AVL) e Tabela de Decisão | As faixas de desconto (`1–6`, `7–14`, `15–30`), a comparação de datas (`<`, `=`, `>`) e as partições de CPF (tamanho, dígitos repetidos, DVs) possuem fronteiras críticas onde desvios de operador são frequentes; a elegibilidade combina 3 condições booleanas (`R1`–`R6`). |
| **Testes Unitários (Caixa-Branca)** | Cobertura de Instruções, Ramificações e Condições Atômicas | Garantir exercício de condições de curto-circuito (`typeof`, `Number.isInteger`, formatos de CPF e normalização de datas) e todos os retornos antecipados (`early returns`). |
| **Análise Estática** | Complexidade Ciclomática + Regras ESLint | Manter $V(G) \le 10$ por função em `src/` e eliminar desvios como `no-console` e `no-unused-vars`. |
| **Testes de Integração** | Testes de API + Banco Real (HTTP + SQL) | Validar transações reais no MySQL (`INSERT`, `UPDATE`, `DELETE`, `ROLLBACK`), códigos HTTP (`200`, `201`, `400`, `404`, `409`, `422`), liberação automática, devolução antecipada e limpeza isolada da massa de teste. |

---

## 3.4 Ferramentas e Ambiente de Execução
* **Framework de testes:** Jest `^30.5.2` (com `--experimental-vm-modules` para suporte nativo a ES Modules).
* **Testes HTTP:** Supertest `^7.3.2` (permite testar o `app` Express em memória sem conflito de porta).
* **Cobertura:** Istanbul integrado ao Jest (`npm run test:cov`).
* **Análise estática:** ESLint `^10.16.0` (`npm run lint`).
* **Ambiente:** Windows, Node.js ESM, MySQL Server local (`locadora_videogames`), variáveis carregadas de `.env` (`PORT=3000`, sem credenciais no Git).

---

## 3.5 Critérios de Aprovação e Reprovação
* **Aprovação da suíte:** 100% dos casos de teste unitários e de integração aprovados sem falhas, erros de conexão ou vazamento de dados de teste no banco.
* **Aprovação de qualidade estática:** 0 erros e 0 warnings no ESLint (complexidade $\le 10$ em todas as funções de `src/`).
* **Meta de cobertura:** cobertura superior a 95% nas camadas de regras de negócio (`src/services/`) e exercício completo dos fluxos principais e de erro de negócio nos controladores (`src/controllers/`).

---

## 3.6 Limitações Conhecidas e Estratégia de Evidências
* **Limitações:** blocos `catch` de erro interno (`HTTP 500` por falha de conexão/infraestrutura MySQL), inicialização `app.listen` (`NODE_ENV !== 'test'`) e validações de ID inválido sem teste dedicado permanecem sem execução nos testes automatizados. A camada visual (`public/app.js`) não é instrumentada pelo Jest/Istanbul.
* **Estratégia de registro e evidências:**
  * Saídas reais de terminal salvas em [`evidencias/execucoes/`](../evidencias/execucoes/) (`ex_03_test_cov.txt`, `ex_04_lint.txt`, `ex_05_test_cov.txt`, `ex_06_lint.txt`).
  * Cópia completa do relatório HTML/LCOV/Clover do Istanbul salva em [`evidencias/cobertura/`](../evidencias/cobertura/).
  * Registros formais de defeitos encontrados, correções e retestes documentados em [`08_registro_defeitos.md`](08_registro_defeitos.md).
