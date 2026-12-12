import { parse } from "@vue/compiler-sfc";
import {
  ARROW_FUNCTION_RE,
  AS_CLAUSE_RE,
  BOOLEAN_ARRAY_IN_TYPE_RE,
  BOOLEAN_ARRAY_TYPE_RE,
  COMMA_OR_WHITESPACE_RE,
  CVA_DEFAULT_ENTRY_RE,
  CVA_VARIANT_PROP,
  cvaVariantPropertyPattern,
  DEMO_SUFFIX_RE,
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
} from "~~/shared/regexp/preview/controls";
import {
  HEX_BYTE_ESCAPE_RE,
  NUMBER_LITERAL_RE,
  STRING_LITERAL_TYPE_RE,
  UNICODE_ESCAPE_HEX_RE,
} from "~~/shared/regexp/preview/literals";
import { WHITESPACE_CHAR_RE } from "~~/shared/regexp/text";
import { colorToString, parseColor } from "reka-ui";
import { isColorValue } from "@/components/ui/color-picker/useColorPicker";

import type { ControlValue, FlatControls, PreviewControl } from "./preview-controls-model";

export * from "./preview-controls-model";

const SKIP_PROPS = new Set([
  "id",
  "class",
  "className",
  "style",
  "key",
  "ref",
  "modelValue",
  "modelModifiers",
  "as",
  "asChild",
]);

function filterControlsByRoots(controls: FlatControls, roots: ReadonlySet<string>): FlatControls {
  if (roots.size === 0)
    return controls;
  const propOf = (key: string) => key.split(".")[0] ?? key;
  const props = new Set(Array.from(roots, propOf));
  return Object.fromEntries(Object.entries(controls).filter(([key]) => props.has(propOf(key))));
}

type PreviewNumberHints = Pick<PreviewControl, "min" | "max" | "step">;

type ParsedProp = {
  typeText: string;
  optional: boolean;
  preview?: PreviewNumberHints;
};

/** Parse `/** @preview min=0 max=1 step=0.05 *\/` on demo defaults or prop JSDoc. */
function parsePreviewNumberHints(text: string): PreviewNumberHints | undefined {
  const marker = "@preview";
  const at = text.indexOf(marker);
  if (at === -1)
    return undefined;

  const hints: PreviewNumberHints = {};
  const tail = text.slice(at + marker.length);
  for (const match of tail.matchAll(PREVIEW_HINT_PAIR_RE)) {
    const key: string | undefined = match[1];
    const value = Number(match[2]);
    if (Number.isNaN(value))
      continue;
    if (key === "min" || key === "max" || key === "step")
      hints[key] = value;
  }
  return Object.keys(hints).length > 0 ? hints : undefined;
}

function previewHintsFromInterfaceBody(body: string): Record<string, PreviewNumberHints> {
  const hints: Record<string, PreviewNumberHints> = {};
  for (const match of body.matchAll(JSDOC_PROP_RE)) {
    const doc = match[1] ?? "";
    const key = match[2];
    if (!key)
      continue;
    const parsed = parsePreviewNumberHints(doc);
    if (parsed)
      hints[key] = parsed;
  }
  return hints;
}

function applyPreviewHints(control: PreviewControl, hints?: PreviewNumberHints) {
  if (!hints)
    return;
  if (hints.min !== undefined)
    control.min = hints.min;
  if (hints.max !== undefined)
    control.max = hints.max;
  if (hints.step !== undefined)
    control.step = hints.step;
}

function isArrowGreaterThan(source: string, index: number): boolean {
  return source[index] === ">" && source[index - 1] === "=";
}

function isUnescapedQuote(source: string, index: number, quote: string): boolean {
  if (source[index] !== quote)
    return false;
  let slashes = 0;
  for (let at = index - 1; at >= 0 && source[at] === "\\"; at--) slashes++;
  return slashes % 2 === 0;
}

function isCompleteQuotedLiteral(raw: string): boolean {
  const quote = raw[0];
  if (quote !== "\"" && quote !== "'" && quote !== "`")
    return false;
  if (raw.at(-1) !== quote)
    return false;
  for (let index = 1; index < raw.length - 1; index++) {
    if (isUnescapedQuote(raw, index, quote))
      return false;
  }
  return isUnescapedQuote(raw, raw.length - 1, quote);
}

function findDefinePropsIndex(source: string): number {
  const marker = "defineProps";
  let inString = false;
  let stringChar = "";

  for (let index = 0; index <= source.length - marker.length; index++) {
    const char = source[index] ?? "";
    if (inString) {
      if (isUnescapedQuote(source, index, stringChar))
        inString = false;
      continue;
    }
    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      continue;
    }
    const commentEnd = commentSkipIndex(source, index);
    if (commentEnd !== null) {
      index = commentEnd - 1;
      continue;
    }
    if (!source.startsWith(marker, index))
      continue;

    let at = index + marker.length;
    while (at < source.length && WHITESPACE_CHAR_RE.test(source[at] ?? "")) at++;
    if (source[at] === "<" || source[at] === "(")
      return index;
  }
  return -1;
}

/** Index just after a comment, or the newline that ends a line comment. Null when `index` is not a comment. */
function commentSkipIndex(source: string, index: number): number | null {
  if (source.startsWith("//", index)) {
    const newline = source.indexOf("\n", index + 2);
    return newline === -1 ? source.length : newline;
  }
  if (source.startsWith("/*", index)) {
    const end = source.indexOf("*/", index + 2);
    return end === -1 ? source.length : end + 2;
  }
  return null;
}

