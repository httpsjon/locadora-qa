# 7. Análise de Complexidade Ciclomática (`Seção 5.7 / Etapa 8`)

## 7.1 Critério e Fórmula Utilizada
Utilizou-se a fórmula clássica de McCabe sobre o Grafo de Fluxo de Controle (CFG):

$$V(G) = E - N + 2P$$

Onde:
* **$E$:** número de arestas (transições de controle, incluindo curto-circuitos lógicos `||` e `&&` como decisões atômicas, compatível com a métrica da regra `"complexity": ["warn", 10]` do [`eslint.config.mjs`](../eslint.config.mjs)).
* **$N$:** número de nós do grafo.
* **$P$:** número de componentes conexos ($P = 1$ para cada função individual).

---

## 7.2 Função 1: `calcularValorLocacao` (`src/services/locacaoService.js`, linhas 1–20)

### Grafo de Fluxo de Controle (CFG)
```mermaid
flowchart TD
    N1["N1: Início (valor_diaria, dias)"] --> N2{"N2: typeof valor_diaria !== 'number'"}
    N2 -->|V| N4["N4: throw 'Valor da diária inválido'"]
    N2 -->|F| N3{"N3: valor_diaria <= 0"}
    N3 -->|V| N4
    N3 -->|F| N5{"N5: !Number.isInteger(dias)"}
    N4 --> N15(["N15: Fim"])
    N5 -->|V| N8["N8: throw 'Quantidade de dias...'"]
    N5 -->|F| N6{"N6: dias < 1"}
    N6 -->|V| N8
    N6 -->|F| N7{"N7: dias > 30"}
    N7 -->|V| N8
    N7 -->|F| N9["N9: total = valor_diaria * dias"]
    N8 --> N15
    N9 --> N10{"N10: dias >= 15"}
    N10 -->|V| N11["N11: total *= 0.85"]
    N10 -->|F| N12{"N12: dias >= 7"}
    N11 --> N14["N14: return Number(total.toFixed(2))"]
    N12 -->|V| N13["N13: total *= 0.90"]
    N12 -->|F| N14
    N13 --> N14
    N14 --> N15
```

### Cálculo de $V(G)$
* **Nós ($N$):** `15` (`N1` a `N15`) | **Arestas ($E$):** `21` | **Componentes conexos ($P$):** `1`
* **Cálculo:** $V(G) = 21 - 15 + 2(1) = \mathbf{8}$ *(7 nós de decisão + 1 = 8)*.
* **Relação com os testes:** no mínimo **8 caminhos independentes** necessários, integralmente exercitados pelos casos `CT-01` a `CT-12`.

---

## 7.3 Função 2: `validarElegibilidadeLocacao` (`src/services/locacaoService.js`, linhas 22–36)

### Grafo de Fluxo de Controle (CFG)
```mermaid
flowchart TD
    N1["N1: Início"] --> N2{"N2: !clienteExiste"}
    N2 -->|V| N3["N3: return false (Cliente não cadastrado)"]
    N2 -->|F| N4{"N4: possuiLocacaoEmAberto"}
    N3 --> N9(["N9: Fim"])
    N4 -->|V| N5["N5: return false (Locação em aberto)"]
    N4 -->|F| N6{"N6: !consoleDisponivel"}
    N5 --> N9
    N6 -->|V| N7["N7: return false (Console indisponível)"]
    N6 -->|F| N8["N8: return true (Locação autorizada)"]
    N7 --> N9
    N8 --> N9
```

### Cálculo de $V(G)$
* **Nós ($N$):** `9` (`N1` a `N9`) | **Arestas ($E$):** `11` | **Componentes conexos ($P$):** `1`
* **Cálculo:** $V(G) = 11 - 9 + 2(1) = \mathbf{4}$ *(3 nós de decisão + 1 = 4)*.
* **Relação com os testes:** os **4 caminhos independentes** correspondem às regras `R2`, `R3`, `R4` e `R1` (complementados por `R5` e `R6`).

---

## 7.4 Função 3: `validarCpf` (`src/services/clienteService.js`, linhas 14–38)

### Grafo de Fluxo de Controle (CFG)
```mermaid
flowchart TD
    N1["N1: Início (cpf)"] --> N2{"N2: typeof cpf !== 'string'"}
    N2 -->|V| N3["N3: return inválido (tipo)"]
    N2 -->|F| N4{"N4: /^\\d{11}$/.test(texto)"}
    N3 --> N13(["N13: Fim"])
    N4 -->|V| N7{"N7: /^(\\d)\\1{10}$/.test(digitos)"}
    N4 -->|F| N5{"N5: /^\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}$/.test(texto)"}
    N5 -->|V| N7
    N5 -->|F| N6["N6: return inválido (formato)"]
    N6 --> N13
    N7 -->|V| N8["N8: return inválido (dígitos iguais)"]
    N7 -->|F| N9{"N9: dv1 !== Number(digitos[9])"}
    N8 --> N13
    N9 -->|V| N11["N11: return inválido (DVs)"]
    N9 -->|F| N10{"N10: dv2 !== Number(digitos[10])"}
    N10 -->|V| N11
    N10 -->|F| N12["N12: return válido + cpfFormatado"]
    N11 --> N13
    N12 --> N13
```

