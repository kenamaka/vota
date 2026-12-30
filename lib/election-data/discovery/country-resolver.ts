
/**
 * VOTA Country Election Source Resolver
 *
 * Responsibilities:
 * 1. Resolve a country's official electoral authority.
 * 2. Return trusted public election-information sources.
 * 3. Provide approved domains for URL validation.
 *
 * This module does NOT:
 * - Fetch election information.
 * - Generate candidates using AI.
 * - Create database records.
 * - Assume that an election exists in a particular year.
 *
 * Election information will be fetched and verified
 * by the subsequent discovery pipeline.
 */

// ============================================
// TYPES
// ============================================

export type ElectionSourceFormat =
  | "html"
  | "api"
  | "pdf"
  | "xml";

export interface ElectionSource {
  id: string;
  name: string;
  url: string;
  format: ElectionSourceFormat;
  purpose: string;
}

export interface CountryElectionAuthority {
  countryCode: string;
  countryName: string;
  authorityName: string;
  officialWebsite: string;
  officialDomains: string[];
  sources: ElectionSource[];
}

export interface CountryResolverResult {
  success: boolean;
  countryCode: string;
  authority: CountryElectionAuthority | null;
  message: string;
}

// ============================================
// VERIFIED COUNTRY SOURCE REGISTRY
// ============================================

/**
 * Only add an authority after verifying its identity
 * and official website.
 *
 * Add additional countries here as their official
 * electoral authorities and source URLs are verified.
 */

const COUNTRY_ELECTION_SOURCES: Record<
  string,
  CountryElectionAuthority
> = {
  // ==========================================
  // NIGERIA
  // ==========================================

  NG: {
    countryCode: "NG",

    countryName: "Nigeria",

    authorityName:
      "Independent National Electoral Commission (INEC)",

    officialWebsite: "https://www.inecnigeria.org",

    officialDomains: [
      "inecnigeria.org",
      "www.inecnigeria.org",
    ],

    sources: [
      {
        id: "inec-press",

        name: "INEC Press Releases",

        url: "https://www.inecnigeria.org/press",

        format: "html",

        purpose:
          "Official election announcements, candidate publications, statutory notices and updates.",
      },

      {
        id: "inec-election-updates",

        name: "INEC General Elections",

        url:
          "https://www.inecnigeria.org/elections/2027-general-elections-update",

        format: "html",

        purpose:
          "Official candidate lists, election information and statutory publications for the 2027 general elections.",
      },

      {
        id: "inec-election-calendar",

        name: "INEC Election Calendar",

        url:
          "https://www.inecnigeria.org/elections/calendar/",

        format: "html",

        purpose:
          "Election schedules, election dates, election types, constituency information and election status.",
      },

      {
        id: "inec-2027-timetable",

        name: "INEC 2027 General Election Timetable",

        url:
          "https://www.inecnigeria.org/wp-content/uploads/2027-GENERAL-ELECTION-TIMETABLE.pdf",

        format: "pdf",

        purpose:
          "Official timetable and schedule of activities for the 2027 general elections.",
      },

      {
        id: "inec-archive",

        name: "INEC Press Archive",

        url: "https://www.inecnigeria.org/archive",

        format: "html",

        purpose:
          "Archived election notices and historical candidate publications. Historical records must not be treated as current candidates.",
      },
    ],
  },
};

// ============================================
// COUNTRY CODE NORMALIZATION
// ============================================

/**
 * Normalize an ISO 3166-1 alpha-2 country code.
 *
 * Examples:
 * NG -> NG
 * ng -> NG
 * " NG " -> NG
 */
function normalizeCountryCode(
  countryCode: string
): string {
  return countryCode.trim().toUpperCase();
}

// ============================================
// SOURCE VALIDATION
// ============================================

/**
 * Ensure configured sources belong to one of the
 * authority's approved domains.
 *
 * This is an initial registry integrity check.
 * The web fetcher must independently validate redirects.
 */
export function isTrustedElectionSource(
  authority: CountryElectionAuthority,
  sourceUrl: string
): boolean {
  try {
    const parsedUrl = new URL(sourceUrl);

    if (parsedUrl.protocol !== "https:") {
      return false;
    }

    const hostname = parsedUrl.hostname.toLowerCase();

    return authority.officialDomains.some(
      (domain) =>
        hostname === domain.toLowerCase()
    );
  } catch {
    return false;
  }
}

// ============================================
// COUNTRY SOURCE RESOLVER
// ============================================

/**
 * Resolve a country's official electoral authority.
 *
 * @param countryCode ISO 3166-1 alpha-2 code.
 *
 * @returns Country authority and trusted source list.
 */
export function resolveCountryElectionSource(
  countryCode: string
): CountryResolverResult {
  if (
    typeof countryCode !== "string" ||
    !countryCode.trim()
  ) {
    return {
      success: false,
      countryCode: "",
      authority: null,
      message: "Country code is required.",
    };
  }

  const normalizedCode =
    normalizeCountryCode(countryCode);

  if (!/^[A-Z]{2}$/.test(normalizedCode)) {
    return {
      success: false,
      countryCode: normalizedCode,
      authority: null,
      message:
        "Invalid country code. Use a two-letter ISO country code.",
    };
  }

  const authority =
    COUNTRY_ELECTION_SOURCES[normalizedCode];

  if (!authority) {
    return {
      success: false,
      countryCode: normalizedCode,
      authority: null,
      message:
        `No verified electoral authority is configured for ${normalizedCode}.`,
    };
  }

  // Validate configured source URLs.
  const trustedSources = authority.sources.filter(
    (source) =>
      isTrustedElectionSource(authority, source.url)
  );

  if (trustedSources.length === 0) {
    return {
      success: false,
      countryCode: normalizedCode,
      authority: null,
      message:
        "The configured authority has no valid trusted sources.",
    };
  }

  return {
    success: true,

    countryCode: normalizedCode,

    authority: {
      ...authority,
      sources: trustedSources,
    },

    message:
      "Electoral authority and trusted sources resolved successfully.",
  };
}

// ============================================
// GET ALL CONFIGURED COUNTRIES
// ============================================

/**
 * Returns the countries currently configured in
 * the verified source registry.
 *
 * This does NOT mean every country has an election.
 */
export function getConfiguredElectionCountries(): CountryElectionAuthority[] {
  return Object.values(COUNTRY_ELECTION_SOURCES);
}

// ============================================
// CHECK COUNTRY CONFIGURATION
// ============================================

/**
 * Check whether a country has a configured
 * electoral authority.
 */
export function isCountryConfigured(
  countryCode: string
): boolean {
  if (
    typeof countryCode !== "string" ||
    !/^[A-Z]{2}$/.test(countryCode.trim())
  ) {
    return false;
  }

  return Boolean(
    COUNTRY_ELECTION_SOURCES[
      normalizeCountryCode(countryCode)
    ]
  );
}
