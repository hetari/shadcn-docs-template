---
title: CopyButton
description: A button component that copies text to the clipboard with visual feedback.
featured: true
component: true
links:
  shadcn-vue:
    Button: https://www.shadcn-vue.com/docs/components/button
    Tooltip: https://www.shadcn-vue.com/docs/components/tooltip
  VueUse:
    useClipboard: https://vueuse.org/core/useClipboard/
  Nuxt:
    useAnnouncer: https://nuxt.com/docs/4.x/api/composables/use-announcer
---

::component-preview
---
name: CopyButtonDemo
description: Copy button examples
---
::

The `CopyButton` component provides a convenient way to copy text to the clipboard with visual feedback using a tooltip.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import CopyButton from '~/components/CopyButton.vue'
</script>

<template>
  <CopyButton value="Text to copy" />
</template>
```

## Examples

### Basic

::component-preview
---
name: CopyButtonDemo
class: mb-4
---
::

### Custom Tooltip

You can customize the tooltip text:

```vue showLineNumbers
<template>
  <CopyButton 
    value="Text to copy" 
    tooltip="Click to copy this text" 
  />
</template>
```

### Variants

The button supports different variants:

```vue showLineNumbers
<template>
  <CopyButton value="Ghost variant" variant="ghost" />
  <CopyButton value="Default variant" variant="default" />
</template>
```

## API Reference

### CopyButton

| Prop      | Type                    | Default              | Description                                    |
| --------- | ----------------------- | -------------------- | ---------------------------------------------- |
| `value`   | `string`                | `""`                 | The text value to copy to clipboard           |
| `tooltip` | `string`                | `"Copy to Clipboard"` | Tooltip text displayed on hover                |
| `variant` | `ButtonVariants["variant"]` | `"ghost"`        | Button variant style                           |
| `class`   | `HTMLAttributes["class"]` | `undefined`      | Custom CSS classes                             |

## Behavior

- Shows a **Copy** icon by default
- Changes to a **Check** icon when copied
- Tooltip changes from "Copy to Clipboard" to "Copied" after copying
- Uses VueUse's `useClipboard` composable for clipboard functionality
- Positioned absolutely by default (top-right of parent)

## Use Cases

Common use cases for `CopyButton`:

- Code blocks
- API keys or tokens
- Configuration snippets
- Command examples
- Any text that users need to copy
