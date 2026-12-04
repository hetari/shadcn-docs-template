import {
  anyOf,
  caseInsensitive,
  char,
  charIn,
  charNotIn,
  createRegExp,
  digit,
  exactly,
  maybe,
  oneOrMore,
} from "magic-regexp";

const NUMBER_LITERAL = exactly(
  maybe("-"),
  oneOrMore(digit),
  maybe(exactly("_", oneOrMore(digit))).times.any(),
  maybe(exactly("."), oneOrMore(digit), maybe(exactly("_", oneOrMore(digit))).times.any()),
);

export const NUMBER_LITERAL_RE = createRegExp(NUMBER_LITERAL.at.lineStart().at.lineEnd());

export const UNICODE_ESCAPE_HEX_RE = createRegExp(
  exactly(oneOrMore(charIn("0123456789abcdefABCDEF")).times(4))
    .at.lineStart()
    .at.lineEnd(),
  [caseInsensitive],
);

export const HEX_BYTE_ESCAPE_RE = createRegExp(
  exactly(oneOrMore(charIn("0123456789abcdefABCDEF")).times(2))
    .at.lineStart()
    .at.lineEnd(),
  [caseInsensitive],
);

function quotedLiteralBody(quote: "\"" | "'") {
  return oneOrMore(anyOf(charNotIn(`${quote}\\`), exactly("\\", char)));
}

export const BINDING_LITERAL_RE = createRegExp(
  exactly(
    anyOf(
      "true",
      "false",
      NUMBER_LITERAL,
      exactly("'", quotedLiteralBody("'"), "'"),
      exactly("\"", quotedLiteralBody("\""), "\""),
    ),
  )
    .at.lineStart()
    .at.lineEnd(),
);

export const STRING_LITERAL_TYPE_RE = createRegExp(
  exactly(
    anyOf(
      exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
      exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
    ),
  )
    .at.lineStart()
    .at.lineEnd(),
);
