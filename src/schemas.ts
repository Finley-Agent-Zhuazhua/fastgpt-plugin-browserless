import type {
  InputSchemaMetaType,
  OutputSchemaMetaType,
  SecretSchemaMetaType,
} from "@fastgpt-plugin/sdk-factory";
import z from "zod";

export const DEFAULT_BASE_URL = "https://production-sfo.browserless.io";

const urlSchema = z.string().trim().url().meta({
  title: "Page URL",
  description: "The public or authenticated page URL to load in Browserless.",
  toolDescription: "A fully qualified http(s) URL.",
} satisfies InputSchemaMetaType);

const timeoutSchema = z.number().int().min(1000).max(120000).default(30000).meta({
  title: "Timeout (ms)",
  description: "Maximum time to wait for the Browserless request.",
  toolDescription: "Request timeout in milliseconds, from 1,000 to 120,000.",
} satisfies InputSchemaMetaType);

export const browserlessSecretSchema = z.object({
  apiToken: z.string().trim().min(1).max(4096).meta({
    title: "Browserless API token",
    description: "Browserless API token stored as a FastGPT secret.",
    isSecret: true,
  } satisfies SecretSchemaMetaType),
  baseUrl: z.string().trim().url().default(DEFAULT_BASE_URL).meta({
    title: "Browserless base URL",
    description: "Regional or self-hosted Browserless endpoint; do not include a token or query string.",
    isSecret: false,
  } satisfies SecretSchemaMetaType),
});

export const scrapeUrlInputSchema = z.object({
  url: urlSchema,
  selectors: z.array(z.object({
    selector: z.string().trim().min(1).max(1000).meta({
      title: "CSS selector",
      description: "CSS selector for an element to extract.",
      toolDescription: "A CSS selector such as h1 or article p.",
    } satisfies InputSchemaMetaType),
    timeout: z.number().int().min(100).max(120000).optional().meta({
      title: "Selector timeout (ms)",
      description: "Optional timeout for this selector.",
    } satisfies InputSchemaMetaType),
  })).min(1).max(50).meta({
    title: "Selectors",
    description: "One or more CSS selectors to extract from the page.",
    toolDescription: "A list of CSS selectors and optional per-selector timeouts.",
  } satisfies InputSchemaMetaType),
  waitForSelector: z.string().trim().min(1).max(1000).optional().meta({
    title: "Wait for selector",
    description: "Optional CSS selector that must be present before extraction.",
  } satisfies InputSchemaMetaType),
  waitForTimeout: z.number().int().min(0).max(120000).optional().meta({
    title: "Wait before scrape (ms)",
    description: "Optional delay before extraction.",
  } satisfies InputSchemaMetaType),
  waitUntil: z.enum(["load", "domcontentloaded", "networkidle0", "networkidle2"]).default("networkidle2").meta({
    title: "Wait until",
    description: "Navigation readiness condition.",
  } satisfies InputSchemaMetaType),
  timeoutMs: timeoutSchema,
});

export const screenshotInputSchema = z.object({
  url: urlSchema,
  imageType: z.enum(["png", "jpeg"]).default("png").meta({
    title: "Image type",
    description: "Output image format.",
  } satisfies InputSchemaMetaType),
  quality: z.number().int().min(1).max(100).optional().meta({
    title: "JPEG quality",
    description: "JPEG quality from 1 to 100; ignored for PNG.",
  } satisfies InputSchemaMetaType),
  fullPage: z.boolean().default(false).meta({
    title: "Full page",
    description: "Capture the full scrollable page instead of the viewport.",
  } satisfies InputSchemaMetaType),
  viewportWidth: z.number().int().min(320).max(4096).optional().meta({
    title: "Viewport width",
    description: "Optional viewport width in pixels; provide height too to apply it.",
  } satisfies InputSchemaMetaType),
  viewportHeight: z.number().int().min(240).max(4096).optional().meta({
    title: "Viewport height",
    description: "Optional viewport height in pixels; provide width too to apply it.",
  } satisfies InputSchemaMetaType),
  waitForSelector: z.string().trim().min(1).max(1000).optional().meta({
    title: "Wait for selector",
    description: "Optional CSS selector that must be present before capture.",
  } satisfies InputSchemaMetaType),
  waitForTimeout: z.number().int().min(0).max(120000).optional().meta({
    title: "Wait before capture (ms)",
    description: "Optional delay before capture.",
  } satisfies InputSchemaMetaType),
  omitBackground: z.boolean().default(false).meta({
    title: "Omit background",
    description: "Allow transparent backgrounds where the image format supports it.",
  } satisfies InputSchemaMetaType),
  timeoutMs: timeoutSchema,
});

