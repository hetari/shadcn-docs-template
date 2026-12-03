<script setup lang="ts">
import type { ScrollAreaRootProps } from "reka-ui";
import type { HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";
import { cn } from "cn";
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaViewport,
} from "reka-ui";
import { ScrollBar } from "@/components/ui/scroll-area";

const props = defineProps<
  ScrollAreaRootProps & {
    class?: HTMLAttributes["class"];
    viewportClass?: HTMLAttributes["class"];
    /** Mount a horizontal scrollbar in addition to the default vertical bar */
    horizontal?: boolean;
  }
>();

const delegatedProps = reactiveOmit(props, "class", "viewportClass", "horizontal");
</script>

<template>
  <ScrollAreaRoot
    data-slot="scroll-area"
    v-bind="delegatedProps"
    :class="cn('relative', props.class)"
  >
    <ScrollAreaViewport
      data-slot="scroll-area-viewport"
      :class="cn(
        'size-full min-h-0 rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1',
        props.viewportClass,
      )"
    >
      <slot />
    </ScrollAreaViewport>
    <ScrollBar />
    <ScrollBar v-if="horizontal" orientation="horizontal" />
    <ScrollAreaCorner />
  </ScrollAreaRoot>
</template>

<style scoped>
/*
  max-h-* on the ScrollArea root does not constrain Reka viewports using height: 100%.
  Height auto plus max-height inherit lets short content shrink and long content scroll.
*/
:deep([data-reka-scroll-area-viewport]) {
  height: auto !important;
  max-height: inherit;
  min-width: 0;
}
</style>