function withoutComments(source: string): string {
  let result = "";
  let inString = false;
  let stringChar = "";

  for (let index = 0; index < source.length; index++) {
    const char = source[index] ?? "";

    if (inString) {
      result += char;
      if (isUnescapedQuote(source, index, stringChar))
        inString = false;
      continue;
    }

    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      result += char;
      continue;
    }

    const commentEnd = commentSkipIndex(source, index);
    if (commentEnd !== null) {
      result += " ";
      index = commentEnd - 1;
      continue;
    }

    result += char;
  }

  return result;
}

function closeDelimiterIndex(
  source: string,
  openIndex: number,
  open: string,
  close: string,
): number | null {
  let depth = 0;
  let inString = false;
  let stringChar = "";

  for (let index = openIndex; index < source.length; index++) {
    const char = source[index] ?? "";

    if (inString) {
      if (isUnescapedQuote(source, index, stringChar))
        inString = false;
      continue;
    }

    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      continue;
    }

    const commentEnd = commentSkipIndex(source, index);
    if (commentEnd !== null) {
      index = commentEnd - 1;
      continue;
    }

    if (char === open) {
      depth++;
    }
    else if (char === close && !isArrowGreaterThan(source, index)) {
      depth--;
      if (depth === 0)
        return index;
    }
  }

  return null;
}

function sliceDelimited(
  source: string,
  openIndex: number,
  open: string,
  close: string,
): string | null {
  const end = closeDelimiterIndex(source, openIndex, open, close);
  return end === null ? null : source.slice(openIndex + 1, end);
}

function splitOutside(source: string, separators: string, pairs: string): string[] {
  const opens: Record<string, string> = {};
  const closes = new Set<string>();
  for (let index = 0; index < pairs.length; index += 2) {
    const open = pairs[index] ?? "";
    closes.add(pairs[index + 1] ?? "");
    opens[open] = pairs[index + 1] ?? "";
  }

  const parts: string[] = [];
  let depth = 0;
  let inString = false;
  let stringChar = "";
  let start = 0;

  for (let index = 0; index < source.length; index++) {
    const char = source[index] ?? "";

    if (inString) {
      if (isUnescapedQuote(source, index, stringChar))
        inString = false;
      continue;
    }

    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      continue;
    }

    const commentEnd = commentSkipIndex(source, index);
    if (commentEnd !== null) {
      index = commentEnd - 1;
      continue;
    }

    if (opens[char]) {
      depth++;
    }
    else if (closes.has(char) && !isArrowGreaterThan(source, index)) {
      depth = Math.max(0, depth - 1);
    }
    else if (depth === 0 && separators.includes(char)) {
      const piece = source.slice(start, index).trim();
      if (piece)
        parts.push(piece);
      start = index + 1;
    }
  }

  const tail = source.slice(start).trim();
  if (tail)
    parts.push(tail);
  return parts;
}

function splitIntersection(typeSource: string): string[] {
  return splitOutside(typeSource, "&", "<>{}()[]");
}

function readUntilStatementEnd(source: string, start: number): string {
  let angle = 0;
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let inString = false;
  let stringChar = "";

  for (let index = start; index < source.length; index++) {
    const char = source[index] ?? "";

    if (inString) {
      if (isUnescapedQuote(source, index, stringChar))
        inString = false;
      continue;
    }

    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      continue;
    }

    const commentEnd = commentSkipIndex(source, index);
    if (commentEnd !== null) {
      index = commentEnd - 1;
      continue;
    }

    if (char === "<")
      angle++;
    else if (char === ">" && !isArrowGreaterThan(source, index))
      angle = Math.max(0, angle - 1);
    else if (char === "{")
      brace++;
    else if (char === "}")
      brace = Math.max(0, brace - 1);
    else if (char === "(")
      paren++;
    else if (char === ")")
      paren = Math.max(0, paren - 1);
    else if (char === "[")
      bracket++;
    else if (char === "]")
      bracket = Math.max(0, bracket - 1);
    else if (char === ";" && angle === 0 && brace === 0 && paren === 0 && bracket === 0)
      return source.slice(start, index);

    if (char === "\n" && angle === 0 && brace === 0 && paren === 0 && bracket === 0) {
      const rest = source.slice(index + 1);
      if (STATEMENT_FOLLOW_RE.test(rest))
        return source.slice(start, index);
    }
  }

  return source.slice(start);
}

function isDeclarationStart(script: string, at: number): boolean {
  let index = at - 1;
  while (index >= 0 && (script[index] === " " || script[index] === "\t")) index--;

  if (index >= 5 && script.slice(index - 5, index + 1) === "export") {
    index -= 6;
    while (index >= 0 && (script[index] === " " || script[index] === "\t")) index--;
  }

  return index < 0 || script[index] === "\n" || script[index] === ";";
}

function typeAliasRhs(script: string, name: string): string | null {
  const pattern = typeAliasDeclPattern(name);
  let from = 0;

  while (from < script.length) {
    const match = pattern.exec(script.slice(from));
    if (!match)
      return null;
    const at = from + (match.index ?? 0);
    if (isDeclarationStart(script, at)) {
      const rhs = readUntilStatementEnd(script, at + match[0].length).trim();
      return rhs || null;
    }
    from = at + match[0].length;
  }

  return null;
}

