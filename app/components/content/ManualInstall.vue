<script setup lang="ts">
import type { ManualInstallStep } from "~/lib/sources/manual-install";
import ComponentSource from "./ComponentSource.vue";
import Step from "./Step.vue";

const props = defineProps<{
  folder: string;
}>();

const { data: files, error } = await useAsyncData(
  () => `manual-install:${props.folder}`,
  () => $fetch<ManualInstallStep[]>("/api/source", { query: { folder: props.folder } }),
);
</script>

<template>
  <div v-if="error" id="manual-install" class="text-sm text-muted-foreground">
    Could not load manual install steps.
  </div>
  <div v-else id="manual-install">
    <template v-for="file in files ?? []" :key="file.sourcePath">
      <Step>
        Create <code>{{ file.title }}</code> and paste the following code:
      </Step>
      <ComponentSource
        :name="file.sourcePath"
        :title="file.title"
        :language="file.ext"
      />
    </template>
  </div>
</template>
