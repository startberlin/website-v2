declare namespace App {
  interface Locals {
    seoNoindex?: boolean;
    jobNavigation?: import('./lib/jobboard/metrics').JobNavigation;
  }
}
interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly SITE_INDEXABLE?: string;
  readonly VERCEL_ENV?: string;
  readonly CONTEXT?: string;
}
declare module 'virtual:start-run' {
  /** Options the website passes to the START Run game. */
  export interface StartRunOptions {
    [key: string]: unknown;
  }
  /** Hooks the game returns once mounted. */
  export interface StartRunApi {
    destroy?: () => void;
    [key: string]: unknown;
  }
  /** Mounts the game into `root` and starts it. Call once per mount. */
  export function createStartRun(root: HTMLElement, options?: StartRunOptions): StartRunApi;
}
declare const __RELEASE_COMMIT__: string | null;
declare const __RELEASE_TREE__: string | null;
