
import type {
  CountryElectionAuthority,
  ElectionSource,
} from "../discovery/country-resolver";

const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;
const DEFAULT_MAX_REDIRECTS = 3;

const USER_AGENT =
  "VOTA-Election-Data-Collector/1.0 (+official-public-data-retrieval)";

export interface FetchedDocumentData {
  sourceId: string;
  sourceName: string;
  countryCode: string;
  originalUrl: string;
  finalUrl: string;
  httpStatus: number;
  contentType: string;
  retrievedAt: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface DocumentFetcherResult {
  success: boolean;
  data: FetchedDocumentData | null;
  message: string;
}

export interface DocumentFetcherOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
}

function isAllowedOfficialUrl(
  url: URL,
  officialDomains: string[]
): boolean {
  if (url.protocol !== "https:") return false;

  if (url.username || url.password) return false;

  if (url.port && url.port !== "443") return false;

  const hostname = url.hostname
    .toLowerCase()
    .replace(/\.$/, "");

  return officialDomains.some(
    (domain) =>
      hostname === domain.toLowerCase().trim().replace(/\.$/, "")
  );
}

async function readLimitedBody(
  response: Response,
  maxBytes: number
): Promise<Buffer> {
  if (!response.body) {
    throw new Error("The document response has no body.");
  }

  const reader = response.body.getReader();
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
          `Document exceeds the ${maxBytes} byte size limit.`
        );
      }

      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  }

  return Buffer.concat(chunks);
}

export async function fetchOfficialDocument(
  source: ElectionSource,
  authority: CountryElectionAuthority,
  options: DocumentFetcherOptions = {}
): Promise<DocumentFetcherResult> {
  const timeoutMs =
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const maxBytes =
    options.maxBytes ?? DEFAULT_MAX_BYTES;

  const maxRedirects =
    options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;

  if (source.format !== "pdf") {
    return {
      success: false,
      data: null,
      message: `Unsupported document format: ${source.format}. This fetcher supports PDF only.`,
    };
  }

  let originalUrl: URL;

  try {
    originalUrl = new URL(source.url);
  } catch {
    return {
      success: false,
      data: null,
      message: "The document URL is invalid.",
    };
  }

  if (!isAllowedOfficialUrl(originalUrl, authority.officialDomains)) {
    return {
      success: false,
      data: null,
      message: "The document URL is outside the approved official domains.",
    };
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  try {
    let currentUrl = originalUrl;
    let response: Response | null = null;
    let redirectCount = 0;

    while (true) {
      response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/pdf",
        },
      });

      const isRedirect = [
        301, 302, 303, 307, 308,
      ].includes(response.status);

      if (!isRedirect) break;

      const location = response.headers.get("location");

      if (!location) {
        throw new Error("Redirect has no destination.");
      }

      if (redirectCount >= maxRedirects) {
        throw new Error("Maximum redirect limit exceeded.");
      }

      const nextUrl = new URL(location, currentUrl);

      if (
        !isAllowedOfficialUrl(
          nextUrl,
          authority.officialDomains
        )
      ) {
        throw new Error(
          "Document redirected outside approved official domains."
        );
      }

      await response.body?.cancel();

      currentUrl = nextUrl;
      redirectCount++;
    }

    if (!response) {
      throw new Error("No document response was received.");
    }

    if (!response.ok) {
      await response.body?.cancel();

      throw new Error(
        `Document source returned HTTP ${response.status}.`
      );
    }

    const contentType =
      response.headers.get("content-type") || "";

    const normalizedType = contentType.toLowerCase();

    const isPdf =
      normalizedType.includes("application/pdf") ||
      currentUrl.pathname.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      await response.body?.cancel();

      throw new Error(
        `Expected a PDF document but received "${contentType || "unknown"}".`
      );
    }

    const declaredSize = Number(
      response.headers.get("content-length")
    );

    if (
      Number.isFinite(declaredSize) &&
      declaredSize > maxBytes
    ) {
      await response.body?.cancel();

      throw new Error(
        `Document exceeds the ${maxBytes} byte size limit.`
      );
    }

    const buffer = await readLimitedBody(
      response,
      maxBytes
    );

    if (!buffer.length) {
      throw new Error("The PDF document is empty.");
    }

    // Verify the PDF file signature.
    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      throw new Error("The downloaded file is not a valid PDF.");
    }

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
        sizeBytes: buffer.length,
        buffer,
      },
      message: "Official PDF document fetched successfully.",
    };
  } catch (error) {
    const message = controller.signal.aborted
      ? `Document request timed out after ${timeoutMs}ms.`
      : error instanceof Error
        ? error.message
        : "An unexpected document-fetching error occurred.";

    return {
      success: false,
      data: null,
      message,
    };
  } finally {
    clearTimeout(timeout);
  }
}
