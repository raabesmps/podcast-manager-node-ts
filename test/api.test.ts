import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app';
import { createMemoryRepository, type PodcastRepository } from '../src/repositories/podcasts-repository';
import { EPISODES } from './fixtures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = (res: Response): Promise<any> => res.json();

let server: Server;
let base: string;
let publicDir: string;

async function start(repository: PodcastRepository) {
  const srv = createServer(createApp({ repository, publicDir, quiet: true }));
  await new Promise<void>((resolve) => srv.listen(0, resolve));
  return { srv, url: `http://localhost:${(srv.address() as AddressInfo).port}` };
}

/** fetch normaliza "/../" na URL; para testar path traversal precisamos mandar o caminho cru. */
function rawGet(path: string): Promise<number> {
  return new Promise((resolve, reject) => {
    request(`${base}${path}`, { path }, (res) => {
      res.resume();
      resolve(res.statusCode ?? 0);
    })
      .on('error', reject)
      .end();
  });
}

before(async () => {
  publicDir = await mkdtemp(join(tmpdir(), 'podcast-public-'));
  await writeFile(join(publicDir, 'index.html'), '<h1>Podcast Manager</h1>');
  ({ srv: server, url: base } = await start(createMemoryRepository(EPISODES)));
});

after(async () => {
  server.close();
  await rm(publicDir, { recursive: true, force: true });
});

describe('API', () => {
  test('GET /api/list → 200 com JSON', async () => {
    const res = await fetch(`${base}/api/list`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /application\/json/);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    assert.equal((await json(res)).length, 3);
  });

  test('GET /api/podcasts?p= filtra (como na aula)', async () => {
    const res = await fetch(`${base}/api/podcasts?p=${encodeURIComponent('código')}`);
    assert.equal(res.status, 200);
    assert.equal((await json(res)).length, 2);
  });

  test('GET /api/podcasts?podcastName= também funciona (como no README da aula)', async () => {
    const res = await fetch(`${base}/api/podcasts?podcastName=movimento`);
    assert.equal((await json(res)).length, 1);
  });

  test('GET /api/podcasts?category= filtra por categoria', async () => {
    const res = await fetch(`${base}/api/podcasts?category=carreira`);
    assert.deepEqual((await json(res)).map((e: { id: string }) => e.id), ['a2']);
  });

  test('GET /api/podcasts sem filtro → 400', async () => {
    const res = await fetch(`${base}/api/podcasts`);
    assert.equal(res.status, 400);
    assert.ok((await json(res)).error);
  });

  test('GET /api/categories → sessões por categoria', async () => {
    const body = await json(await fetch(`${base}/api/categories`));
    assert.deepEqual(body.map((s: { category: string }) => s.category), ['carreira', 'esporte', 'programação', 'saúde']);
  });

  test('barra no final é aceita', async () => {
    assert.equal((await fetch(`${base}/api/list/`)).status, 200);
  });

  test('GET /api/health', async () => {
    assert.equal((await json(await fetch(`${base}/api/health`))).status, 'ok');
  });

  test('rota inexistente → 404 (na aula a requisição ficava sem resposta)', async () => {
    const res = await fetch(`${base}/api/nao-existe`);
    assert.equal(res.status, 404);
    assert.match((await json(res)).error, /não encontrada/);
  });

  test('método errado → 405 com cabeçalho Allow', async () => {
    const res = await fetch(`${base}/api/list`, { method: 'POST' });
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'GET, OPTIONS');
  });

  test('OPTIONS (preflight de CORS) → 204 sem corpo', async () => {
    const res = await fetch(`${base}/api/list`, { method: 'OPTIONS' });
    assert.equal(res.status, 204);
    assert.equal(await res.text(), '');
  });

  test('HEAD → 200 sem corpo', async () => {
    const res = await fetch(`${base}/api/list`, { method: 'HEAD' });
    assert.equal(res.status, 200);
    assert.equal(await res.text(), '');
  });
});

describe('front-end estático', () => {
  test('GET / → index.html', async () => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await res.text(), /Podcast Manager/);
  });

  test('arquivo inexistente → 404', async () => {
    assert.equal((await fetch(`${base}/nao-existe.js`)).status, 404);
  });

  test('bloqueia path traversal', async () => {
    assert.equal(await rawGet('/../../package.json'), 404);
    assert.equal(await rawGet('/%2e%2e/%2e%2e/package.json'), 404);
  });
});

describe('erros inesperados', () => {
  test('falha no repositório → 500 em JSON e o servidor continua de pé', async () => {
    const broken: PodcastRepository = {
      findAll: async () => {
        throw new Error('disco cheio');
      },
    };
    const { srv, url } = await start(broken);
    try {
      const res = await fetch(`${url}/api/list`);
      assert.equal(res.status, 500);
      assert.equal((await json(res)).error, 'Erro interno no servidor.');
      assert.equal((await fetch(`${url}/api/health`)).status, 200);
    } finally {
      srv.close();
    }
  });
});
