import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { createJsonRepository, type PodcastRepository } from './repositories/podcasts-repository';
import { routes } from './routes/routes';
import { contentTypeFor } from './utils/content-type';
import { HttpMethod } from './utils/http-methods';
import { sendError } from './utils/send';
import { StatusCode } from './utils/status-code';

export interface AppOptions {
  repository?: PodcastRepository;
  /** Pasta do front-end. Padrão: public/ (ou PUBLIC_DIR). */
  publicDir?: string;
  /** Silencia o log de erros (útil nos testes). */
  quiet?: boolean;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

/**
 * Cria o "app": a função que o http.createServer chama a cada requisição.
 * - /api/*  → tabela de rotas (404 se o caminho não existe, 405 se o método não é aceito)
 * - resto   → arquivos estáticos do front-end
 * - qualquer erro inesperado → 500 em JSON, e o servidor continua de pé
 *
 * Na aula, uma rota desconhecida nunca recebia resposta e a requisição ficava pendurada.
 */
export function createApp({ repository = createJsonRepository(), publicDir = process.env.PUBLIC_DIR ?? 'public', quiet = false }: AppOptions = {}) {
  const root = resolve(publicDir);

  async function serveStatic(req: IncomingMessage, res: ServerResponse, url: URL) {
    if (req.method !== HttpMethod.GET && req.method !== HttpMethod.HEAD) {
      return sendError(res, StatusCode.MethodNotAllowed, 'Método não permitido.', { Allow: 'GET, HEAD' });
    }
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return sendError(res, StatusCode.BadRequest, 'Caminho inválido.');
    }
    const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);

    // Proteção contra path traversal (ex.: /../../.env): o arquivo precisa estar dentro de public/.
    if (file !== root && !file.startsWith(root + sep)) {
      return sendError(res, StatusCode.NotFound, 'Arquivo não encontrado.');
    }
    try {
      const content = await readFile(file);
      res.writeHead(StatusCode.OK, { 'Content-Type': contentTypeFor(extname(file)), 'Content-Length': content.length });
      res.end(content);
    } catch {
      sendError(res, StatusCode.NotFound, 'Arquivo não encontrado.');
    }
  }

  return async function app(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const isApi = url.pathname === '/api' || url.pathname.startsWith('/api/');

    try {
      if (!isApi) return await serveStatic(req, res, url);

      if (req.method === HttpMethod.OPTIONS) {
        res.writeHead(StatusCode.NoContent, CORS_HEADERS);
        return res.end();
      }

      const path = url.pathname.replace(/\/+$/, '') || '/';
      const candidates = routes.filter((route) => route.path === path);
      if (candidates.length === 0) {
        return sendError(res, StatusCode.NotFound, `Rota ${url.pathname} não encontrada.`, CORS_HEADERS);
      }

      // HEAD é um GET sem corpo: o Node descarta o corpo sozinho.
      const method = req.method === HttpMethod.HEAD ? HttpMethod.GET : req.method;
      const route = candidates.find((r) => r.method === method);
      if (!route) {
        const allow = [...new Set(candidates.map((r) => r.method)), HttpMethod.OPTIONS].join(', ');
        return sendError(res, StatusCode.MethodNotAllowed, 'Método não permitido.', { ...CORS_HEADERS, Allow: allow });
      }

      for (const [key, value] of Object.entries(CORS_HEADERS)) res.setHeader(key, value);
      await route.controller({ req, res, url, repository });
    } catch (err) {
      if (!quiet) console.error(err);
      if (!res.headersSent) sendError(res, StatusCode.InternalServerError, 'Erro interno no servidor.');
      else res.end();
    }
  };
}
