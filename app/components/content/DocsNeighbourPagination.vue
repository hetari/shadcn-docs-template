<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from "@lucide/vue";
import { buttonVariants } from "@sulaf/ui/components/ui/button";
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

const paginationNavLabel = computed(() =>
  props.compact ? "Adjacent documentation pages in toolbar" : "Adjacent documentation pages",
);

const itemSize = computed(() => (props.compact ? "icon-sm" : "sm"));

const itemClasses = computed(() =>
  cn(
    buttonVariants({
      variant: "secondary",
      size: itemSize.value,
    }),
    "max-w-[min(100%,14rem)] shadow-none",
    props.compact && "extend-touch-target size-8 md:size-7",
  ),
);

function neighbourAriaLabel(kind: "previous" | "next", title: string) {
  const direction = kind === "previous" ? "Previous" : "Next";
  return props.compact ? `${direction}: ${title}` : title;
}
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
    :aria-label="paginationNavLabel"
  >
    <PaginationContent :class="cn('w-full gap-2', compact ? 'justify-end' : 'justify-between')">
      <PaginationItem v-if="previous" :value="1" as-child :size="itemSize" :class="itemClasses">
        <NuxtLink
          :to="previous.path"
          prefetch-on="interaction"
          :aria-label="neighbourAriaLabel('previous', previous.title)"
        >
          <component :is="compact ? ArrowLeft : ChevronLeft" aria-hidden="true" />
          <span v-if="!compact" class="truncate">{{ previous.title }}</span>
          <span v-else class="sr-only">{{ previous.title }}</span>
        </NuxtLink>
      </PaginationItem>

      <PaginationItem
        v-if="next"
        :value="2"
        as-child
        :size="itemSize"
        :class="
          cn(
            itemClasses,
            !compact && 'ms-auto',
            !compact && !previous && 'ms-auto',
            compact && 'ms-0',
          )
        "
      >
        <NuxtLink
          :to="next.path"
          prefetch-on="interaction"
          :aria-label="neighbourAriaLabel('next', next.title)"
        >
          <span v-if="!compact" class="truncate">{{ next.title }}</span>
          <span v-else class="sr-only">{{ next.title }}</span>
          <component :is="compact ? ArrowRight : ChevronRight" aria-hidden="true" />
        </NuxtLink>
      </PaginationItem>
    </PaginationContent>
  </Pagination>
</template>
