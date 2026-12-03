import tailwindcss from "@tailwindcss/vite";
import { createHash } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { payloadExtractionForNuxtCommand } from "./app/lib/nuxt-payload-extraction";

const compilerSfcEsmBrowser = fileURLToPath(
  new URL("./node_modules/@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js", import.meta.url),
);

// Compute the docs version at BUILD TIME by hashing all .md files.
// This avoids reading the filesystem at request time, which fails in serverless.
function computeDocsVersion(): string {
  try {
    const contentDir = join(process.cwd(), "content");
    const files = getAllMdFiles(contentDir);
    const hash = createHash("md5");
    for (const file of files.sort()) {
      const stats = statSync(file);
      hash.update(`${file}:${stats.mtimeMs}`);
    }
    return hash.digest("hex").slice(0, 8);
  }
  catch {
    return "unknown";
  }
}

function getAllMdFiles(dirPath: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dirPath)) {
    const full = join(dirPath, entry);
    if (statSync(full).isDirectory()) {
      getAllMdFiles(full, files);
    }
    else if (entry.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

const DOCS_VERSION = computeDocsVersion();

const tooltipBarrelTypeShim = fileURLToPath(
  new URL("./app/types/tooltip-barrel-shim.ts", import.meta.url),
);

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: import.meta.env.DEV },
  typescript: {
    tsConfig: {
      exclude: ["**/*.test.ts", "**/*.spec.ts"],
      include: ["../app/types/reka-floating-content.d.ts"],
      compilerOptions: {
        paths: {
          "../app/components/ui/tooltip/index": [tooltipBarrelTypeShim],
          "../app/components/ui/tooltip/index.ts": [tooltipBarrelTypeShim],
          "../../app/components/ui/tooltip/index": [tooltipBarrelTypeShim],
          "../../app/components/ui/tooltip/index.ts": [tooltipBarrelTypeShim],
          "@/components/ui/tooltip": [tooltipBarrelTypeShim],
          "@/components/ui/tooltip/index": [tooltipBarrelTypeShim],
        },
      },
    },
  },
  alias: {
    "@vue/compiler-sfc": compilerSfcEsmBrowser,
  },
  modules: [
    "./modules/sources",
    "magic-regexp/nuxt",
    "shadcn-nuxt",
    "@vueuse/nuxt",
    "@nuxtjs/color-mode",
    "@nuxt/a11y",
    "@nuxt/hints",
    "nuxt-og-image",
    "@nuxt/content",
    "nuxt-shiki",
    "@nuxt/fonts",
    "@nuxt/eslint",
  ],

  runtimeConfig: {
    docsVersion: z.string().default(DOCS_VERSION),
  },

  eslint: {
    config: {
      standalone: false,
    },
  },

  routeRules: {
    "/": {
      prerender: true,
    },
    // Short aliases → real content paths (content lives under section folders)
    "/docs/introduction": {
      redirect: "/docs/getting-started/introduction",
    },
    "/docs/installation": {
      redirect: "/docs/getting-started/installation",
    },
    "/docs/animation": {
      redirect: "/docs/components",
    },

    // Docs layout - uses navigation data, all docs pages
    // ISR: Generate at build/first request, cache for 1 hour, regenerate in background
    "/docs/**": {
      isr: 3600,
    },
    // Raw markdown content endpoint
    "/raw/**": {
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    },
  },

  site: {
    url: "https://shadcn-docs-template-hwnwf5.cranl.net",
    name: "shadcn-docs-template",
  },

  ogImage: {
    defaults: {
      width: 1200,
      height: 630,
    },
  },

  css: ["~/assets/css/main.css"],

  vite: {
    resolve: {
      alias: {
        "@vue/compiler-sfc": compilerSfcEsmBrowser,
      },
    },
    build: {
      chunkSizeWarningLimit: 1024,
      rolldownOptions: {
        checks: {
          bundlerTimings: false,
          pluginTimings: false,
        },
        output: {
          codeSplitting: {
            groups: [
              {
                name: "vue-vendor",
                test: /node_modules\/(vue|@vue\/)/,
              },
              {
                name: "reka-ui",
                test: /node_modules\/reka-ui/,
              },
            ],
          },
        },
      },
    },
    optimizeDeps: {
      include: [
        "class-variance-authority",
        "clsx",
        "cn",
        "reka-ui",
        "tailwind-merge",
      ],
    },
    plugins: [
      // https://github.com/tailwindlabs/tailwindcss/discussions/19655
      tailwindcss(),
    ],
  },

  shadcn: {
    /**
     * Prefix for all the imported component.
     * @default "Ui"
     */
    prefix: "",
    /**
     * Directory that the component lives in.
     * Will respect the Nuxt aliases.
     * @link https://nuxt.com/docs/api/nuxt-config#alias
     * @default "@/components/ui"
     */
    componentDir: "@/components/ui",
  },

  components: [
    {
      path: "~/components",
      ignore: ["_internal/*", "_internal/**/*", "examples/*", "examples/**/*"],
    },
    { path: "~/components/demo", pathPrefix: false },
    { path: "~/components/content", global: true, pathPrefix: false },
  ],

  shiki: {
    defaultTheme: {
      light: "github-light-default",
      dark: "github-dark",
    },
    bundledLangs: [
      "ts",
      "tsx",
      "js",
      "vue",
      "html",
      "json",
      "bash",
      "astro",
      "toml",
      "yaml",
      "md",
      "markdown",
    ],
  },

  fonts: {
    providers: {
      adobe: false,
      bunny: false,
      fontshare: false,
      fontsource: false,
      google: false,
      googleicons: false,
    },
    defaults: {
      weights: ["400 700"],
      styles: ["normal"],
      subsets: ["latin"],
    },
    families: [
      {
        name: "Inter",
        global: true,
        src: "/fonts/inter-latin-wght-normal.woff2",
        weight: "400 700",
      },
      {
        name: "Geist",
        global: true,
        src: "/fonts/Geist-Variable.woff2",
        weight: "400 600",
      },
    ],
  },
  content: {
    build: {
      markdown: {
        highlight: false,
      },
    },
    // Node's built-in sqlite works in Node and Bun. better-sqlite3 does not load under Bun.
    experimental: {
      sqliteConnector: "native",
    },
  },

  build: {
    transpile: ["vue-sonner"],
  },

  nitro: {
    alias: {
      "@vue/compiler-sfc": compilerSfcEsmBrowser,
    },
    externals: {
      inline: ["vue"],
    },
    devStorage: {
      cache: {
        driver: "memory",
      },
    },
    prerender: {
      failOnError: true,
      autoSubfolderIndex: false,
    },
  },

  prerender: {
    crawlLinks: true,
    routes: ["/"],
  },

  experimental: {
    routeTypedFetch: true,
    strictRouteTypes: true,
    staticRoutes: true,
    ssrErrorBoundary: true,
    early404: true,
    prerenderErrorPages: true,
    navigateToEarlyReturn: true,
    extractSerializablePageMeta: true,
    inlineErrorRendering: true,
    payloadExtraction: payloadExtractionForNuxtCommand(process.argv),
    ssrStreaming: false,
    prefetchPreloadTags: true,
    defaults: {
      navigateTo: {
        noopener: true,
      },
    },
  },
  app: {
    head: {
      link: [
        // { rel: "manifest", href: "/site.webmanifest" },
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      ],
      meta: [
        {
          name: "keywords",
          content: "Nuxt,Vue,Tailwind CSS,Components,shadcn",
        },
      ],
    },
  },
  hooks: {
    "content:file:afterParse": function ({ file, content }) {
      if (file.path && file.path.endsWith(".md")) {
        try {
          const stats = statSync(file.path);
          content.lastUpdated = stats.mtime.toISOString();
        }
        catch {
          // ignore
        }
      }
    },
  },
});
