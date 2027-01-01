
import {
  resolveCountryElectionSource,
  type ElectionSource,
} from "../discovery/country-resolver";

import {
  discoverElectionDocuments,
} from "../discovery/election-document-discovery";

import {
  fetchOfficialHtmlSource,
} from "@/lib/election-data/fetchers/web-fetchers";

import {
  fetchOfficialDocument,
} from "@/lib/election-data/fetchers/document-fetchers";

import {
  parseOfficialHtml,
} from "../parsers/html-parser";

import {
  parseOfficialPdf,
} from "../parsers/pdf-parser";

import {
  generateElectionData,
  type ElectionAiDocument,
} from "../ai/election-data-generator";

// ========================================
// TYPES
// ========================================

export interface ElectionDataServiceInput {
  countryCode: string;
  year: number;
}

export interface ElectionSourceReport {
  sourceId: string;
  sourceName: string;
  url: string;
  format: string;
  success: boolean;
  message: string;
}

export interface ElectionDataServiceResult {
  success: boolean;
  countryCode: string;
  countryName: string | null;
  year: number;
  sourceReports: ElectionSourceReport[];
  discoveredDocuments: number;
  fetchedDocuments: number;
  data: Awaited<
    ReturnType<typeof generateElectionData>
  >["data"];
  warnings: string[];
  message: string;
}

// ========================================
// CONFIGURATION
// ========================================

const MAX_DISCOVERED_DOCUMENTS = 10;
const MAX_AI_DOCUMENTS = 15;

// ========================================
// HELPERS
// ========================================

function getDocumentFormat(
  url: string
): "html" | "pdf" | null {
  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") {
      return null;
    }

    const pathname = parsed.pathname.toLowerCase();

    if (pathname.endsWith(".pdf")) {
      return "pdf";
    }

    if (
      pathname.endsWith(".html") ||
      pathname.endsWith(".htm") ||
      !/\.[a-z0-9]{2,8}$/i.test(pathname)
    ) {
      return "html";
    }

    return null;
  } catch {
    return null;
  }
}
function getDocumentPriority(source: ElectionSource): number {
  const text = `${source.name} ${source.url}`.toLowerCase();

  // Highest priority: actual candidate lists
  if (
    /candidate.*list|list.*candidate|final.*candidate|candidate.*final/.test(text)
  ) {
    return 1;
  }

  // Party nominations and candidate submissions
  if (
    /nomination|nominated|party.*candidate|candidate.*party/.test(text)
  ) {
    return 2;
  }

  // Constituency and electoral district information
  if (
    /constituenc|senatorial district|electoral district/.test(text)
  ) {
    return 3;
  }

  // Election timetable and calendar
  if (
    /timetable|calendar|schedule/.test(text)
  ) {
    return 4;
  }

  // General election notices
  if (
    /election|governorship|presidential|assembly/.test(text)
  ) {
    return 5;
  }

  return 6;
}
function isOfficialDomainUrl(
  url: string,
  officialDomains: string[]
): boolean {
  try {
    const parsed = new URL(url);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      (parsed.port && parsed.port !== "443")
    ) {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    return officialDomains.some((domain) => {
      const normalizedDomain = domain
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .split("/")[0];

      return (
        hostname === normalizedDomain ||
        hostname.endsWith(`.${normalizedDomain}`)
      );
    });
  } catch {
    return false;
  }
}

function createDocumentSource(
  document: {
    id: string;
    title: string;
    url: string;
    format: "html" | "pdf";
  }
): ElectionSource {
  return {
    id: document.id,
    name: document.title || "Discovered election document",
    url: document.url,
    format: document.format,
    purpose: "Discovered official election document",
  };
}

function addAiDocument(
  collection: Map<string, ElectionAiDocument>,
  document: ElectionAiDocument
): void {
  const text = document.text.trim();

  if (!text || collection.has(document.url)) {
    return;
  }

  collection.set(document.url, {
    ...document,
    text,
  });
}

// ========================================
// MAIN SERVICE
// ========================================

