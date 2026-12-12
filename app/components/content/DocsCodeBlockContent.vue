<script setup lang="ts">
import type { HTMLAttributes, VNode } from "vue";
import { TRAILING_NEWLINE_RE } from "~~/shared/regexp/text";
import { cn } from "cn";
import { Primitive } from "reka-ui";
import { Comment, Fragment, Text, useSlots } from "vue";
import { CodeBlockLine } from "@/components/ui/code-block";

const props = withDefaults(
  defineProps<{
    wrap?: boolean;
    lineNumbers?: boolean;
    startLine?: number;
    class?: HTMLAttributes["class"];
  }>(),
  {
    wrap: false,
    lineNumbers: false,
    startLine: 1,
  },
);

const slots = useSlots();

// Plain text content, or null when the slot renders elements.
function getText(nodes: VNode[]): string | null {
  let text = "";
  for (const node of nodes) {
    if (node.type === Comment)
      continue;
    if (node.type === Text) {
      text += node.children as string;
    }
    else if (node.type === Fragment && Array.isArray(node.children)) {
      const nested = getText(node.children as VNode[]);
      if (nested === null)
        return null;
      text += nested;
    }
    else {
      return null;
    }
  }
  return text;
}

function getLines() {
  if (!props.lineNumbers)
    return null;
  const text = getText(slots.default?.() ?? []);
  return text === null ? null : text.replace(TRAILING_NEWLINE_RE, "").split("\n");
}
</script>

<template>
  <DocsScrollArea
    horizontal
    :class="cn('min-h-0 w-full min-w-0', props.class)"
    :viewport-class="
      cn(
        'scroll-fade-x overscroll-x-contain [--scroll-fade-reveal:0.75rem]',
        wrap && 'scroll-fade-y',
      )
    "
  >
    <Primitive
      as="pre"
      data-slot="code-block-content"
      :data-wrap="wrap || undefined"
      :data-numbered="lineNumbers || undefined"
      dir="ltr"
      tabindex="0"
      :style="{ counterReset: `line ${startLine - 1}` }"
      :class="
        cn(
          `
            m-0 min-h-0 min-w-0 p-3 text-start font-mono leading-relaxed outline-none group-has-data-[slot=code-block-footer]/code-block:pb-2
            group-has-data-[slot=code-block-header]/code-block:pt-2 group-data-[size=sm]/code-block:p-2.5
            group-data-[size=sm]/code-block:group-has-data-[slot=code-block-header]/code-block:pt-1.5 data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap
          `,
        )
      "
    >
      <Primitive
        as="code"
        data-slot="code-block-code"
        class="grid min-h-lh min-w-max content-start in-data-numbered:grid-cols-[auto_1fr] in-data-wrap:min-w-0"
      >
        <template v-for="(lines, i) in [getLines()]" :key="i">
          <template v-if="lines">
            <CodeBlockLine v-for="(line, index) in lines" :key="index">
              {{ line }}
            </CodeBlockLine>
          </template>
          <slot v-else />
        </template>
      </Primitive>
    </Primitive>
  </DocsScrollArea>
</template>
