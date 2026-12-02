<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: "Preview" });
</script>

<template>
  <span>{{ label }}</span>
</template>
