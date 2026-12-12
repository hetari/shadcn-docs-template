import { BACKSLASH_RE } from "../../../shared/regexp/path";

/** Directory of the generated `preview-globs` module, relative to the Nuxt root. */
export const PREVIEW_GLOBS_MODULE_DIR = "app/generated";

function pathSegments(path: string): string[] {
  return path
    .replace(BACKSLASH_RE, "/")
    .split("/")
    .filter(part => part.length > 0 && part !== ".");
}

/**
 * `import.meta.glob` is written in `app/generated`. A docs app at `apps/docs`
 * reaches the repo `packages` directory with `../../packages/ui`, which must
 * become `../../../../packages/ui` in the generated file. Returning that root
 * unchanged would scan `app/../../packages` from the wrong directory.
 */
function posixRelative(from: string, to: string): string {
  const fromParts = pathSegments(from);
  const toParts = pathSegments(to);
  let shared = 0;
  while (
    shared < fromParts.length
    && shared < toParts.length
    && fromParts[shared] === toParts[shared]
    && fromParts[shared] !== ".."
  ) {
    shared++;
  }
  const ups = fromParts.length - shared;
  const down = toParts.slice(shared);
  if (ups === 0 && down.length === 0)
    return ".";
  return [...Array.from({ length: ups }).fill(".."), ...down].join("/");
}

export function appPathToPreviewGlobKey(appPath: string): string {
  return posixRelative(PREVIEW_GLOBS_MODULE_DIR, appPath).replace(BACKSLASH_RE, "/");
}
