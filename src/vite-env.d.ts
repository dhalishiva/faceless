/// <reference types="vite/client" />
import 'react';

interface ImportMetaEnv {
  readonly VITE_MODEL_URL?: string;
  readonly VITE_MODEL_SHA256?: string;
}
declare global {
  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}
declare module 'react' {
  // Lets components pass CSS custom properties through `style`.
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined;
  }
}
