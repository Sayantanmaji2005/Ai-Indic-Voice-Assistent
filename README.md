<div align="center">
  <img src="public/indica-full-logo.png" alt="Indica AI" width="320" />

  <h1>Indica AI</h1>
  <p><strong>Voice, search, and everyday AI—built for India's languages.</strong></p>
  <p>Ask in your language. Speak naturally. Explore answers with context.</p>

  <p>
    <a href="https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent"><img src="https://img.shields.io/badge/GitHub-View%20repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="View on GitHub" /></a>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" /></a>
    <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111111" alt="JavaScript ES2022" /></a>
  </p>
  <p>
    <a href="https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent/stargazers"><img src="https://img.shields.io/github/stars/Sayantanmaji2005/Ai-Indic-Voice-Assistent?style=flat-square&color=F4B942&label=Stars" alt="GitHub stars" /></a>
    <a href="https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent/network/members"><img src="https://img.shields.io/github/forks/Sayantanmaji2005/Ai-Indic-Voice-Assistent?style=flat-square&color=5B8DEF&label=Forks" alt="GitHub forks" /></a>
    <a href="https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent/issues"><img src="https://img.shields.io/github/issues/Sayantanmaji2005/Ai-Indic-Voice-Assistent?style=flat-square&color=E8795A&label=Issues" alt="GitHub issues" /></a>
  </p>
</div>

---

## ◈ About

**Indica AI** is a multilingual voice and search assistant for Indian languages. Type or speak a question, explore web and news results, analyze an image or document, and listen to a spoken response. The app combines a Next.js interface with configurable AI and search providers, and falls back to local or browser features where available.

<p align="center">
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#language-support">Languages</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#get-started">Get started</a> &nbsp;·&nbsp;
  <a href="#configuration">Configuration</a> &nbsp;·&nbsp;
  <a href="#api-routes">API routes</a>
</p>

## ✦ Features

| | Capability | What it does |
|:--:|---|---|
| <img src="https://api.iconify.design/lucide/languages.svg?color=%230d382d" width="22" alt="Languages" /> | **Multilingual assistant** | Detects and responds across 24 Indian and regional languages, with an automatic language option. |
| <img src="https://api.iconify.design/lucide/search.svg?color=%230d382d" width="22" alt="Search" /> | **Search modes** | AI answers, web search, deep search, news, images, and document workflows. |
| <img src="https://api.iconify.design/lucide/audio-lines.svg?color=%230d382d" width="22" alt="Audio" /> | **Voice input and playback** | Speech recognition and text-to-speech, with optional Groq/OpenAI transcription and ElevenLabs voice output. |
| <img src="https://api.iconify.design/lucide/scan-eye.svg?color=%230d382d" width="22" alt="Image analysis" /> | **Image and document analysis** | Add a file to a query for supported visual and document workflows. |
| <img src="https://api.iconify.design/lucide/waves.svg?color=%230d382d" width="22" alt="Voice cloning" /> | **Voice cloning** | Optional ElevenLabs voice cloning through the voice-clone API. |
| <img src="https://api.iconify.design/lucide/circle-user-round.svg?color=%230d382d" width="22" alt="Account" /> | **Accounts and chat history** | Google sign-in, conversation history, and a dashboard view. |
| <img src="https://api.iconify.design/lucide/smartphone.svg?color=%230d382d" width="22" alt="Installable app" /> | **Installable web app** | Includes a web manifest and service worker integration for supported browsers. |

> **Provider note:** Available features depend on the API keys you configure. Without keys, some parts of the app use local synthesis, browser speech, or preview/fallback providers.

## ⌘ Language support

Hindi · Bengali · Telugu · Marathi · Tamil · Gujarati · Kannada · Malayalam · Punjabi · Odia · Assamese · Urdu · Sanskrit · Bhojpuri · Maithili · Kashmiri · Nepali · Konkani · Sindhi · Dogri · Santali · Manipuri · Bodo · English

Language selection and detection logic lives in [`src/lib/languages.js`](src/lib/languages.js).

## ⎇ Architecture

