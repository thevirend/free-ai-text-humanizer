# Free AI Text Humanizer

Free advanced tool to **humanize AI-generated text** — rewrite ChatGPT, Claude, and Gemini drafts into natural writing with deep structural humanization.

## Features

- Check for AI (probability, confidence, classification)
- Deep structural humanizer (not synonym-only rewrites)
- Intensity: Basic / Advanced / Maximum
- Tone + purpose controls
- Optional multi-pass LLM mode (OpenAI or Groq) for stronger detector resistance

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Optional LLM (best quality)

Create `.env.local`:

```bash
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# or Groq
# GROQ_API_KEY=gsk-...
# GROQ_MODEL=llama-3.3-70b-versatile
```

Restart the dev server after adding a key.

## License

MIT
