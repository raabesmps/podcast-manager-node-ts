import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { PodcastModel } from '../models/podcast-model';

/*
 * REPOSITÓRIO
 * Única camada que sabe de onde os dados vêm (hoje, um arquivo JSON).
 * Para trocar por um banco de dados, basta outra implementação desta mesma interface.
 */
export interface PodcastRepository {
  findAll(): Promise<PodcastModel[]>;
}

/** Arquivo padrão: data/podcasts.json (ou o caminho em DATA_FILE). */
export const DEFAULT_DATA_FILE = resolve(process.env.DATA_FILE ?? 'data/podcasts.json');

function assertEpisodes(data: unknown, file: string): asserts data is PodcastModel[] {
  const valid =
    Array.isArray(data) &&
    data.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.podcastName === 'string' &&
        typeof item.episode === 'string' &&
        Array.isArray(item.categories),
    );
  if (!valid) throw new Error(`O arquivo ${file} não tem uma lista de episódios válida.`);
}

/**
 * Lê o arquivo a cada consulta (de forma assíncrona, sem travar o servidor).
 * Assim, editar o JSON aparece na hora, sem reiniciar.
 */
export function createJsonRepository(file: string = DEFAULT_DATA_FILE): PodcastRepository {
  return {
    async findAll() {
      const raw = await readFile(file, 'utf-8');
      const data: unknown = JSON.parse(raw);
      assertEpisodes(data, file);
      return data;
    },
  };
}

/** Repositório em memória: útil nos testes. */
export function createMemoryRepository(episodes: PodcastModel[]): PodcastRepository {
  return { findAll: async () => structuredClone(episodes) };
}
