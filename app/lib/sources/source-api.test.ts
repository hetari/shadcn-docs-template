import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { looksLikeSourcePath } from "./classify";
import { listManualInstallSteps } from "./manual-install";
import { hasParentSegment, SourcePathError } from "./path-guards";
import { readSourceAtPath } from "./read-source";
import { resolveSourcesConfig, SourcesConfigError } from "./resolve-config";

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

  it("returns 400 for parent-segment paths that leave readable roots", async () => {
    await expect(
      readSourceAtPath("app/../package.json", config, rootDir),
    ).rejects.toBeInstanceOf(SourcePathError);
    expect(hasParentSegment("app/../package.json")).toBe(true);
  });

  it("reads a file under a parent-relative monorepo root", async () => {
    const temp = await mkdtemp(join(tmpdir(), "source-api-parent-"));
    try {
      const docs = join(temp, "apps", "docs");
      const example = join(temp, "packages", "registry", "demos", "Widget.vue");
      await mkdir(dirname(example), { recursive: true });
      await mkdir(join(docs, "app/components"), { recursive: true });
      await writeFile(example, "<template>ok</template>", "utf8");
      const parent = resolveSourcesConfig({
        demoRoots: ["../../packages/registry/demos"],
        uiRoots: [],
        installRoots: [],
      });
      const text = await readSourceAtPath(
        "../../packages/registry/demos/Widget.vue",
        parent,
        docs,
      );
      expect(text).toContain("ok");
      await expect(
        readSourceAtPath("../../packages/../../../outside.txt", parent, docs),
      ).rejects.toMatchObject({ status: 400 });
    }
    finally {
      await rm(temp, { recursive: true, force: true });
    }
  });

  it("returns 400 for absolute paths", async () => {
    await expect(
      readSourceAtPath("/etc/passwd", config, rootDir),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("rejects a symlink that resolves outside readable roots", async () => {
    const temp = await mkdtemp(join(tmpdir(), "source-api-"));
    try {
      const readableDir = join(temp, "packages", "registry", "demos");
      const outsideDir = join(temp, "outside");
      await mkdir(readableDir, { recursive: true });
      await mkdir(join(temp, "app/components"), { recursive: true });
      await mkdir(outsideDir, { recursive: true });
      await writeFile(join(outsideDir, "secret.txt"), "outside", "utf8");
      await symlink(join(outsideDir, "secret.txt"), join(readableDir, "link.txt"));

      const isolated = resolveSourcesConfig({
        demoRoots: ["packages/registry/demos"],
        uiRoots: [],
        installRoots: [],
      });
      await expect(
        readSourceAtPath("packages/registry/demos/link.txt", isolated, temp),
      ).rejects.toMatchObject({ status: 400 });
    }
    finally {
      await rm(temp, { recursive: true, force: true });
    }
  });

  it("lists manual install files for a ui folder", async () => {
    const steps = await listManualInstallSteps("button", config, rootDir);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every(step => step.sourcePath.startsWith("app/components/ui/"))).toBe(true);
    expect(steps.every(step => !step.filename.endsWith(".test.ts"))).toBe(true);
    expect(steps[0]?.filename).toBe("Button.vue");
  });

  it("rejects absolute install roots", () => {
    expect(() =>
      resolveSourcesConfig({ installRoots: ["/"] }),
    ).toThrow(SourcesConfigError);
  });

  it("treats app-root-relative paths when a root is the app directory", () => {
    const appRoot = resolveSourcesConfig({ demoRoots: ["."] });
    expect(looksLikeSourcePath("src/Widget.vue", appRoot)).toBe(true);
    expect(looksLikeSourcePath("ButtonDemo", appRoot)).toBe(false);
    expect(looksLikeSourcePath("border-beam/basic", appRoot)).toBe(false);
  });

  it("keeps slashed demo names as content when install root is the app directory", () => {
    const withInstallDot = resolveSourcesConfig({
      demoRoots: ["packages/registry/demos"],
      installRoots: ["."],
    });
    expect(looksLikeSourcePath("border-beam/basic", withInstallDot)).toBe(false);
  });

  it("treats paths under readable roots as source paths", () => {
    const adopter = resolveSourcesConfig({
      demoRoots: ["packages/registry/demos"],
      uiRoots: ["packages/ui"],
    });
    expect(looksLikeSourcePath("packages/ui/button/Button.vue", adopter)).toBe(true);
    expect(looksLikeSourcePath("border-beam/basic", adopter)).toBe(false);
    expect(looksLikeSourcePath("ButtonDemo", adopter)).toBe(false);
  });
});