export const generatePdfInputSchema = z.object({
  url: z.string().trim().url().optional().meta({
    title: "Page URL",
    description: "Page URL to render; provide this or HTML, but not both.",
  } satisfies InputSchemaMetaType),
  html: z.string().min(1).max(2_000_000).optional().meta({
    title: "HTML",
    description: "HTML to render; provide this or a URL, but not both.",
  } satisfies InputSchemaMetaType),
  format: z.enum(["A4", "A5", "Letter", "Legal", "Tabloid"]).default("A4").meta({
    title: "Paper format",
    description: "PDF paper format.",
  } satisfies InputSchemaMetaType),
  landscape: z.boolean().default(false).meta({
    title: "Landscape",
    description: "Render the PDF in landscape orientation.",
  } satisfies InputSchemaMetaType),
  printBackground: z.boolean().default(true).meta({
    title: "Print background",
    description: "Include background graphics.",
  } satisfies InputSchemaMetaType),
  marginTop: z.string().trim().min(1).max(50).optional().meta({
    title: "Top margin",
    description: "CSS margin value such as 10mm or 0.4in.",
  } satisfies InputSchemaMetaType),
  marginRight: z.string().trim().min(1).max(50).optional().meta({
    title: "Right margin",
    description: "CSS margin value such as 10mm or 0.4in.",
  } satisfies InputSchemaMetaType),
  marginBottom: z.string().trim().min(1).max(50).optional().meta({
    title: "Bottom margin",
    description: "CSS margin value such as 10mm or 0.4in.",
  } satisfies InputSchemaMetaType),
  marginLeft: z.string().trim().min(1).max(50).optional().meta({
    title: "Left margin",
    description: "CSS margin value such as 10mm or 0.4in.",
  } satisfies InputSchemaMetaType),
  waitForSelector: z.string().trim().min(1).max(1000).optional().meta({
    title: "Wait for selector",
    description: "Optional CSS selector that must be present before PDF rendering.",
  } satisfies InputSchemaMetaType),
  waitForTimeout: z.number().int().min(0).max(120000).optional().meta({
    title: "Wait before PDF (ms)",
    description: "Optional delay before PDF rendering.",
  } satisfies InputSchemaMetaType),
  timeoutMs: timeoutSchema,
});

const binaryOutputSchema = z.object({
  success: z.literal(true).meta({ title: "Success" } satisfies OutputSchemaMetaType),
  url: z.string().nullable().meta({ title: "Source URL" } satisfies OutputSchemaMetaType),
  fileName: z.string().meta({ title: "File name" } satisfies OutputSchemaMetaType),
  contentType: z.string().meta({ title: "Content type" } satisfies OutputSchemaMetaType),
  dataBase64: z.string().meta({
    title: "Base64 data",
    description: "Binary result encoded as base64 for downstream FastGPT tools.",
  } satisfies OutputSchemaMetaType),
  byteLength: z.number().int().nonnegative().meta({ title: "Byte length" } satisfies OutputSchemaMetaType),
});

export const scrapeUrlOutputSchema = z.object({
  success: z.literal(true).meta({ title: "Success" } satisfies OutputSchemaMetaType),
  url: z.string().meta({ title: "Source URL" } satisfies OutputSchemaMetaType),
  data: z.unknown().meta({ title: "Scraped data" } satisfies OutputSchemaMetaType),
});

export const screenshotOutputSchema = binaryOutputSchema;
export const generatePdfOutputSchema = binaryOutputSchema;

export type BrowserlessSecrets = z.output<typeof browserlessSecretSchema>;
export type ScrapeUrlInput = z.output<typeof scrapeUrlInputSchema>;
export type ScreenshotInput = z.output<typeof screenshotInputSchema>;
export type GeneratePdfInput = z.output<typeof generatePdfInputSchema>;
