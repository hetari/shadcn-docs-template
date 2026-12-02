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

const code = ref("");
let loadGeneration = 0;

async function loadSource() {
  const generation = ++loadGeneration;
  if (!props.name) {
    if (generation === loadGeneration)
      code.value = "";
    return;
  }
  const result = await resolveComponentSourceCode(props.name, props.language);
  if (generation === loadGeneration)
    code.value = result;
}

await loadSource();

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
