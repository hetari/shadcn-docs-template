---
title: CommandMenu
description: A command palette component for searching documentation, navigating pages, and executing commands.
featured: true
component: true
links:
  shadcn-vue:
    Command: https://www.shadcn-vue.com/docs/components/command
    Dialog: https://www.shadcn-vue.com/docs/components/dialog
  Reka UI:
    Dialog: https://reka-ui.com/docs/components/dialog
    Listbox: https://reka-ui.com/docs/components/listbox
  VueUse:
    useClipboard: https://vueuse.org/core/useClipboard/
---

The `CommandMenu` component provides a powerful command palette interface (similar to VS Code's command palette) that allows users to search documentation, navigate pages, and execute commands quickly.

::component-preview
---
name: CommandMenuDemo
description: A command menu with search functionality
---
::

## Usage

```vue showLineNumbers
<template>
  <CommandMenu />
</template>
```

The menu reads `NAVIGATION.main` and `useNavGroups()`, so it needs no navigation props.

## Features

### Search Documentation

The built-in search allows for instantaneous querying across all documentation files using `server/api/search.get.ts` and the `useSearch` composable.

- **Fast & Debounced**: Queries are debounced by 300ms for responsiveness.
- **Full-Text Retrieval**: Searches titles, descriptions, paths, and raw body content.
- **Smart Excerpts**: Generates relevant text snippets for each match.
- **Versioned Caching**: The client clears its cache when the docs version changes.

### Keyboard Shortcuts

- **⌘ K** (Mac) or **Ctrl K** (Windows/Linux) - Open command menu
- **/** - Alternative shortcut to open command menu
- **⌘ C** or **Ctrl C** - Copy selected item when a copy payload is available
- **Enter** - Select highlighted item
- **Esc** - Close command menu

### Navigation

The command menu displays:

- **Pages**: Main navigation items
- **Documentation Tree**: Auto-generated from your content structure
- **Search Results**: Results from markdown file search
- **Actions**: Quick actions like "click to copy"

## Examples

### Basic Usage

::component-preview
---
name: CommandMenuDemo
class: mb-4
---
::

### With Blocks

You can add blocks to the command menu:

```vue showLineNumbers
<script setup lang="ts">
const blocks = [
  {
    name: "hero",
    description: "Hero section block",
    categories: ["marketing"],
  },
]
</script>

<template>
  <CommandMenu :blocks="blocks" />
</template>
```

## API Reference

### CommandMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `blocks` | `{ name: string; description: string; categories: string[] }[]` | `undefined` | Blocks to list in the menu |

## Customization

### Search Integration

The search functionality is powered by the `useSearch` composable (`app/composables/useSearch.ts`) and the server-side endpoint (`server/api/search.get.ts`):

- **API Endpoint**: `server/api/search.get.ts` handles the SQL querying via Nuxt Content.
- **Composable**: `app/composables/useSearch.ts` provides a reactive interface with `useMemoize` and a version check.
- **Deterministic Invalidation**: The client detects content changes via `/api/docs-version` and automatically purges stale results.
- **Limit**: Matches are capped at the 20 most relevant items.

### Styling

The command menu uses the shadcn-vue Dialog and Command components, which can be customized through CSS variables and Tailwind classes.
