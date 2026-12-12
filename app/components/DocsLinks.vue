<script setup lang="ts">
import { ArrowUpRight } from "@lucide/vue";
import { computed } from "vue";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

const props = defineProps<{
  /** Library → name → URL, in the order of the page frontmatter. */
  links: Record<string, Record<string, string>>;
}>();

const groups = computed(() =>
  Object.entries(props.links).map(([library, links]) => ({
    library,
    links: Object.entries(links).map(([name, url]) => ({ name, url })),
  })),
);

// The motion of the Reka UI docs demo, laid over the shadcn-vue parts. shadcn-vue renders the
// viewport itself and takes no class for it, so it is styled from the root.
// A small muted pill, a shade stronger on hover and while its panel is open.
const pill = [
  "text-muted-foreground h-7 flex-row px-2.5 text-xs",
  "bg-muted/60 hover:bg-muted focus:bg-muted",
  "data-[state=open]:bg-muted data-[state=open]:hover:bg-muted data-[state=open]:focus:bg-muted",
];

const viewport = [
  "**:data-[slot=navigation-menu-viewport]:left-0 **:data-[slot=navigation-menu-viewport]:mt-2.5",
  "**:data-[slot=navigation-menu-viewport]:shrink-0 **:data-[slot=navigation-menu-viewport]:origin-top",
  "**:data-[slot=navigation-menu-viewport]:rounded-xl",
  "**:data-[slot=navigation-menu-viewport]:w-(--reka-navigation-menu-viewport-width)",
  "**:data-[slot=navigation-menu-viewport]:transition-[width,height]",
  "**:data-[slot=navigation-menu-viewport]:duration-300",
  "**:data-[slot=navigation-menu-viewport]:data-[state=open]:animate-[docs-links-in_200ms_ease]",
  "**:data-[slot=navigation-menu-viewport]:data-[state=closed]:animate-[docs-links-out_200ms_ease]",
  "motion-reduce:**:data-[slot=navigation-menu-viewport]:transition-none",
  "motion-reduce:**:data-[slot=navigation-menu-viewport]:animate-none!",
];
</script>

<template>
  <NavigationMenu
    aria-label="Built with"
    class="z-20 w-fit max-w-full justify-start p-0!"
    :class="viewport"
  >
    <NavigationMenuList class="flex-wrap justify-start">
      <!-- Static, so Reka measures the arrow position from the bar and not from the item. -->
      <NavigationMenuItem v-for="{ library, links: items } in groups" :key="library" class="static">
        <!-- One link: go straight there, with no panel to open. -->
        <NavigationMenuLink
          v-if="items.length === 1"
          as-child
          class="gap-1.5" :class="[navigationMenuTriggerStyle(), pill]"
        >
          <a :href="items[0]!.url" target="_blank" rel="noreferrer">
            {{ library }} {{ items[0]!.name }}
            <ArrowUpRight class="size-3!" aria-hidden="true" />
          </a>
        </NavigationMenuLink>

        <template v-else>
          <NavigationMenuTrigger :class="pill">
            {{ library }}
            <span class="ms-1.5 tabular-nums opacity-60">{{ items.length }}</span>
          </NavigationMenuTrigger>

          <NavigationMenuContent
            class="absolute w-auto p-3 pr-3 ease-[ease] data-motion:duration-250 motion-reduce:animate-none!"
          >
            <ul
              class="grid gap-1"
              :class="
                items.length > 4
                  ? 'w-[min(30rem,calc(100vw-4.75rem))] md:grid-cols-2'
                  : 'w-[min(16rem,calc(100vw-4.75rem))]'
              "
            >
              <li v-for="link in items" :key="link.url">
                <NavigationMenuLink
                  as-child
                  class="group/link flex-row items-center justify-between gap-3 rounded-md px-3 py-2.5"
                >
                  <a :href="link.url" target="_blank" rel="noreferrer">
                    <span class="min-w-0 font-medium wrap-break-word">{{ link.name }}</span>
                    <ArrowUpRight
                      class="shrink-0 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </a>
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </template>
      </NavigationMenuItem>

      <!-- The arrow that slides under the open button. Hidden where the bar can wrap. -->
      <NavigationMenuIndicator
        class="
          absolute left-0 z-60 h-2.5 w-(--reka-navigation-menu-indicator-size) translate-x-(--reka-navigation-menu-indicator-position) transition-[width,translate] duration-250
          motion-reduce:animate-none! motion-reduce:transition-none max-sm:hidden [&>div]:top-[50%] [&>div]:size-3 [&>div]:border [&>div]:bg-popover [&>div]:shadow-none
        "
      />
    </NavigationMenuList>
  </NavigationMenu>
</template>

<style>
@keyframes docs-links-in {
  from {
    opacity: 0;
    transform: perspective(2000px) rotateX(-10deg) scale(0.9);
  }
}

@keyframes docs-links-out {
  to {
    opacity: 0;
    transform: perspective(2000px) rotateX(-10deg) scale(0.95);
  }
}
</style>
