<script setup lang="ts">
import { cn } from "cn";
import type { ControlValue, PreviewControl } from "~/lib/preview-controls";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PREVIEW_SLOT_TEXT_KEY } from "~/lib/preview-controls";

const props = defineProps<{
  control: PreviewControl;
  inputId: string;
  name: string;
}>();

const emit = defineEmits<{
  change: [value: ControlValue];
}>();
const fieldLabel = computed(() => (props.name === PREVIEW_SLOT_TEXT_KEY ? "text" : props.name));
const typeName = computed(() => {
  if (props.control.options)
    return "enum";
  if (typeof props.control.value === "boolean")
    return "boolean";
  if (typeof props.control.value === "number")
    return "number";
  return "string";
});

const controlTooltip = computed(() => `${fieldLabel.value} (${typeName.value})`);

function typedOption(raw: string): ControlValue {
  const match = Object.values(props.control.options ?? {}).find(option => String(option) === raw);
  if (match !== undefined)
    return match;
  if (typeof props.control.value === "number") {
    const next = Number(raw);
    return Number.isNaN(next) ? props.control.value : next;
  }
  if (typeof props.control.value === "boolean")
    return raw === "true";
  return raw;
}

function emitNumber(raw: string | number) {
  if (raw === "")
    return;
  const next = Number(raw);
  if (Number.isNaN(next))
    return;
  emit("change", next);
}

function emitClampedNumber(raw: string | number) {
  if (raw === "")
    return;
  emit("change", clampNumber(Number(raw)));
}

function decimalPlaces(value: number): number {
  if (!Number.isFinite(value))
    return 0;
  const [coefficient = "0", exponent = "0"] = value.toString().toLowerCase().split("e");
  const dot = coefficient.indexOf(".");
  const fractional = dot === -1 ? 0 : coefficient.length - dot - 1;
  const scaled = fractional - Number(exponent);
  return scaled > 0 ? scaled : 0;
}

function clampNumber(raw: number): number {
  if (Number.isNaN(raw))
    return typeof props.control.value === "number" ? props.control.value : 0;

  const min = props.control.min ?? raw;
  const max = props.control.max ?? raw;
  const step = props.control.step ?? 1;
  const clamped = Math.min(max, Math.max(min, raw));
  const snapped = Math.round((clamped - min) / step) * step + min;
  const precision = Math.max(decimalPlaces(min), decimalPlaces(step));
  const rounded = Number(snapped.toFixed(precision));
  return Math.min(max, Math.max(min, rounded));
}

function onSlider(value: number[] | undefined) {
  const next = value?.[0];
  emit("change", typeof next === "number" ? next : props.control.value);
}

const clampedNumberModel = computed({
  get: () => (typeof props.control.value === "number" ? props.control.value : 0),
  set: emitClampedNumber,
});

const numberModel = computed({
  get: () => (typeof props.control.value === "number" ? props.control.value : 0),
  set: emitNumber,
});

const selectModel = computed({
  get: () => String(props.control.value),
  set: (value: string) => emit("change", typedOption(value)),
});

/** Hide native stepper arrows on number fields in the customize panel. */
const numberInputClass
  = "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
</script>

<template>
  <div data-slot="control" class="flex items-center gap-2.5">
    <Tooltip>
      <TooltipTrigger as-child>
        <Label
          :for="inputId"
          class="block w-20 shrink-0 cursor-default truncate leading-[1.2] font-medium text-foreground/80"
        >
          {{ fieldLabel }}
        </Label>
      </TooltipTrigger>
      <TooltipContent side="top" align="start">
        {{ controlTooltip }}
      </TooltipContent>
    </Tooltip>

    <Select v-model="selectModel" v-if="control.options">
      <SelectTrigger :id="inputId" size="sm" class="h-8 min-w-0 flex-1">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" class="max-h-60">
        <SelectItem v-for="(option, label) in control.options" :key="label" :value="String(option)">
          {{ label }}
        </SelectItem>
      </SelectContent>
    </Select>

    <Switch
      v-else-if="typeof control.value === 'boolean'"
      :id="inputId"
      class="ml-auto"
      :model-value="control.value"
      :aria-label="fieldLabel"
      @update:model-value="(value) => emit('change', value === true)"
    />

    <div
      v-else-if="
        typeof control.value === 'number' && control.min !== undefined && control.max !== undefined
      "
      class="flex min-w-0 flex-1 items-center gap-2"
    >
      <Slider
        :model-value="[control.value]"
        :min="control.min"
        :max="control.max"
        :step="control.step ?? 1"
        class="min-w-0 flex-1"
        :aria-label="fieldLabel"
        @update:model-value="onSlider"
      />
      <Input
        v-model="clampedNumberModel"
        :id="inputId"
        type="number"
        :class="cn('h-8 w-13 px-2', numberInputClass)"
        :min="control.min"
        :max="control.max"
        :step="control.step ?? 1"
      />
    </div>

    <Input
      v-model="numberModel"
      v-else-if="typeof control.value === 'number'"
      :id="inputId"
      type="number"
      :class="cn('h-8 min-w-0 flex-1', numberInputClass)"
    />

    <Input
      v-else
      :id="inputId"
      type="text"
      class="h-8 min-w-0 flex-1 px-2"
      :model-value="String(control.value)"
      @update:model-value="(value) => emit('change', String(value))"
    />
  </div>
</template>
