import {
  anyOf,
  charNotIn,
  createRegExp,
  digit,
  exactly,
  global,
  letter,
  oneOrMore,
} from "magic-regexp";

export const NAV_SEGMENT_ORDER_PREFIX_RE = createRegExp(
  oneOrMore(digit).at.lineStart(),
  exactly("."),
);

export const PROSE_PRE_TITLE_RE = createRegExp(
  exactly("title=\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
);

export const MD_EXT_RE = createRegExp(exactly(".md").at.lineEnd());

export const LANGUAGE_PREFIX_RE = createRegExp(exactly("language-").at.lineStart());

export const LUCIDE_PREFIX_RE = createRegExp(exactly("lucide:").at.lineStart());

export const ICON_PREFIX_RE = createRegExp(exactly("icon-").at.lineStart());

export const FILE_EXT_RE = createRegExp(exactly(".", anyOf("vue", "ts")).at.lineEnd());

export const LUCIDE_PASCAL_SEGMENT_RE = createRegExp(
  exactly(anyOf(digit, letter.lowercase).grouped(), letter.uppercase),
  [global],
);
