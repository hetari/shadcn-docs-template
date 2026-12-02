import { createError, defineEventHandler, getQuery } from "nuxt/server";
import type { ResolvedSourcesConfig } from "~/lib/sources/types";
import sourcesConfig from "~/generated/sources-config.json";
import { listManualInstallSteps } from "~/lib/sources/manual-install";
import { SourcePathError } from "~/lib/sources/path-guards";
import { readSourceAtPath } from "~/lib/sources/read-source";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const path = query.path;
  const folder = query.folder;
  const config = sourcesConfig as ResolvedSourcesConfig;
  const rootDir = process.cwd();

  if (path !== undefined && folder !== undefined) {
    throw createError({ status: 400, statusText: "Pass either path or folder" });
  }

  if (path !== undefined) {
    if (typeof path !== "string") {
      throw createError({ status: 400, statusText: "Invalid path" });
    }
    try {
      return await readSourceAtPath(path, config, rootDir);
    }
    catch (error) {
      if (error instanceof SourcePathError) {
        throw createError({ status: error.status, statusText: error.message });
      }
      throw error;
    }
  }

  if (folder !== undefined) {
    if (typeof folder !== "string") {
      throw createError({ status: 400, statusText: "Invalid folder" });
    }
    try {
      return await listManualInstallSteps(folder, config, rootDir);
    }
    catch (error) {
      if (error instanceof SourcePathError) {
        throw createError({ status: error.status, statusText: error.message });
      }
      throw error;
    }
  }

  throw createError({ status: 400, statusText: "Missing path or folder" });
});
