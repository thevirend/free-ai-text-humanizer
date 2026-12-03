import type { HumanizeOptions } from "./types";

export function hasLlmConfig(): boolean {
  return Boolean(process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY);
}

function getLlmConfig(): {
  apiKey: string;
  baseUrl: string;
  model: string;
} | null {
  if (process.env.OPENAI_API_KEY) {
    return {
      apiKey: process.env.OPENAI_API_KEY,
      baseUrl: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    };
  }
  // Groq free-tier friendly fallback
  if (process.env.GROQ_API_KEY) {
    return {
      apiKey: process.env.GROQ_API_KEY,
      baseUrl: "https://api.groq.com/openai/v1",
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    };
  }
  return null;
}

export function buildUndetectablePrompt(
  text: string,
  options: HumanizeOptions,
  pass: 1 | 2
): { system: string; user: string } {
  const system =
    pass === 1
      ? `You are a senior human editor rewriting AI-sounding text so it reads like a real person wrote it on the job.

CRITICAL RULES:
1. Preserve ALL facts, names, IPs, DNS records, commands, URLs, numbers, and technical details exactly.
2. Do NOT add new claims, advice, or steps that were not in the source.
3. Do NOT write like ChatGPT. Avoid: furthermore, moreover, additionally, in conclusion, it is important to note, delve, leverage, utilize, seamless, robust, comprehensive, holistic, landscape, tapestry, unlock potential.
4. Change STRUCTURE hard: reorder clauses, mix short punchy lines with longer ones, break perfect parallel lists into uneven prose.
5. Use natural voice for the context (support notes / task sheets should sound like a tech writing quick notes, not a textbook).
6. Uneven rhythm is good. Perfect symmetry is bad.
7. Contractions: ${options.useContractions && options.tone !== "academic" ? "yes, naturally" : "minimal"}.
8. Tone: ${options.tone}. Purpose: ${options.purpose}. Intensity: ${options.intensity}.
9. Output ONLY the rewritten text — no preamble.`
      : `You are a second-pass humanizer. The text below was already rewritten once but may still look AI to detectors like GPTZero.

Do a HARDER structural pass:
- Break remaining uniform sentence patterns
- Vary paragraph openings
- Turn leftover stiff list cadence into spoken/support-note style
- Keep every technical fact identical
- Remove any leftover AI stock phrases
- Do not add filler asides that change meaning
- Output ONLY the final text`;

  const user =
    pass === 1
      ? `Rewrite this so a human wrote it. Keep meaning intact:\n\n${text}`
      : `Second pass — make this undetectable as AI while keeping facts:\n\n${text}`;

  return { system, user };
}

/** Chunk long docs by paragraphs so LLM stays coherent. */
export function chunkText(text: string, maxChars = 2800): string[] {
  const paras = text.replace(/\r\n/g, "\n").split(/\n\s*\n/);
  const chunks: string[] = [];
  let buf = "";

  for (const p of paras) {
    if ((buf + "\n\n" + p).length > maxChars && buf) {
      chunks.push(buf.trim());
      buf = p;
    } else {
      buf = buf ? `${buf}\n\n${p}` : p;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.length ? chunks : [text];
}

async function chatComplete(
  system: string,
  user: string,
  temperature: number
): Promise<string | null> {
  const cfg = getLlmConfig();
  if (!cfg) return null;

  const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!response.ok) return null;
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  return typeof content === "string" && content.trim() ? content.trim() : null;
}

export async function humanizeWithLlmMultiPass(
  text: string,
  options: HumanizeOptions
): Promise<{ text: string; passes: number } | null> {
  if (!getLlmConfig()) return null;

  const chunks = chunkText(text);
  const temp1 = options.intensity === "maximum" ? 0.95 : 0.85;
  const temp2 = options.intensity === "maximum" ? 0.9 : 0.75;

  const pass1Parts: string[] = [];
  for (const chunk of chunks) {
    const { system, user } = buildUndetectablePrompt(chunk, options, 1);
    const out = await chatComplete(system, user, temp1);
    if (!out) return null;
    pass1Parts.push(out);
  }

  let result = pass1Parts.join("\n\n");
  let passes = 1;

  if (options.intensity === "maximum" || options.intensity === "advanced") {
    const pass2Parts: string[] = [];
    for (const chunk of chunkText(result)) {
      const { system, user } = buildUndetectablePrompt(chunk, options, 2);
      const out = await chatComplete(system, user, temp2);
      if (!out) {
        // keep pass1 if pass2 fails mid-way
        return { text: result, passes };
      }
      pass2Parts.push(out);
    }
    result = pass2Parts.join("\n\n");
    passes = 2;
  }

  return { text: result, passes };
}
