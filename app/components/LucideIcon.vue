<script setup lang="ts">
import { loadLucideIcon } from "~/lib/lucide-icon-loader";
import { ICON_PREFIX_RE, LUCIDE_PREFIX_RE } from "~/lib/regexp/ui";

const props = defineProps<{
  name: string;
  class?: string;
}>();

const iconComponent = shallowRef<Awaited<ReturnType<typeof loadLucideIcon>>>(null);

function kebabIconName(raw: string) {
  return raw.replace(LUCIDE_PREFIX_RE, "").replace(ICON_PREFIX_RE, "");
}

watch(
  () => props.name,
  async (raw) => {
    iconComponent.value = await loadLucideIcon(kebabIconName(raw));
  },
  { immediate: true },
);
</script>

<template>
  <component :is="iconComponent" v-if="iconComponent" :class="props.class" />
</template>
