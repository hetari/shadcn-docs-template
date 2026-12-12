import { PATH_SEGMENT_RE } from "~~/shared/regexp/path";
import { isAbsolute, normalize, relative, resolve } from "node:path";

export function hasParentSegment(path: string): boolean {
  return path.split(PATH_SEGMENT_RE).includes("..");
}

export function isAppRelativePath(path: string): boolean {
  return !isAbsolute(path) && !hasParentSegment(path);
}

export function assertAppRelativePath(path: string): void {
  if (isAbsolute(path) || hasParentSegment(path)) {
    throw new SourcePathError(400, "Invalid source path");
  }
}

export class SourcePathError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "SourcePathError";
  }
}

/** True when `target` is the same path as `root` or a descendant of `root`. */
export function isPathContainedInRoot(target: string, root: string): boolean {
  const rel = relative(root, target);
  if (rel === "")
    return true;
  return !rel.startsWith("..") && !isAbsolute(rel);
}

export function resolveInsideRoots(
  appPath: string,
  roots: readonly string[],
  rootDir: string,
): string | null {
  if (typeof appPath !== "string" || appPath.length === 0 || isAbsolute(appPath))
    return null;
  const absoluteTarget = normalize(resolve(rootDir, appPath));
  for (const root of roots) {
    if (isAbsolute(root))
      continue;
    const absoluteRoot = normalize(resolve(rootDir, root));
    if (isPathContainedInRoot(absoluteTarget, absoluteRoot))
      return absoluteTarget;
  }
  return null;
}

export async function resolveRealPathInsideRoots(
  appPath: string,
  roots: string[],
  rootDir: string,
  realpath: (target: string) => Promise<string>,
): Promise<string | null> {
  const absolute = resolveInsideRoots(appPath, roots, rootDir);
  if (!absolute)
    return null;
  const real = await realpath(absolute);
  const rootReals = await Promise.all(
    roots.map(async (root) => {
      try {
        return await realpath(resolve(rootDir, root));
      }
      catch {
        return null;
      }
    }),
  );
  for (const rootReal of rootReals) {
    if (rootReal && isPathContainedInRoot(real, rootReal))
      return absolute;
  }
  return null;
}
