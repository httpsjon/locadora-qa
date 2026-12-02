import express from 'express';
import dotenv from 'dotenv';
import {
  atualizarLocacao,
  criarLocacao,
  devolverLocacaoAntecipada,
  excluirLocacao,
  listarConsoles,
  listarLocacoes
} from './controllers/locacaoController.js';
import {
  atualizarCliente,
  criarCliente,
  excluirCliente,
  listarClientes
} from './controllers/clienteController.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

app.get('/consoles', listarConsoles);
app.get('/clientes', listarClientes);
app.post('/clientes', criarCliente);
app.put('/clientes/:id', atualizarCliente);
app.delete('/clientes/:id', excluirCliente);
app.get('/locacoes', listarLocacoes);
app.post('/locacoes', criarLocacao);
app.put('/locacoes/:id', atualizarLocacao);
app.post('/locacoes/:id/devolucao-antecipada', devolverLocacaoAntecipada);
app.delete('/locacoes/:id', excluirLocacao);

if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    process.stdout.write(`Servidor rodando na porta ${PORT}\n`);
  });
}

export default app;