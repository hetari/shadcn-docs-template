<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { resolveComponentSourceCode } from "~/lib/resolve-component-source-code";

const props = withDefaults(
  defineProps<{
    name?: string;
    title?: string;
    language?: string;
    class?: HTMLAttributes["class"];
    chromeLessOnMobile?: boolean;
    /** Blur source behind Show code; set false to show the full snippet immediately */
    revealable?: boolean;
  }>(),
  {
    language: "vue",
    revealable: true,
  },
);

const rawDemos = import.meta.glob("../demo/**/*.vue", {
  query: "?raw",
  import: "default",
});

const rawUi = import.meta.glob("../ui/**/*.vue", {
  query: "?raw",
  import: "default",
});

const code = ref("");

async function loadSource() {
  if (!props.name) {
    code.value = "";
    return;
  }
  code.value = await resolveComponentSourceCode(
    props.name,
    props.language,
    rawUi,
    rawDemos,
  );
}

void loadSource();

watch(
  () => [props.name, props.language] as const,
  () => void loadSource(),
);

const codeBlockProps = computed(() => ({
  code: code.value,
  language: props.language,
  title: props.title,
  lineNumbers: true as const,
  preview: true as const,
}));
</script>

<template>
  <RevealableCodePreview v-if="revealable" :class="props.class">
    <DocsCodeBlock v-bind="codeBlockProps" />
  </RevealableCodePreview>
  <DocsCodeBlock v-else v-bind="codeBlockProps" :class="props.class" />
</template>
