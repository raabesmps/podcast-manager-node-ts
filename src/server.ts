import { createServer } from 'node:http';
import { createApp } from './app';

function readPort(value: string | undefined): number {
  if (value === undefined || value === '') return 3333;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`PORT inválida: "${value}". Use um número entre 0 e 65535.`);
  }
  return port;
}

const port = readPort(process.env.PORT);
const server = createServer(createApp());

server.listen(port, () => {
  console.log(`🎙️  Podcast Manager rodando em http://localhost:${port}`);
  console.log(`   API: http://localhost:${port}/api/categories`);
});

// Encerra com calma: para de aceitar conexões e termina as que estão abertas.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.log('\n   Desligando o servidor...');
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
