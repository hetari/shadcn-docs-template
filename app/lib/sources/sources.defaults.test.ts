import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { looksLikeSourcePath } from "./classify";
import { generatePreviewGlobsModule } from "./generate-preview-globs";
import {
  appPathToPreviewGlobKey,
  codeTabCandidatePaths,
  previewCandidatePaths,
  resolveFirstExistingPath,
} from "./lookup";
import { resolveSourcesConfig } from "./resolve-config";

const rootDir = resolve(import.meta.dirname, "../../..");

describe("sources defaults", () => {
  const config = resolveSourcesConfig();

  it("omitted config resolves ButtonDemo to the in-app demo file", () => {
    const expected = "app/components/demo/ButtonDemo.vue";
    const resolved = resolveFirstExistingPath(
      "ButtonDemo",
      config,
      appPath => appPath === expected,
      "preview",
    );
    expect(resolved).toBe(expected);
  });

  it("treats ButtonDemo as a content name and the demo file as a source path", () => {
    expect(looksLikeSourcePath("ButtonDemo", config)).toBe(false);
    expect(looksLikeSourcePath("app/components/demo/ButtonDemo.vue", config)).toBe(true);
  });

  it("uses name.vue for preview but adds Demo.vue only for the code tab", () => {
    const preview = previewCandidatePaths("ButtonDemo", config);
    const codeTab = codeTabCandidatePaths("ButtonDemo", config);
    expect(preview).toContain("app/components/demo/ButtonDemo.vue");
    expect(preview).not.toContain("app/components/demo/ButtonDemoDemo.vue");
    expect(codeTab).toContain("app/components/demo/ButtonDemoDemo.vue");
  });

  it("generated module text quotes default demo and ui roots with vue, index.ts, and variants.ts", () => {
    const source = generatePreviewGlobsModule(config);
    expect(source).toContain("\"../components/demo/**/*.vue\"");
    expect(source).toContain("\"../components/ui/*/*.vue\"");
    expect(source).toContain("\"../components/ui/*.vue\"");
    expect(source).toContain("index.ts");
    expect(source).toContain("variants.ts");
    expect(source).not.toMatch(/import\.meta\.glob\([^)]*install/);
  });

  it("maps app source paths to preview glob keys", () => {
    expect(appPathToPreviewGlobKey("app/components/demo/ButtonDemo.vue"))
      .toBe("../components/demo/ButtonDemo.vue");
    expect(appPathToPreviewGlobKey("./app/components/demo/ButtonDemo.vue"))
      .toBe("../components/demo/ButtonDemo.vue");
  });

  it("maps a parent monorepo package root onto app/generated", () => {
    expect(appPathToPreviewGlobKey("../../packages/ui/src/components/ui"))
      .toBe("../../../../packages/ui/src/components/ui");
    const source = generatePreviewGlobsModule(resolveSourcesConfig({
      demoRoots: ["../../packages/registry/src/examples"],
      uiRoots: ["../../packages/ui/src/components/ui"],
      componentRoots: ["../../packages/registry/src/components"],
    }));
    expect(source).toContain("import.meta.glob(\"../../../../packages/registry/src/examples/**/*.vue\"");
    expect(source).toContain("\"../../../../packages/registry/src/components/**/types.ts\"");
  });

  it("resolves the default ButtonDemo file on disk", async () => {
    await access(resolve(rootDir, "app/components/demo/ButtonDemo.vue"), constants.R_OK);
  });
});
