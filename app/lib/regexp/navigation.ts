import { createRegExp, digit, exactly } from "magic-regexp";

export const NAV_SEGMENT_ORDER_PREFIX_RE = createRegExp(
  digit.many().at.lineStart(),
  exactly("."),
);
