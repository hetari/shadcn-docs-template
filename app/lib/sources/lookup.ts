import type { ResolvedSourcesConfig } from "./types";

export function previewCandidatePaths(name: string, config: ResolvedSourcesConfig): string[] {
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
  return candidates;
}

export function codeTabCandidatePaths(name: string, config: ResolvedSourcesConfig): string[] {
  const candidates = previewCandidatePaths(name, config);
  for (const root of config.demoRoots) {
    candidates.push(`${root}/${name}Demo.vue`);
  }
  return candidates;
}

export function appPathToPreviewGlobKey(appPath: string): string {
  if (appPath.startsWith("../"))
    return appPath;
  if (!appPath.startsWith("app/"))
    return appPath;
  return `../${appPath.slice("app/".length)}`;
}

export function resolveFirstExistingPath(
  name: string,
  config: ResolvedSourcesConfig,
  exists: (appPath: string) => boolean,
  kind: "preview" | "code-tab",
): string | null {
  const candidates = kind === "preview"
    ? previewCandidatePaths(name, config)
    : codeTabCandidatePaths(name, config);
  return candidates.find(exists) ?? null;
}
