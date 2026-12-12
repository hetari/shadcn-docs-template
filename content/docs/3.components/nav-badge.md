---
title: NavBadge
description: The "New", "Beta", and "Soon" badge shown next to menu items, and how to add your own.
component: true
new: true
links:
  shadcn-vue:
    Badge: https://www.shadcn-vue.com/docs/components/badge
---

The `NavBadge` component shows the status of a page or group. The desktop sidebar, mobile menu, and `ComponentsList` use it.

**File:** `app/components/NavBadge.vue`

## Usage

```vue showLineNumbers
<template>
  <NavBadge :item="{ new: true }" />
</template>
```

In most cases you do not use the component directly. Set a flag in the front matter of a page:

```yaml
---
title: My Page
new: true
---
```

## Badges

| Flag | Label | Color |
| --- | --- | --- |
| `soon` | Soon | Sky |
| `beta` | Beta | Orange |
| `new` | New | Emerald |

Only one badge shows. The order in the table is the priority.

## API Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `item` | `{ new?: boolean; beta?: boolean; soon?: boolean }` | *(Required)* | The flags of the page or group |
| `class` | `HTMLAttributes["class"]` | `undefined` | Custom CSS classes |

## Add a New Badge

This example adds a `deprecated` badge.

### 1. Add the badge

In `app/components/NavBadge.vue`, add the flag to the `item` type and an entry to `BADGES`. The position in the list is the priority.

```ts
const props = defineProps<{
  item: { new?: boolean; beta?: boolean; soon?: boolean; deprecated?: boolean };
  class?: HTMLAttributes["class"];
}>();

const BADGES = [
  {
    key: "deprecated",
    label: "Deprecated",
    color: "border-red-500/35 bg-red-500/12 text-red-900 dark:bg-red-500/18 dark:text-red-200",
  },
  // soon, beta, new
] as const;
```

### 2. Allow the front matter field

In `content.config.ts`, add the field to the schema:

```ts
deprecated: z.boolean().optional(),
```

### 3. Send the field to the menus

In `server/api/navigation.get.ts`, add the field to the list:

```ts
const data = await queryCollectionNavigation(event as any, "content", [
  "navigation",
  "new",
  "soon",
  "hide",
  "beta",
  "deprecated",
]);
```

### 4. Add the type

In `app/lib/navigation.ts`, add the field to `NavigationItem`:

```ts
deprecated?: boolean;
```

### 5. Use it

Restart the dev server, then add the flag to a page:

```yaml
---
title: Old Component
deprecated: true
---
```

A badge on a group title also needs the field in the `NavGroup` type and in `buildNavGroups()`, both in `app/lib/navigation.ts`.

## Add a New Menu Item

A menu item is a page. Create a Markdown file in a folder of `content/docs/`:

```md
<!-- content/docs/3.components/my-component.md -->
---
title: MyComponent
description: What it does.
new: true
---
```

The page shows in the sidebar, mobile menu, and command menu. For header links and pinned links, see [Customizing the Template](/docs/customization/customization).
