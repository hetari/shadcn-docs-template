import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const root = "/home/hetari/My Data/Work/My stuff/sulaf/apps/docs";

export default defineConfig({
  root,
  resolve: {
    alias: {
      "~": resolve(root, "app"),
    },
  },
  test: {
    environment: "node",
    include: [
      "app/lib/sources/sources.defaults.test.ts",
      "app/lib/sources/source-api.test.ts",
      "app/lib/preview-controls.test.ts",
    ],
  },
});
