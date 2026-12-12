import {
  EXPORT_STAR_FROM_RE,
  importModuleSpecifier,
  REEXPORT_FROM_RE,
  TYPE_REEXPORT_FROM_RE,
} from "~~/shared/regexp/preview/imports";
import { resolveRelativeImportPath } from "~~/shared/utils/resolve-relative";

function relativeReexportSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const patterns = [REEXPORT_FROM_RE, TYPE_REEXPORT_FROM_RE, EXPORT_STAR_FROM_RE];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const from
        = pattern === EXPORT_STAR_FROM_RE
          ? importModuleSpecifier(match, 1)
          : importModuleSpecifier(match, 2);
      if (from?.startsWith("."))
        specifiers.push(from);
    }
  }
  return specifiers;
}

export type PreviewTypeSourceLoader = (resolvedPath: string) => Promise<string | undefined>;

/**
 * Concatenate TypeScript sources reachable via relative `export … from` chains.
 * Used so `Pick<ImportedProps, …>` can resolve through barrel files.
 */
export async function bundlePreviewTypeSources(
  entryPath: string,
  loadResolved: PreviewTypeSourceLoader,
  visited = new Set<string>(),
): Promise<string> {
  const candidates = [entryPath, `${entryPath}.ts`, `${entryPath}/index.ts`];
  const loaded = await Promise.all(candidates.map(candidate => loadResolved(candidate)));
  const index = loaded.findIndex(source => source !== undefined);
  const hit = candidates[index];
  const source = loaded[index];
  if (index === -1 || !hit || !source)
    return "";
  if (visited.has(hit))
    return "";
  visited.add(hit);

  const nested = await Promise.all(
    relativeReexportSpecifiers(source).map(specifier =>
      bundlePreviewTypeSources(resolveRelativeImportPath(hit, specifier), loadResolved, visited),
    ),
  );
  return [source, ...nested.filter(Boolean)].join("\n");
}
