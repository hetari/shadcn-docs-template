import { parse as parseSfc } from "@vue/compiler-sfc";
import {
  importModuleSpecifier,
  RELATIVE_TYPE_IMPORT_FROM_RE,
  VARIANT_IMPORT_RE,
  VUE_FILE_TO_INDEX_RE,
} from "~~/shared/regexp/preview/imports";
import { resolveRelativeImportPath } from "~~/shared/utils/resolve-relative";

import type { FlatControls } from "~/lib/preview-controls";
import type { ControlValue } from "~/lib/preview-controls-model";
import { inferControlsFromSource, withControlValues } from "~/lib/preview-controls";
import { bundlePreviewTypeSources } from "~/lib/preview-type-sources";

type RawLoaders = Record<string, (() => Promise<unknown>) | undefined>;

function setupScript(source: string): string {
  const { descriptor } = parseSfc(source);
  return descriptor.scriptSetup?.content || descriptor.script?.content || "";
}

/** Source of the `cva` variants file next to a component, when it has one. */
async function loadCvaSource(vuePath: string, source: string, rawTs: RawLoaders): Promise<string> {
  const match = source.match(VARIANT_IMPORT_RE);
  const specifier = match ? importModuleSpecifier(match, 1) : undefined;
  if (specifier?.startsWith(".")) {
    const resolved = resolveRelativeImportPath(vuePath, specifier);
    const hit = [resolved, `${resolved}.ts`, `${resolved}/index.ts`].find(
      candidate => rawTs[candidate],
    );
    if (hit)
      return (await rawTs[hit]!()) as string;
  }

  const sibling = vuePath.replace(VUE_FILE_TO_INDEX_RE, "/index.ts");
  return rawTs[sibling] ? ((await rawTs[sibling]!()) as string) : "";
}

/** Type sources the demo imports with relative `import type`, for prop inference. */
async function loadImportedTypeSources(
  vuePath: string,
  source: string,
  rawTs: RawLoaders,
): Promise<string> {
  const loadResolved = async (resolvedPath: string) => {
    const loader = rawTs[resolvedPath];
    return loader ? ((await loader()) as string) : undefined;
  };

  const chunks = await Promise.all(
    Array.from(setupScript(source).matchAll(RELATIVE_TYPE_IMPORT_FROM_RE), async (match) => {
      const specifier = importModuleSpecifier(match, 1);
      if (!specifier)
        return "";
      return await bundlePreviewTypeSources(
        resolveRelativeImportPath(vuePath, specifier),
        loadResolved,
      );
    }),
  );
  return chunks.filter(Boolean).join("\n");
}

export type DiscoveryResult
  = | { status: "found"; controls: FlatControls }
  /** `no-source`: the demo has no raw `.vue` loader. `no-props`: the source declares nothing controllable. `failed`: reading or parsing threw. */
    | { status: "none"; reason: "no-source" | "no-props" | "failed"; error?: unknown };

/**
 * Read a demo's source (and the cva/type sources it imports) and report its controls,
 * or why there are none. Pure apart from calling the given loaders, so tests pass plain maps.
 */
export async function discoverControls(
  path: string | null,
  loaders: { rawVue: RawLoaders; rawTs: RawLoaders },
  values?: Record<string, ControlValue>,
): Promise<DiscoveryResult> {
  const load = path ? loaders.rawVue[path] : undefined;
  if (!path || !load)
    return { status: "none", reason: "no-source" };
  try {
    const source = (await load()) as string;
    const cva = await loadCvaSource(path, source, loaders.rawTs);
    const types = await loadImportedTypeSources(path, source, loaders.rawTs);
    const flat = inferControlsFromSource(source, cva, types);
    if (Object.keys(flat).length === 0)
      return { status: "none", reason: "no-props" };
    return { status: "found", controls: values ? withControlValues(flat, values) : flat };
  }
  catch (error) {
    return { status: "none", reason: "failed", error };
  }
}
