import { describe, expect, it } from "vitest";

import { inferControlsFromSource } from "./preview-controls";
import { bundlePreviewTypeSources } from "./preview-type-sources";

describe("bundlePreviewTypeSources", () => {
  it("pulls interface bodies through export type from barrels", async () => {
    const files: Record<string, string> = {
      "beam/index.ts": `export type { BeamProps } from "./types";`,
      "beam/types.ts": `export interface BeamProps {
  speed?: number;
  delay?: number;
}`,
    };
    const load = async (path: string) => files[path];

    const bundled = await bundlePreviewTypeSources("beam", load);
    expect(bundled).toContain("interface BeamProps");
    expect(bundled).toContain("delay?: number");

    const demo = `<script setup lang="ts">
import type { BeamProps } from "./beam";
const props = withDefaults(
  defineProps<Pick<BeamProps, "speed">>(),
  { speed: 2 },
);
</script>`;

    const controls = inferControlsFromSource(demo, "", bundled);
    expect(controls.speed?.value).toBe(2);
    expect(controls.delay).toBeUndefined();
  });
});
