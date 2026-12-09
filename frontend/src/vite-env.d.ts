/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional API origin. Leave unset to call same-origin /api (proxied). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
