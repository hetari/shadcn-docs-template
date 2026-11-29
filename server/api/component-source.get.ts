import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createError, defineEventHandler, getQuery } from "nuxt/server";

const SOURCE_PATH_RE = /^(?:ui|demo)\/[\w./-]+\.(?:vue|ts)$/;

export default defineEventHandler(async (event) => {
  const path = getQuery(event).path;

  if (typeof path !== "string" || !SOURCE_PATH_RE.test(path)) {
    throw createError({
      status: 400,
      statusText: "Invalid component source path",
    });
  }

  const filePath = join(process.cwd(), "app/components", path);

  try {
    return await readFile(filePath, "utf8");
  }
  catch {
    throw createError({
      status: 404,
      statusText: `Component source not found: ${path}`,
    });
  }
});
