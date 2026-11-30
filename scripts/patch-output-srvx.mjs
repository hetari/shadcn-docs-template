import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

const rootDir = process.cwd();
const outSrvx = join(rootDir, ".output/server/node_modules/srvx");
const srvxRoot = join(rootDir, "node_modules/srvx");

if (!existsSync(outSrvx) || !existsSync(srvxRoot)) {
  process.exit(0);
}

cpSync(srvxRoot, outSrvx, { recursive: true, force: true });
