---
title: LucideIcon
description: A wrapper component for Lucide icons that supports multiple naming conventions.
component: true
links:
  Lucide:
    Icons: https://lucide.dev/icons/
    Vue package: https://lucide.dev/guide/vue
---

The `LucideIcon` component provides a flexible way to use Lucide icons with support for different naming conventions.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import LucideIcon from '~/components/LucideIcon.vue'
</script>

<template>
  <LucideIcon name="icon-home" />
  <LucideIcon name="lucide:home" />
  <LucideIcon name="home" />
</template>
```

## Features

### Multiple Naming Conventions

Supports three naming formats:

- `icon-*` (e.g., `icon-home`)
- `lucide:*` (e.g., `lucide:home`)
- Direct name (e.g., `home`)

### Automatic Conversion

Converts kebab-case to PascalCase:

- `arrow-left` → `ArrowLeft`
- `user-circle` → `UserCircle`

## API Reference

### LucideIcon

| Prop    | Type     | Description                          |
| -----   | -------- | ------------------------------------ |
| `name`  | `string` | Icon name in any supported format    |
| `class` | `string` | Custom CSS classes                    |

## Examples

### Basic Usage

```vue showLineNumbers
<template>
  <LucideIcon name="home" />
</template>
```

### With Prefix

```vue showLineNumbers
<template>
  <LucideIcon name="icon-edit" />
  <LucideIcon name="lucide:settings" />
</template>
```

### Kebab Case

```vue showLineNumbers
<template>
  <LucideIcon name="arrow-left" />
  <LucideIcon name="user-circle" />
</template>
```

## Integration

This component is used throughout the template for:

- Navigation icons in sidebar
- Page icons in frontmatter
- Component icons

Set icons in markdown frontmatter:

```yaml
---
title: My Page
---
```
