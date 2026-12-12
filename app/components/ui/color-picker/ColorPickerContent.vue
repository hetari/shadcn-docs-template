<script setup lang="ts">
import type { Color, PopoverContentEmits } from "reka-ui";
import { reactiveOmit } from "@vueuse/core";
import { cn } from "cn";
import {

  ColorAreaArea,
  ColorAreaRoot,
  ColorAreaThumb,
  ColorFieldInput,
  ColorFieldRoot,
  ColorSliderRoot,
  ColorSliderThumb,
  ColorSliderTrack,

  convertToHsl,
  useForwardPropsEmits,
} from "reka-ui";
import { computed, shallowRef } from "vue";
import { PopoverContent } from "@/components/ui/popover";

import type { ColorPickerContentProps } from "./types";
import ColorPickerSwatch from "./ColorPickerSwatch.vue";
import { injectColorPickerContext } from "./context";

const props = withDefaults(defineProps<ColorPickerContentProps>(), {
  align: "start",
  sideOffset: 8,
});
const emits = defineEmits<PopoverContentEmits>();

const forwarded = useForwardPropsEmits(
  reactiveOmit(props, "class", "hideFields", "hidePreview"),
  emits,
);

const { color, hex, withAlpha, disabled, commitColor, commitHex } = injectColorPickerContext();

// Every Reka color part gets the same props, so bind them in one go.
const shared = computed(() => ({
  modelValue: color.value,
  colorSpace: "hsl" as const,
  disabled: disabled.value,
}));

const sliders = computed(() =>
  withAlpha.value ? (["hue", "alpha"] as const) : (["hue"] as const),
);
const fields = [
  { channel: "hue", label: "H", name: "Hue" },
  { channel: "saturation", label: "S", name: "Saturation" },
  { channel: "lightness", label: "L", name: "Lightness" },
] as const;

// Reka's area keeps its old hue while the color has no saturation (black, grey, white),
// and would write that old hue back. Remount the area when the hue changes there.
const areaKey = shallowRef(0);
function commitChannel(next: Color) {
  const { h, s } = convertToHsl(next);
  if (s === 0 && h !== convertToHsl(color.value).h)
    areaKey.value++;
  commitColor(next);
}

const thumbClass
  = "block size-4 cursor-pointer rounded-full border-2 border-foreground bg-background shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const labelClass = "text-[0.65rem] font-medium text-muted-foreground";
const inputClass
  = "h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
</script>

<template>
  <PopoverContent
    v-bind="forwarded"
    data-slot="color-picker-content"
    :class="cn('w-(--reka-popover-content-available-width) max-w-72 p-3', props.class)"
  >
    <div class="flex flex-col gap-3">
      <div v-if="!props.hidePreview" class="flex items-center gap-2">
        <ColorPickerSwatch :color="hex" class="size-8 rounded-md" />
        <div class="flex min-w-0 flex-col gap-0.5">
          <span class="text-xs font-medium text-foreground">Color</span>
          <code class="truncate text-[0.65rem] text-muted-foreground">{{ hex }}</code>
        </div>
      </div>

      <ColorAreaRoot
        :key="areaKey"
        v-slot="{ style }"
        v-bind="shared"
        x-channel="saturation"
        y-channel="lightness"
        class="relative w-full"
        @update:color="commitColor"
      >
        <ColorAreaArea
          data-slot="color-picker-area"
          :style="style"
          class="relative h-36 w-full rounded-md"
        >
          <ColorAreaThumb :class="thumbClass" />
        </ColorAreaArea>
      </ColorAreaRoot>

      <div v-for="channel in sliders" :key="channel" class="flex flex-col gap-1">
        <span :class="cn(labelClass, 'capitalize')">{{ channel }}</span>
        <ColorSliderRoot
          v-bind="shared"
          :channel="channel"
          class="relative flex h-6 w-full items-center"
          @update:color="commitChannel"
        >
          <ColorSliderTrack
            :data-slot="`color-picker-${channel}-track`"
            class="relative h-2 flex-1 rounded-full"
          />
          <ColorSliderThumb :class="thumbClass" />
        </ColorSliderRoot>
      </div>

      <div v-if="!props.hideFields" class="flex gap-1.5">
        <div class="flex min-w-0 flex-2 flex-col gap-1">
          <span :class="labelClass">Hex</span>
          <ColorFieldRoot :model-value="hex" :disabled="disabled" @update:model-value="commitHex">
            <ColorFieldInput :class="cn(inputClass, 'font-mono')" aria-label="Hex color" />
          </ColorFieldRoot>
        </div>
        <div
          v-for="field in fields"
          :key="field.channel"
          class="flex min-w-0 flex-1 flex-col gap-1"
        >
          <span :class="cn(labelClass, 'text-center')">{{ field.label }}</span>
          <ColorFieldRoot v-bind="shared" :channel="field.channel" @update:color="commitChannel">
            <ColorFieldInput :class="cn(inputClass, 'text-center')" :aria-label="field.name" />
          </ColorFieldRoot>
        </div>
      </div>
    </div>
  </PopoverContent>
</template>
