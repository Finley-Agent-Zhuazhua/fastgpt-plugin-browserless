import { createToolHandler, defineToolSet } from "@fastgpt-plugin/sdk-factory";
import {
  browserlessSecretSchema,
  generatePdfInputSchema,
  generatePdfOutputSchema,
  scrapeUrlInputSchema,
  scrapeUrlOutputSchema,
  screenshotInputSchema,
  screenshotOutputSchema,
  type BrowserlessSecrets,
} from "./src/schemas";
import { captureScreenshot, generatePdf, scrapeUrl } from "./src/operations";

function requireSecrets(secrets: BrowserlessSecrets | undefined): BrowserlessSecrets {
  if (!secrets?.apiToken?.trim()) throw new Error("Browserless apiToken secret is required");
  return {
    ...secrets,
    apiToken: secrets.apiToken.trim(),
    baseUrl: secrets.baseUrl.trim(),
  };
}

const scrapeUrlHandler = createToolHandler({
  inputSchema: scrapeUrlInputSchema,
  outputSchema: scrapeUrlOutputSchema,
  secretSchema: browserlessSecretSchema,
  handler: async (input, ctx) => scrapeUrl({ ...input, ...requireSecrets(ctx.secrets) }),
});

const screenshotHandler = createToolHandler({
  inputSchema: screenshotInputSchema,
  outputSchema: screenshotOutputSchema,
  secretSchema: browserlessSecretSchema,
  handler: async (input, ctx) => captureScreenshot({ ...input, ...requireSecrets(ctx.secrets) }),
});

const pdfHandler = createToolHandler({
  inputSchema: generatePdfInputSchema,
  outputSchema: generatePdfOutputSchema,
  secretSchema: browserlessSecretSchema,
  handler: async (input, ctx) => generatePdf({ ...input, ...requireSecrets(ctx.secrets) }),
});

export default defineToolSet({
  manifest: {
    pluginId: "browserless",
    name: { en: "Browserless", "zh-CN": "Browserless 云浏览器" },
    description: {
      en: "Scrape web pages, capture screenshots, and generate PDFs with Browserless.",
      "zh-CN": "使用 Browserless 抓取网页、截图并生成 PDF。",
    },
    version: "0.1.0",
    versionDescription: {
      en: "Initial toolset for CSS scraping, screenshots, and PDF rendering.",
      "zh-CN": "初始版本，支持 CSS 网页抓取、截图和 PDF 渲染。",
    },
    toolDescription: "Uses Browserless regional or self-hosted endpoints. The API token is stored as a secret and sent only as the Browserless token query parameter; it is never returned in tool output.",
    tutorialUrl: "https://docs.browserless.io/rest-apis/intro",
    tags: ["tools", "productivity"],
    permission: [],
  },
  secretSchema: browserlessSecretSchema,
  children: [
    {
      id: "scrapeUrl",
      name: { en: "Scrape URL", "zh-CN": "抓取网页" },
      description: { en: "Extract selected elements from a web page.", "zh-CN": "从网页中提取指定元素。" },
      toolDescription: "Load a page in Browserless and extract text or attributes for one or more CSS selectors.",
      handler: scrapeUrlHandler,
    },
    {
      id: "captureScreenshot",
      name: { en: "Capture Screenshot", "zh-CN": "网页截图" },
      description: { en: "Capture a PNG or JPEG screenshot of a web page.", "zh-CN": "截取网页 PNG 或 JPEG 图片。" },
      toolDescription: "Render a URL in Browserless and return the screenshot as base64 data with its content type and byte length.",
      handler: screenshotHandler,
    },
    {
      id: "generatePdf",
      name: { en: "Generate PDF", "zh-CN": "生成 PDF" },
      description: { en: "Render a URL or HTML document as a PDF.", "zh-CN": "将 URL 或 HTML 文档渲染为 PDF。" },
      toolDescription: "Render exactly one of a URL or raw HTML in Browserless and return the PDF as base64 data.",
      handler: pdfHandler,
    },
  ],
});
