import {
  anyOf,
  caseInsensitive,
  charNotIn,
  createRegExp,
  exactly,
  global,
  letter,
  maybe,
  oneOrMore,
  whitespace,
  wordBoundary,
  wordChar,
} from "magic-regexp";

/** `import { … } from "…"` or `import { … } from '…'` tail (path in capture group). */
const IMPORT_FROM_QUOTED = exactly(
  whitespace,
  "from",
  whitespace,
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
  ),
);

/** Captured groups from a magic-regexp `exec` or a manual test fixture. */
type ImportPathMatch = readonly (string | undefined)[];

/** Module path from import patterns that pair quote-specific captures. */
export function importModuleSpecifier(
  match: ImportPathMatch,
  pathGroup: number,
): string | undefined {
  const path = match[pathGroup] ?? match[pathGroup + 1];
  return path?.length ? path : undefined;
}

export const DEFAULT_IMPORT_RE = createRegExp(
  exactly("import"),
  whitespace,
  oneOrMore(wordChar).grouped(),
  IMPORT_FROM_QUOTED,
  [global],
);

export const NAMED_IMPORT_RE = createRegExp(
  exactly("import"),
  whitespace,
  exactly("{", oneOrMore(charNotIn("}")).grouped(), "}"),
  IMPORT_FROM_QUOTED,
  [global],
);

export const MIXED_IMPORT_RE = createRegExp(
  exactly("import"),
  whitespace,
  oneOrMore(wordChar).grouped(),
  exactly(","),
  whitespace,
  exactly("{", oneOrMore(charNotIn("}")).grouped(), "}"),
  IMPORT_FROM_QUOTED,
  [global],
);

export const IMPORT_AS_RE = createRegExp(
  exactly(
    maybe(exactly("type"), whitespace),
    oneOrMore(wordChar).grouped(),
    maybe(exactly(whitespace, "as", whitespace), oneOrMore(wordChar).grouped()),
  )
    .at.lineStart()
    .at.lineEnd(),
);

export const TYPE_IMPORT_SEGMENT_RE = createRegExp(
  exactly(whitespace.times.any(), exactly("type"), whitespace).at.lineStart(),
  [caseInsensitive],
);

export const TYPE_ONLY_IMPORT_LINE_RE = createRegExp(
  exactly(
    whitespace.times.any(),
    exactly("import"),
    whitespace,
    exactly("type"),
    wordBoundary,
  ).at.lineStart(),
);

export const REEXPORT_FROM_RE = createRegExp(
  exactly("export"),
  whitespace,
  exactly("{", oneOrMore(charNotIn("}")).grouped(), "}"),
  whitespace,
  exactly("from"),
  whitespace,
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
  ),
  [global],
);

/** `export type { … } from "./types"` (value or type re-export forms). */
export const TYPE_REEXPORT_FROM_RE = createRegExp(
  exactly("export"),
  whitespace,
  exactly("type"),
  whitespace,
  exactly("{", oneOrMore(charNotIn("}")).grouped(), "}"),
  whitespace,
  exactly("from"),
  whitespace,
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
  ),
  [global],
);

export const EXPORT_STAR_FROM_RE = createRegExp(
  exactly("export"),
  whitespace,
  exactly("*"),
  whitespace,
  exactly("from"),
  whitespace,
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
  ),
  [global],
);

export const LOCAL_EXPORT_RE = createRegExp(
  exactly("export"),
  whitespace,
  exactly("{", oneOrMore(charNotIn("}")).grouped(), "}").notBefore(exactly(whitespace, "from")),
  [global],
);

/** `import type { … } from "./types"` (relative specifier only). */
export const RELATIVE_TYPE_IMPORT_FROM_RE = createRegExp(
  exactly("import"),
  whitespace,
  exactly("type"),
  whitespace,
  anyOf(
    exactly("{", oneOrMore(charNotIn("}")), "}"),
    exactly("*", whitespace, exactly("as"), whitespace, oneOrMore(wordChar)),
  ),
  whitespace,
  exactly("from"),
  whitespace,
  anyOf(
    exactly("\"", exactly(".", oneOrMore(charNotIn("\""))).grouped(), "\""),
    exactly("'", exactly(".", oneOrMore(charNotIn("'"))).grouped(), "'"),
  ),
  [global],
);

export const VARIANT_IMPORT_RE = createRegExp(
  exactly("import"),
  whitespace,
  exactly("type"),
  whitespace,
  exactly("{"),
  maybe(oneOrMore(charNotIn("}"))),
  "Variants",
  maybe(oneOrMore(charNotIn("}"))),
  exactly("}"),
  whitespace,
  exactly("from"),
  whitespace,
  anyOf(
    exactly("\"", oneOrMore(charNotIn("\"")).grouped(), "\""),
    exactly("'", oneOrMore(charNotIn("'")).grouped(), "'"),
  ),
);

export const VUE_FILE_TO_INDEX_RE = createRegExp(
  exactly("/", oneOrMore(charNotIn("/")), ".vue").at.lineEnd(),
);

export const VUE_EXTENSION_RE = createRegExp(exactly(".vue").at.lineEnd());

export const KEBAB_PROP_SEGMENT_RE = createRegExp(exactly("-", letter.lowercase.grouped()), [
  global,
]);