const DEFAULT_STRING_ESCAPES: Record<string, string> = {
  "n": "\n",
  "r": "\r",
  "t": "\t",
  "b": "\b",
  "f": "\f",
  "v": "\v",
  "0": "\0",
  "\\": "\\",
  "'": "'",
  "\"": "\"",
};

/** Decode a JavaScript string body. `octalGuard` rejects `\0` followed by a digit. */
export function decodeJsStringBody(body: string, octalGuard = false): string | undefined {
  let out = "";
  for (let index = 0; index < body.length; index++) {
    const char = body[index] ?? "";
    if (char !== "\\") {
      out += char;
      continue;
    }
    const next = body[++index];
    if (next === undefined)
      return undefined;
    if (next === "u" || next === "x") {
      const size = next === "u" ? 4 : 2;
      const hex = body.slice(index + 1, index + 1 + size);
      const ok = size === 4 ? UNICODE_ESCAPE_HEX_RE.test(hex) : HEX_BYTE_ESCAPE_RE.test(hex);
      if (!ok)
        return undefined;
      out += String.fromCharCode(Number.parseInt(hex, 16));
      index += size;
      continue;
    }
    if (octalGuard && next === "0") {
      const following = body[index + 1];
      if (following !== undefined && following >= "0" && following <= "9")
        return undefined;
    }
    const escaped = DEFAULT_STRING_ESCAPES[next];
    if (escaped === undefined)
      return undefined;
    out += escaped;
  }
  return out;
}

function decodeDefaultStringLiteral(raw: string): string | undefined {
  const quote = raw[0];
  if (quote !== "\"" && quote !== "'")
    return undefined;
  return decodeJsStringBody(raw.slice(1, -1));
}

function findInterface(script: string, name: string): number | null {
  const needle = `interface ${name}`;
  let from = 0;
  while (from < script.length) {
    const at = script.indexOf(needle, from);
    if (at === -1)
      return null;
    const after = script[at + needle.length] ?? "";
    const boundary
      = after === " " || after === "\t" || after === "\n" || after === "{" || after === "<";
    if (boundary && isDeclarationStart(script, at))
      return at;
    from = at + needle.length;
  }
  return null;
}

function interfaceBody(script: string, name: string): string | null {
  const at = findInterface(script, name);
  if (at === null)
    return null;
  const brace = script.indexOf("{", at + `interface ${name}`.length);
  if (brace === -1)
    return null;
  return extractBracedBlock(script, brace);
}

function interfaceExtends(script: string, name: string): string[] {
  const at = findInterface(script, name);
  if (at === null)
    return [];
  let cursor = at + `interface ${name}`.length;
  while (cursor < script.length && WHITESPACE_CHAR_RE.test(script[cursor] ?? "")) cursor++;
  if (!script.startsWith("extends", cursor))
    return [];
  cursor += "extends".length;
  const brace = script.indexOf("{", cursor);
  if (brace === -1)
    return [];
  return splitOutside(script.slice(cursor, brace).trim(), ",", "<>{}()[]")
    .map(base => base.match(TYPE_ALIAS_NAME_RE)?.[1] ?? "")
    .filter(Boolean);
}

function propsFromInterface(
  script: string,
  name: string,
  seen: Set<string>,
): Record<string, ParsedProp> {
  const props: Record<string, ParsedProp> = {};
  for (const base of interfaceExtends(script, name)) {
    if (seen.has(base))
      continue;

    seen.add(base);
    const alias = typeAliasRhs(script, base);
    if (alias) {
      Object.assign(props, collectPropsFromType(script, alias, seen));
      continue;
    }
    Object.assign(props, propsFromInterface(script, base, seen));
  }

  const body = interfaceBody(script, name);
  if (body) {
    const previewByKey = previewHintsFromInterfaceBody(body);
    Object.assign(props, parsePropsFromTypeBlock(body));
    for (const [key, hint] of Object.entries(previewByKey)) {
      if (props[key])
        props[key].preview = hint;
    }
  }

  return props;
}

function parsePickUtility(part: string): { base: string; keys: string[] } | null {
  const trimmed = withoutComments(part).trim();
  if (!trimmed.startsWith("Pick<"))
    return null;

  const inner = sliceDelimited(trimmed, trimmed.indexOf("<"), "<", ">");
  if (!inner)
    return null;

  const comma = splitOutside(inner, ",", "<>{}()[]");
  if (comma.length < 2)
    return null;

  const base = comma[0]?.trim() ?? "";
  const keySource = comma.slice(1).join(",").trim();
  const keys = splitOutside(keySource, "|", "<>{}()[]")
    .map(member => member.trim().replace(QUOTED_EDGE_RE, ""))
    .filter(key => WORD_KEY_RE.test(key));

  return base && keys.length ? { base, keys } : null;
}

function collectPropsFromType(
  script: string,
  typeSource: string,
  seen: Set<string>,
): Record<string, ParsedProp> {
  const props: Record<string, ParsedProp> = {};

  for (const part of splitIntersection(withoutComments(typeSource))) {
    if (part.startsWith("{")) {
      const body = extractBracedBlock(part, 0);
      if (body)
        Object.assign(props, parsePropsFromTypeBlock(body));
      continue;
    }

    const pick = parsePickUtility(part);
    if (pick) {
      const baseProps = collectPropsFromType(script, pick.base, new Set(seen));
      for (const key of pick.keys) {
        if (baseProps[key])
          props[key] = baseProps[key];
      }
      continue;
    }

    const name = part.match(TYPE_ALIAS_NAME_RE)?.[1];
    if (!name || seen.has(name))
      continue;

    seen.add(name);
    const alias = typeAliasRhs(script, name);
    if (alias) {
      Object.assign(props, collectPropsFromType(script, alias, seen));
      continue;
    }

    if (interfaceBody(script, name) !== null || interfaceExtends(script, name).length > 0)
      Object.assign(props, propsFromInterface(script, name, seen));
  }

  return props;
}

