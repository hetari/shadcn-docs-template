import { describe, expect, it } from "vitest";

import {
  inferControlsFromSource,
  literalPropDefaults,
  parseCvaVariantOptions,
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
