import { anyOf, createRegExp, digit, exactly, global, letter } from "magic-regexp";

export const LANGUAGE_PREFIX_RE = createRegExp(exactly("language-").at.lineStart());

export const TRAILING_NEWLINE_RE = createRegExp(exactly("\n").at.lineEnd());

export const LUCIDE_PREFIX_RE = createRegExp(exactly("lucide:").at.lineStart());

export const ICON_PREFIX_RE = createRegExp(exactly("icon-").at.lineStart());

export const FILE_EXT_RE = createRegExp(
  exactly(".", anyOf("vue", "ts")).at.lineEnd(),
);

export function uiFolderPathPattern(folder: string) {
  return createRegExp(
    exactly(`../ui/${folder}/`).at.lineStart(),
  );
}

export const LUCIDE_ICON_SUFFIX_RE = createRegExp(exactly("Icon").at.lineEnd());

export const LUCIDE_PASCAL_SEGMENT_RE = createRegExp(
  exactly(anyOf(digit, letter.lowercase).grouped(), letter.uppercase),
  [global],
);
