/** Como um episódio é guardado no repositório (podcasts.json). */
export interface PodcastModel {
  id: string;
  podcastName: string;
  episode: string;
  description: string;
  durationMinutes: number;
  publishedAt: string; // AAAA-MM-DD
  categories: string[];
  /** Id do vídeo no YouTube. Opcional: os dados de exemplo são fictícios e não têm vídeo. */
  videoId?: string;
}

/** Como um episódio sai na resposta da API: com capa e link quando há vídeo. */
export interface EpisodeDTO extends PodcastModel {
  cover: string | null;
  link: string | null;
}

/** Uma "sessão" de categoria, como as fileiras de um app de streaming. */
export interface CategorySection {
  category: string;
  total: number;
  episodes: EpisodeDTO[];
}
