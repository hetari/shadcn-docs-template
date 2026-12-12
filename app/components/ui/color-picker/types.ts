import type { Color, PopoverContentProps, PopoverRootProps } from "reka-ui";
import type { HTMLAttributes } from "vue";

export type ColorPickerRootProps = PopoverRootProps & {
  /** Controlled hex color (`#rgb`, `#rrggbb`, or `#rrggbbaa`). */
  modelValue?: string;
  /** Initial color when uncontrolled, and the fallback for an invalid `modelValue`. */
  defaultValue?: string;
  /** Show the alpha channel slider and include alpha in the hex output. */
  withAlpha?: boolean;
  /** Turn off the trigger and every control in the panel. */
  disabled?: boolean;
  class?: HTMLAttributes["class"];
};

export type ColorPickerTriggerProps = {
  class?: HTMLAttributes["class"];
  /**
   * `default`: full-width outline button with swatch and hex.
   * `swatch`: compact square control.
   */
  variant?: "default" | "swatch";
  /** Accessible name. The current hex is added to it. */
  ariaLabel?: string;
};

export type ColorPickerSwatchProps = {
  /** CSS color string or a Reka UI `Color`. */
  color: string | Color;
  class?: HTMLAttributes["class"];
};

// `sticky` is left out: with it, `vue-tsc` in a Nuxt app types the component's props as `never`.
export type ColorPickerContentProps = Omit<PopoverContentProps, "sticky"> & {
  class?: HTMLAttributes["class"];
  /** Popover content alignment. */
  align?: "start" | "center" | "end";
  /** Distance in pixels from the trigger. */
  sideOffset?: number;
  /** Hide the header row (large swatch and hex summary). */
  hidePreview?: boolean;
  /** Hide the hex and H/S/L fields. */
  hideFields?: boolean;
};
