# 8. Registro e Análise de Defeitos (`Seção 5.8 / Etapa 10 / Anexo B`)

> Os registros abaixo documentam exclusivamente defeitos reais observados durante a execução dos testes, uso prático do sistema e análise estática do projeto, acompanhados de suas respectivas correções e retestes.

---

## DEF-01 — Falha de inserção em `locacao` por ausência da coluna obrigatória `dias`

* **Identificação:** `DEF-01`
* **Componente afetado:** [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js) (`criarLocacao` / `registrarLocacao`) e [`database/init.sql`](../database/init.sql)
* **Título do defeito:** `POST /locacoes` retorna HTTP 500 por omitir a coluna `dias` (`NOT NULL`) no `INSERT INTO locacao`
* **Descrição:** A tabela `locacao` no MySQL e em `database/init.sql` define a coluna `dias` como `NOT NULL` sem valor padrão, porém o comando `INSERT INTO locacao` no controller informava apenas 5 colunas (`id_cliente`, `id_filial`, `data_locacao`, `data_devolucao_prevista`, `valor_total`). Além disso, o `INSERT` inicial de `database/init.sql` (linha 198) possuía apenas 6 valores para 7 colunas.
* **Condições para reprodução:** Banco `locadora_videogames` com coluna `dias` obrigatória e chamada válida para `POST /locacoes` durante `npm run test:cov` (`EX-01`).
* **Passos para reprodução:**
  1. Garantir MySQL ativo com o schema `locadora_videogames`.
  2. Executar `npm run test:cov`.
  3. Observar a execução de `IT-01` e `IT-02` em `tests/integration/locacaoApi.test.js`.
