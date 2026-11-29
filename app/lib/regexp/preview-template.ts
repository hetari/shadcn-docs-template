import { charIn, createRegExp, exactly, oneOrMore, whitespace } from "magic-regexp";
import { BINDING_LITERAL_RE, HEX_BYTE_ESCAPE_RE, NUMBER_LITERAL_RE, UNICODE_ESCAPE_HEX_RE } from "./preview-literals";

export {
  BINDING_LITERAL_RE,
  HEX_BYTE_ESCAPE_RE,
  NUMBER_LITERAL_RE,
  UNICODE_ESCAPE_HEX_RE,
};

export const WHITESPACE_ONLY_RE = createRegExp(
  exactly(whitespace.times.any()).at.lineStart().at.lineEnd(),
);

export const HORIZONTAL_WHITESPACE_ONLY_RE = createRegExp(
  exactly(oneOrMore(charIn(" \t\f\r\v"))).at.lineStart().at.lineEnd(),
);

export const DOUBLE_SPACE_RE = createRegExp(
  exactly(" ").times.atLeast(2),
);

export const INTERNAL_WHITESPACE_RE = createRegExp(charIn("\n\t"));

export const SLOT_MUSTACHE_SPECIAL_RE = createRegExp(charIn("{}"));
