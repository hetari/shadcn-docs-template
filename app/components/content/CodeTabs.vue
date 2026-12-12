<script setup lang="ts">
import { Tabs } from "@/components/ui/tabs";

const { config } = useConfig();
</script>

<template>
  <Tabs v-model="config.installationType" :unmount-on-hide="false" class="relative mt-6 w-full">
    <slot />
  </Tabs>
</template>
