import { createRegExp, exactly, whitespace } from "magic-regexp";

export const WHITESPACE_CHAR_RE = createRegExp(whitespace);

export const TRAILING_NEWLINE_RE = createRegExp(exactly("\n").at.lineEnd());
