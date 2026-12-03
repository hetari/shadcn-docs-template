import { CONFIG_ROOT_BACKSLASH_RE, CONFIG_ROOT_WINDOWS_DRIVE_RE } from "~/lib/regexp/path";

/** Normalize a sources root or app-relative path (safe in client and server bundles). */
export function normalizeConfigRoot(root: string): string {
  let normalized = root.replace(CONFIG_ROOT_BACKSLASH_RE, "/");
  if (normalized.startsWith("./"))
    normalized = normalized.slice(2);
  while (normalized.endsWith("/"))
    normalized = normalized.slice(0, -1);
  return normalized;
}

export function isAbsoluteConfigPath(path: string): boolean {
  const unix = path.replace(CONFIG_ROOT_BACKSLASH_RE, "/");
  return unix.startsWith("/") || CONFIG_ROOT_WINDOWS_DRIVE_RE.test(unix);
}
