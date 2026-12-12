---
title: DocsCopyPage
description: A component for copying page content and opening pages in external tools like ChatGPT, Claude, or viewing as Markdown.
component: true
links:
  shadcn-vue:
    Dropdown Menu: https://www.shadcn-vue.com/docs/components/dropdown-menu
    Popover: https://www.shadcn-vue.com/docs/components/popover
  VueUse:
    useClipboard: https://vueuse.org/core/useClipboard/
---

The `DocsCopyPage` component provides a button with dropdown menu for copying page content and opening it in external AI tools.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import DocsCopyPage from '~/components/DocsCopyPage.vue'

const rawbody = "# Content here"
</script>

<template>
  <DocsCopyPage :rawbody="rawbody" />
</template>
```

## Features

### Copy Page

Copies the entire page content (rawbody) to clipboard.

### External Tools

Opens the current page in:

- **Markdown View**: View the raw markdown file
- **ChatGPT**: Opens with a pre-filled prompt
- **Claude**: Opens with a pre-filled prompt

## API Reference

### DocsCopyPage

| Prop      | Type     | Description                                  |
| --------- | -------- | --------------------------------------------- |
| `rawbody` | `string` | The raw markdown content to copy to clipboard |

## Menu Items

The component provides these menu items:

1. **Markdown**: Links to `/raw{page.path}.md`
2. **ChatGPT**: Opens ChatGPT with page context
3. **Claude**: Opens Claude with page context

## Customization

The component uses a popover on mobile and dropdown menu on desktop for better UX.
