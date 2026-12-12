<script setup lang="ts">
import { cn } from "cn";
import { computed } from "vue";
import { Button } from "@/components/ui/button";
import { PopoverTrigger } from "@/components/ui/popover";

import type { ColorPickerTriggerProps } from "./types";
import ColorPickerSwatch from "./ColorPickerSwatch.vue";
import { injectColorPickerContext } from "./context";

const props = withDefaults(defineProps<ColorPickerTriggerProps>(), {
  variant: "default",
});

const { hex, disabled } = injectColorPickerContext();

// The default button already shows the hex, so it only needs a name when you give one.
const accessibleName = computed(() => {
  if (!props.ariaLabel && props.variant !== "swatch")
    return undefined;
  return `${props.ariaLabel || "Pick color"}, current ${hex.value}`;
});
</script>

<template>
  <PopoverTrigger as-child>
    <Button
      type="button"
      variant="outline"
      data-slot="color-picker-trigger"
      :disabled="disabled"
      :aria-label="accessibleName"
      :class="
        cn(
          props.variant === 'swatch'
            ? 'size-9 shrink-0 p-0'
            : 'h-8 w-full min-w-0 justify-start gap-2 px-2 font-mono text-xs',
          props.class,
        )
      "
    >
      <ColorPickerSwatch
        :color="hex"
        :class="props.variant === 'swatch' ? 'size-full rounded-[inherit]' : 'size-4'"
      />
      <span v-if="props.variant !== 'swatch'" class="truncate">{{ hex }}</span>
    </Button>
  </PopoverTrigger>
</template>
