import { relative } from "node:path";

/** Directory of the generated `preview-globs` module, relative to the Nuxt root. */
export const PREVIEW_GLOBS_MODULE_DIR = "app/generated";

const BACKSLASH_RE = /\\/g;

export function appPathToPreviewGlobKey(appPath: string): string {
  if (appPath.startsWith("../"))
    return appPath.replace(BACKSLASH_RE, "/");
  return relative(PREVIEW_GLOBS_MODULE_DIR, appPath).replace(BACKSLASH_RE, "/");
}
