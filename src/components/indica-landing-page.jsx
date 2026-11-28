"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Mic,
  Pause,
  Play,
  Plus,
  Minus,
  Radio,
  ShieldCheck,
  Zap,
  Sparkles,
  Globe2,
  FileText,
  AudioWaveform,
  Cpu,
  Layers,
  ScanLine,
  Workflow,
  Code2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useAudioPlayer } from "@/hooks/use-audio-player";

const SAMPLE_PROMPTS = [
  {
    text: "Plan my day around the weather and meetings.",
    lang: "en",
    label: "English",
    region: "Pan-India / Global",
    audioResponse:
      "Good morning! Expect clear skies with a pleasant 24 degrees in Delhi-NCR. I have spaced your afternoon meetings so you can take a walk.",
    category: "Daily Productivity",
  },
  {
    text: "आज सोने का भाव और बाजार की स्थिति क्या है?",
    lang: "hi",
    label: "हिन्दी",
    region: "North & Central India",
    audioResponse:
      "आज 24 कैरेट सोने का भाव लगभग 76 हजार 450 रुपये प्रति 10 ग्राम पर स्थिर बना हुआ है। शेयर बाजार आज 320 अंक ऊपर कारोबार कर रहा है।",
    category: "Financial Markets",
  },
  {
    text: "কলকাতার বর্তমান প্রধান খবর এবং আবহাওয়া বলো।",
    lang: "bn",
    label: "বাংলা",
    region: "West Bengal & Tripura",
    audioResponse:
      "কলকাতায় আজ আংশিক মেঘলা আকাশ। সর্বোচ্চ তাপমাত্রা থাকবে প্রায় 31 ডিগ্রি সেলসিয়াস। ভিক্টোরিয়া ও পার্ক স্ট্রিটে হালকা ট্রাফিক রয়েছে।",
    category: "City & News",
  },
  {
    text: "இன்றைய வானிலை மற்றும் முக்கிய செய்திகள் என்ன?",
    lang: "ta",
    label: "தமிழ்",
    region: "Tamil Nadu",
    audioResponse:
      "சென்னையில் இன்று லேசான மழைக்கு வாய்ப்புள்ளது. வெப்பநிலை 30 டிகிரியாக இருக்கும். மெட்ரோ பணிகள் காரணமாக அண்ணா சாலையில் மாற்றம் உள்ளது.",
    category: "Real-time Digest",
  },
  {
    text: "హైదరాబాద్‌లో ఈరోజు తాజా వాతావరణం ఎలా ఉంది?",
    lang: "te",
    label: "తెలుగు",
    region: "Telangana & AP",
    audioResponse:
      "హైదరాబాద్‌లో నేడు వాతావరణం ఆహ్లాదకరంగా ఉంటుంది. హైటెక్ సిటీ మరియు గచ్చిబౌలి మార్గంలో సాయంత్రం వేళల్లో సాధారణ ట్రాఫిక్ ఉండే అవకాశం ఉంది.",
    category: "Commute & Transit",
  },
  {
    text: "मुंबईतील आजचे हवामान आणि लोकल ट्रेनचे अपडेट काय आहे?",
    lang: "mr",
    label: "मराठी",
    region: "Maharashtra",
    audioResponse:
      "मुंबईत आज हवामान उष्ण व दमट राहील. वेस्टर्न आणि सेंट्रल लोकल सेवा सर्वसाधारण वेळापत्रकानुसार सुरळीत सुरू आहेत.",
    category: "Metropolitan Life",
  },
];

