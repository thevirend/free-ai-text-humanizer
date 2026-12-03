"use client";

import { useEffect, useMemo, useState } from "react";
import { ScoreMeter } from "./ScoreMeter";
import {
  DEFAULT_OPTIONS,
  type DetectionResult,
  type HumanizeOptions,
  type HumanizeResult,
} from "@/lib/types";

function countWords(text: string): number {
  const m = text.trim().match(/[A-Za-z0-9']+/g);
  return m ? m.length : 0;
}

export function HumanizerTool() {
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [options, setOptions] = useState<HumanizeOptions>(DEFAULT_OPTIONS);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [afterDetection, setAfterDetection] = useState<DetectionResult | null>(
    null
  );
  const [changes, setChanges] = useState<string[]>([]);
  const [mode, setMode] = useState<"local" | "llm" | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const [llmConfigured, setLlmConfigured] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<"detect" | "humanize" | null>(
    null
  );

  const wordCount = useMemo(() => countWords(text), [text]);
  const outputWords = useMemo(() => countWords(output), [output]);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setLlmConfigured(Boolean(d.llmConfigured)))
      .catch(() => setLlmConfigured(false));
  }, []);

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setText(clip);
        setError(null);
      }
    } catch {
      setError("Clipboard access denied. Paste with Ctrl+V instead.");
    }
  }

  function updateOption<K extends keyof HumanizeOptions>(
    key: K,
    value: HumanizeOptions[K]
  ) {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  async function runDetect() {
    if (!text.trim()) {
      setError("Paste some text first.");
      return;
    }
    setError(null);
    setBusyAction("detect");
    try {
      const res = await fetch("/api/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Detection failed");
      setDetection(data);
      setAfterDetection(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Detection failed");
    } finally {
      setBusyAction(null);
    }
  }

  async function runHumanize() {
    if (!text.trim()) {
      setError("Paste some text first.");
      return;
    }
    setError(null);
    setTip(null);
    setBusyAction("humanize");
    try {
      const res = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, options }),
      });
      const data: HumanizeResult & {
        error?: string;
        tip?: string;
        llmConfigured?: boolean;
      } = await res.json();
      if (!res.ok) throw new Error(data.error || "Humanize failed");
      setOutput(data.humanized);
      setDetection(data.before);
      setAfterDetection(data.after);
      setChanges(data.changesApplied);
      setMode(data.mode);
      if (typeof data.llmConfigured === "boolean") {
        setLlmConfigured(data.llmConfigured);
      }
      if (data.tip) setTip(data.tip);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Humanize failed");
    } finally {
      setBusyAction(null);
    }
  }

  async function copyOutput() {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function useAsInput() {
    if (!output) return;
    setText(output);
    setOutput("");
    setDetection(afterDetection);
    setAfterDetection(null);
    setChanges([]);
    setTip(null);
  }

  const disabled = busyAction !== null || !text.trim();

  return (
    <section className="mx-auto w-full max-w-5xl">
      {llmConfigured === false && (
        <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-semibold">GPTZero still flags local output</p>
          <p className="mt-1 leading-6 text-amber-900/90">
            Synonym swaps cannot beat GPTZero Model 5.x. Add an API key for
            multi-pass LLM rewriting — create{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">
              .env.local
            </code>{" "}
            with{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">
              OPENAI_API_KEY=...
            </code>{" "}
            or{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">
              GROQ_API_KEY=...
            </code>
            , then restart{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">
              npm run dev
            </code>
            . Use <strong>Maximum</strong> intensity.
          </p>
        </div>
      )}

      {llmConfigured === true && (
        <div className="mb-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <span className="font-semibold">LLM Undetectable mode ready.</span>{" "}
          Maximum intensity runs a 2-pass structural rewrite aimed at detectors
          like GPTZero.
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#b8d4f5] bg-gradient-to-r from-[#e8f3ff] to-[#f0f7ff] px-4 py-3">
        <p className="text-sm text-[#2c4f73]">
          <span className="font-semibold">Deep Humanizer</span> — structural
          rewrite (not synonym spam) for higher human scores.
        </p>
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="rounded-full bg-[#0b6bcb] px-4 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#095aa9]"
        >
          {showAdvanced ? "Hide options" : "Show options"}
        </button>
      </div>

      {showAdvanced && (
        <div className="mb-5 animate-fade-up rounded-2xl border border-[#d5e4f5] bg-white p-4 shadow-[0_8px_30px_rgba(15,55,100,0.06)]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-[#3d5670]">
                Intensity
              </span>
              <select
                value={options.intensity}
                onChange={(e) =>
                  updateOption(
                    "intensity",
                    e.target.value as HumanizeOptions["intensity"]
                  )
                }
                className="w-full rounded-xl border border-[#c9daee] bg-[#f8fbff] px-3 py-2.5 text-[#0f2744] outline-none focus:border-[#0b6bcb]"
              >
                <option value="basic">Basic</option>
                <option value="advanced">Advanced</option>
                <option value="maximum">Maximum (best vs GPTZero)</option>
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-[#3d5670]">
                Tone
              </span>
              <select
                value={options.tone}
                onChange={(e) =>
                  updateOption("tone", e.target.value as HumanizeOptions["tone"])
                }
                className="w-full rounded-xl border border-[#c9daee] bg-[#f8fbff] px-3 py-2.5 text-[#0f2744] outline-none focus:border-[#0b6bcb]"
              >
                <option value="natural">Natural</option>
                <option value="casual">Casual</option>
                <option value="conversational">Conversational</option>
                <option value="professional">Professional</option>
                <option value="academic">Academic</option>
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-[#3d5670]">
                Purpose
              </span>
              <select
                value={options.purpose}
                onChange={(e) =>
                  updateOption(
                    "purpose",
                    e.target.value as HumanizeOptions["purpose"]
                  )
                }
                className="w-full rounded-xl border border-[#c9daee] bg-[#f8fbff] px-3 py-2.5 text-[#0f2744] outline-none focus:border-[#0b6bcb]"
              >
                <option value="general">General</option>
                <option value="seo">SEO / Blog</option>
                <option value="academic">Academic</option>
                <option value="email">Email</option>
                <option value="creative">Creative</option>
              </select>
            </label>

            <div className="space-y-2 text-sm">
              <span className="mb-1.5 block font-medium text-[#3d5670]">
                Enhancements
              </span>
              {(
                [
                  ["removeAiPhrases", "Strip AI phrases"],
                  ["increaseBurstiness", "Vary sentence rhythm"],
                  ["useContractions", "Natural contractions"],
                  ["varyVocabulary", "Vocabulary diversity"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 text-[#3d5670]"
                >
                  <input
                    type="checkbox"
                    checked={options[key]}
                    onChange={(e) => updateOption(key, e.target.checked)}
                    className="size-4 rounded border-[#9eb6d0] text-[#0b6bcb] focus:ring-[#0b6bcb]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#c7daf0] bg-white shadow-[0_16px_50px_rgba(15,55,100,0.08)]">
        <div className="border-b border-[#e3eef9] bg-[#f7fbff] px-4 py-3">
          <ScoreMeter result={detection} label="Before humanize" />
        </div>

        <div className="relative min-h-[280px] p-4">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder="Type or paste your AI-generated text here…"
            className="min-h-[240px] w-full resize-y bg-transparent text-[15px] leading-7 text-[#0f2744] outline-none placeholder:text-[#9bb0c6]"
          />
          {!text && (
            <button
              type="button"
              onClick={pasteFromClipboard}
              className="absolute left-1/2 top-[42%] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#b7d3f2] bg-[#eef6ff] px-4 py-2 text-sm font-medium text-[#0b6bcb] transition hover:bg-[#e0efff]"
            >
              paste
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3eef9] px-4 py-3">
          <p className="text-sm text-[#6d849c]">
            {wordCount} {wordCount === 1 ? "Word" : "Words"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={pasteFromClipboard}
              className="rounded-xl border border-[#c9daee] px-4 py-2.5 text-sm font-medium text-[#3d5670] transition hover:bg-[#f3f8fd]"
            >
              Paste
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={runDetect}
              className="rounded-xl border border-[#0b6bcb] px-4 py-2.5 text-sm font-semibold text-[#0b6bcb] transition hover:bg-[#eef6ff] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busyAction === "detect" ? "Checking…" : "Check for AI"}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={runHumanize}
              className="rounded-xl bg-[#0b6bcb] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#095aa9] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busyAction === "humanize"
                ? llmConfigured
                  ? "Deep rewriting…"
                  : "Humanizing…"
                : "Humanize Text"}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {tip && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {tip}
        </p>
      )}

      {output && (
        <div className="mt-5 animate-fade-up overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-[0_16px_50px_rgba(5,100,70,0.08)]">
          <div className="border-b border-emerald-100 bg-emerald-50/70 px-4 py-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-emerald-800">
                Humanized output
                {mode && (
                  <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-emerald-700">
                    {mode === "llm"
                      ? "LLM Undetectable"
                      : "Local Deep Rewrite"}
                  </span>
                )}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={useAsInput}
                  className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
                >
                  Re-humanize this
                </button>
                <button
                  type="button"
                  onClick={copyOutput}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
            <ScoreMeter result={afterDetection} label="After humanize" />
          </div>

          <div className="p-4">
            <p className="whitespace-pre-wrap text-[15px] leading-7 text-[#0f2744]">
              {output}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 px-4 py-3">
            <p className="text-sm text-[#6d849c]">
              {outputWords} {outputWords === 1 ? "Word" : "Words"}
            </p>
            {changes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {changes.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
