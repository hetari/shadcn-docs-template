import type { ResolvedSourcesConfig } from "./types";
import { previewCandidatePaths } from "./lookup";

export function looksLikeSourcePath(input: string): boolean {
  return input.startsWith("app/");
}

export function isContentName(input: string, config: ResolvedSourcesConfig): boolean {
  if (!looksLikeSourcePath(input))
    return true;
  return !config.readableRoots.some(root => input === root || input.startsWith(`${root}/`))
    && !previewCandidatePaths(input, config).length;
}
