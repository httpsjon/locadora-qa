# 1. Caracterização do Sistema (`Seção 5.1`)

> **Projeto A3 — Garantia da Qualidade de Software**  
> **Instituição:** *[Universidade Potiguar]* | **Curso:** *[Garantia e Qualidade de Software]* |  
> **Equipe:** *[Jonatas Sousa, Iasmyn Ketley, Renata Ohanna]* |

---

## 1.1 Identificação e Finalidade
* **Nome do sistema:** `locadora-QA` — Sistema de Controle de Locação de Consoles de Videogame.
* **Modalidade adotada:** **Modalidade A — Desenvolvimento de um MVP** sobre modelo de banco de dados relacional existente (`locadora_videogames`).
* **Finalidade:** Gerenciar o ciclo completo de locação de consoles de videogame em uma locadora com múltiplas filiais, contemplando cadastro e manutenção de clientes (com validação de CPF), seleção de consoles e datas de devolução via interface web e API REST, cálculo progressivo de diárias, liberação automática de consoles vencidos e registro de devolução antecipada sem reembolso.

---

## 1.2 Público e Perfis de Utilização
* **Atendente / Operador da Locadora:** utiliza a interface web (`http://localhost:3000`) e/ou a API REST para cadastrar/editar clientes, consultar disponibilidade de consoles (incluindo previsão de retorno de consoles alugados), registrar, editar, excluir ou antecipar devoluções de locações.
* **Equipe de QA / Monitoramento:** verifica disponibilidade do serviço (`GET /health`), executa as suítes automatizadas de testes unitários e de integração, analisa cobertura de código (`Istanbul`), complexidade ciclomática (`ESLint`) e mantém o registro de evidências.

---

## 1.3 Funcionalidades Implementadas vs. Fora de Escopo

