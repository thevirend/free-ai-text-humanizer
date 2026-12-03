import { NextResponse } from "next/server";
import { detectAi } from "@/lib/detector";
import { deepStructuralRewrite } from "@/lib/deep-rewrite";
import { humanizeLocal } from "@/lib/humanizer";
import { hasLlmConfig, humanizeWithLlmMultiPass } from "@/lib/llm";
import { DEFAULT_OPTIONS, type HumanizeOptions } from "@/lib/types";

function mergeOptions(raw: Partial<HumanizeOptions> | undefined): HumanizeOptions {
  return { ...DEFAULT_OPTIONS, ...(raw ?? {}) };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text : "";
    const options = mergeOptions(body.options);
    const preferLlm = body.preferLlm !== false;

    if (!text.trim()) {
      return NextResponse.json(
        { error: "Please provide text to humanize." },
        { status: 400 }
      );
    }

    if (text.length > 50000) {
      return NextResponse.json(
        { error: "Text is too long. Max 50,000 characters." },
        { status: 400 }
      );
    }

    const before = detectAi(text);

    // LLM multi-pass for advanced/maximum when a key is configured
    if (
      preferLlm &&
      hasLlmConfig() &&
      (options.intensity === "advanced" || options.intensity === "maximum")
    ) {
      try {
        const llm = await humanizeWithLlmMultiPass(text, options);
        if (llm) {
          // Light structural polish after LLM (no synonym spam)
          const polished = deepStructuralRewrite(
            llm.text,
            options.intensity === "maximum" ? "maximum" : "advanced"
          );
          const finalText = polished.text;
          const after = detectAi(finalText);

          return NextResponse.json({
            original: text.trim(),
            humanized: finalText,
            before,
            after,
            changesApplied: [
              `LLM undetectable rewrite (${llm.passes} pass${llm.passes > 1 ? "es" : ""})`,
              ...polished.changes.slice(0, 2),
            ],
            mode: "llm",
            llmConfigured: true,
          });
        }
      } catch {
        // fall through to local deep rewrite
      }
    }

    const result = humanizeLocal(text, options);
    return NextResponse.json({
      ...result,
      llmConfigured: hasLlmConfig(),
      tip: hasLlmConfig()
        ? undefined
        : "Add OPENAI_API_KEY or GROQ_API_KEY in .env.local for GPTZero-level results. Local mode alone is often not enough for Model 5.x detectors.",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to humanize text." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    llmConfigured: hasLlmConfig(),
    providers: {
      openai: Boolean(process.env.OPENAI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
    },
  });
}
