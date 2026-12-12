---
title: Callout
description: Displays a callout or alert box for important information, warnings, tips, and more.
featured: true
component: true
links:
  shadcn-vue:
    Alert: https://www.shadcn-vue.com/docs/components/alert
  Lucide:
    Icons: https://lucide.dev/icons/
---

::component-preview
---
name: CalloutDemo
description: A basic callout
---
::

## Usage

```vue showLineNumbers
<script setup lang="ts">
import Callout from '~/components/content/Callout.vue'
</script>

<template>
  <Callout type="info">
    This is an info callout.
  </Callout>
</template>
```

## Examples

### Default

::component-preview
---
name: CalloutDemo
class: mb-4
---
::

### Info

::component-preview
---
name: CalloutInfo
class: mb-4
---
::

### Warning

::component-preview
---
name: CalloutWarning
class: mb-4
---
::

### Error

::component-preview
---
name: CalloutError
class: mb-4
---
::

### Success

::component-preview
---
name: CalloutSuccess
class: mb-4
---
::

### Note

::component-preview
---
name: CalloutNote
class: mb-4
---
::

### Tip

::component-preview
---
name: CalloutTip
class: mb-4
---
::

### Danger

::component-preview
---
name: CalloutDanger
class: mb-4
---
::

### With Title

You can add a title to make important information stand out:

::component-preview
---
name: CalloutWithTitle
class: mb-4
---
::

```vue showLineNumbers
<template>
  <Callout type="info" title="Important Notice">
    This callout has a title.
  </Callout>
</template>
```

### Without Icon

You can disable the icon by setting the `icon` prop to `false`:

::component-preview
---
name: CalloutNoIcon
class: mb-4
---
::

```vue showLineNumbers
<template>
  <Callout type="info" :icon="false">
    This callout has no icon.
  </Callout>
</template>
```

## API Reference

### Callout

The `Callout` component is used to display important information, warnings, tips, and alerts in your documentation.

| Prop     | Type                                                                                                                              | Default     | Description                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------- |
| `type`   | `"default" \| "info" \| "warning" \| "error" \| "success" \| "note" \| "tip" \| "danger"`                                        | `"default"` | The type of callout, which determines styling |
| `title`  | `string`                                                                                                                          | `undefined` | Optional title displayed above the content     |
| `icon`   | `boolean`                                                                                                                         | `true`      | Whether to show the icon                        |
| `class`  | `HTMLAttributes["class"]`                                                                                                        | `undefined` | Custom CSS classes                              |
