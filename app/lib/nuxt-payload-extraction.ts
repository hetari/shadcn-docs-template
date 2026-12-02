import { CLI_SCRIPT_EXTENSION_RE, PATH_SEPARATOR_RE } from "./regexp/nuxt-cli";

export type NuxtPayloadExtraction = false | "client";

const PAYLOAD_EXTRACTION_OFF_ENV = "NUXT_DOCS_DISABLE_PAYLOAD_EXTRACTION";

/** Nuxt global options that take a separate argv value after the flag. */
const NUXT_OPTION_VALUE_NEXT = new Set([
  "-c",
  "--cwd",
  "-h",
  "--host",
  "-p",
  "--port",
  "--dotenv",
]);

function nuxtCliBasename(arg: string): string {
  const segment = arg.split(PATH_SEPARATOR_RE).pop() ?? arg;
  return segment.replace(CLI_SCRIPT_EXTENSION_RE, "");
}

function isNuxtCliArg(arg: string): boolean {
  const base = nuxtCliBasename(arg);
  return base === "nuxt" || base === "nuxi";
}

function optionConsumesNextValue(arg: string): boolean {
  if (arg.includes("="))
    return false;
  const flag = arg.split("=")[0]!;
  return NUXT_OPTION_VALUE_NEXT.has(flag);
}

function nuxtSubcommand(argv: readonly string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    if (!isNuxtCliArg(argv[i]!))
      continue;
    for (let j = i + 1; j < argv.length; j++) {
      const arg = argv[j]!;
      if (arg.startsWith("-")) {
        if (optionConsumesNextValue(arg))
          j++;
        continue;
      }
      return arg;
    }
    return undefined;
  }
  return undefined;
}

/** Client payload extraction is disabled under `nuxt dev` to avoid NUXT_E7002. */
export function payloadExtractionForNuxtCommand(argv: readonly string[]): NuxtPayloadExtraction {
  if (process.env[PAYLOAD_EXTRACTION_OFF_ENV] === "1") // eslint-disable-line node/no-process-env -- forked dev inherits parent flag
    return false;

  const subcommand = nuxtSubcommand(argv);
  if (subcommand === "dev") {
    process.env[PAYLOAD_EXTRACTION_OFF_ENV] = "1"; // eslint-disable-line node/no-process-env -- propagate to forked dev child
    return false;
  }
  return "client";
}
