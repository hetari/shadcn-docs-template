import { DIGITS_ONLY_RE } from "~~/shared/regexp/preview/controls";

export type ControlValue = string | number | boolean;

/** Prop value passed to a live preview, including nested color objects and arrays. */
export type BoundProp = ControlValue | BoundProp[] | { [key: string]: BoundProp };

export type PreviewControl = {
  value: ControlValue;
  min?: number;
  max?: number;
  step?: number;
  options?: Record<string, ControlValue>;
  /** When false, the prop is omitted from live bindings until a value is supplied. */
  supplied?: boolean;
  /** Reka `Color` prop. Rendered as a color-picker swatch. */
  kind?: "color";
  /** Root prop when this swatch is one leaf of a color object or array. */
  colorRoot?: string;
};

export type ControlRow
  = | { type: "field"; key: string; control: PreviewControl }
    | {
      type: "colors";
      key: string;
      root: string;
      items: { key: string; control: PreviewControl }[];
    };

/** Customize-panel slot text; not passed as a component prop. */
export const PREVIEW_SLOT_TEXT_KEY = "$slotText";

/** Props for a single component instance. */
export type FlatControls = Record<string, PreviewControl>;

/** One entry per child component instance (`Button`, `Button 2`, …). */
export type GroupedControls = Record<string, FlatControls>;

export type PreviewControls = FlatControls | GroupedControls;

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

function assignBound(target: Record<string, BoundProp>, key: string, value: ControlValue) {
  const parts = key.split(".");
  if (parts.length === 1) {
    target[key] = value;
    return;
  }

  let cursor: BoundProp[] | Record<string, BoundProp> = target;
  for (let index = 0; index < parts.length - 1; index++) {
    const part = parts[index] ?? "";
    const next = parts[index + 1] ?? "";
    const nextIsIndex = DIGITS_ONLY_RE.test(next);
    const current: BoundProp | undefined = Array.isArray(cursor)
      ? cursor[Number(part)]
      : cursor[part];
    if (nextIsIndex) {
      if (!Array.isArray(current)) {
        const created: BoundProp[] = [];
        if (Array.isArray(cursor))
          cursor[Number(part)] = created;
        else cursor[part] = created;
        cursor = created;
      }
      else {
        cursor = current;
      }
      continue;
    }
    if (current && typeof current === "object" && !Array.isArray(current)) {
      cursor = current;
      continue;
    }
    const created: Record<string, BoundProp> = {};
    if (Array.isArray(cursor))
      cursor[Number(part)] = created;
    else cursor[part] = created;
    cursor = created;
  }

  const last = parts.at(-1) ?? "";
  if (Array.isArray(cursor))
    cursor[Number(last)] = value;
  else cursor[last] = value;
}

function flatToProps(controls: FlatControls): Record<string, BoundProp> {
  const props: Record<string, BoundProp> = {};
  for (const [key, control] of Object.entries(controls)) {
    if (key === PREVIEW_SLOT_TEXT_KEY || !bindsControlToProps(control))
      continue;
    assignBound(props, key, control.value);
  }
  return props;
}

export function controlsToProps(controls: PreviewControls): Record<string, BoundProp> {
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
      else if (key.startsWith(`${group}.`))
        scoped[key.slice(group.length + 1)] = value;
    }
    next[group] = applyControlValues(flat, scoped);
  }
  return next;
}

/** Coerce a panel edit; returns `undefined` when the value is rejected. */
export function coerceControlInput(
  control: PreviewControl,
  value: ControlValue,
): ControlValue | undefined {
  const coerced = coerceControlValue(control, value);
  return coerced.ok ? coerced.value : undefined;
}

function previewControlAt(
  controls: PreviewControls,
  key: string,
  group?: string,
): PreviewControl | undefined {
  if (group)
    return isGroupedControls(controls) ? controls[group]?.[key] : undefined;
  if (isGroupedControls(controls))
    return undefined;
  return controls[key];
}

/** Apply one customize-panel edit with coercion; `null` when nothing changes. */
export function patchPreviewControl(
  controls: PreviewControls,
  key: string,
  value: ControlValue,
  group?: string,
): PreviewControls | null {
  const existing = previewControlAt(controls, key, group);
  if (!existing)
    return null;

  const coerced = coerceControlValue(existing, value);
  if (!coerced.ok)
    return null;
  if (coerced.value === existing.value && existing.supplied === true)
    return null;

  const scopedKey = group ? `${group}.${key}` : key;
  return withControlValues(controls, { [scopedKey]: coerced.value });
}

function cloneFlatControls(flat: FlatControls): FlatControls {
  return Object.fromEntries(Object.entries(flat).map(([key, control]) => [key, { ...control }]));
}

export function clonePreviewControls(controls: PreviewControls): PreviewControls {
  if (!isGroupedControls(controls))
    return cloneFlatControls(controls);
  return Object.fromEntries(
    Object.entries(controls).map(([group, flat]) => [group, cloneFlatControls(flat)]),
  );
}

/** User-edited values for re-applying after a preview remount (replay, async remount). */
export function preservedControlValues(controls: PreviewControls): Record<string, ControlValue> {
  if (!isGroupedControls(controls)) {
    return Object.fromEntries(
      Object.entries(controls)
        .filter(([key, control]) => key !== PREVIEW_SLOT_TEXT_KEY && bindsControlToProps(control))
        .map(([key, control]) => [key, control.value]),
    );
  }

  const values: Record<string, ControlValue> = {};
  for (const [group, flat] of Object.entries(controls)) {
    for (const [key, control] of Object.entries(flat)) {
      if (key === PREVIEW_SLOT_TEXT_KEY || !bindsControlToProps(control))
        continue;
      values[`${group}.${key}`] = control.value;
    }
  }
  return values;
}

export function controlRows(controls: FlatControls): ControlRow[] {
  const rows: ControlRow[] = [];
  const entries = Object.entries(controls);
  let index = 0;
  while (index < entries.length) {
    const entry = entries[index];
    if (!entry)
      break;
    const [key, control] = entry;
    if (control.kind === "color" && control.colorRoot) {
      const root = control.colorRoot;
      const items: { key: string; control: PreviewControl }[] = [];
      while (index < entries.length) {
        const next = entries[index];
        if (!next)
          break;
        const [itemKey, item] = next;
        if (item.kind !== "color" || item.colorRoot !== root)
          break;
        items.push({ key: itemKey, control: item });
        index++;
      }
      rows.push({ type: "colors", key: root, root, items });
      continue;
    }
    rows.push({ type: "field", key, control });
    index++;
  }
  return rows;
}

/** Accessible name for one swatch: `color`, or `color light 1`. */
export function colorSwatchLabel(root: string, key: string): string {
  if (key === root)
    return root;
  const rest = key.startsWith(`${root}.`) ? key.slice(root.length + 1) : key;
  const parts = rest
    .split(".")
    .map(part => (DIGITS_ONLY_RE.test(part) ? String(Number(part) + 1) : part));
  return [root, ...parts].join(" ");
}
