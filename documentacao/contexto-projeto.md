# Contexto Técnico do Projeto — Locadora de Videogames (Projeto A3: Garantia da Qualidade de Software)

## 1. Visão Geral e Objetivo
* **Disciplina:** Garantia da Qualidade de Software (GQS) — Projeto A3
* **Modalidade:** Desenvolvimento de MVP sobre modelo de banco de dados relacional existente (`locadora_videogames`)
* **Objetivo:** Aplicar técnicas de verificação, validação, testes de caixa-preta, testes de caixa-branca, análise estática (Complexidade Ciclomática), testes de integração com banco de dados real, cobertura de código e documentação fundamentada em evidências.

---

## 2. Stack Tecnológica e Comandos do Repositório
* **Runtime e Linguagem:** Node.js (ES Modules — `"type": "module"` no `package.json`)
* **Framework Web:** Express (`src/app.js`) + interface estática (`public/`)
* **Banco de Dados:** MySQL (`mysql2/promise` em `src/config/db.js`)
* **Testes e Cobertura:** Jest + Supertest + Istanbul (`cross-env NODE_OPTIONS=--experimental-vm-modules jest --coverage`)
* **Análise Estática:** ESLint (`eslint.config.mjs` com regra `"complexity": ["warn", 10]`)

### Scripts NPM (`package.json`)
* `npm start`: Inicia o servidor Express e a interface web na porta definida no `.env` (`PORT=3000`).
* `npm test`: Executa as suítes unitárias e de integração.
* `npm run test:cov`: Executa as suítes unitárias e de integração gerando o relatório de cobertura de instruções e ramificações (`coverage/`).
* `npm run lint`: Executa a verificação estática de code smells e complexidade ciclomática em `src/`.

---

## 3. Estrutura de Pastas do Projeto
```text
locadora-qa/
├── database/
│   ├── init.sql                     # Dump DDL e DML do MySQL
│   └── Scripts.sql                  # Script de criação e carga inicial do banco
├── documentacao/
│   ├── 01_caracterizacao_sistema.md
│   ├── 02_requisitos.md
│   ├── 03_plano_testes.md
│   ├── 04_casos_teste.md
│   ├── 05_analise_caixa_branca.md
│   ├── 06_analise_cobertura.md
│   ├── 07_complexidade_ciclomatica.md
│   ├── 08_registro_defeitos.md
│   ├── 09_relatorio_final.md
│   └── contexto-projeto.md          # Este arquivo de referência técnica
├── evidencias/
│   ├── cobertura/                   # Relatórios Istanbul preservados (HTML/LCOV/Clover)
│   ├── defeitos/
│   ├── execucoes/                   # Saídas reais de execução dos testes e ESLint
│   └── retestes/
├── public/
│   ├── index.html                   # Interface web com abas Nova Locação e Cadastro de Clientes
│   ├── styles.css                   # Estilos dos cards, tabelas, modais e menu retrátil ⋮
│   └── app.js                       # Lógica de UI, cálculo por data e integração fetch
├── src/
│   ├── config/
│   │   └── db.js                    # Pool de conexões MySQL via dotenv
│   ├── services/
│   │   ├── locacaoService.js        # Regras de negócio de locação, vencimento e devolução antecipada
│   │   └── clienteService.js        # Validação e formatação de CPF
│   ├── controllers/
│   │   ├── locacaoController.js     # Orquestração HTTP e transações SQL de locações/consoles
│   │   └── clienteController.js     # Orquestração HTTP e transações SQL de clientes/endereços
│   └── app.js                       # Rotas Express e servidor estático public/
├── tests/
│   ├── unit/
│   │   ├── locacaoservices.test.js  # 29 testes unitários de locação no padrão AAA
│   │   └── clienteService.test.js   # 7 testes unitários de validação de CPF no padrão AAA
│   └── integration/
│       └── locacaoApi.test.js       # 25 testes de integração API + MySQL com Supertest
├── .env                             # Credenciais locais (ignorado no Git)
├── .env.example                     # Modelo sem segredos
├── .gitignore
├── eslint.config.mjs
├── package.json
└── README.md
```

---

## 4. Schema do Banco de Dados MySQL (`locadora_videogames`)

O modelo relacional é composto por 6 entidades normalizadas:

* **`endereco`:** `id_endereco` (INT, PK, AI), `rua` (VARCHAR(150)), `numero` (VARCHAR(10)), `bairro` (VARCHAR(100)), `cidade` (VARCHAR(100)), `estado` (VARCHAR(2))
* **`filial`:** `id_filial` (INT, PK, AI), `id_endereco` (FK), `nome` (VARCHAR(100)), `telefone` (VARCHAR(15))
* **`cliente`:** `id_cliente` (INT, PK, AI), `id_endereco` (FK), `nome` (VARCHAR(100)), `cpf` (VARCHAR(14), UNIQUE), `telefone` (VARCHAR(15)), `email` (VARCHAR(100), UNIQUE)
* **`console`:** `id_console` (INT, PK, AI), `id_filial` (FK), `modelo` (VARCHAR(50)), `numero_serie` (VARCHAR(50), UNIQUE), `valor_diaria` (DECIMAL(8,2)), `status` (`'Disponivel'`, `'Alugado'`, `'Manutencao'`)
* **`locacao`:** `id_locacao` (INT, PK, AI), `id_cliente` (FK), `id_filial` (FK), `data_locacao` (DATETIME), `data_devolucao_prevista` (DATE), `valor_total` (DECIMAL(10,2)), `dias` (DECIMAL / INT NOT NULL)
* **`item_locacao`:** `id_item` (INT, PK, AI), `id_locacao` (FK `ON DELETE CASCADE`), `id_console` (FK), `preco_diaria_aplicado` (DECIMAL(8,2))

---

## 5. Requisitos e Regras de Negócio Implementadas

* **`REQ-01` (`calcularValorLocacao`):** `valor_diaria > 0` e `dias` inteiro entre `1` e `30`; descontos progressivos de 0% (`1–6`), 10% (`7–14`) e 15% (`15–30`).
* **`REQ-02` (`validarElegibilidadeLocacao`):** exige cliente cadastrado, ausência de locação vinculada a console `'Alugado'` e console `'Disponivel'`.
* **`REQ-09` (`verificarDevolucaoVencida` / `atualizarStatusConsolesVencidos`):** altera automaticamente de `'Alugado'` para `'Disponivel'` quando `data_devolucao_prevista < data_atual`.
* **`REQ-10` e `REQ-11` (`clienteController.js` / `validarCpf`):** CRUD completo de clientes e endereços com validação de CPF (11 dígitos, rejeição de sequências iguais e cálculo dos 2 dígitos verificadores) e bloqueio de exclusão (`409`) quando houver locações registradas.
* **`REQ-12` (`atualizarLocacao` / `excluirLocacao`):** edição e exclusão de locações com recálculo de valores e sincronização de estoque.
* **`REQ-13` (`validarDevolucaoAntecipada` / `devolverLocacaoAntecipada`):** permite devolução antes da data prevista liberando o console imediatamente sem reembolso (`reembolso = 0`, `valor_total` mantido integral).
* **`REQ-14` (`public/`):** interface web com abas **Nova Locação** (seleção de console com previsão de retorno, seleção de data convertida em `dias`, status `Em Aberto`/`Finalizada`, menu retrátil `⋮` com **Antecipar devolução**, **Editar** e **Excluir**) e **Cadastro de Clientes**.
