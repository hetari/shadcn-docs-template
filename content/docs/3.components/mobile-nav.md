---
title: MobileNav
description: Mobile navigation component with hamburger menu and full-screen overlay.
component: true
links:
  shadcn-vue:
    Popover: https://www.shadcn-vue.com/docs/components/popover
  Reka UI:
    Popover: https://reka-ui.com/docs/components/popover
---

The `MobileNav` component provides a mobile-friendly navigation menu with a hamburger button and full-screen overlay.

## Usage

```vue showLineNumbers
<template>
  <MobileNav class="flex lg:hidden" />
</template>
```

## Features

### Hamburger Menu

- Animated hamburger icon
- Transforms to X when open
- Touch-friendly target size

### Navigation Sections

1. **Menu**: `NAVIGATION.home` and the `NAVIGATION.main` links
2. **Groups**: the groups from `useNavGroups()`, the same as the desktop sidebar

### Full-Screen Overlay

- Full viewport height and width
- Backdrop blur effect
- Scrollable content
- Large, touch-friendly links

## API Reference

### MobileNav

| Prop | Type | Description |
| --- | --- | --- |
| `class` | `HTMLAttributes["class"]` | Custom CSS classes |

## Styling

- Large text sizes (text-2xl) for readability
- Generous spacing (gap-12, gap-4, gap-3)
- Section labels with muted foreground
- Icon support for navigation items

## Configuration

Edit `NAVIGATION` in `app/lib/navigation.ts`.
