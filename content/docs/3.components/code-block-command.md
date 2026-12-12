---
title: CodeBlockCommand
description: A component that displays code commands with package manager tabs (npm, yarn, pnpm, bun).
component: true
links:
  shadcn-vue:
    Tabs: https://www.shadcn-vue.com/docs/components/tabs
  Reka UI:
    Tabs: https://reka-ui.com/docs/components/tabs
---

The `CodeBlockCommand` component automatically converts installation commands to different package managers and displays them in tabs.

## Usage

```vue showLineNumbers
<script setup lang="ts">
import CodeBlockCommand from '~/components/content/CodeBlockCommand.vue'
</script>

<template>
  <CodeBlockCommand code="npm install shadcn-vue" />
</template>
```

## Features

### Automatic Conversion

The component automatically converts commands:

- `npm install` → `yarn add`, `pnpm add`, `bun add`
- `npx create-*` → `yarn create`, `pnpm create`, `bun create`
- `npx` → `yarn dlx`, `pnpm dlx`, `bunx`
- `npm run` → `yarn`, `pnpm`, `bun`

### Package Manager Selection

Users can switch between package managers using tabs, and their selection is saved in `useConfig()`.

## API Reference

### CodeBlockCommand

| Prop  | Type     | Description                          |
| ----- | -------- | ------------------------------------ |
| `code`| `string` | The command code to display and convert |

## Supported Commands

- `npm install <package>`
- `npx create-<template>`
- `npm create <template>`
- `npx <command>`
- `npm run <script>`

## Styling

The component includes:

- Terminal icon indicator
- Syntax highlighting for bash
- Copy button overlay
- Responsive tab layout
