<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "cn";
import { Kbd } from "@/components/ui/kbd";

const props = defineProps<{
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <Kbd :class="cn('border border-border bg-background px-1 text-[0.7rem]', props.class)">
    <slot />
  </Kbd>
</template>
