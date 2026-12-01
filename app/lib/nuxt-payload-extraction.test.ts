import { describe, expect, it } from "vitest";
import { payloadExtractionForNuxtCommand } from "./nuxt-payload-extraction";

describe("payloadExtractionForNuxtCommand", () => {
  it("turns extraction off for nuxt dev", () => {
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/node",
        "/app/node_modules/nuxt/bin/nuxt.mjs",
        "dev",
      ]),
    ).toBe(false);
  });

  it("turns extraction off for nuxi dev", () => {
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/bun",
        "/app/node_modules/.bin/nuxi",
        "dev",
        "--port",
        "3000",
      ]),
    ).toBe(false);
  });

  it("uses client extraction for nuxt build", () => {
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/node",
        "/app/node_modules/nuxt/bin/nuxt.mjs",
        "build",
      ]),
    ).toBe("client");
  });

  it("uses client extraction for nuxt generate and preview", () => {
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/node",
        "/app/node_modules/nuxt/bin/nuxt.mjs",
        "generate",
      ]),
    ).toBe("client");
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/node",
        "/app/node_modules/nuxt/bin/nuxt.mjs",
        "preview",
      ]),
    ).toBe("client");
  });
});
