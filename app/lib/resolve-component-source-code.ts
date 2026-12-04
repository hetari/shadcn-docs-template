import { previewRawTs, previewRawVue, resolvedSourcesConfig } from "~/generated/preview-globs";
import { fixImport } from "~/lib/fix-import";
import { VUE_EXTENSION_RE } from "~/lib/regexp/preview-customize";
import { looksLikeSourcePath } from "~/lib/sources/classify";
import { appPathToPreviewGlobKey, codeTabCandidatePaths } from "~/lib/sources/lookup";

async function loadEmbeddedRawSource(path: string): Promise<string | null> {
  const key = appPathToPreviewGlobKey(path);
  const vueLoader = previewRawVue[key as keyof typeof previewRawVue];
  if (vueLoader) {
    const raw = await vueLoader();
    if (typeof raw === "string")
      return raw;
  }
  const tsLoader = previewRawTs[key as keyof typeof previewRawTs];
  if (tsLoader) {
    const raw = await tsLoader();
    if (typeof raw === "string")
      return raw;
  }
  return null;
}

async function resolveCandidateSource(path: string): Promise<string | null> {
  try {
    const rawCode = await $fetch<string>("/api/source", { query: { path } });
    return fixImport(rawCode, resolvedSourcesConfig.display);
  }
  catch {
    const embedded = await loadEmbeddedRawSource(path);
    if (embedded)
      return fixImport(embedded, resolvedSourcesConfig.display);
    return null;
  }
}

async function resolveFromCandidates(candidates: string[], index = 0): Promise<string> {
  const path = candidates[index];
  if (!path)
    return "";
  const resolved = await resolveCandidateSource(path);
  if (resolved)
    return resolved;
  return resolveFromCandidates(candidates, index + 1);
}

export async function resolveComponentSourceCode(name: string, language: string): Promise<string> {
  let candidates: string[];
  if (looksLikeSourcePath(name, resolvedSourcesConfig)) {
    candidates = name.includes(".") ? [name] : [`${name}.${language}`];
  }
  else {
    candidates = codeTabCandidatePaths(name, resolvedSourcesConfig);
    if (language !== "vue") {
      candidates = candidates.map(path => path.replace(VUE_EXTENSION_RE, `.${language}`));
    }
  }

  return resolveFromCandidates(candidates);
}
