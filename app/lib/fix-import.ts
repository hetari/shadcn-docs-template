import type { ResolvedSourcesConfig } from "~/lib/sources/types";
import { COMPONENT_IMPORT_REWRITE_RE } from "~/lib/regexp/fix-import";
import { DEFAULT_DISPLAY_COMPONENTS, DEFAULT_DISPLAY_UI } from "~/lib/sources/defaults";

export type FixImportDisplay = ResolvedSourcesConfig["display"];

const DEFAULT_DISPLAY: FixImportDisplay = {
  ui: DEFAULT_DISPLAY_UI,
  components: DEFAULT_DISPLAY_COMPONENTS,
};

function displayPrefix(value: string): string {
  if (!value)
    return value;
  return value.endsWith("/") ? value : `${value}/`;
}

export function fixImport(
  content: string,
  display: FixImportDisplay = DEFAULT_DISPLAY,
): string {
  return content.replace(
    COMPONENT_IMPORT_REWRITE_RE,
    (match, uiSegment: string | undefined) => {
      const isUiImport = uiSegment === "ui/" || match.endsWith("ui/");
      if (isUiImport) {
        if (!display.ui)
          return match;
        return displayPrefix(display.ui);
      }
      if (!display.components)
        return match;
      return displayPrefix(display.components);
    },
  );
}
