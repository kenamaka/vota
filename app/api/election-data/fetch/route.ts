
import { NextRequest, NextResponse } from "next/server";

import {
  resolveCountryElectionSource,
} from "@/lib/election-data/discovery/country-resolver";

import {
  fetchOfficialHtmlSource,
} from "@/lib/election-data/fetchers/web-fetchers";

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

    if (!countryCode) {
      return NextResponse.json(
        {
          success: false,
          message: "Country code is required.",
        },
        { status: 400 }
      );
    }

    if (!sourceId) {
      return NextResponse.json(
        {
          success: false,
          message: "Source ID is required.",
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
          message: `Source "${sourceId}" is not configured for ${countryCode}.`,
        },
        { status: 404 }
      );
    }

    const result = await fetchOfficialHtmlSource(
      source,
      resolved.authority
    );

    if (!result.success || !result.data) {
      return NextResponse.json(
        {
          success: false,
          countryCode,
          sourceId,
          message: result.message,
        },
        { status: 502 }
      );
    }

    // Return metadata and a short preview rather than
    // sending the entire HTML document to the browser.
    return NextResponse.json({
      success: true,
      countryCode,
      source: {
        id: result.data.sourceId,
        name: result.data.sourceName,
        originalUrl: result.data.originalUrl,
        finalUrl: result.data.finalUrl,
        httpStatus: result.data.httpStatus,
        contentType: result.data.contentType,
        retrievedAt: result.data.retrievedAt,
        sizeBytes: result.data.sizeBytes,
      },
      preview: result.data.html.slice(0, 1500),
      message: "Official HTML source fetched successfully.",
    });
  } catch (error) {
    console.error("Election source fetch error:", error);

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
