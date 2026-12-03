import { NextResponse } from "next/server";
import { hasLlmConfig } from "@/lib/llm";

export async function GET() {
  return NextResponse.json({
    llmConfigured: hasLlmConfig(),
    providers: {
      openai: Boolean(process.env.OPENAI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
    },
  });
}
