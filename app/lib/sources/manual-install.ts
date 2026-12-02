import { readdir, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { FILE_EXT_RE } from "~/lib/regexp/ui";
import type { ResolvedSourcesConfig } from "./types";
import { SourcePathError } from "./path-guards";

export type ManualInstallStep = {
  sourcePath: string;
  filename: string;
  ext: string;
  title: string;
};

const TEST_FILE_RE = /\.(?:spec|test)\.ts$/;

async function walkInstallFiles(
  dir: string,
  rootDir: string,
  installRoot: string,
  folder: string,
  steps: ManualInstallStep[],
): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkInstallFiles(full, rootDir, installRoot, folder, steps);
      continue;
    }
    if (!entry.isFile())
      continue;
    if (!entry.name.endsWith(".vue") && !entry.name.endsWith(".ts"))
      continue;
    if (TEST_FILE_RE.test(entry.name))
      continue;

    const appPath = relative(rootDir, full).split("\\").join("/");
    const ext = entry.name.split(".").pop() ?? "vue";

    steps.push({
      sourcePath: appPath,
      filename: entry.name,
      ext,
      title: entry.name,
    });
  }
}

function sortInstallSteps(steps: ManualInstallStep[], folder: string): ManualInstallStep[] {
  return steps.toSorted((a, b) => {
    const mainA = a.filename.replace(FILE_EXT_RE, "").toLowerCase() === folder.toLowerCase();
    const mainB = b.filename.replace(FILE_EXT_RE, "").toLowerCase() === folder.toLowerCase();
    if (mainA && !mainB)
      return -1;
    if (!mainA && mainB)
      return 1;
    if (a.ext === "vue" && b.ext !== "vue")
      return -1;
    if (a.ext !== "vue" && b.ext === "vue")
      return 1;
    if (a.filename === "index.ts" && b.filename !== "index.ts")
      return 1;
    if (a.filename !== "index.ts" && b.filename === "index.ts")
      return -1;
    return a.filename.localeCompare(b.filename);
  });
}

export async function listManualInstallSteps(
  folder: string,
  config: ResolvedSourcesConfig,
  rootDir: string,
): Promise<ManualInstallStep[]> {
  if (typeof folder !== "string" || folder.length === 0) {
    throw new SourcePathError(400, "Missing folder");
  }
  if (folder.includes("..") || folder.startsWith("/")) {
    throw new SourcePathError(400, "Invalid folder");
  }

  if (!config.installRoots.length) {
    throw new SourcePathError(400, "Folder outside install roots");
  }

  const steps: ManualInstallStep[] = [];
  for (const installRoot of config.installRoots) {
    const targetDir = join(rootDir, installRoot, folder);
    try {
      const info = await stat(targetDir);
      if (!info.isDirectory())
        continue;
    }
    catch {
      continue;
    }
    await walkInstallFiles(targetDir, rootDir, installRoot, folder, steps);
  }

  return sortInstallSteps(steps, folder);
}
