import type { EpisodeDTO, PodcastModel } from '../models/podcast-model';

/** Monta a resposta pública: capa e link do YouTube saem do videoId, quando existe. */
export function toEpisodeDTO(model: PodcastModel): EpisodeDTO {
  const videoId = model.videoId?.trim();
  return {
    ...model,
    cover: videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/maxresdefault.jpg` : null,
    link: videoId ? `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}` : null,
  };
}

/** Mais recentes primeiro. */
export function byNewest(a: PodcastModel, b: PodcastModel): number {
  return b.publishedAt.localeCompare(a.publishedAt);
}
