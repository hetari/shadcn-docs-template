import type { Component } from "vue";

type LucideModule = Record<string, Component | undefined>;

let lucideModulePromise: Promise<LucideModule> | undefined;

function lucideModule(): Promise<LucideModule> {
  lucideModulePromise ??= import("@lucide/vue").then(mod => mod as unknown as LucideModule);
  return lucideModulePromise;
}

function exportNameCandidates(name: string): string[] {
  const candidates = [name];
  if (name.endsWith("Icon")) {
    candidates.push(name.slice(0, -4));
  }
  else {
    candidates.push(`${name}Icon`);
  }
  return candidates;
}

function kebabToExportBase(kebab: string): string {
  return kebab
    .split("-")
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** Resolve a Lucide Vue component by its package export name (e.g. `ArrowUpIcon`). */
export async function loadLucideIconByName(exportName: string): Promise<Component | null> {
  const mod = await lucideModule();
  for (const candidate of exportNameCandidates(exportName)) {
    const icon = mod[candidate];
    if (icon)
      return icon;
  }
  return null;
}

/** Resolve by kebab file id (e.g. `arrow-up`) for `LucideIcon` and similar. */
export async function loadLucideIcon(kebab: string): Promise<Component | null> {
  const base = kebabToExportBase(kebab);
  return loadLucideIconByName(base);
}