function definedProps(script: string, typeScript = script): Record<string, ParsedProp> | null {
  const stripped = withoutComments(script);
  const defineAt = findDefinePropsIndex(stripped);
  if (defineAt === -1)
    return null;

  const open = stripped.indexOf("<", defineAt);
  if (open === -1)
    return null;

  const typeArg = sliceDelimited(stripped, open, "<", ">");
  if (!typeArg?.trim())
    return null;

  const props = collectPropsFromType(typeScript, typeArg.trim(), new Set());
  return Object.keys(props).length ? props : null;
}

function extractWithDefaultsBlock(script: string): string | null {
  const stripped = withoutComments(script);
  const defineAt = findDefinePropsIndex(stripped);
  if (defineAt === -1 || !stripped.includes("withDefaults"))
    return null;

  const genericOpen = stripped.indexOf("<", defineAt);
  if (genericOpen === -1)
    return null;

  const genericClose = closeDelimiterIndex(stripped, genericOpen, "<", ">");
  if (genericClose === null)
    return null;

  let cursor = genericClose + 1;
  while (cursor < stripped.length && WHITESPACE_CHAR_RE.test(stripped[cursor] ?? "")) cursor++;
  if (stripped[cursor] !== "(")
    return null;
  cursor++;
  while (cursor < stripped.length && WHITESPACE_CHAR_RE.test(stripped[cursor] ?? "")) cursor++;
  if (stripped[cursor] !== ")")
    return null;

  let commaAt = cursor + 1;
  while (commaAt < stripped.length && WHITESPACE_CHAR_RE.test(stripped[commaAt] ?? "")) commaAt++;
  if (stripped[commaAt] !== ",")
    return null;

  const brace = stripped.indexOf("{", commaAt);
  if (brace === -1)
    return null;

  return extractBracedBlock(stripped, brace);
}

function scanDefaultValue(block: string, start: number): { raw: string; end: number } {
  let index = start;
  while (index < block.length && WHITESPACE_CHAR_RE.test(block[index] ?? "")) index++;

  const first = block[index];
  if (first === "\"" || first === "'") {
    const quote = first;
    index++;
    while (index < block.length) {
      if (isUnescapedQuote(block, index, quote))
        break;
      index++;
    }
    const end = index < block.length ? index + 1 : index;
    let after = end;
    while (after < block.length && WHITESPACE_CHAR_RE.test(block[after] ?? "")) after++;
    const next = block[after];
    if (next !== undefined && next !== "," && next !== "}") {
      index = start;
      while (index < block.length && WHITESPACE_CHAR_RE.test(block[index] ?? "")) index++;
    }
    else {
      return { raw: block.slice(start, end).trim(), end };
    }
  }

  let depth = 0;
  let inString = false;
  let stringChar = "";
  const valueStart = index;
  while (index < block.length) {
    if (depth === 0 && !inString && block.startsWith("//", index)) {
      index += 2;
      while (index < block.length && block[index] !== "\n") index++;
      continue;
    }
    if (depth === 0 && !inString && block.startsWith("/*", index)) {
      const end = block.indexOf("*/", index + 2);
      index = end === -1 ? block.length : end + 2;
      continue;
    }
    const char = block[index] ?? "";
    if (inString) {
      if (isUnescapedQuote(block, index, stringChar))
        inString = false;
      index++;
      continue;
    }
    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      index++;
      continue;
    }
    if (char === "(" || char === "{" || char === "[")
      depth++;
    else if (char === ")" || char === "}" || char === "]")
      depth = Math.max(0, depth - 1);
    else if (char === "," && depth === 0)
      break;
    index++;
  }

  return { raw: withoutComments(block.slice(valueStart, index)).trim(), end: index };
}

function skipWithDefaultsNoise(block: string, index: number): number {
  let cursor = index;
  while (cursor < block.length) {
    while (cursor < block.length && COMMA_OR_WHITESPACE_RE.test(block[cursor] ?? "")) cursor++;
    if (block.startsWith("//", cursor)) {
      cursor += 2;
      while (cursor < block.length && block[cursor] !== "\n") cursor++;
      continue;
    }
    if (block.startsWith("/*", cursor)) {
      const end = block.indexOf("*/", cursor + 2);
      cursor = end === -1 ? block.length : end + 2;
      continue;
    }
    break;
  }
  return cursor;
}

function skipObjectSpread(block: string, index: number): number {
  if (!block.startsWith("...", index))
    return index;

  let cursor = index + 3;
  let depth = 0;
  while (cursor < block.length) {
    const char = block[cursor] ?? "";
    if (char === "(" || char === "{" || char === "[")
      depth++;
    else if (char === ")" || char === "}" || char === "]")
      depth = Math.max(0, depth - 1);
    else if (char === "," && depth === 0)
      return cursor + 1;
    cursor++;
  }
  return cursor;
}

