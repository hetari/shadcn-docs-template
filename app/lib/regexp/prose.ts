import { charNotIn, createRegExp, exactly, oneOrMore } from "magic-regexp";

export const PROSE_PRE_TITLE_RE = createRegExp(
  exactly("title=\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
);
