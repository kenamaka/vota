
import type {
  ParsedHtmlData,
  ParsedLink,
} from "../parsers/html-parser";

// ========================================
// TYPES
// ========================================

export type ElectionDocumentType =
  | "candidate_list"
  | "party_nomination"
  | "election_timetable"
  | "election_calendar"
  | "notice_of_poll"
  | "election_notice"
  | "constituency_information"
  | "election_results"
  | "general_election_information"
  | "other";

export type ElectionCategory =
  | "president"
  | "governor"
  | "senate"
  | "house_of_representatives"
  | "state_house_of_assembly"
  | "mayor"
  | "local_government"
  | "other";

export interface DiscoveredElectionDocument {
  id: string;
  countryCode: string;
  title: string;
  url: string;
  documentType: ElectionDocumentType;
  categories: ElectionCategory[];
  electionYears: number[];
  publicationDate: string | null;
  isHistorical: boolean;
  sourcePage: string;
  confidence: "high" | "medium" | "low";
  reasons: string[];
}

export interface ElectionDocumentDiscoveryResult {
  success: boolean;
  countryCode: string;
  totalLinksExamined: number;
  relevantDocumentsFound: number;
  documents: DiscoveredElectionDocument[];
  message: string;
}

// ========================================
// CONFIGURATION
// ========================================

const CURRENT_YEAR = new Date().getFullYear();

const ELECTION_KEYWORDS = [
  "election",
  "electoral",
  "candidate",
  "candidates",
  "nomination",
  "nominations",
  "nominated",
  "poll",
  "polling",
  "governorship",
  "presidential",
  "senatorial",
  "constituency",
  "constituencies",
  "assembly",
  "timetable",
  "calendar",
  "ballot",
  "results",
  "notice of poll",
  "political party",
  "party list",
  "voter registration",
];

const CATEGORY_KEYWORDS: Record<
  Exclude<ElectionCategory, "other">,
  string[]
> = {
  president: [
    "presidential election",
    "presidential candidate",
    "president election",
  ],

  governor: [
    "governorship election",
    "governor election",
    "governorship candidate",
  ],

  senate: [
    "senatorial election",
    "senatorial candidate",
    "senate election",
  ],

  house_of_representatives: [
    "house of representatives election",
    "house of representatives candidate",
    "federal constituency",
  ],

  state_house_of_assembly: [
    "state house of assembly election",
    "state house of assembly candidate",
    "state assembly election",
  ],

  mayor: [
    "mayoral election",
    "mayor election",
    "mayoral candidate",
  ],

  local_government: [
    "local government election",
    "local council election",
    "local government candidate",
  ],
};

