import { describe, expect, it } from "vitest";

import type { NavigationItem } from "./navigation";
import { findNavigationTrail, navigationTrailFromPath } from "./navigation";

const tree: NavigationItem[] = [
  {
    title: "Getting Started",
    path: "/docs/getting-started",
    children: [
      { title: "Introduction", path: "/docs/getting-started/introduction" },
      { title: "Installation", path: "/docs/getting-started/installation" },
    ],
  },
  {
    title: "Components",
    path: "/docs/components",
    children: [{ title: "Button", path: "/docs/components/button" }],
  },
];

describe("findNavigationTrail", () => {
  it("returns titled ancestors for a nested page", () => {
    expect(findNavigationTrail(tree, "/docs/getting-started/introduction")).toEqual([
      { title: "Getting Started", path: "/docs/getting-started" },
      { title: "Introduction", path: "/docs/getting-started/introduction" },
    ]);
  });

  it("returns null when the path is not in the tree", () => {
    expect(findNavigationTrail(tree, "/docs/missing")).toBeNull();
  });
});

describe("navigationTrailFromPath", () => {
  it("humanizes path segments", () => {
    expect(navigationTrailFromPath("/docs/01.components/button")).toEqual([
      { title: "Docs", path: "/docs" },
      { title: "Components", path: "/docs/01.components" },
      { title: "Button", path: "/docs/01.components/button" },
    ]);
  });
});
