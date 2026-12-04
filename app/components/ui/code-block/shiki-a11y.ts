/** GitHub Shiki grays that fail WCAG AA on code block backgrounds (~surface / ~input/30). */
const LOW_CONTRAST_ON_LIGHT: Record<string, string> = {
  "#6a737d": "#57606a",
  "#6e7781": "#57606a",
};

const LOW_CONTRAST_ON_DARK: Record<string, string> = {
  "#6a737d": "#9198a1",
  "#6e7781": "#9198a1",
};

export function accessibleShikiTokenStyle(
  htmlStyle?: Record<string, string>,
): Record<string, string> | undefined {
  if (!htmlStyle)
    return htmlStyle;

  const light = htmlStyle["--shiki-light"];
  const dark = htmlStyle["--shiki-dark"];
  const lightFix = light ? LOW_CONTRAST_ON_LIGHT[light.toLowerCase()] : undefined;
  const darkFix = dark ? LOW_CONTRAST_ON_DARK[dark.toLowerCase()] : undefined;

  if (!lightFix && !darkFix)
    return htmlStyle;

  return {
    ...htmlStyle,
    ...(lightFix ? { "--shiki-light": lightFix } : {}),
    ...(darkFix ? { "--shiki-dark": darkFix } : {}),
  };
}
