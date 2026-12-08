import antfu from "@antfu/eslint-config";
import tailwindcss from "eslint-plugin-better-tailwindcss";
import withNuxt from "./.nuxt/eslint.config.mjs";

export default withNuxt(
  antfu(
    {
      type: "app",
      vue: true,
      typescript: true,
      formatters: true,
      stylistic: {
        indent: 2,
        semi: true,
        quotes: "double",
      },
    },
    [
      {
        ignores: ["**/*.md"],
      },
      tailwindcss.configs.recommended,
      {
        rules: {
          // ─── FIXED TAILWIND RULE (STRINGS ONLY) ───────────────────────────
          "better-tailwindcss/no-unknown-classes": [
            "error",
            {
              ignore: [
                "not-prose",
                "scroll-fade",
                "scroll-fade-x",
                "^data-wrap:",
                "^group-",
                "^scrollbar-",
                "steps",
                "toaster",
                "docs-scroll-area-root",
              ],
            },
          ],
          // ──────────────────────────────────────────────────────────────────
          "vue/block-order": [
            "error",
            { order: ["script", "template", "style"] },
          ],
          "vue/attributes-order": [
            "error",
            {
              order: [
                // 1. Place TWO_WAY_BINDING (v-model) first
                "TWO_WAY_BINDING",

                // 2. Put the rest of the recommended Vue groups after
                "DEFINITION",
                "LIST_RENDERING",
                "CONDITIONALS",
                "RENDER_MODIFIERS",
                "GLOBAL",
                "UNIQUE",
                "OTHER_DIRECTIVES",
                "OTHER_ATTR",
                "EVENTS",
                "CONTENT",
              ],
              // You can also enable alphabetical sorting within these groups if desired
              alphabetical: false,
            },
          ],
          "ts/no-redeclare": ["off"],
          "ts/consistent-type-definitions": ["error", "type"],
          "no-console": ["warn"],
          "no-alert": ["warn"],
          "antfu/no-top-level-await": ["off"],
          "node/prefer-global/process": ["off"],
          "node/no-process-env": ["error"],
          "perfectionist/sort-imports": [
            "error",
            {
              type: "alphabetical",
              order: "asc",
              newlinesBetween: "ignore",
            },
          ],
          // TODO: temporarily disabled - reason: filename-case conflicts with some Nuxt conventions
          // "unicorn/filename-case": [
          //   "error",
          //   {
          //     case: "kebabCase",
          //     ignore: ["README.md"],
          //   },
          // ],
        },
        settings: {
          "better-tailwindcss": {
            entryPoint: "./app/assets/css/main.css",
            group: "never",
            preferSingleLine: true,
            printWidth: 180,
          },
        },
      },
      {
        files: [
          "app/components/ui/**",
        ],
        rules: {
          "e18e/prefer-static-regex": "off",
          "regexp/no-useless-assertions": "off",
        },
      },
      {
        files: ["**/*.{test,spec}.ts"],
        rules: {
          "node/no-process-env": "off",
        },
      },
      {
        files: ["app/lib/nuxt-payload-extraction.ts"],
        rules: {
          "node/no-process-env": "off",
        },
      },
      {
        files: [
          "app/types/reka-floating-content.d.ts",
          "app/types/tooltip-barrel-shim.ts",
        ],
        rules: {
          "ts/consistent-type-definitions": "off",
          "ts/no-empty-object-type": "off",
        },
      },
      {
        files: [
          "**/*.{ts,tsx,mts,vue,mjs,cjs,js}",
        ],
        ignores: [
          "app/components/ui/**",
        ],
        rules: {
          "no-restricted-syntax": [
            "error",
            {
              selector: "VariableDeclarator > Literal[regex]",
              message:
                "Use createRegExp from magic-regexp in app/lib/regexp/ instead of a regex literal.",
            },
          ],
        },
      },
    ],
  ),
);
