declare module 'better-auth/node' {
  import type { IncomingHttpHeaders } from 'http';
  import type { Request, RequestHandler, Response } from 'express';

  export function fromNodeHeaders(headers: IncomingHttpHeaders): Headers;

  export function toNodeHandler(auth: {
    handler: (request: Request) => Promise<Response>;
  }): RequestHandler;
}
