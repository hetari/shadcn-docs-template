<script setup lang="ts">
import { ChevronsUpDown, RotateCcw } from "@lucide/vue";
import type { ControlValue, PreviewControls } from "~/lib/preview-controls";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { controlRows, isGroupedControls } from "~/lib/preview-controls";

const props = defineProps<{
  controls: PreviewControls;
  panelId: string;
  showReset?: boolean;
}>();

const emit = defineEmits<{
  change: [key: string, value: ControlValue, group?: string];
  reset: [];
}>();

const showToolbar = computed(() => Boolean(props.showReset));

const sections = computed(() => {
  if (!isGroupedControls(props.controls)) {
    return [{ key: "flat", name: "", grouped: false, rows: controlRows(props.controls) }];
  }
  return Object.entries(props.controls).map(([name, group]) => ({
    key: name,
    name,
    grouped: true,
    rows: controlRows(group),
  }));
});
</script>

<template>
  <div
    data-slot="controls-panel"
    class="flex size-full min-h-0 flex-col overflow-hidden rounded-md bg-accent"
  >
    <DocsScrollArea
      type="auto"
      class="size-full max-h-full min-h-0"
      viewport-class="max-h-[inherit] min-h-0 scroll-fade [--scroll-fade-reveal:0.75rem]"
    >
      <div class="flex flex-col">
        <div
          v-if="showToolbar"
          class="flex justify-end gap-0.5 border-b border-border/50 p-1"
        >
          <Tooltip v-if="showReset">
            <TooltipTrigger as-child>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                class="size-7 bg-transparent"
                aria-label="Reset controls"
                @click="emit('reset')"
              >
                <RotateCcw class="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reset to defaults</TooltipContent>
          </Tooltip>
        </div>

        <TooltipProvider>
          <div class="flex flex-col p-1.5">
            <template v-for="section in sections" :key="section.key">
              <Collapsible v-if="section.grouped" default-open class="flex flex-col not-first:pt-1">
                <CollapsibleTrigger
                  class="
                    flex w-full cursor-pointer items-center justify-between gap-2 rounded-md p-1.5 text-sm font-medium text-foreground/80 outline-none focus-visible:ring-2
                    focus-visible:ring-ring/50
                  "
                >
                  <span class="truncate leading-[1.2]">{{ section.name }}</span>
                  <ChevronsUpDown class="size-3.5 shrink-0 text-muted-foreground" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div class="pt-1">
                    <div
                      class="flex flex-col space-y-2 rounded-[7px] bg-background py-1.5 pr-1.5 pl-2"
                    >
                      <PreviewControlFields
                        :rows="section.rows"
                        :panel-id="panelId"
                        :group="section.name"
                        @change="(key, value, group) => emit('change', key, value, group)"
                      />
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              <div v-else class="flex flex-col rounded-[7px] bg-background py-1.75 pr-1.5 pl-2">
                <PreviewControlFields
                  separated
                  :rows="section.rows"
                  :panel-id="panelId"
                  @change="(key, value) => emit('change', key, value)"
                />
              </div>
            </template>
          </div>
        </TooltipProvider>
      </div>
    </DocsScrollArea>
  </div>
</template>