const DIGITAL_WORKERS = [
  {
    id: "aarav",
    name: "Aarav",
    role: "Hindi & North Regional Specialist",
    tag: "Colloquial Dialects",
    accent: "Awadhi, Bhojpuri & Hinglish",
    speed: "170ms",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    bio: "Understands authentic northern colloquial phrasing, code-switching, and regional idioms with zero transliteration lag.",
    sampleQuery: "आज 24 कैरेट सोने का भाव और बाजार की स्थिति क्या है?",
    lang: "hi",
  },
  {
    id: "ananya",
    name: "Ananya",
    role: "Bengali & Multimodal Medical Lead",
    tag: "Clinical & OCR",
    accent: "Kolkata & Eastern Dialects",
    speed: "165ms",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
    bio: "Specializes in patient prescriptions, lab reports, and complex documents, explaining every detail with human empathy.",
    sampleQuery: "কলকাতার বর্তমান প্রধান খবর এবং আবহাওয়া বলো।",
    lang: "bn",
  },
  {
    id: "kavitha",
    name: "Kavitha",
    role: "Tamil & Enterprise Operations",
    tag: "Corporate & Law",
    accent: "Pure Dravidian Phonetics",
    speed: "185ms",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    bio: "Trained on high-speed enterprise turn-taking, regulatory synthesis, and natural Tamil phonetics without accent distortion.",
    sampleQuery: "இன்றைய வானிலை மற்றும் முக்கிய செய்திகள் என்ன?",
    lang: "ta",
  },
  {
    id: "dev",
    name: "Dev",
    role: "Gujarati & Market Operations",
    tag: "Commerce & Trade",
    accent: "Western Indic Business",
    speed: "175ms",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    bio: "Automates real-time commodity monitoring, bilingual trade correspondence, and voice-to-spreadsheet pipelines.",
    sampleQuery: "Plan my day around the weather and meetings.",
    lang: "en",
  },
];

const METRICS_LIST = [
  { value: "13+", label: "Scheduled Indian Languages", hint: "Native accents, zero transliteration lag" },
  { value: "< 180ms", label: "Streaming Audio Latency", hint: "Faster than human conversational turn-taking" },
  { value: "100%", label: "Private Ephemeral RAM", hint: "Zero voice retention or public model training" },
  { value: "99.4%", label: "Hinglish & Dialect Accuracy", hint: "Trained on authentic colloquial speech" },
];

const CODE_EXAMPLES = {
  python: `import indica

# Initialize high-speed Indic Voice client
client = indica.VoiceClient(api_key="ind_live_...")

# Stream natural Hindi or Bengali response in <180ms
stream = client.speak(
    prompt="आज शाम के 5 बजे राहुल से मीटिंग सेट कर दो",
    language="hi-IN",
    voice="arjun-warm",
    stream=True
)

for audio_chunk in stream:
    audio_player.play(audio_chunk)`,
  node: `import { IndicaClient } from "@indica/ai";

const indica = new IndicaClient({ apiKey: process.env.INDICA_API_KEY });

// Realtime Indic Voice interaction session
const session = await indica.voice.startSession({
  language: "bn-IN", // Bengali
  mode: "hands-free",
  onTranscription: (text) => console.log("User said:", text),
  onSpeech: (audio) => playSpeaker(audio),
});`,
  curl: `curl https://api.indica.ai/v1/voice/converse \\
  -H "Authorization: Bearer ind_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "query": "இன்றைய செய்தி சுருக்கம்",
    "language": "ta-IN",
    "return_audio": true
  }'`,
};

const FAQS = [
  {
    question: "How does Indica understand Hinglish and mixed-language sentences?",
    answer:
      "Indica uses proprietary dual-token acoustic and semantic decoders trained specifically on multilingual Indic speech. When you blend English technical words with Hindi or Bengali grammar ('Meeting schedule kar do for tomorrow morning'), Indica understands the semantic intent without getting confused by code-switching.",
  },
  {
    question: "How does the Multimodal OCR & Document Scanner work?",
    answer:
      "You can upload or photograph medical lab reports, doctor prescriptions, invoices, or resumes. Indica uses high-precision local OCR and multimodal neural reasoning to extract tables and metrics, detect the document type, and explain everything warmly in your native language via voice.",
  },
  {
    question: "Do I need to pay or enter credit card details to use Indica?",
    answer:
      "Indica provides enterprise single sign-on via Google OAuth 2.0 without entering passwords or credit cards. Sign in to synchronize your multilingual voice history, custom prompts, and workspaces across devices securely.",
  },
  {
    question: "Is my voice or uploaded medical data stored on company servers?",
    answer:
      "Privacy is our founding principle. Real-time audio streams and uploaded documents are processed in temporary encrypted RAM buffers and wiped immediately after transcription and analysis. We do not store or sell your raw voice recordings.",
  },
  {
    question: "Which Indic languages are supported currently?",
    answer:
      "Indica currently provides end-to-end speech recognition and voice synthesis for 13+ languages: English, Hindi (हिन्दी), Bengali (বাংলা), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Gujarati (ગુજરાતી), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Punjabi (ਪੰਜਾਬੀ), Odia (ଓଡ଼ିଆ), Assamese, and Urdu.",
  },
  {
    question: "How is Indica different from Google Assistant, Siri, or Alexa?",
    answer:
      "Generic global voice assistants were built with English-first acoustics and treated Indic languages as secondary translations. Indica was engineered ground-up for Bharat—supporting rich regional colloquialisms, dialect nuances, multi-turn reasoning, and sub-200ms real-time audio playback.",
  },
];

