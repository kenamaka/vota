
import * as cheerio from "cheerio";

// ========================================
// TYPES
// ========================================

export interface ParsedLink {
  text: string;
  url: string;
  isExternal: boolean;
}

export interface ParsedHtmlData {
  sourceId: string;
  sourceName: string;
  countryCode: string;
  sourceUrl: string;
  finalUrl: string;
  retrievedAt: string;

  title: string;
  description: string;
  headings: string[];
  pageText: string;

  links: ParsedLink[];
  embeddedJson: unknown[];

  wordCount: number;
}

export interface HtmlParserResult {
  success: boolean;
  data: ParsedHtmlData | null;
  message: string;
}

// ========================================
// HELPERS
// ========================================

function normalizeText(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/\u00a0/g, " ")
    .trim();
}

function isUsefulText(value: string): boolean {
  return value.length >= 2;
}

function parseJsonSafely(value: string): unknown | null {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function getEmbeddedJson(
  $: cheerio.CheerioAPI
): unknown[] {
  const embeddedJson: unknown[] = [];

  // ------------------------------------
  // 1. Extract application/json scripts
  // ------------------------------------

  $('script[type="application/json"]').each(
    (_, element) => {
      const raw = $(element).html();

      if (!raw) return;

      const parsed = parseJsonSafely(raw);

      if (parsed !== null) {
        embeddedJson.push({
          type: "application_json",
          data: parsed,
        });
      }
    }
  );

  // ------------------------------------
  // 2. Extract Nuxt payload
  // ------------------------------------

  $('script[id="__NUXT_DATA__"]').each(
    (_, element) => {
      const raw = $(element).html();

      if (!raw) return;

      const parsed = parseJsonSafely(raw);

      if (parsed !== null) {
        embeddedJson.push({
          type: "nuxt_payload",
          data: parsed,
        });
      }
    }
  );

  // ------------------------------------
  // 3. Extract Next.js payload
  // ------------------------------------

  $('script[id="__NEXT_DATA__"]').each(
    (_, element) => {
      const raw = $(element).html();

      if (!raw) return;

      const parsed = parseJsonSafely(raw);

      if (parsed !== null) {
        embeddedJson.push({
          type: "next_payload",
          data: parsed,
        });
      }
    }
  );

  // ------------------------------------
  // 4. Extract JSON-LD structured data
  // ------------------------------------

  $('script[type="application/ld+json"]').each(
    (_, element) => {
      const raw = $(element).html();

      if (!raw) return;

      const parsed = parseJsonSafely(raw);

      if (parsed !== null) {
        embeddedJson.push({
          type: "json_ld",
          data: parsed,
        });
      }
    }
  );

  return embeddedJson;
}

// ========================================
// HTML PARSER
// ========================================

export function parseOfficialHtml(
  input: {
    sourceId: string;
    sourceName: string;
    countryCode: string;
    originalUrl: string;
    finalUrl: string;
    retrievedAt: string;
    html: string;
  }
): HtmlParserResult {
  try {
    // ------------------------------------
    // 1. Validate input
    // ------------------------------------

    if (!input.html?.trim()) {
      return {
        success: false,
        data: null,
        message: "HTML content is empty.",
      };
    }

    // ------------------------------------
    // 2. Load HTML
    // ------------------------------------

    const $ = cheerio.load(input.html);

    // ------------------------------------
    // 3. Extract metadata
    // ------------------------------------

    const title = normalizeText(
      $("title").first().text()
    );

    const description = normalizeText(
      $('meta[name="description"]').attr("content") || ""
    );

    // ------------------------------------
    // 4. Extract embedded JSON BEFORE
    //    removing script elements
    // ------------------------------------

    const embeddedJson = getEmbeddedJson($);

    // ------------------------------------
    // 5. Extract headings
    // ------------------------------------

    const headings: string[] = [];

    $("h1, h2, h3, h4").each((_, element) => {
      const heading = normalizeText(
        $(element).text()
      );

      if (
        isUsefulText(heading) &&
        !headings.includes(heading)
      ) {
        headings.push(heading);
      }
    });

    // ------------------------------------
    // 6. Extract links BEFORE removing
    //    navigation and other elements
    // ------------------------------------

    const links: ParsedLink[] = [];

    $("a[href]").each((_, element) => {
      const text = normalizeText(
        $(element).text()
      );

      const href = $(element).attr("href");

      if (!href || !isUsefulText(text)) {
        return;
      }

      try {
        const resolvedUrl = new URL(
          href,
          input.finalUrl
        );

        // Only retain web links.
        if (
          resolvedUrl.protocol !== "http:" &&
          resolvedUrl.protocol !== "https:"
        ) {
          return;
        }

        const link: ParsedLink = {
          text,
          url: resolvedUrl.toString(),
          isExternal:
            resolvedUrl.hostname.toLowerCase() !==
            new URL(input.finalUrl).hostname.toLowerCase(),
        };

        const alreadyExists = links.some(
          (item) => item.url === link.url
        );

        if (!alreadyExists) {
          links.push(link);
        }
      } catch {
        // Ignore malformed URLs.
      }
    });

    // ------------------------------------
    // 7. Remove irrelevant elements
    // ------------------------------------

    $(
      [
        "script",
        "style",
        "noscript",
        "iframe",
        "svg",
        "nav",
        "footer",
        "header",
        "aside",
        "form",
        "button",
      ].join(",")
    ).remove();

    // ------------------------------------
    // 8. Extract readable page text
    // ------------------------------------

    const pageText = normalizeText(
      $("body").text()
    );

    // ------------------------------------
    // 9. Calculate word count
    // ------------------------------------

    const wordCount = pageText
      ? pageText.split(/\s+/).filter(Boolean).length
      : 0;

    // ------------------------------------
    // 10. Return parsed information
    // ------------------------------------

    return {
      success: true,
      data: {
        sourceId: input.sourceId,
        sourceName: input.sourceName,
        countryCode: input.countryCode,
        sourceUrl: input.originalUrl,
        finalUrl: input.finalUrl,
        retrievedAt: input.retrievedAt,

        title,
        description,
        headings,
        pageText,

        links,
        embeddedJson,

        wordCount,
      },
      message: "Official HTML source parsed successfully.",
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? error.message
          : "Failed to parse official HTML source.",
    };
  }
}
