import type {
  DropdownMenuContentEmits,
  DropdownMenuContentProps,
  DropdownMenuSubContentEmits,
  DropdownMenuSubContentProps,
  PopoverContentEmits,
  PopoverContentProps,
  TooltipArrowProps,
  TooltipContentEmits,
  TooltipContentProps,
  TooltipPortalProps,
  TooltipProviderProps,
  TooltipRootEmits,
  TooltipRootProps,
  TooltipTriggerProps,
} from "reka-ui";
import type { DefineComponent, EmitsOptions, HTMLAttributes } from "vue";

type RekaPrimitiveComponent<Props, Emits extends EmitsOptions = {}> = DefineComponent<
  Props & Record<string, unknown>,
  {},
  {},
  {},
  {},
  {},
  {},
  Emits
>;

type RekaTooltipRoot = RekaPrimitiveComponent<TooltipRootProps, TooltipRootEmits>;
type RekaTooltipTrigger = RekaPrimitiveComponent<TooltipTriggerProps>;
type RekaTooltipProvider = RekaPrimitiveComponent<TooltipProviderProps>;
type RekaTooltipPortal = RekaPrimitiveComponent<TooltipPortalProps>;
type RekaTooltipArrow = RekaPrimitiveComponent<TooltipArrowProps>;
type RekaTooltipContent = RekaPrimitiveComponent<TooltipContentProps, TooltipContentEmits>;
type ShadcnFloatingClass = { class?: HTMLAttributes["class"] };

type RekaPopoverContent = RekaPrimitiveComponent<
  PopoverContentProps & ShadcnFloatingClass,
  PopoverContentEmits
>;
type RekaDropdownMenuContent = RekaPrimitiveComponent<
  DropdownMenuContentProps & ShadcnFloatingClass,
  DropdownMenuContentEmits
>;
type RekaDropdownMenuSubContent = RekaPrimitiveComponent<
  DropdownMenuSubContentProps & ShadcnFloatingClass,
  DropdownMenuSubContentEmits
>;
type RekaShadcnTooltipContent = RekaPrimitiveComponent<
  TooltipContentProps & ShadcnFloatingClass,
  TooltipContentEmits
>;

/**
 * vue-tsc resolves upstream Reka floating SFC exports as `never` without
 * augmentation. Re-declare only the primitives shadcn-vue wraps, anchored to
 * each public props/emits pair from `reka-ui`.
 */
declare module "reka-ui" {
  export const TooltipRoot: RekaTooltipRoot;
  export const TooltipTrigger: RekaTooltipTrigger;
  export const TooltipProvider: RekaTooltipProvider;
  export const TooltipPortal: RekaTooltipPortal;
  export const TooltipArrow: RekaTooltipArrow;
  export const TooltipContent: RekaTooltipContent;
  export const PopoverContent: RekaPopoverContent;
  export const DropdownMenuContent: RekaDropdownMenuContent;
  export const DropdownMenuSubContent: RekaDropdownMenuSubContent;
}

declare module "@vue/runtime-core" {
  export interface GlobalComponents {
    TooltipContent: RekaShadcnTooltipContent;
    PopoverContent: RekaPopoverContent;
    DropdownMenuContent: RekaDropdownMenuContent;
    DropdownMenuSubContent: RekaDropdownMenuSubContent;
  }
}
