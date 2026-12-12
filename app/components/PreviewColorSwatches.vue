<script setup lang="ts">
import type { ControlValue, PreviewControl } from "~/lib/preview-controls";
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerTrigger,
} from "@/components/ui/color-picker";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { colorSwatchLabel } from "~/lib/preview-controls";

const props = defineProps<{
  root: string;
  items: { key: string; control: PreviewControl }[];
  inputId: string;
}>();

const emit = defineEmits<{
  change: [key: string, value: ControlValue];
}>();

function label(key: string) {
  return colorSwatchLabel(props.root, key);
}

function swatchName(key: string) {
  if (key === props.root)
    return props.root;
  const full = label(key);
  return full.startsWith(`${props.root} `) ? full.slice(props.root.length + 1) : full;
}

function withAlpha(value: ControlValue) {
  return typeof value === "string" && value.length > 7;
}
</script>

<template>
  <div class="flex w-full min-w-0 flex-col gap-1.5" role="group" :aria-label="root">
    <Tooltip>
      <TooltipTrigger as-child>
        <Label
          class="block w-full cursor-default truncate leading-[1.2] font-medium text-foreground/80"
        >
          {{ root }}
        </Label>
      </TooltipTrigger>
      <TooltipContent side="top" align="start">
        {{ root }} (color)
      </TooltipContent>
    </Tooltip>

    <div class="flex flex-wrap gap-1.5">
      <div v-for="item in items" :key="item.key" class="flex min-w-9 flex-col items-center gap-1">
        <ColorPicker
          class="w-fit"
          :model-value="String(item.control.value)"
          :with-alpha="withAlpha(item.control.value)"
          @update:model-value="(value) => emit('change', item.key, String(value ?? ''))"
        >
          <ColorPickerTrigger
            :id="`${inputId}-${item.key}`"
            variant="swatch"
            :aria-label="`Edit ${label(item.key)}`"
          />
          <ColorPickerContent />
        </ColorPicker>
        <span
          v-if="items.length > 1"
          class="text-center text-[0.65rem] leading-none whitespace-nowrap text-muted-foreground"
        >
          {{ swatchName(item.key) }}
        </span>
      </div>
    </div>
  </div>
</template>
