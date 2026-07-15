import { afterEach, describe, expect, it, vi } from "vitest";
import { buildBrowserlessUrl } from "./client";
import { captureScreenshot, generatePdf, scrapeUrl } from "./operations";
import { browserlessSecretSchema, generatePdfInputSchema, scrapeUrlInputSchema } from "./schemas";

const secrets = {
  apiToken: "browserless-test-token",
  baseUrl: "https://production-sfo.browserless.io",
};

const jsonResponse = (body: unknown, status = 200, statusText = "OK") =>
  new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });

const binaryResponse = (body: Uint8Array, contentType: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": contentType } });

afterEach(() => vi.restoreAllMocks());

describe("Browserless schemas and URL construction", () => {
  it("requires a token and supplies the regional endpoint default", () => {
    expect(() => browserlessSecretSchema.parse({ apiToken: "" })).toThrow();
    expect(browserlessSecretSchema.parse({ apiToken: "token" })).toEqual({
      apiToken: "token",
      baseUrl: "https://production-sfo.browserless.io",
    });
    expect(scrapeUrlInputSchema.parse({
      url: "https://example.com",
      selectors: [{ selector: "h1" }],
    })).toMatchObject({ waitUntil: "networkidle2", timeoutMs: 30000 });
  });

  it("adds the token only as the Browserless query parameter", () => {
    const url = buildBrowserlessUrl(secrets.baseUrl, "/scrape", secrets.apiToken);
    expect(url.origin + url.pathname).toBe("https://production-sfo.browserless.io/scrape");
    expect(url.searchParams.get("token")).toBe(secrets.apiToken);
  });
});

describe("Browserless operations", () => {
  it("constructs a scrape request and returns the JSON response", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({
      data: [{ selector: "h1", results: [{ text: "Hello" }] }],
    }));

    await expect(scrapeUrl({
      ...secrets,
      url: "https://example.com",
      selectors: [{ selector: "h1" }, { selector: "article p", timeout: 5000 }],
      waitForSelector: "main",
      waitForTimeout: 250,
      waitUntil: "networkidle0",
      timeoutMs: 5000,
    })).resolves.toEqual({
      success: true,
      url: "https://example.com",
      data: { data: [{ selector: "h1", results: [{ text: "Hello" }] }] },
    });

    const [requestUrl, init] = fetchMock.mock.calls[0] ?? [];
    const parsedUrl = new URL(String(requestUrl));
    expect(parsedUrl.pathname).toBe("/scrape");
    expect(parsedUrl.searchParams.get("token")).toBe(secrets.apiToken);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ Accept: "application/json", "Content-Type": "application/json" });
    expect(JSON.parse(String(init?.body))).toEqual({
      url: "https://example.com",
      elements: [{ selector: "h1" }, { selector: "article p", timeout: 5000 }],
      gotoOptions: { waitUntil: "networkidle0" },
      waitForSelector: { selector: "main" },
      waitForTimeout: 250,
    });
    expect(String(init?.body)).not.toContain(secrets.apiToken);
  });

  it("converts screenshot bytes to base64 and sends screenshot options", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(binaryResponse(
      new Uint8Array([0, 1, 2, 255]),
      "image/jpeg",
    ));

    await expect(captureScreenshot({
      ...secrets,
      url: "https://example.com",
      imageType: "jpeg",
      quality: 80,
      fullPage: true,
      viewportWidth: 1280,
      viewportHeight: 720,
      waitForSelector: "#ready",
      waitForTimeout: 1000,
      omitBackground: false,
      timeoutMs: 5000,
    })).resolves.toMatchObject({
      success: true,
      fileName: "screenshot.jpg",
      contentType: "image/jpeg",
      dataBase64: "AAEC/w==",
      byteLength: 4,
    });

    const init = fetchMock.mock.calls[0]?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({
      url: "https://example.com",
      options: { type: "jpeg", fullPage: true, quality: 80 },
      viewport: { width: 1280, height: 720 },
      waitForSelector: { selector: "#ready" },
      waitForTimeout: 1000,
    });
  });

  it("requires exactly one PDF source and renders HTML", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(binaryResponse(
      new Uint8Array([37, 80, 68, 70]),
      "application/pdf",
    ));
    const baseInput = {
      ...secrets,
      html: "<h1>Hello</h1>",
      format: "A4" as const,
      landscape: false,
      printBackground: true,
      timeoutMs: 5000,
    };

    await expect(generatePdf(baseInput)).resolves.toMatchObject({
      success: true,
      url: null,
      fileName: "document.pdf",
      contentType: "application/pdf",
      dataBase64: "JVBERg==",
      byteLength: 4,
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      options: { format: "A4", landscape: false, printBackground: true },
      html: "<h1>Hello</h1>",
    });
    await expect(generatePdf({ ...baseInput, url: "https://example.com" })).rejects.toThrow(/not both/);
    expect(() => generatePdfInputSchema.parse({ format: "A4" })).not.toThrow();
  });

  it("reports API errors without exposing the token and rejects malformed JSON", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ message: "quota exceeded" }, 429, "Too Many Requests"))
      .mockResolvedValueOnce(new Response("not-json", { status: 200 }));
    const input = {
      ...secrets,
      url: "https://example.com",
      selectors: [{ selector: "h1" }],
      waitUntil: "load" as const,
      timeoutMs: 5000,
    };

    const httpError = scrapeUrl(input);
    await expect(httpError).rejects.toThrow(/quota exceeded/);
    await expect(httpError).rejects.not.toThrow(secrets.apiToken);
    const malformedJson = scrapeUrl(input);
    await expect(malformedJson).rejects.toThrow(/not valid JSON/);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
