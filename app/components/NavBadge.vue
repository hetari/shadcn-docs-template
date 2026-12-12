<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "cn";

const props = defineProps<{
  item: { new?: boolean; beta?: boolean; soon?: boolean };
  class?: HTMLAttributes["class"];
}>();

// Only one badge shows. The first match wins.
const BADGES = [
  {
    key: "soon",
    label: "Soon",
    color: "border-sky-500/35 bg-sky-500/12 text-sky-900 dark:bg-sky-500/18 dark:text-sky-200",
  },
  {
    key: "beta",
    label: "Beta",
    color:
      "border-orange-500/35 bg-orange-500/12 text-orange-900 dark:bg-orange-500/18 dark:text-orange-200",
  },
  {
    key: "new",
    label: "New",
    color:
      "border-emerald-500/35 bg-emerald-500/12 text-emerald-900 dark:bg-emerald-500/18 dark:text-emerald-200",
  },
] as const;

const badge = computed(() => BADGES.find(({ key }) => props.item[key]));
</script>

<template>
  <Badge
    v-if="badge"
    variant="outline"
    :class="cn('h-4 px-1.5 text-[0.65rem] leading-none', badge.color, props.class)"
  >
    {{ badge.label }}
  </Badge>
</template>
