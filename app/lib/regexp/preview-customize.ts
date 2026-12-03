import {
  charNotIn,
  createRegExp,
  exactly,
  global,
  letter,
  oneOrMore,
} from "magic-regexp";

export {
  DEFAULT_IMPORT_RE,
  EXPORT_STAR_FROM_RE,
  IMPORT_AS_RE,
  importModuleSpecifier,
  LOCAL_EXPORT_RE,
  MIXED_IMPORT_RE,
  NAMED_IMPORT_RE,
  REEXPORT_FROM_RE,
  RELATIVE_TYPE_IMPORT_FROM_RE,
  TYPE_IMPORT_SEGMENT_RE,
  TYPE_ONLY_IMPORT_LINE_RE,
  VARIANT_IMPORT_RE,
} from "./preview-import";

export const VUE_FILE_TO_INDEX_RE = createRegExp(
  exactly("/", oneOrMore(charNotIn("/")), ".vue").at.lineEnd(),
);

export const VUE_EXTENSION_RE = createRegExp(exactly(".vue").at.lineEnd());

export const KEBAB_PROP_SEGMENT_RE = createRegExp(
  exactly("-", letter.lowercase.grouped()),
  [global],
);
