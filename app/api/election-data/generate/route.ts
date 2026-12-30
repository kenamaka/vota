
import { NextResponse } from "next/server";

import {
  generateCountryElectionData,
} from "@/lib/election-data/services/election-data-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          stage: "request_validation",
          message: "Request body must contain valid JSON.",
        },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        {
          success: false,
          stage: "request_validation",
          message: "A valid JSON request body is required.",
        },
        { status: 400 }
      );
    }

    const { countryCode, year } = body as {
      countryCode?: unknown;
      year?: unknown;
    };

    if (
      typeof countryCode !== "string" ||
      !/^[A-Za-z]{2}$/.test(countryCode.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          stage: "request_validation",
          message: "A valid two-letter country code is required.",
        },
        { status: 400 }
      );
    }

    if (
      typeof year !== "number" ||
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 2200
    ) {
      return NextResponse.json(
        {
          success: false,
          stage: "request_validation",
          message: "A valid election year is required.",
        },
        { status: 400 }
      );
    }

    const normalizedCountryCode =
      countryCode.trim().toUpperCase();

    console.info("[VOTA] Election generation started", {
      countryCode: normalizedCountryCode,
      year,
    });

    const result = await generateCountryElectionData({
      countryCode: normalizedCountryCode,
      year,
    });

    const durationMs = Date.now() - startedAt;

    console.info("[VOTA] Election generation completed", {
      countryCode: normalizedCountryCode,
      year,
      success: result.success,
      durationMs,
    });

    return NextResponse.json(
      {
        ...result,
        diagnostics: {
          countryCode: normalizedCountryCode,
          year,
          durationMs,
          generatedAt: new Date().toISOString(),
        },
      },
      {
        status: result.success ? 200 : 422,
      }
    );
  } catch (error) {
    const durationMs = Date.now() - startedAt;

    console.error("[VOTA] Election generation failed:", error);

    return NextResponse.json(
      {
        success: false,
        stage: "generation",
        message:
          error instanceof Error
            ? error.message
            : "An unexpected election data generation error occurred.",
        diagnostics: {
          durationMs,
          generatedAt: new Date().toISOString(),
        },
      },
      { status: 500 }
    );
  }
}
