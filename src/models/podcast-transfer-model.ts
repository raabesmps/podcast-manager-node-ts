import type { StatusCode } from '../utils/status-code';

/** Contrato entre service e controller: o status HTTP e o corpo da resposta. */
export interface PodcastTransferModel<T = unknown> {
  statusCode: StatusCode;
  body: T;
}
