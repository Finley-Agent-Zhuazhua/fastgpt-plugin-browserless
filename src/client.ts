import type { BrowserlessSecrets } from "./schemas";

export interface BrowserlessResponse {
  body: unknown;
  contentType: string;
}

export const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

export function buildBrowserlessUrl(baseUrl: string, resourcePath: string, apiToken: string): URL {
  const parsedBase = new URL(baseUrl);
  if (!['http:', 'https:'].includes(parsedBase.protocol)) {
    throw new Error("Browserless base URL must use http or https");
  }
  if (parsedBase.search || parsedBase.hash) {
    throw new Error("Browserless base URL must not include a query string or fragment");
  }
  if (!apiToken.trim()) throw new Error("Browserless apiToken secret is required");

  const normalizedBase = parsedBase.toString().replace(/\/$/, "");
  const url = new URL(`${normalizedBase}${resourcePath.startsWith("/") ? resourcePath : `/${resourcePath}`}`);
  url.searchParams.set("token", apiToken);
  return url;
}

export async function requestJson(
  secrets: BrowserlessSecrets,
  resourcePath: string,
  body: Record<string, unknown>,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<BrowserlessResponse> {
  const response = await sendRequest(secrets, resourcePath, body, "application/json", timeoutMs, fetchImpl);
  const text = await response.text();
  if (!response.ok) throw createHttpError(response.status, response.statusText, text);

  try {
    return {
      body: JSON.parse(text) as unknown,
      contentType: response.headers.get("content-type") ?? "application/json",
    };
  } catch {
    throw new Error("Browserless response was not valid JSON");
  }
}

export async function requestBinary(
  secrets: BrowserlessSecrets,
  resourcePath: string,
  body: Record<string, unknown>,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<BrowserlessResponse> {
  const response = await sendRequest(secrets, resourcePath, body, "*/*", timeoutMs, fetchImpl);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!response.ok) {
    throw createHttpError(response.status, response.statusText, new TextDecoder().decode(bytes));
  }

  return {
    body: bytes,
    contentType: response.headers.get("content-type") ?? "application/octet-stream",
  };
}

async function sendRequest(
  secrets: BrowserlessSecrets,
  resourcePath: string,
  body: Record<string, unknown>,
  accept: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<Response> {
  const url = buildBrowserlessUrl(secrets.baseUrl, resourcePath, secrets.apiToken);
  const timeoutSignal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(timeoutMs) : undefined;
  try {
    return await fetchImpl(url, {
      method: "POST",
      headers: {
        Accept: accept,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      ...(timeoutSignal ? { signal: timeoutSignal } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new Error(`Browserless request timed out after ${timeoutMs} ms`);
    }
    throw error;
  }
}

function createHttpError(status: number, statusText: string, responseText: string): Error {
  let detail = responseText.trim();
  try {
    const parsed = JSON.parse(detail) as unknown;
    if (isRecord(parsed)) {
      const candidate = parsed.error ?? parsed.message;
      if (typeof candidate === "string") detail = candidate;
    }
  } catch {
    // Keep the bounded response text for non-JSON error bodies.
  }
  return new Error(
    `Browserless request failed (${status} ${statusText}): ${detail.slice(0, 500) || "empty response"}`,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
