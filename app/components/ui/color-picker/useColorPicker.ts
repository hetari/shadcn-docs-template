import type { Color } from "reka-ui";
import type { MaybeRefOrGetter, Ref } from "vue";
import { colorToString, isValidColor, normalizeColor } from "reka-ui";
import { computed, shallowRef, toValue, watch } from "vue";

/** `#rrggbb`, or `#rrggbbaa` when `withAlpha` is on and the color is not opaque. */
export function formatColorPickerHex(color: Color, withAlpha: boolean): string {
  const hex = colorToString(color, "hex");
  return withAlpha ? hex : hex.slice(0, 7);
}

export function useColorPickerModel(
  model: Ref<string | undefined>,
  defaultValue: string,
  withAlpha: MaybeRefOrGetter<boolean> = false,
) {
  // Reka throws on a string it cannot parse, such as "" from an empty form field.
  const start = [model.value ?? "", defaultValue].find(isValidColor) ?? "#000000";
  const color = shallowRef<Color>(normalizeColor(start));

  const hex = computed(() => formatColorPickerHex(color.value, toValue(withAlpha)));

  watch(model, (value) => {
    if (value && value !== hex.value && isValidColor(value))
      color.value = normalizeColor(value);
  });

  function commitColor(next: Color) {
    color.value = next;
    model.value = hex.value;
  }

  function commitHex(value: string) {
    if (isValidColor(value))
      commitColor(normalizeColor(value));
  }

  return { color, hex, commitColor, commitHex };
}
