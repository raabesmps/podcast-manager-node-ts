import { getCategories, getFilterEpisodes, getHealth, getListEpisodes, type Controller } from '../controllers/podcasts-controller';
import { HttpMethod } from '../utils/http-methods';

export const Routes = {
  LIST: '/api/list',
  EPISODES: '/api/podcasts',
  CATEGORIES: '/api/categories',
  HEALTH: '/api/health',
} as const;

export interface Route {
  method: HttpMethod;
  path: string;
  controller: Controller;
}

/** Tabela de rotas: para criar um endpoint novo, basta uma linha aqui. */
export const routes: Route[] = [
  { method: HttpMethod.GET, path: Routes.LIST, controller: getListEpisodes },
  { method: HttpMethod.GET, path: Routes.EPISODES, controller: getFilterEpisodes },
  { method: HttpMethod.GET, path: Routes.CATEGORIES, controller: getCategories },
  { method: HttpMethod.GET, path: Routes.HEALTH, controller: getHealth },
];
