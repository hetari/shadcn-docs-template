import type {
  AttributeNode,
  DirectiveNode,
  ElementNode,
  TemplateChildNode,
} from "@vue/compiler-dom";
import type { Component, Ref, VNodeChild } from "vue";
import { ElementTypes, NodeTypes, parse } from "@vue/compiler-dom";
import { parse as parseSfc } from "@vue/compiler-sfc";
import { defineComponent, h, ref, watch } from "vue";

import { KEBAB_PROP_SEGMENT_RE } from "~/lib/regexp/preview-customize";
import {
  BINDING_LITERAL_RE,
  DOUBLE_SPACE_RE,
  HEX_BYTE_ESCAPE_RE,
  HORIZONTAL_WHITESPACE_ONLY_RE,
  INTERNAL_WHITESPACE_RE,
  NUMBER_LITERAL_RE,
  OPENING_TAG_WHITESPACE_RE,
  SLOT_MUSTACHE_SPECIAL_RE,
  UNICODE_ESCAPE_HEX_RE,
  V_PRE_BOUNDARY_RE,
  WHITESPACE_ONLY_RE,
} from "~/lib/regexp/preview-template";

import type {
  ControlValue,
  FlatControls,
  GroupedControls,
  PreviewControls,
} from "./preview-controls";
import { controlsToProps, isGroupedControls, PREVIEW_SLOT_TEXT_KEY } from "./preview-controls";

type ClassifiedControls = {
  grouped: GroupedControls | null;
  flat: FlatControls | null;
};

function classifyControls(controls: PreviewControls | null): ClassifiedControls {
  if (!controls)
    return { grouped: null, flat: null };
  if (isGroupedControls(controls))
    return { grouped: controls, flat: null };
  return { grouped: null, flat: controls };
}

const WHITESPACE_PRESERVING_TAGS = new Set(["pre", "textarea"]);
const SIMPLE_ESCAPES: Record<string, string> = {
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

const BOOLEAN_HTML_ATTRS = new Set([
  "checked",
  "disabled",
  "hidden",
  "multiple",
  "open",
  "readonly",
  "required",
  "selected",
]);

export type LiveNode
  = | {
    kind: "element";
    tag: string;
    attrs: Record<string, ControlValue>;
    children: LiveNode[];
    vPre?: boolean;
    vPreAttrLiterals?: string[];
  }
  | {
    kind: "component";
    label: string;
    name: string;
    attrs: Record<string, ControlValue>;
    children: LiveNode[];
    text: string | null;
  }
  | {
    kind: "text";
    text: string;
  };

export type PreviewInstance = {
  label: string;
  name: string;
  attrs: Record<string, ControlValue>;
  text: string | null;
};

export type PreviewTemplate = {
  dynamic: boolean;
  nodes: LiveNode[];
  instances: PreviewInstance[];
};

function literalValue(content: string): ControlValue | undefined {
  const raw = content.trim();
  if (!BINDING_LITERAL_RE.test(raw))
    return undefined;
  if (raw === "true" || raw === "false")
    return raw === "true";
  if (NUMBER_LITERAL_RE.test(raw))
    return Number(raw.replaceAll("_", ""));
  return decodeQuotedLiteral(raw.slice(1, -1));
}

function decodeQuotedLiteral(value: string): string | undefined {
  let out = "";
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (char !== "\\") {
      out += char;
      continue;
    }
    const next = value[++index];
    if (next === undefined)
      return undefined;
    if (next === "u" || next === "x") {
      const size = next === "u" ? 4 : 2;
      const hex = value.slice(index + 1, index + 1 + size);
      const ok = size === 4 ? UNICODE_ESCAPE_HEX_RE.test(hex) : HEX_BYTE_ESCAPE_RE.test(hex);
      if (!ok)
        return undefined;
      out += String.fromCharCode(Number.parseInt(hex, 16));
      index += size;
      continue;
    }
    // `\0` followed by a digit is an octal escape, not a null character.
    if (next === "0") {
      const following = value[index + 1];
      if (following !== undefined && following >= "0" && following <= "9")
        return undefined;
    }
    const decoded = SIMPLE_ESCAPES[next];
    if (decoded === undefined)
      return undefined;
    out += decoded;
  }
  return out;
}

