<script setup lang="ts">
import type { ScrollAreaRootProps } from "reka-ui";
import type { HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";
import { cn } from "cn";
import { ScrollArea } from "@/components/ui/scroll-area";

const props = defineProps<
  ScrollAreaRootProps & {
    class?: HTMLAttributes["class"];
    viewportClass?: HTMLAttributes["class"];
    /** Mount a horizontal scrollbar in addition to the default vertical bar */
    horizontal?: boolean;
  }
>();

const delegatedProps = reactiveOmit(props, "class", "viewportClass", "horizontal");

const rootClass = computed(() => cn("docs-scroll-area-root", props.class));

// Horizontal previews: contain only x-axis so wheel scroll chains to the page when y has no overflow.
const mergedViewportClass = computed(() =>
  cn(props.horizontal && "overscroll-x-contain pb-2.5", props.viewportClass),
);

const fallbackViewportClass = computed(() =>
  cn(
    "size-full min-h-0 rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1",
    mergedViewportClass.value,
  ),
);

/**
 * Reka ScrollArea is not SSR-safe (overflow measurement). ClientOnly is not enough:
 * it mounts the real tree in its own onMounted while Nuxt is still isHydrating, so
 * @nuxt/hints compares pre/post HTML on ScrollArea and reports a false mismatch.
 */
const rekaScrollActive = ref(false);

onNuxtReady(() => {
  rekaScrollActive.value = true;
});
</script>

<template>
  <ScrollArea
    v-if="rekaScrollActive"
    v-bind="delegatedProps"
    :horizontal="horizontal"
    :class="rootClass"
    :viewport-class="mergedViewportClass"
  >
    <slot />
  </ScrollArea>
  <div v-else :class="cn('relative overflow-clip', rootClass)">
    <div :class="fallbackViewportClass">
      <slot />
    </div>
  </div>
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

/* Reka hides native scrollbars; reveal custom bars while the pointer is over the area. */
:deep([data-slot="scroll-area-scrollbar"]) {
  z-index: 10;
  border: 0;
  opacity: 0;
  transition: opacity 150ms ease;
}

/* A thin thumb, inset from the edges so it clears rounded corners. */
:deep([data-slot="scroll-area-scrollbar"][data-orientation="vertical"]) {
  width: 0.5rem;
  padding: 0.375rem 0.125rem;
}

:deep([data-slot="scroll-area-scrollbar"][data-orientation="horizontal"]) {
  height: 0.5rem;
  padding: 0.125rem 0.375rem;
}

.docs-scroll-area-root:hover :deep([data-slot="scroll-area-scrollbar"]),
.docs-scroll-area-root:focus-within :deep([data-slot="scroll-area-scrollbar"]) {
  opacity: 1;
}

:deep([data-slot="scroll-area-thumb"]) {
  background-color: color-mix(in oklab, var(--foreground) 18%, transparent);
  transition: background-color 150ms ease;
}

:deep([data-slot="scroll-area-scrollbar"]:hover [data-slot="scroll-area-thumb"]),
:deep([data-slot="scroll-area-thumb"]:active) {
  background-color: color-mix(in oklab, var(--foreground) 35%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  :deep([data-slot="scroll-area-scrollbar"]),
  :deep([data-slot="scroll-area-thumb"]) {
    transition: none;
  }
}
</style>
