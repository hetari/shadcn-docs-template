import type { ResolvedSourcesConfig, SourcesConfig } from "./types";
import { isAbsoluteConfigPath, normalizeConfigRoot } from "./config-root";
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

export class SourcesConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourcesConfigError";
  }
}

function assertRelativeConfigRoot(root: string, label: string): void {
  if (isAbsoluteConfigPath(root)) {
    throw new SourcesConfigError(`${label} must be relative to the app root`);
  }
}

export { normalizeConfigRoot };

function normalizeRootList(roots: string[], label: string): string[] {
  for (const root of roots)
    assertRelativeConfigRoot(root, label);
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
    "demoRoots",
  );
  const uiRoots = normalizeRootList(
    input?.uiRoots === undefined ? [...DEFAULT_UI_ROOTS] : [...input.uiRoots],
    "uiRoots",
  );
  const componentRoots = normalizeRootList(
    input?.componentRoots === undefined ? [] : [...input.componentRoots],
    "componentRoots",
  );
  const installRoots = normalizeRootList(
    input?.installRoots === undefined ? [...DEFAULT_INSTALL_ROOTS] : [...input.installRoots],
    "installRoots",
  );

  const display = resolveDisplay(input?.display);

  const specifiers = input?.specifiers === undefined
    ? { ...DEFAULT_SPECIFIERS }
    : { ...input.specifiers };

  const readableRoots = uniqueRoots([
    ...demoRoots,
    ...uiRoots,
    ...componentRoots,
    ...installRoots,
    IN_APP_COMPONENTS_DIR,
  ]);

  return {
    demoRoots,
    uiRoots,
    componentRoots,
    installRoots,
    display,
    specifiers,
    readableRoots,
  };
}
