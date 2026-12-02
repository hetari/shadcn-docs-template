import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { inferControlsFromSource } from "../preview-controls";
import { collectPreviewTemplate } from "../preview-template";
import { generatePreviewGlobsModule } from "./generate-preview-globs";
import { appPathToPreviewGlobKey } from "./glob-keys";
import {
  codeTabCandidatePaths,
  previewCandidatePaths,
  resolveFirstExistingPath,
} from "./lookup";
import { isDemoGlobKey, isUiGlobKey } from "./path-kind";
import { resolveSourcesConfig } from "./resolve-config";
import { resolveSpecifierModulePath } from "./resolve-specifier";

const fixtureRoot = resolve(import.meta.dirname, "__fixtures__/adopter-layout");

const ADOPTER_DEMO_ROOTS = ["packages/registry/demos"] as const;
const ADOPTER_UI_ROOTS = ["packages/ui", "packages/ui-alt"] as const;

const adopterConfig = resolveSourcesConfig({
  demoRoots: [...ADOPTER_DEMO_ROOTS],
  uiRoots: [...ADOPTER_UI_ROOTS],
  installRoots: ["packages/ui"],
  specifiers: {
    "@workspace/ui/": "packages/ui",
    "@workspace/registry/": "packages/registry/demos",
  },
});

function existsOnDisk(appPath: string): boolean {
  return existsSync(resolve(fixtureRoot, appPath));
}

describe("adopter demo and ui roots", () => {
  it("replaces demo roots so the in-app demo tree is not a candidate", () => {
    const preview = previewCandidatePaths("ButtonDemo", adopterConfig);
    expect(preview.some(path => path.startsWith("app/components/demo"))).toBe(false);
    expect(preview[0]).toBe("packages/registry/demos/ButtonDemo.vue");
  });

  it("clears demo roots with an empty list", () => {
    const cleared = resolveSourcesConfig({ demoRoots: [], uiRoots: [] });
    expect(cleared.demoRoots).toEqual([]);
    expect(previewCandidatePaths("FlatDemo", cleared)).toEqual([]);
  });

  it("keeps defaults when demo roots are omitted", () => {
    const partial = resolveSourcesConfig({ uiRoots: ["packages/ui"] });
    expect(partial.demoRoots).toContain("app/components/demo");
  });

  it("resolves slashed name border-beam/basic to the demo file", () => {
    const hit = resolveFirstExistingPath(
      "border-beam/basic",
      adopterConfig,
      existsOnDisk,
      "preview",
    );
    expect(hit).toBe("packages/registry/demos/border-beam/basic.vue");
  });

  it("tries index.vue after name.vue on demo roots", () => {
    const exists = (appPath: string) => {
      if (appPath.endsWith("IndexOnly.vue"))
        return false;
      return existsOnDisk(appPath);
    };
    const hit = resolveFirstExistingPath("IndexOnly", adopterConfig, exists, "preview");
    expect(hit).toBe("packages/registry/demos/IndexOnly/index.vue");
  });

  it("adds Demo.vue only for the code tab", () => {
    const preview = previewCandidatePaths("SlugDemo", adopterConfig);
    const codeTab = codeTabCandidatePaths("SlugDemo", adopterConfig);
    expect(preview).toContain("packages/registry/demos/SlugDemo.vue");
    expect(preview).not.toContain("packages/registry/demos/SlugDemoDemo.vue");
    expect(codeTab).toContain("packages/registry/demos/SlugDemoDemo.vue");
  });

  it("resolves UI primitives with a lowercased folder first", () => {
    const hit = resolveFirstExistingPath(
      "Button",
      adopterConfig,
      existsOnDisk,
      "preview",
    );
    expect(hit).toBe("packages/ui/button/Button.vue");
  });

  it("prefers the earlier UI root when both contain the same component", () => {
    const hit = resolveFirstExistingPath(
      "Button",
      adopterConfig,
      existsOnDisk,
      "preview",
    );
    expect(hit).toBe("packages/ui/button/Button.vue");
    expect(hit).not.toBe("packages/ui-alt/button/Button.vue");
  });

  it("tries demo roots before UI roots for the same content name", () => {
    const hit = resolveFirstExistingPath(
      "PriorityDemo",
      adopterConfig,
      existsOnDisk,
      "preview",
    );
    expect(hit).toBe("packages/registry/demos/PriorityDemo.vue");
  });

  it("classifies glob keys under configured roots", () => {
    const demoKey = appPathToPreviewGlobKey("packages/registry/demos/PriorityDemo.vue");
    const uiKey = appPathToPreviewGlobKey("packages/ui/button/Button.vue");
    expect(isDemoGlobKey(demoKey, adopterConfig)).toBe(true);
    expect(isUiGlobKey(uiKey, adopterConfig)).toBe(true);
    expect(isDemoGlobKey(uiKey, adopterConfig)).toBe(false);
  });

  it("quotes external demo and UI directories as literals in generated globs", () => {
    const source = generatePreviewGlobsModule(adopterConfig);
    expect(source).toContain("\"../../packages/registry/demos/**/*.vue\"");
    expect(source).toContain("\"../../packages/ui/*/*.vue\"");
    expect(source).toContain("\"../../packages/ui/*.vue\"");
    expect(source).not.toMatch(/import\.meta\.glob\([^)]*install/);
    expect(source).toContain("index.ts");
    expect(source).toContain("variants.ts");
  });

  it("resolves specifiers in listed order using app-relative targets", () => {
    const specifiers = {
      "@workspace/registry/": "packages/registry/demos",
      "@workspace/ui/": "packages/ui",
    };
    expect(resolveSpecifierModulePath("@workspace/ui/button/Button.vue", specifiers))
      .toBe("../../packages/ui/button/Button.vue");
    expect(resolveSpecifierModulePath("@workspace/registry/border-beam/basic.vue", specifiers))
      .toBe("../../packages/registry/demos/border-beam/basic.vue");
  });

  it("clears the specifier map with an empty object", () => {
    const cleared = resolveSourcesConfig({ specifiers: {} });
    expect(resolveSpecifierModulePath("@/components/ui/button", cleared.specifiers)).toBeNull();
  });

  it("still exposes default @/ and ~/ specifiers when the map is omitted", () => {
    const defaults = resolveSourcesConfig();
    expect(resolveSpecifierModulePath("@/components/ui/button.vue", defaults.specifiers))
      .toBe("../components/ui/button.vue");
  });
});

describe("adopter preview-control fixtures", () => {
  it("still infers controls for a flat demo fixture", async () => {
    const source = await readFile(resolve(fixtureRoot, "packages/registry/demos/FlatDemo.vue"), "utf8");
    const controls = inferControlsFromSource(source);
    expect(controls.label?.value).toBe("Preview");
  });

  it("marks a v-if demo fixture as dynamic", async () => {
    const source = await readFile(resolve(fixtureRoot, "packages/registry/demos/VIfDemo.vue"), "utf8");
    const template = collectPreviewTemplate(source);
    expect(template.dynamic).toBe(true);
  });
});
