
import {
  resolveCountryElectionSource,
  type CountryElectionAuthority,
} from "./country-resolver";

export interface GlobalElectionDiscoveryInput {
  year: number;
  countryCodes: string[];
}

export interface GlobalElectionSource {
  countryCode: string;
  countryName: string;
  authorityName: string;
  authority: CountryElectionAuthority;
  electionYear: number;
  sourceCount: number;
  status: "ready_for_fetch";
}

export interface UnavailableElectionSource {
  countryCode: string;
  status: "source_not_configured";
  message: string;
}

export interface GlobalElectionDiscoveryResult {
  success: boolean;
  year: number;
  totalCountriesChecked: number;
  countriesReadyForFetch: number;
  countriesUnavailable: number;
  availableSources: GlobalElectionSource[];
  unavailableSources: UnavailableElectionSource[];
  message: string;
}

/**
 * Discovers configured official electoral sources
 * across multiple countries.
 *
 * IMPORTANT:
 * This stage only identifies countries whose sources
 * are ready for fetching. It does not confirm that an
 * election exists in the requested year.
 *
 * Election confirmation will happen after fetching,
 * parsing and validating the official source content.
 */
export function discoverGlobalElectionSources(
  input: GlobalElectionDiscoveryInput
): GlobalElectionDiscoveryResult {
  const { year, countryCodes } = input;

  if (
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 2200
  ) {
    throw new Error("A valid election year is required.");
  }

  if (!Array.isArray(countryCodes)) {
    throw new Error("Country codes must be an array.");
  }

  // Normalize and remove duplicate country codes.
  const normalizedCodes = [
    ...new Set(
      countryCodes
        .filter((code) => typeof code === "string")
        .map((code) => code.trim().toUpperCase())
        .filter((code) => /^[A-Z]{2}$/.test(code))
    ),
  ];

  const availableSources: GlobalElectionSource[] = [];
  const unavailableSources: UnavailableElectionSource[] = [];

  for (const countryCode of normalizedCodes) {
    const result =
      resolveCountryElectionSource(countryCode);

    if (!result.success || !result.authority) {
      unavailableSources.push({
        countryCode,
        status: "source_not_configured",
        message: result.message,
      });

      continue;
    }

    availableSources.push({
      countryCode,
      countryName: result.authority.countryName,
      authorityName: result.authority.authorityName,
      authority: result.authority,
      electionYear: year,
      sourceCount: result.authority.sources.length,
      status: "ready_for_fetch",
    });
  }

  return {
    success: true,
    year,
    totalCountriesChecked: normalizedCodes.length,
    countriesReadyForFetch: availableSources.length,
    countriesUnavailable: unavailableSources.length,
    availableSources,
    unavailableSources,
    message:
      "Global electoral sources discovered. Election availability has not yet been confirmed.",
  };
}
