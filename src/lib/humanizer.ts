import { detectAi } from "./detector";
import { deepStructuralRewrite } from "./deep-rewrite";
import type {
  HumanizeOptions,
  HumanizeResult,
  HumanizeTone,
} from "./types";

const LIGHT_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bin today's world\b/gi, "these days"],
  [/\bfurthermore,?\s*/gi, "Also, "],
  [/\bmoreover,?\s*/gi, "Also, "],
  [/\badditionally,?\s*/gi, "Also, "],
  [/\bin conclusion,?\s*/gi, ""],
  [/\bit is important to note that\b/gi, ""],
  [/\bin order to\b/gi, "to"],
  [/\butilize\b/gi, "use"],
  [/\bleverage\b/gi, "use"],
  [/\bfacilitate\b/gi, "help with"],
  [/\bdelve into\b/gi, "look at"],
  [/\bcutting-edge\b/gi, "modern"],
  [/\brobust\b/gi, "solid"],
  [/\bseamless\b/gi, "smooth"],
];

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function lightPhrasePass(text: string): string {
  let out = text;
  for (const [pattern, replacement] of LIGHT_REPLACEMENTS) {
    out = out.replace(pattern, (match) => {
      if (!replacement) return "";
      if (/^[A-Z]/.test(match)) return capitalize(replacement);
      return replacement;
    });
  }
  return out
    .replace(/[^\S\n]{2,}/g, " ")
    .replace(/[^\S\n]+([,.!?])/g, "$1")
    .trim();
}

function applyTone(text: string, tone: HumanizeTone): string {
  switch (tone) {
    case "casual":
      return text
        .replace(/\bhowever\b/gi, "but")
        .replace(/\btherefore\b/gi, "so")
        .replace(/\bindividuals\b/gi, "people");
    case "professional":
      return text
        .replace(/\ba lot of\b/gi, "many")
        .replace(/\bkind of\b/gi, "somewhat");
    case "academic":
      return text
        .replace(/\breally\b/gi, "notably")
        .replace(/\ba lot\b/gi, "considerably");
    case "conversational":
      return text
        .replace(/\bOne must\b/g, "You should")
        .replace(/\bit is necessary to\b/gi, "you need to");
    default:
      return text;
  }
}

function polish(text: string): string {
  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/([.!?])([A-Za-z])/g, "$1 $2")
    .replace(/\bof of\b/gi, "of")
    .replace(/\bto to\b/gi, "to")
    .replace(/\bthe the\b/gi, "the")
    .replace(/[^\S\n]{2,}/g, " ")
    .trim();
}

export function humanizeLocal(
  text: string,
  options: HumanizeOptions
): HumanizeResult {
  const changesApplied: string[] = [];
  let out = text.trim();
  const before = detectAi(out);

  if (options.intensity === "basic") {
    out = lightPhrasePass(out);
    out = applyTone(out, options.tone);
    out = polish(out);
    changesApplied.push("Basic phrase cleanup");
  } else {
    // Advanced / Maximum → deep structural rewrite (not synonym soup)
    const deep = deepStructuralRewrite(
      out,
      options.intensity === "maximum" ? "maximum" : "advanced"
    );
    out = deep.text;
    changesApplied.push(...deep.changes);

    if (options.removeAiPhrases) {
      const cleaned = lightPhrasePass(out);
      if (cleaned !== out) {
        out = cleaned;
        changesApplied.push("Final AI-phrase sweep");
      }
    }

    out = applyTone(out, options.tone);
    out = polish(out);

    // Score chase: keep best of a few structural seeds via light re-pass
    if (options.intensity === "maximum") {
      let best = out;
      let bestScore = detectAi(out).humanProbability;
      for (let i = 0; i < 2; i++) {
        const again = deepStructuralRewrite(best, "maximum");
        const candidate = polish(applyTone(lightPhrasePass(again.text), options.tone));
        const score = detectAi(candidate).humanProbability;
        if (score > bestScore) {
          best = candidate;
          bestScore = score;
        }
      }
      if (best !== out) {
        out = best;
        changesApplied.push(`Optimized to ${bestScore}% human (local detector)`);
      }
    }
  }

  const after = detectAi(out);

  return {
    original: text.trim(),
    humanized: out,
    before,
    after,
    changesApplied:
      changesApplied.length > 0 ? changesApplied : ["Style adjustments"],
    mode: "local",
  };
}

/** @deprecated use buildUndetectablePrompt from llm.ts */
export function buildLlmPrompt(
  text: string,
  options: HumanizeOptions
): { system: string; user: string } {
  return {
    system: `Rewrite as natural human writing. Intensity ${options.intensity}, tone ${options.tone}. Keep facts. Output only rewritten text.`,
    user: text,
  };
}
