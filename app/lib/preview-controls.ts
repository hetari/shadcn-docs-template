import { parse } from "@vue/compiler-sfc";

import {
  BOOLEAN_ARRAY_IN_TYPE_RE,
  BOOLEAN_ARRAY_TYPE_RE,
  COMMA_OR_WHITESPACE_RE,
  CVA_DEFAULT_ENTRY_RE,
  CVA_VARIANT_PROP,
  cvaVariantPropertyPattern,
  DEMO_SUFFIX_RE,
  FUNCTION_TYPE_RE,
  HEX_BYTE_ESCAPE_RE,
  KEY_CHAR_RE,
  KEY_RE,
  KEYOF_TYPEOF_RE,
  NUMBER_ARRAY_IN_TYPE_RE,
  NUMBER_ARRAY_TYPE_RE,
  NUMBER_LITERAL_RE,
  NUMBER_TUPLE_IN_TYPE_RE,
  OBJECT_LIKE_TYPE_RE,
  STATEMENT_FOLLOW_RE,
  STRING_ARRAY_IN_TYPE_RE,
  STRING_ARRAY_TYPE_RE,
  STRING_LITERAL_TYPE_RE,
  TRAILING_SEMICOLONS_RE,
  TYPE_ALIAS_NAME_RE,
  typeAliasDeclPattern,
  UNICODE_ESCAPE_HEX_RE,
  WHITESPACE_CHAR_RE,
  WORD_CHAR_RE,
  WORD_KEY_RE,
} from "~/lib/regexp/preview-controls";

export type ControlValue = string | number | boolean;

export type PreviewControl = {
  value: ControlValue;
  min?: number;
  max?: number;
  step?: number;
  options?: Record<string, ControlValue>;
  /** When false, the prop is omitted from live bindings until a value is supplied. */
  supplied?: boolean;
};

/** Customize-panel slot text; not passed as a component prop. */
export const PREVIEW_SLOT_TEXT_KEY = "$slotText";

/** Props for a single component instance. */
export type FlatControls = Record<string, PreviewControl>;

/** One entry per child component instance (`Button`, `Button 2`, …). */
export type GroupedControls = Record<string, FlatControls>;

export type PreviewControls = FlatControls | GroupedControls;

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

export function isPreviewControl(value: unknown): value is PreviewControl {
  if (!value || typeof value !== "object" || !("value" in value))
    return false;

  const controlValue = (value as PreviewControl).value;
  return (
    typeof controlValue === "string"
    || typeof controlValue === "number"
    || typeof controlValue === "boolean"
  );
}

export function isGroupedControls(controls: PreviewControls): controls is GroupedControls {
  const groups = Object.values(controls);
  return groups.length > 0 && groups.every(group => !isPreviewControl(group));
}

function bindsControlToProps(control: PreviewControl): boolean {
  return control.supplied !== false;
}

function flatToProps(controls: FlatControls): Record<string, ControlValue> {
  return Object.fromEntries(
    Object.entries(controls)
      .filter(([key, control]) => key !== PREVIEW_SLOT_TEXT_KEY && bindsControlToProps(control))
      .map(([key, control]) => [key, control.value]),
  );
}

export function controlsToProps(controls: PreviewControls): Record<string, ControlValue> {
  if (!isGroupedControls(controls))
    return flatToProps(controls);

  return Object.assign({}, ...Object.values(controls).map(group => flatToProps(group)));
}

function coerceControlValue(
  existing: PreviewControl,
  value: ControlValue,
): { ok: true; value: ControlValue } | { ok: false } {
  if (existing.options) {
    const optionValues = Object.values(existing.options);
    const matched
      = optionValues.find(option => option === value)
        ?? optionValues.find(option => String(option) === String(value));
    return matched !== undefined ? { ok: true, value: matched } : { ok: false };
  }

  if (typeof existing.value === "boolean") {
    if (value === true || value === "true")
      return { ok: true, value: true };
    if (value === false || value === "false")
      return { ok: true, value: false };
    return { ok: false };
  }

  if (typeof existing.value === "number") {
    const numeric = typeof value === "number" ? value : Number(value);
    return Number.isFinite(numeric) ? { ok: true, value: numeric } : { ok: false };
  }

  return { ok: true, value: String(value) };
}