* **Resultado esperado:** `IT-01` retornar HTTP `201` com `valor_total: 630.00` e `IT-02` retornar HTTP `422` com `"Cliente possui locação em aberto ou atrasada"`.
* **Resultado observado:** `IT-01` retornou HTTP `500` e sofreu `ROLLBACK` na transação. Por consequência em cascata (`IT-02` dependia de `IT-01`), `IT-02` retornou HTTP `422` com `"Console indisponível no estoque"`.
* **Evidência:** Saída da execução `EX-01` (13 aprovados, 2 reprovados em `locacaoApi.test.js`).
* **Prioridade / Classificação:** Alta (bloqueante para persistência de locações).
* **Situação:** **Corrigido e retestado**
* **Correção realizada:** Incluída a coluna `dias` no `INSERT INTO locacao` em [`locacaoController.js`](../src/controllers/locacaoController.js#L84-L89), corrigidos os `INSERT` de carga inicial em [`database/init.sql`](../database/init.sql#L198) e [`database/Scripts.sql`](../database/Scripts.sql#L48-L85), e desacoplados os testes com `afterEach` em [`locacaoApi.test.js`](../tests/integration/locacaoApi.test.js).
* **Resultado do reteste:** Aprovado em `EX-02` (15/15), `EX-03` (27/27) e `EX-05` (61/61).

---

## DEF-02 — Exposição de senha em fallback e falha de leitura de senha com `#` no `.env`

* **Identificação:** `DEF-02`
* **Componente afetado:** [`src/config/db.js`](../src/config/db.js) e configuração `.env` / `.gitignore`
* **Título do defeito:** Senha hardcoded como fallback no pool MySQL mascarando leitura incorreta de `.env` pelo `dotenv`
* **Descrição:** `src/config/db.js` mantinha senha literal como fallback (`process.env.DB_PASSWORD || '...'`), contrariando boas práticas de segurança, e o repositório não possuía `.gitignore` nem `.env.example`. Ao remover o fallback, o `dotenv` interpretava o `#` sem aspas no `.env` como comentário, resultando em senha vazia.
* **Condições para reprodução:** Remover fallback literal de `src/config/db.js` com `DB_PASSWORD` iniciada por `#` sem aspas no `.env`.
* **Passos para reprodução:**
  1. Remover senha hardcoded de `src/config/db.js`.
  2. Manter `DB_PASSWORD` sem aspas iniciada por `#` no `.env`.
  3. Executar `npm run test:cov`.
* **Resultado esperado:** Conexão autenticada ao MySQL sem credenciais no código-fonte.
* **Resultado observado:** Falha nos testes de integração com `Access denied for user 'root'@'localhost' (using password: NO)`.
* **Evidência:** Diagnóstico via verificação do tamanho da variável carregada e reteste em [`ex_03_test_cov.txt`](../evidencias/execucoes/ex_03_test_cov.txt).
* **Prioridade / Classificação:** Alta (segurança e configuração de ambiente).
* **Situação:** **Corrigido e retestado**
* **Correção realizada:** Removido fallback de [`db.js`](../src/config/db.js#L9), adicionadas aspas ao valor no `.env`, criados [`.gitignore`](../.gitignore) e [`.env.example`](../.env.example), e documentada a exigência no [`README.md`](../README.md).
* **Resultado do reteste:** Aprovado em `EX-03` (27/27) e `EX-05` (61/61).

---

## DEF-03 — Avisos de análise estática (`no-console` e `complexity > 10`) no ESLint

* **Identificação:** `DEF-03`
* **Componente afetado:** [`src/app.js`](../src/app.js), [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js) e [`src/controllers/clienteController.js`](../src/controllers/clienteController.js)
* **Título do defeito:** Violação das regras `no-console` e `complexity > 10` na análise estática
* **Descrição:** Na fase inicial do projeto, `npm run lint` apontava `no-console` em `app.js` e complexidade `11` em `criarLocacao`. Posteriormente, na adição do cadastro de clientes, `extrairDadosCadastro` em `clienteController.js` atingiu complexidade `15` (> 10) devido ao encadeamento de operadores `?.`.
* **Condições para reprodução:** Executar `npm run lint` antes das refatorações correspondentes.
* **Passos para reprodução:**
  1. Executar `npm run lint` antes de extrair funções auxiliares.
* **Resultado esperado:** `eslint src/` finalizado com 0 erros e 0 warnings.
* **Resultado observado:** Warnings `no-console` e `complexity` (`11` em `criarLocacao`; `15` em `extrairDadosCadastro`).
* **Evidência:** Saídas do ESLint nas respectivas execuções e comprovação pós-correção em [`ex_04_lint.txt`](../evidencias/execucoes/ex_04_lint.txt) e [`ex_06_lint.txt`](../evidencias/execucoes/ex_06_lint.txt).
* **Prioridade / Classificação:** Média (manutenibilidade e qualidade estática).
* **Situação:** **Corrigido e retestado**
* **Correção realizada:** Substituído `console.log` por `process.stdout.write` em [`app.js`](../src/app.js#L42), extraídas `registrarLocacao`/`tratarErroLocacao` em `locacaoController.js` (`criarLocacao` reduzida para `9`) e extraída `extrairEndereco` em [`clienteController.js`](../src/controllers/clienteController.js#L8-L29) (`extrairDadosCadastro` reduzida para `7`).
* **Resultado do reteste:** Aprovado em `EX-04` e `EX-06` (`npm run lint` com 0 problemas).

---

## DEF-04 — Porta do servidor configurada como `3306` no `.env` causando conflito com MySQL

* **Identificação:** `DEF-04`
* **Componente afetado:** Configuração `.env` e inicialização de [`src/app.js`](../src/app.js#L40)
* **Título do defeito:** Acesso à interface web no navegador retorna pacote binário do MySQL (`caching_sha2_password / #08S01Got packets out of order`)
* **Descrição:** Ao disponibilizar a interface web estática pelo Express, o arquivo `.env` local possuía `PORT=3306` (porta padrão do MySQL Server) em vez de `PORT=3000`. Ao acessar o endereço na porta `3306`, o navegador conectava diretamente ao daemon MySQL, recebendo o handshake binário do protocolo MySQL como texto corrompido.
* **Condições para reprodução:** `.env` com `PORT=3306`, MySQL em execução na porta `3306` e acesso HTTP pelo navegador.
* **Passos para reprodução:**
  1. Manter `PORT=3306` no `.env`.
  2. Acessar `http://localhost:3306` no navegador.
* **Resultado esperado:** Renderização da página inicial `public/index.html` via Express.
* **Resultado observado:** Navegador exibiu `8.0.46 ... caching_sha2_password ... #08S01Got packets out of order`.
* **Evidência:** Mensagem de protocolo MySQL reportada pelo usuário na abertura da interface e inspeção do arquivo `.env` (`PORT=3306`).
* **Prioridade / Classificação:** Alta (indisponibilidade total da interface web).
* **Situação:** **Corrigido e retestado**
* **Correção realizada:** Alterada a variável `PORT` no `.env` para `3000` (alinhada a [`.env.example`](../.env.example#L5)).
* **Resultado do reteste:** Servidor Express inicializando na porta `3000` (`Servidor rodando na porta 3000`) e rota `GET /` validada em `IT-12` (`EX-05`).

---

## DEF-05 — Cadastro de cliente aceitava CPF fora do padrão de dígitos e sem validação de DVs

* **Identificação:** `DEF-05`
* **Componente afetado:** [`src/controllers/clienteController.js`](../src/controllers/clienteController.js) e [`public/index.html`](../public/index.html) / [`public/app.js`](../public/app.js)
* **Título do defeito:** `POST /clientes` e formulário de cadastro permitiam salvar CPF incompleto ou matematicamente inválido
* **Descrição:** Na primeira versão do cadastro de clientes, `validarDadosCadastro` verificava apenas se `cpf` era não vazio (`!cpf`), e o campo `#cliente-cpf` no HTML não possuía `minlength`, `pattern` ou validação dos dígitos verificadores. Assim, entradas como menos de 11 dígitos ou sequências repetidas eram persistidas no banco.
* **Condições para reprodução:** Enviar `POST /clientes` ou submeter o formulário da aba **Cadastro de Clientes** com CPF fora do padrão (ex.: `'123.456'`, `'111.111.111-11'` ou `'529.982.247-00'`).
* **Passos para reprodução:**
  1. Abrir a aba **Cadastro de Clientes** ou enviar `POST /clientes`.
  2. Informar nome, endereço completo e CPF com quantidade incorreta de dígitos ou DVs inválidos.
  3. Submeter o cadastro.
* **Resultado esperado:** Bloqueio da operação com mensagem clara e HTTP `400`.
* **Resultado observado:** Cadastro concluído com HTTP `201` na versão anterior à correção.
* **Evidência:** Relato funcional em teste exploratório do usuário e cobertura de regressão em `CPF-01`–`CPF-07` e `IT-18`/`IT-19` ([`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt)).
* **Prioridade / Classificação:** Alta (integridade cadastral e regra de negócio).
* **Situação:** **Corrigido e retestado**
* **Correção realizada:** Criado [`src/services/clienteService.js`](../src/services/clienteService.js) com `validarCpf` (exigindo 11 dígitos, bloqueando dígitos iguais e validando os dois DVs), integrado ao `clienteController.js` (`validarDadosCadastro`) e replicado no formulário web (`public/index.html` com `minlength`/`pattern` e `validarCpfFront` em `public/app.js`).
* **Resultado do reteste:** Aprovado em `CPF-01`–`CPF-07`, `IT-18` e `IT-19` (`EX-05`).

---

## DEF-06 — Erro HTTP 500 em `PUT /locacoes/:id` por omissão de `id_filial` em `verificarDadosLocacao`

* **Identificação:** `DEF-06`
* **Componente afetado:** [`src/controllers/locacaoController.js`](../src/controllers/locacaoController.js#L64-L67) (`verificarDadosLocacao` / `atualizarLocacao`)
* **Título do defeito:** Edição de locação falhava com HTTP `500` ao tentar gravar `id_filial = NULL`
* **Descrição:** A função auxiliar `verificarDadosLocacao` consultava apenas `id_console, valor_diaria, status` da tabela `console`. Ao reutilizá-la em `atualizarLocacao` para obter `itemConsole.id_filial` no `UPDATE locacao SET ..., id_filial = ?`, o campo chegava como `undefined` (`NULL` no MySQL), violando a restrição `NOT NULL` de `locacao.id_filial`.
* **Condições para reprodução:** Enviar `PUT /locacoes/:id` válido antes da correção (`IT-22`).
* **Passos para reprodução:**
  1. Criar uma locação via `POST /locacoes`.
  2. Enviar `PUT /locacoes/:id` alterando console e quantidade de dias.
* **Resultado esperado:** HTTP `200` com `valor_total: 378.00` e troca de status entre o console antigo e o novo.
* **Resultado observado:** `IT-22` falhou na primeira execução recebendo HTTP `500` em vez de `200` (`53 passed, 1 failed`).
* **Evidência:** Saída de falha do Jest no caso `IT-22` (`Expected: 200 / Received: 500`) e reteste completo em [`ex_05_test_cov.txt`](../evidencias/execucoes/ex_05_test_cov.txt).
* **Prioridade / Classificação:** Alta (falha bloqueante na edição de locações).
* **Situação:** **Corrigido e retestado**
* **Correção realizada:** Incluída a coluna `id_filial` no `SELECT` da tabela `console` em [`verificarDadosLocacao`](../src/controllers/locacaoController.js#L65).
* **Resultado do reteste:** `IT-22` e toda a suíte de regressão aprovados em `EX-05` (61/61 testes passando).
