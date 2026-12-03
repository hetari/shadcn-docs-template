import type {
  TooltipContentEmits,
  TooltipContentProps,
  TooltipProviderProps,
  TooltipRootEmits,
  TooltipRootProps,
  TooltipTriggerProps,
} from "reka-ui";
import type { DefineComponent, EmitsOptions, HTMLAttributes } from "vue";

type ShadcnTooltipContentProps = TooltipContentProps & { class?: HTMLAttributes["class"] };

type ShadcnTooltipPrimitive<Props, Emits extends EmitsOptions = {}> = DefineComponent<
  Props & Record<string, unknown>,
  {},
  {},
  {},
  {},
  {},
  {},
  Emits
>;

const componentPlaceholder = undefined as unknown as DefineComponent;

export const Tooltip = componentPlaceholder as unknown as ShadcnTooltipPrimitive<
  TooltipRootProps,
  TooltipRootEmits
>;
export const TooltipContent = componentPlaceholder as unknown as ShadcnTooltipPrimitive<
  ShadcnTooltipContentProps,
  TooltipContentEmits
>;
export const TooltipProvider = componentPlaceholder as unknown as ShadcnTooltipPrimitive<
  TooltipProviderProps
>;
export const TooltipTrigger = componentPlaceholder as unknown as ShadcnTooltipPrimitive<
  TooltipTriggerProps
>;
