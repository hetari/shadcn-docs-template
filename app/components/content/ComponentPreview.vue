<script setup lang="ts">
import type { HTMLAttributes, Component as VueComponent } from "vue";
import type { ControlValue } from "~/lib/preview-controls";

const props = withDefaults(
  defineProps<{
    name: string;
    align?: "center" | "start" | "end";
    description?: string;
    hideCode?: boolean;
    /** Pass through to ComponentSource; false shows source without blur / Show code */
    revealable?: boolean;
    class?: HTMLAttributes["class"];
    /** Show the customize button and live prop panel */
    customize?: boolean;
    /** Show the replay button, which remounts the preview */
    replay?: boolean;
    /** Override the UI component used for customize controls, even when the demo has inferable children */
    customizeTarget?: string;
    /** Default prop values for the customize panel */
    values?: Record<string, ControlValue>;
    /** Default slot text when previewing a leaf UI component */
    customizeSlot?: string;
  }>(),
  {
    hideCode: false,
    revealable: true,
    customize: false,
    replay: false,
  },
);

const demos = import.meta.glob("../demo/**/*.vue");
const ui = import.meta.glob(["../ui/*/*.vue", "../ui/*.vue"]);

function resolveComponentEntry(): { loader: (() => Promise<unknown>) | undefined; path: string | null } {
  const nameL = props.name.toLowerCase();
  const candidates: Array<{ path: string; loader: (() => Promise<unknown>) | undefined }> = [
    { path: `../demo/${props.name}.vue`, loader: demos[`../demo/${props.name}.vue`] },
    { path: `../demo/${props.name}/index.vue`, loader: demos[`../demo/${props.name}/index.vue`] },
    { path: `../ui/${nameL}/${props.name}.vue`, loader: ui[`../ui/${nameL}/${props.name}.vue`] },
    { path: `../ui/${props.name}.vue`, loader: ui[`../ui/${props.name}.vue`] },
  ];

  const match = candidates.find(entry => entry.loader);
  return { loader: match?.loader, path: match?.path ?? null };
}

const { loader, path: resolvedPath } = resolveComponentEntry();
const Component = loader
  ? defineAsyncComponent(loader as () => Promise<{ default: VueComponent }>)
  : null;
</script>

<template>
  <p v-if="!Component" class="rounded-md border p-4 text-sm text-muted-foreground">
    Component
    <code class="relative rounded-sm bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">
      {{ name }}
    </code>
    not found.
  </p>

  <ComponentPreviewTabs
    v-else
    :class="props.class"
    :align
    :hide-code
    :component="Component"
    :component-name="name"
    :resolved-path="resolvedPath"
    :customize
    :replay
    :customize-target
    :values
    :customize-slot="customizeSlot ?? 'Preview'"
  >
    <ComponentSource v-if="!hideCode" :name="name" :revealable="revealable" />
  </ComponentPreviewTabs>
</template>
