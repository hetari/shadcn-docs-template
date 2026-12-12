/**
 * Where a new pattern goes:
 * - text.ts — whitespace and newlines
 * - path.ts — separators, extensions, and module paths
 * - surface.ts — navigation, prose, content routes, ui language, icons, and file extensions
 * - rewrite.ts — import specifiers rewritten for display
 * - preview/literals.ts — string and number literals
 * - preview/imports.ts — import and export statements, plus Vue paths
 * - preview/controls.ts — prop, type, and preview-control parsing
 *
 * Import from the file that defines the pattern, or from this barrel.
 */

// path
export {
  BACKSLASH_RE,
  CLI_SCRIPT_EXTENSION_RE,
  CONFIG_ROOT_WINDOWS_DRIVE_RE,
  INSTALL_TEST_FILE_RE,
  LEADING_SLASH_RE,
  PATH_SEGMENT_RE,
  REKA_UI_CHUNK_RE,
  TRAILING_SLASH_RE,
  VUE_VENDOR_CHUNK_RE,
} from "./path";

export {
  ARROW_FUNCTION_RE,
  AS_CLAUSE_RE,
  BOOLEAN_ARRAY_IN_TYPE_RE,
  BOOLEAN_ARRAY_TYPE_RE,
  COMMA_OR_WHITESPACE_RE,
  CVA_DEFAULT_ENTRY_RE,
  CVA_VARIANT_PROP,
  cvaVariantPropertyPattern,
  DEMO_SUFFIX_RE,
  DIGITS_ONLY_RE,
  FUNCTION_TYPE_RE,
  IDENT_CHAR_RE,
  JSDOC_PROP_RE,
  KEY_CHAR_RE,
  KEY_RE,
  KEYOF_TYPEOF_RE,
  LEADING_TYPE_KEYWORD_RE,
  NUMBER_ARRAY_IN_TYPE_RE,
  NUMBER_ARRAY_TYPE_RE,
  NUMBER_TUPLE_IN_TYPE_RE,
  OBJECT_LIKE_TYPE_RE,
  PASCAL_TYPE_NAME_RE,
  PREVIEW_HINT_PAIR_RE,
  QUOTED_EDGE_RE,
  REKA_NAMED_IMPORT_RE,
  STATEMENT_FOLLOW_RE,
  STRING_ARRAY_IN_TYPE_RE,
  STRING_ARRAY_TYPE_RE,
  TRAILING_SEMICOLON_RE,
  TRAILING_SEMICOLONS_RE,
  TYPE_ALIAS_NAME_RE,
  typeAliasDeclPattern,
  WORD_CHAR_RE,
  WORD_KEY_RE,
} from "./preview/controls";

export {
  DEFAULT_IMPORT_RE,
  EXPORT_STAR_FROM_RE,
  IMPORT_AS_RE,
  importModuleSpecifier,
  KEBAB_PROP_SEGMENT_RE,
  LOCAL_EXPORT_RE,
  MIXED_IMPORT_RE,
  NAMED_IMPORT_RE,
  REEXPORT_FROM_RE,
  RELATIVE_TYPE_IMPORT_FROM_RE,
  TYPE_IMPORT_SEGMENT_RE,
  TYPE_ONLY_IMPORT_LINE_RE,
  TYPE_REEXPORT_FROM_RE,
  VARIANT_IMPORT_RE,
  VUE_EXTENSION_RE,
  VUE_FILE_TO_INDEX_RE,
} from "./preview/imports";

// preview
export {
  BINDING_LITERAL_RE,
  HEX_BYTE_ESCAPE_RE,
  NUMBER_LITERAL_RE,
  STRING_LITERAL_TYPE_RE,
  UNICODE_ESCAPE_HEX_RE,
} from "./preview/literals";

// rewrite
export { COMPONENT_IMPORT_REWRITE_RE } from "./rewrite";
// surface
export {
  FILE_EXT_RE,
  ICON_PREFIX_RE,
  LANGUAGE_PREFIX_RE,
  LUCIDE_PASCAL_SEGMENT_RE,
  LUCIDE_PREFIX_RE,
  MD_EXT_RE,
  NAV_SEGMENT_ORDER_PREFIX_RE,
  PROSE_PRE_TITLE_RE,
} from "./surface";
// text
export { TRAILING_NEWLINE_RE, WHITESPACE_CHAR_RE } from "./text";
