/** Vite puts the file's text in the bundle. */
declare module '*.py?raw' {
  const text: string;
  export default text;
}

declare module '*.mts?raw' {
  const text: string;
  export default text;
}

declare module '*.sh?raw' {
  const text: string;
  export default text;
}

declare module '*.css?raw' {
  const text: string;
  export default text;
}
