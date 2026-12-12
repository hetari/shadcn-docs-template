---
title: SiteHeader
description: The main site header component with navigation, search, and utility buttons.
component: true
---

The `SiteHeader` component is the main header for your documentation site, providing navigation, search functionality, and utility buttons.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import SiteHeader from '~/components/SiteHeader.vue'
</script>

<template>
  <SiteHeader />
</template>
```

## Features

### Navigation

The header includes:

- **Logo**: Clickable logo that links to home
- **Main Navigation**: Desktop navigation menu
- **Mobile Navigation**: Hamburger menu for mobile devices
- **Command Menu**: Search functionality (⌘ K / Ctrl K)

### Utility Buttons

- **GitHub Link**: Link to your GitHub repository with star count
- **Twitter Link**: Link to your X profile
- **Site Config**: Toggle layout (fixed/full width), shown on very wide screens
- **Mode Switcher**: Toggle between light and dark mode

### Responsive Design

- Mobile: Shows hamburger menu, hides desktop nav
- Desktop: Shows full navigation and all utilities
- Sticky positioning at the top of the page

## Structure

The header is composed of several child components:

```vue showLineNumbers
<template>
  <header>
    <!-- Mobile Navigation -->
    <MobileNav />
    
    <!-- Logo -->
    <Button as-child>
      <NuxtLink to="/">
        <img src="/logo.svg" alt="">
      </NuxtLink>
    </Button>
    
    <!-- Main Navigation -->
    <MainNav />
    
    <!-- Right Side Utilities -->
    <CommandMenu />
    <GitHubLink />
    <TwitterLink />
    <SiteConfig />
    <ModeSwitcher />
  </header>
</template>
```

## Configuration

- Branding and links: `app/lib/siteConfig.ts`
- Header links: `NAVIGATION.main` in `app/lib/navigation.ts`

## API Reference

### SiteHeader

The `SiteHeader` component takes no props.

## Customization

### Styling

The header uses:

- Sticky positioning (`sticky top-0 z-50`)
- Background color (`bg-background`)
- Container wrapper for responsive width
- Height variable (`--header-height`)

### Customizing Logo

Replace the logo image:

1. Add your logo to `public/logo.svg`
2. Or update the image source in `SiteHeader.vue`

### Hiding Components

You can conditionally hide components:

```vue showLineNumbers
<template>
  <SiteConfig v-if="showConfig" />
</template>
```

## Related Components

- `MainNav` - Desktop navigation
- `MobileNav` - Mobile navigation menu
- `CommandMenu` - Search command palette
- `GitHubLink` - GitHub repository link
- `SiteConfig` - Layout toggle
- `ModeSwitcher` - Theme toggle
