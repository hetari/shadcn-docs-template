import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { payloadExtractionForNuxtCommand } from "./nuxt-payload-extraction";

const PAYLOAD_EXTRACTION_OFF_ENV = "NUXT_DOCS_DISABLE_PAYLOAD_EXTRACTION";

describe("payloadExtractionForNuxtCommand", () => {
  beforeEach(() => {
    // eslint-disable-next-line node/no-process-env -- isolate tests from env set during dev detection
    delete process.env[PAYLOAD_EXTRACTION_OFF_ENV];
  });

  afterEach(() => {
    // eslint-disable-next-line node/no-process-env -- isolate tests from env set during dev detection
    delete process.env[PAYLOAD_EXTRACTION_OFF_ENV];
  });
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

  it("skips global options before the dev subcommand", () => {
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/node",
        "/app/node_modules/nuxt/bin/nuxt.mjs",
        "--cwd",
        "/app",
        "dev",
      ]),
    ).toBe(false);
    expect(
      payloadExtractionForNuxtCommand([
        "/usr/bin/node",
        "/app/node_modules/nuxt/bin/nuxt.mjs",
        "--cwd=/app",
        "dev",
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
