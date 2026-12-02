<script setup lang="ts">
import type { Component } from "vue";
import { loadLucideIcon } from "~/lib/lucide-icon-loader";
import { ICON_PREFIX_RE, LUCIDE_PREFIX_RE } from "~/lib/regexp/ui";

const props = defineProps<{
  name: string;
  class?: string;
}>();

const iconComponent = shallowRef<Component | null>(null);

function kebabIconName(raw: string) {
  return raw.replace(LUCIDE_PREFIX_RE, "").replace(ICON_PREFIX_RE, "");
}

async function resolveIcon(raw: string) {
  iconComponent.value = await loadLucideIcon(kebabIconName(raw));
}

await resolveIcon(props.name);

watch(() => props.name, resolveIcon);
</script>

<template>
  <component :is="iconComponent" v-if="iconComponent" :class="props.class" />
</template>
