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

export const COMPONENT_IMPORT_UI_PREFIX_RE = createRegExp(
  exactly("@/components/ui/"),
  [global],
);

export const COMPONENT_IMPORT_PREFIX_RE = createRegExp(
  exactly("@/components/"),
  [global],
);

export const COMPONENT_IMPORT_REWRITE_RE = createRegExp(
  exactly("@/components/", maybe(exactly("ui/").grouped())),
  [global],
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
