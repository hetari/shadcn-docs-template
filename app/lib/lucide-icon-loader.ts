import type { Component } from "vue";

const lucideIconLoaders = import.meta.glob<{ default: Component }>(
  "../../node_modules/@lucide/vue/dist/esm/icons/*.mjs",
);

function lucideModuleForIcon(kebab: string) {
  const suffix = `/${kebab}.mjs`;
  const entry = Object.entries(lucideIconLoaders).find(([path]) =>
    path.endsWith(suffix),
  );
  return entry?.[1];
}

export async function loadLucideIcon(kebab: string): Promise<Component | null> {
  const loader = lucideModuleForIcon(kebab);
  if (!loader) {
    return null;
  }
  try {
    const mod = await loader();
    return mod.default ?? null;
  }
  catch {
    return null;
  }
}
