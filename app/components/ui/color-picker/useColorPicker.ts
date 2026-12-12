import type { Color } from "reka-ui";
import type { MaybeRefOrGetter, Ref } from "vue";
import { colorToString, isValidColor, normalizeColor } from "reka-ui";
import { computed, ref, toValue, watch } from "vue";

export function formatColorPickerHex(color: Color, withAlpha: boolean): string {
  const raw = colorToString(color, "hex");
  if (!withAlpha) {
    return raw.length === 9 ? raw.slice(0, 7) : raw;
  }
  const alpha = color.alpha ?? 1;
  if (alpha >= 1) {
    return raw.length === 9 ? raw.slice(0, 7) : raw;
  }
  return raw.length === 9 ? raw : `${raw}${toHexAlphaByte(alpha)}`;
}

function toHexAlphaByte(alpha: number): string {
  const byte = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return byte.toString(16).padStart(2, "0");
}

export function useColorPickerModel(
  model: Ref<string | undefined>,
  defaultValue: string,
  withAlpha: MaybeRefOrGetter<boolean> = false,
) {
  const color = ref<Color>(normalizeColor(model.value ?? defaultValue));

  const hex = computed(() => formatColorPickerHex(color.value, toValue(withAlpha)));

  watch(model, (external) => {
    if (external === undefined || external === hex.value)
      return;
    if (!isColorValue(external))
      return;
    color.value = normalizeColor(external);
  });

  function commitColor(next: Color) {
    color.value = next;
    const nextHex = formatColorPickerHex(next, toValue(withAlpha));
    if (model.value !== nextHex)
      model.value = nextHex;
  }

  function commitHex(value: string) {
    if (!isColorValue(value))
      return;
    const normalized = normalizeColor(value);
    color.value = normalized;
    const nextHex = formatColorPickerHex(normalized, toValue(withAlpha));
    if (model.value !== nextHex)
      model.value = nextHex;
  }

  return { color, hex, commitColor, commitHex };
}

/** True when Reka UI can parse `value` (`#rgb`, `rgb()`, `hsl()`, or `hsb()`). */
export function isColorValue(value: string): boolean {
  return isValidColor(value);
}
