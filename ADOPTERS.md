# Adopting this template in a monorepo

Downstream projects (for example [Sulaf](https://github.com/hetari/sulaf)) vendor this docs app under a path such as `apps/docs`, keep their own site config and content, and point **demo** and **UI** trees at workspace packages instead of the in-app `app/components/demo` and `app/components/ui` folders.

Configure a single `sources` block in `nuxt.config.ts`. Omit the block entirely to keep the standalone defaults. The shipped preview, code tab, manual install, source API, import display rewrite, and customize panel stay untouched—no fork of those files on sync.

## `sources` in `nuxt.config.ts`

The `shadcn-docs-sources` module (`configKey: "sources"`) resolves paths when the dev server or a build starts, writes a **gitignored** generated module under `app/generated/`, and exposes literal `import.meta.glob` paths to Vite.

### Fields

| Field                | Standalone default             | When you override                                                                                                                                                                                                                                                                                                           |
| -------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `demoRoots`          | `["app/components/demo"]`      | **Omit** to keep the default. **Provide** a list to **replace** the default demo root (the in-app demo folder is no longer scanned). **Pass `[]`** to turn demo roots off.                                                                                                                                                  |
| `uiRoots`            | `["app/components/ui"]`        | Same **omit / replace / empty** rule.                                                                                                                                                                                                                                                                                       |
| `componentRoots`     | `[]`                           | Optional registry or shared component trees (for example `packages/registry/src/components`). The customize panel reads `types.ts`, `index.ts` and `variants.ts` from them when a demo imports types with a relative path. **Omit** for standalone. |
| `installRoots`       | `["app/components/ui"]`        | Roots manual install walks. Install-only roots are readable for the source API but are **not** included in preview `?raw` globs.                                                                                                                                                                                            |
| `display.ui`         | `"@/components/ui/"`           | Prefix rewrite for UI imports in displayed source (code tab, manual install). **Omit** `display` for defaults. **Pass `display: {}`** to clear both prefixes (no rewrite). Set `ui` to `""` inside a partial `display` to clear only UI.                                                                                    |
| `display.components` | `"@/components/"`              | Prefix rewrite for non-UI app components in displayed source.                                                                                                                                                                                                                                                               |
| `specifiers`         | `{ "@/": "app", "~/": "app" }` | Accepted and validated, but the customize panel no longer resolves imports with it: it follows relative `import type` statements only. |

Paths in `demoRoots`, `uiRoots`, `componentRoots`, `installRoots`, and specifier targets are **relative to the docs app root** (where `nuxt.config.ts` lives). In a monorepo, point them at the real workspace `packages` directory. When the docs app lives at `apps/docs`, that path is `../../packages/ui`, not `packages/ui` and not `../packages/ui`. Do **not** symlink `packages` into the docs app. A second tree makes Vite scan the same files twice, and preview globs then miss registry `types.ts` files, so the customize panel opens empty. `import.meta.glob` is emitted from `app/generated`, so `../../packages/ui` is written as `../../../../packages/ui`. After you change any root, **restart the dev server or rebuild** so the generated module is regenerated.

The generated output (`app/generated/preview-globs.ts` and `app/generated/sources-config.json`) is listed in `.gitignore`. Do not commit it.

### Copy-paste sample (placeholder scope)

Use your own package names and import prefixes. The sample intentionally uses `@workspace/*`, not any adopter’s real scope:

```ts
export default defineNuxtConfig({
  sources: {
    demoRoots: ["packages/registry/demos"],
    uiRoots: ["packages/ui"],
    installRoots: ["packages/ui"],
    display: {
      ui: "@workspace/ui/",
      components: "@workspace/registry/",
    },
    specifiers: {
      "@workspace/ui/": "packages/ui",
      "@workspace/registry/": "packages/registry/demos",
      "@/": "app",
      "~/": "app",
    },
  },
});
```

## Content name lookup

A **content name** (for example `ButtonDemo` or `border-beam/basic`) is not a filesystem path. The preview and the code tab use the same list, and the first existing file wins:

1. For each demo root: `{root}/{name}.vue`, then `{root}/{name}/index.vue`
2. For each UI root: `{root}/{name.toLowerCase()}/{name}.vue`, then `{root}/{name}.vue`
3. For each demo root: `{root}/{name}Demo.vue`

Slashes in `name` are path segments, so `border-beam/basic` resolves to `{root}/border-beam/basic.vue`.

A string that points at an **existing file inside a readable root** is a **source path** (for example `app/components/demo/ButtonDemo.vue` or `packages/ui/button/Button.vue`). The source API and manual install use source paths. Content names such as `ButtonDemo` and `border-beam/basic` stay names, not paths.

Readable roots for the API are the union of demo roots, UI roots, install roots, and `app/components` (so app-local components remain addressable even when you replace every configured root).

## Workspace commands

Run the docs app from the monorepo root with your package name (placeholder `@acme/docs`):

```bash
# pnpm
pnpm --filter @acme/docs dev

# npm workspaces
npm run dev -w @acme/docs

# Yarn workspaces
yarn workspace @acme/docs dev
```

## Reference: Sulaf monorepo

[Sulaf](https://github.com/hetari/sulaf) vendors this app as `apps/docs` with:

- `sources.demoRoots`: `../../packages/registry/src/examples` (registry live demos, not `app/components/demo`)
- `sources.uiRoots`: `../../packages/ui/src/components/ui`
- `sources.componentRoots`: `../../packages/registry/src/components` (so demos can import prop types from registry components such as `BorderBeam`)
- Specifier targets use the same `../../packages/...` paths
- UI imports in app code: `@sulaf/ui/components/ui/...` (not `@/components/ui`)
- No `apps/docs/packages` symlink. Workspace packages stay at the repo `packages/` directory only
- Sync policy: selective upstream pulls that never overwrite Sulaf `content/**`, landing, or monorepo `nuxt.config.ts` (see Sulaf `apps/docs/UPSTREAM.md`)

## What stays outside `sources`

Register the shared UI package in normal Nuxt config—**not** in `sources`:

- `alias` for package imports
- `components` dirs / `pathPrefix` for auto-registration
- `build.transpile` when the UI package ships untranspiled Vue

Once the UI package is registered, **Label**, **Switch**, and **Slider** in the customize panel resolve like any other primitive from that package. In the standalone template they live under `app/components/ui` because there is no separate UI package.

### Docs code blocks and scrolling

Stock `app/components/ui/code-block/CodeBlockContent.vue` matches upstream shadcn-vue (`overflow-auto` on the `<pre>`). Docs previews use `DocsCodeBlockContent.vue` with `DocsScrollArea.vue` (Reka scrollbars + `scroll-fade-*` on the viewport) so source under component previews scrolls without native scrollbars.

## Preview customize and `replay`

- Controls come from the `defineProps` of the demo file. A demo without typed props has no controls button.
- Type imports must be relative `import type` statements. Specifiers such as `@workspace/ui/` are not followed.
- **`replay`** remounts the preview.

The `display` setting controls the import paths shown in the code tab.

In the browser, demos whose path contains `/examples/` are preloaded when the page is idle, so component pages open faster.

## Files to skip when vendoring or syncing upstream

Treat these as template-only unless you deliberately want to track them in the adopter repo:

- Changesets and changelog tooling
- Husky hooks and commitlint config
- The Bun lockfile (`bun.lock`) when the monorepo uses another package manager
- `components.json` (shadcn CLI) when primitives live in a package
- This template’s ESLint config when the monorepo owns linting
- The **entire in-app** `app/components/ui` tree when primitives live in a UI package
- Template ops assets such as `black.png` / `white.png` and Renovate config

Keep your own `app/lib/siteConfig.ts`, content, and monorepo package manager choice.

## Reporting gaps

Open an issue on [shadcn-docs-template](https://github.com/hetari/shadcn-docs-template) if `sources` or adoption docs miss a layout you need before forking large pieces of the preview stack.