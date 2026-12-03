import type { ResolvedSourcesConfig } from "./types";
import { normalizeConfigRoot } from "./resolve-config";

function lastSegmentLooksLikeFile(normalizedInput: string): boolean {
  const segment = normalizedInput.split("/").pop() ?? "";
  return segment.includes(".");
}

function isUnderReadableRoot(normalizedInput: string, root: string): boolean {
  const normalizedRoot = normalizeConfigRoot(root);
  if (normalizedRoot === "" || normalizedRoot === ".") {
    return normalizedInput.includes("/") && lastSegmentLooksLikeFile(normalizedInput);
  }
  return normalizedInput === normalizedRoot
    || normalizedInput.startsWith(`${normalizedRoot}/`);
}

export function looksLikeSourcePath(input: string, config: ResolvedSourcesConfig): boolean {
  const normalizedInput = normalizeConfigRoot(input);
  return config.readableRoots.some(root => isUnderReadableRoot(normalizedInput, root));
}

export function isContentName(input: string, config: ResolvedSourcesConfig): boolean {
  return !looksLikeSourcePath(input, config);
}
