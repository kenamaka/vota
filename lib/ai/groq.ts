
import Groq from "groq-sdk";

// Shared Groq client for VOTA's AI services.
// Keep the API key on the server; never expose it to the browser.

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  throw new Error(
    "GROQ_API_KEY is missing from environment variables."
  );
}

export const groq = new Groq({
  apiKey,
});

export const GROQ_MODEL =
  process.env.GROQ_ELECTION_MODEL ||
  "openai/gpt-oss-20b";
