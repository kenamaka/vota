
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const forwarded = req.headers.get("x-forwarded-for");

    const ip =
      forwarded?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip");

    // Use the provider's automatic IP detection
    // when no usable public IP is available.
    const url =
      ip && ip !== "unknown"
        ? `https://ipwho.is/${encodeURIComponent(ip)}`
        : "https://ipwho.is/";

    const response = await fetch(url, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Location provider unavailable");
    }

    const data = await response.json();

    if (!data.success) {
      // Reserved/private IP: retry using provider auto-detection.
      if (data.message === "Reserved range" && ip) {
        const fallback = await fetch("https://ipwho.is/", {
          cache: "no-store",
        });

        const fallbackData = await fallback.json();

        if (!fallbackData.success) {
          throw new Error("Automatic location detection failed");
        }

        return NextResponse.json({
          success: true,
          location: {
            country: fallbackData.country,
            countryCode: fallbackData.country_code,
            region: fallbackData.region,
            city: fallbackData.city,
            timezone: fallbackData.timezone?.id,
          },
        });
      }

      throw new Error(data.message || "Location lookup failed");
    }

    return NextResponse.json({
      success: true,
      location: {
        country: data.country,
        countryCode: data.country_code,
        region: data.region,
        city: data.city,
        timezone: data.timezone?.id,
      },
    });
  } catch (error) {
    console.error("Location detection error:", error);

    return NextResponse.json(
      {
        success: false,
        location: null,
        message: "Unable to detect location",
      },
      { status: 503 }
    );
  }
}
