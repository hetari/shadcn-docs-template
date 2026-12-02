import { defineNuxtModule } from "@nuxt/kit";
import type { SourcesConfig } from "../../app/lib/sources/types";
import { resolveSourcesConfig } from "../../app/lib/sources/resolve-config";
import { writeGeneratedModules } from "../../app/lib/sources/write-generated";

export default defineNuxtModule<SourcesConfig>({
  meta: {
    name: "shadcn-docs-sources",
    configKey: "sources",
  },
  defaults: {},
  async setup(_options, nuxt) {
    const resolved = resolveSourcesConfig(nuxt.options.sources as SourcesConfig | undefined);

    async function regenerate() {
      await writeGeneratedModules(resolved, nuxt.options.rootDir);
    }

    await regenerate();
    nuxt.hook("prepare:types", regenerate);
    nuxt.hook("build:before", regenerate);
  },
});
