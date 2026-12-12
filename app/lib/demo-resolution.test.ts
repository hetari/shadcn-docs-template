import { describe, expect, it } from "vitest";

import { loadEmbeddedRawSource, resolveDemo } from "~/lib/demo-resolution";
import { appPathToPreviewGlobKey } from "~/lib/sources/lookup";
import { resolveSourcesConfig } from "~/lib/sources/resolve-config";

const config = resolveSourcesConfig({ demoRoots: ["demos"], uiRoots: ["ui"] });
const loader = (value: unknown) => async () => value;

describe("resolveDemo", () => {
  it("resolves a Demo-suffixed file for preview, the same as the source tab does", () => {
    const key = appPathToPreviewGlobKey("demos/CardDemo.vue");
    expect(resolveDemo("Card", config, { components: { [key]: loader({}) } })?.key).toBe(key);
  });

  it("prefers name.vue over index.vue and demos over ui", () => {
    const plain = appPathToPreviewGlobKey("demos/Card.vue");
    const ui = appPathToPreviewGlobKey("ui/card/Card.vue");
    const demo = resolveDemo("Card", config, {
      components: { [ui]: loader({}), [plain]: loader({}) },
    });
    expect(demo?.key).toBe(plain);
  });

  it("returns null when nothing matches", () => {
    expect(resolveDemo("Nope", config, { components: {} })).toBeNull();
  });
});

describe("loadEmbeddedRawSource", () => {
  it("reads vue first, then ts, else null", async () => {
    const key = appPathToPreviewGlobKey("demos/a.vue");
    expect(
      await loadEmbeddedRawSource("demos/a.vue", { rawVue: { [key]: loader("v") }, rawTs: {} }),
    ).toBe("v");
    expect(await loadEmbeddedRawSource("demos/a.vue", { rawVue: {}, rawTs: {} })).toBeNull();
  });
});
