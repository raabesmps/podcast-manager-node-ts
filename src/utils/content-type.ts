export const ContentType = {
  JSON: 'application/json; charset=utf-8',
  HTML: 'text/html; charset=utf-8',
  CSS: 'text/css; charset=utf-8',
  JAVASCRIPT: 'text/javascript; charset=utf-8',
  SVG: 'image/svg+xml',
  ICO: 'image/x-icon',
  TEXT: 'text/plain; charset=utf-8',
} as const;

export type ContentType = (typeof ContentType)[keyof typeof ContentType];

const BY_EXTENSION: Record<string, ContentType> = {
  '.html': ContentType.HTML,
  '.css': ContentType.CSS,
  '.js': ContentType.JAVASCRIPT,
  '.svg': ContentType.SVG,
  '.ico': ContentType.ICO,
  '.json': ContentType.JSON,
};

export function contentTypeFor(extension: string): ContentType {
  return BY_EXTENSION[extension.toLowerCase()] ?? ContentType.TEXT;
}
