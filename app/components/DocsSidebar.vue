<script setup lang="ts">
const { path } = toRefs(useRoute());

const groups = await useNavGroups();
</script>

<template>
  <Sidebar
    class="sticky top-[calc(var(--header-height)+1px)] z-30 hidden h-[calc(100svh-var(--footer-height)-4rem)] bg-transparent lg:flex"
    collapsible="none"
  >
    <SidebarContent class="no-scrollbar overflow-x-hidden px-2">
      <div
        class="sticky -top-1 z-10 h-8 shrink-0 bg-linear-to-b from-background via-background/80 to-background/50 blur-xs"
      />

      <SidebarGroup v-for="group in groups" :key="group.title">
        <SidebarGroupLabel class="flex items-center gap-2 font-medium text-muted-foreground">
          <LucideIcon v-if="group.icon" :name="group.icon" class="me-2 size-4 shrink-0" />
          {{ group.title }}
          <NavBadge :item="group" />
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-0.5">
            <SidebarMenuItem v-for="item in group.items" :key="item.path">
              <SidebarMenuButton
                as-child
                :is-active="item.path === path"
                class="
                  relative h-7.5 w-fit overflow-visible border border-transparent text-[0.8rem] font-medium after:absolute after:inset-x-0 after:-inset-y-1 after:z-0
                  after:rounded-md data-[active=true]:bg-accent 3xl:fixed:w-full 3xl:fixed:max-w-48
                "
              >
                <NuxtLink :to="item.path">
                  <span class="absolute inset-0 flex w-(--sidebar-width) bg-transparent" />
                  <LucideIcon
                    v-if="item.navigation?.icon"
                    :name="item.navigation.icon"
                    class="mr-2 size-4 shrink-0"
                  />
                  {{ item.title }}
                  <NavBadge :item="item" class="ms-auto" />
                </NuxtLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      <div
        class="sticky -bottom-1 z-10 h-16 shrink-0 bg-linear-to-t from-background via-background/80 to-background/50 blur-xs"
      />
    </SidebarContent>
  </Sidebar>
</template>

<style scoped>
:deep([data-sidebar="menu-button"][data-active="true"]),
[data-sidebar="menu-button"][data-active="true"] {
  border-color: var(--accent);
}
</style>
