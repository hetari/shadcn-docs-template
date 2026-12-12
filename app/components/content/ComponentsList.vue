<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** Sidebar group title to list, for example "Components" or "Composables". */
    section?: string;
  }>(),
  { section: "Components" },
);

const groups = await useNavGroups();

const list = computed(
  () => groups.value.find(group => group.title === props.section)?.items ?? [],
);
</script>

<template>
  <div
    class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 md:gap-x-8 lg:gap-x-16 lg:gap-y-6 xl:gap-x-20"
  >
    <NuxtLink
      v-for="component in list"
      :key="component.title"
      :to="component.path"
      class="inline-flex items-center gap-2 text-lg font-medium underline-offset-4 hover:underline md:text-base"
    >
      {{ component.title }}

      <NavBadge :item="component" class="text-[0.6rem] font-semibold tracking-wider uppercase" />
    </NuxtLink>
  </div>
</template>
