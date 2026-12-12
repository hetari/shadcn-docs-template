---
title: GitHubLink
description: A button component that links to your GitHub repository and displays the star count.
component: true
links:
  Nuxt:
    useAsyncData: https://nuxt.com/docs/4.x/api/composables/use-async-data
  VueUse:
    useLocalStorage: https://vueuse.org/core/useLocalStorage/
  GitHub:
    REST repositories: https://docs.github.com/en/rest/repos/repos
---

The `GitHubLink` component displays a link to your GitHub repository with a live star count.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import GitHubLink from '~/components/GitHubLink.vue'
</script>

<template>
  <GitHubLink />
</template>
```

## Features

### Star Count

- Gets the count from the GitHub API in the browser
- Shows counts of 1000 or more as `1.2k`
- Shows a skeleton until a count is available
- Keeps the count in `localStorage` for 30 minutes

### Configuration

```typescript
// app/lib/siteConfig.ts
export const siteConfig = {
  links: {
    github: "https://github.com/username/repo",
    githubAPI: "https://api.github.com/repos/username/repo",
  },
}
```

At deploy time, `NUXT_PUBLIC_GITHUB_REPO` (`owner/repo`) replaces the repository used for the star count.

## API Reference

### GitHubLink

No props. It reads `siteConfig`.
