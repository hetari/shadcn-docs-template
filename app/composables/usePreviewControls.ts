import { useToggle } from "@vueuse/core";

import type { ControlValue, PreviewControls } from "~/lib/preview-controls";
import { previewRawTs, previewRawVue } from "~/generated/preview-globs";
import { discoverControls } from "~/lib/controls-discovery";
import {
  clonePreviewControls,
  controlsToProps,
  isGroupedControls,
  patchPreviewControl,
} from "~/lib/preview-controls";

/**
 * Controls for one demo, read once from its source before first render.
 * The demo component never changes after mount: only `props` do.
 */
export async function usePreviewControls(options: {
  enabled: boolean;
  resolvedPath: string | null;
  values?: Record<string, ControlValue>;
}) {
  const initial = options.enabled ? await inferControls(options) : null;

  const controls = shallowRef<PreviewControls | null>(initial);
  const [controlsOpen, toggleControlsPanel] = useToggle(false);

  const hasControls = computed(() => {
    const current = controls.value;
    if (!current)
      return false;
    if (isGroupedControls(current)) {
      return Object.values(current).some(group => Object.keys(group).length > 0);
    }
    return Object.keys(current).length > 0;
  });

  const props = computed(() => (controls.value ? controlsToProps(controls.value) : {}));

  function setControl(key: string, value: ControlValue, group?: string) {
    if (!controls.value)
      return;
    const next = patchPreviewControl(controls.value, key, value, group);
    if (next)
      controls.value = next;
  }

  function resetControls() {
    if (initial)
      controls.value = clonePreviewControls(initial);
  }

  return {
    controls,
    controlsOpen,
    hasControls,
    props,
    resetControls,
    setControl,
    toggleControlsPanel,
  };
}

async function inferControls(options: {
  resolvedPath: string | null;
  values?: Record<string, ControlValue>;
}): Promise<PreviewControls | null> {
  const result = await discoverControls(
    options.resolvedPath,
    { rawVue: previewRawVue, rawTs: previewRawTs },
    options.values,
  );
  if (result.status === "none" && result.reason === "failed")
    console.warn("[preview] controls discovery failed", result.error);
  return result.status === "found" ? result.controls : null;
}
