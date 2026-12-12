---
title: Writing Documentation
description: A guide on how to create, structure, and enhance documentation files in this template.
links:
  Nuxt:
    Content: https://content.nuxt.com/
  Lucide:
    Icons: https://lucide.dev/icons/
---

# Writing Documentation

This guide explains how to create new documentation pages, the metadata required at the top of files, and the special components available to make your docs interactive.

## File Location

Documentation files are located in the `content/docs` directory. They are written in Markdown (`.md`).

- **Root Level**: `content/docs/my-page.md` becomes `/docs/my-page`.
- **Nested**: `content/docs/category/my-page.md` becomes `/docs/category/my-page`.
- **Ordering**: Pages are in alphabetical order of their file names. To force an order, prefix files or folders with a number (e.g., `1.introduction.md`, `2.setup.md`). The number is not part of the URL.

---

## Frontmatter (The header)

Every documentation file should start with a YAML frontmatter block. This block is used to define page metadata.

```yaml
---
title: My Page Title
description: A brief description of what this page covers.
links: # Optional: references, grouped by library
  Library name:
    Link name: https://external-docs.com
---
```

### Fields:

- **`title`**: (Required) The title of the page. Displayed as the main `<h1>`.
- **`description`**: (Recommended) A subtitle for the page, also used for SEO.
- **`navigation.title`**: (Optional) A custom concise title to display in the sidebar navigation instead of the page's `<h1>`.
- **`navigation.icon`**: (Optional) An icon displayed in the sidebar. We use [Lucide Icons](https://lucide.dev/icons) (e.g., `blocks`, `square-play`, `sparkles`).
- **`links`**: (Optional) Reference links shown under the title, grouped by library. See [DocsLinks](/docs/components/docs-links).
- **`new`**: (Optional) Set to `true` to show a **"New"** badge next to the page.
- **`beta`**: (Optional) Set to `true` to show a **"Beta"** badge next to the page.
- **`soon`**: (Optional) Set to `true` to show a **"Soon"** badge next to the page.
- **`hide`**: (Optional) Set to `true` to completely hide this page from sidebar navigation without deleting the markdown file.

### Status Badges

Mark special pages with front matter flags. A page shows only one badge: `soon` wins over `beta`, and `beta` wins over `new`.

```yaml
---
title: My Cutting Edge Page
description: Experimental feature documentation.
navigation:
  icon: "sparkles"
new: true   # "New" badge
# beta: true # "Beta" badge
# soon: true # "Soon" badge
# hide: true # Completely hides from the sidebar
---
```

---

## Markdown Basics

You can use standard Markdown syntax:

- `# Header 1`, `## Header 2`, `### Header 3`
- `**Bold**`, `*Italic*`, `~~Strikethrough~~`
- `[Link Text](url)`
- `- List item` or `1. Numbered item`
- `> Blockquotes`

### Code Blocks

Use fenced code blocks with language identifiers:

````markdown
```vue
<template>
  <div>Hello World</div>
</template>
```
````

````markdown
```typescript
const greeting = "Hello World";
```
````

---

## Component Previews (MDC)

This template includes custom Markdown Components (MDC) to display interactive UI components and their source code. See the [MDC Components](/docs/customization/mdc-components) guide for detailed documentation.

### `ComponentPreview`

Used to show a working component demo and its source code in a tabbed interface.

```md
::component-preview
---
name: ButtonDemo
description: A basic button example.
align: center
---
::
```

The component will automatically:
- Look for the file in `app/components/demo/` first
- Then look in `app/components/ui/` (see [the lookup order](/docs/components/component-preview))
- Display both the interactive preview and source code in tabs

### `ComponentSource`

Used when you only want to show the source code of a component without the interactive preview.

```md
::component-source
---
name: Input
title: components/ui/input/Input.vue
---
::
```

Source defaults to the **revealable** layout: blurred with a **Show code** button until the reader expands it. Set `revealable: false` to show the full snippet immediately.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | — | Component name used to resolve source (demo or UI path). |
| `title` | `string` | `undefined` | Optional header label in the code block. |
| `language` | `string` | `"vue"` | File extension used when resolving source. |
| `revealable` | `boolean` | `true` | If `false`, show full source without blur or Show code controls. |

---

## Advanced Markdown Features

### Keyboard Shortcuts

Use the `:ContentKbd[]` syntax to display keyboard shortcuts:

```markdown
Press :ContentKbd[⌘ K] to open the command menu.
```

### Tables

Create tables using pipe syntax:

```markdown
| Column 1 | Column 2 | Column 3 |
| --- | --- | --- |
| Value 1 | Value 2 | Value 3 |
```

### Callouts

Use callout components for important information:

```markdown
::callout{type="warning"}
This is a warning callout.
::
```

---

## File Naming Conventions

- Use lowercase with hyphens: `getting-started.md`
- Add a numbered prefix only to force an order: `1.introduction.md`, `2.setup.md`
- Group related files in directories: `content/docs/1.getting-started/`
- For a folder without an `index.md`, add a redirect to its first page in `routeRules` in `nuxt.config.ts`. The breadcrumb links to the folder path.
- Keep filenames descriptive and concise

---

## Next Steps

- Read the [Customization Guide](/docs/customization/customization)
- Check out the [MDC Components](/docs/customization/mdc-components)
- Explore the [Composables](/docs/customization/composables)