function parseJsLiteral(raw: string): unknown {
  let value = raw.trim().replace(TRAILING_SEMICOLON_RE, "");
  const arrow = value.match(ARROW_FUNCTION_RE);
  if (arrow?.[1])
    value = arrow[1].trim();
  if (value.startsWith("(") && value.endsWith(")")) {
    const inner = sliceDelimited(value, 0, "(", ")");
    if (inner !== null && value === `(${inner})`)
      value = inner.trim();
  }

  if ((value.startsWith("\"") || value.startsWith("'")) && isCompleteQuotedLiteral(value))
    return decodeDefaultStringLiteral(value);
  if (value === "true")
    return true;
  if (value === "false")
    return false;
  if (NUMBER_LITERAL_RE.test(value))
    return Number(value.replaceAll("_", ""));

  if (value.startsWith("[")) {
    const inner = sliceDelimited(value, 0, "[", "]");
    if (inner === null)
      return undefined;
    const items: unknown[] = [];
    for (const part of splitOutside(inner, ",", "<>{}()[]")) {
      const parsed = parseJsLiteral(part);
      if (parsed !== undefined)
        items.push(parsed);
    }
    return items;
  }

  if (value.startsWith("{")) {
    const inner = extractBracedBlock(value, 0);
    if (inner === null)
      return undefined;
    return parseStructuredDefaults(inner);
  }

  return undefined;
}

function walkDefaultEntries(block: string, visit: (key: string, raw: string) => void) {
  let index = 0;

  while (index < block.length) {
    index = skipWithDefaultsNoise(block, index);
    if (index >= block.length)
      break;

    if (block.startsWith("...", index)) {
      index = skipObjectSpread(block, index);
      continue;
    }

    let key = "";
    const quote = block[index];
    if (quote === "\"" || quote === "'") {
      index++;
      const keyStart = index;
      while (index < block.length && !(block[index] === quote && block[index - 1] !== "\\"))
        index++;
      key = block.slice(keyStart, index);
      if (index < block.length)
        index++;
    }
    else {
      const keyStart = index;
      while (index < block.length && WORD_CHAR_RE.test(block[index] ?? "")) index++;
      key = block.slice(keyStart, index);
    }
    if (!key) {
      index++;
      continue;
    }

    while (index < block.length && WHITESPACE_CHAR_RE.test(block[index] ?? "")) index++;
    if (block[index] !== ":") {
      index++;
      continue;
    }
    index++;

    const { raw, end } = scanDefaultValue(block, index);
    index = end;
    visit(key, raw);
  }
}

/** Literal `withDefaults` values, including color objects, arrays, and `() =>` factories. */
export function literalStructuredDefaults(source: string): Record<string, unknown> {
  const { descriptor } = parse(source);
  const script = descriptor.scriptSetup?.content || descriptor.script?.content || "";
  return parseStructuredDefaults(extractWithDefaultsBlock(script));
}

function parseStructuredDefaults(block: string | null): Record<string, unknown> {
  if (!block)
    return {};
  const defaults: Record<string, unknown> = {};
  walkDefaultEntries(block, (key, raw) => {
    const value = parseJsLiteral(raw);
    if (value !== undefined)
      defaults[key] = value;
  });
  return defaults;
}

function parseTypeDefaults(block: string | null): Record<string, ControlValue> {
  const defaults: Record<string, ControlValue> = {};
  for (const [key, value] of Object.entries(parseStructuredDefaults(block))) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
      defaults[key] = value;
  }
  return defaults;
}

function joinMultilineUnionMembers(body: string): string {
  const lines = body.split("\n");
  const joined: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("|") && joined.length > 0) {
      let target = joined.length - 1;
      while (target >= 0 && joined[target]?.trim() === "") target--;
      if (target >= 0)
        joined[target] += ` ${trimmed}`;
      else joined.push(line);
    }
    else {
      joined.push(line);
    }
  }
  return joined.join("\n");
}

function splitTopLevelTypeMembers(body: string): string[] {
  return splitOutside(joinMultilineUnionMembers(body), ",;\n", "{}()[]");
}

function parsePropsFromTypeBlock(block: string): Record<string, ParsedProp> {
  const props: Record<string, ParsedProp> = {};
  let body = withoutComments(block).trim();
  if (body.startsWith("{") && body.endsWith("}"))
    body = body.slice(1, -1).trim();

  const lines = splitTopLevelTypeMembers(body);

  for (const line of lines) {
    const colonIndex = line.indexOf(":");
    if (colonIndex === -1)
      continue;

    const keyPart = line.slice(0, colonIndex).trim();
    const optional = keyPart.endsWith("?");
    const key = optional ? keyPart.slice(0, -1) : keyPart;
    if (!WORD_KEY_RE.test(key))
      continue;

    const typeText = line
      .slice(colonIndex + 1)
      .replace(TRAILING_SEMICOLONS_RE, "")
      .trim();
    props[key] = { typeText, optional };
  }

  return props;
}

function isFunctionTypeText(typeText: string): boolean {
  const trimmed = withoutComments(typeText).trim();
  return FUNCTION_TYPE_RE.test(trimmed);
}

