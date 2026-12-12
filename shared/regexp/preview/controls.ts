import {
  anyOf,
  char,
  charIn,
  charNotIn,
  createRegExp,
  digit,
  dotAll,
  exactly,
  global,
  letter,
  maybe,
  oneOrMore,
  whitespace,
  wordBoundary,
  wordChar,
} from "magic-regexp";

function bracketedScalarArray(scalar: "boolean" | "number" | "string", wordBounded = false) {
  const name = wordBounded ? exactly(wordBoundary, scalar) : exactly(scalar);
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

function arrayTypePattern(scalar: "string" | "number" | "boolean") {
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

export const FUNCTION_TYPE_RE = createRegExp(exactly(")", whitespace.times.any(), "=>"));

export const BOOLEAN_ARRAY_IN_TYPE_RE = createRegExp(bracketedScalarArray("boolean"));
export const NUMBER_ARRAY_IN_TYPE_RE = createRegExp(bracketedScalarArray("number", true));
export const STRING_ARRAY_IN_TYPE_RE = createRegExp(bracketedScalarArray("string", true));

export const DEMO_SUFFIX_RE = createRegExp(exactly("Demo").at.lineEnd());

export const WORD_KEY_RE = createRegExp(oneOrMore(wordChar).at.lineStart().at.lineEnd());

export const TRAILING_SEMICOLONS_RE = createRegExp(exactly(";").times.atLeast(1).at.lineEnd());

export const KEY_CHAR_RE = createRegExp(
  charIn("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz$_-"),
);

export const KEY_RE = createRegExp(oneOrMore(anyOf(wordChar, "-")).at.lineStart().at.lineEnd());

export const TYPE_ALIAS_NAME_RE = createRegExp(
  oneOrMore(wordChar).grouped().at.lineStart().at.lineEnd(),
);

export const KEYOF_TYPEOF_RE = createRegExp(
  exactly("keyof", whitespace, "typeof", whitespace, oneOrMore(wordChar).grouped())
    .at.lineStart()
    .at.lineEnd(),
);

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
    anyOf(exactly("true", wordBoundary), exactly("false", wordBoundary)).grouped(),
  ),
  [global],
);

export const OBJECT_LIKE_TYPE_RE = createRegExp(
  exactly(
    anyOf("{", exactly("Record", whitespace.times.any(), "<"), exactly("object", wordBoundary)),
  ).at.lineStart(),
);

export const NUMBER_TUPLE_IN_TYPE_RE = createRegExp(
  exactly(charIn("[("), oneOrMore(charNotIn("])")), "number").at.lineStart(),
);

export function cvaVariantPropertyPattern(propName: string) {
  return createRegExp(
    anyOf(
      exactly(wordBoundary, propName),
      anyOf(exactly("\"", propName, "\""), exactly("'", propName, "'")),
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

export const DIGITS_ONLY_RE = createRegExp(oneOrMore(digit).at.lineStart().at.lineEnd());

export const PREVIEW_HINT_PAIR_RE = createRegExp(
  oneOrMore(wordChar).grouped(),
  whitespace.times.any(),
  "=",
  whitespace.times.any(),
  exactly(
    maybe(anyOf("+", "-")),
    anyOf(exactly(oneOrMore(digit), maybe("."), digit.times.any()), exactly(".", oneOrMore(digit))),
  ).grouped(),
  [global],
);

// Empty join keeps grouped() around the whole repetition; otherwise the quantifier is lifted.
const jsdocBody = exactly(exactly(exactly("").notBefore("*", "/"), char).times.any(), "").grouped();

export const JSDOC_PROP_RE = createRegExp(
  "/**",
  jsdocBody,
  "*/",
  whitespace.times.any(),
  oneOrMore(wordChar).grouped(),
  whitespace.times.any(),
  maybe("?"),
  ":",
  [global, dotAll],
);

export const QUOTED_EDGE_RE = createRegExp(
  anyOf(charIn(`"'`).at.lineStart(), charIn(`"'`).at.lineEnd()),
  [global],
);

export const TRAILING_SEMICOLON_RE = createRegExp(
  exactly(";", whitespace.times.any()).at.lineEnd(),
);

export const ARROW_FUNCTION_RE = createRegExp(
  exactly(
    maybe(exactly("async", whitespace.times.any())),
    anyOf(
      exactly("(", charNotIn(")").times.any(), ")"),
      exactly(anyOf(letter, "_", "$"), anyOf(wordChar, "$").times.any()),
    ),
    whitespace.times.any(),
    "=>",
    whitespace.times.any(),
    oneOrMore(char).grouped(),
  )
    .at.lineStart()
    .at.lineEnd(),
  [dotAll],
);

export const IDENT_CHAR_RE = createRegExp(
  charIn("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$"),
);

export const REKA_NAMED_IMPORT_RE = createRegExp(
  "import",
  oneOrMore(whitespace),
  maybe(exactly("type", oneOrMore(whitespace))),
  "{",
  oneOrMore(charNotIn("}")).grouped(),
  "}",
  oneOrMore(whitespace),
  "from",
  oneOrMore(whitespace),
  charIn(`"'`),
  "reka-ui",
  charIn(`"'`),
  [global],
);

export const LEADING_TYPE_KEYWORD_RE = createRegExp(
  exactly("type", oneOrMore(whitespace)).at.lineStart(),
);

export const AS_CLAUSE_RE = createRegExp(
  exactly(oneOrMore(whitespace), "as", oneOrMore(whitespace)),
);

export const PASCAL_TYPE_NAME_RE = createRegExp(exactly(letter.uppercase, wordChar.times.any()), [
  global,
]);
