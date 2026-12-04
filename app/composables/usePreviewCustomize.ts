import type { Component } from "vue";
import { parse as parseSfc } from "@vue/compiler-sfc";
import { useToggle } from "@vueuse/core";

import type {
  ControlValue,
  FlatControls,
  GroupedControls,
  PreviewControls,
} from "~/lib/preview-controls";
import type { LiveNode } from "~/lib/preview-template";
import {
  previewRawTs,
  previewRawVue,
  previewVueLoaders,
  resolvedSourcesConfig,
} from "~/generated/preview-globs";
import {
  controlsToProps,
  demoNameToComponentName,
  inferControlsFromSource,
  isGroupedControls,
  isPreviewControl,
  literalPropDefaults,
  PREVIEW_SLOT_TEXT_KEY,
  withControlValues,
} from "~/lib/preview-controls";
import {
  canFormatPreviewCopy,
  collectPreviewTemplate,
  createLivePreview,
  formatPreviewSource,
  seedGroupText,
} from "~/lib/preview-template";
import {
  DEFAULT_IMPORT_RE,
  EXPORT_STAR_FROM_RE,
  IMPORT_AS_RE,
  importModuleSpecifier,
  KEBAB_PROP_SEGMENT_RE,
  LOCAL_EXPORT_RE,
  MIXED_IMPORT_RE,
  NAMED_IMPORT_RE,
  REEXPORT_FROM_RE,
  RELATIVE_TYPE_IMPORT_FROM_RE,
  TYPE_IMPORT_SEGMENT_RE,
  TYPE_ONLY_IMPORT_LINE_RE,
  VARIANT_IMPORT_RE,
  VUE_EXTENSION_RE,
  VUE_FILE_TO_INDEX_RE,
} from "~/lib/regexp/preview-customize";
import { LUCIDE_PASCAL_SEGMENT_RE } from "~/lib/regexp/ui";
import { appPathToPreviewGlobKey } from "~/lib/sources/lookup";
import { isDemoGlobKey, isUiGlobKey } from "~/lib/sources/path-kind";
import { resolveSpecifierModulePath } from "~/lib/sources/resolve-specifier";

type VueModule = { default: Component };

const rawComponents = previewRawVue;

const vueComponents = previewVueLoaders as Record<string, () => Promise<VueModule>>;

const rawIndexes = previewRawTs;

const PREVIEW_DATA_KEY_SEP = "::";
const UNRESOLVED_COMPONENT_IMPORT = "\0preview-import-unresolved";

function componentFolderName(name: string): string {
  return name.replace(LUCIDE_PASCAL_SEGMENT_RE, "$1-$2").toLowerCase();
}

function findComponentPath(name: string): string | null {
  const keys = Object.keys(rawComponents);
  const keySet = new Set(keys);
  const nameL = name.toLowerCase();
  const folder = componentFolderName(name);
  const roots = [...resolvedSourcesConfig.uiRoots, ...resolvedSourcesConfig.componentRoots];
  for (const root of roots) {
    for (const appPath of [
      `${root}/${folder}/${name}.vue`,
      `${root}/${nameL}/${name}.vue`,
      `${root}/${folder}/index.vue`,
      `${root}/${name}.vue`,
    ]) {
      const key = appPathToPreviewGlobKey(appPath);
      if (keySet.has(key))
        return key;
    }
  }

  // `GitHubStars` kebab-cases to `git-hub-stars`, but the file lives in `github-stars/`.
  const suffix = `/${name}.vue`;
  for (const root of roots) {
    const prefix = `${appPathToPreviewGlobKey(root)}/`;
    const matches = keys.filter(key => key.startsWith(prefix) && key.endsWith(suffix));
    if (matches.length === 1)
      return matches[0] ?? null;
    if (matches.length > 1)
      return matches.sort((a, b) => a.length - b.length)[0] ?? null;
  }
  return null;
}

function resolveRelative(fromFile: string, specifier: string): string {
  const parts = fromFile.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (part === "..")
      parts.pop();
    else if (part !== ".")
      parts.push(part);
  }
  return parts.join("/");
}