function expressionContent(node: DirectiveNode["exp"]): string | null {
  if (node && node.type === NodeTypes.SIMPLE_EXPRESSION)
    return node.content;
  return null;
}

function directiveName(node: DirectiveNode): string | null {
  if (node.arg?.type === NodeTypes.SIMPLE_EXPRESSION && node.arg.isStatic)
    return node.arg.content;
  return null;
}

function openingTagSource(element: ElementNode, templateSource: string): string {
  const start = element.loc.start.offset;
  let index = start;
  let inQuote: "\"" | "'" | null = null;

  while (index < templateSource.length) {
    const char = templateSource[index] ?? "";
    if (inQuote) {
      if (char === inQuote && templateSource[index - 1] !== "\\")
        inQuote = null;
      index++;
      continue;
    }
    if (char === "\"" || char === "'") {
      inQuote = char;
      index++;
      continue;
    }
    if (char === ">") {
      const prev = templateSource[index - 1];
      if (prev === "/" || prev !== "=")
        return templateSource.slice(start, index + 1);
    }
    index++;
  }

  return templateSource.slice(start);
}

function sourceTagHasVPre(element: ElementNode, templateSource: string): boolean {
  return V_PRE_BOUNDARY_RE.test(openingTagSource(element, templateSource));
}

function elementUsesVPre(element: ElementNode, templateSource?: string): boolean {
  const fromAst = element.props.some((prop) => {
    if (prop.type !== NodeTypes.DIRECTIVE)
      return false;
    const directive = prop as DirectiveNode;
    return directive.name === "pre" && !directive.arg;
  });
  if (fromAst)
    return true;
  return templateSource ? sourceTagHasVPre(element, templateSource) : false;
}

function vPreOpeningAttrs(element: ElementNode, templateSource: string): string[] {
  const tag = openingTagSource(element, templateSource);
  const tagStart = tag.indexOf(element.tag);
  if (tagStart === -1)
    return [];
  let cursor = tagStart + element.tag.length;
  const attrs: string[] = [];
  let current = "";
  let inQuote: "\"" | "'" | null = null;

  while (cursor < tag.length) {
    const char = tag[cursor] ?? "";
    if (inQuote) {
      current += char;
      if (char === inQuote && tag[cursor - 1] !== "\\")
        inQuote = null;
      cursor++;
      continue;
    }
    if (char === "\"" || char === "'") {
      inQuote = char;
      current += char;
      cursor++;
      continue;
    }
    if (char === ">" || (char === "/" && tag[cursor + 1] === ">")) {
      if (current.trim())
        attrs.push(current.trim());
      break;
    }
    if (OPENING_TAG_WHITESPACE_RE.test(char)) {
      if (current.trim()) {
        attrs.push(current.trim());
        current = "";
      }
      cursor++;
      continue;
    }
    current += char;
    cursor++;
  }

  return attrs;
}

function readProps(element: ElementNode): {
  attrs: Record<string, ControlValue>;
  dynamic: boolean;
} {
  const attrs: Record<string, ControlValue> = {};
  let dynamic = false;
  const nativeElement = element.tagType === ElementTypes.ELEMENT;

  for (const prop of element.props) {
    if (prop.type === NodeTypes.ATTRIBUTE) {
      const attribute = prop as AttributeNode;
      const raw = attribute.value?.content;
      const booleanAttr = nativeElement && BOOLEAN_HTML_ATTRS.has(attribute.name);
      attrs[attribute.name] = (raw === undefined || raw === "") && booleanAttr ? true : (raw ?? "");
      continue;
    }

    if (prop.type !== NodeTypes.DIRECTIVE) {
      dynamic = true;
      continue;
    }

    const directive = prop as DirectiveNode;
    if (directive.name !== "bind") {
      dynamic = true;
      continue;
    }

    if (directive.modifiers.length > 0) {
      dynamic = true;
      continue;
    }

    const name = directiveName(directive);
    const content = expressionContent(directive.exp);
    if (!name || content === null) {
      dynamic = true;
      continue;
    }

    const value = literalValue(content);
    if (value === undefined) {
      dynamic = true;
      continue;
    }

    attrs[name] = value;
  }

  return { attrs, dynamic };
}

