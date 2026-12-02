import { CONFIG_ROOT_BACKSLASH_RE } from "~/lib/regexp/path";
import type { ResolvedSourcesConfig, SourcesConfig } from "./types";
import {
  DEFAULT_DEMO_ROOTS,
  DEFAULT_DISPLAY_COMPONENTS,
  DEFAULT_DISPLAY_UI,
  DEFAULT_INSTALL_ROOTS,
  DEFAULT_SPECIFIERS,
  DEFAULT_UI_ROOTS,
  IN_APP_COMPONENTS_DIR,
} from "./defaults";

function uniqueRoots(roots: string[]): string[] {
  return [...new Set(roots)];
}

export function normalizeConfigRoot(root: string): string {
  let normalized = root.replace(CONFIG_ROOT_BACKSLASH_RE, "/");
  if (normalized.startsWith("./"))
    normalized = normalized.slice(2);
  while (normalized.endsWith("/"))
    normalized = normalized.slice(0, -1);
  return normalized;
}

function normalizeRootList(roots: string[]): string[] {
  return roots.map(normalizeConfigRoot);
}

function resolveDisplay(
  input?: SourcesConfig["display"],
): ResolvedSourcesConfig["display"] {
  if (input === undefined) {
    return {
      ui: DEFAULT_DISPLAY_UI,
      components: DEFAULT_DISPLAY_COMPONENTS,
    };
  }
  if (Object.keys(input).length === 0) {
    return { ui: "", components: "" };
  }
  return {
    ui: "ui" in input ? (input.ui ?? "") : DEFAULT_DISPLAY_UI,
    components: "components" in input
      ? (input.components ?? "")
      : DEFAULT_DISPLAY_COMPONENTS,
  };
}

export function resolveSourcesConfig(input?: SourcesConfig): ResolvedSourcesConfig {
  const demoRoots = normalizeRootList(
    input?.demoRoots === undefined ? [...DEFAULT_DEMO_ROOTS] : [...input.demoRoots],
  );
  const uiRoots = normalizeRootList(
    input?.uiRoots === undefined ? [...DEFAULT_UI_ROOTS] : [...input.uiRoots],
  );
  const installRoots = normalizeRootList(
    input?.installRoots === undefined ? [...DEFAULT_INSTALL_ROOTS] : [...input.installRoots],
  );

  const display = resolveDisplay(input?.display);

  const specifiers = input?.specifiers === undefined
    ? { ...DEFAULT_SPECIFIERS }
    : { ...input.specifiers };

  const readableRoots = uniqueRoots([
    ...demoRoots,
    ...uiRoots,
    ...installRoots,
    IN_APP_COMPONENTS_DIR,
  ]);

  return {
    demoRoots,
    uiRoots,
    installRoots,
    display,
    specifiers,
    readableRoots,
  };
}
