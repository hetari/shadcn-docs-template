import { anyOf, charIn, createRegExp, exactly, oneOrMore, wordChar } from "magic-regexp";

export const MD_EXT_RE = createRegExp(exactly(".md").at.lineEnd());

export const COMPONENT_SOURCE_PATH_RE = createRegExp(
  exactly(
    anyOf("ui", "demo"),
    "/",
    oneOrMore(anyOf(wordChar, charIn("./-"))),
    ".",
    anyOf("vue", "ts"),
  ).at.lineStart().at.lineEnd(),
);
