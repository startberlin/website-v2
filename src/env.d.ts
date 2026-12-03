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
  /** The revealed result: department ids and display names. */
  export interface StartRunResult {
    gate: string;
    coDriver: string;
    gateName: string;
    coDriverName: string;
  }
  /** Options the website passes to the START Run game. */
  export interface StartRunOptions {
    /** Target of the result's "Apply now" link. Without it the link is left out. */
    applyUrl?: string;
    /** Shows "Apply now" on the result screen. */
    applicationsOpen?: boolean;
    /** Sentence appended to the result sheet's closing note, e.g. the batch deadline. */
    batchNote?: string;
    /** Replaces "Apply now" as the result's primary action (same tab). */
    resultCta?: { label: string; href: string };
    /**
     * The site's own controls (e.g. Skip and Close). While the answer column is
     * beside the game the game moves this element to the top of that column; on
     * the full-size start screen, in the portrait layout and on destroy() it goes
     * back to where it was when the game was mounted.
     */
    controls?: HTMLElement;
    /** A result link was used; the link still navigates on its own. */
    onExit?: (reason: 'apply' | 'cta', detail: { href: string }) => void;
    /** Called once each time a run's result is revealed. */
    onResult?: (result: StartRunResult) => void;
  }
  /** Handle returned by createStartRun. Every method is a no-op after destroy(). */
  export interface StartRunApi {
    /** Removes all listeners, stops the loop and empties the root. */
    destroy(): void;
    /** Halts the game loop; keys other than Esc are ignored until resume(). */
    pause(): void;
    resume(): void;
    readonly paused: boolean;
    /** Starts a new game at the title screen. */
    restart(): void;
    /** Re-fits the game to the root's current size (call after the root resizes without a window resize); also puts `controls` in place. */
    fit(): void;
  }
  /**
   * Mounts the game into `root` (which needs a definite size; it becomes the
   * scroll container in portrait) and starts it. Call once per mount; call
   * destroy() before mounting again.
   */
  export function createStartRun(root: HTMLElement, options?: StartRunOptions): StartRunApi;
}
declare const __RELEASE_COMMIT__: string | null;
declare const __RELEASE_TREE__: string | null;
