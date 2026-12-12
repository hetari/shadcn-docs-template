---
title: OgImage (Custom)
description: A custom Open Graph image component for social media sharing.
component: true
links:
  Nuxt:
    OG Image: https://nuxtseo.com/docs/og-image/getting-started/introduction
---

The `Custom` component (in `OgImage` folder) provides a custom Open Graph image template for social media sharing.

## Usage

The Nuxt OG Image module renders this component with Takumi. The docs page selects it:

```ts
// app/pages/docs/[...slug].vue
defineOgImage("Custom", {
  title: () => page.value?.title,
  description: () => page.value?.description,
})
```

The image size is set in `ogImage.defaults` in `nuxt.config.ts`.

## Features

- Custom design with borders and decorations
- Vue logo indicator
- Responsive typography
- Text balance for better wrapping
- Geist font family

## Props

| Prop         | Type     | Description                          |
| ------------ | -------- | ------------------------------------ |
| `title`      | `string` | Page title                           |
| `description`| `string` | Page description                     |

## Styling

- Black background with white text
- Dashed border decorations
- Vue logo in bottom-right
- Responsive font sizes based on title length
- Centered content layout

## Customization

Edit `app/components/OgImage/Custom.takumi.vue` to customize:

- Colors and backgrounds
- Layout and spacing
- Typography
- Logo or branding elements
