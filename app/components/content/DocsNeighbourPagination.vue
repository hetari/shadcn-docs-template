<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from "@lucide/vue";
import { cn } from "cn";

export type DocNeighbourLink = {
  path: string;
  title: string;
};

const props = withDefaults(
  defineProps<{
    previous?: DocNeighbourLink | null;
    next?: DocNeighbourLink | null;
    /** Icon-only controls for the mobile doc header bar */
    compact?: boolean;
    class?: HTMLAttributes["class"];
  }>(),
  {
    compact: false,
  },
);

const showPagination = computed(() => Boolean(props.previous || props.next));
</script>

<template>
  <Pagination
    v-if="showPagination"
    :total="1"
    :items-per-page="1"
    :default-page="1"
    :sibling-count="0"
    as="nav"
    :class="cn('mx-0 w-full justify-start', props.class)"
    aria-label="Documentation"
  >
    <PaginationContent :class="cn('w-full gap-2', compact ? 'justify-end' : 'justify-between')">
      <PaginationItem v-if="previous" :value="1">
        <Button
          :variant="compact ? 'secondary' : 'secondary'"
          :size="compact ? 'icon' : 'sm'"
          :class="cn('shadow-none', compact && 'extend-touch-target size-8 md:size-7')"
          as-child
        >
          <NuxtLink :to="previous.path" prefetch-on="interaction">
            <component :is="compact ? ArrowLeft : ChevronLeft" />
            <span v-if="!compact" class="truncate">{{ previous.title }}</span>
            <span v-else class="sr-only">Previous</span>
          </NuxtLink>
        </Button>
      </PaginationItem>

      <PaginationItem
        v-if="next"
        :value="2"
        :class="cn(!compact && !previous && 'ms-auto', compact && 'ms-0')"
      >
        <Button
          :variant="compact ? 'secondary' : 'secondary'"
          :size="compact ? 'icon' : 'sm'"
          :class="
            cn(
              'shadow-none',
              compact && 'extend-touch-target size-8 md:size-7',
              !compact && 'ms-auto',
            )
          "
          as-child
        >
          <NuxtLink :to="next.path" prefetch-on="interaction">
            <span v-if="!compact" class="truncate">{{ next.title }}</span>
            <span v-else class="sr-only">Next</span>
            <component :is="compact ? ArrowRight : ChevronRight" />
          </NuxtLink>
        </Button>
      </PaginationItem>
    </PaginationContent>
  </Pagination>
</template>
