import { NAV_SEGMENT_ORDER_PREFIX_RE } from "../../shared/regexp/surface";

export type NavigationItemType = "page" | "component" | "block" | "group";

/**
 * The one navigation item shape shared across the content tree, the
 * sidebar, the mobile nav, and the command palette. Previously split
 * between this file's `SidebarNavigationItem` and `useNavigation.ts`'s
 * `NavigationItem` — two names for the same near-identical structure.
 */
export type NavigationItem = {
  title: string;
  path: string;
  stem?: string;
  children?: NavigationItem[];
  page?: boolean;
  type?: NavigationItemType;
  new?: boolean;
  beta?: boolean;
  soon?: boolean;
  hide?: boolean;
  navigation?: {
    title?: string;
    icon?: string;
  };
  [key: string]: unknown;
};

export type NavLink = {
  name: string;
  href: string;
};

/**
 * The one place to change navigation. The header, desktop sidebar, mobile menu,
 * search menu, home page, and section lists all read from here.
 *
 * Page titles and badges (`new`, `beta`, `soon`) are not set here. They come from
 * each page's front matter in `content/docs/`.
 */
export const NAVIGATION = {
  home: { name: "Home", href: "/" },
  /** Header links, in this order. */
  main: {
    docs: { name: "Docs", href: "/docs/getting-started/introduction" },
    components: { name: "Components", href: "/docs/components" },
  },
  /** The first sidebar group. A page listed here leaves its content folder group. */
  pinned: {
    label: "Sections",
    paths: [
      "/docs/getting-started/introduction",
      "/docs/getting-started/installation",
      "/docs/components",
    ],
  },
  /** Page paths to leave out of every menu. Front matter `hide: true` does the same. */
  hiddenPages: [] as string[],
  /** Content folder titles to leave out of every menu. */
  hiddenGroups: [] as string[],
};

export type NavGroup = {
  title: string;
  icon?: string;
  soon?: boolean;
  items: NavigationItem[];
};

function flattenPages(items: NavigationItem[]): NavigationItem[] {
  return items.flatMap(item => (item.children?.length ? flattenPages(item.children) : [item]));
}

/** Turns the content tree into the groups that every menu renders. */
export function buildNavGroups(
  root: NavigationItem | undefined,
  config: typeof NAVIGATION = NAVIGATION,
): NavGroup[] {
  const folders = root?.children ?? [];
  const pages = flattenPages(folders);
  const isVisible = (page: NavigationItem) => !page.hide && !config.hiddenPages.includes(page.path);
  const hiddenGroups = config.hiddenGroups.map(title => title.toLowerCase());

  const pinned: NavGroup = {
    title: config.pinned.label,
    items: config.pinned.paths.flatMap(
      path => pages.find(page => page.path === path && isVisible(page)) ?? [],
    ),
  };

  const groups: NavGroup[] = folders
    .filter(folder => !hiddenGroups.includes(folder.title.toLowerCase()))
    .map(folder => ({
      title: folder.title,
      icon: folder.navigation?.icon,
      soon: folder.soon,
      items: (folder.children ?? []).filter(
        page => isVisible(page) && !config.pinned.paths.includes(page.path),
      ),
    }));

  return [pinned, ...groups].filter(group => group.items.length > 0 || group.soon);
}

export type NavigationCrumb = {
  title: string;
  path: string;
};

/** Resolves a path to titled crumbs using the content navigation tree. */
export function findNavigationTrail(
  items: NavigationItem[],
  path: string,
  trail: NavigationCrumb[] = [],
): NavigationCrumb[] | null {
  for (const item of items) {
    const nextTrail: NavigationCrumb[] = [...trail, { title: item.title, path: item.path }];
    if (item.path === path) {
      return nextTrail;
    }
    if (item.children?.length) {
      const found = findNavigationTrail(item.children, path, nextTrail);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

/** Fallback when a page is not present in the navigation API (e.g. hidden routes). */
export function navigationTrailFromPath(path: string): NavigationCrumb[] {
  const segments = path.split("/").filter(Boolean);
  let acc = "";
  return segments.map((segment) => {
    acc += `/${segment}`;
    const slug = segment.replace(NAV_SEGMENT_ORDER_PREFIX_RE, "");
    const title = slug
      .split("-")
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
    return { title: title || segment, path: acc };
  });
}
