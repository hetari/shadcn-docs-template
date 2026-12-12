---
title: DocsSidebar
description: A sidebar component for documentation navigation with sections and page links.
component: true
links:
  shadcn-vue:
    Sidebar: https://www.shadcn-vue.com/docs/components/sidebar
  Nuxt:
    Content navigation: https://content.nuxt.com/docs/utils/query-collection-navigation
---

The `DocsSidebar` component provides a navigation sidebar for documentation pages with a pinned group and one group for each content folder.


## Usage

```vue showLineNumbers
<template>
  <DocsSidebar />
</template>
```

The component takes no props. It reads the groups from `useNavGroups()` and marks the page of the current route.

## Features

### Groups

- The first group holds the pages in `NAVIGATION.pinned.paths`
- Each content folder in `content/docs/` is one more group
- Pages are in alphabetical order of their file names; a numeric prefix (`1.getting-started`) forces an order
- Icons come from front matter `navigation.icon`
- Custom link titles come from `navigation.title`
- `new`, `beta`, and `soon` show a text badge

### Filtering

Set `hiddenGroups` or `hiddenPages` in `NAVIGATION` in `app/lib/navigation.ts`, or add `hide: true` to a page. See [Customizing the Template](/docs/customization/customization).

## API Reference

### NavigationItem

`NavigationItem` is the shape of one entry in the content tree. It is defined in `app/lib/navigation.ts`.

| Property | Type | Description |
| --- | --- | --- |
| `title` | `string` | Section or page title |
| `path` | `string` | Route path |
| `children` | `NavigationItem[]` | Child items |
| `navigation` | `{ title?: string; icon?: string }` | Custom title and icon |
| `new` | `boolean` | Shows a "New" badge |
| `beta` | `boolean` | Shows a "Beta" badge |
| `soon` | `boolean` | Shows a "Soon" badge |
| `hide` | `boolean` | Hides the page from the menus |

## Customization

### Styling

The sidebar uses Tailwind classes and can be customized:

- Sticky positioning at the top
- Scrollable content area
- Blur effects at top and bottom
- Responsive visibility (hidden on mobile, shown on desktop)

### Icons

Icons are displayed using the `LucideIcon` component. Set icons in your markdown frontmatter:

```yaml
---
title: My Page
navigation:
  icon: "book-open"
---
```
