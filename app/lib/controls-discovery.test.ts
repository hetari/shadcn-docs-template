import { describe, expect, it } from "vitest";

import { discoverControls } from "./controls-discovery";

const vue = (body: string) => async () => `<script setup lang="ts">\n${body}\n</script>`;

describe("discoverControls", () => {
  it("finds controls from a fake loader map", async () => {
    const result = await discoverControls(
      "../a.vue",
      { rawVue: { "../a.vue": vue("defineProps<{ speed?: number }>()") }, rawTs: {} },
      { speed: 7 },
    );
    expect(result.status).toBe("found");
    if (result.status === "found")
      expect(result.controls.speed?.value).toBe(7);
  });

  it("says why there are none", async () => {
    const loaders = { rawVue: { "../b.vue": vue("const x = 1") }, rawTs: {} };
    expect(await discoverControls(null, loaders)).toEqual({ status: "none", reason: "no-source" });
    expect(await discoverControls("../missing.vue", loaders)).toEqual({
      status: "none",
      reason: "no-source",
    });
    expect(await discoverControls("../b.vue", loaders)).toEqual({
      status: "none",
      reason: "no-props",
    });
  });

  it("reports a failing loader instead of swallowing it", async () => {
    const boom = new Error("boom");
    const result = await discoverControls("../c.vue", {
      rawVue: {
        "../c.vue": async () => {
          throw boom;
        },
      },
      rawTs: {},
    });
    expect(result).toEqual({ status: "none", reason: "failed", error: boom });
  });
});
