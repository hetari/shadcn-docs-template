import { isAbsolute, normalize, resolve } from "node:path";

const PATH_SEGMENT_RE = /[/\\]/;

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
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "SourcePathError";
  }
}

export function resolveInsideRoots(appPath: string, roots: readonly string[], rootDir: string): string | null {
  assertAppRelativePath(appPath);
  const absoluteTarget = normalize(resolve(rootDir, appPath));
  for (const root of roots) {
    assertAppRelativePath(root);
    const absoluteRoot = normalize(resolve(rootDir, root));
    if (absoluteTarget === absoluteRoot || absoluteTarget.startsWith(`${absoluteRoot}/`))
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
  for (const root of roots) {
    const absoluteRoot = resolve(rootDir, root);
    const rootReal = await realpath(absoluteRoot);
    if (real === rootReal || real.startsWith(`${rootReal}/`))
      return absolute;
  }
  return null;
}
