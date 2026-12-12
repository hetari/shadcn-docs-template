---
title: CommandMenuItem
description: A menu item component for the command menu with visibility filtering and highlight detection.
component: true
links:
  shadcn-vue:
    Command: https://www.shadcn-vue.com/docs/components/command
  Reka UI:
    Listbox: https://reka-ui.com/docs/components/listbox
  VueUse:
    useMutationObserver: https://vueuse.org/core/useMutationObserver/
    reactiveOmit: https://vueuse.org/shared/reactiveOmit/
---

The `CommandMenuItem` component is a specialized menu item for use within the `CommandMenu` component.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import CommandMenuItem from '~/components/CommandMenuItem.vue'
</script>

<template>
  <CommandMenuItem
    value="Search Item"
    :keywords="['search', 'find']"
    @select="handleSelect"
    @highlight="handleHighlight"
  >
    Search Item
  </CommandMenuItem>
</template>
```

## Features

### Visibility Filtering

Automatically shows/hides based on search query:

- Matches against `value` prop
- Also matches against `keywords` array
- Case-insensitive matching

### Highlight Detection

Emits `highlight` event when item is highlighted (hovered or keyboard navigated).

## API Reference

### CommandMenuItem

| Prop      | Type                    | Default     | Description                                    |
| --------- | ----------------------- | ----------- | ---------------------------------------------- |
| `value`   | `string`                | *(Required)* | The searchable value for this item            |
| `keywords`| `string[]`              | `undefined` | Additional keywords for search matching        |
| `class`   | `HTMLAttributes["class"]` | `undefined` | Custom CSS classes                             |

### Events

| Event     | Description                                    |
| --------- | ---------------------------------------------- |
| `select`  | Emitted when item is selected                  |
| `highlight` | Emitted when item is highlighted (hover/keyboard) |

## Integration

This component is typically used within `CommandMenu` and works with the command menu's filter state.