// Pre-computed deterministic integer coordinates with GPU scale factors (120 FPS Zero-Lag)
const HERO_ACOUSTIC_PILLARS = Array.from({ length: 68 }, (_, i) => {
  const minH = Math.round(10 + Math.sin((i / 68) * Math.PI * 3) * 6 + ((i % 4) * 3));
  const maxH = Math.round(44 + Math.sin((i / 68) * Math.PI) * 72 + ((i % 6) * 8));
  const minScale = Math.max(0.12, Number((minH / maxH).toFixed(2)));
  return {
    id: i,
    delay: `${((i * 0.07) % 2.2).toFixed(2)}s`,
    duration: `${(1.3 + ((i * 13) % 19) * 0.07).toFixed(2)}s`,
    height: `${maxH}px`,
    minScale,
  };
});

export function IndicaLandingPage({ onLaunchApp, onLaunchLiveAssistant }) {
  const { openAuthModal, isAuthenticated } = useAuth();
  const { isSpeaking: isPlayingAudio, speak, stopAudio } = useAudioPlayer();

  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [activeCodeTab, setActiveCodeTab] = useState("python");
  const [copiedCode, setCopiedCode] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const containerRef = useRef(null);
  const currentPrompt = SAMPLE_PROMPTS[selectedPromptIdx];

  // Dynamic Scroll Unlock for smooth 120 FPS natural scrolling
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflowY;
    const prevBodyOverflow = document.body.style.overflowY;
    const prevHtmlHeight = document.documentElement.style.height;
    const prevBodyHeight = document.body.style.height;

    document.documentElement.style.overflowY = "auto";
    document.body.style.overflowY = "auto";
    document.documentElement.style.height = "auto";
    document.body.style.height = "auto";

    return () => {
      document.documentElement.style.overflowY = prevHtmlOverflow;
      document.body.style.overflowY = prevBodyOverflow;
      document.documentElement.style.height = prevHtmlHeight;
      document.body.style.height = prevBodyHeight;
    };
  }, []);

  // High-performance 120 FPS Scroll-driven Reveal Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    const revealElements = document.querySelectorAll(".scroll-reveal");
    revealElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  // Auth Gate: unauthenticated users open auth modal first
  const handleLaunchWithAuth = (query, language) => {
    stopAudio();
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (onLaunchApp) {
      onLaunchApp(query, language);
    }
  };

  const handleScrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNavClick = (e, targetId) => {
    e.preventDefault();
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleToggleAudio = () => {
    if (isPlayingAudio) {
      stopAudio();
    } else {
      void speak(currentPrompt.audioResponse, currentPrompt.lang);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(CODE_EXAMPLES[activeCodeTab]);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="editorial-page" ref={containerRef}>
      {/* =========================================================================
          1. FLOATING ROUNDED CAPSULE NAVIGATION BAR (FIXED TOP, PILL SHAPE)
          ========================================================================= */}
      <div className="floating-capsule-nav-wrapper">
        <header className="floating-capsule-nav">
          {/* Brand Left - Pure Stylized Designer Wordmark */}
          <div
            className="designer-brand-wordmark"
            onClick={handleScrollToTop}
            role="button"
            tabIndex={0}
            title="Indica AI"
          >
            <span className="wordmark-main">
              Indic<span className="wordmark-highlight">a</span>
            </span>
          </div>

          {/* Links Center */}
          <nav className="capsule-nav-links">
            <a
              href="#workers"
              onClick={(e) => handleNavClick(e, "workers")}
              className="capsule-nav-link"
            >
              Digital Workers
            </a>
            <a
              href="#capabilities"
              onClick={(e) => handleNavClick(e, "capabilities")}
              className="capsule-nav-link"
            >
              Capabilities
            </a>
            <a
              href="#playground"
              onClick={(e) => handleNavClick(e, "playground")}
              className="capsule-nav-link"
            >
              Voice Studio
            </a>
            <a
              href="#developers"
              onClick={(e) => handleNavClick(e, "developers")}
              className="capsule-nav-link"
            >
              Developers
            </a>
            <a
              href="#faq"
              onClick={(e) => handleNavClick(e, "faq")}
              className="capsule-nav-link"
            >
              FAQ
            </a>
          </nav>

          {/* Right Actions: Badge + Filled CTA */}
          <div className="capsule-nav-actions">
            <div className="capsule-badge-chip">
              <span>ENTERPRISE</span>
            </div>
            <button
              type="button"
              className="capsule-cta-btn"
              onClick={() => handleLaunchWithAuth()}
            >
              <Mic size={14} />
              <span className="capsule-cta-text">Talk to Indica</span>
              <span className="capsule-cta-text-mobile">Talk</span>
            </button>
          </div>
        </header>
      </div>

      {/* =========================================================================
          2. FULL-BLEED CINEMATIC TERRAIN HERO SECTION (SUNLIT DUNES & ACOUSTIC MESH)
          ========================================================================= */}
      <section className="editorial-hero-section">
        {/* Ambient Acoustic Soundwave Mesh */}
        <div className="hero-acoustic-mesh" aria-hidden="true">
          <div className="acoustic-wave-path" />
        </div>

        <div className="editorial-container editorial-hero-content">
          <h1 className="editorial-display-xl editorial-hero-title">
            Every Voice Has a Question.<br />
            INDICA Has the Answer.
          </h1>

          <p className="editorial-hero-subtitle">
            Indica replaces awkward machine transliteration with native acoustic reasoning.
            Speak in any Indian dialect—Indica retrieves live multi-engine evidence, analyzes
            dense documents, and speaks with human warmth.
          </p>

          <div className="editorial-hero-actions">
            <button
              type="button"
              className="editorial-pill-btn-white"
              onClick={() => {
                if (onLaunchLiveAssistant) onLaunchLiveAssistant();
                else handleLaunchWithAuth();
              }}
            >
              <Mic size={16} />
              <span>Talk to Indica Live</span>
            </button>

            <button
              type="button"
              className="editorial-pill-btn-outline-white"
              onClick={() => handleLaunchWithAuth()}
            >
              <span>Open Search Workspace</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* Live Acoustic Frequency Waveform Pillars (Rising upwards from bottom edge - Pure White, 120 FPS GPU Accelerated) */}
        <div className="hero-bottom-acoustic-pillars" aria-hidden="true" suppressHydrationWarning>
          {HERO_ACOUSTIC_PILLARS.map((p) => (
            <span
              key={p.id}
              className="hero-acoustic-pillar"
              suppressHydrationWarning
              style={{
                "--idx": p.id,
                "--delay": p.delay,
                "--duration": p.duration,
                "--h": p.height,
                "--min-scale": p.minScale,
              }}
            />
          ))}
        </div>
      </section>

      {/* =========================================================================
          3. EDITORIAL METRICS SPREAD BAND (BONE #f6f5f5, HAIRLINE DIVIDERS)
          ========================================================================= */}
      <section className="editorial-metrics-band">
        <div className="editorial-container">
          <div className="editorial-metrics-grid">
            {METRICS_LIST.map((metric, i) => (
              <div key={i} className={`editorial-metric-col scroll-reveal scroll-delay-${i + 1}`}>
                <div className="editorial-metric-val">{metric.value}</div>
                <div className="editorial-metric-label">{metric.label}</div>
                <div className="editorial-metric-sub">{metric.hint}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          4. FEATURED DIGITAL WORKERS (PORTRAIT CARDS, 32PX RADIUS, LIVE STATUS)
          ========================================================================= */}
      <section id="workers" className="editorial-workers-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal">
            <span className="editorial-eyebrow">Digital Workers</span>
            <h2 className="editorial-heading-lg">
              Specialized linguistic agents for every corner of Bharat.
            </h2>
          </div>

          <div className="editorial-workers-grid">
            {DIGITAL_WORKERS.map((worker, idx) => (
              <div key={worker.id} className={`editorial-worker-card scroll-reveal scroll-delay-${idx + 1}`}>
                <div className="editorial-worker-image-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={worker.image}
                    alt={worker.name}
                    className="editorial-worker-img"
                    loading="lazy"
                  />
                  <div className="editorial-worker-badge">
                    <span className="worker-status-dot" />
                    <span>Active • {worker.speed}</span>
                  </div>
                </div>

                <div className="editorial-worker-info">
                  <div className="editorial-worker-name">{worker.name}</div>
                  <div className="editorial-worker-role">{worker.role}</div>
                  <p className="editorial-worker-desc">{worker.bio}</p>

                  <button
                    type="button"
                    className="editorial-pill-btn-outline-black"
                    onClick={() => handleLaunchWithAuth(worker.sampleQuery, worker.lang)}
                  >
                    <span>Converse with {worker.name}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          5. PASTEL VARIANT FEATURE CARDS (THE ONLY COLOR PUNCTUATION ON LIGHT SPREAD)
          ========================================================================= */}
      <section id="capabilities" className="editorial-pastels-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal">
            <span className="editorial-eyebrow">Capabilities</span>
            <h2 className="editorial-heading-lg">
              Engineered with extreme acoustic rigor.
            </h2>
          </div>

          <div className="editorial-pastels-grid">
            {/* 1. Dusty Sky (#c5d5e8) */}
            <div className="editorial-pastel-card pastel-dusty-sky scroll-reveal scroll-delay-1">
              <div>
                <div className="editorial-pastel-tag">Multimodal Reasoning</div>
                <h3 className="editorial-pastel-heading">
                  Smart Document &amp; Medical OCR Scanner.
                </h3>
                <p className="editorial-pastel-body">
                  Upload patient prescriptions, blood panels, resumes, or financial bills.
                  Indica analyzes every cell and explains the document with human warmth in your mother tongue.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">100% Offline OCR</span>
                <ArrowUpRight size={18} />
              </div>
            </div>

            {/* 2. Mist Mint (#d4e6eb) */}
            <div className="editorial-pastel-card pastel-mist-mint scroll-reveal scroll-delay-2">
              <div>
                <div className="editorial-pastel-tag">Live Grounding</div>
                <h3 className="editorial-pastel-heading">
                  Real-time multi-engine evidence, zero hallucination.
                </h3>
                <p className="editorial-pastel-body">
                  Autonomous web crawlers cross-reference live commodity prices, cricket scores,
                  and local news across verified regional sources with full citation trails.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">Multi-Engine Verification</span>
                <ArrowUpRight size={18} />
              </div>
            </div>

            {/* 3. Wisteria (#efe5f9) */}
            <div className="editorial-pastel-card pastel-wisteria scroll-reveal scroll-delay-3">
              <div>
                <div className="editorial-pastel-tag">Acoustic Intelligence</div>
                <h3 className="editorial-pastel-heading">
                  Dialects, accents &amp; effortless code-switching.
                </h3>
                <p className="editorial-pastel-body">
                  From colloquial Delhi Hinglish to rural Bengali and Tanglish, Indica&apos;s dual-token
                  models eliminate accent penalties and awkward mishears.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">13+ Scheduled Languages</span>
                <ArrowUpRight size={18} />
              </div>
            </div>

            {/* 4. Desert Clay (#e7d3bf) */}
            <div className="editorial-pastel-card pastel-desert-clay scroll-reveal scroll-delay-4">
              <div>
                <div className="editorial-pastel-tag">Hands-Free Execution</div>
                <h3 className="editorial-pastel-heading">
                  Complete complex workflows without touching a screen.
                </h3>
                <p className="editorial-pastel-body">
                  Manage daily agendas, draft bilingual emails, inspect technical specs, and
                  summarize papers entirely through spoken conversational flow.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">Autonomous Workflows</span>
                <ArrowUpRight size={18} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          6. DARK NARRATIVE BAND (DEEP TEAL #0b252a, CONTINUOUS FLOWING MARQUEE)
          ========================================================================= */}
      <section className="editorial-narrative-section">
        <div className="editorial-container editorial-narrative-inner">
          <span className="editorial-eyebrow scroll-reveal" style={{ color: "var(--ed-mist-mint)" }}>
            The Architecture of Bharat
          </span>

          <h2 className="editorial-display editorial-narrative-title scroll-reveal">
            Designed for Bharat. Engineered with zero compromises.
          </h2>

          <p className="editorial-narrative-desc scroll-reveal">
            The first conversational AI built ground-up for the rich linguistic diversity,
            subtle tonal cadence, and real-world multi-dialect speech of the Indian subcontinent.
          </p>

          {/* Continuous Flowing Tag Marquee */}
          <div className="editorial-marquee-wrap">
            <div className="editorial-marquee-track">
              <span className="editorial-tag-pill">13+ Native Accents</span>
              <span className="editorial-tag-pill">100% Offline OCR</span>
              <span className="editorial-tag-pill">&lt; 180ms Neural Latency</span>
              <span className="editorial-tag-pill">Zero Data Retention</span>
              <span className="editorial-tag-pill">Dual-Token Acoustic Decoder</span>
              <span className="editorial-tag-pill">Groq LLaMA 3.3 70B</span>
              <span className="editorial-tag-pill">RAM-Only Vault</span>
              {/* Duplicate track for seamless infinite scroll */}
              <span className="editorial-tag-pill">13+ Native Accents</span>
              <span className="editorial-tag-pill">100% Offline OCR</span>
              <span className="editorial-tag-pill">&lt; 180ms Neural Latency</span>
              <span className="editorial-tag-pill">Zero Data Retention</span>
              <span className="editorial-tag-pill">Dual-Token Acoustic Decoder</span>
              <span className="editorial-tag-pill">Groq LLaMA 3.3 70B</span>
              <span className="editorial-tag-pill">RAM-Only Vault</span>
            </div>
          </div>

          <button
            type="button"
            className="editorial-pill-btn-white scroll-reveal"
            onClick={() => {
              if (onLaunchLiveAssistant) onLaunchLiveAssistant();
              else handleLaunchWithAuth();
            }}
          >
            <Mic size={16} />
            <span>Experience Indica Live</span>
          </button>
        </div>
      </section>

      {/* =========================================================================
          7. INTERACTIVE VOICE STUDIO / PLAYGROUND (SANDSTONE #f5ece5, DANCING EQ)
          ========================================================================= */}
      <section id="playground" className="editorial-studio-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal">
            <span className="editorial-eyebrow">Acoustic Studio</span>
            <h2 className="editorial-heading-lg">
              Hear the cadence in your language.
            </h2>
          </div>

          <div className="editorial-studio-card scroll-reveal">
            {/* Prompt Selector Pills */}
            <div className="editorial-prompt-pills">
              {SAMPLE_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`editorial-prompt-pill ${selectedPromptIdx === idx ? "active" : ""}`}
                  onClick={() => {
                    stopAudio();
                    setSelectedPromptIdx(idx);
                  }}
                >
                  <span>{prompt.label}</span>
                </button>
              ))}
            </div>

            {/* Spoken Query Display */}
            <div style={{ marginBottom: "24px" }}>
              <div className="editorial-caption" style={{ color: "#777", marginBottom: "8px" }}>
                Spoken Query • {currentPrompt.region}
              </div>
              <div className="editorial-heading" style={{ color: "var(--ed-obsidian)" }}>
                &ldquo;{currentPrompt.text}&rdquo;
              </div>
            </div>

            {/* Audio Synthesis Playback Box with Dancing EQ */}
            <div className="editorial-audio-player-box">
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <button
                  type="button"
                  className="editorial-pill-btn-black"
                  onClick={handleToggleAudio}
                  style={{ width: "48px", height: "48px", padding: 0 }}
                  title={isPlayingAudio ? "Pause speech" : "Play speech response"}
                >
                  {isPlayingAudio ? <Pause size={18} /> : <Play size={18} />}
                </button>
                <div>
                  <div style={{ fontFamily: "var(--ed-sans)", fontSize: "14px", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>{isPlayingAudio ? "Streaming Spoken Audio..." : "Indica Neural Audio Response"}</span>
                    {/* Dancing Equalizer Strip */}
                    <div className="studio-audio-eq-strip">
                      {[...Array(10)].map((_, i) => (
                        <span
                          key={i}
                          className={`studio-eq-bar ${isPlayingAudio ? "active" : ""}`}
                          style={{ animationDelay: `${(i * 0.08).toFixed(2)}s` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div style={{ fontFamily: "var(--ed-serif)", fontSize: "13.5px", color: "#666" }}>
                    {currentPrompt.label} ({currentPrompt.region}) • Ultra-Low Latency
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="editorial-pill-btn-outline-black"
                onClick={() => handleLaunchWithAuth(currentPrompt.text, currentPrompt.lang)}
              >
                <span>Ask this in Workspace</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          8. DEVELOPER API & SDK SECTION
          ========================================================================= */}
      <section id="developers" className="editorial-developer-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal">
            <span className="editorial-eyebrow">Developer Platform</span>
            <h2 className="editorial-heading-lg">
              Embed Indic voice intelligence in two lines of code.
            </h2>
          </div>

          <div className="editorial-code-block scroll-reveal">
            <div className="editorial-code-header">
              <div className="editorial-code-tabs">
                {["python", "node", "curl"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`editorial-code-tab ${activeCodeTab === tab ? "active" : ""}`}
                    onClick={() => setActiveCodeTab(tab)}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="editorial-pill-btn-outline-white"
                onClick={handleCopyCode}
                style={{ padding: "6px 14px", fontSize: "12px" }}
              >
                {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedCode ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <pre className="editorial-code-pre">
              <code>{CODE_EXAMPLES[activeCodeTab]}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* =========================================================================
          9. FAQ ACCORDION SECTION (BONE #f6f5f5)
          ========================================================================= */}
      <section id="faq" className="editorial-faq-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" style={{ textAlign: "center" }}>
            <span className="editorial-eyebrow">Answers</span>
            <h2 className="editorial-heading-lg">
              Frequently Asked Questions.
            </h2>
          </div>

          <div className="editorial-faq-list">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} className="editorial-faq-item scroll-reveal">
                  <button
                    type="button"
                    className="editorial-faq-trigger"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span className="editorial-faq-q">{faq.question}</span>
                    {isOpen ? <Minus size={20} /> : <Plus size={20} />}
                  </button>
                  {isOpen && (
                    <div className="editorial-faq-answer">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          10. EDITORIAL MAGAZINE FOOTER
          ========================================================================= */}
      <footer className="editorial-footer">
        <div className="editorial-container">
          <div className="editorial-footer-grid">
            <div>
              <div
                className="designer-brand-wordmark footer-brand-wordmark"
                style={{ marginBottom: "16px" }}
                onClick={handleScrollToTop}
                role="button"
                tabIndex={0}
              >
                <span className="wordmark-main">
                  Indic<span className="wordmark-highlight">a</span>
                </span>
                <span className="wordmark-badge">AI</span>
              </div>
              <p style={{ fontFamily: "var(--ed-serif)", fontSize: "14.5px", color: "#666", maxWidth: "320px", lineHeight: 1.5 }}>
                Autonomous Indic Voice Intelligence. Built ground-up for 1.4 billion people with native acoustics, multimodal reasoning, and zero latency.
              </p>
            </div>

            <div className="editorial-footer-links-col">
              <span className="editorial-caption">Platform</span>
              <a href="#workers" onClick={(e) => handleNavClick(e, "workers")} className="editorial-footer-link">
                Digital Workers
              </a>
              <a href="#capabilities" onClick={(e) => handleNavClick(e, "capabilities")} className="editorial-footer-link">
                Capabilities
              </a>
              <a href="#playground" onClick={(e) => handleNavClick(e, "playground")} className="editorial-footer-link">
                Voice Studio
              </a>
            </div>

            <div className="editorial-footer-links-col">
              <span className="editorial-caption">Developers</span>
              <a href="#developers" onClick={(e) => handleNavClick(e, "developers")} className="editorial-footer-link">
                Python SDK
              </a>
              <a href="#developers" onClick={(e) => handleNavClick(e, "developers")} className="editorial-footer-link">
                Node.js Client
              </a>
              <a href="#developers" onClick={(e) => handleNavClick(e, "developers")} className="editorial-footer-link">
                REST &amp; Streaming
              </a>
            </div>

            <div className="editorial-footer-links-col">
              <span className="editorial-caption">Security &amp; Legal</span>
              <span className="editorial-footer-link">RAM-Only Buffers</span>
              <span className="editorial-footer-link">Zero Data Retention</span>
              <Link href="/terms" className="editorial-footer-link" style={{ textDecoration: "none" }}>
                Terms of Service
              </Link>
              <Link href="/privacy" className="editorial-footer-link" style={{ textDecoration: "none" }}>
                Privacy Policy
              </Link>
            </div>
          </div>

          <div className="editorial-footer-bottom">
            <span>&copy; {new Date().getFullYear()} Indica AI Inc. All rights reserved.</span>
            <span>Designed for Bharat • High-Precision Neural Acoustics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
