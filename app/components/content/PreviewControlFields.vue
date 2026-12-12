<script setup lang="ts">
import type { ControlRow, ControlValue } from "~/lib/preview-controls";

const props = defineProps<{
  rows: ControlRow[];
  panelId: string;
  group?: string;
  separated?: boolean;
}>();

const emit = defineEmits<{
  change: [key: string, value: ControlValue, group?: string];
}>();

function inputId(key: string) {
  return props.group ? `${props.panelId}-${props.group}-${key}` : `${props.panelId}-${key}`;
}
</script>

<template>
  <template v-for="(row, index) in rows" :key="row.key">
    <div class="py-1">
      <PreviewColorSwatches
        v-if="row.type === 'colors'"
        :root="row.root"
        :items="row.items"
        :input-id="inputId(row.root)"
        @change="(key, value) => emit('change', key, value, group)"
      />
      <PreviewControlInput
        v-else-if="row.type === 'field'"
        :control="row.control"
        :name="row.key"
        :input-id="inputId(row.key)"
        @change="(value) => emit('change', row.key, value, group)"
      />
    </div>
    <Separator v-if="separated && index < rows.length - 1" class="my-1.5" />
  </template>
</template>