function textValue(children: TemplateChildNode[]): string | null {
  const parts: string[] = [];

  for (const child of children) {
    if (child.type === NodeTypes.COMMENT)
      continue;
    if (child.type !== NodeTypes.TEXT)
      return null;
    if (WHITESPACE_ONLY_RE.test(child.content)) {
      if (HORIZONTAL_WHITESPACE_ONLY_RE.test(child.content))
        parts.push(" ");
      continue;
    }
    parts.push(child.content);
  }

  const joined = parts.join("");
  return joined.trim().length ? joined : null;
}

function nextLabel(name: string, counts: Map<string, number>): string {
  const count = (counts.get(name) ?? 0) + 1;
  counts.set(name, count);
  return count === 1 ? name : `${name} ${count}`;
}

function isSlotTemplateElement(element: ElementNode): boolean {
  if (element.tagType === ElementTypes.SLOT)
    return true;
  if (element.tag !== "template")
    return false;
  return element.props.some(prop => prop.type === NodeTypes.DIRECTIVE && prop.name === "slot");
}

function usesNonDefaultNamedSlot(element: ElementNode): boolean {
  for (const prop of element.props) {
    if (prop.type === NodeTypes.DIRECTIVE) {
      const directive = prop as DirectiveNode;
      if (directive.name !== "slot")
        continue;
      const arg = directive.arg;
      const name = arg && arg.type === NodeTypes.SIMPLE_EXPRESSION ? arg.content : undefined;
      return Boolean(name && name !== "default");
    }
    if (prop.type === NodeTypes.ATTRIBUTE && element.tagType === ElementTypes.SLOT) {
      const attribute = prop as AttributeNode;
      if (attribute.name !== "name")
        continue;
      const name = attribute.value?.content;
      return Boolean(name && name !== "default");
    }
  }
  return false;
}

export function collectPreviewTemplate(source: string): PreviewTemplate {
  const template = parseSfc(source).descriptor.template?.content ?? "";
  const ast = parse(template, { comments: false });
  const counts = new Map<string, number>();
  const instances: PreviewInstance[] = [];
  let dynamic = false;

  function walk(nodes: TemplateChildNode[], preserveWhitespace = false): LiveNode[] {
    const result: LiveNode[] = [];

    for (const node of nodes) {
      if (node.type === NodeTypes.COMMENT)
        continue;

      if (node.type === NodeTypes.TEXT) {
        if (preserveWhitespace) {
          result.push({ kind: "text", text: node.content });
          continue;
        }
        if (!WHITESPACE_ONLY_RE.test(node.content))
          result.push({ kind: "text", text: node.content });
        else if (HORIZONTAL_WHITESPACE_ONLY_RE.test(node.content))
          result.push({ kind: "text", text: " " });
        continue;
      }

      if (node.type === NodeTypes.INTERPOLATION) {
        dynamic = true;
        continue;
      }

      if (node.type !== NodeTypes.ELEMENT)
        continue;

      const element = node as ElementNode;

      if (isSlotTemplateElement(element)) {
        if (usesNonDefaultNamedSlot(element))
          dynamic = true;
        result.push(...walk(element.children, preserveWhitespace));
        continue;
      }

      const { attrs, dynamic: propsDynamic } = readProps(element);
      if (propsDynamic)
        dynamic = true;

      if (element.tagType === ElementTypes.COMPONENT) {
        const label = nextLabel(element.tag, counts);
        const text = textValue(element.children);
        instances.push({ label, name: element.tag, attrs, text });
        const children = text === null ? walk(element.children, preserveWhitespace) : [];
        result.push({
          kind: "component",
          label,
          name: element.tag,
          attrs,
          children,
          text,
        });
        continue;
      }

      const elementAttrs: Record<string, ControlValue> = {};
      for (const [key, value] of Object.entries(attrs)) {
        if (key !== "class")
          elementAttrs[key] = value;
      }
      if (typeof attrs.class === "string")
        elementAttrs.class = attrs.class;

      const vPre = elementUsesVPre(element, template);
      result.push({
        kind: "element",
        tag: element.tag,
        attrs: elementAttrs,
        ...(vPre ? { vPre: true, vPreAttrLiterals: vPreOpeningAttrs(element, template) } : {}),
        children: walk(
          element.children,
          preserveWhitespace || WHITESPACE_PRESERVING_TAGS.has(element.tag) || vPre,
        ),
      });
    }

    return result;
  }

  const nodes = walk(ast.children);
  return {
    dynamic,
    nodes,
    instances,
  };
}

