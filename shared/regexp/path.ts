import { anyOf, charIn, createRegExp, exactly, global, letter } from "magic-regexp";

/** `\` normalized to `/` in roots and glob keys. */
export const BACKSLASH_RE = createRegExp(exactly("\\"), [global]);

/** `/` or `\` in config paths and Nuxt CLI argv. */
export const PATH_SEGMENT_RE = createRegExp(charIn("/\\"));

export const INSTALL_TEST_FILE_RE = createRegExp(
  exactly(".", anyOf("spec", "test"), ".ts").at.lineEnd(),
);

export const TRAILING_SLASH_RE = createRegExp(exactly("/").at.lineEnd());

export const LEADING_SLASH_RE = createRegExp(exactly("/").at.lineStart());

export const CONFIG_ROOT_WINDOWS_DRIVE_RE = createRegExp(letter, exactly(":"));

/** Trailing extension on the `nuxt` or `nuxi` CLI entry file. */
export const CLI_SCRIPT_EXTENSION_RE = createRegExp(
  exactly(".", anyOf("mjs", "cjs", "js")).at.lineEnd(),
);

/** Vite chunk test: `node_modules/vue` and `node_modules/@vue/`. */
export const VUE_VENDOR_CHUNK_RE = createRegExp("node_modules/", anyOf("vue", "@vue/"));

/** Vite chunk test: `node_modules/reka-ui`. */
export const REKA_UI_CHUNK_RE = createRegExp("node_modules/reka-ui");
