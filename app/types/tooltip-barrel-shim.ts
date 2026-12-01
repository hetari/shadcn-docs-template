import type { DefineComponent } from "vue";

type TooltipPart = DefineComponent<Record<string, unknown>>;

const shell = undefined as unknown as TooltipPart;

export const Tooltip = shell;
export const TooltipContent = shell;
export const TooltipProvider = shell;
export const TooltipTrigger = shell;
