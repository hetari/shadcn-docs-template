import { describe, expect, it } from "vitest";

import type { GroupedControls } from "./preview-controls";
import {
  applyStructuredColorDefaults,
  clonePreviewControls,
  colorSwatchLabel,
  controlsToProps,
  inferControlsFromSource,
  literalPropDefaults,
  literalStructuredDefaults,
  parseCvaVariantOptions,
  preservedControlValues,
  withControlValues,
} from "./preview-controls";

describe("parseCvaVariantOptions", () => {
  it("keeps numeric variant keys as numbers", () => {
    const source = `
      const buttonVariants = cva("base", {
        variants: {
          size: {
            10: "small",
            20: "large",
          },
        },
      });
    `;
    const options = parseCvaVariantOptions(source, "size");
    expect(options).toEqual({ 10: 10, 20: 20 });
  });
});

describe("inferControlsFromSource", () => {
  it("ignores defineProps mentions inside string literals", () => {
    const source = `<script setup lang="ts">
const example = 'defineProps<{ count?: string }>()';
const props = withDefaults(defineProps<{ count?: number }>(), { count: 12 });
</script>`;
    const controls = inferControlsFromSource(source);
    expect(controls.count?.value).toBe(12);
    expect(typeof controls.count?.value).toBe("number");
  });

  it("does not treat concatenated string defaults as literals", () => {
    const source = `<script setup lang="ts">
const props = withDefaults(defineProps<{ title?: string }>(), {
  title: 'a' + 'b',
});
</script>`;
    const controls = inferControlsFromSource(source);
    expect(controls.title?.supplied).not.toBe(true);
  });

  it("reads props from an imported interface in a sibling types file", () => {
    const types = `export interface BeamProps {
  length?: number;
  reveal?: boolean;
}`;
    const source = `<script setup lang="ts">
import type { BeamProps } from "./types";
const props = withDefaults(defineProps<BeamProps>(), { length: 10, reveal: false });
</script>`;
    const controls = inferControlsFromSource(source, "", types);
    expect(controls.length?.value).toBe(10);
    expect(controls.reveal?.value).toBe(false);
    expect(inferControlsFromSource(source)).toEqual({});
  });

  it("reads literal withDefaults and numeric separators", () => {
    const source = `<script setup lang="ts">
const props = withDefaults(defineProps<{ number?: number; title?: string }>(), {
  number: 3_200_000,
  title: "stars",
});
</script>`;
    expect(literalPropDefaults(source)).toEqual({ number: 3200000, title: "stars" });
  });

  it("parses factory defaults with brackets inside strings", () => {
    const source = `<script setup lang="ts">
const props = withDefaults(defineProps<{ items?: string[]; count?: number }>(), {
  items: () => ["("],
  count: 12,
});
</script>`;
    const controls = inferControlsFromSource(source);
    expect(controls.count?.value).toBe(12);
  });
});

describe("color controls", () => {
  const colorTypes = `import type { Color } from "reka-ui";
export type Palette = { light?: Color; dark?: Color | Color[] };
`;

  it("uses one swatch for a single Color prop", () => {
    const source = `<script setup lang="ts">
import type { Color } from "reka-ui";
const props = withDefaults(defineProps<{ color?: Color }>(), { color: "#fff" });
</script>`;
    const controls = inferControlsFromSource(source);
    expect(controls.color?.kind).toBe("color");
    expect(controls.color?.value).toBe("#ffffff");
    expect(colorSwatchLabel("color", "color")).toBe("color");
  });

  it("ignores a Color name that is not imported from reka-ui", () => {
    const source = `<script setup lang="ts">
type Color = string;
const props = withDefaults(defineProps<{ color?: Color }>(), { color: "#fff" });
</script>`;
    expect(inferControlsFromSource(source).color?.kind).not.toBe("color");
  });

  it("makes one swatch per color inside an object or array", () => {
    const source = `<script setup lang="ts">
import type { Palette } from "./types";
const props = withDefaults(defineProps<{ color?: Palette }>(), {
  color: () => ({ light: "rgb(255, 0, 0)", dark: ["#00ff00", "hsl(200, 50%, 40%)"] }),
});
</script>`;
    const controls = inferControlsFromSource(source, "", colorTypes);
    expect(controls["color.light"]?.kind).toBe("color");
    expect(controls["color.light"]?.value).toBe("#ff0000");
    expect(controls["color.dark.0"]?.kind).toBe("color");
    expect(controls["color.dark.1"]?.kind).toBe("color");
    expect(controlsToProps(controls).color).toEqual({
      light: "#ff0000",
      dark: [controls["color.dark.0"]?.value, controls["color.dark.1"]?.value],
    });
    expect(colorSwatchLabel("color", "color.dark.1")).toBe("color dark 2");
  });

  it("applies a demo color list onto a component Color prop", () => {
    const component = `<script setup lang="ts">
import type { Color } from "reka-ui";
const props = withDefaults(defineProps<{ color?: Color | Color[]; speed?: number }>(), { speed: 1 });
</script>`;
    const demo = `<script setup lang="ts">
const props = withDefaults(defineProps<{ color?: string[] }>(), {
  color: () => ["#111111", "#222222"],
});
</script>`;
    const next = applyStructuredColorDefaults(
      inferControlsFromSource(component),
      literalStructuredDefaults(demo),
    );
    expect(next.color).toBeUndefined();
    expect(next["color.0"]?.value).toBe("#111111");
    expect(next["color.1"]?.value).toBe("#222222");
    expect(next.speed?.value).toBe(1);
    expect(controlsToProps(next).color).toEqual(["#111111", "#222222"]);
  });
});

describe("preservedControlValues", () => {
  it("keeps grouped edits for replay remount", () => {
    const baseline: GroupedControls = {
      BorderBeam: {
        speed: { value: 0.5, min: 0, max: 1 },
        length: { value: 10, min: 1, max: 100 },
      },
    };
    const edited = withControlValues(baseline, {
      "BorderBeam.speed": 0.9,
      "BorderBeam.length": 20,
    });
    expect(preservedControlValues(edited)).toEqual({
      "BorderBeam.speed": 0.9,
      "BorderBeam.length": 20,
    });
    const restored = withControlValues(
      clonePreviewControls(baseline),
      preservedControlValues(edited),
    ) as GroupedControls;
    expect(restored.BorderBeam?.speed?.value).toBe(0.9);
    expect(restored.BorderBeam?.length?.value).toBe(20);
  });
});
