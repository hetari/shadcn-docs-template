---
title: ComponentPreview
description: Display interactive component previews with source code in your documentation.
featured: true
component: true
links:
  Motion:
    Vue component: https://motion.dev/docs/vue-motion-component
    useReducedMotion: https://motion.dev/docs/vue-use-reduced-motion
  shadcn-vue:
    Button: https://www.shadcn-vue.com/docs/components/button
  VueUse:
    useMediaQuery: https://vueuse.org/core/useMediaQuery/
  Animate UI:
    Docs: https://animate-ui.com/docs
---

::component-preview
---
name: ButtonPropsDemo
description: A component preview example
customize: true
replay: true
---
::

The `ComponentPreview` component is a powerful MDC (Markdown Components) feature that allows you to display interactive Vue components alongside their source code in your documentation.

## Usage

Use the `::component-preview` syntax in your markdown files:

```md
::component-preview
---
name: ButtonDemo
description: A basic button example
align: center
---
::
```

Or using the shorthand inline syntax:

```md
::component-preview{name="ButtonDemo" align="end"}
```

## How It Works

The `ComponentPreview` component automatically:

1. **Resolves a content name** through configured **demo roots**, then **UI roots** (standalone defaults: `app/components/demo`, then `app/components/ui`). Monorepo adopters set `sources` in `nuxt.config.ts`; see [ADOPTERS.md](https://github.com/hetari/shadcn-docs-template/blob/main/ADOPTERS.md).
2. **Renders** the first matching Vue file interactively
3. **Loads source** for the code tab through the server source API and rewrites import prefixes when `sources.display` is configured
4. **Shows customize controls** for the props that the demo file declares, when `customize` is set

The live preview at the top of this page uses **`ButtonPropsDemo`** from the default demo root.

## Examples

### Basic Preview

::component-preview
---
name: ButtonDemo
---
::

### With Alignment

You can control the alignment of the preview:

```md
::component-preview
---
name: ButtonDemo
align: start
---
::
```

### Replay

`replay` adds a replay button that remounts the preview. Use it for demos that animate on mount. It does not add the customize panel.

```md
::component-preview
---
name: ButtonDemo
replay: true
---
::
```

### Customize props

`customize` adds a controls button and a live prop panel (inspired by [animate-ui preview frames](https://github.com/imskyleen/animate-ui/tree/main/apps/v2/components/docs)).

The controls come from the **demo file's own `defineProps`**. The preview does not read the demo template or the props of child components. So declare the props on the demo, and bind them to the component inside it. A demo without typed props has no controls button.

```vue [app/components/demo/ButtonPropsDemo.vue] showLineNumbers
<script setup lang="ts">
// Keep this path relative: the preview follows it to read the cva variant options.
import type { ButtonVariants } from "../ui/button";

type Props = {
  variant?: ButtonVariants["variant"];
  size?: ButtonVariants["size"];
  label?: string;
  disabled?: boolean;
};

withDefaults(defineProps<Props>(), {
  variant: "outline",
  size: "default",
  label: "Button",
  disabled: false,
});
</script>

<template>
  <Button :variant :size :disabled>
    {{ label }}
  </Button>
</template>
```

```md
::component-preview
---
name: ButtonPropsDemo
customize: true
replay: true
values:
  variant: secondary
---
::
```

::component-preview
---
name: ButtonPropsDemo
customize: true
values:
  variant: secondary
---
::

The control depends on the prop type:

| Prop type | Control |
| --- | --- |
| String literal union, or `XVariants["name"]` from `cva` | Dropdown |
| `boolean` | Switch |
| `number` | Slider with a number input |
| `string` | Text input |
| Reka UI `Color`, or a type that contains it | Color swatches, one for each color in the default value |

Function and object props get no control. The same is true for `id`, `class`, `style`, `key`, `ref`, `as`, `asChild` and `modelValue`.

The initial value comes from `withDefaults`, then from the `cva` `defaultVariants`. The reset button restores the initial values.

To set the range of a number slider, add `@preview` to the JSDoc of an interface member:

```ts
interface Props {
  /** @preview min=0 max=1 step=0.05 */
  opacity?: number;
}
```

Type imports must be relative `import type` statements. Put shared types in `types.ts`, `index.ts` or `variants.ts` inside a configured root.

The panel opens and closes with a spring. On desktop the panel width animates. On small screens the panel height animates. The animation is off when the reader prefers reduced motion.

### Hide Code

You can hide the code tab to show only the interactive preview:

```md
::component-preview
---
name: ButtonDemo
hideCode: true
---
::
```

### Revealable source code

By default, the source under a preview is shown as a **blurred teaser** with a **Show code** button. Clicking it expands the full snippet; **Hide code** collapses it again. `ComponentSource` uses the same layout.

Set `revealable: false` on `component-preview` or `component-source` to show the full snippet immediately (no blur or toggle).

```md
::component-preview
---
name: ButtonDemo
revealable: false
---
::
```

## Component Resolution

Resolution uses **content names**, not paths. The preview and the code tab use the same list, and the first file that exists wins:

1. For each **demo root**: `{demoRoot}/{name}.vue`, then `{demoRoot}/{name}/index.vue`
2. For each **UI root**: `{uiRoot}/{lowercase(name)}/{name}.vue`, then `{uiRoot}/{name}.vue`
3. For each **demo root**: `{demoRoot}/{name}Demo.vue`

A name may contain slashes. For example, `border-beam/basic` resolves to `{demoRoot}/border-beam/basic.vue`. With the default roots, `Button` resolves to `app/components/ui/button/Button.vue`.

With no `sources` block, `ButtonDemo` resolves to `app/components/demo/ButtonDemo.vue`. A missing name shows a "not found" message.

## API Reference

### ComponentPreview

| Prop          | Type                          | Default     | Description                                                      |
| ------------- | ----------------------------- | ----------- | ----------------------------------------------------------------- |
| `name`        | `string`                      | *(Required)* | The name of the component to preview                              |
| `align`       | `"center" \| "start" \| "end"` | `"center"`  | Alignment of the rendered component inside the preview box         |
| `description` | `string`                      | `undefined` | An optional description for the component                         |
| `hideCode`    | `boolean`                     | `false`     | If `true`, the "Code" tab and source code will be hidden          |
| `revealable`  | `boolean`                     | `true`      | If `false`, show full source immediately instead of the blurred teaser |
| `customize`   | `boolean`                     | `false`     | Show the controls button and live prop panel for the demo's own props     |
| `replay`      | `boolean`                     | `false`     | Show the replay button, which remounts the preview                         |
| `values`      | `Record<string, string \| number \| boolean>` | `undefined` | Initial control values, by prop name |
| `class`       | `HTMLAttributes["class"]`     | `undefined` | Custom CSS classes applied to the root wrapper                    |

## Creating Demo Components

To create a demo component, add a `.vue` file in `app/components/demo/`:

```vue showLineNumbers
<!-- app/components/demo/MyComponentDemo.vue -->
<template>
  <div>
    <MyComponent />
  </div>
</template>
```

Then reference it in your documentation:

```md
::component-preview
---
name: MyComponentDemo
---
::
```

## Best Practices

1. **Use descriptive names**: Name your demo components clearly (e.g., `ButtonDemo`, `ButtonWithIcon`)
2. **Keep demos simple**: Focus on demonstrating one feature or variant per demo
3. **Add descriptions**: Use the `description` prop to explain what the demo shows
4. **Organize demos**: Group related demos in your documentation