function applyControlValues(
  controls: FlatControls,
  values: Record<string, ControlValue>,
): FlatControls {
  const next = { ...controls };
  for (const [key, value] of Object.entries(values)) {
    if (!Object.hasOwn(next, key))
      continue;
    const existing = next[key];
    if (!existing)
      continue;
    const coerced = coerceControlValue(existing, value);
    if (!coerced.ok)
      continue;
    const updated: PreviewControl = { ...existing, value: coerced.value, supplied: true };
    if (typeof coerced.value === "number") {
      if (updated.min !== undefined)
        updated.min = Math.min(updated.min, coerced.value);
      if (updated.max !== undefined)
        updated.max = Math.max(updated.max, coerced.value);
    }
    next[key] = updated;
  }
  return next;
}

export function withControlValues(
  controls: FlatControls,
  values: Record<string, ControlValue>,
): FlatControls;
export function withControlValues(
  controls: PreviewControls,
  values: Record<string, ControlValue>,
): PreviewControls;
export function withControlValues(
  controls: PreviewControls,
  values: Record<string, ControlValue>,
): PreviewControls {
  if (!isGroupedControls(controls))
    return applyControlValues(controls, values);

  const next: GroupedControls = {};
  for (const [group, flat] of Object.entries(controls)) {
    const scoped: Record<string, ControlValue> = {};
    for (const [key, value] of Object.entries(values)) {
      if (!key.includes(".") && Object.hasOwn(flat, key))
        scoped[key] = value;
    }
    for (const [key, value] of Object.entries(values)) {
      if (key.startsWith(`${group}.`))
        scoped[key.slice(group.length + 1)] = value;
    }
    next[group] = applyControlValues(flat, scoped);
  }
  return next;
}

type ParsedProp = {
  typeText: string;
  optional: boolean;
};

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

function decodeDefaultStringLiteral(raw: string): string | undefined {
  const quote = raw[0];
  if (quote !== "\"" && quote !== "'")
    return undefined;
  const body = raw.slice(1, -1);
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
    const escaped = DEFAULT_STRING_ESCAPES[next];
    if (escaped === undefined)
      return undefined;
    out += escaped;
  }
  return out;
}

function interfaceBody(script: string, name: string): string | null {
  const needle = `interface ${name}`;
  let from = 0;

  while (from < script.length) {
    const at = script.indexOf(needle, from);
    if (at === -1)
      return null;

    const after = script[at + needle.length] ?? "";
    const boundary
      = after === " " || after === "\t" || after === "\n" || after === "{" || after === "<";
    if (boundary && isDeclarationStart(script, at)) {
      const brace = script.indexOf("{", at + needle.length);
      if (brace === -1)
        return null;
      return extractBracedBlock(script, brace);
    }

    from = at + needle.length;
  }

  return null;
}

