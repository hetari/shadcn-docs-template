<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "cn";
import type { CodeBlockLineVariants, HighlightedToken } from "@/components/ui/code-block";
import { getIconForLanguageExtension } from "@/components/Icons";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
  CodeBlockToken,
  highlightCode,
  useHighlightedCode,
} from "@/components/ui/code-block";
import { LANGUAGE_PREFIX_RE } from "~/lib/regexp/ui";

const props = withDefaults(
  defineProps<{
    code: string;
    language: string;
    title?: string;
    highlights?: number[];
    lineNumbers?: boolean;
    class?: HTMLAttributes["class"];
    /** Inner content only (no border/header), for rare nested layouts. */
    contentOnly?: boolean;
    /** Flush layout under a component preview panel. */
    preview?: boolean;
  }>(),
  {
    lineNumbers: false,
    contentOnly: false,
    preview: false,
  },
);

const lang = computed(() => props.language.replace(LANGUAGE_PREFIX_RE, ""));
const trimmedCode = computed(() => props.code.trimEnd());
const IconExtension = computed(() => getIconForLanguageExtension(lang.value));

function codeBlockStateKey(code: string, language: string) {
  let h = 0;
  const s = `${language}\0${code}`;
  for (let i = 0; i < s.length; i++)
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return `docs-code-block:${h.toString(36)}`;
}

const linesStateKey = codeBlockStateKey(
  props.code.trimEnd(),
  props.language.replace(LANGUAGE_PREFIX_RE, ""),
);
const ssrLines = useState<HighlightedToken[][] | null>(linesStateKey, () => null);
const nuxtApp = useNuxtApp();

if (import.meta.server) {
  ssrLines.value = await highlightCode(trimmedCode.value, lang.value).catch(() => null);
}
else if (nuxtApp.isHydrating && ssrLines.value == null) {
  // Payload may omit per-instance useState; re-highlight so client HTML matches SSR.
  ssrLines.value = await highlightCode(trimmedCode.value, lang.value).catch(() => null);
}

const hydrateTokens = shallowRef(nuxtApp.isHydrating);
if (import.meta.client) {
  nuxtApp.hooks.hookOnce("app:suspense:resolve", () => {
    hydrateTokens.value = false;
  });
}

const clientLines = useHighlightedCode(
  () => trimmedCode.value,
  () => lang.value,
);

function tokensAreHighlighted(line: HighlightedToken[]) {
  return line.some(token => token.htmlStyle);
}

const lines = computed(() => {
  const client = clientLines.value;
  if (hydrateTokens.value) {
    if (ssrLines.value)
      return ssrLines.value;
    return client;
  }
  if (client.some(tokensAreHighlighted))
    return client;
  if (ssrLines.value)
    return ssrLines.value;
  return client;
});

function lineVariant(index: number): CodeBlockLineVariants["variant"] {
  const lineNumber = index + 1;
  if (props.highlights?.includes(lineNumber))
    return "highlighted";
  return "default";
}

const contentClass = computed(() =>
  cn(
    props.preview && "max-h-100",
    props.contentOnly && "max-h-96 bg-transparent!",
    props.contentOnly && "[&]:border-0 [&]:bg-transparent [&]:shadow-none",
  ),
);

const codeBlockClass = computed(() =>
  cn(
    "m-0 overflow-hidden rounded-lg border-0 bg-accent",
    props.preview && "my-0",
    props.preview && props.class,
  ),
);

const wrapperClass = computed(() =>
  cn(
    !props.preview && "not-prose my-6 rounded-xl bg-accent p-1 text-foreground first:mt-0",
    !props.preview && props.class,
  ),
);
</script>

<template>
  <template v-if="contentOnly">
    <CodeBlockContent :line-numbers="lineNumbers" :class="cn(contentClass, props.class)">
      <CodeBlockLine
        v-for="(line, index) in lines"
        :key="index"
        :variant="lineVariant(index)"
      >
        <CodeBlockToken v-for="(token, i) in line" :key="i" :token="token" />
      </CodeBlockLine>
    </CodeBlockContent>
  </template>

  <div v-else :class="wrapperClass">
    <CodeBlock data-docs-code :class="codeBlockClass">
      <CodeBlockHeader v-if="title">
        <CodeBlockTitle class="flex items-center gap-2 font-mono font-normal">
          <component :is="IconExtension" v-if="IconExtension" class="size-4 opacity-70" />
          {{ title }}
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton :value="trimmedCode" />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockActions v-else>
        <CodeBlockCopyButton :value="trimmedCode" />
      </CodeBlockActions>
      <CodeBlockContent :line-numbers="lineNumbers" :class="contentClass">
        <CodeBlockLine
          v-for="(line, index) in lines"
          :key="index"
          :variant="lineVariant(index)"
        >
          <CodeBlockToken v-for="(token, i) in line" :key="i" :token="token" />
        </CodeBlockLine>
      </CodeBlockContent>
    </CodeBlock>
  </div>
</template>
