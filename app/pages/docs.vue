<script setup lang="ts">
const { data } = await useNavigation();
const docData = computed(() => data.value?.find(i => i.stem === "docs"));
</script>

<template>
  <div class="container-wrapper flex flex-1 flex-col px-2">
    <SidebarProvider
      class="
        min-h-min flex-1 items-start px-0 [--sidebar-width:220px] [--top-spacing:0] lg:[--sidebar-width:240px] lg:[--top-spacing:--spacing(4)] 3xl:fixed:container 3xl:fixed:px-3
      "
      :class="docData && 'lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]'"
    >
      <DocsSidebar v-if="docData" :tree="docData" />
      <div class="size-full">
        <NuxtPage />
      </div>
    </SidebarProvider>
  </div>
</template>
