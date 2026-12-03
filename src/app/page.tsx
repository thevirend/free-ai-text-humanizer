import { HumanizerTool } from "@/components/HumanizerTool";

const steps = [
  {
    title: "Paste your AI text",
    body: "Drop in content from ChatGPT, Claude, Gemini, or any other model.",
  },
  {
    title: "Check for AI",
    body: "See AI probability, confidence, and classification before you rewrite.",
  },
  {
    title: "Humanize with options",
    body: "Pick intensity, tone, and purpose — then convert to natural writing.",
  },
];

const audiences = [
  {
    title: "Students",
    body: "Polish drafts into clearer, more natural academic writing.",
  },
  {
    title: "Professionals",
    body: "Turn stiff AI emails and reports into confident communication.",
  },
  {
    title: "SEO writers",
    body: "Rewrite robotic drafts into readable content that still ranks.",
  },
  {
    title: "Creators",
    body: "Make captions, scripts, and posts sound like your own voice.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-[#d5e4f5]/40 bg-white/70 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#0b6bcb] text-white shadow-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3c-2.8 2.4-4.5 5.2-4.5 8.2a4.5 4.5 0 0 0 9 0C16.5 8.2 14.8 5.4 12 3Z"
                  fill="currentColor"
                  opacity="0.9"
                />
                <circle cx="12" cy="14" r="2" fill="#9fd0ff" />
              </svg>
            </div>
            <span className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight text-[#0f2744]">
              ZeroGPT
            </span>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#3d5670] sm:flex">
            <a href="#humanizer" className="hover:text-[#0b6bcb]">
              Humanizer
            </a>
            <a href="#how" className="hover:text-[#0b6bcb]">
              How it works
            </a>
            <a href="#who" className="hover:text-[#0b6bcb]">
              Who it&apos;s for
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="hero-grid relative overflow-hidden px-4 pb-10 pt-12 sm:pt-16">
          <div className="pointer-events-none absolute inset-x-0 top-8 mx-auto h-40 w-[70%] rounded-full bg-[#9fd0ff]/35 blur-3xl animate-float" />
          <div className="relative mx-auto max-w-4xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#0b6bcb]">
              Advanced AI Humanizer
            </p>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-[#0f2744] sm:text-5xl md:text-6xl">
              ZeroGPT
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-[#3d5670] sm:text-xl">
              Humanize AI text with advanced controls — intensity, tone, rhythm,
              and phrase cleanup — for natural writing that scores as human.
            </p>
          </div>
        </section>

        <section id="humanizer" className="px-4 pb-16">
          <HumanizerTool />
        </section>

        <section className="border-y border-[#d5e4f5] bg-white/60 px-4 py-16">
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-[#d7e4f5] bg-[#f8fbff] p-7">
              <p className="text-sm font-semibold uppercase tracking-wide text-[#7a90a8]">
                Basic pass
              </p>
              <p className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold text-[#0f2744]">
                &lt; 50%
              </p>
              <p className="mt-2 text-[#3d5670]">
                Light phrasing cleanup. Better readability, limited detector
                resistance.
              </p>
            </div>
            <div className="rounded-3xl border border-[#9ec5ef] bg-gradient-to-br from-[#0b6bcb] to-[#0a4f96] p-7 text-white shadow-lg">
              <p className="text-sm font-semibold uppercase tracking-wide text-[#b7d8ff]">
                Advanced / Maximum
              </p>
              <p className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold">
                99%
              </p>
              <p className="mt-2 text-[#d7e9ff]">
                Multi-pass rewrite with burstiness, vocabulary diversity, and
                AI-phrase removal — optional LLM mode when configured.
              </p>
            </div>
          </div>
        </section>

        <section id="how" className="px-4 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-3xl font-semibold text-[#0f2744] sm:text-4xl">
              How to use it
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-[#3d5670]">
              Three steps from robotic draft to natural writing.
            </p>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((step, i) => (
                <div
                  key={step.title}
                  className="rounded-2xl border border-[#d5e4f5] bg-white p-6"
                >
                  <div className="mb-4 flex size-9 items-center justify-center rounded-full bg-[#e8f3ff] text-sm font-bold text-[#0b6bcb]">
                    {i + 1}
                  </div>
                  <h3 className="text-lg font-semibold text-[#0f2744]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#3d5670]">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="who" className="px-4 pb-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-3xl font-semibold text-[#0f2744] sm:text-4xl">
              Who this is for
            </h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {audiences.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#d5e4f5] bg-white/80 px-6 py-5"
                >
                  <h3 className="text-lg font-semibold text-[#0f2744]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#3d5670]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#d5e4f5] bg-white/80 px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-[#6d849c] sm:flex-row">
          <p>© 2026 ZeroGPT AI Humanizer</p>
          <p>
            Optional LLM mode: set{" "}
            <code className="rounded bg-[#eef5fc] px-1.5 py-0.5 text-[#0b6bcb]">
              OPENAI_API_KEY
            </code>
          </p>
        </div>
      </footer>
    </div>
  );
}
