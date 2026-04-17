declare module 'express' {
  import type * as core from 'express-serve-static-core';

  interface Express extends core.Express {}
  interface Request extends core.Request {}
  interface Response extends core.Response {}
  interface Router extends core.Router {}
  type NextFunction = core.NextFunction;
  type RequestHandler = core.RequestHandler;
  interface Application extends core.Application {}

  function express(): core.Express;

  namespace express {
    function Router(): core.Router;
    function json(): core.RequestHandler;
    function urlencoded(options?: any): core.RequestHandler;
    function static(root: string): core.RequestHandler;
  }

  export default express;
  export {
    Express,
    Request,
    Response,
    Router,
    NextFunction,
    RequestHandler,
    Application,
  };
}
