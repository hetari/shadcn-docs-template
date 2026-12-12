<script setup lang="ts">
import type { PopoverRootEmits } from "reka-ui";
import { reactiveOmit } from "@vueuse/core";
import { cn } from "cn";
import { useForwardPropsEmits } from "reka-ui";
import { toRef } from "vue";
import { Popover } from "@/components/ui/popover";

import type { ColorPickerRootProps } from "./types";
import { provideColorPickerContext } from "./context";
import { useColorPickerModel } from "./useColorPicker";

const props = withDefaults(defineProps<ColorPickerRootProps>(), {
  defaultValue: "#000000",
});
const emits = defineEmits<PopoverRootEmits>();
const model = defineModel<string>();

const forwarded = useForwardPropsEmits(
  reactiveOmit(props, "class", "defaultValue", "disabled", "modelValue", "withAlpha"),
  emits,
);

const { color, hex, commitColor, commitHex } = useColorPickerModel(
  model,
  props.defaultValue,
  () => props.withAlpha,
);

provideColorPickerContext({
  color,
  hex,
  withAlpha: toRef(props, "withAlpha"),
  disabled: toRef(props, "disabled"),
  commitColor,
  commitHex,
});
</script>

<template>
  <Popover v-bind="forwarded">
    <div data-slot="color-picker" :class="cn(props.class)">
      <slot :hex="hex" :color="color" />
    </div>
  </Popover>
</template>
