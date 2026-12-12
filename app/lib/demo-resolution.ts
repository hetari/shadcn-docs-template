import type { ResolvedSourcesConfig } from "~/lib/sources/types";
import { appPathToPreviewGlobKey, demoCandidatePaths } from "~/lib/sources/lookup";

type Loader<T = unknown> = () => Promise<T>;

/** Where demo files come from: the generated literal globs in the app, a plain map in tests. */
export type DemoGlobs = {
  /** Compiled demo components, by glob key. */
  components: Record<string, Loader>;
  /** Raw `.vue` source, by glob key. */
  rawVue: Record<string, Loader>;
  /** Raw helper `.ts` source (index, variants, types), by glob key. */
  rawTs: Record<string, Loader>;
};

export type ResolvedDemo = {
  /** Glob key of the demo file. */
  key: string;
  loadComponent: Loader;
};

/** Content name to the demo file it means, or null. The only place the name rules live. */
export function resolveDemo(
  name: string,
  config: ResolvedSourcesConfig,
  globs: Pick<DemoGlobs, "components">,
): ResolvedDemo | null {
  for (const appPath of demoCandidatePaths(name, config)) {
    const key = appPathToPreviewGlobKey(appPath);
    const loadComponent = globs.components[key];
    if (loadComponent)
      return { key, loadComponent };
  }
  return null;
}

/** Raw source for an app path from the embedded globs, or null. */
export async function loadEmbeddedRawSource(
  appPath: string,
  globs: Pick<DemoGlobs, "rawVue" | "rawTs">,
): Promise<string | null> {
  const key = appPathToPreviewGlobKey(appPath);
  for (const load of [globs.rawVue[key], globs.rawTs[key]]) {
    if (!load)
      continue;
    // Sequential on purpose: first loader that yields a string wins, so later globs aren't fetched.
    // oxlint-disable-next-line no-await-in-loop
    const raw = await load();
    if (typeof raw === "string")
      return raw;
  }
  return null;
}
