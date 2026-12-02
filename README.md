# Locadora de Videogames — Projeto A3 (Garantia da Qualidade de Software)

## 1. Objetivo do Projeto
Sistema web e API REST para controle de locação de consoles de videogame e cadastro de clientes desenvolvido para a disciplina **Garantia da Qualidade de Software**, aplicando verificação, validação, testes de caixa-preta (Particionamento de Equivalência, Análise de Valor Limite e Tabela de Decisão), testes de caixa-branca, análise de complexidade ciclomática, cobertura de código e testes de integração com banco de dados MySQL.

---

## 2. Tecnologias Utilizadas
* **Runtime:** Node.js (ES Modules)
* **Framework Web:** Express (`^5.3.0`) + Interface Estática (`HTML5`, `CSS3`, `JavaScript`)
* **Banco de Dados:** MySQL (`mysql2/promise`)
* **Variáveis de Ambiente:** `dotenv`
* **Testes Automatizados e Cobertura:** Jest (`^30.5.2`), Supertest (`^7.3.2`), Istanbul (via `jest --coverage`) e `cross-env`
* **Análise Estática e Complexidade:** ESLint (`^10.16.0`) com regra `"complexity": ["warn", 10]`

---

## 3. Requisitos para Execução
* **Node.js** (v18 ou superior com suporte a `--experimental-vm-modules`)
* **npm**
* **MySQL Server** (8.x) em execução com o schema `locadora_videogames` criado a partir de [`database/init.sql`](database/init.sql)

---

## 4. Instalação e Configuração das Dependências
1. Instale as dependências do projeto:
   ```bash
   npm install
   ```
2. Crie o banco de dados MySQL importando o script [`database/init.sql`](database/init.sql).
3. Crie um arquivo `.env` na raiz do projeto com base no modelo [`.env.example`](.env.example), preenchendo as credenciais do seu MySQL local:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD="senha_mysql"
   DB_NAME=locadora_videogames
   PORT=3000
   ```
   *(Mantenha `PORT=3000` para evitar conflito com a porta `3306` do MySQL e mantenha as aspas em `DB_PASSWORD` caso a senha contenha `#`.)*

---

## 5. Como Executar o Sistema
Para iniciar o servidor Express e a interface web:
```bash
npm start
```
Acesse no navegador: **`http://localhost:3000`**

### Funcionalidades e Endpoints (`src/app.js`)
* **Interface Web (`/`):**
  * Aba **Nova Locação:** seleção de console (com exibição da previsão de retorno para consoles alugados), seleção de cliente, escolha da data de devolução convertida para `dias`, prévia de descontos, tabela de locações com status **Em Aberto** / **Finalizada** e menu retrátil `⋮` (**Antecipar devolução** sem reembolso, **Editar** e **Excluir**).
  * Aba **Cadastro de Clientes:** cadastro, edição e exclusão de clientes com validação de CPF e endereço completo.
* **Rotas da API:**
  * `GET /health` — verificação de disponibilidade da API
  * `GET /consoles` — listagem de consoles (com liberação automática de consoles com devolução prevista vencida)
  * `GET /clientes`, `POST /clientes`, `PUT /clientes/:id`, `DELETE /clientes/:id` — CRUD de clientes e endereços com validação de CPF
  * `GET /locacoes`, `POST /locacoes`, `PUT /locacoes/:id`, `DELETE /locacoes/:id` — gestão transacional de locações
  * `POST /locacoes/:id/devolucao-antecipada` — devolução antecipada sem reembolso dos dias restantes

---

## 6. Como Executar os Testes
* Executar todas as suítes (unitários e integração):
  ```bash
  npm test
  ```
* Suítes disponíveis (61 testes ao todo):
  * Testes unitários de locação, vencimento e devolução antecipada: `tests/unit/locacaoservices.test.js`
  * Testes unitários de validação de CPF: `tests/unit/clienteService.test.js`
  * Testes de integração (API + MySQL): `tests/integration/locacaoApi.test.js`

---

## 7. Como Gerar os Relatórios (Cobertura e Análise Estática)
* **Relatório de cobertura de código (Istanbul/Jest):**
  ```bash
  npm run test:cov
  ```
  O relatório detalhado em HTML/LCOV/Clover é gerado no diretório `coverage/` (exibido também no resumo do terminal).

* **Análise estática e complexidade ciclomática (ESLint):**
  ```bash
  npm run lint
  ```

---

## 8. Onde Encontrar a Documentação e as Evidências
* **Dossiê Técnico (`documentacao/`):**
  * [01 — Caracterização do Sistema](documentacao/01_caracterizacao_sistema.md)
  * [02 — Catálogo de Requisitos](documentacao/02_requisitos.md)
  * [03 — Plano de Testes](documentacao/03_plano_testes.md)
  * [04 — Catálogo de Casos de Teste e Caixa-Preta](documentacao/04_casos_teste.md)
  * [05 — Análise de Caixa-Branca, Testes Automatizados e Integração](documentacao/05_analise_caixa_branca.md)
  * [06 — Relatório e Análise de Cobertura](documentacao/06_analise_cobertura.md)
  * [07 — Análise de Complexidade Ciclomática](documentacao/07_complexidade_ciclomatica.md)
  * [08 — Registro e Análise de Defeitos](documentacao/08_registro_defeitos.md)
  * [09 — Registro de Execuções, Rastreabilidade e Análise Final](documentacao/09_relatorio_final.md)
  * [Contexto Técnico de Referência](documentacao/contexto-projeto.md)
* **Scripts DDL/DML do banco de dados:** [`database/`](database/)
* **Evidências de execução e cobertura:** [`evidencias/execucoes/`](evidencias/execucoes/) e [`evidencias/cobertura/`](evidencias/cobertura/)
