<script setup lang="ts">
import { cn } from "cn";
import { ColorSwatch } from "reka-ui";

import type { ColorPickerSwatchProps } from "./types";

const props = defineProps<ColorPickerSwatchProps>();
</script>

<template>
  <ColorSwatch
    data-slot="color-picker-swatch"
    :color="props.color"
    :class="
      cn(
        'size-5 shrink-0 rounded-sm border border-border/60',
        'bg-(--reka-color-swatch-color)',
        props.class,
      )
    "
  />
</template>
