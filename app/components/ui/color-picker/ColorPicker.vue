<script setup lang="ts">
import { reactiveOmit } from "@vueuse/core";
import { cn } from "cn";
import { provide, toRef } from "vue";
import { Popover } from "@/components/ui/popover";

import type { ColorPickerContext } from "./context";
import type { ColorPickerRootProps } from "./types";
import { colorPickerContextKey } from "./context";
import { useColorPickerModel } from "./useColorPicker";

const props = withDefaults(defineProps<ColorPickerRootProps>(), {
  defaultValue: "#000000",
  withAlpha: false,
});

const model = defineModel<string>();
const open = defineModel<boolean>("open");

const popoverProps = reactiveOmit(props, "class", "defaultValue", "withAlpha", "modelValue");

const { color, hex, commitColor, commitHex } = useColorPickerModel(
  model,
  props.defaultValue,
  () => props.withAlpha,
);

const context: ColorPickerContext = {
  color,
  hex,
  withAlpha: toRef(props, "withAlpha"),
  commitColor,
  commitHex,
};

provide(colorPickerContextKey, context);
</script>

<template>
  <Popover v-bind="popoverProps" v-model:open="open">
    <div data-slot="color-picker" :class="cn(props.class)">
      <slot :hex="hex" :color="color" />
    </div>
  </Popover>
</template>
