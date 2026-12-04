<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { Check, Copy } from "@lucide/vue";
import { cn } from "cn";
import type { ButtonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const props = withDefaults(
  defineProps<{
    value?: string;
    class?: HTMLAttributes["class"];
    variant?: ButtonVariants["variant"];
    tooltip?: string;
  }>(),
  {
    value: "",
    variant: "ghost",
    tooltip: "Copy to Clipboard",
  },
);
const { value } = toRefs(props);

const { copy, copied } = useClipboard({ source: value });
const announcer = useAnnouncer();

function handleCopy() {
  copy();
  announcer.polite("Copied to clipboard");
}
</script>

<template>
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger as-child>
        <Button
          data-slot="copy-button"
          size="icon"
          :variant="variant"
          :class="
            cn(
              'absolute top-3 right-2 z-10 size-7 bg-code hover:opacity-100 focus-visible:opacity-100',
              props.class,
            )
          "
          v-bind="$attrs"
          @click="handleCopy"
        >
          <span class="sr-only">Copy</span>
          <Check v-if="copied" /><Copy v-else />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {{ copied ? "Copied" : tooltip }}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
