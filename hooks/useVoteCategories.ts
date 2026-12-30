
"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export function useVotedCategories(
  fingerprintId: string,
  deviceId: string,
  voteToken: string | null,
  countryCode: string
) {
  const [votedCategories, setVotedCategories] =
    useState<string[]>([]);

  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!fingerprintId || !deviceId || !countryCode) {
      setVotedCategories([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const conditions = [
      `fingerprint_id.eq.${fingerprintId}`,
      `device_id.eq.${deviceId}`,
    ];

    if (voteToken) {
      conditions.push(`vote_token.eq.${voteToken}`);
    }

    const { data, error } = await supabase
      .from("votes")
      .select("category")
      .eq("country_code", countryCode.toUpperCase())
      .or(conditions.join(","));

    if (error) {
      console.error("Unable to load voted categories:", error);
      setVotedCategories([]);
      setLoading(false);
      return;
    }

    const unique = Array.from(
      new Set(data?.map((vote) => vote.category))
    );

    setVotedCategories(unique);
    setLoading(false);
  }, [
    fingerprintId,
    deviceId,
    voteToken,
    countryCode,
  ]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    votedCategories,
    loading,
    refresh: load,
  };
}
