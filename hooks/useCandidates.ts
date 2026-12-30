
"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchCandidates } from "@/services/vote";
import type { Candidate } from "@/types/candidate";

interface UseCandidatesReturn {
  candidates: Candidate[];
  loading: boolean;
  refresh: () => Promise<void>;
}

export function useCandidates(
  category?: string,
  countryCode?: string,
  voterState?: string,
  constituency?: string
): UseCandidatesReturn {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCandidates = useCallback(async () => {
    if (!category || !countryCode) {
      setCandidates([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const data = await fetchCandidates(
        category,
        countryCode,
        voterState ?? "",
        constituency
      );

      setCandidates(data ?? []);
    } catch (error) {
      console.error("Unable to fetch candidates:", error);
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  }, [category, countryCode, voterState, constituency]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  return {
    candidates,
    loading,
    refresh: loadCandidates,
  };
}
