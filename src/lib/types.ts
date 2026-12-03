export type HumanizeIntensity = "basic" | "advanced" | "maximum";
export type HumanizeTone =
  | "natural"
  | "casual"
  | "professional"
  | "academic"
  | "conversational";
export type HumanizePurpose =
  | "general"
  | "seo"
  | "academic"
  | "email"
  | "creative";

export interface HumanizeOptions {
  intensity: HumanizeIntensity;
  tone: HumanizeTone;
  purpose: HumanizePurpose;
  preserveMeaning: boolean;
  increaseBurstiness: boolean;
  removeAiPhrases: boolean;
  useContractions: boolean;
  varyVocabulary: boolean;
}

export interface DetectionResult {
  aiProbability: number;
  humanProbability: number;
  confidence: number;
  classification: "Human" | "Likely Human" | "Mixed" | "Likely AI" | "AI";
  signals: string[];
  wordCount: number;
  sentenceCount: number;
}

export interface HumanizeResult {
  original: string;
  humanized: string;
  before: DetectionResult;
  after: DetectionResult;
  changesApplied: string[];
  mode: "local" | "llm";
}

export const DEFAULT_OPTIONS: HumanizeOptions = {
  intensity: "maximum",
  tone: "natural",
  purpose: "general",
  preserveMeaning: true,
  increaseBurstiness: true,
  removeAiPhrases: true,
  useContractions: true,
  varyVocabulary: true,
};
