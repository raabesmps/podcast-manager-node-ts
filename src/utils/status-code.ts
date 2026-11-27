/**
 * Status HTTP usados pela API.
 * Objeto "as const" em vez de enum: é só JavaScript com tipos,
 * então roda igual no tsx, no tsup e no type stripping nativo do Node.
 */
export const StatusCode = {
  OK: 200,
  NoContent: 204,
  BadRequest: 400,
  NotFound: 404,
  MethodNotAllowed: 405,
  InternalServerError: 500,
} as const;

export type StatusCode = (typeof StatusCode)[keyof typeof StatusCode];
