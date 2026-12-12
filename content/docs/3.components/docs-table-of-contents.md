---
title: DocsTableOfContents
description: A table of contents component that automatically generates from page headings with active section highlighting.
component: true
links:
  shadcn-vue:
    Dropdown Menu: https://www.shadcn-vue.com/docs/components/dropdown-menu
  MDN:
    IntersectionObserver: https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver
---

The `DocsTableOfContents` component automatically generates a table of contents from the headings in your documentation page and highlights the currently visible section.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import DocsTableOfContents from '~/components/DocsTableOfContents.vue'
import type { Toc } from '@nuxt/content'

const toc: Toc = {
  title: "Page Title",
  depth: 1,
  searchDepth: 3,
  links: [
    {
      id: "heading-1",
      depth: 2,
      text: "Heading 1",
      children: [
        {
          id: "heading-1-1",
          depth: 3,
          text: "Subheading 1.1",
        },
      ],
    },
  ],
}
</script>

<template>
  <DocsTableOfContents :toc="toc" />
</template>
```

## Variants

The component supports two display variants:

### List Variant (Default)

Displays as a vertical list on the side:

```vue showLineNumbers
<template>
  <DocsTableOfContents :toc="toc" variant="list" />
</template>
```

### Dropdown Variant

Displays as a dropdown button on mobile:

```vue showLineNumbers
<template>
  <DocsTableOfContents :toc="toc" variant="dropdown" />
</template>
```

## Features

### Active Section Highlighting

The component automatically highlights the currently visible section using `IntersectionObserver`:

- Monitors all heading elements on the page
- Updates active state as user scrolls
- Uses `rootMargin: "0% 0% -80% 0%"` for accurate detection

### Flattened Structure

The component shows all heading levels in one list. Deeper headings have more indent.

The list scrolls by itself to keep the active heading visible.

### Smooth Scrolling

Clicking a TOC item smoothly scrolls to the corresponding heading using anchor links.

## API Reference

### DocsTableOfContents

| Prop     | Type                    | Default   | Description                                    |
| -------- | ----------------------- | --------- | ---------------------------------------------- |
| `toc`    | `Toc`                   | *(Required)* | Table of contents data from Nuxt Content    |
| `variant`| `"dropdown" \| "list"` | `"list"`  | Display variant                                |
| `class`  | `HTMLAttributes["class"]` | `undefined` | Custom CSS classes                           |

### Toc

| Property | Type        | Description                    |
| -------- | ----------- | ------------------------------ |
| `title`  | `string`    | Page title                     |
| `depth`  | `number`    | Maximum heading depth           |
| `links`  | `TocLink[]` | Array of heading links          |

### TocLink

| Property | Type       | Description                    |
| -------- | ---------- | ------------------------------ |
| `id`     | `string`   | Heading ID (anchor)            |
| `text`   | `string`   | Heading text                   |
| `depth`  | `number`   | Heading depth (2-6)            |
| `children`| `TocLink[]` | Child headings (nested)       |

## Customization

### Styling

The component uses Tailwind classes for styling:

- Different indent for each depth (`tocLinkIndentClass` in `app/lib/flatten-toc-links.ts`)
- Active state styling (`data-[active=true]:text-foreground`)
- Hover effects
- Responsive visibility

### Intersection Observer

The component uses the browser `IntersectionObserver` to track headings. Change the `rootMargin` in the component if you need to.
