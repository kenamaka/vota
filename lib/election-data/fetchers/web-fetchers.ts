
/**
 * Fetches HTML content from verified official electoral sources.
 *
 * Responsibilities:
 * - Accept only HTTPS URLs on approved official domains.
 * - Validate every redirect.
 * - Enforce request timeouts and response-size limits.
 * - Reject unsuccessful HTTP responses and unexpected content types.
 * - Return raw HTML and retrieval metadata.
 *
 * This file does not parse HTML, call Groq, or write to Supabase.
 */

import type {
  CountryElectionAuthority,
  ElectionSource,
} from "../discovery/country-resolver";

// ========================================
// CONFIGURATION
// ========================================

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const DEFAULT_MAX_REDIRECTS = 3;

const USER_AGENT =
  "VOTA-Election-Data-Collector/1.0 (+official-public-data-retrieval)";

// ========================================
// TYPES
// ========================================

export interface WebFetcherOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
}

export interface FetchedHtmlData {
  sourceId: string;
  sourceName: string;
  countryCode: string;
  originalUrl: string;
  finalUrl: string;
  httpStatus: number;
  contentType: string;
  retrievedAt: string;
  sizeBytes: number;
  html: string;
}

export interface WebFetcherResult {
  success: boolean;
  data: FetchedHtmlData | null;
  message: string;
}

// ========================================
// URL VALIDATION
// ========================================

function isAllowedOfficialUrl(
  url: URL,
  officialDomains: string[]
): boolean {
  if (url.protocol !== "https:") {
    return false;
  }

  // Reject embedded credentials and non-standard ports.
  if (url.username || url.password) {
    return false;
  }

  if (url.port && url.port !== "443") {
    return false;
  }

  const hostname = url.hostname
    .toLowerCase()
    .replace(/\.$/, "");

  const allowedDomains = officialDomains.map((domain) =>
    domain.toLowerCase().trim().replace(/\.$/, "")
  );

  // Exact hostname matching prevents lookalike domains.
  return allowedDomains.includes(hostname);
}

// ========================================
// RESPONSE READER
// ========================================

async function readResponseBody(
  response: Response,
  maxBytes: number
): Promise<{ html: string; sizeBytes: number }> {
  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error("The source returned an empty response body.");
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      if (!value) continue;

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel();

        throw new Error(
          `Source response exceeds the ${maxBytes} byte limit.`
        );
      }

      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const html = new TextDecoder("utf-8").decode(combined);

  return {
    html,
    sizeBytes: totalBytes,
  };
}

// ========================================
// FETCH OFFICIAL HTML SOURCE
// ========================================

export async function fetchOfficialHtmlSource(
  source: ElectionSource,
  authority: CountryElectionAuthority,
  options: WebFetcherOptions = {}
): Promise<WebFetcherResult> {
  const timeoutMs =
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const maxBytes =
    options.maxBytes ?? DEFAULT_MAX_BYTES;

  const maxRedirects =
    options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;

  // ----------------------------------------
  // 1. Validate source format
  // ----------------------------------------

  if (source.format !== "html") {
    return {
      success: false,
      data: null,
      message:
        `Unsupported source format: ${source.format}. ` +
        "This fetcher currently supports HTML only.",
    };
  }

  // ----------------------------------------
  // 2. Validate source URL
  // ----------------------------------------

  let originalUrl: URL;

  try {
    originalUrl = new URL(source.url);
  } catch {
    return {
      success: false,
      data: null,
      message: "The source URL is invalid.",
    };
  }

  if (
    !isAllowedOfficialUrl(
      originalUrl,
      authority.officialDomains
    )
  ) {
    return {
      success: false,
      data: null,
      message:
        "The source URL does not belong to an approved official domain.",
    };
  }

  // ----------------------------------------
  // 3. Prepare request timeout
  // ----------------------------------------

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    let currentUrl = originalUrl;
    let response: Response | null = null;
    let redirectCount = 0;

    // ----------------------------------------
    // 4. Fetch and validate redirects
    // ----------------------------------------

    while (true) {
      response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
        },
      });

      const isRedirect = [
        301,
        302,
        303,
        307,
        308,
      ].includes(response.status);

      if (!isRedirect) break;

      const location =
        response.headers.get("location");

      if (!location) {
        throw new Error(
          "The source returned a redirect without a destination."
        );
      }

      if (redirectCount >= maxRedirects) {
        throw new Error(
          "The source exceeded the maximum redirect limit."
        );
      }

      const nextUrl = new URL(
        location,
        currentUrl
      );

      if (
        !isAllowedOfficialUrl(
          nextUrl,
          authority.officialDomains
        )
      ) {
        throw new Error(
          "The source redirected outside its approved official domains."
        );
      }

      await response.body?.cancel();

      currentUrl = nextUrl;
      redirectCount++;
    }

    // ----------------------------------------
    // 5. Validate HTTP response
    // ----------------------------------------

    if (!response) {
      throw new Error("No response was received.");
    }

    if (!response.ok) {
      await response.body?.cancel();

      throw new Error(
        `Official source returned HTTP ${response.status}.`
      );
    }

    // ----------------------------------------
    // 6. Validate content type
    // ----------------------------------------

    const contentType =
      response.headers.get("content-type") || "";

    const normalizedContentType =
      contentType.toLowerCase();

    const isHtml =
      normalizedContentType.includes("text/html") ||
      normalizedContentType.includes("application/xhtml+xml");

    if (!isHtml) {
      await response.body?.cancel();

      throw new Error(
        `Expected HTML but received "${contentType || "unknown"}".`
      );
    }

    // ----------------------------------------
    // 7. Check declared response size
    // ----------------------------------------

    const declaredSize = Number(
      response.headers.get("content-length")
    );

    if (
      Number.isFinite(declaredSize) &&
      declaredSize > maxBytes
    ) {
      await response.body?.cancel();

      throw new Error(
        `Source response exceeds the ${maxBytes} byte limit.`
      );
    }

    // ----------------------------------------
    // 8. Read HTML safely
    // ----------------------------------------

    const { html, sizeBytes } =
      await readResponseBody(response, maxBytes);

    if (!html.trim()) {
      throw new Error(
        "The official source returned an empty HTML document."
      );
    }

    // ----------------------------------------
    // 9. Return retrieved content
    // ----------------------------------------

    return {
      success: true,
      data: {
        sourceId: source.id,
        sourceName: source.name,
        countryCode: authority.countryCode,
        originalUrl: originalUrl.toString(),
        finalUrl: currentUrl.toString(),
        httpStatus: response.status,
        contentType,
        retrievedAt: new Date().toISOString(),
        sizeBytes,
        html,
      },
      message: "Official HTML source fetched successfully.",
    };
  } catch (error) {
    const message =
      controller.signal.aborted
        ? `Source request timed out after ${timeoutMs}ms.`
        : error instanceof Error
          ? error.message
          : "An unexpected error occurred while fetching the source.";

    return {
      success: false,
      data: null,
      message,
    };
  } finally {
    clearTimeout(timeout);
  }
}
