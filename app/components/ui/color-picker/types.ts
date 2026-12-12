import type { Color, PopoverRootProps } from "reka-ui";
import type { HTMLAttributes } from "vue";

export type ColorPickerRootProps = PopoverRootProps & {
  /** Controlled hex color (`#rgb`, `#rrggbb`, or `#rrggbbaa`). */
  modelValue?: string;
  /** Initial color when uncontrolled. */
  defaultValue?: string;
  /** Show the alpha channel slider and include alpha in the hex output. */
  withAlpha?: boolean;
  class?: HTMLAttributes["class"];
};

export type ColorPickerTriggerProps = {
  class?: HTMLAttributes["class"];
  /** Hide the hex label on the trigger (swatch only). */
  hideLabel?: boolean;
  /**
   * `default` — full-width outline button with swatch and hex.
   * `swatch` — compact square control (implies `hideLabel`).
   */
  variant?: "default" | "swatch";
  /** Accessible name when the hex label is hidden. */
  ariaLabel?: string;
};

export type ColorPickerSwatchProps = {
  /** CSS color string or a Reka UI `Color`. */
  color: string | Color;
  class?: HTMLAttributes["class"];
};

export type ColorPickerContentProps = {
  class?: HTMLAttributes["class"];
  /** Popover content alignment. */
  align?: "start" | "center" | "end";
  sideOffset?: number;
  /** Hide the header row (large swatch and hex summary). */
  hidePreview?: boolean;
  /** Hide hex and H/S/L text fields at the bottom. */
  hideFields?: boolean;
};
