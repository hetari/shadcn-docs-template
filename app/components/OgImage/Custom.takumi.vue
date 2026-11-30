<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
  }>(),
  {
    title: "shadcn-docs-template",
    description: "Documentation template for Nuxt",
  },
);
</script>

<template>
  <div class="flex size-full bg-black font-[Geist] text-white">
    <div class="absolute inset-y-0 left-16 flex w-px border-l border-dashed border-stone-600" />
    <div class="absolute inset-y-0 right-16 flex w-px border-l border-dashed border-stone-600" />
    <div class="absolute inset-x-0 top-16 flex h-px border-t border-solid border-stone-600" />
    <div class="absolute inset-x-0 bottom-16 flex h-px border-t border-solid border-stone-600" />
    <div class="absolute right-24 bottom-24 flex flex-row text-white">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        width="48"
        height="48"
        style="color: #41B883"
      >
        <rect width="256" height="256" fill="none" />
        <line
          x1="208"
          y1="128"
          x2="128"
          y2="208"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="32"
        />
        <line
          x1="192"
          y1="40"
          x2="40"
          y2="192"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="32"
        />
      </svg>
    </div>
    <div class="absolute inset-32 flex w-4xl flex-col justify-center">
      <div
        v-if="title.length > 20"
        class="flex grow flex-col justify-center text-[64px] leading-[1.1] font-semibold tracking-[-0.04em] text-balance"
      >
        {{ title }}
      </div>
      <div
        v-else
        class="flex grow flex-col justify-center text-[80px] leading-[1.1] font-semibold tracking-[-0.04em] text-balance"
      >
        {{ title }}
      </div>
      <div
        class="grow text-[40px] leading-normal font-normal text-balance text-stone-400"
      >
        {{ description }}
      </div>
    </div>
  </div>
</template>