function enumOptionsFromUnion(typeText: string): Record<string, ControlValue> | undefined {
  if (isFunctionTypeText(typeText))
    return undefined;

  const members = splitOutside(withoutComments(typeText), "|", "<>{}()[]");
  if (members.length < 2)
    return undefined;

  const literals: string[] = [];
  for (const member of members) {
    const trimmed = member.trim();
    if (trimmed === "null" || trimmed === "undefined")
      continue;

    const literal = trimmed.match(STRING_LITERAL_TYPE_RE);
    if (!literal)
      return undefined;
    literals.push(literal[1] ?? literal[2] ?? "");
  }

  if (literals.length < 2)
    return undefined;
  return Object.fromEntries(literals.map(literal => [literal, literal]));
}

function numberBounds(value: number): Pick<PreviewControl, "min" | "max" | "step"> {
  const fractional = !Number.isInteger(value);
  return {
    min: Math.min(0, value),
    max: fractional ? Math.max(1, value) : Math.max(100, value),
    step: fractional ? 0.05 : 1,
  };
}

function isScalarType(typeText: string, kind: "number" | "boolean" | "string"): boolean {
  const trimmed = withoutComments(typeText).trim();
  if (isFunctionTypeText(typeText))
    return false;
  const arrayType
    = kind === "number"
      ? NUMBER_ARRAY_TYPE_RE.test(trimmed)
      || NUMBER_ARRAY_IN_TYPE_RE.test(trimmed)
      || NUMBER_TUPLE_IN_TYPE_RE.test(trimmed)
      : kind === "boolean"
        ? BOOLEAN_ARRAY_TYPE_RE.test(trimmed) || BOOLEAN_ARRAY_IN_TYPE_RE.test(trimmed)
        : STRING_ARRAY_TYPE_RE.test(trimmed) || STRING_ARRAY_IN_TYPE_RE.test(trimmed);
  if (arrayType)
    return false;
  const members = splitOutside(trimmed, "|", "<>{}()[]")
    .map(member => member.trim())
    .filter(member => member && member !== "null" && member !== "undefined");
  return members.length > 0 && members.every(member => member === kind);
}

function controlFromTypeText(
  typeText: string,
  defaultValue: ControlValue | undefined,
  cvaOptions: Record<string, ControlValue> | undefined,
  optional: boolean,
): PreviewControl | null {
  const trimmedType = withoutComments(typeText).trim();
  if (isFunctionTypeText(typeText))
    return null;

  if (OBJECT_LIKE_TYPE_RE.test(trimmedType))
    return null;

  const union = enumOptionsFromUnion(typeText);
  if (union) {
    const first = Object.values(union)[0];
    const hasDefault = defaultValue !== undefined;
    const value = hasDefault ? defaultValue : first;
    return {
      value: value as ControlValue,
      options: union,
      supplied: hasDefault || !optional,
    };
  }

  if (isScalarType(typeText, "boolean")) {
    const hasDefault = typeof defaultValue === "boolean";
    return {
      value: hasDefault ? defaultValue : false,
      supplied: hasDefault || !optional,
    };
  }

  if (isScalarType(typeText, "number")) {
    const hasDefault = typeof defaultValue === "number";
    const value = hasDefault ? defaultValue : 0;
    return { value, ...numberBounds(value), supplied: hasDefault || !optional };
  }

  if (cvaOptions) {
    const first = Object.values(cvaOptions)[0];
    const hasDefault = defaultValue !== undefined;
    const value = hasDefault ? defaultValue : first;
    return {
      value: value as ControlValue,
      options: cvaOptions,
      supplied: hasDefault || !optional,
    };
  }

  if (isScalarType(typeText, "string") || typeText.includes("HTMLAttributes")) {
    if (typeof defaultValue === "string")
      return { value: defaultValue, supplied: true };

    return { value: "", supplied: !optional };
  }

  return null;
}

function extractVariantsSection(source: string): string | null {
  const marker = "variants:";
  const variantsIndex = source.indexOf(marker);
  if (variantsIndex === -1)
    return null;

  const openBraceIndex = source.indexOf("{", variantsIndex);
  if (openBraceIndex === -1)
    return null;

  return extractBracedBlock(source, openBraceIndex);
}

function extractBracedBlock(source: string, openBraceIndex: number): string | null {
  return sliceDelimited(source, openBraceIndex, "{", "}");
}

function parseCvaDefaultVariants(source: string): Record<string, ControlValue> {
  const marker = "defaultVariants:";
  const index = source.indexOf(marker);
  if (index === -1)
    return {};

  const brace = source.indexOf("{", index);
  if (brace === -1)
    return {};

  const inner = extractBracedBlock(source, brace);
  if (!inner)
    return {};

  const defaults: Record<string, ControlValue> = {};

  for (const match of inner.matchAll(CVA_DEFAULT_ENTRY_RE)) {
    const key = match[1] ?? match[2] ?? match[3];
    if (!key)
      continue;
    if (match[7] === "true" || match[7] === "false")
      defaults[key] = match[7] === "true";
    else if (match[6])
      defaults[key] = Number(match[6]);
    else defaults[key] = match[4] ?? match[5] ?? "";
  }

  return defaults;
}

export function parseCvaVariantOptions(
  source: string,
  propName: string,
): Record<string, ControlValue> | undefined {
  const variantsSection = extractVariantsSection(source);
  if (!variantsSection)
    return undefined;
  // propName is a local identifier from the same SFC / index file
  const propPattern = cvaVariantPropertyPattern(propName);
  const propMatch = propPattern.exec(variantsSection);
  if (!propMatch)
    return undefined;

  const braceIndex = variantsSection.indexOf("{", propMatch.index);
  if (braceIndex === -1)
    return undefined;

  const inner = extractBracedBlock(variantsSection, braceIndex);
  if (!inner)
    return undefined;

  const keys = topLevelKeys(inner);
  if (!keys.length)
    return undefined;

  return Object.fromEntries(keys.map(key => [key, cvaVariantOptionValue(key)] as const));
}

