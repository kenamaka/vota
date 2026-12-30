"use client";

import { useEffect } from "react";
import { useLocationStore } from "@/src/store/location-store";

const LOCATION_CACHE_DURATION = 24 * 60 * 60 * 1000;

export function useLocation() {
  const {
    location,
    loading,
    error,
    lastUpdated,
    hydrated,
    setLocation,
    setLoading,
    setError,
  } = useLocationStore();

  // Restore persisted location once when the hook mounts.
  useEffect(() => {
    useLocationStore.persist.rehydrate();
  }, []);

  // Detect location only after hydration has completed.
  useEffect(() => {
    if (!hydrated) return;

    const isFresh =
      location !== null &&
      lastUpdated !== null &&
      Date.now() - lastUpdated < LOCATION_CACHE_DURATION;

    if (isFresh) return;

    let cancelled = false;

    async function detectLocation() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/location", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to detect your location");
        }

        const result = await response.json();

        if (!result.success || !result.location) {
          throw new Error("Location information unavailable");
        }

        if (!cancelled) {
          setLocation(result.location);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Location detection failed"
          );
        }
      }
    }

    detectLocation();

    return () => {
      cancelled = true;
    };
  }, [
    hydrated,
    location,
    lastUpdated,
    setLocation,
    setLoading,
    setError,
  ]);

  return {
    location,
    loading,
    error,
    hydrated,
  };
}