<script setup lang="ts">
import type { Transition } from "motion-v";
import type { Component, HTMLAttributes } from "vue";
import { RefreshCw, SlidersHorizontal } from "@lucide/vue";
import { useMediaQuery } from "@vueuse/core";
import { cn } from "cn";
import { motion, useReducedMotion } from "motion-v";

import type { ControlValue } from "~/lib/preview-controls";

const {
  component,
  resolvedPath,
  class: className,
  hideCode = false,
  chromeLessOnMobile = false,
  align = "center",
  customize = false,
  replay = false,
  values,
} = defineProps<{
  component: Component;
  componentName: string;
  resolvedPath: string | null;
  class?: HTMLAttributes["class"];
  hideCode?: boolean;
  chromeLessOnMobile?: boolean;
  align?: "center" | "start" | "end";
  customize?: boolean;
  replay?: boolean;
  values?: Record<string, ControlValue>;
}>();

const rerunKey = shallowRef(0);
const isMobile = useMediaQuery("(max-width: 767px)");
const reduceMotion = useReducedMotion();
const panelId = useId();
const stageRef = useTemplateRef<HTMLElement>("stage");
useOwnIds(stageRef);

const { usePreviewControls } = await import("~/composables/usePreviewControls");
const {
  controls,
  controlsOpen,
  hasControls,
  props,
  resetControls,
  setControl,
  toggleControlsPanel,
} = await usePreviewControls({ enabled: customize, resolvedPath, values });

const showControlsButton = computed(() => customize && hasControls.value);
const showToolbar = computed(() => replay || showControlsButton.value);

const PANEL_WIDTH_PX = 250;

/** Drawer open — subtle spring (Apple-style, low bounce). */
const PANEL_OPEN_TRANSITION: Transition = {
  type: "spring",
  duration: 0.42,
  bounce: 0.12,
};

/** Close snaps faster with no overshoot. */
const PANEL_CLOSE_TRANSITION: Transition = {
  type: "spring",
  duration: 0.28,
  bounce: 0,
};

const PANEL_REDUCE_TRANSITION: Transition = { duration: 0.2, ease: "easeOut" };

const panelShellAnimate = computed(() => {
  const open = controlsOpen.value;
  const mobile = isMobile.value;

  if (mobile) {
    return {
      width: "100%",
      height: open ? PANEL_WIDTH_PX : 0,
      opacity: open ? 1 : 0,
    };
  }

  // Desktop: flex `md:self-stretch` owns height — % height on the shell resolves to 0 here,
  // and animating height to 0 on close would stick as inline style when opening.
  return {
    width: open ? PANEL_WIDTH_PX : 0,
    opacity: open ? 1 : 0,
  };
});

const panelShellTransition = computed(() => {
  if (reduceMotion.value) {
    return { ...PANEL_REDUCE_TRANSITION, duration: 0 };
  }
  return controlsOpen.value ? PANEL_OPEN_TRANSITION : PANEL_CLOSE_TRANSITION;
});

const panelBodyAnimate = computed(() => {
  const open = controlsOpen.value;
  if (reduceMotion.value) {
    return { opacity: open ? 1 : 0, x: 0 };
  }
  return {
    opacity: open ? 1 : 0,
    x: open ? 0 : 10,
  };
});

const panelBodyTransition = computed(() =>
  reduceMotion.value ? PANEL_REDUCE_TRANSITION : panelShellTransition.value,
);

function replayPreview() {
  rerunKey.value += 1;
}
</script>

<template>
  <div
    :class="
      cn(
        'not-prose my-6 flex flex-col gap-1 rounded-xl bg-accent p-1 text-foreground first:mt-0',
        className,
      )
    "
  >
    <div
      data-slot="preview"
      class="relative flex min-w-0 flex-col rounded-lg bg-background md:flex-row md:items-stretch"
    >
      <div
        ref="stage"
        data-slot="preview-stage"
        :class="
          cn('relative flex min-w-0 flex-col md:flex-1', chromeLessOnMobile && 'max-sm:min-h-0')
        "
      >
        <div
          :key="rerunKey"
          :class="
            cn(
              'flex min-h-100 w-full min-w-0 justify-center px-6 py-16 sm:px-10',
              align === 'end' ? 'items-end' : align === 'start' ? 'items-start' : 'items-center',
              chromeLessOnMobile && 'max-sm:min-h-0 max-sm:py-8',
            )
          "
        >
          <component :is="component" v-bind="props" />
        </div>

        <div v-if="showToolbar" class="absolute top-3 right-3 z-10 flex items-center gap-2">
          <Button
            v-if="replay"
            type="button"
            variant="ghost"
            size="icon"
            class="size-8 rounded-lg bg-accent text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Replay"
            title="Replay"
            @click="replayPreview"
          >
            <RefreshCw class="size-3.5" />
          </Button>
          <Button
            v-if="showControlsButton"
            type="button"
            variant="ghost"
            size="icon"
            :class="
              cn(
                'size-8 rounded-lg bg-accent text-muted-foreground hover:bg-accent hover:text-foreground',
                controlsOpen && 'text-foreground',
              )
            "
            :aria-expanded="controlsOpen"
            :aria-controls="panelId"
            aria-label="Controls"
            title="Controls"
            @click="toggleControlsPanel()"
          >
            <SlidersHorizontal class="size-3.5" />
          </Button>
        </div>
      </div>

      <motion.div
        v-if="showControlsButton"
        :id="panelId"
        data-slot="preview-controls"
        :data-state="controlsOpen ? 'open' : 'closed'"
        :class="
          cn(
            'relative w-0 shrink-0 overflow-hidden opacity-0 max-md:h-0 max-md:w-full md:min-h-0 md:self-stretch',
          )
        "
        :initial="false"
        :animate="panelShellAnimate"
        :transition="panelShellTransition"
        :inert="!controlsOpen"
      >
        <motion.div
          class="absolute inset-0 left-0 flex min-h-0 flex-col p-1.5 max-md:inset-x-0 max-md:pt-0 md:w-62.5 md:pl-0"
          :initial="false"
          :animate="panelBodyAnimate"
          :transition="panelBodyTransition"
        >
          <PreviewControlsPanel
            v-if="controls"
            :panel-id="panelId"
            :controls="controls"
            show-reset
            @change="setControl"
            @reset="resetControls"
          />
        </motion.div>
      </motion.div>
    </div>

    <div
      v-if="!hideCode"
      data-slot="preview-code"
      class="overflow-hidden rounded-lg **:data-docs-code:m-0! **:data-docs-code:rounded-lg **:data-docs-code:border-0"
    >
      <slot />
    </div>
  </div>
</template>