export function createLivePreview(
  nodes: LiveNode[],
  registry: Map<string, Component>,
  controls: Ref<PreviewControls | null>,
): Component {
  return defineComponent({
    name: "PreviewLiveTree",
    setup() {
      const renderEpoch = ref(0);
      watch(
        controls,
        () => {
          renderEpoch.value += 1;
        },
        { deep: true },
      );
      return () => {
        void renderEpoch.value;
        return renderNodes(nodes, registry, classifyControls(controls.value));
      };
    },
  });
}

function renderNodes(
  nodes: LiveNode[],
  registry: Map<string, Component>,
  controls: ClassifiedControls,
): VNodeChild {
  const rendered = nodes
    .map(node => renderNode(node, registry, controls))
    .filter((node): node is VNodeChild => node != null && node !== false);

  if (!rendered.length)
    return null;
  if (rendered.length === 1)
    return rendered[0] ?? null;
  return rendered;
}

function renderNode(
  node: LiveNode,
  registry: Map<string, Component>,
  controls: ClassifiedControls,
): VNodeChild | null {
  if (node.kind === "text")
    return node.text;

  if (node.kind === "element") {
    if (node.tag === "slot")
      return renderNodes(node.children, registry, controls);
    const children = renderNodes(node.children, registry, controls);
    return h(node.tag, node.attrs, children ?? undefined);
  }

  const component = registry.get(node.name);
  if (!component)
    return null;

  const props = liveProps(node, controls);
  const slotted = node.text !== null || node.children.length > 0;
  if (!slotted)
    return h(component, props);

  return h(component, props, () => {
    if (node.text !== null)
      return liveText(node, controls, node.text) ?? node.text;
    return renderNodes(node.children, registry, controls);
  });
}

export function seedGroupText(controls: FlatControls, text: string | null): FlatControls {
  if (text === null)
    return controls;
  return {
    ...controls,
    [PREVIEW_SLOT_TEXT_KEY]: { value: text },
  };
}

function escapeText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("{{", "&#123;&#123;")
    .replaceAll("}}", "&#125;&#125;");
}

function literalTemplateTextCollapsesWhitespace(text: string): boolean {
  return text !== text.trim() || DOUBLE_SPACE_RE.test(text) || INTERNAL_WHITESPACE_RE.test(text);
}

function vueMustacheStringLiteral(text: string): string {
  return JSON.stringify(text)
    .replaceAll("&", "\\u0026")
    .replaceAll("}", "\\u007d")
    .replaceAll("{", "\\u007b");
}

function formatSlotCopyText(text: string): string {
  if (text === "")
    return "{{ '' }}";
  if (literalTemplateTextCollapsesWhitespace(text) || SLOT_MUSTACHE_SPECIAL_RE.test(text))
    return `{{ ${vueMustacheStringLiteral(text)} }}`;
  return escapeText(text);
}

function attrLiteral(key: string, value: ControlValue): string {
  if (value === true)
    return `:${key}="true"`;
  if (value === false)
    return `:${key}="false"`;
  if (typeof value === "number")
    return `:${key}="${value}"`;
  return `${key}="${String(value).replaceAll("&", "&amp;").replaceAll("\"", "&quot;")}"`;
}

function canonicalAttrKey(key: string): string {
  return key.replace(KEBAB_PROP_SEGMENT_RE, (_, letter: string) => letter.toUpperCase());
}

function mergeLiveAttrs(
  attrs: Record<string, ControlValue>,
  overrides: Record<string, ControlValue>,
): Record<string, ControlValue> {
  const byCanonical = new Map(
    Object.entries(overrides).map(([key, value]) => [canonicalAttrKey(key), { key, value }]),
  );
  const merged: Record<string, ControlValue> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (byCanonical.has(canonicalAttrKey(key)))
      continue;
    merged[key] = value;
  }
  for (const { key, value } of byCanonical.values()) merged[key] = value;
  return merged;
}

function liveProps(
  node: Extract<LiveNode, { kind: "component" }>,
  controls: ClassifiedControls,
): Record<string, ControlValue> {
  if (controls.grouped) {
    const group = controls.grouped[node.label];
    return mergeLiveAttrs(node.attrs, group ? controlsToProps(group) : {});
  }
  if (controls.flat)
    return mergeLiveAttrs(node.attrs, controlsToProps(controls.flat));
  return { ...node.attrs };
}

