import { useLocalStorage, useMounted } from "@vueuse/core";
import { useAsyncData, useRuntimeConfig } from "nuxt/app";
import { computed, watch } from "vue";

import { GITHUB_REPO_API_PREFIX_RE } from "~/lib/regexp/github";

const CACHE_TTL_MS = 1000 * 60 * 30;

type StarCache = { count: number; timestamp: number };

export type UseGitHubStarsOptions = {
  /** GitHub REST repo URL, e.g. `https://api.github.com/repos/owner/repo` */
  apiUrl: string;
};

export async function fetchGitHubStarsFromUrl(
  url: string,
  init?: RequestInit,
): Promise<number | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(3000),
      ...init,
    });
    if (!response.ok)
      return null;
    const body: { stargazers_count?: unknown } = await response.json();
    return typeof body.stargazers_count === "number" ? body.stargazers_count : null;
  }
  catch {
    return null;
  }
}

function cacheStorageKey(apiUrl: string): string {
  const slug = apiUrl.replace(GITHUB_REPO_API_PREFIX_RE, "");
  return `github-stargazers-cache:${slug}`;
}

function resolveApiUrl(fallback: string): string {
  const override = useRuntimeConfig().public.githubRepo as string | undefined;
  const slug = override?.trim();
  if (slug)
    return `https://api.github.com/repos/${slug}`;
  return fallback;
}

function isFreshCache(entry: StarCache | null | undefined): entry is StarCache {
  return Boolean(entry && Date.now() - entry.timestamp < CACHE_TTL_MS);
}

export function useGitHubStars(options: UseGitHubStarsOptions) {
  const apiUrl = resolveApiUrl(options.apiUrl);
  const cached = useLocalStorage<StarCache | null>(cacheStorageKey(apiUrl), null);

  const isCacheFresh = computed(() => import.meta.client && isFreshCache(cached.value));

  const dataKey = `github-stars:${apiUrl}`;

  const { data } = useAsyncData(
    dataKey,
    async () => {
      const stars = await fetchGitHubStarsFromUrl(apiUrl);
      if (stars != null)
        return { stars };

      const stale = cached.value?.count;
      if (typeof stale === "number")
        return { stars: stale };

      return { stars: null as number | null };
    },
    {
      server: false,
      lazy: true,
      default: () => ({ stars: null as number | null }),
      getCachedData(key, nuxtApp) {
        const mem = nuxtApp.payload.data[key] ?? nuxtApp.static.data[key];
        if (mem && typeof mem.stars === "number")
          return mem;
        if (import.meta.client && isFreshCache(cached.value)) {
          return { stars: cached.value.count };
        }
      },
      enabled: computed(() => import.meta.client && Boolean(apiUrl) && !isCacheFresh.value),
    },
  );

  watch(
    () => data.value?.stars,
    (stars) => {
      if (typeof stars === "number") {
        cached.value = { count: stars, timestamp: Date.now() };
      }
    },
  );

  // The server has no localStorage, so the first client render must not use it either.
  const mounted = useMounted();

  const stars = computed(() => {
    if (!mounted.value)
      return null;

    const fromData = data.value?.stars;
    if (typeof fromData === "number")
      return fromData;
    const fromCache = cached.value?.count;
    if (typeof fromCache === "number")
      return fromCache;
    return null;
  });

  return { stars };
}
