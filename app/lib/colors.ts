import { z } from "zod";
import { HSL_RE, OKLCH_RE, RGB_RE } from "~/lib/regexp/colors";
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
            const rgb = c.rgb.replace(RGB_RE, "$1 $2 $3");

            return {
              ...c,
              name,
              id: `${name}-${c.scale}`,
              className: `${name}-${c.scale}`,
              var: `--color-${name}-${c.scale}`,
              rgb,
              hsl: c.hsl.replace(HSL_RE, "$1 $2 $3"),
              oklch: `oklch(${c.oklch.replace(OKLCH_RE, "$1 $2 $3")})`,
              foreground: getForegroundFromBackground(rgb),
            };
          }),
        };
      })
      .filter(Boolean),
  );

  return tailwindColors;
}

export type Color = ReturnType<typeof getColors>[number]["colors"][number];

function toLinear(number: number): number {
  const base = number / 255;
  return base <= 0.04045 ? base / 12.92 : ((base + 0.055) / 1.055) ** 2.4;
}

function getForegroundFromBackground(rgb: string) {
  const [r, g, b] = rgb.split(" ").map(Number);

  const luminance
    = 0.2126 * toLinear(r ?? 0) + 0.7152 * toLinear(g ?? 0) + 0.0722 * toLinear(b ?? 0);

  return luminance > 0.179 ? "#000" : "#fff";
}
