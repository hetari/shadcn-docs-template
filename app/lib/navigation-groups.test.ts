import { describe, expect, it } from "vitest";

import type { NavigationItem } from "./navigation";
import { buildNavGroups, NAVIGATION } from "./navigation";

function page(path: string, extra: Partial<NavigationItem> = {}) {
  return {
    title: path,
    path,
    ...extra,
  };
}

const root: NavigationItem = {
  title: "Docs",
  path: "/docs",
  children: [
    { title: "Start", path: "/docs/start", children: [page("/a"), page("/b", { soon: true })] },
    {
      title: "Components",
      path: "/docs/components",
      children: [page("/index", { hide: true }), page("/c"), page("/d")],
    },
  ],
};

const config = { ...NAVIGATION, pinned: { label: "Pinned", paths: ["/b", "/a", "/missing"] } };

describe("buildNavGroups", () => {
  it("puts pinned pages first, in config order, and drops their empty folder", () => {
    const groups = buildNavGroups(root, config);
    expect(groups.map(group => group.title)).toEqual(["Pinned", "Components"]);
    expect(groups[0]!.items).toEqual([page("/b", { soon: true }), page("/a")]);
  });

  it("leaves out hidden pages and hidden groups", () => {
    const withHiddenPage = buildNavGroups(root, { ...config, hiddenPages: ["/c"] });
    expect(withHiddenPage[1]!.items.map(item => item.path)).toEqual(["/d"]);

    const withHiddenGroup = buildNavGroups(root, { ...config, hiddenGroups: ["components"] });
    expect(withHiddenGroup.map(group => group.title)).toEqual(["Pinned"]);
  });
});
