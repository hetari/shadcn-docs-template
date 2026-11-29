<script setup lang="ts">
import * as LucideIcons from "@lucide/vue";
import { computed } from "vue";
import { ICON_PREFIX_RE, LUCIDE_PREFIX_RE } from "~/lib/regexp/ui";

const props = defineProps<{
  name: string;
  class?: string;
}>();

const iconComponent = computed(() => {
  // Remove prefixes
  const cleanName = props.name.replace(LUCIDE_PREFIX_RE, "").replace(ICON_PREFIX_RE, "");

  // Convert kebab-case to PascalCase (e.g., 'house' -> 'House', 'arrow-left' -> 'ArrowLeft')
  const pascalName = cleanName
    .split("-")
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

  // Check for the icon in the LucideIcons object
  return (LucideIcons as any)[pascalName] || (LucideIcons as any)[`${pascalName}Icon`] || null;
});
</script>

<template>
  <component :is="iconComponent" v-if="iconComponent" :class="props.class" />
</template>
