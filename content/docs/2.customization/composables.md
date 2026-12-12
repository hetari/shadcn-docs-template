---
title: Composables
description: Documentation for shared logic and state management composables.
links:
  VueUse:
    createSharedComposable: https://vueuse.org/shared/createSharedComposable/
    useMemoize: https://vueuse.org/core/useMemoize/
    refDebounced: https://vueuse.org/shared/refDebounced/
    watchImmediate: https://vueuse.org/shared/watchImmediate/
  Nuxt:
    useState: https://nuxt.com/docs/4.x/api/composables/use-state
    useCookie: https://nuxt.com/docs/4.x/api/composables/use-cookie
  Shiki:
    Docs: https://shiki.style/
---

# Composables

The template includes several composables to handle shared logic across the application. These composables provide reusable functionality for platform detection, navigation, live previews, code highlighting, user preferences, search, and color management.

## useIsMac

**File:** `app/composables/useIsMac.ts`

Detects if the user is on a macOS platform using a robust multi-layered check.

### Features
- Uses `navigator.userAgentData?.platform` (modern browsers)
- Falls back to `navigator.platform` and `navigator.userAgent` (legacy browsers)
- **SSR Safe**: `useState` defaults to `false` and updates in `onMounted` to avoid hydration mismatches.
- **Shared**: Wrapped in `createSharedComposable` with a stable `useState` key so all callers share one value and one mount hook.

---

## useNavigation

**File:** `app/composables/useNavigation.ts`

Manages the transformation of Nuxt Content collections into a structured navigation format.

### Features
- Migrated to Nuxt Content v3 collection navigation (`queryCollectionNavigation`).
- **Automatic Categorization**: Heuristically determines item types:
  - `component`: Items under the "Components" parent.
  - `block`: Items under the "Blocks" parent.
  - `group`: Folders containing other items.
  - `page`: Standard documentation pages.
- **Filtering**: Specifically processes the `docs` stem.

The `NavigationItem` type it returns lives in `app/lib/navigation.ts`, not in this file — it's the same type used by the navigation helpers and menus, so there is one navigation shape.

---

## useNavGroups

**File:** `app/composables/useNavGroups.ts`

Returns the menu groups. The desktop sidebar, mobile menu, command menu, and `ComponentsList` all call it, so they always show the same pages. The grouping rules are in `buildNavGroups()` in `app/lib/navigation.ts`.

```ts
const groups = await useNavGroups(); // ComputedRef<NavGroup[]>
```

A `NavGroup` has `title`, `icon`, `soon`, and `items`.

---

## usePreviewControls

**File:** `app/composables/usePreviewControls.ts`

Holds the customize panel state for one preview. It reads the demo source once, before the first render, and finds the controls from the demo's `defineProps`.

- **Options**: `enabled`, `resolvedPath`, and `values`
- **Returns**: `controls`, `controlsOpen`, `hasControls`, `props`, `setControl`, `resetControls`, and `toggleControlsPanel`

---

## useOwnIds

**File:** `app/composables/useOwnIds.ts`

Gives elements inside a container unique ids when the same id is elsewhere on the page. Two previews of one demo then do not share labels or ARIA links.

---

## useDocsHighlightedLines

**File:** `app/composables/useDocsHighlightedLines.ts`

Highlights code with Shiki for docs code blocks. It returns `lines` and `primeSsrLines()`. Call `primeSsrLines()` on the server and during hydration, so the highlighted markup matches.

---

## useGitHubStars

**File:** `app/lib/useGitHubStars.ts`

Gets the star count from the GitHub API in the browser. It keeps the count in `localStorage` for 30 minutes, and uses the stored count when a request fails. Set `NUXT_PUBLIC_GITHUB_REPO` (`owner/repo`) to use a different repository.

---

## useConfig (User Configuration)

**File:** `app/composables/useUserConfig.ts`

A shared state composable for managing user-specific preferences with cookie-based persistence.

### Persistent Preferences
- **Layout**: Switch between `"fixed"` and `"full"` width.
- **Package Manager**: Remembers preferred tool (`pnpm`, `npm`, `yarn`, `bun`).
- **Installation Type**: Preferred method (`cli` or `manual`).

### Reactive Behavior
- **Automatic Class Application**: Uses `watchImmediate` to apply `layout-{type}` classes directly to `document.documentElement` for styling inheritance.
- **sharedState**: Wrapped in `createSharedComposable` to ensure a single source of truth across components.

---

## useSearch

**File:** `app/composables/useSearch.ts`

A feature-rich search composable with debouncing, memoized results, and version tracking.

### Key Features
- **`ensureFreshCache`**: A pure, directly-testable function that owns cache freshness — it compares the previously seen docs version against the latest one (queried from `/api/docs-version`) and clears the search cache before adopting the new version.
- **Memoized Search**: Results are cached indefinitely per query via `useMemoize`, with no separate TTL — the server's own cache is already keyed by docs version, so `ensureFreshCache` is the single source of invalidation on the client.
- **Debounced Search**: Queries are debounced by 300ms to optimize performance.

### API
- `searchQuery`: Reactive string for the input.
- `searchResults`: Array of `SearchResult` objects.
- `isSearching`: Loading state boolean.
- `clearSearchCache()`: Manual trigger to reset cached results.

---

## useColors

**File:** `app/composables/useColor.ts`

Manages color format preferences and clipboard history.

### Configuration
Persistence is handled via the `color_config` cookie:
- **format**: Current display format (`hsl`, `rgb`, `hex`, or `oklch`).
- **lastCopied**: Stores the most recently copied color value.

### Return Values
- `isLoading`: `true` until the component is mounted (SSR safety).
- `format`: Computed current format.
- `setFormat(format)`: Updates the preference.
- `setLastCopied(color)`: Updates the history.
