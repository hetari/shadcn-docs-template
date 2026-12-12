<script setup lang="ts">
import { cn } from "cn";
import { computed, inject, toValue } from "vue";
import { Button } from "@/components/ui/button";
import { PopoverTrigger } from "@/components/ui/popover";

import type { ColorPickerTriggerProps } from "./types";
import ColorPickerSwatch from "./ColorPickerSwatch.vue";
import { colorPickerContextKey } from "./context";

const props = withDefaults(defineProps<ColorPickerTriggerProps>(), {
  hideLabel: false,
  variant: "default",
  ariaLabel: "Pick color",
});

const context = inject(colorPickerContextKey);
if (!context) {
  throw new Error("ColorPickerTrigger must be used inside ColorPicker");
}

const swatchOnly = computed(() => props.variant === "swatch" || props.hideLabel);
</script>

<template>
  <PopoverTrigger as-child>
    <Button
      type="button"
      variant="outline"
      data-slot="color-picker-trigger"
      :aria-label="swatchOnly ? `${props.ariaLabel}, current ${toValue(context.hex)}` : undefined"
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
        :color="toValue(context.hex)"
        :class="props.variant === 'swatch' ? 'size-full rounded-[inherit]' : 'size-4'"
      />
      <span v-if="!swatchOnly" class="truncate">{{ toValue(context.hex) }}</span>
    </Button>
  </PopoverTrigger>
</template>
