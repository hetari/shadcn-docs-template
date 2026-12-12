---
title: MDC Components
description: Documentation for displaying interactive components and source code using MDC components in Markdown.
links:
  Nuxt:
    MDC syntax: https://content.nuxt.com/docs/files/markdown
---

# MDC Components

This document covers the main custom MDC `(Markdown Components)` used in this template to display component previews, source code, and page lists.

## Where Components Go

| Folder | What goes there |
| --- | --- |
| `app/components/content/` | Components that you write in Markdown, such as `::callout`, and the `Prose*` overrides for Markdown elements. They are registered globally. |
| `app/components/` | All other components: the site layout, and the parts that other components use inside. |

A component that only another component uses does not go in `content/`, even if that other component is in `content/`.

## ComponentPreview

The `<ComponentPreview>` (or `::component-preview` in Markdown) is the main component used to showcase UI components and their examples. It automatically renders a working interactive component alongside its source code in a tabbed interface.

### File Location
`app/components/content/ComponentPreview.vue`

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | *(Required)* | The content name of the demo or component (for example `ButtonDemo` or `Button`). See [ComponentPreview](/docs/components/component-preview) for the lookup order. |
| `align` | `"center" \| "start" \| "end"` | `"center"` | Alignment of the rendered component inside the preview box. |
| `description` | `string` | `undefined` | An optional description for the component. |
| `hideCode` | `boolean` | `false` | If `true`, the "Code" tab and source code will be completely hidden, rendering only the interactive component block. |
| `customize` | `boolean` | `false` | Shows the controls button and a live prop panel for the props that the demo file declares. |
| `replay` | `boolean` | `false` | Shows the replay button, which remounts the preview. |
| `revealable` | `boolean` | `true` | If `false`, show full source immediately instead of the blurred teaser. |
| `values` | `Record<string, string \| number \| boolean>` | `undefined` | Initial control values, by prop name. |
| `class` | `HTMLAttributes["class"]` | `undefined` | Custom CSS classes applied to the root wrapper. |

### Usage

::component-preview
---
name: ButtonDemo
description: A basic button example
align: center
---
::

```markdown
::component-preview
---
name: ButtonDemo
description: A basic button example
align: center
---
::
```

Or using the shorthand inline syntax:

```markdown
::component-preview{name="ButtonDemo" align="end"}
```

::callout{type="tip"}
The `component-preview` by default looks for components in the `components/demo/` directory, and in `components/ui/`. This allows you to organize your demo components separately from your main UI components.
::

## ComponentSource

The `<ComponentSource>` block (or `::component-source` in Markdown) loads and displays the raw source for a demo or UI component, without a live preview.

### File location

- Loader: `app/components/content/ComponentSource.vue`
- Reveal UI: `app/components/RevealableCodePreview.vue`
- Resolution helper: `app/lib/resolve-component-source-code.ts`

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | *(Required)* | Resolves source from `components/demo/` or `components/ui/`. |
| `title` | `string` | `undefined` | Optional title in the code block header. |
| `language` | `string` | `"vue"` | Extension used when locating the file. |
| `class` | `HTMLAttributes["class"]` | `undefined` | Classes on the code wrapper. |
| `revealable` | `boolean` | `true` | If `false`, show full source without blur or Show code controls. |

### Usage

```markdown
::component-source
---
name: button/Button
title: Button.vue
---
::
```

By default, source is blurred under the preview with **Show code** / **Hide code** controls. Pass `revealable: false` on `component-preview` or `component-source` for an always-visible snippet.

### Source under `ComponentPreview`

`ComponentPreview` renders `ComponentSource` below the demo when `hideCode` is not set. It forwards `revealable` (default `true`) to the same layout used by standalone `component-source` blocks.

## ComponentsList

The `::components-list` block shows the pages of one sidebar group as a grid of links, with their badges.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `section` | `string` | `"Components"` | Title of the sidebar group to list. |

```markdown
::components-list{section="Customization"}
::
```
