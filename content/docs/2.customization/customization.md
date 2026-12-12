---
title: Customizing the Template
description: How to change this template to make it yours.
links:
  Lucide:
    Icons: https://lucide.dev/icons/
  Nuxt:
    Content: https://content.nuxt.com/
---

This guide walks you through every touchpoint you need to personalize this template — from navigation links to the command menu search palette.

## Site Configuration

The central place for branding and links is `app/lib/siteConfig.ts`. Update these values **first**:

```ts
// app/lib/siteConfig.ts
export const siteConfig: SiteConfig = {
  name: "My Project", // screen reader label of the logo
  description: "A short description of your project.",
  url: "https://github.com/you/my-project",
  links: {
    github: "https://github.com/you/my-project",
    x: "https://x.com/you",
    githubAPI: "https://api.github.com/repos/you/my-project",
  },
};
```

---

## Navigation & Sidebar Configuration

All navigation settings are in one object, `NAVIGATION`, in `app/lib/navigation.ts`. The header, desktop sidebar, mobile menu, command menu, and section lists read it.

```ts
// app/lib/navigation.ts
export const NAVIGATION = {
  home: { name: "Home", href: "/" },
  /** Header links, in this order. */
  main: {
    docs: { name: "Docs", href: "/docs/getting-started/introduction" },
    components: { name: "Components", href: "/docs/components" },
  },
  /** The first sidebar group. A page listed here leaves its content folder group. */
  pinned: {
    label: "Sections",
    paths: [
      "/docs/getting-started/introduction",
      "/docs/getting-started/installation",
      "/docs/components",
    ],
  },
  /** Page paths to leave out of every menu. Front matter `hide: true` does the same. */
  hiddenPages: [] as string[],
  /** Content folder titles to leave out of every menu. */
  hiddenGroups: [] as string[],
};
```

Page titles, icons, and badges are not set here. They come from each page's front matter in `content/docs/`.

### How the Sidebar Works

The sidebar has two layers:

1. **Pinned group**: the pages in `NAVIGATION.pinned.paths`, under `NAVIGATION.pinned.label`.
2. **Content folders**: one group for each folder in `content/docs/`, without the pinned pages.

A pinned page is never shown twice. A group with no pages is hidden, unless the folder is marked `soon`. Set `pinned.paths` to `[]` to show only the content folders.

---

### Organizing Content Folders & Pages

Nuxt Content builds your sidebar hierarchy from `content/docs/`:

1. **Ordering Folders & Pages**: Pages are in alphabetical order of their file names, so a new page needs no number. To force an order, add a numeric prefix:
   - Folders: `1.getting-started/`, `2.customization/`, `3.components/`
   - Files: `1.introduction.md`, `2.installation.md`

   Nuxt Content removes the prefix from the URL, so you can add or change a number and keep the same links. If a folder has 10 or more numbered files, use two digits (`01.`, `02.`).

   The pinned group is different: it follows the order of `NAVIGATION.pinned.paths`.

2. **Custom Group Names**:
   - By default, folder names are converted to titles (e.g. `1.getting-started` becomes "Getting Started").
   - To customize the folder's title or icon, add a `.navigation.yml` inside the folder:
     ```yaml
     # content/docs/1.getting-started/.navigation.yml
     title: Getting Started
     icon: square-play
     ```

3. **Custom Page Title in Sidebar**:
   If a page's `<h1>` title is long (e.g., "Overview of Built-in Components") but you want a short label in the sidebar (e.g., "Overview"), add `navigation.title` to the page's YAML frontmatter:
   ```yaml
   ---
   title: Overview of Built-in Components
   navigation:
     title: Overview
     icon: blocks
   ---
   ```

4. **Sidebar Badges and Icons**:
   Add indicators directly in the page frontmatter:
   ```yaml
   ---
   title: DocTabs
   navigation:
     icon: panels-top-left
   new: true    # Displays a "New" badge
   beta: true   # Displays a "Beta" badge
   soon: true   # Displays "Soon" badge
   hide: true   # Completely hides this page from the sidebar
   ---
   ```

---

### Hiding Groups and Pages

1. **One page, in front matter**: add `hide: true`.
2. **One page, in config**: add its path to `NAVIGATION.hiddenPages`.
3. **A whole group**: add the folder title to `NAVIGATION.hiddenGroups` (case-insensitive).

---

### Desktop Navigation

**File:** `app/components/MainNav.vue`

Shows the links in `NAVIGATION.main` in the header.

### Mobile Navigation

**File:** `app/components/MobileNav.vue`

The mobile menu shows:

1. **Menu**: `NAVIGATION.home` and the `NAVIGATION.main` links.
2. **Groups**: the same groups as the desktop sidebar.

---

### Quick Reference

| What to Change | Edit This File | Setting |
| --- | --- | --- |
| Header links | `app/lib/navigation.ts` | `NAVIGATION.main` |
| Pinned sidebar links | `app/lib/navigation.ts` | `NAVIGATION.pinned.paths` |
| Pinned group title | `app/lib/navigation.ts` | `NAVIGATION.pinned.label` |
| Hide a sidebar group | `app/lib/navigation.ts` | `NAVIGATION.hiddenGroups` |
| Hide a page path | `app/lib/navigation.ts` | `NAVIGATION.hiddenPages` |
| Hide a page | Page front matter | `hide: true` |
| Sidebar link title | Page front matter | `navigation.title` |
| Sidebar link icon | Page front matter | `navigation.icon` |
| "New", "Beta", "Soon" badge | Page front matter | `new`, `beta`, `soon` |
| Order of sections and pages | `content/docs/` | Alphabetical by file name; numeric prefixes (`1.`, `2.`) force an order |

---

## Command Menu Search

**File:** `app/components/CommandMenu.vue`

The command palette opens via :ContentKbd[⌘ K] (Mac) or :ContentKbd[Ctrl K] (Windows/Linux). It uses a hybrid search model combining static navigation items and dynamic API results.

### How it works

1. **Static Navigation**: The command menu reads `NAVIGATION.main` and `useNavGroups()` itself.
2. **Dynamic Search**: Real-time results are fetched from `/api/search` via the `useSearch` composable as you type.
3. **Actions**: Special commands like "click to copy" are hardcoded within the command list.

### Adding Custom Items to Search

To add custom searchable items that aren't documentation pages:

1. **Static Groups**: Add a new `<CommandGroup>` inside `<CommandList>` in `CommandMenu.vue`.
2. **Global Search**: Ensure your data is indexed in the search backend if you want it to appear in the "Search Results" section.
3. **Prop Injections**: If you want to pass local data, add a new prop to the `Props` type in `CommandMenu.vue` and pass it from `SiteHeader.vue`.
