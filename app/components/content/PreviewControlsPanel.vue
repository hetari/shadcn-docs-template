<script setup lang="ts">
import { ChevronsUpDown } from "@lucide/vue";
import type { ControlValue, PreviewControls } from "~/lib/preview-controls";

import { TooltipProvider } from "@/components/ui/tooltip";
import { isGroupedControls } from "~/lib/preview-controls";

const props = defineProps<{
  controls: PreviewControls;
  panelId: string;
  source?: string;
  showCopy?: boolean;
}>();

const emit = defineEmits<{
  change: [key: string, value: ControlValue, group?: string];
}>();

const groupedControls = computed(() => (isGroupedControls(props.controls) ? props.controls : null));
const flatControls = computed(() => (isGroupedControls(props.controls) ? null : props.controls));
</script>

<template>
  <div
    data-slot="controls-panel"
    class="flex size-full min-h-0 flex-col overflow-hidden rounded-md bg-accent"
  >
    <div
      v-if="showCopy && source"
      class="flex shrink-0 justify-end border-b border-border/50 p-1"
    >
      <CopyButton
        :value="source"
        tooltip="Copy component with current props"
        variant="ghost"
        class="static top-auto right-auto size-7 bg-transparent"
      />
    </div>
    <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
      <TooltipProvider>
        <DocsScrollArea
          type="auto"
          class="h-full max-h-full min-h-0 flex-1 basis-0"
          viewport-class="max-h-[inherit] min-h-0 scroll-fade [--scroll-fade-reveal:0.75rem]"
        >
          <div class="flex flex-col p-1.5">
            <template v-if="groupedControls">
              <Collapsible
                v-for="(group, groupName) in groupedControls"
                :key="groupName"
                default-open
                class="flex flex-col not-first:pt-1"
              >
                <CollapsibleTrigger
                  class="
                    flex w-full cursor-pointer items-center justify-between gap-2 rounded-md p-1.5 text-sm font-medium text-foreground/80 outline-none focus-visible:ring-2
                    focus-visible:ring-ring/50
                  "
                >
                  <span class="truncate leading-[1.2]">{{ groupName }}</span>
                  <ChevronsUpDown class="size-3.5 shrink-0 text-muted-foreground" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div class="pt-1">
                    <div class="flex flex-col gap-2 rounded-[7px] bg-background py-[7px] pr-1.5 pl-2">
                      <PreviewControlInput
                        v-for="(control, key) in group"
                        :key="key"
                        :control
                        :name="String(key)"
                        :input-id="`${panelId}-${groupName}-${key}`"
                        @change="(value) => emit('change', String(key), value, String(groupName))"
                      />
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </template>

            <div
              v-else-if="flatControls"
              class="flex flex-col gap-2 rounded-[7px] bg-background py-[7px] pr-1.5 pl-2"
            >
              <PreviewControlInput
                v-for="(control, key) in flatControls"
                :key="key"
                :control
                :name="String(key)"
                :input-id="`${panelId}-${key}`"
                @change="(value) => emit('change', String(key), value)"
              />
            </div>
          </div>
        </DocsScrollArea>
      </TooltipProvider>
    </div>
  </div>
</template>
