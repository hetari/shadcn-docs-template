import { readdir, realpath, stat } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

import { INSTALL_TEST_FILE_RE } from "~/lib/regexp/path";
import { FILE_EXT_RE } from "~/lib/regexp/ui";

import type { ResolvedSourcesConfig } from "./types";
import { isPathContainedInRoot, SourcePathError } from "./path-guards";

type ManualInstallStepDraft = {
  sourcePath: string;
  filename: string;
  ext: string;
  titleDir: string;
};

export type ManualInstallStep = {
  sourcePath: string;
  filename: string;
  ext: string;
  title: string;
};

async function walkInstallFiles(
  dir: string,
  rootDir: string,
  installRoot: string,
  folder: string,
  steps: ManualInstallStepDraft[],
): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  const childDirs: string[] = [];

  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      childDirs.push(full);
      continue;
    }
    if (!entry.isFile())
      continue;
    if (!entry.name.endsWith(".vue") && !entry.name.endsWith(".ts"))
      continue;
    if (INSTALL_TEST_FILE_RE.test(entry.name))
      continue;
    // Registry catalog metadata, not source a consumer should paste.
    if (entry.name === "item.ts")
      continue;

    const appPath = relative(rootDir, full).split("\\").join("/");
    const ext = entry.name.split(".").pop() ?? "vue";
    const folderRoot = join(rootDir, installRoot, folder);
    const relDir = relative(folderRoot, dirname(full)).split("\\").join("/");
    const titleDir = relDir && relDir !== "." ? `${relDir}/` : "";

    steps.push({
      sourcePath: appPath,
      filename: entry.name,
      ext,
      titleDir,
    });
  }

  await Promise.all(
    childDirs.map(childDir => walkInstallFiles(childDir, rootDir, installRoot, folder, steps)),
  );
}

function withDuplicateTitles(steps: ManualInstallStepDraft[]): ManualInstallStep[] {
  const filenameCounts = new Map<string, number>();
  for (const step of steps) {
    filenameCounts.set(step.filename, (filenameCounts.get(step.filename) ?? 0) + 1);
  }
  return steps.map((step) => {
    const duplicate = (filenameCounts.get(step.filename) ?? 0) > 1;
    return {
      sourcePath: step.sourcePath,
      filename: step.filename,
      ext: step.ext,
      title: duplicate ? `${step.titleDir}${step.filename}` : step.filename,
    };
  });
}

function sortInstallSteps(
  steps: ManualInstallStepDraft[],
  folder: string,
): ManualInstallStepDraft[] {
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

  const steps: ManualInstallStepDraft[] = [];
  await Promise.all(
    config.installRoots.map(async (installRoot) => {
      const targetDir = join(rootDir, installRoot, folder);
      try {
        const canonicalInstallRoot = await realpath(join(rootDir, installRoot));
        const info = await stat(targetDir);
        if (!info.isDirectory())
          return;
        const canonicalTarget = await realpath(targetDir);
        if (!isPathContainedInRoot(canonicalTarget, canonicalInstallRoot))
          return;
        await walkInstallFiles(targetDir, rootDir, installRoot, folder, steps);
      }
      catch {
        // skip missing or unreadable install roots
      }
    }),
  );

  return withDuplicateTitles(sortInstallSteps(steps, folder));
}
