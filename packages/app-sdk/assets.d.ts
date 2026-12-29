/** Types for the files that Offtab builds into an app's pages. Add this to `types` in `tsconfig.json`. */

declare module '*.css';

declare module '*.svg' {
  /** The image itself, as a `data:` address. */
  const url: string;
  export default url;
}

declare module '*.png' {
  const url: string;
  export default url;
}

declare module '*.jpg' {
  const url: string;
  export default url;
}

declare module '*.jpeg' {
  const url: string;
  export default url;
}

declare module '*.gif' {
  const url: string;
  export default url;
}

declare module '*.webp' {
  const url: string;
  export default url;
}

declare module '*.avif' {
  const url: string;
  export default url;
}
