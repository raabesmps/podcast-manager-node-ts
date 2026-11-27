import type { EpisodeDTO } from '../models/podcast-model';
import type { PodcastTransferModel } from '../models/podcast-transfer-model';
import type { PodcastRepository } from '../repositories/podcasts-repository';
import { StatusCode } from '../utils/status-code';
import { byNewest, toEpisodeDTO } from './episode-mapper';

/** Lista todos os episódios, do mais recente para o mais antigo. */
export async function serviceListEpisodes(repository: PodcastRepository): Promise<PodcastTransferModel<EpisodeDTO[]>> {
  const data = await repository.findAll();
  return { statusCode: StatusCode.OK, body: data.sort(byNewest).map(toEpisodeDTO) };
}
