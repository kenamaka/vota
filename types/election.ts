
export interface Election {
  id: string;
  country: string;
  countryCode: string;
  name: string;
  level: "national" | "state";
  region?: string | null;
  regionCode?: string | null;
  year: number;
}

export interface ElectionCategory {
  id: string;
  electionId: string;
  name: string;
  level: "national" | "state" | "constituency";
  candidateCount: number;
}
