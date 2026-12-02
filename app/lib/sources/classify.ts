import type { ResolvedSourcesConfig } from "./types";

export function looksLikeSourcePath(input: string, config: ResolvedSourcesConfig): boolean {
  return config.readableRoots.some(root => input === root || input.startsWith(`${root}/`));
}

export function isContentName(input: string, config: ResolvedSourcesConfig): boolean {
  return !looksLikeSourcePath(input, config);
}
