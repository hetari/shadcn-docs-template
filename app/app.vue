<script setup lang="ts">
import { ConfigProvider, TooltipProvider } from "reka-ui";
import { Toaster } from "@/components/ui/sonner";

useHead({
  htmlAttrs: {
    lang: "en",
  },
});
const colorMode = useColorMode();
</script>

<template>
  <NuxtAnnouncer />
  <NuxtRouteAnnouncer />
  <SiteBody>
    <ConfigProvider>
      <TooltipProvider>
        <NuxtLayout>
          <NuxtPage />
        </NuxtLayout>
      </TooltipProvider>
    </ConfigProvider>

    <ClientOnly>
      <Toaster class="pointer-events-auto" :theme="colorMode.preference as any || 'system'" position="top-center" />
    </ClientOnly>
  </SiteBody>
</template>
