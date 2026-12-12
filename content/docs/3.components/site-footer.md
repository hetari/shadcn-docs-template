---
title: SiteFooter
description: A footer component for the documentation site.
component: true
---

The `SiteFooter` component provides a simple footer for your documentation site.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import SiteFooter from '~/components/SiteFooter.vue'
</script>

<template>
  <SiteFooter />
</template>
```

## API Reference

### SiteFooter

No props. Displays copyright text.

## Styling

- Uses CSS variable for height: `--footer-height`
- Centered text
- Muted foreground color
- Responsive text sizes
- Background adapts to body classes

## Customization

To customize the footer content, edit `SiteFooter.vue`:

```vue showLineNumbers
<template>
  <footer>
    <div>
      <span>&copy; Your Site Name</span>
      <!-- Add more content here -->
    </div>
  </footer>
</template>
```

## Layout Integration

The footer height is controlled by the `SiteBody` component's CSS variables.
