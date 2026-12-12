import { defineCollection, defineContentConfig, z } from "@nuxt/content";

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: "page",
      source: {
        include: "**/*.{md,yml}",
        exclude: ["**/.!(navigation.yml)"],
      },
      schema: z.object({
        rawbody: z.string().optional(),
        // Library → name → URL, grouped by library under the page title.
        links: z.record(z.string(), z.record(z.string(), z.string())).optional(),
        new: z.boolean().optional(),
        soon: z.boolean().optional(),
        hide: z.boolean().optional(),
        beta: z.boolean().optional(),
        lastUpdated: z.string().optional(),
        navigation: z
          .object({
            title: z.string().optional(),
            icon: z.string().optional(),
          })
          .optional(),
      }),
    }),
  },
});
