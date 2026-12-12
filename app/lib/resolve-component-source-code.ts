import { VUE_EXTENSION_RE } from "~~/shared/regexp/preview/imports";

import { previewRawTs, previewRawVue, resolvedSourcesConfig } from "~/generated/preview-globs";
import { loadEmbeddedRawSource } from "~/lib/demo-resolution";
import { fixImport } from "~/lib/fix-import";
import { looksLikeSourcePath } from "~/lib/sources/classify";
import { demoCandidatePaths } from "~/lib/sources/lookup";

async function resolveCandidateSource(path: string): Promise<string | null> {
  try {
    const rawCode = await $fetch<string>("/api/source", { query: { path } });
    return fixImport(rawCode, resolvedSourcesConfig.display);
  }
  catch {
    const embedded = await loadEmbeddedRawSource(path, {
      rawVue: previewRawVue,
      rawTs: previewRawTs,
    });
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
    candidates = demoCandidatePaths(name, resolvedSourcesConfig);
    if (language !== "vue") {
      candidates = candidates.map(path => path.replace(VUE_EXTENSION_RE, `.${language}`));
    }
  }

  return resolveFromCandidates(candidates);
}
