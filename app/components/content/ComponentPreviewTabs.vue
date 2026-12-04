<script setup lang="ts">
import type { Component, HTMLAttributes } from "vue";
import { RefreshCw, SlidersHorizontal } from "@lucide/vue";
import { useMediaQuery, usePreferredReducedMotion, useTimeoutFn } from "@vueuse/core";
import { cn } from "cn";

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
const reducedMotion = usePreferredReducedMotion();
const panelId = useId();
const frameRef = useTemplateRef<HTMLElement>("previewFrame");
const panelRef = useTemplateRef<HTMLElement>("previewControls");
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
const stageAlignClass = computed(() => {
  if (align === "end")
    return "items-end";
  if (align === "start")
    return "items-start";
  return "items-center";
});
const previewMaxHeightClass = "max-h-[min(80svh,56rem)]";
const stageStageClass = computed(() =>
  cn(previewMaxHeightClass, "min-h-100", chromeLessOnMobile && "max-sm:min-h-0"),
);
const panelShellClass = cn(
  "relative w-0 shrink-0 overflow-hidden opacity-0 max-md:h-0 max-md:w-full md:min-h-0 md:self-stretch",
  previewMaxHeightClass,
);
const stageViewportClass = computed(() => "h-full min-h-0 overscroll-contain");
const stageContentClass = computed(() =>
  cn(
    "flex min-h-100 w-max min-w-full justify-center px-6 py-16 sm:px-10",
    stageAlignClass.value,
    chromeLessOnMobile && "max-sm:min-h-0 max-sm:py-8",
  ),
);
const previewIs = computed(() => {
  if (!customizeOn.value)
    return component;
  return activeComponent.value ?? component;
});
const previewKey = computed(() =>
  replayOn.value ? `${componentName}:${rerunKey.value}` : componentName,
);
const previewProps = computed(() => (customizeOn.value ? boundProps.value : {}));

const toolbarButtonClass = cn(
  "size-8 rounded-lg bg-accent text-muted-foreground hover:bg-accent hover:text-foreground",
);

const PANEL_OPEN_EASE = "0.23,1,0.32,1";
const PANEL_CLOSE_EASE = "0.64,0,0.78,0";
const PANEL_OPEN_SECONDS = 0.6;
const PANEL_CLOSE_SECONDS = 0.4;

type GsapContext = ReturnType<typeof import("gsap").gsap.context>;
let motion: GsapContext | undefined;
type PanelEase = ReturnType<typeof import("gsap/CustomEase").CustomEase.create>;
const PANEL_FALLBACK_OPEN_EASE = "power3.out";
const PANEL_FALLBACK_CLOSE_EASE = "power2.in";
let panelOpenEase: PanelEase | undefined;
let panelCloseEase: PanelEase | undefined;
let panelEaseReady: Promise<void> | undefined;

function loadPanelEase() {
  panelEaseReady ??= (async () => {
    const { gsap } = await import("gsap");
    const { CustomEase } = await import("gsap/CustomEase");
    gsap.registerPlugin(CustomEase);
    panelOpenEase = CustomEase.create("preview-panel-open", PANEL_OPEN_EASE);
    panelCloseEase = CustomEase.create("preview-panel-close", PANEL_CLOSE_EASE);
  })();
  return panelEaseReady;
}

function panelEaseFor(open: boolean) {
  if (open)
    return panelOpenEase ?? PANEL_FALLBACK_OPEN_EASE;
  return panelCloseEase ?? PANEL_FALLBACK_CLOSE_EASE;
}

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

type PanelMotionProps = {
  width: number | string;
  autoAlpha: number;
  overwrite: boolean | string;
  height?: number;
  clearProps?: string;
};

function panelMotionProps(open: boolean): PanelMotionProps {
  const mobile = isMobile.value;
  const props: PanelMotionProps = {
    width: mobile ? "100%" : open ? 250 : 0,
    autoAlpha: open ? 1 : 0,
    overwrite: true,
  };
  if (mobile) {
    props.height = open ? 250 : 0;
    return props;
  }
  if (!open) {
    props.height = 0;
    return props;
  }
  props.clearProps = "height";
  return props;
}

async function positionPanel(animate: boolean) {
  if (!customizeOn.value || !import.meta.client)
    return;

  if (!frameRef.value || !panelRef.value)
    return;

  const { gsap } = await import("gsap");
  const frame = frameRef.value;
  const panel = panelRef.value;
  if (!frame || !panel)
    return;

  motion ??= gsap.context(() => {}, frame);
  const open = controlsOpen.value;
  const reduced = reducedMotion.value === "reduce";

  motion.add(() => {
    const motionProps = panelMotionProps(open);
    if (!animate || reduced) {
      gsap.killTweensOf(panel);
      gsap.set(panel, motionProps);
      return;
    }

    gsap.to(panel, {
      ...motionProps,
      duration: open ? PANEL_OPEN_SECONDS : PANEL_CLOSE_SECONDS,
      ease: panelEaseFor(open),
      overwrite: "auto",
    });
  });
}

onMounted(() => {
  if (!customizeOn.value)
    return;
  void loadPanelEase();
  // Style the shell after hydration checks finish, so the closed panel
  // still matches the server HTML during the mount flush.
  nextTick(() => {
    void positionPanel(false);
  });
});

const { start: startHidePanelBody, stop: stopHidePanelBody } = useTimeoutFn(
  () => {
    if (!controlsOpen.value)
      showPanelBody.value = false;
  },
  PANEL_CLOSE_SECONDS * 1000,
  { immediate: false },
);

onUnmounted(() => {
  motion?.revert();
});

watch(controlsOpen, async (open) => {
  stopHidePanelBody();

  if (open) {
    showPanelBody.value = true;
    await nextTick();
    void positionPanel(true);
    return;
  }

  void positionPanel(true);
  startHidePanelBody();
});

watch(isMobile, () => {
  void positionPanel(false);
});

watch(hasControls, async (visible) => {
  if (!visible)
    return;
  await nextTick();
  await positionPanel(false);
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
        class="relative flex min-h-0 min-w-0 flex-col md:flex-1"
        :class="stageStageClass"
      >
        <DocsScrollArea
          horizontal
          type="auto"
          chain-page-scroll
          class="size-full min-h-0 min-w-0"
          :viewport-class="stageViewportClass"
        >
          <div :class="stageContentClass">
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
            :class="toolbarButtonClass"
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
            :class="cn(toolbarButtonClass, controlsOpen && 'text-foreground')"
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

      <div
        v-if="showControlsButton"
        :id="panelId"
        ref="previewControls"
        data-slot="preview-controls"
        :data-state="controlsOpen ? 'open' : 'closed'"
        :class="panelShellClass"
        :inert="!controlsOpen"
      >
        <div
          class="absolute inset-0 left-0 flex h-full min-h-0 flex-col p-1.5 max-md:inset-x-0 max-md:pt-0 md:w-62.5 md:pl-0"
        >
          <PreviewControlsPanel
            v-if="showPanelBody && controls"
            :panel-id="panelId"
            :controls="controls"
            :show-copy="Boolean(copySource)"
            :source="copySource"
            @change="setControl"
          />
        </div>
      </div>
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
