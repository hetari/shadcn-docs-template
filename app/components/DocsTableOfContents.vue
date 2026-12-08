<script lang="ts" setup>
import type { Toc } from "@nuxt/content";
import type { HTMLAttributes } from "vue";
import { cn } from "cn";

const props = withDefaults(
  defineProps<{
    toc: Toc;
    variant?: "dropdown" | "list";
    class?: HTMLAttributes["class"];
  }>(),
  {
    variant: "list",
  },
);

const open = ref(false);
const { path } = toRefs(useRoute());

const activeHeading = ref("");

const tocLinkEls = new Map<string, HTMLElement>();
const reducedMotion = usePreferredReducedMotion();

function setTocLinkEl(id: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLElement) {
    tocLinkEls.set(id, el);
  }
  else {
    tocLinkEls.delete(id);
  }
}

function scrollActiveTocLinkIntoView(id: string) {
  const link = tocLinkEls.get(id);
  const scroller = link?.closest<HTMLElement>("[data-docs-toc-scroll]");
  if (!link || !scroller)
    return;

  const scrollerRect = scroller.getBoundingClientRect();
  const linkRect = link.getBoundingClientRect();
  const topInset = 32;
  const bottomInset = 64;

  let delta = 0;
  if (linkRect.top < scrollerRect.top + topInset) {
    delta = linkRect.top - scrollerRect.top - topInset;
  }
  else if (linkRect.bottom > scrollerRect.bottom - bottomInset) {
    delta = linkRect.bottom - scrollerRect.bottom + bottomInset;
  }

  if (delta === 0)
    return;

  scroller.scrollBy({
    top: delta,
    behavior: reducedMotion.value === "reduce" ? "instant" : "smooth",
  });
}

const tocLinks = computed(() => {
  const result: Toc["links"] = [];

  for (const node of props.toc.links) {
    // Add the current node (without children property)
    const { children, ...nodeWithoutChildren } = node;
    result.push(nodeWithoutChildren);

    // Add all direct children if they exist
    if (children && children.length > 0) {
      for (const child of children) {
        const { children: _, ...childWithoutChildren } = child;
        result.push(childWithoutChildren);
      }
    }
  }

  return result;
});

const itemIds = computed(() => tocLinks.value.map(link => link.id));

let headingObserver: IntersectionObserver | undefined;

function stopHeadingObserver() {
  headingObserver?.disconnect();
  headingObserver = undefined;
}

watch(
  itemIds,
  async (ids) => {
    stopHeadingObserver();
    activeHeading.value = ids[0] ?? "";

    if (!import.meta.client || ids.length === 0)
      return;

    await nextTick();
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    headingObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activeHeading.value = entry.target.id;
          }
        }
      },
      { rootMargin: "0% 0% -80% 0%" },
    );

    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) {
        headingObserver.observe(element);
      }
    }
  },
  { immediate: true, flush: "post" },
);

watch(activeHeading, async (id) => {
  if (!id || props.variant !== "list" || !import.meta.client)
    return;

  await nextTick();
  requestAnimationFrame(() => {
    scrollActiveTocLinkIntoView(id);
  });
});

watch(itemIds, () => {
  tocLinkEls.clear();
});

onBeforeUnmount(() => {
  stopHeadingObserver();
  tocLinkEls.clear();
});
</script>

<template>
  <DropdownMenu v-model:open="open" v-if="variant === 'dropdown'">
    <DropdownMenuTrigger as-child>
      <Button :class="cn('h-8 md:h-7', props.class)" size="sm" variant="outline">
        <!-- <Icon name="tabler:menu-deep" /> -->

        On This Page
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" class="no-scrollbar max-h-[70svh]">
      <DropdownMenuItem
        v-for="item in tocLinks"
        :key="item.id"
        :data-depth="item.depth"
        as-child
        @click="open = true"
      >
        <a :href="`${path}#${item.id}`">{{ item.text }}</a>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>

  <div v-else :class="cn('flex flex-col gap-2 p-4 pt-0 text-sm', props.class)">
    <div
      class="sticky -top-1 z-10 h-8 shrink-0 bg-linear-to-b from-background via-background/80 to-background/50 blur-xs"
    />
    <p
      v-if="tocLinks.length"
      class="flex h-6 shrink-0 items-center gap-2 bg-background text-xs font-medium text-muted-foreground"
    >
      <!-- <Icon name="tabler:menu-deep" /> -->
      On This Page
    </p>
    <a
      v-for="item in tocLinks"
      :key="item.id"
      :ref="(el) => setTocLinkEl(item.id, el)"
      :data-active="item.id === activeHeading"
      :data-depth="item.depth"
      :href="`${path}#${item.id}`"
      class="
        text-[0.8rem] text-muted-foreground no-underline transition-colors hover:text-foreground data-[active=true]:font-medium data-[active=true]:text-foreground
        data-[depth=3]:pl-4 data-[depth=4]:pl-6
      "
    >
      {{ item.text }}
    </a>
    <div
      class="sticky -bottom-1 z-10 h-16 shrink-0 bg-linear-to-t from-background via-background/80 to-background/50 blur-xs"
    />
  </div>
</template>

<style scoped>
:deep([data-slot="dropdown-menu-item"][data-depth="3"]) {
  padding-left: 1.5rem;
}
:deep([data-slot="dropdown-menu-item"][data-depth="4"]) {
  padding-left: 2rem;
}
</style>
