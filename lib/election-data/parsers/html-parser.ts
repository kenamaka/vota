
import * as cheerio from "cheerio";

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
  publishedAt: string | null;
  articleText: string;
}

export interface HtmlParserResult {
  success: boolean;
  data: ParsedHtmlData | null;
  message: string;
}

function normalizeText(value: string): string {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseJsonSafely(value: string): unknown | null {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function extractEmbeddedJson($: cheerio.CheerioAPI): unknown[] {
  const result: unknown[] = [];

  $('script[type="application/json"], script[type="application/ld+json"], script#__NEXT_DATA__, script#__NUXT_DATA__')
    .each((_, element) => {
      const raw = $(element).html();
      if (!raw) return;

      const parsed = parseJsonSafely(raw);
      if (parsed !== null) result.push(parsed);
    });

  return result;
}

function extractPublishedDate(
  $: cheerio.CheerioAPI
): string | null {
  const candidates = [
    $('meta[property="article:published_time"]').attr("content"),
    $('meta[name="date"]').attr("content"),
    $('meta[name="publish-date"]').attr("content"),
    $("time[datetime]").first().attr("datetime"),
    $('[itemprop="datePublished"]').attr("content"),
  ];

  for (const value of candidates) {
    if (!value) continue;

    const timestamp = Date.parse(value);

    if (!Number.isNaN(timestamp)) {
      return new Date(timestamp).toISOString();
    }
  }

  return null;
}

function extractArticleText($: cheerio.CheerioAPI): string {
  const selectors = [
    "article",
    '[itemprop="articleBody"]',
    ".entry-content",
    ".post-content",
    ".article-content",
    ".elementor-widget-theme-post-content",
    "main",
  ];

  for (const selector of selectors) {
    const element = $(selector).first();

    if (!element.length) continue;

    const text = normalizeText(element.text());

    if (text.length >= 150) {
      return text;
    }
  }

  return normalizeText($("body").text());
}

export function parseOfficialHtml(input: {
  sourceId: string;
  sourceName: string;
  countryCode: string;
  originalUrl: string;
  finalUrl: string;
  retrievedAt: string;
  html: string;
}): HtmlParserResult {
  try {
    if (!input.html?.trim()) {
      return {
        success: false,
        data: null,
        message: "HTML content is empty.",
      };
    }

    const $ = cheerio.load(input.html);

    const title = normalizeText($("title").first().text());

    const description = normalizeText(
      $('meta[name="description"]').attr("content") || ""
    );

    const publishedAt = extractPublishedDate($);
    const embeddedJson = extractEmbeddedJson($);

    const headings: string[] = [];

    $("h1, h2, h3, h4").each((_, element) => {
      const value = normalizeText($(element).text());

      if (value && !headings.includes(value)) {
        headings.push(value);
      }
    });

    const links: ParsedLink[] = [];
    const sourceHost = new URL(input.finalUrl).hostname.toLowerCase();

    $("a[href]").each((_, element) => {
      const href = $(element).attr("href");
      const text = normalizeText($(element).text());

      if (!href || !text) return;

      try {
        const resolved = new URL(href, input.finalUrl);

        if (!["http:", "https:"].includes(resolved.protocol)) {
          return;
        }

        if (!links.some(link => link.url === resolved.toString())) {
          links.push({
            text,
            url: resolved.toString(),
            isExternal: resolved.hostname.toLowerCase() !== sourceHost,
          });
        }
      } catch {
        // Ignore invalid links.
      }
    });

    // Extract the article before removing page elements.
    const articleText = extractArticleText($);

    // Remove elements that do not contribute useful source content.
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
        ".sidebar",
        ".advertisement",
        ".ads",
        ".related-posts",
        ".comments",
        ".social-share",
      ].join(",")
    ).remove();

    const pageText = normalizeText($("body").text());

    const wordCount = pageText
      ? pageText.split(/\s+/).length
      : 0;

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
        publishedAt,
        articleText,
      },
      message: "Official HTML source parsed successfully.",
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: error instanceof Error
        ? error.message
        : "Failed to parse official HTML source.",
    };
  }
}
