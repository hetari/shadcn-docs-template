import { BACKSLASH_RE, CONFIG_ROOT_WINDOWS_DRIVE_RE } from "../../../shared/regexp/path";

/** Normalize a sources root or app-relative path (safe in client and server bundles). */
export function normalizeConfigRoot(root: string): string {
  let normalized = root.replace(BACKSLASH_RE, "/");
  if (normalized.startsWith("./"))
    normalized = normalized.slice(2);
  while (normalized.endsWith("/")) normalized = normalized.slice(0, -1);
  return normalized;
}

export function isAbsoluteConfigPath(path: string): boolean {
  const unix = path.replace(BACKSLASH_RE, "/");
  return unix.startsWith("/") || CONFIG_ROOT_WINDOWS_DRIVE_RE.test(unix);
}
