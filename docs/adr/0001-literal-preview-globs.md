---
status: accepted
---

# Literal globs for preview files

Vite accepts only string literals in `import.meta.glob`. Adopters still keep demos and primitive components outside `app/components`. The template reads demo roots and UI roots from `nuxt.config` when the dev server or build starts, and generates a module where those directories are literal glob arguments. `usePreviewCustomize` imports that module. Adopters do not edit it, and they do not edit `usePreviewCustomize`.

Changing a root takes effect after a restart.

## Considered options

- Pass the configured directories into `import.meta.glob` at runtime. Vite rejects non-literal arguments.
- Keep a small glob file that each adopter edits by hand. Every template sync has to re-apply that file.
- Export resolver functions from the demo package. That copies one path rule into every adopter: a demo named `border-beam/basic` is `{demo root}/border-beam/basic.vue`.
