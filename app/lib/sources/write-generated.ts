import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ResolvedSourcesConfig } from "./types";
import { generatePreviewGlobsModule } from "./generate-preview-globs";

export async function writeGeneratedModules(
  config: ResolvedSourcesConfig,
  rootDir: string,
): Promise<string> {
  const target = join(rootDir, "app/generated/preview-globs.ts");
  await mkdir(dirname(target), { recursive: true });
  const source = generatePreviewGlobsModule(config);
  await writeFile(target, source, "utf8");
  await writeFile(
    join(rootDir, "app/generated/sources-config.json"),
    `${JSON.stringify(config, null, 2)}\n`,
    "utf8",
  );
  return target;
}
