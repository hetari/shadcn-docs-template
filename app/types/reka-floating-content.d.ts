import type { DefineComponent } from "vue";

type RekaContentShell = DefineComponent<Record<string, unknown>>;

/** Loosen Reka floating primitives so shadcn-vue wrappers typecheck without editing `app/components/ui`. */
declare module "reka-ui" {
  export const TooltipRoot: RekaContentShell;
  export const TooltipTrigger: RekaContentShell;
  export const TooltipProvider: RekaContentShell;
  export const TooltipPortal: RekaContentShell;
  export const TooltipArrow: RekaContentShell;
  export const TooltipContent: RekaContentShell;
  export const PopoverContent: RekaContentShell;
  export const DropdownMenuContent: RekaContentShell;
  export const DropdownMenuSubContent: RekaContentShell;
}

type LooseShell = DefineComponent<Record<string, unknown>>;

declare module "@vue/runtime-core" {
  // eslint-disable-next-line ts/consistent-type-definitions -- interface augmentation; `type` breaks Vue exports
  export interface GlobalComponents {
    TooltipContent: LooseShell;
    PopoverContent: LooseShell;
    DropdownMenuContent: LooseShell;
    DropdownMenuSubContent: LooseShell;
  }
}
