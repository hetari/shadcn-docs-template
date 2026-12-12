import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { looksLikeSourcePath } from "./classify";
import {
  generatePreviewGlobsModule,
  previewGlobModuleMentionsInstall,
} from "./generate-preview-globs";
import { appPathToPreviewGlobKey, demoCandidatePaths } from "./lookup";
import { resolveSourcesConfig } from "./resolve-config";

const exampleName = "ButtonDemo";

function resolveFirstExistingPath(name: string, config: Parameters<typeof demoCandidatePaths>[1], exists: (appPath: string) => boolean) {
  return demoCandidatePaths(name, config).find(exists) ?? null;
}

const rootDir = resolve(import.meta.dirname, "../../..");

describe("sources defaults", () => {
  const config = resolveSourcesConfig();

  it("omitted config resolves an example name to the in-app demo file", () => {
    const expected = `app/components/demo/${exampleName}.vue`;
    const resolved = resolveFirstExistingPath(
      exampleName,
      config,
      appPath => appPath === expected,
    );
    expect(resolved).toBe(expected);
  });

  it("treats an example name as a content name and the demo file as a source path", () => {
    expect(looksLikeSourcePath(exampleName, config)).toBe(false);
    expect(looksLikeSourcePath(`app/components/demo/${exampleName}.vue`, config)).toBe(true);
  });

  it("tries name.vue before the Demo-suffixed file, in one list", () => {
    const candidates = demoCandidatePaths(exampleName, config);
    const plain = candidates.indexOf(`app/components/demo/${exampleName}.vue`);
    const suffixed = candidates.indexOf(`app/components/demo/${exampleName}Demo.vue`);
    expect(plain).toBeGreaterThanOrEqual(0);
    expect(suffixed).toBeGreaterThan(plain);
  });

  it("generated module text quotes default demo and ui roots with vue, index.ts, and variants.ts", () => {
    const source = generatePreviewGlobsModule(config);
    expect(source).toContain("\"../components/demo/**/*.vue\"");
    expect(source).toContain("\"../components/ui/*/*.vue\"");
    expect(source).toContain("\"../components/ui/*.vue\"");
    expect(source).toContain("index.ts");
    expect(source).toContain("variants.ts");
    expect(previewGlobModuleMentionsInstall(source)).toBe(false);
  });

  it("maps app source paths to preview glob keys", () => {
    expect(appPathToPreviewGlobKey(`app/components/demo/${exampleName}.vue`)).toBe(
      `../components/demo/${exampleName}.vue`,
    );
    expect(appPathToPreviewGlobKey(`./app/components/demo/${exampleName}.vue`)).toBe(
      `../components/demo/${exampleName}.vue`,
    );
  });

  it("maps a parent monorepo package root onto app/generated", () => {
    expect(appPathToPreviewGlobKey("../../packages/ui/src/components/ui")).toBe(
      "../../../../packages/ui/src/components/ui",
    );
    const source = generatePreviewGlobsModule(
      resolveSourcesConfig({
        demoRoots: ["../../packages/registry/src/examples"],
        uiRoots: ["../../packages/ui/src/components/ui"],
        componentRoots: ["../../packages/registry/src/components"],
      }),
    );
    expect(source).toContain(
      "import.meta.glob(\"../../../../packages/registry/src/examples/**/*.vue\"",
    );
    expect(source).toContain("\"../../../../packages/registry/src/components/**/types.ts\"");
  });

  it("resolves a registry example file on disk", async () => {
    await access(
      resolve(rootDir, `app/components/demo/${exampleName}.vue`),
      constants.R_OK,
    );
  });
});
