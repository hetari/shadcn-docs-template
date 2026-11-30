import type { Component, MaybeRefOrGetter } from "vue";
import type { ControlValue, FlatControls } from "~/lib/preview-controls";

type UsePreviewCustomizeOptions = {
  customize: MaybeRefOrGetter<boolean>;
  component: MaybeRefOrGetter<Component>;
  resolvedPath: MaybeRefOrGetter<string | null>;
  componentName: MaybeRefOrGetter<string>;
  customizeTarget?: MaybeRefOrGetter<string | undefined>;
  initialValues?: MaybeRefOrGetter<Record<string, ControlValue> | undefined>;
  customizeSlot?: MaybeRefOrGetter<string>;
};

/** SSR / prerender stub so compiler-sfc is not pulled during static generation. */
export function usePreviewCustomizeStub(_options: UsePreviewCustomizeOptions) {
  const activeComponent = shallowRef<Component | null>(null);
  const boundProps = shallowRef<Record<string, unknown>>({});
  const controls = shallowRef<FlatControls>({});
  const controlsOpen = shallowRef(false);
  const copySource = shallowRef("");
  const hasControls = computed(() => false);
  const previewDynamic = computed(() => false);
  const showCustomizeSlot = computed(() => false);
  const slotText = shallowRef("");

  function setControl() {}
  function toggleControlsPanel() {}

  return {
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
  };
}
