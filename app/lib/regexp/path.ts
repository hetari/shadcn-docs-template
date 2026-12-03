import { anyOf, charIn, createRegExp, exactly, global, letter } from "magic-regexp";

export const BACKSLASH_RE = createRegExp(exactly("\\"), [global]);

export const PATH_SEGMENT_RE = createRegExp(charIn("/\\"));

export const CONFIG_ROOT_BACKSLASH_RE = createRegExp(exactly("\\"), [global]);

export const INSTALL_TEST_FILE_RE = createRegExp(
  exactly(".", anyOf("spec", "test"), ".ts").at.lineEnd(),
);

export const TRAILING_SLASH_RE = createRegExp(exactly("/").at.lineEnd());

export const LEADING_SLASH_RE = createRegExp(exactly("/").at.lineStart());

export const CONFIG_ROOT_WINDOWS_DRIVE_RE = createRegExp(letter, exactly(":"));
