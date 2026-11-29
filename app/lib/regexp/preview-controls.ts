import {
  anyOf,
  charIn,
  charNotIn,
  createRegExp,
  digit,
  exactly,
  global,
  maybe,
  oneOrMore,
  whitespace,
  wordBoundary,
  wordChar,
} from "magic-regexp";
import {
  HEX_BYTE_ESCAPE_RE,
  NUMBER_LITERAL_RE,
  STRING_LITERAL_TYPE_RE,
  UNICODE_ESCAPE_HEX_RE,
} from "./preview-literals";

export {
  HEX_BYTE_ESCAPE_RE,
  NUMBER_LITERAL_RE,
  STRING_LITERAL_TYPE_RE,
  UNICODE_ESCAPE_HEX_RE,
};

function bracketedScalarArray(scalar: "boolean" | "number" | "string", wordBounded = false) {
  const name = wordBounded
    ? exactly(wordBoundary, scalar)
    : exactly(scalar);
  return anyOf(
    exactly(name, whitespace.times.any(), exactly("[", "]")),
    exactly("Array<", whitespace.times.any(), scalar, whitespace.times.any(), ">"),
  );
}

function arrayLeaf(scalar: "string" | "number" | "boolean") {
  return anyOf(
    exactly(scalar, whitespace.times.any(), exactly("[", "]")),
    exactly("Array<", whitespace.times.any(), scalar, whitespace.times.any(), ">"),
  );
}

export function arrayTypePattern(scalar: "string" | "number" | "boolean") {
  const atom = arrayLeaf(scalar);
  const readonlyAtom = anyOf(atom, exactly("readonly", whitespace, atom));
  const typeUnion = anyOf(
    exactly(readonlyAtom, maybe(whitespace, "|", whitespace, anyOf("null", "undefined"))),
    exactly(anyOf("null", "undefined"), whitespace, "|", whitespace, readonlyAtom),
  );
  return createRegExp(typeUnion.at.lineStart().at.lineEnd());
}

export const STRING_ARRAY_TYPE_RE = arrayTypePattern("string");
export const NUMBER_ARRAY_TYPE_RE = arrayTypePattern("number");
export const BOOLEAN_ARRAY_TYPE_RE = arrayTypePattern("boolean");

export const CVA_VARIANT_PROP = createRegExp(
  "Variants[",
  anyOf(
    exactly("\"", oneOrMore(wordChar).grouped(), "\""),
    exactly("'", oneOrMore(wordChar).grouped(), "'"),
  ),
  "]",
);

export const FUNCTION_TYPE_RE = createRegExp(
  exactly(")", whitespace.times.any(), "=>"),
);

export const BOOLEAN_ARRAY_IN_TYPE_RE = createRegExp(bracketedScalarArray("boolean"));
export const NUMBER_ARRAY_IN_TYPE_RE = createRegExp(bracketedScalarArray("number", true));
export const STRING_ARRAY_IN_TYPE_RE = createRegExp(bracketedScalarArray("string", true));

export const DEMO_SUFFIX_RE = createRegExp(exactly("Demo").at.lineEnd());

export const WORD_KEY_RE = createRegExp(oneOrMore(wordChar).at.lineStart().at.lineEnd());

export const TRAILING_SEMICOLONS_RE = createRegExp(
  exactly(";").times.atLeast(1).at.lineEnd(),
);

export const KEY_CHAR_RE = createRegExp(charIn("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz$_-"));

export const KEY_RE = createRegExp(
  oneOrMore(anyOf(wordChar, "-")).at.lineStart().at.lineEnd(),
);

export const TYPE_ALIAS_NAME_RE = createRegExp(
  oneOrMore(wordChar).grouped().at.lineStart().at.lineEnd(),
);

export const KEYOF_TYPEOF_RE = createRegExp(
  exactly(
    "keyof",
    whitespace,
    "typeof",
    whitespace,
    oneOrMore(wordChar).grouped(),
  ).at.lineStart().at.lineEnd(),
);

export const WHITESPACE_CHAR_RE = createRegExp(whitespace);

export const COMMA_OR_WHITESPACE_RE = createRegExp(charIn(" \t\n\r\f\v,"));

export const WORD_CHAR_RE = createRegExp(wordChar);

export const STATEMENT_FOLLOW_RE = createRegExp(
  exactly(
    whitespace.times.any(),
    anyOf(
      exactly("export", whitespace),
      exactly("const", whitespace),
      exactly("let", whitespace),
      exactly("function", whitespace),
      exactly("interface", whitespace),
      exactly("type", whitespace),
      exactly("class", whitespace),
      "//",
      "/*",
    ),
  ).at.lineStart(),
);

export const CVA_DEFAULT_ENTRY_RE = createRegExp(
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
    oneOrMore(wordChar).grouped(),
  ),
  whitespace.times.any(),
  ":",
  whitespace.times.any(),
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
    exactly(maybe("-"), oneOrMore(digit), maybe(exactly("."), oneOrMore(digit))).grouped(),
    anyOf(
      exactly("true", wordBoundary),
      exactly("false", wordBoundary),
    ).grouped(),
  ),
  [global],
);

export const DEFINE_PROPS_OPEN_RE = createRegExp(
  exactly("defineProps", whitespace.times.any(), "<"),
);

export const OBJECT_LIKE_TYPE_RE = createRegExp(
  exactly(
    anyOf(
      "{",
      exactly("Record", whitespace.times.any(), "<"),
      exactly("object", wordBoundary),
    ),
  ).at.lineStart(),
);

export const NUMBER_TUPLE_IN_TYPE_RE = createRegExp(
  exactly(
    charIn("[("),
    oneOrMore(charNotIn("])")),
    "number",
  ).at.lineStart(),
);

export function cvaVariantPropertyPattern(propName: string) {
  return createRegExp(
    anyOf(
      exactly(wordBoundary, propName),
      anyOf(
        exactly("\"", propName, "\""),
        exactly("'", propName, "'"),
      ),
    ),
    whitespace.times.any(),
    ":",
    whitespace.times.any(),
    "{",
  );
}

export function typeAliasDeclPattern(name: string) {
  return createRegExp(
    exactly("type", whitespace.times.any(), wordBoundary, name, whitespace.times.any(), "="),
  );
}