```mermaid
flowchart LR
    U[Browser / PWA] --> W[Next.js App]
    W --> API[App Router API routes]
    API --> AI[LLM providers<br/>Groq · Gemini · OpenAI]
    API --> SEARCH[Search<br/>Tavily · preview fallback]
    API --> SPEECH[Speech<br/>Whisper · ElevenLabs · Edge TTS]
    API --> STORE[Storage<br/>MongoDB · local JSON]
    AI --> W
    SEARCH --> W
    SPEECH --> W
    STORE --> W
```

## ◈ Tech stack

<p>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat-square&logo=next.js" alt="Next.js App Router" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react" alt="React 19" /></a>
  <a href="https://lucide.dev/"><img src="https://img.shields.io/badge/Icons-Lucide-F06A6A?style=flat-square" alt="Lucide icons" /></a>
  <a href="https://www.mongodb.com/"><img src="https://img.shields.io/badge/Database-MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" /></a>
  <a href="https://groq.com/"><img src="https://img.shields.io/badge/Inference-Groq-F55036?style=flat-square" alt="Groq" /></a>
  <a href="https://tavily.com/"><img src="https://img.shields.io/badge/Search-Tavily-5B8DEF?style=flat-square" alt="Tavily" /></a>
  <a href="https://elevenlabs.io/"><img src="https://img.shields.io/badge/Voice-ElevenLabs-111111?style=flat-square" alt="ElevenLabs" /></a>
</p>

## ↗ Get started

### Requirements

- Node.js 20 or newer
- npm
- Optional provider accounts and API keys for hosted AI, search, speech, and database features

### Install and run

```bash
git clone https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent.git
cd Ai-Indic-Voice-Assistent
npm install
```

Copy `.env.example` to `.env.local`, add the provider keys you plan to use, then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm run start
```

## ⚙ Configuration

Start from [`.env.example`](.env.example). Values are server-side unless prefixed with `NEXT_PUBLIC_`. Keep secrets out of source control.

| Variable | Used for | Required? |
|---|---|:--:|
| `TAVILY_API_KEY` | Live web search | Optional |
| `GROQ_API_KEY`, `GROQ_MODEL` | AI responses and speech transcription | Optional |
| `GEMINI_API_KEY` | Gemini vision, AI, and image generation paths | Optional |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | OpenAI provider fallback | Optional |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Hosted text-to-speech and voice cloning | Optional |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in | Optional |
| `MONGODB_URI`, `AUTH_SESSION_SECRET` | MongoDB storage and session signing | Optional |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | Cloudflare image generation provider | Optional |
| `POLLINATIONS_API_KEY` | Optional image generation integration | Optional |

The app selects available providers based on configured credentials. Check [`src/app/api/health/route.js`](src/app/api/health/route.js) for the provider status response.

## ⌁ API routes

| Method | Route | Purpose |
|:--:|---|---|
| `POST` | `/api/search` | AI, web, deep, news, image, and document search modes |
| `POST` | `/api/stt` | Transcribe uploaded or recorded audio |
| `POST` | `/api/tts` | Generate spoken audio |
| `POST` | `/api/voice-clone` | Create a voice clone with a configured provider |
| `POST` | `/api/translate` | Translate text |
| `POST` | `/api/live-chat` | Conversational assistant endpoint |
| `GET` | `/api/health` | App and provider status |
| `GET/POST/PATCH/DELETE` | `/api/history` | Conversation history operations |
| `GET/POST/DELETE` | `/api/memory` | User memory operations |
| `GET` | `/api/auth/google/login` | Start Google OAuth sign-in |
| `GET` | `/api/auth/google/callback` | Complete Google OAuth sign-in |
| `POST` | `/api/auth/google/verify` | Verify the signed-in user |

## ◫ Project map

```text
src/
├── app/                 Pages, layouts, and API routes
├── components/          Interface and workspace components
├── hooks/               Browser interaction hooks
└── lib/                 Language, search, auth, and provider services
public/                  Brand assets, icons, and PWA files
.env.example             Local environment variable template
```

## ◉ Contributing

Issues and pull requests are welcome. Please open an [issue](https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent/issues) to report a bug or suggest an improvement, and use a focused pull request for code changes.

## ↗ Links

- [Repository](https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent)
- [Open issues](https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent/issues)
- [Create an issue](https://github.com/Sayantanmaji2005/Ai-Indic-Voice-Assistent/issues/new)

<div align="center">
  <sub>Made for India's many voices · Built by <a href="https://github.com/Sayantanmaji2005">Sayantan Maji</a></sub>
</div>
