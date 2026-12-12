import { INSTALL_TEST_FILE_RE } from "~~/shared/regexp/path";
import { FILE_EXT_RE } from "~~/shared/regexp/surface";
import { readdir, realpath, stat } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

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
    if (![".vue", ".ts", ".css"].some(ext => entry.name.endsWith(ext)))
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

function installFolderCandidates(folder: string): string[] {
  const candidates = [folder];
  if (!folder.includes("/")) {
    candidates.push(`components/${folder}`, `components/ui/${folder}`);
  }
  return [...new Set(candidates)];
}

function sortInstallSteps(
  steps: ManualInstallStepDraft[],
  folder: string,
): ManualInstallStepDraft[] {
  const mainName = folder.split("/").pop() ?? folder;
  return steps.toSorted((a, b) => {
    const mainA = a.filename.replace(FILE_EXT_RE, "").toLowerCase() === mainName.toLowerCase();
    const mainB = b.filename.replace(FILE_EXT_RE, "").toLowerCase() === mainName.toLowerCase();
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

async function stepsForCandidate(
  candidate: string,
  config: ResolvedSourcesConfig,
  rootDir: string,
): Promise<ManualInstallStepDraft[]> {
  const steps: ManualInstallStepDraft[] = [];

  await Promise.all(
    config.installRoots.map(async (installRoot) => {
      const targetDir = join(rootDir, installRoot, candidate);
      try {
        const canonicalInstallRoot = await realpath(join(rootDir, installRoot));
        const info = await stat(targetDir);
        if (!info.isDirectory())
          return;
        const canonicalTarget = await realpath(targetDir);
        if (!isPathContainedInRoot(canonicalTarget, canonicalInstallRoot))
          return;
        await walkInstallFiles(targetDir, rootDir, installRoot, candidate, steps);
      }
      catch {
        // skip missing or unreadable install roots
      }
    }),
  );

  return steps;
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

  const grouped = await Promise.all(
    installFolderCandidates(folder).map(candidate =>
      stepsForCandidate(candidate, config, rootDir),
    ),
  );
  const steps = grouped.find(group => group.length > 0) ?? [];

  return withDuplicateTitles(sortInstallSteps(steps, folder));
}
