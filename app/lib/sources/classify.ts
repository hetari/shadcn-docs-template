import type { ResolvedSourcesConfig } from "./types";
import { normalizeConfigRoot } from "./resolve-config";

export function looksLikeSourcePath(input: string, config: ResolvedSourcesConfig): boolean {
  const normalizedInput = normalizeConfigRoot(input);
  return config.readableRoots.some(
    root => normalizedInput === root || normalizedInput.startsWith(`${root}/`),
  );
}

export function isContentName(input: string, config: ResolvedSourcesConfig): boolean {
  return !looksLikeSourcePath(input, config);
}
