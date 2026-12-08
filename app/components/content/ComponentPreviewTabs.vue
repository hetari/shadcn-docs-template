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
  componentName,
  resolvedPath,
  class: className,
  hideCode = false,
  chromeLessOnMobile = false,
  align = "center",
  customize = false,
  replay = false,
  customizeTarget,
  values,
  customizeSlot = "Preview",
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
  customizeTarget?: string;
  values?: Record<string, ControlValue>;
  customizeSlot?: string;
}>();

const customizeOn = computed(() => customize);
const replayOn = computed(() => replay);
const rerunKey = shallowRef(0);
const showPanelBody = shallowRef(false);
const queuedRerun = shallowRef(0);
const nuxtApp = useNuxtApp();
const replayReady = shallowRef(import.meta.client && !nuxtApp.isHydrating);
const isMobile = useMediaQuery("(max-width: 767px)");
const reduceMotion = useReducedMotion();
const panelId = useId();
const frameRef = useTemplateRef<HTMLElement>("previewFrame");
if (import.meta.client && !replayReady.value) {
  nuxtApp.hooks.hookOnce("app:suspense:resolve", () => {
    replayReady.value = true;
    if (queuedRerun.value)
      rerunKey.value += queuedRerun.value;
  });
}

const previewCustomizeOptions = {
  customize: customizeOn,
  component: toRef(() => component),
  resolvedPath: toRef(() => resolvedPath),
  componentName: toRef(() => componentName),
  customizeTarget: toRef(() => customizeTarget),
  initialValues: toRef(() => values),
  customizeSlot: toRef(() => customizeSlot),
};

const { usePreviewCustomize } = await import("~/composables/usePreviewCustomize");

const {
  activeComponent,
  boundProps,
  controls,
  controlsOpen,
  copySource,
  hasControls,
  previewDynamic,
  setControl,
  showCustomizeSlot,
  slotText,
  toggleControlsPanel,
} = usePreviewCustomize(previewCustomizeOptions);

const showControlsButton = computed(() => {
  if (!customizeOn.value)
    return false;
  if (previewDynamic.value)
    return hasControls.value;
  return true;
});
const showToolbar = computed(() => replayOn.value || showControlsButton.value);
const previewIs = computed(() => {
  if (!customizeOn.value)
    return component;
  return activeComponent.value ?? component;
});
const previewKey = computed(() =>
  replayOn.value ? `${componentName}:${rerunKey.value}` : componentName,
);
const previewProps = computed(() => (customizeOn.value ? boundProps.value : {}));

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

function resetPreviewScroll() {
  frameRef.value
    ?.querySelector<HTMLElement>("[data-slot=\"preview-stage\"] [data-reka-scroll-area-viewport]")
    ?.scrollTo({ top: 0, left: 0 });
}

function replayPreview() {
  if (!replayReady.value) {
    queuedRerun.value += 1;
    return;
  }
  rerunKey.value += 1;
}

watch(rerunKey, () => {
  nextTick(resetPreviewScroll);
});

function onPanelShellAnimationComplete() {
  if (!controlsOpen.value)
    showPanelBody.value = false;
}

watch(controlsOpen, async (open) => {
  if (open) {
    showPanelBody.value = true;
    await nextTick();
  }
});
</script>

<template>
  <div
    ref="previewFrame"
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
        data-slot="preview-stage"
        :class="
          cn(
            'relative flex min-h-0 min-w-0 flex-col md:flex-1',
            'max-h-[min(80svh,56rem)] min-h-100',
            chromeLessOnMobile && 'max-sm:min-h-0',
          )
        "
      >
        <DocsScrollArea
          horizontal
          type="auto"
          class="size-full min-h-0 min-w-0"
          viewport-class="h-full min-h-0 overscroll-contain"
        >
          <div
            :class="
              cn(
                'flex min-h-100 w-max min-w-full justify-center px-6 py-16 sm:px-10',
                align === 'end' ? 'items-end' : align === 'start' ? 'items-start' : 'items-center',
                chromeLessOnMobile && 'max-sm:min-h-0 max-sm:py-8',
              )
            "
          >
            <component :is="previewIs" v-if="previewIs" :key="previewKey" v-bind="previewProps">
              <template v-if="customizeOn && showCustomizeSlot">
                {{ slotText }}
              </template>
            </component>
          </div>
        </DocsScrollArea>

        <!-- Outside the scrollport so replay and controls stay put while the preview scrolls. -->
        <div v-if="showToolbar" class="absolute top-3 right-3 z-10 flex items-center gap-2">
          <Button
            v-if="replayOn"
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
            'max-h-[min(80svh,56rem)]',
          )
        "
        :initial="false"
        :animate="panelShellAnimate"
        :transition="panelShellTransition"
        :inert="!controlsOpen"
        @animation-complete="onPanelShellAnimationComplete"
      >
        <motion.div
          class="absolute inset-0 left-0 flex min-h-0 flex-col p-1.5 max-md:inset-x-0 max-md:pt-0 md:w-62.5 md:pl-0"
          :initial="false"
          :animate="panelBodyAnimate"
          :transition="panelBodyTransition"
        >
          <PreviewControlsPanel
            v-if="showPanelBody && controls"
            :panel-id="panelId"
            :controls="controls"
            :show-copy="Boolean(copySource)"
            :source="copySource"
            @change="setControl"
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
