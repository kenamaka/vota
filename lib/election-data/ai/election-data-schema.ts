
import { z } from "zod";

export const electionScopeSchema = z.enum([
  "national",
  "state",
  "local",
  "constituency",
  "unknown",
]);

export const electionCategorySchema = z.enum([
  "president",
  "governor",
  "senate",
  "house_of_representatives",
  "state_house_of_assembly",
  "mayor",
  "local_government",
  "other",
]);

export const electionStatusSchema = z.enum([
  "confirmed",
  "unclear",
]);

export const candidateSchema = z.object({
  name: z.string().min(2),
  partyName: z.string().nullable(),
  category: electionCategorySchema,
  scope: electionScopeSchema,
  candidateState: z.string().nullable(),
  constituency: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  evidenceSnippet: z.string().min(10),
  sourceUrl: z.string().url(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const electionSchema = z.object({
  name: z.string().min(3),
  countryCode: z.string().length(2),
  year: z.number().int().min(1900).max(2200).nullable(),
  scope: electionScopeSchema,
  status: electionStatusSchema,
  electionDate: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  categories: z.array(electionCategorySchema),
  evidenceSnippet: z.string().min(10),
  sourceUrl: z.string().url(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const electionExtractionSchema = z.object({
  countryCode: z.string().length(2),
  requestedYear: z.number().int().min(1900).max(2200),
  elections: z.array(electionSchema),
  candidates: z.array(candidateSchema),
  warnings: z.array(z.string()),
});

export type GeneratedElection = z.infer<
  typeof electionSchema
>;

export type GeneratedCandidate = z.infer<
  typeof candidateSchema
>;

export type ElectionExtraction = z.infer<
  typeof electionExtractionSchema
>;
