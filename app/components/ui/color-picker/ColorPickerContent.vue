<script setup lang="ts">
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
} from "reka-ui";
import { inject, toValue } from "vue";
import { PopoverContent } from "@/components/ui/popover";

import type { ColorPickerContentProps } from "./types";
import ColorPickerSwatch from "./ColorPickerSwatch.vue";
import { colorPickerContextKey } from "./context";

const props = withDefaults(defineProps<ColorPickerContentProps>(), {
  align: "start",
  sideOffset: 8,
  hidePreview: false,
  hideFields: false,
});

const context = inject(colorPickerContextKey);
if (!context) {
  throw new Error("ColorPickerContent must be used inside ColorPicker");
}

const inputClass
  = "h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
</script>

<template>
  <PopoverContent
    data-slot="color-picker-content"
    :align="align"
    :side-offset="sideOffset"
    :class="cn('w-(--reka-popover-content-available-width) max-w-72 p-3', props.class)"
  >
    <div class="flex flex-col gap-3">
      <div v-if="!hidePreview" class="flex items-center gap-2">
        <ColorPickerSwatch :color="toValue(context.hex)" class="size-8 rounded-md" />
        <div class="flex min-w-0 flex-col gap-0.5">
          <span class="text-xs font-medium text-foreground">Color</span>
          <code class="truncate text-[0.65rem] text-muted-foreground">{{
            toValue(context.hex)
          }}</code>
        </div>
      </div>

      <ColorAreaRoot
        v-slot="{ style }"
        :model-value="toValue(context.color)"
        color-space="hsl"
        x-channel="saturation"
        y-channel="lightness"
        class="relative w-full"
        @update:color="context.commitColor"
      >
        <ColorAreaArea
          data-slot="color-picker-area"
          :style="style"
          class="relative h-36 w-full overflow-hidden rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ColorAreaThumb
            class="
              block size-4 cursor-pointer rounded-full border-2 border-foreground bg-background shadow-md transition-transform hover:scale-105 focus-visible:ring-3
              focus-visible:ring-ring/50 focus-visible:outline-none
            "
          />
        </ColorAreaArea>
      </ColorAreaRoot>

      <div class="flex flex-col gap-1.5">
        <span class="text-[0.65rem] font-medium text-muted-foreground">Hue</span>
        <ColorSliderRoot
          :model-value="toValue(context.color)"
          channel="hue"
          color-space="hsl"
          class="relative flex h-4 w-full items-center"
          @update:color="context.commitColor"
        >
          <ColorSliderTrack
            data-slot="color-picker-hue-track"
            class="relative h-2 flex-1 rounded-full"
          >
            <div data-slot="color-picker-hue-gradient" class="absolute inset-0 rounded-full" />
          </ColorSliderTrack>
          <ColorSliderThumb
            class="
              block size-4 cursor-pointer rounded-full border-2 border-foreground bg-background shadow-md transition-transform hover:scale-105 focus-visible:ring-3
              focus-visible:ring-ring/50 focus-visible:outline-none
            "
          />
        </ColorSliderRoot>
      </div>

      <div v-if="toValue(context.withAlpha)" class="flex flex-col gap-1.5">
        <span class="text-[0.65rem] font-medium text-muted-foreground">Alpha</span>
        <ColorSliderRoot
          :model-value="toValue(context.color)"
          channel="alpha"
          color-space="hsl"
          class="relative flex h-4 w-full items-center"
          @update:color="context.commitColor"
        >
          <ColorSliderTrack
            data-slot="color-picker-alpha-track"
            class="relative h-2 flex-1 overflow-hidden rounded-full"
          >
            <div class="absolute inset-0 rounded-full" />
          </ColorSliderTrack>
          <ColorSliderThumb
            class="
              block size-4 cursor-pointer rounded-full border-2 border-background bg-background shadow-md transition-transform hover:scale-110 focus-visible:ring-3
              focus-visible:ring-ring/50 focus-visible:outline-none
            "
          />
        </ColorSliderRoot>
      </div>

      <div v-if="!hideFields" class="flex flex-col gap-1.5">
        <span class="text-[0.65rem] font-medium text-muted-foreground">Values</span>
        <div class="flex gap-1.5">
          <ColorFieldRoot
            :model-value="toValue(context.hex)"
            class="min-w-0 flex-2"
            @update:model-value="context.commitHex"
          >
            <ColorFieldInput :class="cn(inputClass, 'font-mono')" placeholder="#000000" />
          </ColorFieldRoot>
          <ColorFieldRoot
            :model-value="toValue(context.color)"
            channel="hue"
            color-space="hsl"
            class="min-w-0 flex-1"
            @update:color="context.commitColor"
          >
            <ColorFieldInput :class="cn(inputClass, 'text-center')" placeholder="H" />
          </ColorFieldRoot>
          <ColorFieldRoot
            :model-value="toValue(context.color)"
            channel="saturation"
            color-space="hsl"
            class="min-w-0 flex-1"
            @update:color="context.commitColor"
          >
            <ColorFieldInput :class="cn(inputClass, 'text-center')" placeholder="S" />
          </ColorFieldRoot>
          <ColorFieldRoot
            :model-value="toValue(context.color)"
            channel="lightness"
            color-space="hsl"
            class="min-w-0 flex-1"
            @update:color="context.commitColor"
          >
            <ColorFieldInput :class="cn(inputClass, 'text-center')" placeholder="L" />
          </ColorFieldRoot>
        </div>
      </div>
    </div>
  </PopoverContent>
</template>
