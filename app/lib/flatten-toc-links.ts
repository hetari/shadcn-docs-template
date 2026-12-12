import type { TocLink } from "@nuxt/content";

/** Depth-first flatten of nested TOC links (all heading levels). */
export function flattenTocLinks(links: TocLink[]): TocLink[] {
  const result: TocLink[] = [];

  for (const node of links) {
    const { children, ...nodeWithoutChildren } = node;
    result.push(nodeWithoutChildren);
    if (children?.length) {
      result.push(...flattenTocLinks(children));
    }
  }

  return result;
}

const TOC_INDENT_BY_DEPTH: Record<number, string> = {
  3: "pl-2",
  4: "pl-4",
  5: "pl-6",
  6: "pl-8",
};

/** Sidebar indent for heading depth (h2 = depth 2 → no extra padding). */
export function tocLinkIndentClass(depth: number): string {
  return TOC_INDENT_BY_DEPTH[depth] ?? "";
}
