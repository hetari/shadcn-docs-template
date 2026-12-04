import { describe, expect, it } from "vitest";

import type { GroupedControls } from "./preview-controls";
import type { LiveNode } from "./preview-template";
import { canFormatPreviewCopy, formatPreviewSource } from "./preview-template";

const nodes: LiveNode[] = [
  {
    kind: "component",
    label: "BorderBeam",
    name: "BorderBeam",
    attrs: { speed: 5 },
    children: [],
    text: null,
  },
];

const grouped: GroupedControls = {
  BorderBeam: {
    speed: { value: 8, supplied: true },
    thickness: { value: 2, supplied: true },
  },
};

describe("canFormatPreviewCopy", () => {
  it("allows grouped copy from template nodes without a live preview tree", () => {
    expect(
      canFormatPreviewCopy({
        controls: grouped,
        nodes,
        hasLiveComponent: false,
        previewDynamic: true,
        copyTag: "",
      }),
    ).toBe(true);
  });
});

describe("formatPreviewSource", () => {
  it("reflects customized prop values in the snippet", () => {
    const snippet = formatPreviewSource({
      nodes,
      controls: grouped,
      tag: null,
    });
    expect(snippet).toContain(":speed=\"8\"");
    expect(snippet).toContain(":thickness=\"2\"");
    expect(snippet).toContain("<BorderBeam");
  });
});
