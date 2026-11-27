import type { CategorySection } from '../models/podcast-model';
import type { PodcastTransferModel } from '../models/podcast-transfer-model';
import type { PodcastRepository } from '../repositories/podcasts-repository';
import { StatusCode } from '../utils/status-code';
import { byNewest, toEpisodeDTO } from './episode-mapper';

/**
 * "Listar os episódios em sessões de categorias", a feature principal do enunciado.
 * Um episódio com várias categorias aparece em cada uma delas, como nas fileiras de um streaming.
 * Sessões em ordem alfabética; dentro delas, episódios mais recentes primeiro.
 */
export async function serviceListCategories(
  repository: PodcastRepository,
): Promise<PodcastTransferModel<CategorySection[]>> {
  const data = (await repository.findAll()).sort(byNewest);
  const sections = new Map<string, CategorySection>();

  for (const episode of data) {
    for (const category of episode.categories) {
      const section = sections.get(category) ?? { category, total: 0, episodes: [] };
      section.episodes.push(toEpisodeDTO(episode));
      section.total = section.episodes.length;
      sections.set(category, section);
    }
  }

  const body = [...sections.values()].sort((a, b) => a.category.localeCompare(b.category, 'pt-BR'));
  return { statusCode: StatusCode.OK, body };
}
