import { CLI_SCRIPT_EXTENSION_RE, PATH_SEPARATOR_RE } from "~/lib/regexp/nuxt-cli";

export type NuxtPayloadExtraction = false | "client";

function nuxtCliBasename(arg: string): string {
  const segment = arg.split(PATH_SEPARATOR_RE).pop() ?? arg;
  return segment.replace(CLI_SCRIPT_EXTENSION_RE, "");
}

function isNuxtCliArg(arg: string): boolean {
  const base = nuxtCliBasename(arg);
  return base === "nuxt" || base === "nuxi";
}

function nuxtSubcommand(argv: readonly string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (!isNuxtCliArg(argv[i]!))
      continue;
    return argv[i + 1];
  }
  return undefined;
}

/** Client payload extraction is disabled under `nuxt dev` to avoid NUXT_E7002. */
export function payloadExtractionForNuxtCommand(argv: readonly string[]): NuxtPayloadExtraction {
  return nuxtSubcommand(argv) === "dev" ? false : "client";
}
