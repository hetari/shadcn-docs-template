---
title: MainNav
description: Desktop navigation component that displays navigation items horizontally.
component: true
links:
  shadcn-vue:
    Button: https://www.shadcn-vue.com/docs/components/button
  Nuxt:
    NuxtLink: https://nuxt.com/docs/4.x/api/components/nuxt-link
---

The `MainNav` component provides horizontal desktop navigation.

## Usage

```vue showLineNumbers
<template>
  <MainNav class="hidden lg:flex" />
</template>
```

## Features

- Horizontal layout for desktop
- Active state highlighting
- Hover effects
- Responsive (hidden on mobile)

## API Reference

### MainNav

| Prop | Type | Description |
| --- | --- | --- |
| `class` | `HTMLAttributes["class"]` | Custom CSS classes |

## Styling

- Active link uses `text-primary`
- Inactive links use `text-muted-foreground`
- Hover effect with `hover:text-primary`
- Ghost button variant

## Configuration

The links come from `NAVIGATION.main` in `app/lib/navigation.ts`.
