import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createError, defineEventHandler, getQuery } from "nuxt/server";
import { COMPONENT_SOURCE_PATH_RE } from "~/lib/regexp/content";

export default defineEventHandler(async (event) => {
  const path = getQuery(event).path;

  if (typeof path !== "string" || !COMPONENT_SOURCE_PATH_RE.test(path)) {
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
