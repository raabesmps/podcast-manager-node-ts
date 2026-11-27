import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/podcasts-repository';
import { serviceListEpisodes } from '../src/services/list-episodes-service';
import { serviceFilterEpisodes } from '../src/services/filter-episodes-service';
import { serviceListCategories } from '../src/services/list-categories-service';
import { toEpisodeDTO } from '../src/services/episode-mapper';
import { EPISODES } from './fixtures';

const repo = () => createMemoryRepository(EPISODES);

describe('listar episódios', () => {
  test('devolve todos, do mais recente para o mais antigo', async () => {
    const { statusCode, body } = await serviceListEpisodes(repo());
    assert.equal(statusCode, 200);
    assert.deepEqual(body.map((e) => e.id), ['a2', 'b1', 'a1']);
  });

  test('lista vazia também é 200', async () => {
    const { statusCode, body } = await serviceListEpisodes(createMemoryRepository([]));
    assert.equal(statusCode, 200);
    assert.deepEqual(body, []);
  });
});

describe('filtrar episódios', () => {
  test('por nome do podcast, ignorando maiúsculas e acentos', async () => {
    const { body } = await serviceFilterEpisodes(repo(), { podcastName: 'CODIGO' });
    assert.ok(Array.isArray(body));
    assert.deepEqual(body.map((e) => e.id), ['a2', 'a1']);
  });

  test('por nome parcial', async () => {
    const { body } = await serviceFilterEpisodes(repo(), { podcastName: 'movimento' });
    assert.ok(Array.isArray(body) && body.length === 1);
  });

  test('por categoria', async () => {
    const { body } = await serviceFilterEpisodes(repo(), { category: 'Saude' });
    assert.ok(Array.isArray(body));
    assert.deepEqual(body.map((e) => e.id), ['b1']);
  });

  test('por nome e categoria juntos', async () => {
    const { body } = await serviceFilterEpisodes(repo(), { podcastName: 'código', category: 'carreira' });
    assert.ok(Array.isArray(body));
    assert.deepEqual(body.map((e) => e.id), ['a2']);
  });

  test('sem resultado → 200 com lista vazia', async () => {
    const { statusCode, body } = await serviceFilterEpisodes(repo(), { podcastName: 'inexistente' });
    assert.equal(statusCode, 200);
    assert.deepEqual(body, []);
  });

  test('sem nenhum filtro → 400 explicando o que falta', async () => {
    const { statusCode, body } = await serviceFilterEpisodes(repo(), { podcastName: '   ' });
    assert.equal(statusCode, 400);
    assert.match((body as { error: string }).error, /\?p=/);
  });
});

describe('sessões por categoria', () => {
  test('agrupa por categoria em ordem alfabética', async () => {
    const { body } = await serviceListCategories(repo());
    assert.deepEqual(body.map((s) => s.category), ['carreira', 'esporte', 'programação', 'saúde']);
  });

  test('episódio com várias categorias aparece em cada sessão', async () => {
    const { body } = await serviceListCategories(repo());
    const programacao = body.find((s) => s.category === 'programação');
    assert.equal(programacao?.total, 2);
    assert.deepEqual(programacao?.episodes.map((e) => e.id), ['a2', 'a1']);
    assert.ok(body.find((s) => s.category === 'carreira')?.episodes.some((e) => e.id === 'a2'));
  });
});

describe('mapeamento para a resposta', () => {
  test('com videoId, monta capa e link do YouTube', () => {
    const dto = toEpisodeDTO(EPISODES[2]!);
    assert.equal(dto.cover, 'https://i.ytimg.com/vi/abc123/maxresdefault.jpg');
    assert.equal(dto.link, 'https://www.youtube.com/watch?v=abc123');
  });

  test('sem videoId, capa e link ficam null', () => {
    const dto = toEpisodeDTO(EPISODES[0]!);
    assert.equal(dto.cover, null);
    assert.equal(dto.link, null);
  });
});
