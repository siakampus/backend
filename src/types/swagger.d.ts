declare module 'swagger-ui-express' {
  import { RequestHandler } from 'express';

  function serve(req: any, res: any, next: any): void;
  function setup(swaggerSpec: any, options?: any): RequestHandler;

  export { serve, setup };
}

declare module 'swagger-jsdoc' {
  function swaggerJsdoc(options: any): any;
  export default swaggerJsdoc;
}
