import type { ResolvedSourcesConfig } from "~/lib/sources/types";
import { DEFAULT_DISPLAY_COMPONENTS, DEFAULT_DISPLAY_UI } from "~/lib/sources/defaults";

export type FixImportDisplay = ResolvedSourcesConfig["display"];

const DEFAULT_DISPLAY: FixImportDisplay = {
  ui: DEFAULT_DISPLAY_UI,
  components: DEFAULT_DISPLAY_COMPONENTS,
};

export function fixImport(
  content: string,
  display: FixImportDisplay = DEFAULT_DISPLAY,
): string {
  let result = content;
  if (display.ui) {
    result = result.replaceAll("@/components/ui/", display.ui);
  }
  if (display.components) {
    result = result.replaceAll("@/components/", display.components);
  }
  return result;
}
