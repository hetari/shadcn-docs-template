import type { HighlightedToken } from "@sulaf/ui/components/ui/code-block";
import type { MaybeRefOrGetter } from "vue";
import {
  highlightCode,

  useHighlightedCode,
} from "@sulaf/ui/components/ui/code-block";
import { computed, shallowRef, toValue } from "vue";

function highlightedLinesStateKey(code: string, language: string) {
  let h = 0;
  const s = `${language}\0${code}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return `${language}:${h.toString(36)}`;
}

function tokensAreHighlighted(line: HighlightedToken[]) {
  return line.some(token => token.htmlStyle);
}

/** SSR-safe Shiki lines for docs code blocks (matches @sulaf/ui tokens through hydration). */
export function useDocsHighlightedLines(
  code: MaybeRefOrGetter<string>,
  language: MaybeRefOrGetter<string>,
) {
  const trimmedCode = computed(() => toValue(code).trimEnd());
  const lang = computed(() => toValue(language));

  const highlightStateId = useId();
  const ssrCache = useState<Record<string, HighlightedToken[][] | null>>(
    `docs-highlighted:${highlightStateId}`,
    () => ({}),
  );

  const nuxtApp = useNuxtApp();
  const hydrateTokens = shallowRef(nuxtApp.isHydrating);

  if (import.meta.client) {
    nuxtApp.hooks.hookOnce("app:suspense:resolve", () => {
      hydrateTokens.value = false;
    });
  }

  const clientLines = useHighlightedCode(
    () => trimmedCode.value,
    () => lang.value,
  );

  function cacheKey() {
    return highlightedLinesStateKey(trimmedCode.value, lang.value);
  }

  function readSsrLines() {
    return ssrCache.value[cacheKey()] ?? null;
  }

  async function primeSsrLines() {
    const key = cacheKey();
    if (ssrCache.value[key] != null)
      return ssrCache.value[key];
    const lines = await highlightCode(trimmedCode.value, lang.value).catch(() => null);
    ssrCache.value = { ...ssrCache.value, [key]: lines };
    return lines;
  }

  const lines = computed(() => {
    const client = clientLines.value;
    const ssr = readSsrLines();
    if (hydrateTokens.value) {
      if (ssr)
        return ssr;
      return client;
    }
    if (client.some(tokensAreHighlighted))
      return client;
    if (ssr)
      return ssr;
    return client;
  });

  return { lines, primeSsrLines };
}
