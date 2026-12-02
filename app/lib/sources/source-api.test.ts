import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { listManualInstallSteps } from "./manual-install";
import { hasParentSegment, SourcePathError } from "./path-guards";
import { readSourceAtPath } from "./read-source";
import { resolveSourcesConfig } from "./resolve-config";

const rootDir = resolve(import.meta.dirname, "../../..");
const config = resolveSourcesConfig();

describe("source API confinement", () => {
  it("returns file text for a readable source path", async () => {
    const text = await readSourceAtPath("app/components/demo/ButtonDemo.vue", config, rootDir);
    expect(text).toContain("<template");
  });

  it("returns 404 for a missing file inside a root", async () => {
    await expect(
      readSourceAtPath("app/components/demo/DoesNotExist.vue", config, rootDir),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("returns 400 for parent-segment paths", async () => {
    await expect(
      readSourceAtPath("app/../package.json", config, rootDir),
    ).rejects.toBeInstanceOf(SourcePathError);
    expect(hasParentSegment("app/../package.json")).toBe(true);
  });

  it("lists manual install files for a ui folder", async () => {
    const steps = await listManualInstallSteps("button", config, rootDir);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every(step => step.sourcePath.startsWith("app/components/ui/"))).toBe(true);
    expect(steps.every(step => !step.filename.endsWith(".test.ts"))).toBe(true);
    expect(steps[0]?.filename).toBe("Button.vue");
  });
});
