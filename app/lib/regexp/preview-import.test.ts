import { describe, expect, it } from "vitest";
import { importModuleSpecifier } from "./preview-import";

describe("importModuleSpecifier", () => {
  it("coalesces quote-specific path captures", () => {
    const singleQuoted = ["", "Button", undefined, "./button"];
    const doubleQuoted = ["", "Button", "./button", undefined];
    expect(importModuleSpecifier(singleQuoted, 2)).toBe("./button");
    expect(importModuleSpecifier(doubleQuoted, 2)).toBe("./button");
    expect(importModuleSpecifier(["", "Foo", " Bar ", undefined, "./x"], 3)).toBe("./x");
    expect(importModuleSpecifier(["", "Foo", " Bar ", "./x", undefined], 3)).toBe("./x");
  });
});
