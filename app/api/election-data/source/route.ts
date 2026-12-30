
import { NextResponse } from "next/server";

import {
  resolveCountryElectionSource,
} from "@/lib/election-data/discovery/country-resolver";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const countryCode = searchParams.get("country");

  if (!countryCode) {
    return NextResponse.json(
      {
        success: false,
        message: "Country code is required.",
      },
      { status: 400 }
    );
  }

  const result =
    resolveCountryElectionSource(countryCode);

  return NextResponse.json(result, {
    status: result.success ? 200 : 404,
  });
}
