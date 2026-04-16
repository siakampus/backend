declare module 'validator' {
  function isEmail(str: string): boolean;
  function isPassword(str: string): boolean;
  function escape(str: string): string;
  function trim(str: string): string;
  export { isEmail, isPassword, escape, trim };
}