### Cálculo de $V(G)$
* **Nós ($N$):** `13` (`N1` a `N13`) | **Arestas ($E$):** `18` | **Componentes conexos ($P$):** `1`
* **Cálculo:** $V(G) = 18 - 13 + 2(1) = \mathbf{7}$ *(6 decisões atômicas + 1 = 7)*.
* **Relação com os testes:** os casos `CPF-01` a `CPF-06` exercitam os caminhos de formato com e sem máscara, tamanho incorreto, dígitos repetidos e dígitos verificadores inválidos; o ramo `N2 -> N3` (`typeof cpf !== 'string'`) ficou mapeado como lacuna de teste unitário.

---

## 7.5 Função 4: `criarLocacao` (`src/controllers/locacaoController.js`, linhas 113–177)

### Refatoração guiada pela Análise Estática
Na versão inicial do MVP, `criarLocacao` possuía complexidade **`11`**, violando o limite `10`. A extração de `registrarLocacao` (`3` antes / `1` isolado) e `tratarErroLocacao` (`3`) reduziu sua complexidade para **`9`** ($\le 10$). Da mesma forma, na implementação do módulo de clientes, `extrairDadosCadastro` atingiu complexidade **`15`** no ESLint antes da extração de `extrairEndereco`, reduzindo sua complexidade para **`7`**.

### Tabela Resumo da Complexidade no Projeto (`src/`)
Medição verificada diretamente via ESLint (`npx eslint src/ --rule 'complexity: ["warn", 1]'`) com todas as funções dentro do limite $\le 10$:

| Arquivo | Função | $V(G)$ | Status ESLint ($\le 10$) |
|---|---|---:|---|
| `src/services/locacaoService.js` | `calcularValorLocacao` | **8** | Aprovado |
| `src/services/locacaoService.js` | `validarElegibilidadeLocacao` | **4** | Aprovado |
| `src/services/locacaoService.js` | `normalizarDataIso` | **6** | Aprovado |
| `src/services/locacaoService.js` | `verificarDevolucaoVencida` | **6** | Aprovado |
| `src/services/locacaoService.js` | `validarDevolucaoAntecipada` | **8** | Aprovado |
| `src/services/clienteService.js` | `calcularDigitoVerificador` | **3** | Aprovado |
| `src/services/clienteService.js` | `validarCpf` | **7** | Aprovado |
| `src/controllers/locacaoController.js` | `atualizarStatusConsolesVencidos` | **3** | Aprovado |
| `src/controllers/locacaoController.js` | `verificarDadosLocacao` | **3** | Aprovado |
| `src/controllers/locacaoController.js` | `tratarErroLocacao` | **3** | Aprovado |
| `src/controllers/locacaoController.js` | `criarLocacao` | **9** | Aprovado |
| `src/controllers/locacaoController.js` | `buscarLocacaoAtual` | **2** | Aprovado |
| `src/controllers/locacaoController.js` | `validarAtualizacaoLocacao` | **7** | Aprovado |
| `src/controllers/locacaoController.js` | `sincronizarConsolesAposEdicao` | **3** | Aprovado |
| `src/controllers/locacaoController.js` | `atualizarLocacao` | **9** | Aprovado |
| `src/controllers/locacaoController.js` | `excluirLocacao` | **7** | Aprovado |
| `src/controllers/locacaoController.js` | `buscarDadosDevolucaoAntecipada` | **2** | Aprovado |
| `src/controllers/locacaoController.js` | `devolverLocacaoAntecipada` | **10** | Aprovado *(no limite máximo)* |
| `src/controllers/locacaoController.js` | `listarLocacoes` | **2** | Aprovado |
| `src/controllers/locacaoController.js` | `listarConsoles` | **2** | Aprovado |
| `src/controllers/clienteController.js` | `limparTexto` | **2** | Aprovado |
| `src/controllers/clienteController.js` | `extrairDadosCadastro` | **7** *(era 15 antes da extração)* | Aprovado |
| `src/controllers/clienteController.js` | `validarDadosCadastro` | **10** | Aprovado *(no limite máximo)* |
| `src/controllers/clienteController.js` | `listarClientes` | **2** | Aprovado |
| `src/controllers/clienteController.js` | `tratarErroCliente` | **3** | Aprovado |
| `src/controllers/clienteController.js` | `criarCliente` | **3** | Aprovado |
| `src/controllers/clienteController.js` | `atualizarCliente` | **6** | Aprovado |
| `src/controllers/clienteController.js` | `removerEnderecoSeOrfao` | **3** | Aprovado |
| `src/controllers/clienteController.js` | `excluirCliente` | **6** | Aprovado |
