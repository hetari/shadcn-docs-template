import { createRegExp, digit, exactly, oneOrMore } from "magic-regexp";

export const NAV_SEGMENT_ORDER_PREFIX_RE = createRegExp(
  oneOrMore(digit).at.lineStart(),
  exactly("."),
);
