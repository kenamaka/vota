"use client";

import { useRouter } from "next/navigation";

import SplashScreen from "@/src/components/vote/SplashScreen";
import { useLocation } from "@/hooks/useLocation";

export default function VotePage() {
  const router = useRouter();

  const { location, loading, error } = useLocation();

  // Wait for location detection
  if (loading || !location) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0F0E0B] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-[#F5B731]" />

          <p className="text-sm font-semibold tracking-wide text-white/70">
            Detecting your location...
          </p>

          {error && (
            <p className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <SplashScreen
      city={location.city}
      country={location.country}
      localElection={null}
      availableElections={[]}
      onStart={(election) => {
        router.push(
          `/categories?country=${encodeURIComponent(
            election.countryCode
          )}&election=${encodeURIComponent(
            election.electionId
          )}`
        );
      }}
    />
  );
}