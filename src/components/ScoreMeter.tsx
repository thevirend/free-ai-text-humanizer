"use client";

import type { DetectionResult } from "@/lib/types";

const classificationColor: Record<DetectionResult["classification"], string> = {
  Human: "text-emerald-600 bg-emerald-50 border-emerald-200",
  "Likely Human": "text-teal-700 bg-teal-50 border-teal-200",
  Mixed: "text-amber-700 bg-amber-50 border-amber-200",
  "Likely AI": "text-orange-700 bg-orange-50 border-orange-200",
  AI: "text-rose-700 bg-rose-50 border-rose-200",
};

export function ScoreMeter({
  result,
  label = "Detection",
}: {
  result: DetectionResult | null;
  label?: string;
}) {
  if (!result) {
    return (
      <div className="grid grid-cols-3 gap-3">
        {["AI Probability", "Confidence", "Classification"].map((title) => (
          <div
            key={title}
            className="rounded-xl border border-[#d7e4f5] bg-white px-3 py-3 text-center"
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#7a90a8]">
              {title}
            </p>
            <p className="mt-1 text-xl font-semibold text-[#9bb0c6]">--</p>
          </div>
        ))}
      </div>
    );
  }

  const ai = result.aiProbability;
  const barColor =
    ai >= 65 ? "#e11d48" : ai >= 40 ? "#d97706" : "#059669";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#3d5670]">{label}</p>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classificationColor[result.classification]}`}
        >
          {result.classification}
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-[#e8f0f8]">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${ai}%`, backgroundColor: barColor }}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#d7e4f5] bg-white px-3 py-3 text-center">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#7a90a8]">
            AI Probability
          </p>
          <p className="mt-1 text-xl font-semibold text-[#0f2744]">
            {result.aiProbability}%
          </p>
        </div>
        <div className="rounded-xl border border-[#d7e4f5] bg-white px-3 py-3 text-center">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#7a90a8]">
            Confidence
          </p>
          <p className="mt-1 text-xl font-semibold text-[#0f2744]">
            {result.confidence}%
          </p>
        </div>
        <div className="rounded-xl border border-[#d7e4f5] bg-white px-3 py-3 text-center">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#7a90a8]">
            Human Score
          </p>
          <p className="mt-1 text-xl font-semibold text-emerald-600">
            {result.humanProbability}%
          </p>
        </div>
      </div>
    </div>
  );
}
