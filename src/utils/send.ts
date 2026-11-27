import type { ServerResponse } from 'node:http';
import type { PodcastTransferModel } from '../models/podcast-transfer-model';
import { ContentType } from './content-type';
import { StatusCode } from './status-code';

/**
 * Escreve uma resposta JSON.
 * 204 (No Content) não pode ter corpo pelo protocolo HTTP: nesse caso só o status é enviado.
 * (No código da aula, o 204 era enviado com um "[]" no corpo.)
 */
export function sendJson(res: ServerResponse, { statusCode, body }: PodcastTransferModel, headers: Record<string, string> = {}) {
  if (statusCode === StatusCode.NoContent) {
    res.writeHead(statusCode, headers);
    res.end();
    return;
  }
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': ContentType.JSON,
    'Content-Length': Buffer.byteLength(payload),
    ...headers,
  });
  res.end(payload);
}

export function sendError(res: ServerResponse, statusCode: StatusCode, message: string, headers: Record<string, string> = {}) {
  sendJson(res, { statusCode, body: { error: message } }, headers);
}
