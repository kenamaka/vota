
import { NextRequest, NextResponse } from "next/server";

import {
  resolveCountryElectionSource,
} from "@/lib/election-data/discovery/country-resolver";

import {
  fetchOfficialHtmlSource,
} from "@/lib/election-data/fetchers/web-fetchers";

import {
  parseOfficialHtml,
} from "@/lib/election-data/parsers/html-parser";

import {
  discoverElectionDocuments,
} from "@/lib/election-data/discovery/election-document-discovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const countryCode = (
      searchParams.get("country") || ""
    ).trim().toUpperCase();

    const sourceId = (
      searchParams.get("source") || ""
    ).trim();

    if (!countryCode || !sourceId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Country code and source ID are required.",
        },
        { status: 400 }
      );
    }

    const resolved =
      resolveCountryElectionSource(countryCode);

    if (!resolved.success || !resolved.authority) {
      return NextResponse.json(
        {
          success: false,
          message: resolved.message,
        },
        { status: 404 }
      );
    }

    const source = resolved.authority.sources.find(
      (item) => item.id === sourceId
    );

    if (!source) {
      return NextResponse.json(
        {
          success: false,
          message:
            `Source "${sourceId}" is not configured for ${countryCode}.`,
        },
        { status: 404 }
      );
    }

    const fetched = await fetchOfficialHtmlSource(
      source,
      resolved.authority
    );

    if (!fetched.success || !fetched.data) {
      return NextResponse.json(
        {
          success: false,
          stage: "fetch",
          message: fetched.message,
        },
        { status: 502 }
      );
    }

    const parsed = parseOfficialHtml(
      fetched.data
    );

    if (!parsed.success || !parsed.data) {
      return NextResponse.json(
        {
          success: false,
          stage: "parse",
          message: parsed.message,
        },
        { status: 422 }
      );
    }

    const discovery =
      discoverElectionDocuments(parsed.data);

    if (!discovery.success) {
      return NextResponse.json(
        {
          success: false,
          stage: "discovery",
          message: discovery.message,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,

      countryCode,

      source: {
        id: source.id,
        name: source.name,
        url: fetched.data.finalUrl,
        retrievedAt: fetched.data.retrievedAt,
      },

      discovery,

      message:
        "Official election documents discovered successfully.",
    });
  } catch (error) {
    console.error(
      "Election document discovery error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unexpected server error.",
      },
      { status: 500 }
    );
  }
}
