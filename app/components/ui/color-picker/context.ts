import type { Color } from "reka-ui";
import type { ComputedRef, InjectionKey, Ref } from "vue";

export type ColorPickerContext = {
  color: Ref<Color>;
  hex: ComputedRef<string>;
  withAlpha: Ref<boolean>;
  commitColor: (value: Color) => void;
  commitHex: (value: string) => void;
};

export const colorPickerContextKey: InjectionKey<ColorPickerContext> = Symbol("color-picker");
