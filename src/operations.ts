import { requestBinary, requestJson } from "./client";
import type {
  BrowserlessSecrets,
  GeneratePdfInput,
  ScrapeUrlInput,
  ScreenshotInput,
} from "./schemas";

type WithSecrets<T> = T & BrowserlessSecrets;

type BinaryResult = {
  success: true;
  url: string | null;
  fileName: string;
  contentType: string;
  dataBase64: string;
  byteLength: number;
};

export async function scrapeUrl(input: WithSecrets<ScrapeUrlInput>) {
  const body: Record<string, unknown> = {
    url: input.url,
    elements: input.selectors.map((item) => ({
      selector: item.selector,
      ...(item.timeout === undefined ? {} : { timeout: item.timeout }),
    })),
    gotoOptions: { waitUntil: input.waitUntil },
  };
  if (input.waitForSelector) body.waitForSelector = { selector: input.waitForSelector };
  if (input.waitForTimeout !== undefined) body.waitForTimeout = input.waitForTimeout;

  const response = await requestJson(input, "/scrape", body, input.timeoutMs);
  return { success: true as const, url: input.url, data: response.body };
}

export async function captureScreenshot(input: WithSecrets<ScreenshotInput>): Promise<BinaryResult> {
  const options: Record<string, unknown> = {
    type: input.imageType,
    fullPage: input.fullPage,
  };
  if (input.imageType === "jpeg" && input.quality !== undefined) options.quality = input.quality;
  if (input.omitBackground) options.omitBackground = true;

  const body: Record<string, unknown> = { url: input.url, options };
  if (input.viewportWidth !== undefined && input.viewportHeight !== undefined) {
    body.viewport = { width: input.viewportWidth, height: input.viewportHeight };
  }
  if (input.waitForSelector) body.waitForSelector = { selector: input.waitForSelector };
  if (input.waitForTimeout !== undefined) body.waitForTimeout = input.waitForTimeout;

  const response = await requestBinary(input, "/screenshot", body, input.timeoutMs);
  const extension = input.imageType === "jpeg" ? "jpg" : "png";
  return toBinaryResult(response.body, response.contentType, input.url, `screenshot.${extension}`);
}

export async function generatePdf(input: WithSecrets<GeneratePdfInput>): Promise<BinaryResult> {
  if (!input.url && !input.html) throw new Error("Either url or html must be provided");
  if (input.url && input.html) throw new Error("Provide url or html, not both");

  const options: Record<string, unknown> = {
    format: input.format,
    landscape: input.landscape,
    printBackground: input.printBackground,
  };
  const margin = Object.fromEntries([
    ["top", input.marginTop],
    ["right", input.marginRight],
    ["bottom", input.marginBottom],
    ["left", input.marginLeft],
  ].filter((entry): entry is [string, string] => entry[1] !== undefined));
  if (Object.keys(margin).length > 0) options.margin = margin;
  if (input.waitForSelector) options.waitForSelector = { selector: input.waitForSelector };

  const body: Record<string, unknown> = { options };
  if (input.url) body.url = input.url;
  if (input.html) body.html = input.html;
  if (input.waitForTimeout !== undefined) body.waitForTimeout = input.waitForTimeout;

  const response = await requestBinary(input, "/pdf", body, input.timeoutMs);
  return toBinaryResult(response.body, response.contentType, input.url ?? null, "document.pdf");
}

function toBinaryResult(body: unknown, contentType: string, url: string | null, fileName: string): BinaryResult {
  if (!(body instanceof Uint8Array)) throw new Error("Browserless returned an invalid binary response");
  const data = Buffer.from(body);
  return {
    success: true,
    url,
    fileName,
    contentType,
    dataBase64: data.toString("base64"),
    byteLength: data.byteLength,
  };
}
