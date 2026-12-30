
import { NextResponse } from "next/server";
import { groq } from "@/lib/ai/groq";

export const runtime = "nodejs";

export async function GET() {
  try {
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: "You are the AI assistant powering VOTA.",
        },
        {
          role: "user",
          content: "Reply with: VOTA AI connection successful.",
        },
      ],
    });

    const response =
      completion.choices[0]?.message?.content;

    return NextResponse.json({
      success: true,
      message: "Groq connection successful",
      model: completion.model,
      response,
    });
  } catch (error) {
    console.error("Groq API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Groq connection failed",
        error:
          error instanceof Error
            ? error.message
            : "Unknown AI error",
      },
      { status: 500 }
    );
  }
}
