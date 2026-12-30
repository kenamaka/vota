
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

    return NextResponse.json({
      success: true,
      countryCode,
      source: {
        id: parsed.data.sourceId,
        name: parsed.data.sourceName,
        url: parsed.data.sourceUrl,
        finalUrl: parsed.data.finalUrl,
        retrievedAt: parsed.data.retrievedAt,
      },
      result: {
        title: parsed.data.title,
        description: parsed.data.description,
        headings: parsed.data.headings,
        wordCount: parsed.data.wordCount,
        pageTextPreview:
          parsed.data.pageText.slice(0, 5000),
        totalLinks: parsed.data.links.length,
        links: parsed.data.links.slice(0, 30),
        embeddedJsonCount:
          parsed.data.embeddedJson.length,
        embeddedJsonTypes:
          parsed.data.embeddedJson.map((item) => {
            if (
              item &&
              typeof item === "object" &&
              "type" in item
            ) {
              return item.type;
            }

            return "application/json";
          }),
      },
      message:
        "Official source fetched and parsed successfully.",
    });
  } catch (error) {
    console.error(
      "Election source parsing error:",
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
