/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FEATURE_CATEGORIES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
