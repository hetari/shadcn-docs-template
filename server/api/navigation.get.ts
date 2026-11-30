import { queryCollectionNavigation } from "@nuxt/content/server";
import { transformDocsNavigation } from "~~/shared/utils/navigation-tree";
import { defineEventHandler } from "nuxt/server";

export default defineEventHandler(async (event) => {
  event.res.headers.set("Cache-Control", "public, max-age=3600, s-maxage=3600");

  const data = await queryCollectionNavigation(event as any, "content", [
    "navigation",
    "new",
    "soon",
    "hide",
    "beta",
  ]);

  return transformDocsNavigation(data);
});