function liveText(
  node: Extract<LiveNode, { kind: "component" }>,
  controls: ClassifiedControls,
  fallback: string | null,
): string | null {
  if (controls.grouped) {
    const value = controls.grouped[node.label]?.[PREVIEW_SLOT_TEXT_KEY]?.value;
    if (typeof value === "string")
      return value;
  }
  else if (controls.flat && typeof controls.flat[PREVIEW_SLOT_TEXT_KEY]?.value === "string") {
    return controls.flat[PREVIEW_SLOT_TEXT_KEY].value;
  }
  return node.text ?? fallback;
}

function isStructural(node: LiveNode | undefined): boolean {
  return node?.kind === "element" || node?.kind === "component";
}

function isHorizontalSpace(node: LiveNode): boolean {
  return node.kind === "text" && HORIZONTAL_WHITESPACE_ONLY_RE.test(node.text);
}

function hasMixedTextAndElements(children: LiveNode[]): boolean {
  let hasSignificantText = false;
  let hasStructural = false;
  for (const child of children) {
    if (child.kind === "text") {
      if (!WHITESPACE_ONLY_RE.test(child.text))
        hasSignificantText = true;
    }
    else if (isStructural(child)) {
      hasStructural = true;
    }
  }
  return hasSignificantText && hasStructural;
}

function formatNodeInline(
  node: LiveNode,
  controls: ClassifiedControls,
  fallback: string | null,
): string {
  if (node.kind === "text")
    return escapeText(node.text);

  if (node.kind === "element") {
    const attrs
      = node.vPre && node.vPreAttrLiterals
        ? node.vPreAttrLiterals
        : Object.entries(node.attrs).map(([key, value]) => attrLiteral(key, value));
    const open = `<${node.tag}${attrs.length ? ` ${attrs.join(" ")}` : ""}`;
    if (!node.children.length)
      return `${open} />`;
    if (WHITESPACE_PRESERVING_TAGS.has(node.tag) || node.vPre) {
      const inner = node.children
        .map(child => formatNodeInline(child, controls, fallback))
        .join("");
      return `${open}>${inner}</${node.tag}>`;
    }
    let inner: string;
    if (hasMixedTextAndElements(node.children)) {
      inner = formatMixedChildren(node.children, controls, fallback);
    }
    else if (node.children.every(child => child.kind === "text")) {
      inner = node.children
        .map(child => (child.kind === "text" ? escapeText(child.text) : ""))
        .join("");
    }
    else {
      inner = formatChildren(node.children, controls, 1, fallback);
    }
    return `${open}>${inner}</${node.tag}>`;
  }

  const attrs = Object.entries(liveProps(node, controls)).map(([key, value]) =>
    attrLiteral(key, value),
  );
  const text = liveText(node, controls, fallback);
  const childNodes = text === null ? node.children : [];
  const open = `<${node.name}${attrs.length ? ` ${attrs.join(" ")}` : ""}`;
  if (text === null && !childNodes.length)
    return `${open} />`;

  const inner
    = text !== null
      ? formatSlotCopyText(text)
      : hasMixedTextAndElements(childNodes)
        ? formatMixedChildren(childNodes, controls, fallback)
        : formatChildren(childNodes, controls, 1);
  return `${open}>${inner}</${node.name}>`;
}

function formatMixedChildren(
  children: LiveNode[],
  controls: ClassifiedControls,
  fallback: string | null,
): string {
  let out = "";
  for (const [index, child] of children.entries()) {
    if (
      isHorizontalSpace(child)
      && isStructural(children[index - 1])
      && isStructural(children[index + 1])
    ) {
      out += " ";
      continue;
    }
    if (child.kind === "text") {
      if (!WHITESPACE_ONLY_RE.test(child.text))
        out += escapeText(child.text);
      continue;
    }
    if (isStructural(child))
      out += formatNodeInline(child, controls, fallback);
  }
  return out;
}

