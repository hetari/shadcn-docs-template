import { describe, expect, it } from "vitest";
import { collectPreviewTemplate } from "./preview-template";

describe("collectPreviewTemplate", () => {
  it("marks templates with non-default named slots as dynamic", () => {
    const source = `<template>
  <Card>
    <template #title>Title</template>
    <Button />
  </Card>
</template>`;
    const template = collectPreviewTemplate(source);
    expect(template.dynamic).toBe(true);
    expect(template.instances.length).toBeGreaterThan(0);
  });

  it("keeps default slot content static for grouped controls", () => {
    const source = `<template>
  <Card>
    <Button />
  </Card>
</template>`;
    const template = collectPreviewTemplate(source);
    expect(template.dynamic).toBe(false);
  });

  it("does not treat an explicit default slot as a named slot", () => {
    const source = `<template>
  <Card>
    <template #default>Body</template>
    <Button />
  </Card>
</template>`;
    const template = collectPreviewTemplate(source);
    expect(template.dynamic).toBe(false);
  });
});
