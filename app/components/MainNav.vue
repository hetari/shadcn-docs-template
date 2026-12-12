<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "cn";

import { NAVIGATION } from "~/lib/navigation";

const props = defineProps<{
  class?: HTMLAttributes["class"];
}>();

const { path } = toRefs(useRoute());
const links = Object.values(NAVIGATION.main);
</script>

<template>
  <nav :class="cn('items-center', props.class)" aria-label="Main Navigation">
    <Button v-for="link in links" :key="link.href" as-child size="sm" variant="ghost">
      <NuxtLink
        :class="
          cn(
            'transition-colors hover:text-primary',
            path === link.href ? 'text-primary' : 'text-muted-foreground',
          )
        "
        :to="link.href"
      >
        {{ link.name }}
      </NuxtLink>
    </Button>
  </nav>
</template>
