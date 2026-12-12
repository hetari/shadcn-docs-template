import { parseColor } from "reka-ui";
import { z } from "zod";

import { colors } from "./registry-colors";

const colorSchema = z.object({
  name: z.string(),
  id: z.string(),
  scale: z.number(),
  className: z.string(),
  hex: z.string(),
  rgb: z.string(),
  hsl: z.string(),
  oklch: z.string(),
  foreground: z.string(),
  var: z.string(),
});

const colorPaletteSchema = z.object({
  name: z.string(),
  colors: z.array(colorSchema),
});

export type ColorPalette = z.infer<typeof colorPaletteSchema>;

export function getColorFormat(color: Color) {
  return {
    className: `bg-${color.name}-100`,
    hex: color.hex,
    rgb: color.rgb,
    hsl: color.hsl,
    oklch: color.oklch,
    var: `--color-${color.name}-${color.scale}`,
  };
}

export type ColorFormat = keyof ReturnType<typeof getColorFormat>;

export function getColors() {
  const tailwindColors = colorPaletteSchema.array().parse(
    Object.entries(colors)
      .map(([name, color]) => {
        if (!Array.isArray(color)) {
          return null;
        }

        return {
          name,
          colors: color.map((c) => {
            const rgb = colorFunctionChannels(c.rgb, "rgb(");

            return {
              ...c,
              name,
              id: `${name}-${c.scale}`,
              className: `${name}-${c.scale}`,
              var: `--color-${name}-${c.scale}`,
              rgb,
              hsl: colorFunctionChannels(c.hsl, "hsl("),
              oklch: `oklch(${colorFunctionChannels(c.oklch, "oklch(")})`,
              foreground: getForegroundFromBackground(c.rgb, rgb),
            };
          }),
        };
      })
      .filter(Boolean),
  );

  return tailwindColors;
}

export type Color = ReturnType<typeof getColors>[number]["colors"][number];

function colorFunctionChannels(value: string, prefix: "rgb(" | "hsl(" | "oklch("): string {
  if (!value.startsWith(prefix) || !value.endsWith(")"))
    return value;
  return value
    .slice(prefix.length, -1)
    .split(",")
    .map(part => part.trim())
    .join(" ");
}

function toLinear(number: number): number {
  const base = number / 255;
  return base <= 0.04045 ? base / 12.92 : ((base + 0.055) / 1.055) ** 2.4;
}

function rgbChannelNumbers(source: string, display: string): [number, number, number] {
  try {
    const color = parseColor(source);
    if (color.space === "rgb")
      return [color.r, color.g, color.b];
  }
  catch {
    // Fall back to the space-separated channels when a palette value is not rgb().
  }

  const [r, g, b] = display.split(" ").map(Number);
  return [r ?? 0, g ?? 0, b ?? 0];
}

function getForegroundFromBackground(source: string, display: string) {
  const [r, g, b] = rgbChannelNumbers(source, display);

  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return luminance > 0.179 ? "#000" : "#fff";
}
