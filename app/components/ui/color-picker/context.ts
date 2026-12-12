import type { Color } from "reka-ui";
import type { ComputedRef, Ref } from "vue";
import { createContext } from "reka-ui";

export type ColorPickerContext = {
  color: Ref<Color>;
  hex: ComputedRef<string>;
  withAlpha: Ref<boolean>;
  disabled: Ref<boolean>;
  commitColor: (value: Color) => void;
  commitHex: (value: string) => void;
};

export const [injectColorPickerContext, provideColorPickerContext]
  = createContext<ColorPickerContext>("ColorPicker");
