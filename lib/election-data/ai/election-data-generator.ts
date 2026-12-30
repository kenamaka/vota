
import { groq, GROQ_MODEL } from "@/lib/ai/groq";

import {
  electionExtractionSchema,
  type ElectionExtraction,
} from "./election-data-schema";

import { buildElectionExtractionPrompt } from "@/lib/election-data/ai/election-extraction-prompt";

export interface ElectionAiDocument {
  title: string;
  url: string;
  text: string;
}

export interface ElectionDataGeneratorInput {
  countryCode: string;
  countryName: string;
  year: number;
  documents: ElectionAiDocument[];
}

export interface ElectionDataGeneratorResult {
  success: boolean;
  data: ElectionExtraction | null;
  message: string;
  rejectedRecords: number;
}

const MAX_DOCUMENTS = 15;
const MAX_TEXT_PER_DOCUMENT = 30_000;
const MAX_TOTAL_TEXT = 100_000;

function normalizeEvidence(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[“”‘’]/g, "'")
    .trim();
}

function hasExactEvidence(
  evidence: string,
  sourceText: string
): boolean {
  const normalizedEvidence = normalizeEvidence(evidence);
  const normalizedSource = normalizeEvidence(sourceText);

  return (
    normalizedEvidence.length >= 10 &&
    normalizedSource.includes(normalizedEvidence)
  );
}

function cleanDocumentText(
  documents: ElectionAiDocument[]
): ElectionAiDocument[] {
  let remainingCharacters = MAX_TOTAL_TEXT;

  return documents
    .slice(0, MAX_DOCUMENTS)
    .map((document) => {
      const allowedLength = Math.min(
        MAX_TEXT_PER_DOCUMENT,
        remainingCharacters
      );

      const text = document.text.slice(0, allowedLength);

      remainingCharacters -= text.length;

      return {
        ...document,
        text,
      };
    })
    .filter((document) => document.text.trim().length > 0);
}

function validateSourceUrl(
  sourceUrl: string,
  documents: ElectionAiDocument[]
): ElectionAiDocument | undefined {
  return documents.find(
    (document) => document.url === sourceUrl
  );
}

function validateExtraction(
  extraction: ElectionExtraction,
  input: ElectionDataGeneratorInput,
  documents: ElectionAiDocument[]
): {
  data: ElectionExtraction;
  rejectedRecords: number;
} {
  let rejectedRecords = 0;

  const elections = extraction.elections.filter(
    (election) => {
      const source = validateSourceUrl(
        election.sourceUrl,
        documents
      );

      const valid =
        election.countryCode === input.countryCode &&
        election.year === input.year &&
        source !== undefined &&
        hasExactEvidence(
          election.evidenceSnippet,
          source.text
        );

      if (!valid) rejectedRecords++;

      return valid;
    }
  );

  const candidates = extraction.candidates.filter(
    (candidate) => {
      const source = validateSourceUrl(
        candidate.sourceUrl,
        documents
      );

      const valid =
        source !== undefined &&
        hasExactEvidence(
          candidate.evidenceSnippet,
          source.text
        );

      if (!valid) rejectedRecords++;

      return valid;
    }
  );

  return {
    data: {
      ...extraction,
      elections,
      candidates,
      warnings: [
        ...extraction.warnings,
        ...(rejectedRecords > 0
          ? [
              `${rejectedRecords} record(s) were rejected because their source or supporting evidence could not be verified.`,
            ]
          : []),
      ],
    },
    rejectedRecords,
  };
}

export async function generateElectionData(
  input: ElectionDataGeneratorInput
): Promise<ElectionDataGeneratorResult> {
  try {
    const countryCode = input.countryCode
      .trim()
      .toUpperCase();

    if (!/^[A-Z]{2}$/.test(countryCode)) {
      throw new Error("A valid two-letter country code is required.");
    }

    if (
      !Number.isInteger(input.year) ||
      input.year < 1900 ||
      input.year > 2200
    ) {
      throw new Error("A valid election year is required.");
    }

    if (!input.documents.length) {
      throw new Error(
        "No official source documents were supplied to the AI generator."
      );
    }

    const documents = cleanDocumentText(input.documents);

    if (!documents.length) {
      throw new Error(
        "The supplied documents contain no readable text."
      );
    }

    const prompt = buildElectionExtractionPrompt({
      countryCode,
      countryName: input.countryName,
      year: input.year,
      documents,
    });

    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      temperature: 0.1,
      max_completion_tokens: 8000,
      response_format: {
        type: "json_object",
      },
      messages: [
        {
          role: "system",
          content:
            "You are VOTA AI. Extract structured electoral information strictly from supplied source documents. Never invent facts. Return valid JSON only.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const responseText =
      completion.choices[0]?.message?.content;

    if (!responseText) {
      throw new Error(
        "Groq returned an empty election-data response."
      );
    }

    let parsedResponse: unknown;

    try {
      parsedResponse = JSON.parse(responseText);
    } catch {
      throw new Error(
        "Groq returned invalid JSON. No election data was accepted."
      );
    }

    const validated = electionExtractionSchema.safeParse(
      parsedResponse
    );

    if (!validated.success) {
      throw new Error(
        `Groq response failed schema validation: ${validated.error.issues
          .slice(0, 5)
          .map((issue) => issue.message)
          .join("; ")}`
      );
    }

    if (
      validated.data.countryCode !== countryCode ||
      validated.data.requestedYear !== input.year
    ) {
      throw new Error(
        "Groq returned data for a different country or election year."
      );
    }

    const verified = validateExtraction(
      validated.data,
      {
        ...input,
        countryCode,
      },
      documents
    );

    return {
      success: true,
      data: verified.data,
      rejectedRecords: verified.rejectedRecords,
      message:
        "Election information extracted and source evidence checked successfully.",
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      rejectedRecords: 0,
      message:
        error instanceof Error
          ? error.message
          : "Election data generation failed.",
    };
  }
}
