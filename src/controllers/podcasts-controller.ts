import type { IncomingMessage, ServerResponse } from 'node:http';
import type { PodcastRepository } from '../repositories/podcasts-repository';
import { serviceListEpisodes } from '../services/list-episodes-service';
import { serviceFilterEpisodes } from '../services/filter-episodes-service';
import { serviceListCategories } from '../services/list-categories-service';
import { sendJson } from '../utils/send';
import { StatusCode } from '../utils/status-code';

/*
 * CONTROLLERS
 * Traduzem HTTP ↔ service: leem a requisição, chamam o service e escrevem a resposta.
 * Não sabem de onde vêm os dados nem como são filtrados.
 */

export interface RequestContext {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  repository: PodcastRepository;
}

export type Controller = (ctx: RequestContext) => Promise<void>;

export const getListEpisodes: Controller = async ({ res, repository }) => {
  sendJson(res, await serviceListEpisodes(repository));
};

export const getFilterEpisodes: Controller = async ({ res, url, repository }) => {
  // Aceita ?p= (como na aula) e ?podcastName= (como no README da aula).
  const podcastName = url.searchParams.get('p') ?? url.searchParams.get('podcastName') ?? undefined;
  const category = url.searchParams.get('category') ?? undefined;
  sendJson(res, await serviceFilterEpisodes(repository, { podcastName, category }));
};

export const getCategories: Controller = async ({ res, repository }) => {
  sendJson(res, await serviceListCategories(repository));
};

export const getHealth: Controller = async ({ res }) => {
  sendJson(res, { statusCode: StatusCode.OK, body: { status: 'ok', uptimeSeconds: Math.round(process.uptime()) } });
};
