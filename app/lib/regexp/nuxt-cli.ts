import { anyOf, charIn, createRegExp, exactly } from "magic-regexp";

/** Path separator in argv paths passed to the Nuxt CLI (POSIX or Windows). */
export const PATH_SEPARATOR_RE = createRegExp(charIn("/\\"));

/** Trailing extension on the `nuxt` or `nuxi` CLI entry file. */
export const CLI_SCRIPT_EXTENSION_RE = createRegExp(
  exactly(".", anyOf("mjs", "cjs", "js")).at.lineEnd(),
);