function kebabToPascal(value: string): string {
  return value
    .split("-")
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function modulePathFromSpecifier(fromFile: string, specifier: string): string | null {
  if (specifier.startsWith("."))
    return resolveRelative(fromFile, specifier);

  return resolveSpecifierModulePath(specifier, resolvedSourcesConfig.specifiers);
}

function rawVueFile(modulePath: string): string | null {
  if (rawComponents[modulePath])
    return modulePath;

  if (modulePath.endsWith(".vue"))
    return null;

  const withVue = `${modulePath}.vue`;
  return rawComponents[withVue] ? withVue : null;
}

function barrelIndexKey(modulePath: string): string | null {
  if (modulePath.endsWith(".vue"))
    return null;

  const keys = modulePath.endsWith(".ts")
    ? [modulePath]
    : [`${modulePath}/index.ts`, `${modulePath}.ts`];

  return keys.find(key => rawIndexes[key]) ?? null;
}

async function resolveNamedExportSegment(
  indexPath: string,
  exportedName: string,
  bindings: Map<string, { specifier: string; imported?: string }>,
  seen: Set<string>,
  segments: string[],
  segmentIndex: number,
): Promise<string | null> {
  const segment = segments[segmentIndex];
  if (!segment)
    return null;
  if (TYPE_IMPORT_SEGMENT_RE.test(segment)) {
    return resolveNamedExportSegment(
      indexPath,
      exportedName,
      bindings,
      seen,
      segments,
      segmentIndex + 1,
    );
  }

  const part = IMPORT_AS_RE.exec(segment.trim());
  const original = part?.[1];
  if (!original) {
    return resolveNamedExportSegment(
      indexPath,
      exportedName,
      bindings,
      seen,
      segments,
      segmentIndex + 1,
    );
  }

  const exportLocal = part[2] ?? original;
  if (exportLocal !== exportedName) {
    return resolveNamedExportSegment(
      indexPath,
      exportedName,
      bindings,
      seen,
      segments,
      segmentIndex + 1,
    );
  }

  const binding = bindings.get(original);
  if (!binding)
    return null;

  const resolved = await explicitComponentPath(
    indexPath,
    binding.specifier,
    binding.imported,
    seen,
  );
  if (resolved)
    return resolved;

  const target = modulePathFromSpecifier(indexPath, binding.specifier);
  if (target && binding.imported)
    return resolveExportBinding(target, binding.imported, seen);
  return null;
}

async function resolveLocalExportClauses(
  indexPath: string,
  exportedName: string,
  bindings: Map<string, { specifier: string; imported?: string }>,
  seen: Set<string>,
  clauses: RegExpMatchArray[],
  clauseIndex: number,
): Promise<string | null> {
  const match = clauses[clauseIndex];
  if (!match)
    return null;
  const clause = match[1];
  if (!clause) {
    return resolveLocalExportClauses(
      indexPath,
      exportedName,
      bindings,
      seen,
      clauses,
      clauseIndex + 1,
    );
  }

  const resolved = await resolveNamedExportSegment(
    indexPath,
    exportedName,
    bindings,
    seen,
    clause.split(","),
    0,
  );
  if (resolved)
    return resolved;

  return resolveLocalExportClauses(
    indexPath,
    exportedName,
    bindings,
    seen,
    clauses,
    clauseIndex + 1,
  );
}

async function resolveReexportClauses(
  indexPath: string,
  exportedName: string,
  seen: Set<string>,
  matches: RegExpMatchArray[],
  matchIndex: number,
): Promise<string | null> {
  const match = matches[matchIndex];
  if (!match)
    return null;
  const clause = match[1];
  const fromSpecifier = importModuleSpecifier(match, 2);
  if (!clause || !fromSpecifier) {
    return resolveReexportClauses(indexPath, exportedName, seen, matches, matchIndex + 1);
  }

  for (const segment of clause.split(",")) {
    if (TYPE_IMPORT_SEGMENT_RE.test(segment))
      continue;
    const part = IMPORT_AS_RE.exec(segment.trim());
    const original = part?.[1];
    if (!original)
      continue;
    const exportLocal = part[2] ?? original;
    if (exportLocal !== exportedName)
      continue;

    const target = modulePathFromSpecifier(indexPath, fromSpecifier);
    if (!target)
      return null;

    const vueFile = rawVueFile(target);
    if (vueFile)
      return vueFile;

    const resolved = await resolveExportBinding(target, original, seen);
    if (resolved)
      return resolved;
  }

  return resolveReexportClauses(indexPath, exportedName, seen, matches, matchIndex + 1);
}

async function resolveExportStarMatches(
  matches: RegExpMatchArray[],
  matchIndex: number,
  indexPath: string,
  exportedName: string,
  seen: Set<string>,
): Promise<string | null> {
  const match = matches[matchIndex];
  if (!match)
    return null;
  const fromSpecifier = match[1];
  if (!fromSpecifier)
    return resolveExportStarMatches(matches, matchIndex + 1, indexPath, exportedName, seen);
  const target = modulePathFromSpecifier(indexPath, fromSpecifier);
  if (!target)
    return resolveExportStarMatches(matches, matchIndex + 1, indexPath, exportedName, seen);
  const vueFile = rawVueFile(target);
  if (vueFile)
    return vueFile;
  const resolved = await resolveExportBinding(target, exportedName, seen);
  if (resolved)
    return resolved;
  return resolveExportStarMatches(matches, matchIndex + 1, indexPath, exportedName, seen);
}

async function resolveLocalExportBinding(
  indexPath: string,
  source: string,
  exportedName: string,
  seen: Set<string>,
): Promise<string | null> {
  const bindings = new Map<string, { specifier: string; imported?: string }>();
  const consumed = new Set<number>();

  for (const match of source.matchAll(MIXED_IMPORT_RE)) {
    const index = match.index ?? 0;
    if (typeOnlyImportLine(source, index))
      continue;
    const localDefault = match[1];
    const named = match[2];
    const specifier = importModuleSpecifier(match, 3);
    if (!localDefault || !named || !specifier)
      continue;
    consumed.add(index);
    bindings.set(localDefault, { specifier });
    for (const segment of named.split(",")) {
      if (TYPE_IMPORT_SEGMENT_RE.test(segment))
        continue;
      const part = IMPORT_AS_RE.exec(segment.trim());
      const imported = part?.[1];
      if (!imported)
        continue;
      const local = part[2] ?? imported;
      bindings.set(local, { specifier, imported });
    }
  }

  for (const match of source.matchAll(DEFAULT_IMPORT_RE)) {
    const index = match.index ?? 0;
    if (consumed.has(index))
      continue;
    const local = match[1];
    const specifier = importModuleSpecifier(match, 2);
    if (local && specifier)
      bindings.set(local, { specifier });
  }

  for (const match of source.matchAll(NAMED_IMPORT_RE)) {
    const index = match.index ?? 0;
    if (consumed.has(index))
      continue;
    const named = match[1];
    const specifier = importModuleSpecifier(match, 2);
    if (!named || !specifier)
      continue;
    for (const segment of named.split(",")) {
      if (TYPE_IMPORT_SEGMENT_RE.test(segment))
        continue;
      const part = IMPORT_AS_RE.exec(segment.trim());
      const imported = part?.[1];
      if (!imported)
        continue;
      const local = part[2] ?? imported;
      bindings.set(local, { specifier, imported });
    }
  }

  return resolveLocalExportClauses(
    indexPath,
    exportedName,
    bindings,
    seen,
    [...source.matchAll(LOCAL_EXPORT_RE)],
    0,
  );
}

async function resolveExportBinding(
  modulePath: string,
  exportedName: string,
  seen: Set<string>,
): Promise<string | null> {
  const indexPath = barrelIndexKey(modulePath);
  if (!indexPath)
    return null;

  const visit = `${indexPath}\0${exportedName}`;
  if (seen.has(visit))
    return null;
  seen.add(visit);

  const loader = rawIndexes[indexPath];
  if (!loader)
    return null;

  const source = await loader();
  const local = await resolveLocalExportBinding(indexPath, source, exportedName, seen);
  if (local)
    return local;

  const reexportResolved = await resolveReexportClauses(
    indexPath,
    exportedName,
    seen,
    [...source.matchAll(REEXPORT_FROM_RE)],
    0,
  );
  if (reexportResolved)
    return reexportResolved;

  return resolveExportStarMatches(
    [...source.matchAll(EXPORT_STAR_FROM_RE)],
    0,
    indexPath,
    exportedName,
    seen,
  );
}

async function explicitComponentPath(
  fromFile: string,
  specifier: string,
  importedName?: string,
  seen: Set<string> = new Set(),
): Promise<string | null> {
  const modulePath = modulePathFromSpecifier(fromFile, specifier);
  if (!modulePath)
    return null;

  const vueFile = rawVueFile(modulePath);
  if (vueFile)
    return vueFile;

  if (!importedName)
    return null;

  return resolveExportBinding(modulePath, importedName, seen);
}

function importedComponentPath(importMap: Map<string, string>, tag: string): string | undefined {
  const direct = importMap.get(tag);
  if (direct === UNRESOLVED_COMPONENT_IMPORT)
    return UNRESOLVED_COMPONENT_IMPORT;
  if (direct)
    return direct;

  const pascal = kebabToPascal(tag);
  if (pascal === tag)
    return undefined;

  return (
    importMap.get(pascal) ?? importMap.get(`${pascal.charAt(0).toLowerCase()}${pascal.slice(1)}`)
  );
}

function typeOnlyImportLine(script: string, index: number): boolean {
  const lineStart = script.lastIndexOf("\n", index) + 1;
  const lineEnd = script.indexOf("\n", lineStart);
  const line = script.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
  return TYPE_ONLY_IMPORT_LINE_RE.test(line);
}

function localComponentImportNames(script: string): string[] {
  const names = new Set<string>();

  function collectNamed(specifier: string | undefined, named: string | undefined) {
    if (!specifier || specifier.includes("@lucide") || !named)
      return;
    for (const segment of named.split(",")) {
      if (TYPE_IMPORT_SEGMENT_RE.test(segment))
        continue;
      const part = IMPORT_AS_RE.exec(segment.trim());
      if (!part?.[1])
        continue;
      const imported = part[1];
      names.add(part[2] ?? imported);
    }
  }

  for (const match of script.matchAll(NAMED_IMPORT_RE))
    collectNamed(importModuleSpecifier(match, 2), match[1]);
  for (const match of script.matchAll(MIXED_IMPORT_RE)) {
    const specifier = importModuleSpecifier(match, 3);
    const localDefault = match[1];
    if (specifier && !specifier.includes("@lucide") && localDefault)
      names.add(localDefault);
    collectNamed(specifier, match[2]);
  }
  for (const match of script.matchAll(DEFAULT_IMPORT_RE)) {
    const specifier = importModuleSpecifier(match, 2);
    const local = match[1];
    if (local && specifier && !specifier.includes("@lucide"))
      names.add(local);
  }
  return [...names];
}

function collectLucideNamedImports(
  script: string,
  onBinding: (local: string, imported: string) => void,
) {
  function collectNamed(specifier: string | undefined, named: string | undefined) {
    if (!specifier?.includes("@lucide") || !named)
      return;
    for (const segment of named.split(",")) {
      if (TYPE_IMPORT_SEGMENT_RE.test(segment))
        continue;
      const part = IMPORT_AS_RE.exec(segment.trim());
      if (!part?.[1])
        continue;
      const imported = part[1];
      onBinding(part[2] ?? imported, imported);
    }
  }

  for (const match of script.matchAll(NAMED_IMPORT_RE))
    collectNamed(importModuleSpecifier(match, 2), match[1]);
  for (const match of script.matchAll(MIXED_IMPORT_RE))
    collectNamed(importModuleSpecifier(match, 3), match[2]);
}

function lucideIconAliases(script: string): Record<string, string> {
  const aliases: Record<string, string> = {};
  collectLucideNamedImports(script, (local, imported) => {
    if (local !== imported)
      aliases[local] = imported;
  });
  return aliases;
}

function lucideLocalImportNames(script: string): string[] {
  const names = new Set<string>();
  collectLucideNamedImports(script, (local) => {
    names.add(local);
  });
  return [...names];
}

async function bindNamedImports(
  map: Map<string, string>,
  fromFile: string,
  specifier: string,
  named: string,
): Promise<void> {
  await Promise.all(
    named.split(",").map(async (segment) => {
      if (TYPE_IMPORT_SEGMENT_RE.test(segment))
        return;
      const part = IMPORT_AS_RE.exec(segment.trim());
      if (!part)
        return;
      const imported = part[1];
      if (!imported)
        return;
      const local = part[2] ?? imported;
      const resolved = await explicitComponentPath(fromFile, specifier, imported);
      map.set(local, resolved ?? UNRESOLVED_COMPONENT_IMPORT);
    }),
  );
}

async function buildTagImportMap(source: string, fromFile: string): Promise<Map<string, string>> {
  const { descriptor } = parseSfc(source);
  const script = descriptor.scriptSetup?.content || descriptor.script?.content || "";
  const map = new Map<string, string>();
  const consumed = new Set<number>();

  await Promise.all(
    Array.from(script.matchAll(MIXED_IMPORT_RE), async (match) => {
      const index = match.index ?? 0;
      if (typeOnlyImportLine(script, index))
        return;
      const localDefault = match[1];
      const named = match[2];
      const specifier = importModuleSpecifier(match, 3);
      if (!localDefault || !named || !specifier)
        return;
      consumed.add(index);
      const resolvedDefault = await explicitComponentPath(fromFile, specifier, "default");
      map.set(localDefault, resolvedDefault ?? UNRESOLVED_COMPONENT_IMPORT);
      await bindNamedImports(map, fromFile, specifier, named);
    }),
  );

  await Promise.all(
    Array.from(script.matchAll(DEFAULT_IMPORT_RE), async (match) => {
      const index = match.index ?? 0;
      if (consumed.has(index) || typeOnlyImportLine(script, index))
        return;
      const local = match[1];
      const specifier = importModuleSpecifier(match, 2);
      if (!local || !specifier)
        return;
      const resolved = await explicitComponentPath(fromFile, specifier, "default");
      map.set(local, resolved ?? UNRESOLVED_COMPONENT_IMPORT);
    }),
  );

  await Promise.all(
    Array.from(script.matchAll(NAMED_IMPORT_RE), async (match) => {
      const index = match.index ?? 0;
      if (consumed.has(index) || typeOnlyImportLine(script, index))
        return;
      const named = match[1];
      const specifier = importModuleSpecifier(match, 2);
      if (!named || !specifier)
        return;
      await bindNamedImports(map, fromFile, specifier, named);
    }),
  );

  return map;
}

function sourceUsesScopedStyles(source: string): boolean {
  return parseSfc(source).descriptor.styles.some(style => style.scoped);
}

async function loadRaw(path: string | null): Promise<string> {
  if (!path)
    return "";
  const loader = rawComponents[path];
  if (!loader)
    return "";
  return await loader();
}

async function loadCvaSource(vuePath: string, source: string): Promise<string> {
  const match = source.match(VARIANT_IMPORT_RE);
  const specifier = match ? importModuleSpecifier(match, 1) : undefined;
  if (specifier?.startsWith(".")) {
    const resolved = resolveRelative(vuePath, specifier);
    const candidates = [resolved, `${resolved}.ts`, `${resolved}/index.ts`];
    const hit = candidates.find(candidate => rawIndexes[candidate]);
    if (hit)
      return await rawIndexes[hit]!();
  }

  const sibling = vuePath.replace(VUE_FILE_TO_INDEX_RE, "/index.ts");
  if (rawIndexes[sibling])
    return await rawIndexes[sibling]!();

  return "";
}

async function loadImportedTypeSources(vuePath: string, source: string): Promise<string> {
  const { descriptor } = parseSfc(source);
  const script = descriptor.scriptSetup?.content || descriptor.script?.content || "";
  const chunks: string[] = [];

  const typeChunks = await Promise.all(
    Array.from(script.matchAll(RELATIVE_TYPE_IMPORT_FROM_RE), async (match) => {
      const specifier = importModuleSpecifier(match, 1);
      if (!specifier)
        return "";
      const resolved = resolveRelative(vuePath, specifier);
      const candidates = [resolved, `${resolved}.ts`, `${resolved}/index.ts`];
      const hit = candidates.find(candidate => rawIndexes[candidate]);
      return hit ? await rawIndexes[hit]!() : "";
    }),
  );
  chunks.push(...typeChunks.filter(Boolean));

  return chunks.join("\n");
}

async function loadVueComponent(path: string): Promise<Component | null> {
  const loader = vueComponents[path];
  if (!loader)
    return null;
  try {
    const mod = await loader();
    return mod.default;
  }
  catch {
    return null;
  }
}

type PreviewComponentRef = { name: string; path: string };

type PreviewModel = {
  controls: PreviewControls | null;
  nodes: LiveNode[] | null;
  dynamic: boolean;
  components: PreviewComponentRef[];
  leafPath: string | null;
  preserveSourcePreview: boolean;
  dataKey: string;
  lucideAliases: Record<string, string>;
  lucideImportNames: string[];
  localImportNames: string[];
};

async function controlsForVuePath(
  vuePath: string,
): Promise<{ controls: FlatControls; path: string | null }> {
  const source = await loadRaw(vuePath);
  const cvaSource = await loadCvaSource(vuePath, source);
  const importedTypes = source ? await loadImportedTypeSources(vuePath, source) : "";
  return {
    controls: source ? inferControlsFromSource(source, cvaSource, importedTypes) : {},
    path: vuePath,
  };
}

async function controlsForComponent(
  name: string,
): Promise<{ controls: FlatControls; path: string | null }> {
  const vuePath = findComponentPath(name);
  if (!vuePath)
    return { controls: {}, path: null };
  return controlsForVuePath(vuePath);
}

function normalizePropName(name: string): string {
  return name.replace(KEBAB_PROP_SEGMENT_RE, (_, char) => char.toUpperCase());
}

function staticValues(
  attrs: Record<string, ControlValue>,
  controls: FlatControls,
): Record<string, ControlValue> {
  const values: Record<string, ControlValue> = {};
  for (const [key, value] of Object.entries(attrs)) {
    const prop = normalizePropName(key);
    const control = controls[prop];
    if (!control)
      continue;

    if (typeof control.value === "boolean" && (value === "" || value === true || value === key))
      values[prop] = true;
    else values[prop] = value;
  }
  return values;
}

function collectComponentNames(nodes: LiveNode[]): string[] {
  const names: string[] = [];
  function walk(node: LiveNode) {
    if (node.kind === "text")
      return;
    if (node.kind === "element") {
      node.children.forEach(walk);
      return;
    }
    names.push(node.name);
    node.children.forEach(walk);
  }
  nodes.forEach(walk);
  return names;
}

export function usePreviewCustomize(options: {
  customize: Ref<boolean>;
  component: Ref<Component | null>;
  resolvedPath: Ref<string | null>;
  componentName: Ref<string>;
  customizeTarget?: Ref<string | undefined>;
  initialValues?: Ref<Record<string, ControlValue> | undefined>;
  customizeSlot?: Ref<string | undefined>;
}) {
  const controls = shallowRef<PreviewControls | null>(null);
  const [controlsOpen, toggleControlsPanel] = useToggle(false);
  const liveComponent = shallowRef<Component | null>(null);
  const leafComponent = shallowRef<Component | null>(null);
  const liveNodes = shallowRef<LiveNode[] | null>(null);
  const previewDynamic = shallowRef(false);
  const copyTag = shallowRef("");
  const previewInstanceId = useId();

  function previewDataKey() {
    return [
      previewInstanceId,
      "preview-controls",
      options.componentName.value,
      options.resolvedPath.value ?? "",
      options.customizeTarget?.value ?? "",
      options.customizeSlot?.value ?? "",
      options.customize.value ? "1" : "0",
      options.component.value ? "ready" : "pending",
      JSON.stringify(options.initialValues?.value ?? {}),
    ].join(PREVIEW_DATA_KEY_SEP);
  }

  const modelState = useAsyncData(
    () => previewDataKey(),
    () => {
      if (!options.customize.value)
        return Promise.resolve(null);
      return buildPreviewModel().catch(() => null);
    },
    {
      // buildPreviewModel is not SSR-safe; client-only fetch avoids caching null in the payload.
      server: false,
    },
  );

  const propsOwnerKey = shallowRef("");

  const boundProps = computed(() => {
    if (!controls.value || liveComponent.value)
      return {};
    if (propsOwnerKey.value !== previewDataKey())
      return {};
    // Grouped demos that stay on the original SFC (v-bind, formatters, clicks)
    // still receive the panel values. The live tree applies them itself.
    return controlsToProps(controls.value);
  });

  const hasControls = computed(() => {
    if (propsOwnerKey.value !== previewDataKey())
      return false;
    if (!options.customize.value || !controls.value)
      return false;
    if (isGroupedControls(controls.value)) {
      const hasGroupKeys = Object.values(controls.value).some(
        group => Object.keys(group).length > 0,
      );
      if (!hasGroupKeys)
        return false;
      if (previewDynamic.value)
        return true;
      if (!liveComponent.value)
        return false;
      return hasGroupKeys;
    }
    return Object.keys(controls.value).length > 0;
  });

  const activeComponent = computed(() => {
    if (propsOwnerKey.value !== previewDataKey())
      return options.component.value;
    return liveComponent.value ?? leafComponent.value ?? options.component.value;
  });

  const showCustomizeSlot = computed(() => {
    if (propsOwnerKey.value !== previewDataKey())
      return false;
    return Boolean(
      options.customize.value
      && !liveComponent.value
      && (leafComponent.value
        || (options.resolvedPath.value
          && isUiGlobKey(options.resolvedPath.value, resolvedSourcesConfig))),
    );
  });

  const flatSlotText = computed(() => {
    if (propsOwnerKey.value !== previewDataKey())
      return null;
    const current = controls.value;
    if (!current || isGroupedControls(current))
      return null;
    const value = current[PREVIEW_SLOT_TEXT_KEY]?.value;
    return typeof value === "string" ? value : null;
  });

  const slotText = computed(() => flatSlotText.value ?? options.customizeSlot?.value ?? "");

  const copySource = computed(() => {
    if (propsOwnerKey.value !== previewDataKey())
      return "";
    const currentControls = controls.value;
    const tag = copyTag.value;
    if (
      !canFormatPreviewCopy({
        controls: currentControls,
        nodes: liveNodes.value,
        hasLiveComponent: Boolean(liveComponent.value),
        previewDynamic: previewDynamic.value,
        copyTag: tag,
      })
    ) {
      return "";
    }
    return formatPreviewSource({
      nodes: liveNodes.value,
      controls: currentControls,
      tag,
      slot: showCustomizeSlot.value ? slotText.value : flatSlotText.value,
    });
  });

  async function loadIcons(
    names: string[],
    registry: Map<string, Component>,
    aliases: Record<string, string> = {},
    blockedNames: ReadonlySet<string> = new Set(),
  ): Promise<void> {
    const missing = names.filter(name => !registry.has(name) && !blockedNames.has(name));
    if (!missing.length)
      return;

    const { loadLucideIconByName } = await import("~/lib/lucide-icon-loader");
    await Promise.all(
      missing.map(async (name) => {
        const exportName = aliases[name] ?? name;
        const icon = await loadLucideIconByName(exportName);
        if (icon) {
          registry.set(name, icon);
        }
      }),
    );
  }

  async function loadChildGroups(
    source: string,
    fromFile: string,
  ): Promise<{
    groups: GroupedControls;
    nodes: LiveNode[];
    dynamic: boolean;
    components: PreviewComponentRef[];
    unresolvedImport: boolean;
  } | null> {
    const template = collectPreviewTemplate(source);
    if (!template.instances.length)
      return null;

    const groups: GroupedControls = {};
    const components: PreviewComponentRef[] = [];
    const seen = new Set<string>();
    const importMap = await buildTagImportMap(source, fromFile);
    type InstanceControlsResult = {
      controls: FlatControls;
      path: string | null;
      unresolvedImport: boolean;
    };
    const controlCache = new Map<string, InstanceControlsResult>();
    const demoDefaults = literalPropDefaults(source);
    let seededDemoDefaults = false;

    async function controlsForPreviewInstance(tag: string) {
      const mapped = importedComponentPath(importMap, tag);
      if (mapped === UNRESOLVED_COMPONENT_IMPORT)
        return { controls: {}, path: null, unresolvedImport: true as const };
      const cacheKey = mapped ?? tag;
      const cached = controlCache.get(cacheKey);
      if (cached)
        return cached;
      const loaded = mapped ? await controlsForVuePath(mapped) : await controlsForComponent(tag);
      controlCache.set(cacheKey, { ...loaded, unresolvedImport: false as const });
      return controlCache.get(cacheKey)!;
    }

    const instanceLoads = await Promise.all(
      template.instances.map(async instance => ({
        instance,
        loaded: await controlsForPreviewInstance(instance.name),
      })),
    );

    let unresolvedImport = false;

    for (const { instance, loaded } of instanceLoads) {
      if (loaded.unresolvedImport)
        unresolvedImport = true;
      if (loaded.path && !seen.has(instance.name)) {
        seen.add(instance.name);
        components.push({ name: instance.name, path: loaded.path });
      }

      const fromTemplate = staticValues(instance.attrs, loaded.controls);
      const fromDemo = seededDemoDefaults
        ? {}
        : Object.fromEntries(
            Object.entries(demoDefaults).filter(([key]) => Object.hasOwn(loaded.controls, key)),
          );
      if (Object.keys(fromDemo).length > 0)
        seededDemoDefaults = true;
      const flat = seedGroupText(
        withControlValues(loaded.controls, { ...fromDemo, ...fromTemplate }),
        instance.text,
      );

      if (Object.keys(flat).length > 0)
        groups[instance.label] = flat;
    }

    return {
      groups,
      nodes: template.nodes,
      dynamic: template.dynamic,
      components,
      unresolvedImport,
    };
  }

  async function loadFlatTarget(
    requestKey: string,
  ): Promise<{ controls: PreviewControls | null; leafPath: string | null }> {
    const resolvedPath = options.resolvedPath.value;
    const customizeTarget = options.customizeTarget?.value;
    const customizeSlot = options.customizeSlot?.value;
    const componentName = options.componentName.value;
    const initialValues = options.initialValues?.value ?? {};

    function stale(): boolean {
      return previewDataKey() !== requestKey;
    }

    const sourcePath = resolvedPath ?? null;
    const ownSource = await loadRaw(sourcePath);
    if (stale())
      return { controls: null, leafPath: null };

    let flat: FlatControls = {};
    let leafPath: string | null = null;
    const slotConfigured = options.customizeSlot !== undefined;

    function withSlot(flatControls: FlatControls): FlatControls {
      return slotConfigured ? seedGroupText(flatControls, customizeSlot ?? "") : flatControls;
    }

    async function takeLeaf(
      loaded: { controls: FlatControls; path: string | null },
      allowEmptyControls = false,
    ): Promise<boolean> {
      if (!loaded.path || (!allowEmptyControls && Object.keys(loaded.controls).length === 0))
        return false;
      if (stale())
        return false;
      leafPath = loaded.path;
      flat = withSlot(loaded.controls);
      return true;
    }

    if (customizeTarget) {
      await takeLeaf(await controlsForComponent(customizeTarget), true);
    }
    else {
      const cvaSource = await loadCvaSource(sourcePath ?? "", ownSource);
      const importedTypes = await loadImportedTypeSources(sourcePath ?? "", ownSource);
      flat = ownSource ? inferControlsFromSource(ownSource, cvaSource, importedTypes) : {};
      if (stale())
        return { controls: null, leafPath: null };

      const shouldResolveLeaf
        = Object.keys(flat).length === 0
          && resolvedPath
          && isDemoGlobKey(resolvedPath, resolvedSourcesConfig);

      if (shouldResolveLeaf) {
        await takeLeaf(await controlsForComponent(demoNameToComponentName(componentName)));
      }
      else if (
        slotConfigured
        && resolvedPath
        && isUiGlobKey(resolvedPath, resolvedSourcesConfig)
      ) {
        flat = withSlot(flat);
      }
    }

    if (stale())
      return { controls: null, leafPath: null };

    return {
      controls: Object.keys(flat).length > 0 ? withControlValues(flat, initialValues) : null,
      leafPath,
    };
  }

  async function buildPreviewModel(): Promise<PreviewModel> {
    const requestKey = previewDataKey();

    function fresh(): boolean {
      return previewDataKey() === requestKey;
    }

    const empty: PreviewModel = {
      controls: null,
      nodes: null,
      dynamic: false,
      components: [],
      leafPath: null,
      preserveSourcePreview: false,
      dataKey: requestKey,
      lucideAliases: {},
      lucideImportNames: [],
      localImportNames: [],
    };

    if (!options.customize.value || !options.component.value)
      return empty;

    if (options.customizeTarget?.value) {
      const flat = await loadFlatTarget(requestKey);
      if (!fresh())
        return empty;
      return {
        ...empty,
        controls: flat.controls,
        leafPath: flat.leafPath,
      };
    }

    const sourcePath = options.resolvedPath.value ?? null;
    const source = await loadRaw(sourcePath);
    if (!fresh())
      return empty;

    const previewScript = source
      ? parseSfc(source).descriptor.scriptSetup?.content
      || parseSfc(source).descriptor.script?.content
      || ""
      : "";
    const sourced: PreviewModel = {
      ...empty,
      lucideAliases: lucideIconAliases(previewScript),
      lucideImportNames: lucideLocalImportNames(previewScript),
      localImportNames: localComponentImportNames(previewScript),
    };

    const resolved = options.resolvedPath.value;
    const isDemo = resolved ? isDemoGlobKey(resolved, resolvedSourcesConfig) : false;
    if (!isDemo && resolved && isUiGlobKey(resolved, resolvedSourcesConfig)) {
      const flat = await loadFlatTarget(requestKey);
      if (!fresh())
        return empty;
      if (flat.controls || flat.leafPath) {
        return {
          ...sourced,
          controls: flat.controls,
          leafPath: flat.leafPath,
        };
      }
    }

    const child = source ? await loadChildGroups(source, sourcePath ?? "") : null;
    if (!fresh())
      return empty;

    if (child?.unresolvedImport && Object.keys(child.groups).length === 0) {
      return {
        ...sourced,
        nodes: child.nodes,
        preserveSourcePreview: true,
      };
    }

    if (child && Object.keys(child.groups).length > 0) {
      const seeded = options.initialValues?.value
        ? withControlValues(child.groups, options.initialValues.value)
        : child.groups;
      if (!fresh())
        return empty;
      return {
        ...sourced,
        controls: seeded,
        nodes: child.nodes,
        dynamic: child.dynamic,
        components: child.components,
        leafPath: null,
        preserveSourcePreview: sourceUsesScopedStyles(source) || child.dynamic,
      };
    }

    if (source) {
      const template = collectPreviewTemplate(source);
      if (template.dynamic) {
        if (!fresh())
          return empty;
        return {
          ...sourced,
          nodes: template.nodes,
          dynamic: true,
          preserveSourcePreview: true,
        };
      }
    }

    const flat = await loadFlatTarget(requestKey);
    if (!fresh())
      return empty;
    return {
      ...sourced,
      controls: flat.controls,
      leafPath: flat.leafPath,
    };
  }

  function componentFileName(path: string | null): string {
    return path?.split("/").pop()?.replace(VUE_EXTENSION_RE, "") ?? "";
  }

  function resolveCopyTag(
    componentName: string,
    resolvedPath: string | null,
    leafPath: string | null,
  ) {
    if (leafPath)
      return componentFileName(leafPath);
    const fromDemo = demoNameToComponentName(componentName);
    if (fromDemo)
      return fromDemo;
    return componentFileName(resolvedPath) || componentName;
  }

  let mountGeneration = 0;

  function resetPreview() {
    liveComponent.value = null;
    leafComponent.value = null;
    previewDynamic.value = false;
    liveNodes.value = null;
    copyTag.value = "";
    controls.value = null;
    controlsOpen.value = false;
    propsOwnerKey.value = "";
  }

  function previewMountMissing(model: PreviewModel): boolean {
    if (model.controls && controls.value === null)
      return true;
    if (!model.controls) {
      if (model.leafPath && !model.nodes?.length)
        return !leafComponent.value;
      return false;
    }
    if (model.nodes?.length && isGroupedControls(model.controls)) {
      const wantLive = !model.preserveSourcePreview && !model.dynamic;
      return wantLive && !liveComponent.value;
    }
    if (model.leafPath && !model.nodes?.length)
      return !leafComponent.value;
    return false;
  }

  async function mountModel(model: PreviewModel | null): Promise<boolean> {
    const generation = ++mountGeneration;

    function commit(): boolean {
      if (!model)
        return generation === mountGeneration;
      return generation === mountGeneration && previewDataKey() === model.dataKey;
    }

    if (!model?.controls) {
      if (!commit())
        return false;
      if (model?.preserveSourcePreview && model?.dynamic) {
        controls.value = null;
        previewDynamic.value = true;
        liveNodes.value = model.nodes;
        liveComponent.value = null;
        leafComponent.value = null;
        copyTag.value = "";
        propsOwnerKey.value = model.dataKey;
        return true;
      }
      if (model?.leafPath && !model.nodes?.length) {
        const leafOnly = await loadVueComponent(model.leafPath);
        if (!commit())
          return false;
        if (leafOnly) {
          controls.value = null;
          controlsOpen.value = false;
          previewDynamic.value = false;
          liveNodes.value = null;
          liveComponent.value = null;
          leafComponent.value = leafOnly;
          copyTag.value = resolveCopyTag(
            options.componentName.value,
            options.resolvedPath.value,
            model.leafPath,
          );
          propsOwnerKey.value = model.dataKey;
          return true;
        }
        resetPreview();
        return false;
      }
      resetPreview();
      return true;
    }

    const registry = new Map<string, Component>();
    const needsLiveRegistry = Boolean(
      model.nodes?.length
      && !model.preserveSourcePreview
      && !model.dynamic
      && isGroupedControls(model.controls),
    );

    let missing = false;
    if (needsLiveRegistry) {
      await Promise.all(
        model.components.map(async (entry) => {
          const component = await loadVueComponent(entry.path);
          if (component)
            registry.set(entry.name, component);
        }),
      );
      if (!commit())
        return false;

      const iconNames = [
        ...new Set([...collectComponentNames(model.nodes!), ...model.lucideImportNames]),
      ];
      await loadIcons(iconNames, registry, model.lucideAliases, new Set(model.localImportNames));
      if (!commit())
        return false;

      // Only demo leaf components block the live tree; optional icons may stay unresolved.
      missing = model.components.some(entry => !registry.has(entry.name));
    }

    const leaf = model.leafPath ? await loadVueComponent(model.leafPath) : null;
    if (!commit())
      return false;

    const flatLeafRequired = Boolean(model.leafPath && !model.nodes?.length);
    if (flatLeafRequired && !leaf) {
      if (!commit())
        return false;
      resetPreview();
      return false;
    }

    if (!commit())
      return false;

    controls.value = model.controls;
    previewDynamic.value = model.dynamic;
    liveNodes.value = model.nodes;
    if (model.nodes?.length) {
      copyTag.value = "";
    }
    else {
      copyTag.value = resolveCopyTag(
        options.componentName.value,
        options.resolvedPath.value,
        model.leafPath,
      );
    }

    const useLiveTree = Boolean(
      model.nodes
      && !model.preserveSourcePreview
      && !missing
      && !model.dynamic
      && isGroupedControls(model.controls),
    );
    liveComponent.value = useLiveTree ? createLivePreview(model.nodes!, registry, controls) : null;
    leafComponent.value = leaf;
    propsOwnerKey.value = model.dataKey;
    return true;
  }

  function setControl(key: string, value: ControlValue, group?: string) {
    if (propsOwnerKey.value !== previewDataKey())
      return;
    const current = controls.value;
    if (!current)
      return;

    if (group && isGroupedControls(current)) {
      const flat = current[group];
      const control = flat?.[key];
      if (!control || (control.value === value && control.supplied === true))
        return;
      controls.value = {
        ...current,
        [group]: {
          ...flat,
          [key]: { ...control, value, supplied: true },
        },
      };
      return;
    }

    if (isGroupedControls(current) || !isPreviewControl(current[key]))
      return;
    const control = current[key];
    if (control.value === value && control.supplied === true)
      return;

    controls.value = {
      ...current,
      [key]: { ...control, value, supplied: true },
    };
  }

  let applied: PreviewModel | null | undefined;
  let mounting: PreviewModel | null | undefined;
  let mountPromise: Promise<void> | null = null;
  const mountRetry = ref(0);
  let mountAutoRetryKey = "";

  function requestMountRetry(target: PreviewModel | null) {
    if (!target?.controls || target.dataKey !== previewDataKey())
      return;
    if (mountAutoRetryKey === target.dataKey)
      return;
    mountAutoRetryKey = target.dataKey;
    mountRetry.value++;
  }

  function trackMount(target: PreviewModel | null): Promise<void> {
    mounting = target;
    const pending = mountModel(target)
      .then((committed) => {
        if (mounting !== target)
          return;
        if (committed) {
          applied = target;
          mountAutoRetryKey = "";
        }
        else {
          applied = undefined;
          requestMountRetry(target);
        }
      })
      .catch((error) => {
        if (mounting === target) {
          applied = undefined;
          requestMountRetry(target);
        }
        throw error;
      })
      .finally(() => {
        if (mountPromise === pending)
          mountPromise = null;
      });
    mountPromise = pending;
    return pending;
  }

  function applyModel(value: PreviewModel | null | undefined): Promise<void> {
    const target = value ?? null;
    if (target === applied) {
      if (mounting !== undefined && mounting !== target) {
        mountGeneration++;
        mounting = undefined;
        mountPromise = null;
        if (target && target.dataKey === previewDataKey())
          propsOwnerKey.value = previewDataKey();
      }
      if (target && previewMountMissing(target))
        return trackMount(target);
      return Promise.resolve();
    }
    if (mountPromise && mounting === target)
      return mountPromise;
    propsOwnerKey.value = "";
    return trackMount(target);
  }

  watch(
    () => [modelState.data.value, mountRetry.value] as const,
    ([value]) => {
      void applyModel(value);
    },
    { immediate: true },
  );

  return {
    activeComponent,
    boundProps,
    controls,
    controlsOpen,
    copySource,
    hasControls,
    previewDynamic,
    setControl,
    showCustomizeSlot,
    slotText,
    toggleControlsPanel,
  };
}
