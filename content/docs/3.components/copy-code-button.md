---
title: CopyCodeButton
description: A button component for copying code with drawer and dialog variants for different screen sizes.
component: true
links:
  shadcn-vue:
    Drawer: https://www.shadcn-vue.com/docs/components/drawer
    Dialog: https://www.shadcn-vue.com/docs/components/dialog
  Vaul Vue:
    Repository: https://github.com/unovue/vaul-vue
---

The `CopyCodeButton` component provides a responsive way to copy code, showing a drawer on mobile and a dialog on desktop.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import CopyCodeButton from '~/components/CopyCodeButton.vue'
</script>

<template>
  <CopyCodeButton />
</template>
```

## Features

- **Responsive**: Drawer on mobile, dialog on desktop
- **Customizable**: Supports different button sizes and custom slot content

## API Reference

### CopyCodeButton

| Prop    | Type                    | Default     | Description                |
| ------- | ----------------------- | ----------- | -------------------------- |
| `class` | `HTMLAttributes["class"]` | `undefined` | Custom CSS classes         |
| `size`  | `ButtonVariants["size"]` | `undefined` | Button size variant        |

### Slots

| Slot      | Description                                                |
| --------- | ---------------------------------------------------------- |
| `default` | Code or custom content to display in the drawer and dialog |

## Behavior

- Mobile: Opens a drawer from the bottom
- Desktop: Opens a dialog modal
- Renders custom code or content via the default slot
