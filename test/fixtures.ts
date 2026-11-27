import type { PodcastModel } from '../src/models/podcast-model';

export const EPISODES: PodcastModel[] = [
  {
    id: 'a1',
    podcastName: 'Código & Café',
    episode: 'API sem framework',
    description: '',
    durationMinutes: 60,
    publishedAt: '2026-01-10',
    categories: ['programação'],
  },
  {
    id: 'a2',
    podcastName: 'Código & Café',
    episode: 'Carreira júnior',
    description: '',
    durationMinutes: 50,
    publishedAt: '2026-03-01',
    categories: ['programação', 'carreira'],
  },
  {
    id: 'b1',
    podcastName: 'Corpo em Movimento',
    episode: 'Treino e sono',
    description: '',
    durationMinutes: 40,
    publishedAt: '2026-02-15',
    categories: ['saúde', 'esporte'],
    videoId: 'abc123',
  },
];