export async function generateCountryElectionData(
  input: ElectionDataServiceInput
): Promise<ElectionDataServiceResult> {
  const countryCode = input.countryCode
    .trim()
    .toUpperCase();

  const year = input.year;

  const sourceReports: ElectionSourceReport[] = [];
  const warnings: string[] = [];

  const aiDocumentMap = new Map<
    string,
    ElectionAiDocument
  >();

  const discoveredDocumentMap = new Map<
    string,
    ElectionSource
  >();

  let countryName: string | null = null;
  let discoveredDocuments = 0;
  let fetchedDocuments = 0;

  try {
    // ----------------------------------------
    // 1. Validate request
    // ----------------------------------------

    if (!/^[A-Z]{2}$/.test(countryCode)) {
      throw new Error(
        "A valid two-letter country code is required."
      );
    }

    if (
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 2200
    ) {
      throw new Error(
        "A valid election year is required."
      );
    }

    // ----------------------------------------
    // 2. Resolve electoral authority
    // ----------------------------------------

    const resolved =
      resolveCountryElectionSource(countryCode);

    if (!resolved.success || !resolved.authority) {
      throw new Error(
        resolved.message ||
          `No configured electoral authority exists for ${countryCode}.`
      );
    }

    const authority = resolved.authority;

    countryName = authority.countryName;

    const htmlSources = authority.sources.filter(
      (source) => source.format === "html"
    );

    const pdfSources = authority.sources.filter(
      (source) => source.format === "pdf"
    );

    if (!htmlSources.length && !pdfSources.length) {
      throw new Error(
        "No supported HTML or PDF sources are configured for this country."
      );
    }

    // ----------------------------------------
    // 3. Fetch and parse configured HTML
    // ----------------------------------------

    for (const source of htmlSources) {
      const fetched = await fetchOfficialHtmlSource(
        source,
        authority
      );

      sourceReports.push({
        sourceId: source.id,
        sourceName: source.name,
        url: source.url,
        format: source.format,
        success: fetched.success,
        message: fetched.message,
      });

      if (!fetched.success || !fetched.data) {
        warnings.push(
          `${source.name}: ${fetched.message}`
        );

        continue;
      }

      fetchedDocuments++;

      const parsed = parseOfficialHtml(fetched.data);

      if (!parsed.success || !parsed.data) {
        warnings.push(
          `${source.name}: ${parsed.message}`
        );

        continue;
      }

      addAiDocument(aiDocumentMap, {
        title: parsed.data.title || source.name,
        url: parsed.data.sourceUrl,
        text: parsed.data.pageText,
      });

      // --------------------------------------
      // 4. Discover documents on this page
      // --------------------------------------

      const discoveryResult =
        discoverElectionDocuments(
          parsed.data,
          year
        );

      if (!discoveryResult.success) {
        warnings.push(
          `${source.name}: ${discoveryResult.message}`
        );

        continue;
      }

      for (const document of discoveryResult.documents) {
        if (document.isHistorical) {
          continue;
        }

        // If the link explicitly references another
        // year, do not fetch it for this request.
        if (
          document.electionYears.length > 0 &&
          !document.electionYears.includes(year)
        ) {
          continue;
        }

        if (
          !isOfficialDomainUrl(
            document.url,
            authority.officialDomains
          )
        ) {
          continue;
        }

        const format = getDocumentFormat(document.url);

        if (!format) {
          continue;
        }

        if (
          discoveredDocumentMap.has(document.url)
        ) {
          continue;
        }

        discoveredDocumentMap.set(
          document.url,
          createDocumentSource({
            id: document.id,
            title: document.title,
            url: document.url,
            format,
          })
        );
      }
    }

    discoveredDocuments = discoveredDocumentMap.size;

    // ----------------------------------------
    // 5. Combine configured and discovered PDFs
    //    and discovered HTML documents
    // ----------------------------------------

    const documentSources = new Map<
      string,
      ElectionSource
    >();

    // Configured official PDFs have priority.
    for (const source of pdfSources) {
      documentSources.set(source.url, source);
    }

    // Add discovered documents without duplicates.
  const discoveredSources = [
  ...discoveredDocumentMap.values(),
]
  .sort((a, b) => {
    return (
      getDocumentPriority(a) -
      getDocumentPriority(b)
    );
  })
  .slice(0, MAX_DISCOVERED_DOCUMENTS);

    for (const source of discoveredSources) {
      if (!documentSources.has(source.url)) {
        documentSources.set(source.url, source);
      }
    }

    // ----------------------------------------
    // 6. Fetch discovered HTML and PDF documents
    // ----------------------------------------

    for (const source of documentSources.values()) {
      if (
        !isOfficialDomainUrl(
          source.url,
          authority.officialDomains
        )
      ) {
        warnings.push(
          `${source.name}: URL is not on an approved official domain.`
        );

        continue;
      }

      if (source.format === "html") {
        const fetched = await fetchOfficialHtmlSource(
          source,
          authority
        );

        sourceReports.push({
          sourceId: source.id,
          sourceName: source.name,
          url: source.url,
          format: source.format,
          success: fetched.success,
          message: fetched.message,
        });

        if (!fetched.success || !fetched.data) {
          warnings.push(
            `${source.name}: ${fetched.message}`
          );

          continue;
        }

        fetchedDocuments++;

        const parsed = parseOfficialHtml(fetched.data);

        if (!parsed.success || !parsed.data) {
          warnings.push(
            `${source.name}: ${parsed.message}`
          );

          continue;
        }

        addAiDocument(aiDocumentMap, {
          title: parsed.data.title || source.name,
          url: parsed.data.sourceUrl,
          text: parsed.data.articleText || parsed.data.pageText,
        });

        continue;
      }

      if (source.format === "pdf") {
        const fetched = await fetchOfficialDocument(
          source,
          authority
        );

        sourceReports.push({
          sourceId: source.id,
          sourceName: source.name,
          url: source.url,
          format: source.format,
          success: fetched.success,
          message: fetched.message,
        });

        if (!fetched.success || !fetched.data) {
          warnings.push(
            `${source.name}: ${fetched.message}`
          );

          continue;
        }

        fetchedDocuments++;

        const parsed = await parseOfficialPdf(
          fetched.data
        );

        if (!parsed.success || !parsed.data) {
          warnings.push(
            `${source.name}: ${parsed.message}`
          );

          continue;
        }

        addAiDocument(aiDocumentMap, {
          title: parsed.data.title || source.name,
          url: parsed.data.sourceUrl,
          text: parsed.data.text,
        });
      }
    }

    // ----------------------------------------
    // 7. Prepare documents for Groq
    // ----------------------------------------

    const selectedDocuments = [
      ...aiDocumentMap.values(),
    ]
      .filter(
        (document) => document.text.trim().length > 0
      )
      .slice(0, MAX_AI_DOCUMENTS);

    if (!selectedDocuments.length) {
      throw new Error(
        "No readable official electoral information was retrieved."
      );
    }

    // ----------------------------------------
    // 8. Generate structured election data
    // ----------------------------------------

    const generated = await generateElectionData({
      countryCode,
      countryName: authority.countryName,
      year,
      documents: selectedDocuments,
    });

    if (!generated.success || !generated.data) {
      throw new Error(
        generated.message ||
          "AI election data generation failed."
      );
    }

    warnings.push(
      ...generated.data.warnings
    );

    // ----------------------------------------
    // 9. Return generated data
    // ----------------------------------------

    return {
      success: true,
      countryCode,
      countryName,
      year,
      sourceReports,
      discoveredDocuments,
      fetchedDocuments,
      data: generated.data,
      warnings: [...new Set(warnings)],
      message:
        "Election information generated successfully. Review and approve the records before submitting them.",
    };
  } catch (error) {
    return {
      success: false,
      countryCode,
      countryName,
      year,
      sourceReports,
      discoveredDocuments,
      fetchedDocuments,
      data: null,
      warnings: [...new Set(warnings)],
      message:
        error instanceof Error
          ? error.message
          : "Election data generation failed.",
    };
  }
}
