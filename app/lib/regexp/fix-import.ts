import {
  anyOf,
  charIn,
  charNotIn,
  createRegExp,
  exactly,
  global,
  maybe,
  oneOrMore,
  wordChar,
} from "magic-regexp";

const FIX_IMPORT_ROOT = anyOf("components", "ui", "composables", "lib");

const FIX_IMPORT_PATH_PREFIX_CHAR = charIn(
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_./-",
);

export const FIX_IMPORT_RE = createRegExp(
  exactly(
    "@/",
    oneOrMore(charNotIn("/")),
    "/",
    maybe(exactly(oneOrMore(FIX_IMPORT_PATH_PREFIX_CHAR), "/")),
    FIX_IMPORT_ROOT.grouped(),
    "/",
    oneOrMore(anyOf(wordChar, "-")).grouped(),
  ),
  [global],
);