// Keep a space between elements on one line. A newline lets Vue condense it away.
function formatChildren(
  children: LiveNode[],
  controls: ClassifiedControls,
  indent: number,
  fallback: string | null = null,
  preserveWhitespace = false,
): string {
  if (preserveWhitespace)
    return children.map(child => formatNode(child, controls, 0, fallback, true)).join("");

  if (hasMixedTextAndElements(children))
    return formatMixedChildren(children, controls, fallback);

  const pad = "  ".repeat(indent);
  let out = "";
  let glueNext = false;

  for (const [index, child] of children.entries()) {
    if (
      isHorizontalSpace(child)
      && isStructural(children[index - 1])
      && isStructural(children[index + 1])
    ) {
      out += " ";
      glueNext = true;
      continue;
    }

    let formatted = formatNode(child, controls, indent, fallback);
    if (glueNext && formatted.startsWith(pad))
      formatted = formatted.slice(pad.length);
    out += out && !glueNext ? `\n${formatted}` : formatted;
    glueNext = false;
  }

  return out;
}

function formatNode(
  node: LiveNode,
  controls: ClassifiedControls,
  indent: number,
  fallback: string | null,
  preserveWhitespace = false,
): string {
  const pad = "  ".repeat(indent);
  if (node.kind === "text")
    return `${pad}${escapeText(node.text)}`;

  if (node.kind === "element") {
    const attrs
      = node.vPre && node.vPreAttrLiterals
        ? node.vPreAttrLiterals
        : Object.entries(node.attrs).map(([key, value]) => attrLiteral(key, value));
    const open = `${pad}<${node.tag}${attrs.length ? ` ${attrs.join(" ")}` : ""}`;
    if (!node.children.length)
      return `${open} />`;
    if (WHITESPACE_PRESERVING_TAGS.has(node.tag) || node.vPre || preserveWhitespace) {
      const inner = node.children
        .map(child => formatNode(child, controls, 0, null, true))
        .join("");
      return `${open}>${inner}</${node.tag}>`;
    }
    let inner: string;
    if (node.children.every(child => child.kind === "text")) {
      inner = node.children
        .map(child => (child.kind === "text" ? escapeText(child.text) : ""))
        .join("");
    }
    else {
      inner = formatChildren(node.children, controls, indent + 1, fallback, preserveWhitespace);
    }
    const multiline = inner.includes("\n");
    return multiline
      ? `${open}>\n${inner}\n${pad}</${node.tag}>`
      : `${open}>${inner}</${node.tag}>`;
  }

  const attrs = Object.entries(liveProps(node, controls)).map(([key, value]) =>
    attrLiteral(key, value),
  );
  const text = liveText(node, controls, fallback);
  const children = text === null ? node.children : [];
  const open = `${pad}<${node.name}${attrs.length ? ` ${attrs.join(" ")}` : ""}`;
  if (text === null && !children.length)
    return `${open} />`;

  if (text !== null)
    return `${open}>${formatSlotCopyText(text)}</${node.name}>`;

  const inner = formatChildren(children, controls, indent + 1, fallback);
  const mixed = hasMixedTextAndElements(children);
  return mixed ? `${open}>${inner}</${node.name}>` : `${open}>\n${inner}\n${pad}</${node.name}>`;
}

/** Whether the customize panel can build a copyable snippet for the current state. */
export function canFormatPreviewCopy(options: {
  controls: PreviewControls | null;
  nodes: LiveNode[] | null;
  hasLiveComponent: boolean;
  previewDynamic: boolean;
  copyTag: string;
}): boolean {
  if (!options.controls)
    return false;

  if (isGroupedControls(options.controls)) {
    if (options.hasLiveComponent)
      return true;
    return Boolean(options.nodes?.length);
  }

  if (options.previewDynamic && !options.copyTag)
    return false;
  return true;
}

/** Template snippet using the current customize values. */
export function formatPreviewSource(options: {
  nodes: LiveNode[] | null;
  controls: PreviewControls | null;
  tag?: string | null;
  slot?: string | null;
}): string {
  if (!options.controls)
    return "";

  const classified = classifyControls(options.controls);

  if (options.nodes?.length) {
    return `${formatChildren(options.nodes, classified, 0)}\n`;
  }

  if (!options.tag || classified.grouped)
    return "";

  return `${formatNode(
    {
      kind: "component",
      label: options.tag,
      name: options.tag,
      attrs: {},
      children: [],
      text: options.slot ?? null,
    },
    classified,
    0,
    options.slot ?? null,
  )}\n`;
}
