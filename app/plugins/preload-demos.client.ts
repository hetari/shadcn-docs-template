import { previewVueLoaders } from "~/generated/preview-globs";

/** Loads every demo while the browser is idle, so a component page opens at once. */
export default defineNuxtPlugin(() => {
  onNuxtReady(() => {
    for (const [file, load] of Object.entries(previewVueLoaders)) {
      // A demo that fails here fails again, with an error, on its own page.
      if (file.includes("/examples/"))
        void load().catch(() => {});
    }
  });
});
