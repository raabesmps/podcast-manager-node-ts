import type { EpisodeDTO } from '../models/podcast-model';
import type { PodcastTransferModel } from '../models/podcast-transfer-model';
import type { PodcastRepository } from '../repositories/podcasts-repository';
import { StatusCode } from '../utils/status-code';
import { normalize } from '../utils/text';
import { byNewest, toEpisodeDTO } from './episode-mapper';

export interface EpisodeFilter {
  podcastName?: string;
  category?: string;
}

type ErrorBody = { error: string };

/**
 * Filtra episódios pelo nome do podcast e/ou pela categoria.
 * A busca ignora maiúsculas e acentos, e o nome pode ser parcial ("codigo" acha "Código & Café").
 * Sem resultados → 200 com lista vazia (uma busca sem resultado não é erro).
 */
export async function serviceFilterEpisodes(
  repository: PodcastRepository,
  filter: EpisodeFilter,
): Promise<PodcastTransferModel<EpisodeDTO[] | ErrorBody>> {
  const name = normalize(filter.podcastName ?? '');
  const category = normalize(filter.category ?? '');

  if (!name && !category) {
    return {
      statusCode: StatusCode.BadRequest,
      body: { error: 'Informe o nome do podcast (?p=nome) ou a categoria (?category=nome).' },
    };
  }

  const data = await repository.findAll();
  const episodes = data.filter(
    (ep) =>
      (!name || normalize(ep.podcastName).includes(name)) &&
      (!category || ep.categories.some((c) => normalize(c) === category)),
  );

  return { statusCode: StatusCode.OK, body: episodes.sort(byNewest).map(toEpisodeDTO) };
}
