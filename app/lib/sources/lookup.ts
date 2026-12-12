import type { ResolvedSourcesConfig } from "./types";

export { appPathToPreviewGlobKey } from "./glob-keys";

/**
 * Every app path a content name can mean, in priority order: demo roots
 * (`name.vue`, `name/index.vue`, `nameDemo.vue`), then UI roots. Preview and
 * source tab both resolve through this one list.
 */
export function demoCandidatePaths(name: string, config: ResolvedSourcesConfig): string[] {
  const candidates: string[] = [];
  for (const root of config.demoRoots) {
    candidates.push(`${root}/${name}.vue`);
    candidates.push(`${root}/${name}/index.vue`);
  }
  const nameL = name.toLowerCase();
  for (const root of config.uiRoots) {
    candidates.push(`${root}/${nameL}/${name}.vue`);
    candidates.push(`${root}/${name}.vue`);
  }
  for (const root of config.demoRoots) {
    candidates.push(`${root}/${name}Demo.vue`);
  }
  return candidates;
}
