import type { DetectionResult } from "./types";

const AI_PHRASES = [
  "in today's world",
  "in conclusion",
  "it is important to note",
  "it is worth noting",
  "furthermore",
  "moreover",
  "additionally",
  "in summary",
  "to summarize",
  "overall",
  "as a result",
  "consequently",
  "therefore",
  "thus",
  "hence",
  "in order to",
  "a wide range of",
  "plays a crucial role",
  "plays an important role",
  "it goes without saying",
  "needless to say",
  "at the end of the day",
  "when it comes to",
  "in the realm of",
  "delve into",
  "dive into",
  "embark on",
  "landscape of",
  "tapestry of",
  "multifaceted",
  "pivotal role",
  "underscores",
  "underscoring",
  "showcasing",
  "leveraging",
  "utilize",
  "utilizing",
  "facilitate",
  "enhance",
  "fostering",
  "empower",
  "robust",
  "seamless",
  "cutting-edge",
  "state-of-the-art",
  "game-changer",
  "paradigm shift",
  "holistic approach",
  "comprehensive understanding",
  "significant impact",
  "profound impact",
  "it is essential",
  "one cannot deny",
  "there is no doubt",
  "in this digital age",
  "in this day and age",
  "a myriad of",
  "plethora of",
  "navigating the",
  "unlock the potential",
  "harness the power",
  "take a deep dive",
  "it's important to remember",
  "let's explore",
  "let us explore",
  "this article will",
  "this essay will",
  "this piece will",
];

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.length > 0);
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function classify(aiProbability: number): DetectionResult["classification"] {
  if (aiProbability >= 85) return "AI";
  if (aiProbability >= 65) return "Likely AI";
  if (aiProbability >= 40) return "Mixed";
  if (aiProbability >= 20) return "Likely Human";
  return "Human";
}

export function detectAi(text: string): DetectionResult {
  const trimmed = text.trim();
  const sentenceList = splitSentences(trimmed);
  const wordList = words(trimmed);
  const wordCount = wordList.length;
  const sentenceCount = sentenceList.length;
  const signals: string[] = [];

  if (wordCount < 8) {
    return {
      aiProbability: 0,
      humanProbability: 100,
      confidence: 20,
      classification: "Human",
      signals: ["Text too short for reliable analysis"],
      wordCount,
      sentenceCount,
    };
  }

  let score = 18;
  const lower = trimmed.toLowerCase();

  // AI stock phrases
  let phraseHits = 0;
  for (const phrase of AI_PHRASES) {
    if (lower.includes(phrase)) phraseHits += 1;
  }
  const phraseDensity = phraseHits / Math.max(1, sentenceCount);
  if (phraseDensity > 0) {
    const phraseScore = Math.min(28, phraseHits * 4.5 + phraseDensity * 10);
    score += phraseScore;
    if (phraseHits > 0) {
      signals.push(`${phraseHits} common AI phrase${phraseHits > 1 ? "s" : ""} detected`);
    }
  }

  // Uniform sentence length (low burstiness)
  const lengths = sentenceList.map((s) => words(s).length);
  const meanLen =
    lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length);
  const burstiness = meanLen > 0 ? stdDev(lengths) / meanLen : 0;
  if (sentenceCount >= 3) {
    if (burstiness < 0.25) {
      score += 18;
      signals.push("Very uniform sentence lengths");
    } else if (burstiness < 0.4) {
      score += 10;
      signals.push("Low sentence-length variation");
    } else if (burstiness > 0.7) {
      score -= 8;
      signals.push("Natural sentence rhythm");
    }
  }

  // Lexical diversity (type-token ratio)
  const unique = new Set(wordList);
  const ttr = unique.size / wordCount;
  if (wordCount >= 40) {
    if (ttr < 0.42) {
      score += 12;
      signals.push("Repetitive vocabulary patterns");
    } else if (ttr > 0.68) {
      score -= 5;
    }
  }

  // Formal transition overuse
  const transitions = (
    lower.match(
      /\b(furthermore|moreover|additionally|consequently|therefore|thus|hence|however|nevertheless|nonetheless)\b/g
    ) ?? []
  ).length;
  if (transitions / Math.max(1, sentenceCount) > 0.35) {
    score += 12;
    signals.push("Heavy formal transition usage");
  }

  // Passive / hedging density
  const passiveHints = (
    lower.match(/\b(is|are|was|were|be|been|being)\s+\w+ed\b/g) ?? []
  ).length;
  if (passiveHints / Math.max(1, sentenceCount) > 0.45) {
    score += 8;
    signals.push("Elevated passive constructions");
  }

  // Perfect structure / list-like cadence
  const startsWithArticle = sentenceList.filter((s) =>
    /^(the|this|these|it|in|as)\b/i.test(s.trim())
  ).length;
  if (
    sentenceCount >= 4 &&
    startsWithArticle / sentenceCount > 0.6
  ) {
    score += 7;
    signals.push("Predictable sentence openings");
  }

  // Contractions (human signal)
  const contractions = (lower.match(/\b\w+'(s|t|re|ve|ll|d|m)\b/g) ?? [])
    .length;
  if (contractions === 0 && wordCount > 60) {
    score += 6;
    signals.push("No contractions (overly formal)");
  } else if (contractions / Math.max(1, sentenceCount) > 0.25) {
    score -= 6;
  }

  // Em dashes / asides / questions (human signal)
  if (/[—–]|\.\.\.|\?/.test(trimmed)) {
    score -= 4;
  }

  // First person
  const firstPerson = (lower.match(/\b(i|i'm|i've|i'll|my|we|our)\b/g) ?? [])
    .length;
  if (firstPerson > 0) score -= Math.min(8, firstPerson);

  score = Math.max(2, Math.min(98, Math.round(score)));

  // Confidence rises with length and signal clarity
  const extremity = Math.abs(score - 50) / 50;
  const lengthFactor = Math.min(1, wordCount / 120);
  const confidence = Math.round(
    Math.min(96, 35 + extremity * 40 + lengthFactor * 25)
  );

  if (signals.length === 0) {
    signals.push(
      score > 50
        ? "Mild AI-like stylistic patterns"
        : "Writing appears naturally varied"
    );
  }

  return {
    aiProbability: score,
    humanProbability: 100 - score,
    confidence,
    classification: classify(score),
    signals,
    wordCount,
    sentenceCount,
  };
}
