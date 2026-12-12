import { describe, expect, it } from "vitest";

import { inferControlsFromSource } from "../preview-controls";
import {
  generatePreviewGlobsModule,
  previewGlobModuleMentionsInstall,
} from "./generate-preview-globs";
import { appPathToPreviewGlobKey } from "./glob-keys";
import { demoCandidatePaths } from "./lookup";
import { isDemoGlobKey, isUiGlobKey } from "./path-kind";
import { resolveSourcesConfig } from "./resolve-config";
import { resolveSpecifierModulePath } from "./resolve-specifier";

const exampleName = "ButtonDemo";

function resolveFirstExistingPath(name: string, config: Parameters<typeof demoCandidatePaths>[1], exists: (appPath: string) => boolean) {
  return demoCandidatePaths(name, config).find(exists) ?? null;
}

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

// An adopter's file tree, listed here so no fixture files are needed.
const adopterFiles = new Set([
  "packages/registry/demos/border-beam/basic.vue",
  "packages/registry/demos/IndexOnly/index.vue",
  "packages/registry/demos/PriorityDemo.vue",
  "packages/ui/PriorityDemo.vue",
  "packages/ui/button/Button.vue",
  "packages/ui-alt/button/Button.vue",
]);

const exists = (appPath: string) => adopterFiles.has(appPath);

describe("adopter demo and ui roots", () => {
  it("replaces demo roots so the in-app demo tree is not a candidate", () => {
    const preview = demoCandidatePaths(exampleName, adopterConfig);
    expect(preview.some(path => path.startsWith("app/components/demo"))).toBe(false);
    expect(preview[0]).toBe(`packages/registry/demos/${exampleName}.vue`);
  });

  it("clears demo roots with an empty list", () => {
    const cleared = resolveSourcesConfig({ demoRoots: [], uiRoots: [] });
    expect(cleared.demoRoots).toEqual([]);
    expect(demoCandidatePaths("FlatDemo", cleared)).toEqual([]);
  });

  it("keeps defaults when demo roots are omitted", () => {
    const partial = resolveSourcesConfig({ uiRoots: ["packages/ui"] });
    expect(partial.demoRoots).toContain("app/components/demo");
  });

  it("resolves slashed name border-beam/basic to the demo file", () => {
    const hit = resolveFirstExistingPath("border-beam/basic", adopterConfig, exists);
    expect(hit).toBe("packages/registry/demos/border-beam/basic.vue");
  });

  it("tries index.vue after name.vue on demo roots", () => {
    const hit = resolveFirstExistingPath("IndexOnly", adopterConfig, exists);
    expect(hit).toBe("packages/registry/demos/IndexOnly/index.vue");
  });

  it("falls back to name + Demo.vue after the plain names", () => {
    const candidates = demoCandidatePaths("SlugDemo", adopterConfig);
    expect(candidates).toContain("packages/registry/demos/SlugDemoDemo.vue");
    expect(candidates.indexOf("packages/registry/demos/SlugDemo.vue")).toBeLessThan(
      candidates.indexOf("packages/registry/demos/SlugDemoDemo.vue"),
    );
  });

  it("resolves UI primitives with a lowercased folder first", () => {
    const hit = resolveFirstExistingPath("Button", adopterConfig, exists);
    expect(hit).toBe("packages/ui/button/Button.vue");
  });

  it("prefers the earlier UI root when both contain the same component", () => {
    const hit = resolveFirstExistingPath("Button", adopterConfig, exists);
    expect(hit).toBe("packages/ui/button/Button.vue");
    expect(hit).not.toBe("packages/ui-alt/button/Button.vue");
  });

  it("tries demo roots before UI roots for the same content name", () => {
    const hit = resolveFirstExistingPath("PriorityDemo", adopterConfig, exists);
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
    expect(previewGlobModuleMentionsInstall(source)).toBe(false);
    expect(source).toContain("index.ts");
    expect(source).toContain("variants.ts");
  });

  it("resolves specifiers in listed order using app-relative targets", () => {
    const specifiers = {
      "@workspace/registry/": "packages/registry/demos",
      "@workspace/ui/": "packages/ui",
    };
    expect(resolveSpecifierModulePath("@workspace/ui/button/Button.vue", specifiers)).toBe(
      "../../packages/ui/button/Button.vue",
    );
    expect(
      resolveSpecifierModulePath("@workspace/registry/border-beam/basic.vue", specifiers),
    ).toBe("../../packages/registry/demos/border-beam/basic.vue");
  });

  it("clears the specifier map with an empty object", () => {
    const cleared = resolveSourcesConfig({ specifiers: {} });
    expect(resolveSpecifierModulePath("@/components/ui/button", cleared.specifiers)).toBeNull();
  });

  it("still exposes default @/ and ~/ specifiers when the map is omitted", () => {
    const defaults = resolveSourcesConfig();
    expect(resolveSpecifierModulePath("@/components/ui/button.vue", defaults.specifiers)).toBe(
      "../components/ui/button.vue",
    );
  });
});

describe("adopter preview controls", () => {
  it("still infers controls for a flat demo", () => {
    const source = `<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: "Preview" });
</script>

<template>
  <button>{{ label }}</button>
</template>`;
    expect(inferControlsFromSource(source).label?.value).toBe("Preview");
  });
});
