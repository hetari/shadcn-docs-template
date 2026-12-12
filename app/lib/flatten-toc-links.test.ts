import type { TocLink } from "@nuxt/content";
import { describe, expect, it } from "vitest";

import { flattenTocLinks, tocLinkIndentClass } from "./flatten-toc-links";

describe("flattenTocLinks", () => {
  it("flattens nested children at any depth", () => {
    const links: TocLink[] = [
      {
        id: "api",
        depth: 2,
        text: "API Reference",
        children: [
          {
            id: "border-beam",
            depth: 3,
            text: "BorderBeam",
            children: [
              { id: "slots", depth: 4, text: "Slots" },
              { id: "css-variables", depth: 4, text: "CSS variables" },
            ],
          },
          { id: "package-exports", depth: 3, text: "Package exports" },
        ],
      },
    ];

    expect(flattenTocLinks(links).map(l => l.id)).toEqual([
      "api",
      "border-beam",
      "slots",
      "css-variables",
      "package-exports",
    ]);
  });
});

describe("tocLinkIndentClass", () => {
  it("adds padding from depth 3 upward", () => {
    expect(tocLinkIndentClass(2)).toBe("");
    expect(tocLinkIndentClass(3)).toBe("pl-2");
    expect(tocLinkIndentClass(4)).toBe("pl-4");
  });
});
