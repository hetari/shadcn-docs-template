<script setup lang="ts">
import type { HTMLAttributes, Ref } from "vue";
import { useEventListener, useMediaQuery, useVModel } from "@vueuse/core";
import { cn } from "cn";
import { TooltipProvider } from "reka-ui";
import { computed, ref } from "vue";
import { provideSidebarContext, SIDEBAR_COOKIE_MAX_AGE, SIDEBAR_COOKIE_NAME, SIDEBAR_KEYBOARD_SHORTCUT, SIDEBAR_MOBILE_BREAKPOINT, SIDEBAR_WIDTH, SIDEBAR_WIDTH_ICON } from "./utils";

const props = withDefaults(defineProps<{
  defaultOpen?: boolean;
  open?: boolean;
  class?: HTMLAttributes["class"];
}>(), {
  open: undefined,
});

const emits = defineEmits<{
  "update:open": [open: boolean];
}>();

const sidebarStateCookie = useCookie(SIDEBAR_COOKIE_NAME, {
  default: () => "true",
  path: "/",
  maxAge: SIDEBAR_COOKIE_MAX_AGE,
  sameSite: "lax",
});

const isMobile = useMediaQuery(`(max-width: ${SIDEBAR_MOBILE_BREAKPOINT - 1}px)`);
const openMobile = ref(false);

const resolvedDefaultOpen = computed(
  () => props.defaultOpen ?? sidebarStateCookie.value !== "false",
);

const open = useVModel(props, "open", emits, {
  defaultValue: resolvedDefaultOpen.value,
  passive: (props.open === undefined) as false,
}) as Ref<boolean>;

function setOpen(value: boolean) {
  open.value = value;
  sidebarStateCookie.value = String(value);
}

function setOpenMobile(value: boolean) {
  openMobile.value = value;
}

// Helper to toggle the sidebar.
function toggleSidebar() {
  return isMobile.value ? setOpenMobile(!openMobile.value) : setOpen(!open.value);
}

useEventListener("keydown", (event: KeyboardEvent) => {
  if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    toggleSidebar();
  }
});

// We add a state so that we can do data-state="expanded" or "collapsed".
// This makes it easier to style the sidebar with Tailwind classes.
const state = computed(() => open.value ? "expanded" : "collapsed");

provideSidebarContext({
  state,
  open,
  setOpen,
  isMobile,
  openMobile,
  setOpenMobile,
  toggleSidebar,
});
</script>

<template>
  <TooltipProvider :delay-duration="0">
    <div
      data-slot="sidebar-wrapper"
      :style="{
        '--sidebar-width': SIDEBAR_WIDTH,
        '--sidebar-width-icon': SIDEBAR_WIDTH_ICON,
      }"
      :class="cn('group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar', props.class)"
      v-bind="$attrs"
    >
      <slot />
    </div>
  </TooltipProvider>
</template>