function cvaVariantOptionValue(key: string): ControlValue {
  if (key === "true")
    return true;
  if (key === "false")
    return false;
  if (NUMBER_LITERAL_RE.test(key))
    return Number(key);
  return key;
}

function objectLiteralKeys(source: string, name: string): string[] {
  const marker = `const ${name}`;
  const start = source.indexOf(marker);
  if (start === -1)
    return [];

  const brace = source.indexOf("{", start);
  if (brace === -1)
    return [];

  const body = extractBracedBlock(source, brace);
  if (!body)
    return [];

  return topLevelKeys(body);
}

function topLevelKeys(body: string): string[] {
  const keys: string[] = [];
  let depth = 0;
  let inString = false;
  let stringChar = "";
  let token = "";

  for (let index = 0; index < body.length; index++) {
    const char = body[index] ?? "";

    if (depth === 0 && !inString) {
      if (body.startsWith("//", index)) {
        index += 2;
        while (index < body.length && body[index] !== "\n") index++;
        continue;
      }
      if (body.startsWith("/*", index)) {
        const end = body.indexOf("*/", index + 2);
        index = end === -1 ? body.length : end + 2;
        continue;
      }
    }

    if (inString) {
      if (isUnescapedQuote(body, index, stringChar))
        inString = false;
      continue;
    }

    if ((char === "\"" || char === "'") && depth === 0) {
      const quote = char;
      let content = "";
      index++;
      while (index < body.length && body[index] !== quote) {
        content += body[index] ?? "";
        index++;
      }
      token = content;
      continue;
    }

    if (char === "\"" || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      token = "";
      continue;
    }

    if (char === "{") {
      depth++;
      token = "";
      continue;
    }

    if (char === "}") {
      depth = Math.max(0, depth - 1);
      token = "";
      continue;
    }

    if (depth > 0)
      continue;

    if (char === ":") {
      if (KEY_RE.test(token))
        keys.push(token);
      token = "";
      continue;
    }

    if (KEY_CHAR_RE.test(char)) {
      token += char;
    }
    else if (token && WHITESPACE_CHAR_RE.test(char)) {
      let look = index + 1;
      while (look < body.length && WHITESPACE_CHAR_RE.test(body[look] ?? "")) look++;
      if (body[look] !== ":")
        token = "";
    }
    else {
      token = "";
    }
  }

  return keys;
}

function expandTypeText(script: string, typeText: string): string {
  const alias = typeText.match(TYPE_ALIAS_NAME_RE);
  if (!alias?.[1])
    return typeText;

  const rhs = typeAliasRhs(script, alias[1]);
  if (!rhs)
    return typeText;
  const keyof = rhs.match(KEYOF_TYPEOF_RE);
  if (!keyof?.[1])
    return rhs;

  const keys = objectLiteralKeys(script, keyof[1]);
  if (!keys.length)
    return typeText;

  return keys.map(key => `"${key}"`).join(" | ");
}

function isIdentChar(char: string | undefined): boolean {
  return char !== undefined && IDENT_CHAR_RE.test(char);
}

function hasColorTypeName(source: string): boolean {
  const token = "Color";
  for (let index = 0; index <= source.length - token.length; index++) {
    if (!source.startsWith(token, index))
      continue;
    if (isIdentChar(source[index - 1]) || isIdentChar(source[index + token.length]))
      continue;
    return true;
  }
  return false;
}

function importsRekaColor(source: string): boolean {
  for (const match of source.matchAll(REKA_NAMED_IMPORT_RE)) {
    for (const part of (match[1] ?? "").split(",")) {
      const name = part.trim().replace(LEADING_TYPE_KEYWORD_RE, "").split(AS_CLAUSE_RE)[0]?.trim();
      if (name === "Color")
        return true;
    }
  }
  return false;
}

function typeMentionsRekaColor(
  script: string,
  typeText: string,
  seen = new Set<string>(),
): boolean {
  const cleaned = withoutComments(typeText);
  if (hasColorTypeName(cleaned))
    return true;
  for (const name of cleaned.match(PASCAL_TYPE_NAME_RE) ?? []) {
    if (seen.has(name))
      continue;
    seen.add(name);
    const alias = typeAliasRhs(script, name);
    if (alias && typeMentionsRekaColor(script, alias, seen))
      return true;
    const body = interfaceBody(script, name);
    if (body && typeMentionsRekaColor(script, body, seen))
      return true;
  }
  return false;
}

function cssVarColorFallback(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith("var(") || !trimmed.endsWith(")"))
    return null;
  const comma = trimmed.indexOf(",");
  if (comma === -1)
    return null;
  return trimmed.slice(comma + 1, -1).trim() || null;
}

function pickerHex(value: string): string | null {
  if (isColorValue(value))
    return colorToString(parseColor(value));
  const fallback = cssVarColorFallback(value);
  if (fallback && isColorValue(fallback))
    return colorToString(parseColor(fallback));
  return null;
}

function colorLeafSupplied(value: string): boolean {
  return isColorValue(value);
}

