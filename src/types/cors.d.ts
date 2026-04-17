declare module 'cors' {
  import type { RequestHandler } from 'express';

  export interface CorsRequest {
    headers: {
      origin?: string;
    };
  }

  export interface CorsOptions {
    origin?: boolean | string | RegExp | Array<string | RegExp>;
    credentials?: boolean;
    methods?: string | string[];
    allowedHeaders?: string | string[];
    exposedHeaders?: string | string[];
    maxAge?: number;
    preflightContinue?: boolean;
    optionsSuccessStatus?: number;
  }

  export type CorsOptionsDelegate = (
    req: CorsRequest,
    callback: (err: Error | null, options?: CorsOptions) => void,
  ) => void;

  export default function cors(
    options?: CorsOptions | CorsOptionsDelegate,
  ): RequestHandler;
}
