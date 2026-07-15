# FastGPT Browserless Plugin

Browserless cloud browser tools for dynamic web extraction, screenshots, and PDF generation. The plugin uses Browserless REST API endpoints and does not run a local browser process.

## Tools

### `scrapeUrl`

Loads a page and extracts one or more CSS-selected elements.

- `url`: fully qualified page URL.
- `selectors`: one to 50 CSS selectors, with optional per-selector timeout.
- Optional wait selector, delay, navigation readiness, and request timeout.

The Browserless `/scrape` JSON response is returned as `data`.

### `captureScreenshot`

Renders a URL and returns a PNG or JPEG image as `dataBase64`, together with `contentType`, `fileName`, and `byteLength`. It supports full-page capture, JPEG quality, viewport size, background omission, and waiting options.

### `generatePdf`

Renders exactly one of a URL or raw HTML as a PDF. It supports A4/A5/Letter/Legal/Tabloid formats, landscape orientation, backgrounds, margins, and waiting options. The PDF is returned as `dataBase64`.

## Secrets and endpoint

Configure these FastGPT secrets:

- `apiToken`: required Browserless API token. It is marked secret and is sent only as the Browserless `token` query parameter; it is not placed in request bodies or returned in output.
- `baseUrl`: optional regional or self-hosted Browserless base URL. The default is `https://production-sfo.browserless.io`. Do not include a query string or token in this value.

Browserless may expose other regional endpoints and self-hosted deployments. Use the endpoint appropriate for the account and deployment.

## Security and errors

- Requests are limited to `http`/`https` Browserless endpoints configured in secrets.
- Request timeouts are bounded to 1–120 seconds.
- HTTP errors, malformed JSON, and invalid binary responses fail with actionable messages without exposing the API token.
- No shell, child process, or local browser execution is used.

## Development

```bash
pnpm install --ignore-workspace
pnpm run type-check
pnpm test
pnpm build
pnpm check
pnpm run pack
```

Tests mock `fetch` and cover secret validation, request URL/body construction, JSON parsing, binary base64 conversion, input exclusivity, and HTTP error handling. No live Browserless credential integration test is included.

References: [Browserless REST API](https://docs.browserless.io/rest-apis/intro) and [Activepieces Browserless integration](https://github.com/activepieces/activepieces/tree/main/packages/pieces/community/browserless).
