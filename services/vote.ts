
import { supabase } from "@/lib/supabase";

// ========================================
// FETCH CANDIDATES
// ========================================

export async function fetchCandidates(
  category: string,
  countryCode: string,
  voterState: string,
  constituency?: string
) {
  const country = countryCode.toUpperCase();
  const state = voterState.trim();

  // Fetch national candidates
  const nationalRequest = supabase
    .from("candidates")
    .select("*")
    .eq("category", category)
    .eq("country_code", country)
    .eq("scope", "national");

  const { data: national, error: nationalError } =
    await nationalRequest;

  if (nationalError) throw nationalError;

  let stateCandidates: typeof national = [];
  let constituencyCandidates: typeof national = [];

  // Fetch candidates belonging to the visitor's state
  if (state) {
    const { data, error } = await supabase
      .from("candidates")
      .select("*")
      .eq("category", category)
      .eq("country_code", country)
      .eq("scope", "state")
      .eq("candidate_state", state);

    if (error) throw error;

    stateCandidates = data ?? [];
  }

  // Fetch constituency candidates only when constituency is known
  if (state && constituency?.trim()) {
    const { data, error } = await supabase
      .from("candidates")
      .select("*")
      .eq("category", category)
      .eq("country_code", country)
      .eq("scope", "constituency")
      .eq("candidate_state", state)
      .eq("constituency", constituency.trim());

    if (error) throw error;

    constituencyCandidates = data ?? [];
  }

  // Combine results and remove duplicate candidate records
  const combined = [
    ...(national ?? []),
    ...stateCandidates,
    ...constituencyCandidates,
  ];

  const uniqueCandidates = Array.from(
    new Map(combined.map((candidate) => [
      candidate.id,
      candidate,
    ])).values()
  );

  return uniqueCandidates.sort(
    (a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0)
  );
}


// ========================================
// GENERATE / GET VOTE TOKEN
// ========================================

export function getVoteToken() {
  const existingToken = localStorage.getItem("vote_token");

  if (existingToken) {
    return existingToken;
  }

  const newToken = crypto.randomUUID();

  localStorage.setItem("vote_token", newToken);

  return newToken;
}

// ========================================
// CHECK IF USER HAS VOTED
// ========================================

export async function hasUserVoted(
  fingerprintId: string,
  deviceId: string,
  category: string,
  countryCode: string
) {
  const voteToken = localStorage.getItem("vote_token");

  const conditions = [
    `fingerprint_id.eq.${fingerprintId}`,
    `device_id.eq.${deviceId}`,
  ];

  if (voteToken) {
    conditions.push(`vote_token.eq.${voteToken}`);
  }

  const { data, error } = await supabase
    .from("votes")
    .select("id")
    .eq("category", category)
    .eq("country_code", countryCode.toUpperCase())
    .or(conditions.join(","))
    .limit(1);

  if (error) throw error;

  return data && data.length > 0;
}

// ========================================
// GET USER IP
// ========================================

export async function getUserIp() {
  const response = await fetch("/api/ip");

  if (!response.ok) {
    throw new Error("Unable to retrieve IP address");
  }

  const data = await response.json();

  return data.ip;
}

// ========================================
// CAST VOTE
// ========================================

export async function castVote(
  candidateId: string,
  category: string,
  fingerprintId: string,
  deviceId: string,
  voterState: string
) {
  const ipAddress = await getUserIp();

  const voteToken = getVoteToken();

  const { data, error } = await supabase.rpc(
    "cast_vote",
    {
      p_candidate_id: candidateId,
      p_category: category,
      p_fingerprint_id: fingerprintId,
      p_device_id: deviceId,
      p_ip_address: ipAddress,
      p_vote_token: voteToken,
      p_voter_state: voterState,
    }
  );

  if (error) throw error;

  return data;
}
