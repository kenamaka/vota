
import { NextResponse } from "next/server";

import {
  discoverGlobalElectionSources,
} from "@/lib/election-data/discovery/global-election-discovery";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const yearParam = searchParams.get("year");

    const countryCodes = searchParams.getAll("countries");

    if (!yearParam) {
      return NextResponse.json(
        {
          success: false,
          message: "Election year is required.",
        },
        { status: 400 }
      );
    }

    if (countryCodes.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "At least one country code is required.",
        },
        { status: 400 }
      );
    }

    const year = Number(yearParam);

    const result = discoverGlobalElectionSources({
      year,
      countryCodes,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Global election discovery error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Global election discovery failed.",
      },
      { status: 500 }
    );
  }
}