// ========================================
// TEXT HELPERS
// ========================================

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^\w\s/.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsAny(
  text: string,
  keywords: string[]
): boolean {
  return keywords.some((keyword) =>
    text.includes(normalizeText(keyword))
  );
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

// ========================================
// YEAR EXTRACTION
// ========================================

function extractElectionYears(text: string): number[] {
  const matches = text.match(/\b(?:19|20|21)\d{2}\b/g);

  if (!matches) return [];

  return unique(
    matches
      .map(Number)
      .filter((year) => year >= 1900 && year <= 2200)
  ).sort((a, b) => a - b);
}

// ========================================
// DATE EXTRACTION
// ========================================

function extractPublicationDate(
  text: string
): string | null {
  const patterns = [
    /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/i,

    /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/i,

    /\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);

    if (!match) continue;

    const parsed = new Date(match[0]);

    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  return null;
}

// ========================================
// DOCUMENT TYPE CLASSIFICATION
// ========================================

function classifyDocumentType(
  text: string,
  url: string
): ElectionDocumentType {
  const value = normalizeText(`${text} ${url}`);

  if (
    containsAny(value, [
      "final list of candidates",
      "updated list of candidates",
      "list of nominated candidates",
      "list of candidates",
      "candidate list",
      "candidates list",
      "final candidate publication",
      "approved candidates",
      "nomination list",
    ])
  ) {
    return "candidate_list";
  }

  if (
    containsAny(value, [
      "party nomination",
      "political party nomination",
      "party primaries",
      "party primary",
      "nomination by political parties",
      "party candidate submission",
    ])
  ) {
    return "party_nomination";
  }

  if (
    containsAny(value, [
      "election timetable",
      "schedule of activities",
      "election schedule",
      "electoral timetable",
    ])
  ) {
    return "election_timetable";
  }

  if (
    containsAny(value, [
      "election calendar",
      "electoral calendar",
    ])
  ) {
    return "election_calendar";
  }

  if (
    containsAny(value, [
      "notice of poll",
      "notice of polling",
    ])
  ) {
    return "notice_of_poll";
  }

  if (
    containsAny(value, [
      "constituency information",
      "constituency list",
      "electoral district",
      "constituency boundaries",
    ])
  ) {
    return "constituency_information";
  }

  if (
    containsAny(value, [
      "election results",
      "results of election",
      "final election results",
    ])
  ) {
    return "election_results";
  }

  if (
    containsAny(value, [
      "election notice",
      "electoral notice",
      "general election notice",
    ])
  ) {
    return "election_notice";
  }

  if (
    containsAny(value, [
      "general election",
      "elections update",
      "election information",
      "electoral information",
    ])
  ) {
    return "general_election_information";
  }

  return "other";
}

// ========================================
// CATEGORY CLASSIFICATION
// ========================================

function classifyCategories(
  text: string
): ElectionCategory[] {
  const categories: ElectionCategory[] = [];

  for (const [category, keywords] of Object.entries(
    CATEGORY_KEYWORDS
  )) {
    if (containsAny(text, keywords)) {
      categories.push(category as ElectionCategory);
    }
  }

  return categories;
}

// ========================================
// CONFIDENCE
// ========================================

function calculateConfidence(
  text: string,
  documentType: ElectionDocumentType
): "high" | "medium" | "low" {
  if (
    documentType === "candidate_list" ||
    documentType === "election_timetable" ||
    documentType === "election_calendar" ||
    documentType === "notice_of_poll"
  ) {
    return "high";
  }

  if (
    documentType === "party_nomination" ||
    documentType === "election_notice" ||
    documentType === "election_results" ||
    documentType === "constituency_information"
  ) {
    return "medium";
  }

  if (
    containsAny(text, [
      "election",
      "electoral",
      "candidate",
      "nomination",
    ])
  ) {
    return "medium";
  }

  return "low";
}

// ========================================
// HISTORICAL CHECK
// ========================================

function isHistoricalDocument(
  electionYears: number[],
  requestedYear?: number
): boolean {
  if (electionYears.length === 0) {
    return false;
  }

  if (requestedYear !== undefined) {
    return electionYears.every(
      (year) => year < requestedYear
    );
  }

  return electionYears.every(
    (year) => year < CURRENT_YEAR
  );
}

// ========================================
// DOCUMENT DISCOVERY
// ========================================

export function discoverElectionDocuments(
  parsedPage: ParsedHtmlData,
  requestedYear?: number
): ElectionDocumentDiscoveryResult {
  try {
    const documents: DiscoveredElectionDocument[] = [];

    const sourcePage = parsedPage.finalUrl;
    const links: ParsedLink[] = parsedPage.links;

    const examinedUrls = new Set<string>();

    for (const link of links) {
      const title = link.text.trim();
      const url = link.url.trim();

      if (!url) continue;

      // Only discover normal HTTP(S) document links.
      let parsedUrl: URL;

      try {
        parsedUrl = new URL(url);
      } catch {
        continue;
      }

      if (
        parsedUrl.protocol !== "https:" &&
        parsedUrl.protocol !== "http:"
      ) {
        continue;
      }

      const normalizedUrl = parsedUrl.toString();

      if (examinedUrls.has(normalizedUrl)) {
        continue;
      }

      examinedUrls.add(normalizedUrl);

      const combinedText = normalizeText(
        `${title} ${normalizedUrl}`
      );

      if (!containsAny(combinedText, ELECTION_KEYWORDS)) {
        continue;
      }

      const documentType = classifyDocumentType(
        combinedText,
        normalizedUrl
      );

      const categories = classifyCategories(combinedText);

      const electionYears = extractElectionYears(
        combinedText
      );

      const publicationDate = extractPublicationDate(title);

      const confidence = calculateConfidence(
        combinedText,
        documentType
      );

      const reasons: string[] = [];

      if (
        containsAny(combinedText, [
          "candidate",
          "candidates",
          "nominated",
        ])
      ) {
        reasons.push(
          "Link title or URL references candidate information."
        );
      }

      if (
        containsAny(combinedText, [
          "nomination",
          "nominations",
          "party primaries",
        ])
      ) {
        reasons.push(
          "Link references party nomination or candidate selection."
        );
      }

      if (
        containsAny(combinedText, [
          "election",
          "electoral",
        ])
      ) {
        reasons.push(
          "Link references electoral information."
        );
      }

      if (electionYears.length > 0) {
        reasons.push(
          `Year references found: ${electionYears.join(", ")}.`
        );
      }

      if (link.isExternal) {
        reasons.push(
          "External link: verify the destination against the country's approved official domains before fetching."
        );
      }

      if (categories.length === 0) {
        reasons.push(
          "No specific election category could be established from the link."
        );
      }

      if (electionYears.length === 0) {
        reasons.push(
          "No election year could be established from the link."
        );
      }

      documents.push({
        id: `${parsedPage.countryCode}-${documents.length + 1}`,

        countryCode: parsedPage.countryCode,

        title: title || normalizedUrl,

        url: normalizedUrl,

        documentType,

        categories,

        electionYears,

        publicationDate,

        isHistorical: isHistoricalDocument(
          electionYears,
          requestedYear
        ),

        sourcePage,

        confidence,

        reasons,
      });
    }

    return {
      success: true,

      countryCode: parsedPage.countryCode,

      totalLinksExamined: links.length,

      relevantDocumentsFound: documents.length,

      documents,

      message:
        documents.length > 0
          ? "Election-related documents discovered successfully."
          : "No election-related documents were found on this page.",
    };
  } catch (error) {
    return {
      success: false,

      countryCode: parsedPage.countryCode,

      totalLinksExamined: parsedPage.links.length,

      relevantDocumentsFound: 0,

      documents: [],

      message:
        error instanceof Error
          ? error.message
          : "Election document discovery failed.",
    };
  }
}


// import type {
//   ParsedHtmlData,
//   ParsedLink,
// } from "../parsers/html-parser";

// export type ElectionDocumentType =
//   | "candidate_list"
//   | "election_timetable"
//   | "election_calendar"
//   | "notice_of_poll"
//   | "election_notice"
//   | "constituency_information"
//   | "election_results"
//   | "general_election_information"
//   | "other";

// export type ElectionCategory =
//   | "president"
//   | "governor"
//   | "senate"
//   | "house_of_representatives"
//   | "state_house_of_assembly"
//   | "mayor"
//   | "local_government"
//   | "other";

// export interface DiscoveredElectionDocument {
//   id: string;
//   countryCode: string;
//   title: string;
//   url: string;
//   documentType: ElectionDocumentType;
//   categories: ElectionCategory[];
//   electionYears: number[];
//   sourcePage: string;
//   isExternal: boolean;
//   confidence: number;
//   reasons: string[];
// }

// const ELECTION_KEYWORDS = [
//   "election",
//   "electoral",
//   "candidate",
//   "nomination",
//   "nominees",
//   "presidential",
//   "president",
//   "governor",
//   "senatorial",
//   "senate",
//   "parliamentary",
//   "constituency",
//   "polling unit",
//   "polling station",
//   "notice of poll",
//   "timetable",
//   "election calendar",
//   "results",
// ];

// function normalize(value: string): string {
//   return value.toLowerCase().replace(/\s+/g, " ").trim();
// }

// function extractYears(value: string): number[] {
//   const matches = value.match(/\b20\d{2}\b/g) || [];

//   return [...new Set(
//     matches
//       .map(Number)
//       .filter((year) => year >= 1900 && year <= 2200)
//   )];
// }

// function classifyDocument(
//   value: string
// ): ElectionDocumentType {
//   const text = normalize(value);

//   if (
//     /candidate|nominee|nomination/.test(text)
//   ) {
//     return "candidate_list";
//   }

//   if (
//     /timetable|schedule of activities/.test(text)
//   ) {
//     return "election_timetable";
//   }

//   if (
//     /election calendar|calendar of elections/.test(text)
//   ) {
//     return "election_calendar";
//   }

//   if (/notice of poll/.test(text)) {
//     return "notice_of_poll";
//   }

//   if (
//     /election notice|notice of election/.test(text)
//   ) {
//     return "election_notice";
//   }

//   if (
//     /constituency|electoral district/.test(text)
//   ) {
//     return "constituency_information";
//   }

//   if (
//     /election results|results of election/.test(text)
//   ) {
//     return "election_results";
//   }

//   if (
//     /general election|electoral information|election information/.test(text)
//   ) {
//     return "general_election_information";
//   }

//   return "other";
// }

// function detectCategories(
//   value: string
// ): ElectionCategory[] {
//   const text = normalize(value);
//   const categories: ElectionCategory[] = [];

//   if (/presidential|president/.test(text)) {
//     categories.push("president");
//   }

//   if (/governor|gubernatorial/.test(text)) {
//     categories.push("governor");
//   }

//   if (/senate|senatorial/.test(text)) {
//     categories.push("senate");
//   }

//   if (/house of representatives/.test(text)) {
//     categories.push("house_of_representatives");
//   }

//   if (/state house of assembly/.test(text)) {
//     categories.push("state_house_of_assembly");
//   }

//   if (/mayor|mayoral/.test(text)) {
//     categories.push("mayor");
//   }

//   if (/local government|local council/.test(text)) {
//     categories.push("local_government");
//   }

//   return categories;
// }

// function isElectionRelated(value: string): boolean {
//   const text = normalize(value);

//   return ELECTION_KEYWORDS.some((keyword) =>
//     text.includes(keyword)
//   );
// }

// function discoverFromLink(
//   link: ParsedLink,
//   page: ParsedHtmlData,
//   index: number
// ): DiscoveredElectionDocument | null {
//   const combined = `${link.text} ${link.url}`;

//   if (!isElectionRelated(combined)) {
//     return null;
//   }

//   const reasons: string[] = [];

//   if (isElectionRelated(link.text)) {
//     reasons.push("Election-related wording in link text.");
//   }

//   if (isElectionRelated(link.url)) {
//     reasons.push("Election-related wording in URL.");
//   }

//   const years = extractYears(combined);

//   if (years.length) {
//     reasons.push("Election year detected in link text or URL.");
//   }

//   const documentType = classifyDocument(combined);

//   const categories = detectCategories(combined);

//   const confidence = Math.min(
//     0.95,
//     0.45 +
//       (reasons.length * 0.12) +
//       (years.length ? 0.10 : 0) +
//       (documentType !== "other" ? 0.10 : 0)
//   );

//   return {
//     id: `${page.sourceId}-document-${index}`,
//     countryCode: page.countryCode,
//     title: link.text || link.url,
//     url: link.url,
//     documentType,
//     categories,
//     electionYears: years,
//     sourcePage: page.finalUrl,
//     isExternal: link.isExternal,
//     confidence,
//     reasons,
//   };
// }

// export function discoverElectionDocuments(
//   page: ParsedHtmlData
// ): DiscoveredElectionDocument[] {
//   const documents = page.links
//     .map((link, index) =>
//       discoverFromLink(link, page, index)
//     )
//     .filter(
//       (document): document is DiscoveredElectionDocument =>
//         document !== null
//     );

//   const unique = new Map<string, DiscoveredElectionDocument>();

//   for (const document of documents) {
//     unique.set(document.url, document);
//   }

//   return [...unique.values()].sort(
//     (a, b) => b.confidence - a.confidence
//   );
// }
