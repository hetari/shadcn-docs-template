---
title: DocsLinks
description: Reference links shown under the page title, grouped by library.
component: true
new: true
links:
  Reka UI:
    Navigation Menu: https://reka-ui.com/docs/components/navigation-menu
  shadcn-vue:
    Navigation Menu: https://www.shadcn-vue.com/docs/components/navigation-menu
---

The `DocsLinks` component shows the references of a page under its title. There is one button for each library.

- A library with **one link** is a button that opens the link.
- A library with **more links** is a button that opens a panel, with the number of links next to its name.

All links open in a new tab. The row of buttons at the top of this page is a `DocsLinks`.

**File:** `app/components/DocsLinks.vue`

## Usage

Add `links` to the front matter of a page. The format is library, then link name, then URL:

```yaml
---
title: Color Picker
links:
  Reka UI:
    Color Area: https://reka-ui.com/docs/components/color-area
    Popover: https://reka-ui.com/docs/components/popover
  VueUse:
    useClipboard: https://vueuse.org/core/useClipboard/
---
```

The docs page renders the component when a page has `links`. Libraries and links keep the order of the front matter.

## API Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `links` | `Record<string, Record<string, string>>` | *(Required)* | Library name → link name → URL |

It is built on the shadcn-vue `NavigationMenu` in `app/components/ui/navigation-menu`.
