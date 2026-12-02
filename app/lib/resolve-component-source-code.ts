import { resolvedSourcesConfig } from "~/generated/preview-globs";
import { fixImport } from "~/lib/fix-import";
import { looksLikeSourcePath } from "~/lib/sources/classify";
import { codeTabCandidatePaths } from "~/lib/sources/lookup";

const VUE_EXT_RE = /\.vue$/;

export async function resolveComponentSourceCode(
  name: string,
  language: string,
): Promise<string> {
  let candidates: string[];
  if (looksLikeSourcePath(name, resolvedSourcesConfig)) {
    candidates = name.includes(".") ? [name] : [`${name}.${language}`];
  }
  else {
    candidates = codeTabCandidatePaths(name, resolvedSourcesConfig);
    if (language !== "vue") {
      candidates = candidates.map(path => path.replace(VUE_EXT_RE, `.${language}`));
    }
  }

  for (const path of candidates) {
    try {
      const rawCode = await $fetch<string>("/api/source", { query: { path } });
      return fixImport(rawCode, resolvedSourcesConfig.display);
    }
    catch {
      // try next candidate
    }
  }

  return "";
}
