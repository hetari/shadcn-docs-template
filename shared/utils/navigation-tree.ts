import type { ContentNavigationItem } from "@nuxt/content";
import type { NavigationItem } from "~/lib/navigation";

function navigationItemType(
  item: ContentNavigationItem,
  parent: ContentNavigationItem | null,
): "component" | "block" | "group" | "page" {
  if (parent) {
    if (parent.title === "Components") {
      return "component";
    }
    if (parent.title === "Blocks") {
      return "block";
    }
  }
  if (item.children && item.children.length > 0) {
    return "group";
  }
  return "page";
}

function mapWithType(
  item: ContentNavigationItem,
  parent: ContentNavigationItem | null,
): NavigationItem {
  const isLeaf = !item.children || item.children.length === 0;
  const customTitle = (item.navigation as { title?: string } | undefined)?.title;
  return {
    ...item,
    title: isLeaf && customTitle ? customTitle : item.title,
    type: navigationItemType(item, parent),
    children: item.children?.map(child => mapWithType(child, item)),
  };
}

export function transformDocsNavigation(
  data: ContentNavigationItem[],
): NavigationItem[] {
  const doc = data.find(i => i.stem === "docs");
  if (!doc) {
    return [];
  }

  const allDocs = doc.children?.map(i => mapWithType(i, doc)) ?? [];

  return [
    {
      ...doc,
      children: allDocs,
    },
  ];
}