function colorLeaves(
  value: unknown,
  prefix: string[],
): { key: string; value: string; supplied: boolean }[] {
  if (typeof value === "string") {
    const hex = pickerHex(value);
    if (!hex || prefix.length === 0)
      return [];
    return [{ key: prefix.join("."), value: hex, supplied: colorLeafSupplied(value) }];
  }
  if (Array.isArray(value))
    return value.flatMap((item, index) => colorLeaves(item, [...prefix, String(index)]));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) => colorLeaves(child, [...prefix, key]));
  }
  return [];
}

function colorControlsFor(prop: string, value: unknown): FlatControls {
  const leaves = value === undefined ? [] : colorLeaves(value, [prop]);
  if (leaves.length === 0) {
    return {
      [prop]: { value: "#000000", kind: "color", colorRoot: prop, supplied: false },
    };
  }
  return Object.fromEntries(
    leaves.map(leaf => [
      leaf.key,
      {
        value: leaf.value,
        kind: "color" as const,
        colorRoot: prop,
        supplied: leaf.supplied,
      },
    ]),
  );
}

export function hasColorRoot(controls: FlatControls, prop: string): boolean {
  if (controls[prop]?.kind === "color")
    return true;
  const prefix = `${prop}.`;
  return Object.entries(controls).some(
    ([key, control]) => key.startsWith(prefix) && control.kind === "color",
  );
}

function replaceColorProp(
  controls: FlatControls,
  prop: string,
  leaves: { key: string; value: string }[],
): FlatControls {
  const result: FlatControls = {};
  let inserted = false;
  const leafControls: FlatControls = Object.fromEntries(
    leaves.map(leaf => [
      leaf.key,
      { value: leaf.value, kind: "color" as const, colorRoot: prop, supplied: true },
    ]),
  );
  const prefix = `${prop}.`;
  for (const [key, control] of Object.entries(controls)) {
    if (key === prop || key.startsWith(prefix)) {
      if (!inserted) {
        Object.assign(result, leafControls);
        inserted = true;
      }
      continue;
    }
    result[key] = control;
  }
  if (!inserted)
    Object.assign(result, leafControls);
  return result;
}

/** Replace a Reka `Color` prop with one swatch per color leaf from a demo default. */
export function applyStructuredColorDefaults(
  controls: FlatControls,
  trees: Record<string, unknown>,
): FlatControls {
  let next = controls;
  for (const [prop, tree] of Object.entries(trees)) {
    if (!hasColorRoot(next, prop))
      continue;
    const leaves = colorLeaves(tree, [prop]);
    if (leaves.length === 0)
      continue;
    next = replaceColorProp(next, prop, leaves);
  }
  return next;
}

/** Literal `withDefaults` values from an SFC, ignoring factory defaults. */
export function literalPropDefaults(source: string): Record<string, ControlValue> {
  const defaults: Record<string, ControlValue> = {};
  for (const [key, value] of Object.entries(literalStructuredDefaults(source))) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
      defaults[key] = value;
  }
  return defaults;
}

export function inferControlsFromSource(
  source: string,
  cvaSource?: string,
  importedTypes?: string,
  limitToRoots?: ReadonlySet<string>,
): FlatControls {
  const { descriptor } = parse(source);
  const script = descriptor.scriptSetup?.content || descriptor.script?.content || "";
  const typeScript = importedTypes ? `${importedTypes}\n${script}` : script;

  const parsed = definedProps(script, typeScript);
  const defaultsBlock = extractWithDefaultsBlock(script);
  const structuredDefaults = parseStructuredDefaults(defaultsBlock);
  const typeDefaults = parseTypeDefaults(defaultsBlock);
  const cvaDefaults = parseCvaDefaultVariants(cvaSource ?? "");
  const rekaColor = importsRekaColor(typeScript);

  if (!parsed)
    return {};
  const controls: FlatControls = {};

  for (const [key, prop] of Object.entries(parsed)) {
    const { typeText, optional } = prop;
    if (SKIP_PROPS.has(key))
      continue;

    const resolvedType = expandTypeText(typeScript, typeText);
    if (rekaColor && typeMentionsRekaColor(typeScript, resolvedType)) {
      Object.assign(controls, colorControlsFor(key, structuredDefaults[key]));
      continue;
    }
    let cvaOptions: Record<string, ControlValue> | undefined;
    const cvaProp = resolvedType.match(CVA_VARIANT_PROP);
    const cvaVariantName = cvaProp ? (cvaProp[1] ?? cvaProp[2]) : undefined;
    if (cvaVariantName && cvaSource)
      cvaOptions = parseCvaVariantOptions(cvaSource, cvaVariantName);

    const variantName = cvaVariantName;
    const defaultValue = variantName
      ? (typeDefaults[key] ?? cvaDefaults[variantName])
      : typeDefaults[key];
    const control = controlFromTypeText(resolvedType, defaultValue, cvaOptions, optional);
    if (control) {
      if (defaultValue !== undefined)
        control.supplied = true;
      applyPreviewHints(control, prop.preview);
      controls[key] = control;
    }
  }

  return limitToRoots ? filterControlsByRoots(controls, limitToRoots) : controls;
}

export function demoNameToComponentName(name: string): string {
  const stripped = name.replace(DEMO_SUFFIX_RE, "");
  const slash = stripped.lastIndexOf("/");
  if (slash === -1)
    return stripped;
  const folder = stripped.slice(0, slash);
  return folder
    .split("-")
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}
