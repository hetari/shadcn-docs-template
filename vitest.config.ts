import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));

export default defineConfig({
  resolve: {
    alias: {
      "~~": root,
      "~": resolve(root, "app"),
      "@": resolve(root, "app"),
    },
  },
  test: {
    environment: "node",
    include: ["{app,shared,modules,server}/**/*.{test,spec}.ts"],
  },
});
