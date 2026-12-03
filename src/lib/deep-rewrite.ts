/**
 * Deep structural rewrite — changes HOW text is built, not just synonyms.
 * GPTZero-class detectors ignore synonym swaps; they score rhythm + predictability.
 */

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function pick<T>(items: T[], seed: number): T {
  return items[seed % items.length];
}

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function lowerFirst(s: string): string {
  if (!s) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function words(s: string): string[] {
  return s.match(/[A-Za-z0-9']+/g) ?? [];
}

function stripEnd(s: string): string {
  return s.replace(/[.!?]+$/, "").trim();
}

function ensureEnd(s: string, mark = "."): string {
  const t = s.trim();
  if (!t) return t;
  if (/[.!?]$/.test(t)) return t;
  return t + mark;
}

/** Split into paragraphs first, then sentences — preserves doc structure. */
export function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function splitSentences(text: string): string[] {
  // Keep markdown headings / list items as their own units
  const lines = text.split("\n");
  const units: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^#{1,6}\s/.test(trimmed) || /^[-*•]\s/.test(trimmed) || /^\d+[.)]\s/.test(trimmed)) {
      units.push(trimmed);
      continue;
    }
    const parts = trimmed.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    units.push(...parts);
  }
  return units;
}

const FORMAL_TO_NATURAL: Array<[RegExp, string]> = [
  [/\bin order to\b/gi, "to"],
  [/\bdue to the fact that\b/gi, "because"],
  [/\bfor the purpose of\b/gi, "for"],
  [/\bin the event that\b/gi, "if"],
  [/\bas a means of\b/gi, "for"],
  [/\bwith the exception of\b/gi, "except"],
  [/\bin spite of the fact that\b/gi, "even though"],
  [/\bit is recommended that\b/gi, "you should"],
  [/\bit is advised that\b/gi, "you should"],
  [/\bit is suggested that\b/gi, "try"],
  [/\bplease be advised that\b/gi, ""],
  [/\bkindly note that\b/gi, ""],
  [/\bplease note that\b/gi, ""],
  [/\bplease ensure that\b/gi, "make sure"],
  [/\bensure that\b/gi, "make sure"],
  [/\bverify that\b/gi, "check that"],
  [/\bconfirm that\b/gi, "check that"],
  [/\butilize\b/gi, "use"],
  [/\butilizing\b/gi, "using"],
  [/\bleverage\b/gi, "use"],
  [/\bleveraging\b/gi, "using"],
  [/\bfacilitate\b/gi, "help with"],
  [/\bcommence\b/gi, "start"],
  [/\bterminate\b/gi, "stop"],
  [/\bsubsequently\b/gi, "then"],
  [/\bpreviously\b/gi, "earlier"],
  [/\bcurrently\b/gi, "now"],
  [/\bapproximately\b/gi, "about"],
  [/\bregarding\b/gi, "about"],
  [/\bconcerning\b/gi, "about"],
  [/\bin accordance with\b/gi, "following"],
  [/\bas per\b/gi, "according to"],
  [/\bprior to\b/gi, "before"],
  [/\bfollowing the completion of\b/gi, "after"],
  [/\bin addition to\b/gi, "besides"],
  [/\bas well as\b/gi, "and"],
  [/\bin an effort to\b/gi, "to"],
  [/\bwith respect to\b/gi, "about"],
  [/\bwith regard to\b/gi, "about"],
  [/\bat this point in time\b/gi, "now"],
  [/\bat the present time\b/gi, "now"],
  [/\ba number of\b/gi, "several"],
  [/\ba large number of\b/gi, "many"],
  [/\bin the process of\b/gi, ""],
  [/\bhas the ability to\b/gi, "can"],
  [/\bis able to\b/gi, "can"],
  [/\bare able to\b/gi, "can"],
  [/\bin today's world\b/gi, "these days"],
  [/\bfurthermore,?\s*/gi, "Next, "],
  [/\bmoreover,?\s*/gi, "On top of that, "],
  [/\badditionally,?\s*/gi, "Plus, "],
  [/\bconsequently,?\s*/gi, "So "],
  [/\btherefore,?\s*/gi, "So "],
  [/\bthus,?\s*/gi, "So "],
  [/\bin conclusion,?\s*/gi, ""],
  [/\bin summary,?\s*/gi, ""],
  [/\bit is important to note that\b/gi, ""],
  [/\bit is worth noting that\b/gi, ""],
  [/\bit should be noted that\b/gi, ""],
  [/\bthis indicates that\b/gi, "this means"],
  [/\bthis suggests that\b/gi, "this points to"],
  [/\bthe following\b/gi, "these"],
  [/\bas outlined below\b/gi, "below"],
  [/\bas mentioned above\b/gi, "as noted"],
  [/\bin order for\b/gi, "so"],
];

function softenFormal(text: string): string {
  let out = text;
  for (const [re, rep] of FORMAL_TO_NATURAL) {
    out = out.replace(re, (m) => {
      if (!rep) return "";
      if (/^[A-Z]/.test(m)) return capitalize(rep);
      return rep;
    });
  }
  return out
    .replace(/[^\S\n]{2,}/g, " ")
    .replace(/[^\S\n]+([,.!?])/g, "$1")
    .trim();
}

/** Flip passive-ish patterns into active where safe. */
function dePassive(sentence: string, seed: number): string {
  const s = sentence.trim();
  const m = s.match(
    /^(.+?)\s+(was|were|is|are|been)\s+(\w+ed|checked|verified|configured|updated|created|found|detected|resolved)\s+(by|using|via|through)\s+(.+)$/i
  );
  if (m && seed % 2 === 0) {
    const subject = stripEnd(m[5]);
    const verb = m[3].toLowerCase();
    const obj = m[1].trim();
    return ensureEnd(`${capitalize(subject)} ${verb} ${lowerFirst(obj)}`);
  }
  return s;
}

/** Rewrite numbered / bulleted instructional lines into spoken support style. */
function humanizeListItem(line: string, index: number): string {
  const bullet = line.match(/^[-*•]\s+(.*)$/);
  const numbered = line.match(/^\d+[.)]\s+(.*)$/);
  const content = (bullet?.[1] || numbered?.[1] || "").trim();
  if (!content) return line;

  const starters = [
    "Next,",
    "Then",
    "After that,",
    "From here,",
    "I also",
    "Worth doing:",
    "Quick check —",
    "One more thing:",
    "At this point,",
    "So,",
  ];
  const start = pick(starters, hash(content + index));
  let body = softenFormal(content);
  body = body.replace(/^(Check|Verify|Confirm|Ensure|Review|Inspect)\b/i, (v) => {
    const alts: Record<string, string[]> = {
      check: ["Look at", "Pull up", "Open", "Scan"],
      verify: ["Double-check", "Confirm", "Make sure"],
      confirm: ["Make sure", "Check", "Validate"],
      ensure: ["Make sure", "Confirm"],
      review: ["Go through", "Look over", "Scan"],
      inspect: ["Look at", "Dig into", "Review"],
    };
    const key = v.toLowerCase();
    return pick(alts[key] || [v], hash(v + content));
  });

  if (numbered) {
    // Drop rigid "1. 2. 3." cadence — turn into prose beats
    if (hash(content) % 3 === 0) {
      return ensureEnd(`${start} ${lowerFirst(stripEnd(body))}`);
    }
    return ensureEnd(capitalize(stripEnd(body)));
  }

  if (bullet) {
    if (hash(content) % 2 === 0) {
      return ensureEnd(`${start} ${lowerFirst(stripEnd(body))}`);
    }
    return `- ${capitalize(stripEnd(body))}`;
  }

  return line;
}

function rewriteOpening(sentence: string, seed: number): string {
  let s = sentence.trim();

  // Soften heading-like lines without destroying markdown titles
  if (/^#{1,6}\s/.test(s)) {
    return s; // keep headings
  }

  const openers: Array<[RegExp, string[]]> = [
    [/^The (?:first|next|following) step (?:is|was) to\b/i, ["I started by", "First I", "To begin I"]],
    [/^This (?:section|document|guide) (?:will|covers|explains)\b/i, ["Here's", "This covers", "Below is"]],
    [/^In this (?:task|section|guide)\b/i, ["For this task", "Here", "On this one"]],
    [/^It is (?:necessary|important|essential) to\b/i, ["You need to", "Make sure you", "Be sure to"]],
    [/^One should\b/i, ["You should", "You'll want to", "Make sure to"]],
    [/^The (?:user|customer|client) (?:reported|mentioned|stated)\b/i, ["They said", "The customer mentioned", "User reported"]],
    [/^Upon (?:investigation|review|checking)\b/i, ["After checking", "Once I looked", "Looking into it"]],
    [/^After (?:conducting|performing|completing)\b/i, ["After", "Once I finished", "When I wrapped up"]],
  ];

  for (const [re, alts] of openers) {
    if (re.test(s)) {
      s = s.replace(re, pick(alts, seed));
      break;
    }
  }

  return s;
}

function varySentenceShape(sentence: string, index: number): string {
  let s = sentence.trim();
  if (/^#{1,6}\s/.test(s) || s.length < 25) return s;

  const seed = hash(s + index);
  s = rewriteOpening(s, seed);
  s = dePassive(s, seed);

  // "X so that Y" → "Y. That's why X"
  const soThat = s.match(/^(.+?)\s+so that\s+(.+)$/i);
  if (soThat && seed % 5 === 0) {
    return `${ensureEnd(capitalize(stripEnd(soThat[2])))} That's why ${lowerFirst(stripEnd(soThat[1]))}.`;
  }

  // "If X, Y" → "Y if X" sometimes
  const ifMatch = s.match(/^If\s+(.+?),\s+(.+)$/i);
  if (ifMatch && seed % 4 === 1 && words(ifMatch[2]).length > 4) {
    return ensureEnd(`${capitalize(stripEnd(ifMatch[2]))} if ${stripEnd(ifMatch[1])}`);
  }

  // "X. This means Y" style — insert a short beat
  if (words(s).length > 22 && seed % 3 === 0) {
    const comma = s.indexOf(", ");
    if (comma > 20 && comma < s.length - 20) {
      const a = ensureEnd(s.slice(0, comma).trim());
      const b = ensureEnd(capitalize(s.slice(comma + 2).trim()));
      // Occasionally insert a tiny human beat between
      if (seed % 2 === 0) {
        const beats = ["Simple enough.", "Nothing unusual here.", "Worth noting.", "Easy miss if you rush."];
        return `${a} ${pick(beats, seed)} ${b}`;
      }
      return `${a} ${b}`;
    }
  }

  // Start some sentences with connectors humans use (skip if already has a natural lead)
  if (
    !/^(Then|Next|Also|So|Still|Here|After|Once|When|If|I |We |You |First|From|On |Worth|Quick|At |To |Plus|Meanwhile)/i.test(
      s
    ) &&
    seed % 6 === 2
  ) {
    const leads = ["Also,", "From there,", "Meanwhile,", "On my side,"];
    s = `${pick(leads, seed)} ${lowerFirst(s)}`;
  }

  return ensureEnd(s);
}

function applyContractionsNatural(text: string): string {
  const pairs: Array<[RegExp, string]> = [
    [/\bdo not\b/gi, "don't"],
    [/\bdoes not\b/gi, "doesn't"],
    [/\bdid not\b/gi, "didn't"],
    [/\bis not\b/gi, "isn't"],
    [/\bare not\b/gi, "aren't"],
    [/\bwas not\b/gi, "wasn't"],
    [/\bwere not\b/gi, "weren't"],
    [/\bcannot\b/gi, "can't"],
    [/\bwill not\b/gi, "won't"],
    [/\bwould not\b/gi, "wouldn't"],
    [/\bcould not\b/gi, "couldn't"],
    [/\bshould not\b/gi, "shouldn't"],
    [/\bit is\b/gi, "it's"],
    [/\bthat is\b/gi, "that's"],
    [/\bthere is\b/gi, "there's"],
    [/\bI am\b/g, "I'm"],
    [/\bI have\b/g, "I've"],
    [/\bI will\b/g, "I'll"],
    [/\bwe are\b/gi, "we're"],
    [/\bwe have\b/gi, "we've"],
    [/\byou are\b/gi, "you're"],
    [/\byou will\b/gi, "you'll"],
    [/\blet us\b/gi, "let's"],
  ];
  let out = text;
  let count = 0;
  for (const [re, rep] of pairs) {
    out = out.replace(re, (m) => {
      // Keep ~30% uncontracted for natural unevenness
      if (hash(m + String(count)) % 10 < 3) return m;
      count += 1;
      return /^[A-Z]/.test(m) ? capitalize(rep) : rep;
    });
  }
  return out;
}

function isHeading(s: string): boolean {
  return /^#{1,6}\s/.test(s.trim());
}

/** Rebuild paragraph rhythm: mix short + long, avoid uniform blocks. */
function rebuildParagraphRhythm(sentences: string[]): string {
  if (sentences.length === 0) return "";
  const out: string[] = [];
  for (let i = 0; i < sentences.length; i++) {
    let s = varySentenceShape(sentences[i], i);

    // Never merge headings; merge two short prose lines sometimes
    if (
      i < sentences.length - 1 &&
      !isHeading(s) &&
      !isHeading(sentences[i + 1]) &&
      words(s).length < 9 &&
      words(sentences[i + 1]).length < 12 &&
      hash(s) % 4 === 0
    ) {
      const next = varySentenceShape(sentences[i + 1], i + 1);
      s = `${stripEnd(s)}, and ${lowerFirst(stripEnd(next))}.`;
      i += 1;
    }

    out.push(s);
  }

  // Join: headings always on their own lines; prose may break unevenly
  const parts: string[] = [];
  for (let i = 0; i < out.length; i++) {
    parts.push(out[i]);
    if (i < out.length - 1) {
      const curH = isHeading(out[i]);
      const nextH = isHeading(out[i + 1]);
      if (curH || nextH) {
        parts.push("\n\n");
      } else {
        const breakHere =
          words(out[i]).length > 14 && hash(out[i] + i) % 5 === 0;
        parts.push(breakHere ? "\n\n" : " ");
      }
    }
  }
  return parts.join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function humanizeParagraph(para: string, paraIndex: number, intensity: "advanced" | "maximum"): string {
  // Heading-only paragraph
  if (isHeading(para) && !para.includes("\n")) {
    return para.trim();
  }

  const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
  const converted: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isHeading(line)) {
      converted.push(line);
      continue;
    }
    if (/^[-*•]\s/.test(line) || /^\d+[.)]\s/.test(line)) {
      converted.push(humanizeListItem(line, paraIndex * 100 + i));
      continue;
    }
    // Split multi-sentence lines
    const sents = line.split(/(?<=[.!?])\s+/).filter(Boolean);
    converted.push(
      ...sents.map((s, si) =>
        varySentenceShape(softenFormal(s), paraIndex * 50 + i + si)
      )
    );
  }

  let rebuilt = rebuildParagraphRhythm(converted);
  rebuilt = softenFormal(rebuilt);
  if (intensity === "maximum") {
    rebuilt = applyContractionsNatural(rebuilt);
    // Second structural pass — keep headings intact via splitSentences
    const again = splitSentences(rebuilt).map((s, i) =>
      isHeading(s) ? s : varySentenceShape(s, hash(s) + i + paraIndex)
    );
    rebuilt = rebuildParagraphRhythm(again);
    rebuilt = applyContractionsNatural(rebuilt);
  }

  return rebuilt
    .replace(/[^\S\n]{2,}/g, " ")
    .replace(/\n /g, "\n")
    .replace(/ \n/g, "\n")
    .trim();
}

export function deepStructuralRewrite(
  text: string,
  intensity: "advanced" | "maximum" = "maximum"
): { text: string; changes: string[] } {
  const changes: string[] = [
    "Deep structural rewrite",
    "Broken uniform list cadence",
    "Rebuilt sentence rhythm (burstiness)",
    "Softened formal/AI phrasing",
  ];

  const paragraphs = splitParagraphs(text);
  const rewritten = paragraphs.map((p, i) => humanizeParagraph(p, i, intensity));

  let out = rewritten.join("\n\n");

  // Final cleanup — never collapse newlines (headings/paragraphs)
  out = out
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[^\S\n]+([,.!?])/g, "$1")
    .replace(/\b(\w+) \1\b/gi, "$1")
    .replace(/[^\S\n]{2,}/g, " ")
    .trim();

  if (intensity === "maximum") {
    changes.push("Maximum anti-detect pass");
  }

  return { text: out, changes };
}
