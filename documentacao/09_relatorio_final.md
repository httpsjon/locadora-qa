# 9. Registro de Execuções, Rastreabilidade e Análise Final (`Seções 5.9, 6, 10.5 e Etapa 11`)

## 9.1 Registro de Execuções (`Seção 5.9 / Anexo C`)

| ID da Execução | Data | Ambiente | Comando / Ferramenta | Executados | Aprovados | Reprovados | Ignorados | Resultado Geral | Evidência |
|---|---|---|---|---:|---:|---:|---:|---|---|
| **EX-01** | 01/12/2026 | Windows, Node.js ESM, MySQL local | `npm run test:cov` (Jest + Supertest) | 15 | 13 | 2 | 0 | Reprovado (`DEF-01` em `IT-01`/`IT-02`) | Registro `DEF-01` em [`08_registro_defeitos.md`](08_registro_defeitos.md) |
| **EX-02** | 01/12/2026 | Windows, Node.js ESM, MySQL local | `npm run test:cov` + `npm run lint` | 15 | 15 | 0 | 0 | Aprovado (reteste pós-correção `DEF-01` e `DEF-03`) | Histórico de correção de `DEF-01` e `DEF-03` |
| **EX-03** | 02/12/2026 | Windows, Node.js ESM, MySQL local | `npm run test:cov` (Jest + Istanbul) | 27 | 27 | 0 | 0 | Aprovado (93.05% linhas, 83.67% branches — escopo MVP inicial) | [`evidencias/execucoes/ex_03_test_cov.txt`](../evidencias/execucoes/ex_03_test_cov.txt) |
| **EX-04** | 02/12/2026 | Windows, ESLint `^10.16.0` | `npm run lint` (`eslint src/`) | — | — | — | — | Aprovado (0 erros, 0 warnings — escopo MVP inicial) | [`evidencias/execucoes/ex_04_lint.txt`](../evidencias/execucoes/ex_04_lint.txt) |
| **EX-05** | 02/12/2026 | Windows, Node.js ESM, MySQL local | `npm run test:cov` (Jest + Istanbul) | 61 | 61 | 0 | 0 | **Aprovado** (86.52% Stmts, 77.88% Branch, 97.36% Funcs) | [`evidencias/execucoes/ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) e [`evidencias/cobertura/`](../evidencias/cobertura/lcov-report/index.html) |
| **EX-06** | 02/12/2026 | Windows, ESLint `^10.16.0` | `npm run lint` (`eslint src/`) | — | — | — | — | **Aprovado** (0 erros, 0 warnings em 29 funções analisadas) | [`evidencias/execucoes/ex_06_lint.txt`](../evidencias/execucoes/ex_06_lint.txt) |

---

## 9.2 Matriz de Rastreabilidade (`Seção 6`)

| Requisito | Casos de Teste | Arquivo / Componente Testado | Execução | Evidência |
|---|---|---|---|---|
| **REQ-01** | `CT-01`–`CT-12`, `IT-01`, `IT-09` | [`locacaoService.js`](../src/services/locacaoService.js) / [`locacaoservices.test.js`](../tests/unit/locacaoservices.test.js) / [`locacaoApi.test.js`](../tests/integration/locacaoApi.test.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-02** | `R1`–`R6`, `IT-02`, `IT-07`, `IT-08` | [`locacaoService.js`](../src/services/locacaoService.js) / [`locacaoController.js`](../src/controllers/locacaoController.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-03** | `IT-01` | [`locacaoController.js`](../src/controllers/locacaoController.js) / [`locacaoApi.test.js`](../tests/integration/locacaoApi.test.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-04** | `IT-02`, `IT-05`–`IT-09` | [`locacaoController.js`](../src/controllers/locacaoController.js) / [`locacaoApi.test.js`](../tests/integration/locacaoApi.test.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-05** | `IT-03`, `IT-04`, `IT-10` | [`app.js`](../src/app.js) / [`locacaoController.js`](../src/controllers/locacaoController.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-06** | `IT-01`, `IT-16`, `IT-21` | [`init.sql`](../database/init.sql) / [`Scripts.sql`](../database/Scripts.sql) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-07** | Análise estática ESLint | `src/**/*.js` / [`eslint.config.mjs`](../eslint.config.mjs) | `EX-06` | [`ex_06_lint.txt`](../evidencias/execucoes/ex_06_lint.txt) |
| **REQ-08** | Auditoria `.env` / correção `DEF-02`, `DEF-04` | [`db.js`](../src/config/db.js) / [`app.js`](../src/app.js) / [`.env.example`](../.env.example) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-09** | `DV-01`–`DV-06`, `IT-13`, `IT-14` | [`locacaoService.js`](../src/services/locacaoService.js) / [`locacaoController.js`](../src/controllers/locacaoController.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-10** | `IT-11`, `IT-15`, `IT-16`, `IT-17`, `IT-20`, `IT-21` | [`clienteController.js`](../src/controllers/clienteController.js) / [`locacaoApi.test.js`](../tests/integration/locacaoApi.test.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-11** | `CPF-01`–`CPF-07`, `IT-18`, `IT-19` | [`clienteService.js`](../src/services/clienteService.js) / [`clienteService.test.js`](../tests/unit/clienteService.test.js) / [`public/app.js`](../public/app.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-12** | `IT-22`, `IT-23` | [`locacaoController.js`](../src/controllers/locacaoController.js) / [`locacaoApi.test.js`](../tests/integration/locacaoApi.test.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-13** | `DA-01`–`DA-05`, `IT-24`, `IT-25` | [`locacaoService.js`](../src/services/locacaoService.js) / [`locacaoController.js`](../src/controllers/locacaoController.js) | `EX-05` | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |
| **REQ-14** | `IT-12` + verificação manual em navegador | [`public/index.html`](../public/index.html), [`public/styles.css`](../public/styles.css), [`public/app.js`](../public/app.js) | `EX-05` *(HTTP)* | [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt) |

---

## 9.3 Análise Final da Qualidade (`Etapa 11`)

1. **Quais funcionalidades foram efetivamente testadas?**  
   Foram testadas de forma automatizada: cálculo progressivo de locação, elegibilidade de cliente/console, validação completa de CPF, liberação automática de consoles com devolução vencida, devolução antecipada sem reembolso, CRUD completo de clientes com endereço, criação/listagem/edição/exclusão transacional de locações, listagem de consoles com previsão de retorno e verificação de saúde/entrega estática (`GET /health`, `GET /`). A interação visual em navegador foi testada manualmente.
2. **Quais técnicas foram aplicadas?**  
   Particionamento de Equivalência, Análise de Valor Limite, Tabela de Decisão, Caixa-Branca (instruções, ramificações e curto-circuitos), Grafo de Fluxo de Controle / Complexidade Ciclomática, Análise Estática e Testes de Integração API + MySQL real.
3. **Quais ferramentas foram utilizadas?**  
   Jest (`^30.5.2`), Supertest (`^7.3.2`), Istanbul (`--coverage`), ESLint (`^10.16.0`), MySQL (`mysql2/promise`) e `dotenv`.
4. **Quais resultados foram obtidos?**  
   **61 de 61 testes aprovados** (29 unitários de locação + 7 unitários de CPF + 25 de integração API/MySQL), **86.52% de cobertura de instruções**, **77.88% de ramificações** e **97.36% de funções** no projeto (sendo 97.87% de linhas em `locacaoService.js` e 95.00% em `clienteService.js`), com **0 erros e 0 warnings** no ESLint.
5. **Quais componentes apresentaram maior dificuldade de teste?**  
   Os controladores HTTP integrados ao MySQL (`locacaoController.js` e `clienteController.js`), devido à necessidade de manter isolamento da massa de teste em `afterEach`, respeitar chaves estrangeiras (como compartilhamento de `id_endereco` e vínculos de `locacao`) e garantir que consultas auxiliares tragam todas as colunas necessárias para mutações subsequentes.
6. **Quais problemas foram identificados?**  
   Seis defeitos reais documentados (`DEF-01` a `DEF-06`): ausência de `dias` no `INSERT` (`DEF-01`), fallback de senha + parsing `#` no `.env` (`DEF-02`), avisos de `no-console` e complexidade > 10 (`DEF-03`), `PORT=3306` colidindo com o MySQL (`DEF-04`), aceitação de CPF inválido (`DEF-05`) e erro `500` em `PUT /locacoes/:id` por ausência de `id_filial` em `verificarDadosLocacao` (`DEF-06`).
7. **Quais correções foram realizadas?**  
   Ajuste dos comandos SQL de inserção/consulta, desacoplamento dos testes de integração, remoção de credenciais fixas, extração de helpers para redução de complexidade, correção da porta `PORT=3000` no `.env`, implementação de validação completa de CPF em backend e frontend, e inclusão de `id_filial` em `verificarDadosLocacao`.
8. **Como ficaram os indicadores de cobertura?**  
   Geral: **86.52% Stmts / 77.88% Branch / 97.36% Funcs / 86.62% Lines**. Nos serviços de domínio: `locacaoService.js` (**97.87% Lines / 92.30% Branch**) e `clienteService.js` (**95.00% Lines / 85.71% Branch**). Nos controladores: `clienteController.js` (**84.09% Lines**) e `locacaoController.js` (**83.55% Lines**).
9. **O que a análise de complexidade revelou?**  
   Mostrou que funções de entrada/orquestração (`criarLocacao` com 11 e `extrairDadosCadastro` com 15) tendem a ultrapassar o limite 10 quando acumulam validação e extração; após extração de helpers dedicados (`registrarLocacao`, `tratarErroLocacao`, `extrairEndereco`), todas as 29 funções de `src/` ficaram entre `2` e `10`, com `devolverLocacaoAntecipada` e `validarDadosCadastro` exatamente no limite `10`.
10. **Quais aspectos do sistema não foram avaliados?**  
    Testes E2E automatizados da interface DOM em `public/app.js`, testes de concorrência/carga, cálculo de multa por atraso e fluxos de autenticação/autorização (fora do escopo do sistema).
11. **Quais limitações influenciaram os resultados?**  
    Os blocos `catch` de erro interno (`HTTP 500`), o bloco `app.listen` (`app.js:40-42`) e algumas ramificações defensivas de ID inválido/`404` em `PUT`/`DELETE` não foram exercitados na suíte atual, explicando a diferença entre 86.52% e 100% de cobertura.
12. **Quais melhorias poderiam ser realizadas em uma próxima versão?**  
    Adicionar casos de integração para `400`/`404` com IDs inválidos/inexistentes nas rotas `PUT`/`DELETE`/`POST`, incluir coluna `status` explícita e histórico de devoluções na tabela `locacao` via migração controlada, criar suíte separada com simulação de falha do pool para exercitar os `HTTP 500`, e automatizar testes E2E da interface web (ex.: Playwright).

---

## 9.4 Transparência sobre Uso de Inteligência Artificial (`Seção 10.5`)
Ferramentas de inteligência artificial foram utilizadas como apoio no desenvolvimento das novas funcionalidades (interface web em `public/`, CRUD de clientes, liberação automática de consoles vencidos e devolução antecipada), na refatoração para controle de complexidade ciclomática e na ampliação dos casos de teste. Todas as execuções de testes (`npm run test:cov`), relatórios de cobertura do Istanbul, medições do ESLint (`npm run lint`) e verificações no MySQL foram efetivamente executadas no ambiente do projeto e conferidas com saídas reais.
