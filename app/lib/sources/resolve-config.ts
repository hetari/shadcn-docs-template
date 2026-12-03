import { isAbsolute } from "node:path";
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

export class SourcesConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourcesConfigError";
  }
}

function assertRelativeConfigRoot(root: string, label: string): void {
  const unix = root.replace(CONFIG_ROOT_BACKSLASH_RE, "/");
  if (isAbsolute(unix)) {
    throw new SourcesConfigError(`${label} must be relative to the app root`);
  }
}

export function normalizeConfigRoot(root: string): string {
  let normalized = root.replace(CONFIG_ROOT_BACKSLASH_RE, "/");
  if (normalized.startsWith("./"))
    normalized = normalized.slice(2);
  while (normalized.endsWith("/"))
    normalized = normalized.slice(0, -1);
  return normalized;
}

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
