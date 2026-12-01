# Adopting This Template in a Monorepo

Downstream projects (for example [Sulaf](https://github.com/hetari/sulaf)) vendor this app under a path such as `apps/docs` and track upstream with a local `UPSTREAM.md`.

## What adopters typically change

- **Package manager**: keep your monorepo tool (`pnpm`, `npm`, etc.); do not require Bun from upstream.
- **UI location**: move `app/components/ui` into a shared package and register it from `nuxt.config` `components` + `alias`.
- **Demos / registry**: replace `app/components/demo` with a workspace package that exports `resolveDemoComponent` / `resolveDemoSource`.
- **Content SQLite**: Nuxt Content `experimental.sqliteConnector` may need `better-sqlite3` when you are not on Bun.
- **Preview customize** (`usePreviewCustomize`): `import.meta.glob` paths must include your shared UI and demo directories; see Sulaf’s fork for an example.
- **Site metadata**: keep your own `app/lib/siteConfig.ts` (name, URLs, GitHub).

## Syncing from upstream

Adopters maintain **Last Synced Commit** in their `UPSTREAM.md` and merge template changes manually when `git format-patch` does not apply.

Template-only files adopters usually **skip**:

- `bun.lock`, Bun-specific scripts, and `@nuxt/eslint` if the monorepo uses another linter.
- In-app `app/components/ui` when primitives live in a package.

## Reporting gaps

If you need template support for monorepo globs or adoption docs, open an issue on [shadcn-docs-template](https://github.com/hetari/shadcn-docs-template) before forking large composables such as `usePreviewCustomize`.