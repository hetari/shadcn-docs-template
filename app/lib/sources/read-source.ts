import { constants } from "node:fs";
import { access, readFile, realpath } from "node:fs/promises";
import { isAbsolute, normalize, resolve } from "node:path";

import type { ResolvedSourcesConfig } from "./types";
import { isPathContainedInRoot, resolveInsideRoots, SourcePathError } from "./path-guards";

async function assertRealPathStillInsideRoots(
  confinedPath: string,
  roots: readonly string[],
  rootDir: string,
): Promise<void> {
  const real = await realpath(confinedPath);
  const rootReals = await Promise.all(
    roots.map(async (root) => {
      const absoluteRoot = normalize(resolve(rootDir, root));
      try {
        return await realpath(absoluteRoot);
      }
      catch {
        return null;
      }
    }),
  );
  for (const rootReal of rootReals) {
    if (rootReal && isPathContainedInRoot(real, rootReal))
      return;
  }
  throw new SourcePathError(400, "Source path outside readable roots");
}

export async function readSourceAtPath(
  appPath: string,
  config: ResolvedSourcesConfig,
  rootDir: string,
): Promise<string> {
  if (typeof appPath !== "string" || appPath.length === 0) {
    throw new SourcePathError(400, "Missing path");
  }
  if (isAbsolute(appPath) || appPath.startsWith("/")) {
    throw new SourcePathError(400, "Invalid source path");
  }

  const confined = resolveInsideRoots(appPath, config.readableRoots, rootDir);
  if (!confined) {
    throw new SourcePathError(400, "Source path outside readable roots");
  }

  try {
    await access(confined, constants.R_OK);
  }
  catch {
    throw new SourcePathError(404, `Source not found: ${appPath}`);
  }

  await assertRealPathStillInsideRoots(confined, config.readableRoots, rootDir);
  return readFile(confined, "utf8");
}