function interfaceExtends(script: string, name: string): string[] {
  const needle = `interface ${name}`;
  let from = 0;

  while (from < script.length) {
    const at = script.indexOf(needle, from);
    if (at === -1)
      return [];

    const after = script[at + needle.length] ?? "";
    const boundary
      = after === " " || after === "\t" || after === "\n" || after === "{" || after === "<";
    if (boundary && isDeclarationStart(script, at)) {
      let cursor = at + needle.length;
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

    from = at + needle.length;
  }

  return [];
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
  if (body)
    Object.assign(props, parsePropsFromTypeBlock(body));

  return props;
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

function parseTypeDefaults(block: string | null): Record<string, ControlValue> {
  if (!block)
    return {};

  const defaults: Record<string, ControlValue> = {};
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

    if (raw === "true" || raw === "false") {
      defaults[key] = raw === "true";
    }
    else if (NUMBER_LITERAL_RE.test(raw)) {
      defaults[key] = Number(raw.replaceAll("_", ""));
    }
    else if (isCompleteQuotedLiteral(raw.trim())) {
      const decoded = decodeDefaultStringLiteral(raw.trim());
      if (decoded !== undefined)
        defaults[key] = decoded;
    }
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

function isScalarNumberType(typeText: string): boolean {
  const trimmed = withoutComments(typeText).trim();
  if (isFunctionTypeText(typeText))
    return false;
  if (NUMBER_ARRAY_TYPE_RE.test(trimmed) || NUMBER_ARRAY_IN_TYPE_RE.test(trimmed))
    return false;
  if (NUMBER_TUPLE_IN_TYPE_RE.test(trimmed))
    return false;
  const members = splitOutside(trimmed, "|", "<>{}()[]")
    .map(member => member.trim())
    .filter(member => member && member !== "null" && member !== "undefined");
  return members.length > 0 && members.every(member => member === "number");
}

function isScalarBooleanType(typeText: string): boolean {
  const trimmed = withoutComments(typeText).trim();
  if (isFunctionTypeText(typeText))
    return false;
  if (BOOLEAN_ARRAY_TYPE_RE.test(trimmed) || BOOLEAN_ARRAY_IN_TYPE_RE.test(trimmed))
    return false;
  const members = splitOutside(trimmed, "|", "<>{}()[]")
    .map(member => member.trim())
    .filter(member => member && member !== "null" && member !== "undefined");
  return members.length > 0 && members.every(member => member === "boolean");
}

function isScalarStringType(typeText: string): boolean {
  const trimmed = withoutComments(typeText).trim();
  if (isFunctionTypeText(typeText))
    return false;
  if (STRING_ARRAY_TYPE_RE.test(trimmed) || STRING_ARRAY_IN_TYPE_RE.test(trimmed))
    return false;
  const members = splitOutside(trimmed, "|", "<>{}()[]")
    .map(member => member.trim())
    .filter(member => member && member !== "null" && member !== "undefined");
  return members.length > 0 && members.every(member => member === "string");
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

  if (isScalarBooleanType(typeText)) {
    const hasDefault = typeof defaultValue === "boolean";
    return {
      value: hasDefault ? defaultValue : false,
      supplied: hasDefault || !optional,
    };
  }

  if (isScalarNumberType(typeText)) {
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

  if (isScalarStringType(typeText) || typeText.includes("HTMLAttributes")) {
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

/** Literal `withDefaults` values from an SFC, ignoring factory defaults. */
export function literalPropDefaults(source: string): Record<string, ControlValue> {
  const { descriptor } = parse(source);
  const script = descriptor.scriptSetup?.content || descriptor.script?.content || "";
  return parseTypeDefaults(extractWithDefaultsBlock(script));
}

export function inferControlsFromSource(
  source: string,
  cvaSource?: string,
  importedTypes?: string,
): FlatControls {
  const { descriptor } = parse(source);
  const script = descriptor.scriptSetup?.content || descriptor.script?.content || "";
  const typeScript = importedTypes ? `${importedTypes}\n${script}` : script;

  const parsed = definedProps(script, typeScript);
  const typeDefaults = parseTypeDefaults(extractWithDefaultsBlock(script));
  const cvaDefaults = parseCvaDefaultVariants(cvaSource ?? "");

  if (!parsed)
    return {};
  const controls: FlatControls = {};

  for (const [key, { typeText, optional }] of Object.entries(parsed)) {
    if (SKIP_PROPS.has(key))
      continue;

    const resolvedType = expandTypeText(typeScript, typeText);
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
      controls[key] = control;
    }
  }

  return controls;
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
