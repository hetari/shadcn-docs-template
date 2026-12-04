<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "cn";

import type { NavigationItem } from "~/lib/navigation";
import {
  findNavigationTrail,

  navigationTrailFromPath,
} from "~/lib/navigation";

const props = defineProps<{
  tree: NavigationItem[];
  class?: HTMLAttributes["class"];
}>();

const route = useRoute();

const crumbs = computed(() => {
  const path = route.path;
  const fromTree = props.tree.length ? findNavigationTrail(props.tree, path) : null;
  return fromTree ?? navigationTrailFromPath(path);
});
</script>

<template>
  <Breadcrumb v-if="crumbs.length > 1" :class="cn('text-sm text-muted-foreground', props.class)">
    <BreadcrumbList>
      <template v-for="(crumb, index) in crumbs" :key="crumb.path">
        <BreadcrumbItem>
          <BreadcrumbLink v-if="index < crumbs.length - 1" as-child>
            <NuxtLink :to="crumb.path" prefetch-on="interaction">{{ crumb.title }}</NuxtLink>
          </BreadcrumbLink>
          <BreadcrumbPage v-else>
            {{ crumb.title }}
          </BreadcrumbPage>
        </BreadcrumbItem>
        <BreadcrumbSeparator v-if="index < crumbs.length - 1" />
      </template>
    </BreadcrumbList>
  </Breadcrumb>
</template>