### Funcionalidades implementadas (Escopo atual)
1. **Verificação de saúde da API (`GET /health`):** retorna HTTP `200` com `{ "status": "OK" }` ([`src/app.js`](../src/app.js#L24-L26)).
2. **Gestão de Consoles e Liberação Automática (`GET /consoles`):**
   * Lista consoles com filial, diária, status (`Disponivel`, `Alugado`, `Manutencao`) e previsão de retorno (`data_devolucao_prevista`) quando alugado.
   * Antes de listar ou criar/atualizar locações, executa `atualizarStatusConsolesVencidos` para mudar automaticamente de `'Alugado'` para `'Disponivel'` os consoles cuja última locação possui `data_devolucao_prevista < CURDATE()` ([`src/services/locacaoService.js`](../src/services/locacaoService.js#L57-L70) e [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js#L9-L43)).
3. **CRUD Completo de Clientes com Validação de CPF (`/clientes`):**
   * `GET /clientes`: lista clientes com seus respectivos dados de endereço (`rua`, `numero`, `bairro`, `cidade`, `estado`).
   * `POST /clientes` e `PUT /clientes/:id`: validam obrigatoriedade dos dados, formato e dígitos verificadores do CPF ([`src/services/clienteService.js`](../src/services/clienteService.js#L14-L38)), inserem/atualizam `endereco` e `cliente` em transação SQL e tratam duplicidade de CPF/e-mail (`HTTP 409`).
   * `DELETE /clientes/:id`: bloqueia exclusão (`HTTP 409`) quando o cliente possui locações vinculadas e remove endereço órfão quando aplicável ([`src/controllers/clienteController.js`](../src/controllers/clienteController.js#L188-L248)).
4. **Ciclo Completo de Locações (`/locacoes`):**
   * `GET /locacoes`: lista locações enriquecidas com cliente, console, filial e indicador `ativa` (`Em Aberto` quando o console permanece `'Alugado'` na locação mais recente e `DATE(data_locacao) <= CURDATE() <= data_devolucao_prevista`, ou `Finalizada` nos demais casos).
   * `POST /locacoes`: valida elegibilidade (`validarElegibilidadeLocacao`), calcula diárias com desconto progressivo (`1–6`: 0%, `7–14`: 10%, `15–30`: 15%) em `calcularValorLocacao`, grava `locacao`, `item_locacao` e atualiza `console.status` para `'Alugado'` em transação atômica.
   * `PUT /locacoes/:id`: permite alterar cliente, console e quantidade de dias (`1–30`), recalculando `valor_total` e `data_devolucao_prevista` e sincronizando o status dos consoles.
   * `DELETE /locacoes/:id`: exclui a locação e restaura o console para `'Disponivel'` caso não haja locações posteriores ativas para ele.
   * `POST /locacoes/:id/devolucao-antecipada`: valida via `validarDevolucaoAntecipada` que a locação está ativa e a devolução ocorre antes da data prevista, liberando o console para `'Disponivel'` e mantendo `valor_total` integral (`reembolso: 0`).
5. **Interface Web Estática ([`public/`](../public/)):**
   * Servida pelo Express em `/` com duas abas principais: **Nova Locação** (seleção de console, seleção de cliente, data de devolução convertida em `dias`, prévia de descontos, tabela de locações com status `Em Aberto`/`Finalizada`, menu retrátil `⋮` com **Antecipar devolução**, **Editar** e **Excluir**, além de modais dedicados) e **Cadastro de Clientes** (formulário com máscaras, edição inline, validação de CPF e tabela com menu `⋮`).

### Funcionalidades fora de escopo do MVP
* CRUD de consoles, filiais e usuários/funcionários pela interface ou API.
* Cálculo de multa por atraso e integração com gateways de pagamento.
* Autenticação e controle de acesso por perfil.
* Testes E2E automatizados de interface gráfica (ex.: Playwright/Cypress) e testes de carga/concorrência.

---

## 1.4 Tecnologias e Arquitetura
* **Runtime:** Node.js (ES Modules — `"type": "module"` em [`package.json`](../package.json#L20)).
* **Framework HTTP:** Express `^5.3.0` (API REST + `express.static('public')`).
* **Frontend:** HTML5, CSS3 e JavaScript Vanilla (`public/index.html`, `public/styles.css`, `public/app.js`).
* **Persistência:** MySQL 8.x utilizando `mysql2/promise` (`^3.26.0`) com pool configurado via `dotenv` (`^18.0.10`).
* **Testes e Cobertura:** Jest `^30.5.2`, Supertest `^7.3.2`, Istanbul (via `--coverage`) e `cross-env` `^10.1.0`.
* **Análise Estática:** ESLint `^10.16.0` com regra `"complexity": ["warn", 10]`.

### Arquitetura em camadas
```text
Navegador (public/index.html + app.js)       Suíte Jest + Supertest (tests/)
              │                                            │
              └────────────────────┬───────────────────────┘
                                   ▼
                src/app.js (Express: /, /health, /consoles, /clientes, /locacoes)
                                   │
              ┌────────────────────┴───────────────────────┐
              ▼                                            ▼
src/controllers/locacaoController.js         src/controllers/clienteController.js
              │                                            │
              ▼                                            ▼
src/services/locacaoService.js               src/services/clienteService.js
              │                                            │
              └────────────────────┬───────────────────────┘
                                   ▼
                    src/config/db.js ──► MySQL (locadora_videogames)
```

### Modelo relacional (`locadora_videogames`)
Composto por 6 tabelas normalizadas definidas em [`database/init.sql`](../database/init.sql) e [`database/Scripts.sql`](../database/Scripts.sql):
* `endereco` (`id_endereco`, `rua`, `numero`, `bairro`, `cidade`, `estado`)
* `filial` (`id_filial`, `id_endereco`, `nome`, `telefone`)
* `cliente` (`id_cliente`, `id_endereco`, `nome`, `cpf`, `telefone`, `email`)
* `console` (`id_console`, `id_filial`, `modelo`, `numero_serie`, `valor_diaria`, `status`)
* `locacao` (`id_locacao`, `id_cliente`, `id_filial`, `data_locacao`, `data_devolucao_prevista`, `valor_total`, `dias`)
* `item_locacao` (`id_item`, `id_locacao`, `id_console`, `preco_diaria_aplicado`)

---

## 1.5 Forma de Execução
1. Importar o banco a partir de [`database/init.sql`](../database/init.sql) (ou [`database/Scripts.sql`](../database/Scripts.sql)).
2. Configurar `.env` a partir de [`.env.example`](../.env.example) (garantindo `PORT=3000`).
3. Instalar dependências: `npm install`.
4. Executar servidor e interface web: `npm start` e acessar `http://localhost:3000`.
5. Executar testes com cobertura: `npm run test:cov`.
6. Executar análise estática: `npm run lint`.

---

## 1.6 Limitações Conhecidas
* A tabela `locacao` não possui coluna própria de status no DER; por isso, o estado **Em Aberto** vs **Finalizada** é derivado da combinação entre `console.status = 'Alugado'`, vínculo com a locação mais recente do console e janela de datas (`DATE(data_locacao) <= CURDATE() <= data_devolucao_prevista`).
* Os testes automatizados cobrem integralmente os serviços puros e as rotas da API integradas ao MySQL; os fluxos visuais de DOM em `public/app.js` são validados por testes manuais em navegador (apenas a entrega de `GET /` é verificada automaticamente em `IT-12`).
* Os blocos `catch` de falha inesperada de banco (`HTTP 500`) e validações defensivas de ID inválido em `PUT`/`DELETE` sem caso dedicado não são exercitados em ambiente normal sem simulação de falha do MySQL.
