/// <reference types="vite/client" />

declare module 'virtual:photo-manifest' {
  /** Image files that exist under public/images, e.g. "kerala/opening.jpg". */
  const files: string[];
  export default files;
}

declare module '*.md?raw' {
  const text: string;
  export default text;
}
