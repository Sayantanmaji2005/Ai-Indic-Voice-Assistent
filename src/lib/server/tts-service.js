/**
 * Language-specific acoustic profiling:
 * Captures the unique vocal tone, pitch variation, emotional warmth,
 * and conversational cadence of each Indian language and English.
 */
const LANGUAGE_ACOUSTIC_PROFILES = {
    bn: {
        // Bengali: Lively, sweet, cheerful, natural ElevenLabs cadence
        stability: 0.35,
        similarity_boost: 0.80,
        style: 0.38,
        use_speaker_boost: true,
        currencyWord: "টাকা",
        percentWord: "শতাংশ",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    hi: {
        // Hindi: Energetic, enthusiastic, confident and natural human tone
        stability: 0.35,
        similarity_boost: 0.80,
        style: 0.40,
        use_speaker_boost: true,
        currencyWord: "रुपये",
        percentWord: "प्रतिशत",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    ta: {
        // Tamil: Warm, melodious, expressive, gentle feminine cadence
        stability: 0.36,
        similarity_boost: 0.82,
        style: 0.32,
        use_speaker_boost: true,
        currencyWord: "ரூபாய்",
        percentWord: "சதவீதம்",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    te: {
        // Telugu: Sweet, musical, gentle, flowing feminine cadence
        stability: 0.36,
        similarity_boost: 0.82,
        style: 0.34,
        use_speaker_boost: true,
        currencyWord: "రూపాయలు",
        percentWord: "శాతం",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    mr: {
        // Marathi: Warm, spirited, affectionate, natural conversational cadence
        stability: 0.36,
        similarity_boost: 0.82,
        style: 0.34,
        use_speaker_boost: true,
        currencyWord: "रुपये",
        percentWord: "टक्के",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    gu: {
        // Gujarati: Bright, sweet, welcoming, rhythmic conversational cadence
        stability: 0.35,
        similarity_boost: 0.82,
        style: 0.35,
        use_speaker_boost: true,
        currencyWord: "રૂપિયા",
        percentWord: "ટકા",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    pa: {
        // Punjabi: Warm, lively, affectionate, melodic cadence
        stability: 0.35,
        similarity_boost: 0.82,
        style: 0.36,
        use_speaker_boost: true,
        currencyWord: "ਰੁਪਏ",
        percentWord: "ਫੀਸਦੀ",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    kn: {
        // Kannada: Gentle, sweet, expressive, calm feminine cadence
        stability: 0.37,
        similarity_boost: 0.82,
        style: 0.30,
        use_speaker_boost: true,
        currencyWord: "ರೂಪಾಯಿ",
        percentWord: "ಪ್ರತಿಶತ",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    ml: {
        // Malayalam: Smooth, melodious, gentle, soothing cadence
        stability: 0.37,
        similarity_boost: 0.82,
        style: 0.30,
        use_speaker_boost: true,
        currencyWord: "രൂപ",
        percentWord: "ശതമാനം",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    or: {
        // Odia: Sweet, lyrical, gentle, melodic feminine cadence
        stability: 0.36,
        similarity_boost: 0.82,
        style: 0.34,
        use_speaker_boost: true,
        currencyWord: "ଟଙ୍କା",
        percentWord: "ପ୍ରତିଶତ",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    ur: {
        // Urdu: Poetic, soft, refined, graceful human rhythm
        stability: 0.36,
        similarity_boost: 0.82,
        style: 0.36,
        use_speaker_boost: true,
        currencyWord: "روپے",
        percentWord: "فیصد",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
    en: {
        // English: Expressive, warm, natural girl peer cadence with subtle intonation bounce
        stability: 0.35,
        similarity_boost: 0.84,
        style: 0.34,
        use_speaker_boost: true,
        currencyWord: "rupees",
        percentWord: "percent",
        preferredVoice: "cgSgspJ2msm6clMCkdW9",
    },
};
const NATIVE_INDIC_NEURAL_VOICES = {
    bn: "bn-IN-TanishaaNeural",            // Authentic Bengali Female (Warm, sweet, natural colloquial cadence)
    hi: "hi-IN-SwaraNeural",               // Authentic Indian Hindi Female (Smooth unbroken cadence, warm natural pitch)
    en: "en-IN-NeerjaExpressiveNeural",    // Authentic Expressive Indian English Female (Friendly, sweet Indian inflection)
    ta: "ta-IN-PallaviNeural",             // Authentic Tamil Female
    te: "te-IN-ShrutiNeural",              // Authentic Telugu Female
    mr: "mr-IN-AarohiNeural",              // Authentic Marathi Female
    gu: "gu-IN-DhwaniNeural",              // Authentic Gujarati Female
    kn: "kn-IN-SapnaNeural",               // Authentic Kannada Female
    ml: "ml-IN-SobhanaNeural",             // Authentic Malayalam Female
    pa: null,                              // No female Edge pa-IN voice; routes to sweet female Google pa fallback
    ur: "ur-IN-GulNeural",                 // Authentic Urdu Female
    ne: "ne-NP-HemkalaNeural",             // Authentic Nepali Female
    or: "bn-IN-TanishaaNeural",            // Odia closest high-fidelity Eastern Indic neural sibling
    as: "bn-IN-TanishaaNeural",            // Assamese closest high-fidelity Eastern Indic neural sibling
    mni: "bn-IN-TanishaaNeural",           // Manipuri Eastern Indic sibling
    kok: "mr-IN-AarohiNeural",             // Konkani Western Indic neural sibling
    bho: "hi-IN-SwaraNeural",              // Bhojpuri Devanagari neural sibling
    mai: "hi-IN-SwaraNeural",              // Maithili Devanagari neural sibling
    sa: "hi-IN-SwaraNeural",               // Sanskrit Devanagari neural sibling
    doi: "hi-IN-SwaraNeural",              // Dogri Devanagari neural sibling
    brx: "hi-IN-SwaraNeural",              // Bodo Devanagari neural sibling
    sat: "hi-IN-SwaraNeural",              // Santali sibling
    ks: "ur-IN-GulNeural",                 // Kashmiri Perso-Arabic/Hindustani neural sibling
    sd: "hi-IN-SwaraNeural",               // Sindhi sibling
};

const GOOGLE_TTS_LANG_FALLBACK = {
    en: "en-IN",
    bho: "hi",
    mai: "hi",
    doi: "hi",
    brx: "hi",
    sat: "hi",
    ks: "ur",
    sd: "hi",
    kok: "mr",
    mni: "bn",
};

// Eleven v4 Turbo can enforce the language for native pronunciation. Languages
// without a direct ISO code supported by the model use their closest script or
// spoken-language fallback while keeping their own voice profile and override.
const ELEVENLABS_LANGUAGE_CODES = {
    bho: "hi",
    mai: "hi",
    sa: "hi",
    sat: "hi",
    brx: "hi",
    mni: "bn",
};

function normLanguageEnvCode(langCode) {
    return String(langCode || "").replace(/[^a-z0-9]/gi, "").toUpperCase();
}

function getEmotionProsodyProfile(emotion = "", voiceTelemetry = null) {
    const clean = String(emotion || "").toLowerCase().trim();
    const fatigueScore = Math.max(0, Math.min(100, Number(voiceTelemetry?.fatigueScore) || 0));
    const stressLevel = String(voiceTelemetry?.stressLevel || "").toLowerCase().trim();
    const isVisuallyStrained = fatigueScore >= 55 || stressLevel === "fatigued" || stressLevel === "strained";

    // Smooth natural feminine pitch contours without artificial squeezing or clipping
    if (isVisuallyStrained || clean === "sad" || clean === "tired" || clean === "stressed" || clean === "frustrated" || clean === "tender" || clean === "caring" || clean === "concerned") {
        const veryTired = fatigueScore >= 75 || clean === "tired" || clean === "sad";
        return {
            edgePitch: veryTired ? "+2Hz" : "+3Hz",
            edgePitchExpressive: "+1Hz",
            edgeRate: veryTired ? "-5%" : "-4%",
            edgeVolume: "+0%",
            targetSpeed: veryTired ? 0.90 : 0.94,
            stabilityDelta: veryTired ? 0.12 : 0.08,
            styleDelta: -0.04,
            preferGentlePause: true,
        };
    }
    if (clean === "happy" || clean === "excited" || clean === "overjoyed" || clean === "proud" || clean === "playful") {
        return {
            edgePitch: "+6Hz",
            edgePitchExpressive: "+3Hz",
            edgeRate: "+1%",
            edgeVolume: "+1%",
            targetSpeed: 1.05,
            stabilityDelta: -0.08,
            styleDelta: 0.16,
            preferGentlePause: false,
        };
    }
    if (clean === "touched" || clean === "warm" || clean === "peaceful") {
        return {
            edgePitch: "+4Hz",
            edgePitchExpressive: "+2Hz",
            edgeRate: "-2%",
            edgeVolume: "+0%",
            targetSpeed: 0.97,
            stabilityDelta: 0.02,
            styleDelta: 0.10,
            preferGentlePause: false,
        };
    }
    return {
        edgePitch: "+4Hz",
        edgePitchExpressive: "+2Hz",
        edgeRate: "-1%",
        edgeVolume: "+0%",
        targetSpeed: 1.0,
        stabilityDelta: -0.02,
        styleDelta: 0.06,
        preferGentlePause: false,
    };
}

const ELEVEN_COOLDOWN_MS = 10 * 60 * 1000;
const GEMINI_COOLDOWN_MS = 10 * 1000; // Ultra-short 10s guard ONLY if all Gemini TTS models throttle simultaneously
const GROQ_TTS_COOLDOWN_MS = 15 * 60 * 1000;
const PERMANENT_GEMINI_VOICE_BY_LANG = {
    hi: "Leda",  // Permanently locked cute natural Indian girl voice for Hindi & Hinglish
    bho: "Leda",
    mai: "Leda",
    sa: "Leda",
    doi: "Leda",
    brx: "Leda",
    sat: "Leda",
    sd: "Leda",
    ne: "Leda",
};
const HINGLISH_DETECTION_RX = /[\u0900-\u097F]|\b(?:kya|hai|haan|nahi|nhi|tum|aap|yaar|karo|kardo|achha|accha|suno|bolo|abhi|toh|arey|arre|main|mera|meri|tere|tujhe|kaisa|kaisi|kaise|theek|thik|chalo|ruko|paani|khana|neend)\b/i;
let elevenCooldownUntil = 0;
let elevenCooldownKey = "";
const geminiModelCooldownUntil = new Map();
const GEMINI_TTS_MODELS = [
    "gemini-3.8-flash-tts",
    "gemini-3.8-flash-lite-tts",
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-flash-preview-tts",
    "gemini-2.5-pro-preview-tts",
];
const GEMINI_LIVE_AUDIO_MODELS = [
    "gemini-4-live",
    "gemini-3.8-live",
    "gemini-3.1-flash-live-preview",
];
let geminiCooldownUntil = 0;
let geminiCooldownKey = "";
let groqTtsCooldownUntil = 0;
let groqTtsCooldownKey = "";
const ttsShortPhraseCache = new Map();

function getCachedShortTts(key) {
    return ttsShortPhraseCache.get(key) || null;
}

function setCachedShortTts(key, value) {
    if (!key || !value) return;
    if (ttsShortPhraseCache.size >= 36) {
        const oldestKey = ttsShortPhraseCache.keys().next().value;
        if (oldestKey) ttsShortPhraseCache.delete(oldestKey);
    }
    ttsShortPhraseCache.set(key, value);
}

function parsePcmSampleRate(mimeType = "") {
    const match = String(mimeType || "").match(/rate=(\d+)/i);
    const parsed = match ? Number(match[1]) : 24000;
    return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 48000 ? parsed : 24000;
}

function pcm16MonoToWavBuffer(rawPcmBuffer, sampleRate = 24000) {
    const pcm = Buffer.isBuffer(rawPcmBuffer) ? Buffer.from(rawPcmBuffer) : Buffer.from(rawPcmBuffer);
    const len = pcm.length - (pcm.length % 2);
    if (len <= 0) return null;

    // Gentle 5ms linear fade-in / 8ms fade-out on 16-bit PCM samples eliminates playback start/end clicks
    const fadeInSamples = Math.min(Math.floor(sampleRate * 0.005), Math.floor(len / 4));
    const fadeOutSamples = Math.min(Math.floor(sampleRate * 0.008), Math.floor(len / 4));
    for (let i = 0; i < fadeInSamples; i++) {
        const gain = i / Math.max(1, fadeInSamples);
        const s = Math.round(pcm.readInt16LE(i * 2) * gain);
        pcm.writeInt16LE(Math.max(-32768, Math.min(32767, s)), i * 2);
    }
    const totalSamples = Math.floor(len / 2);
    for (let i = 0; i < fadeOutSamples; i++) {
        const idx = (totalSamples - 1 - i) * 2;
        const gain = i / Math.max(1, fadeOutSamples);
        const s = Math.round(pcm.readInt16LE(idx) * gain);
        pcm.writeInt16LE(Math.max(-32768, Math.min(32767, s)), idx);
    }

    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + len, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);       // PCM subchunk size
    header.writeUInt16LE(1, 20);        // AudioFormat = 1 (PCM)
    header.writeUInt16LE(1, 22);        // NumChannels = 1 (Mono)
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28); // ByteRate = SampleRate * 2
    header.writeUInt16LE(2, 32);        // BlockAlign = 2
    header.writeUInt16LE(16, 34);       // BitsPerSample = 16
    header.write("data", 36);
    header.writeUInt32LE(len, 40);
    return Buffer.concat([header, pcm.subarray(0, len)]);
}

function buildGeminiDirectorText(cleanText, langCode = "hi", emotion = "", voiceTelemetry = null) {
    const clean = String(emotion || "").toLowerCase().trim();
    const textStr = String(cleanText || "").trim();
    const effectiveLang =
        langCode === "hi" || (langCode === "en" && HINGLISH_DETECTION_RX.test(textStr))
            ? "hi"
            : langCode;

    const fatigueScore = Math.max(0, Math.min(100, Number(voiceTelemetry?.fatigueScore) || 0));
    const stressLevel = String(voiceTelemetry?.stressLevel || "").toLowerCase().trim();
    const isTiredOrSoft =
        fatigueScore >= 55 ||
        stressLevel === "fatigued" ||
        stressLevel === "strained" ||
        ["sad", "tired", "stressed", "frustrated", "tender", "caring", "concerned"].includes(clean);

    // Keep ONE consistent sweet young Indian girl vocal timbre/identity across every single turn
    // so the voice never morphs or sounds like a different person; modulate only subtle emotional nuance.
    const subtleFeeling = isTiredOrSoft
        ? "with a slightly gentler, caring, reassuring softness"
        : ["happy", "excited", "overjoyed", "proud", "playful"].includes(clean)
        ? "with a light, sweet smile and playful warmth"
        : "with relaxed, affectionate everyday warmth";

    const langNames = {
        hi: "Hindi / Hinglish",
        bn: "Bengali / Banglish",
        en: "natural Indian English",
        mr: "Marathi",
        ta: "Tamil",
        te: "Telugu",
        gu: "Gujarati",
        pa: "Punjabi",
        kn: "Kannada",
        ml: "Malayalam",
        ur: "Urdu",
        or: "Odia",
    };
    const langHint = langNames[effectiveLang] || "natural conversational phrasing";

    return `Perform ONLY the exact spoken dialogue inside quotes in ${langHint}, keeping the exact same consistent voice: a cute, sweet, warm young Indian girl speaking naturally on a voice call ${subtleFeeling}, with natural soft breath pauses and authentic human rhythm. Never read these instructions aloud:\n"${textStr}"`;
}

function escapeEdgeXml(str = "") {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .trim();
}

export class ServerTtsService {
    /**
     * Prepares clean, natural spoken text for lifelike human voice synthesis
     * with language-specific prosody, natural breath pauses, and colloquial rhythm.
     */
    static sanitizeTextForSpeech(rawText, langCode = "hi") {
        if (!rawText)
            return "";
        const profile = LANGUAGE_ACOUSTIC_PROFILES[langCode] || LANGUAGE_ACOUSTIC_PROFILES.hi;
        return (rawText
            // Remove markdown headers, bold, italics, code blocks
            .replace(/#{1,6}\s+/g, "")
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/\*([^*]+)\*/g, "$1")
            .replace(/`([^`]+)`/g, "$1")
            // Remove citations like [1], [2], [Source 1], (1)
            .replace(/\[\d+\]/g, "")
            .replace(/\[Source\s+\d+\]/gi, "")
            // Convert parenthesized clarifications into natural spoken clause pauses
            .replace(/\(([^)]+)\)/g, ", $1, ")
            // Remove remaining isolated citation parentheses
            .replace(/\(\d+\)/g, "")
            // Remove URLs
            .replace(/https?:\/\/\S+/g, "")
            // Clean bullet symbols to natural pauses
            .replace(/^[\s*•-]+\s*/gm, "")
            // Clean units and abbreviations for natural speech
            .replace(/\bkm\/h\b/gi, langCode === "bn" ? "কিলোমিটার প্রতি ঘণ্টা" : langCode === "hi" ? "किलोमीटर प्रति घंटा" : "kilometer per hour")
            .replace(/\bkm\/hr\b/gi, langCode === "bn" ? "কিলোমিটার প্রতি ঘণ্টা" : langCode === "hi" ? "किलोमीटर प्रति घंटा" : "kilometer per hour")
            .replace(/(\d+)\s*°C/gi, langCode === "bn" ? "$1 ডিগ্রি সেলসিয়াস" : langCode === "hi" ? "$1 डिग्री सेल्सियस" : "$1 degrees Celsius")
            .replace(/(\d+)\s*kg\b/gi, langCode === "bn" ? "$1 কেজি" : langCode === "hi" ? "$1 किलो" : "$1 kilograms")
            .replace(/(\d+)\s*km\b/gi, langCode === "bn" ? "$1 কিলোমিটার" : langCode === "hi" ? "$1 किलोमीटर" : "$1 kilometers")
            // Convert dash pauses to comma pauses for natural prosody
            .replace(/\s+[—–-]\s+/g, ", ")
            // Convert colons and semicolons before explanations into gentle pauses
            .replace(/:\s+/g, ", ")
            .replace(/;\s+/g, ", ")
            // Convert currency symbols to natural spoken words in the target language
            .replace(/₹\s*(\d[\d,.]*)/g, `$1 ${profile.currencyWord}`)
            .replace(/(\d+)\s*%/g, `$1 ${profile.percentWord}`)
            // Replace ampersands cleanly for natural spoken pronunciation
            .replace(/\s+&\s+/g, langCode === "bn" ? " আর " : langCode === "hi" ? " और " : " and ")
            // Normalize danda (।) with breath pause
            .replace(/([।])\s*/g, "$1 ")
            // Preserve gentle 3-dot ellipses for natural human pauses; collapse excessive dots
            .replace(/\.{4,}/g, "...")
            // Replace multiple newlines with a natural breath pause
            .replace(/\n{2,}/g, ". ")
            .replace(/\n/g, ", ")
            // Remove emojis and decorative symbols that cause vocal stutter
            .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "")
            // Normalize multiple spaces and punctuation
            .replace(/\s+/g, " ")
            .replace(/,\s*,/g, ",")
            .replace(/\.\s*\./g, ".")
            .trim()
            .slice(0, 1800));
    }
    /**
     * Generates authentic, colloquial native speech via Google Indic Neural TTS.
     * Provides genuine native pronunciation with zero foreign accent.
     * Supports: bn (Bengali), hi (Hindi), ta (Tamil), te (Telugu), mr (Marathi),
     * gu (Gujarati), kn (Kannada), ml (Malayalam), pa (Punjabi), or (Odia), ur (Urdu), en (English).
     */
    static async synthesizeNativeIndic(text, langCode) {
        try {
            // Split into bite-sized spoken phrases by punctuation (।, ., ?, !, ,, ;)
            const rawSentences = text
                .split(/(?<=[।\.\?\!\,\;])\s+/)
                .map((s) => s.trim())
                .filter((s) => s.length > 0);
            // Group phrases into chunks under 180 chars for TTS endpoint
            const chunks = [];
            let current = "";
            for (const sentence of rawSentences) {
                if ((current + " " + sentence).length <= 180) {
                    current = current ? current + " " + sentence : sentence;
                }
                else {
                    if (current)
                        chunks.push(current);
                    if (sentence.length > 180) {
                        const parts = sentence.match(/.{1,160}(\s|$)/g) || [sentence];
                        for (const p of parts) {
                            if (p.trim())
                                chunks.push(p.trim());
                        }
                        current = "";
                    }
                    else {
                        current = sentence;
                    }
                }
            }
            if (current)
                chunks.push(current);
            if (chunks.length === 0)
                return null;
            const audioBuffers = [];
            for (const chunk of chunks) {
                const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${encodeURIComponent(langCode)}&client=tw-ob`;
                const res = await fetch(url, {
                    headers: {
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
                    },
                    cache: "no-store",
                    signal: AbortSignal.timeout(6000),
                });
                if (res.ok) {
                    const buf = Buffer.from(await res.arrayBuffer());
                    audioBuffers.push(buf);
                }
            }
            if (audioBuffers.length === 0)
                return null;
            const combined = Buffer.concat(audioBuffers);
            return combined.buffer.slice(combined.byteOffset, combined.byteOffset + combined.byteLength);
        }
        catch (err) {
            console.warn("Native Indic TTS failed:", err);
            return null;
        }
    }
    /**
     * Generates ultra-realistic human audio buffer via ElevenLabs API
     * dynamically tuned with language-specific acoustic tone, pitch stability, and conversational expressiveness.
     */
    static async synthesizeElevenLabs(text, langCode, customVoiceId, emotion = "", voiceTelemetry = null) {
        const apiKey = String(process.env.ELEVENLABS_API_KEY || "").trim().replace(/^["']|["']$/g, "");
        if (!apiKey)
            return null;
        if (elevenCooldownKey === apiKey && Date.now() < elevenCooldownUntil) {
            return null;
        }
        const profile = LANGUAGE_ACOUSTIC_PROFILES[langCode] || LANGUAGE_ACOUSTIC_PROFILES.hi;
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        const languageVoiceId = process.env[`ELEVENLABS_VOICE_ID_${normLanguageEnvCode(langCode)}`];
        const voiceId = customVoiceId || languageVoiceId || process.env.ELEVENLABS_VOICE_ID || profile.preferredVoice || "cgSgspJ2msm6clMCkdW9";
        const preferredModel = process.env.ELEVENLABS_TTS_MODEL || "eleven_v4_turbo";
        const baseModels = [...new Set([preferredModel, "eleven_v3", "eleven_multilingual_v2"])]
            .filter((model) => model !== "eleven_flash_v2_5");
        // When pacing needs explicit soothing/bright adjustment (from camera fatigue or strong emotion),
        // let multilingual_v2 (which supports explicit speed tuning) lead if preferred fails or when gentle pacing is active.
        const models = emotionProsody.targetSpeed !== 1.0 && baseModels.includes("eleven_multilingual_v2")
            ? [...new Set(["eleven_multilingual_v2", ...baseModels])]
            : baseModels;

        for (const modelId of models) {
            const isV4 = modelId.startsWith("eleven_v4");
            const isMultilingualV2 = modelId === "eleven_multilingual_v2";
            const tunedStability = Math.max(0.22, Math.min(0.82, profile.stability + emotionProsody.stabilityDelta));
            const tunedStyle = Math.max(0.05, Math.min(0.68, profile.style + emotionProsody.styleDelta));
            const voiceSettings = {
                stability: Number(tunedStability.toFixed(2)),
                similarity_boost: profile.similarity_boost,
            };
            if (!isV4) {
                voiceSettings.style = Number(tunedStyle.toFixed(2));
                voiceSettings.use_speaker_boost = false;
            }
            // Dynamically tune ElevenLabs pacing speed on v2/v3 models based on emotion + camera fatigue telemetry.
            if (!isV4 && Number.isFinite(emotionProsody.targetSpeed)) {
                voiceSettings.speed = Number(Math.max(0.85, Math.min(1.12, emotionProsody.targetSpeed)).toFixed(2));
            }

            try {
                const query = new URLSearchParams({ output_format: "mp3_44100_128" });
                if (!isV4) query.set("optimize_streaming_latency", "2");
                const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?${query}`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "xi-api-key": apiKey,
                        Accept: "audio/mpeg",
                    },
                    body: JSON.stringify({
                        text,
                        model_id: modelId,
                        ...(!isMultilingualV2 ? { language_code: ELEVENLABS_LANGUAGE_CODES[langCode] || langCode } : {}),
                        voice_settings: voiceSettings,
                    }),
                    signal: AbortSignal.timeout(10000),
                });
                if (response.ok) {
                    elevenCooldownUntil = 0;
                    return await response.arrayBuffer();
                }

                // A model/voice compatibility rejection can use the next supported model.
                // Auth (401/403) and quota/rate-limit (429) failures trigger a temporary cooldown
                // so subsequent turns skip straight to Edge Neural without extra latency or log spam.
                if (response.status === 401 || response.status === 403 || response.status === 429) {
                    elevenCooldownKey = apiKey;
                    elevenCooldownUntil = Date.now() + ELEVEN_COOLDOWN_MS;
                    console.warn("ElevenLabs TTS unavailable (activating 10m Edge Neural fallback):", {
                        status: response.status,
                        language: langCode,
                        model: modelId,
                        customVoice: Boolean(customVoiceId),
                    });
                    return null;
                }

                console.warn("ElevenLabs TTS request failed:", {
                    status: response.status,
                    language: langCode,
                    model: modelId,
                    customVoice: Boolean(customVoiceId),
                });
                if (response.status !== 400 && response.status !== 422) return null;
            } catch (error) {
                console.warn("ElevenLabs TTS request error:", error?.message || "Unknown request error");
                return null;
            }
        }
        return null;
    }
    /**
     * Generates genuine native human speech using studio-grade Indic Neural Models.
     * Provides authentic pronunciation, sweet cadence, and natural Indian vocal inflection
     * (Tanishaa for Bengali, Swara for Hindi, Neerja for Indian English, etc.).
     */
    /**
     * Generates smooth, zero-splice continuous speech via Microsoft Edge Neural voices
     * tuned with youthful sweet head-voice lift (+6Hz..+10Hz) and expressive phrasing.
     */
    static async synthesizeEdgeNeural(text, langCode, emotion = "", voiceTelemetry = null) {
        const effectiveLang =
            langCode === "hi" || (langCode === "en" && HINGLISH_DETECTION_RX.test(text))
                ? "hi"
                : langCode;
        const voice = Object.prototype.hasOwnProperty.call(NATIVE_INDIC_NEURAL_VOICES, effectiveLang)
            ? NATIVE_INDIC_NEURAL_VOICES[effectiveLang]
            : NATIVE_INDIC_NEURAL_VOICES.hi;
        if (!voice) return null;

        const { MsEdgeTTS, OUTPUT_FORMAT } = await import("msedge-tts");
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        const safeText = escapeEdgeXml(text);
        if (!safeText) return null;

        const pitch = voice.includes("Expressive")
            ? (emotionProsody.edgePitchExpressive || "+2Hz")
            : emotionProsody.edgePitch;
        let tts = null;
        try {
            tts = new MsEdgeTTS();
            await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
            const { audioStream } = tts.toStream(safeText, {
                pitch,
                rate: emotionProsody.edgeRate,
                volume: emotionProsody.edgeVolume || "+0%",
            });
            const chunks = [];
            return await new Promise((resolve) => {
                const closeSafely = () => {
                    try {
                        tts?.close?.();
                    } catch {
                        // ignore
                    }
                };
                const timeout = setTimeout(() => {
                    try {
                        audioStream.destroy();
                    } catch {
                        // ignore
                    }
                    closeSafely();
                    resolve(null);
                }, 12000);
                audioStream.on("data", (chunk) => chunks.push(chunk));
                audioStream.on("end", () => {
                    clearTimeout(timeout);
                    closeSafely();
                    if (!chunks.length) return resolve(null);
                    const combined = Buffer.concat(chunks);
                    resolve(combined.buffer.slice(combined.byteOffset, combined.byteOffset + combined.byteLength));
                });
                audioStream.on("error", () => {
                    clearTimeout(timeout);
                    closeSafely();
                    resolve(null);
                });
            });
        } catch {
            try {
                tts?.close?.();
            } catch {
                // ignore
            }
            return null;
        }
    }

    /**
     * Progressive streaming variant of ElevenLabs TTS (/stream endpoint for low time-to-first-audio).
     */
    static async synthesizeElevenLabsStream(text, langCode, customVoiceId, emotion = "", voiceTelemetry = null) {
        const apiKey = String(process.env.ELEVENLABS_API_KEY || "").trim().replace(/^["']|["']$/g, "");
        if (!apiKey) return null;
        if (elevenCooldownKey === apiKey && Date.now() < elevenCooldownUntil) {
            return null;
        }
        const profile = LANGUAGE_ACOUSTIC_PROFILES[langCode] || LANGUAGE_ACOUSTIC_PROFILES.hi;
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        const languageVoiceId = process.env[`ELEVENLABS_VOICE_ID_${normLanguageEnvCode(langCode)}`];
        const voiceId = customVoiceId || languageVoiceId || process.env.ELEVENLABS_VOICE_ID || profile.preferredVoice || "cgSgspJ2msm6clMCkdW9";
        const preferredModel = process.env.ELEVENLABS_TTS_MODEL || "eleven_v4_turbo";
        const baseModels = [...new Set([preferredModel, "eleven_v3", "eleven_multilingual_v2"])]
            .filter((model) => model !== "eleven_flash_v2_5");
        const models = emotionProsody.targetSpeed !== 1.0 && baseModels.includes("eleven_multilingual_v2")
            ? [...new Set(["eleven_multilingual_v2", ...baseModels])]
            : baseModels;

        for (const modelId of models) {
            const isV4 = modelId.startsWith("eleven_v4");
            const isMultilingualV2 = modelId === "eleven_multilingual_v2";
            const tunedStability = Math.max(0.22, Math.min(0.82, profile.stability + emotionProsody.stabilityDelta));
            const tunedStyle = Math.max(0.05, Math.min(0.68, profile.style + emotionProsody.styleDelta));
            const voiceSettings = {
                stability: Number(tunedStability.toFixed(2)),
                similarity_boost: profile.similarity_boost,
            };
            if (!isV4) {
                voiceSettings.style = Number(tunedStyle.toFixed(2));
                voiceSettings.use_speaker_boost = false;
                if (Number.isFinite(emotionProsody.targetSpeed)) {
                    voiceSettings.speed = Number(Math.max(0.85, Math.min(1.12, emotionProsody.targetSpeed)).toFixed(2));
                }
            }

            try {
                const query = new URLSearchParams({
                    output_format: "mp3_44100_128",
                    optimize_streaming_latency: "3",
                });
                const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream?${query}`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "xi-api-key": apiKey,
                        Accept: "audio/mpeg",
                    },
                    body: JSON.stringify({
                        text,
                        model_id: modelId,
                        ...(!isMultilingualV2 ? { language_code: ELEVENLABS_LANGUAGE_CODES[langCode] || langCode } : {}),
                        voice_settings: voiceSettings,
                    }),
                    signal: AbortSignal.timeout(10000),
                });
                if (response.ok && response.body) {
                    elevenCooldownUntil = 0;
                    return { stream: response.body, provider: "elevenlabs-stream" };
                }

                if (response.status === 401 || response.status === 403 || response.status === 429) {
                    elevenCooldownKey = apiKey;
                    elevenCooldownUntil = Date.now() + ELEVEN_COOLDOWN_MS;
                    console.warn("ElevenLabs TTS stream unavailable (activating 10m Edge Neural fallback):", {
                        status: response.status,
                        language: langCode,
                        model: modelId,
                    });
                    return null;
                }
                if (response.status !== 400 && response.status !== 422) return null;
            } catch {
                return null;
            }
        }
        return null;
    }

    /**
     * Progressive unbroken Edge Neural stream: forwards real-time MP3 frames immediately
     * without clause splicing or artificial silence gaps (~500ms TTFB, sweet youthful pitch).
     */
    static async synthesizeEdgeNeuralStream(text, langCode, emotion = "", voiceTelemetry = null) {
        const effectiveLang =
            langCode === "hi" || (langCode === "en" && HINGLISH_DETECTION_RX.test(text))
                ? "hi"
                : langCode;
        const voice = Object.prototype.hasOwnProperty.call(NATIVE_INDIC_NEURAL_VOICES, effectiveLang)
            ? NATIVE_INDIC_NEURAL_VOICES[effectiveLang]
            : NATIVE_INDIC_NEURAL_VOICES.hi;
        if (!voice) return null;

        const { MsEdgeTTS, OUTPUT_FORMAT } = await import("msedge-tts");
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        const safeText = escapeEdgeXml(text);
        if (!safeText) return null;

        const pitch = voice.includes("Expressive")
            ? (emotionProsody.edgePitchExpressive || "+2Hz")
            : emotionProsody.edgePitch;

        return new Promise(async (resolve) => {
            let tts = null;
            let settled = false;
            let timeoutId = null;
            let controllerRef = null;
            let streamEnded = false;

            const finishFail = () => {
                if (timeoutId) clearTimeout(timeoutId);
                try {
                    tts?.close?.();
                } catch {
                    // ignore
                }
                if (!settled) {
                    settled = true;
                    resolve(null);
                } else if (!streamEnded) {
                    streamEnded = true;
                    try {
                        controllerRef?.close();
                    } catch {
                        // ignore
                    }
                }
            };

            try {
                tts = new MsEdgeTTS();
                await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
                const { audioStream } = tts.toStream(safeText, {
                    pitch,
                    rate: emotionProsody.edgeRate,
                    volume: emotionProsody.edgeVolume || "+0%",
                });

                timeoutId = setTimeout(() => {
                    try {
                        audioStream.destroy();
                    } catch {
                        // ignore
                    }
                    finishFail();
                }, 12000);

                const initialChunks = [];
                const webStream = new ReadableStream({
                    start(controller) {
                        controllerRef = controller;
                        while (initialChunks.length > 0) {
                            controller.enqueue(initialChunks.shift());
                        }
                        if (streamEnded) {
                            try {
                                controller.close();
                            } catch {
                                // ignore
                            }
                        }
                    },
                    cancel() {
                        streamEnded = true;
                        if (timeoutId) clearTimeout(timeoutId);
                        try {
                            audioStream.destroy();
                            tts?.close?.();
                        } catch {
                            // ignore
                        }
                    },
                });

                audioStream.on("data", (chunk) => {
                    if (!chunk || !chunk.length) return;
                    const bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
                    if (!settled) {
                        settled = true;
                        initialChunks.push(bytes);
                        resolve({ stream: webStream, provider: `edge-sweet-${effectiveLang}` });
                    } else if (!streamEnded && controllerRef) {
                        try {
                            controllerRef.enqueue(bytes);
                        } catch {
                            // ignore
                        }
                    }
                });

                audioStream.on("end", () => {
                    if (timeoutId) clearTimeout(timeoutId);
                    try {
                        tts?.close?.();
                    } catch {
                        // ignore
                    }
                    streamEnded = true;
                    if (!settled) {
                        settled = true;
                        resolve(null);
                    } else if (controllerRef) {
                        try {
                            controllerRef.close();
                        } catch {
                            // ignore
                        }
                    }
                });

                audioStream.on("error", () => finishFail());
            } catch {
                finishFail();
            }
        });
    }

    /**
     * Free expressive human English voice via Groq Orpheus (canopylabs/orpheus-v1-english)
     * when GROQ_API_KEY is configured and Orpheus terms are enabled in Groq Console.
     */
    static async synthesizeGroqOrpheus(text, langCode = "en", emotion = "") {
        const apiKey = String(process.env.GROQ_API_KEY || "").trim().replace(/^["']|["']$/g, "");
        if (!apiKey || langCode !== "en" || HINGLISH_DETECTION_RX.test(text) || /[^\x00-\x7F]/.test(text)) {
            return null;
        }
        if (groqTtsCooldownKey === apiKey && Date.now() < groqTtsCooldownUntil) {
            return null;
        }

        const cleanMood = String(emotion || "").toLowerCase().trim();
        const styledInput = ["happy", "excited", "playful"].includes(cleanMood)
            ? `[cheerful] ${text}`
            : ["tired", "sad", "caring", "tender"].includes(cleanMood)
            ? `[soft] ${text}`
            : text;

        try {
            const res = await fetch("https://api.groq.com/openai/v1/audio/speech", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: "canopylabs/orpheus-v1-english",
                    voice: "autumn",
                    input: styledInput.slice(0, 1200),
                    response_format: "wav",
                }),
                signal: AbortSignal.timeout(8000),
            });

            if (res.ok) {
                const wavBuf = Buffer.from(await res.arrayBuffer());
                if (wavBuf.length > 44) {
                    groqTtsCooldownUntil = 0;
                    return { wavBuffer: wavBuf, contentType: "audio/wav", provider: "groq-orpheus-autumn" };
                }
            }

            if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 429) {
                groqTtsCooldownKey = apiKey;
                groqTtsCooldownUntil = Date.now() + GROQ_TTS_COOLDOWN_MS;
            }
        } catch {
            // Fall through quietly to Edge Neural
        }
        return null;
    }

    /**
     * Main synthesis router:
     * - Tier 1: True Native Indic Neural Voices (Tanishaa for Bengali, Swara for Hindi, Neerja for English, etc.)
     *          Provides 100% natural, human-grade conversational voice matching ChatGPT / Gemini Live quality.
     * - Tier 2: ElevenLabs Multilingual (for user's custom cloned voice ID or fallback)
     * - Tier 3: Google Indic Neural Speech fallback
     */
    /**
     * Shapes natural melodic human-girl rhythm, gentle breath pauses, and expressive phrasing
     * so every language speaks with a warm rise-and-fall cadence instead of flat monotonous bursts.
     */
    static shapeHumanFeminineRhythm(cleanText, langCode = "hi", emotionProsody = {}) {
        let s = String(cleanText || "").trim();
        if (!s) return "";

        // 1. Add natural opening breath beat after conversational female interjections if missing punctuation
        s = s
            .replace(/^(Wait|Honestly|Actually|Listen|Aww|Haha|Hehe|Oh+|Hey|Accha|Achha|Suno|Sunno|Sach\s+mein|Sach\s+bolun|Waise)\s+(?![,!?…])/i, "$1, ")
            .replace(/^(अच्छा|सुनो|सुनो\s+ना|सच\s+में|सच\s+बोलूँ|वैसे|अरे\s+यार)\s+(?![,!?…।])/u, "$1, ")
            .replace(/^(আচ্ছা|শোনো|শোনো\s+না|সত্যি\s+বলছি|জানো\s+তো|আসলে)\s+(?![,!?…।])/u, "$1, ");

        // 2. Insert natural mid-sentence breath comma before flow conjunctions inside unbroken clauses
        const insertClauseBreath = (str) => {
            const conjunctionRx = /\s+(because|although|though|otherwise|however|honestly|actually|aur\s+phir|kyunki|lekin|isliye|क्योंकि|लेकिन|इसलिए|और\s+फिर|तो\s+फिर|কারণ|কিন্তু|তাহলে|আর\s+তাই)\s+/gi;
            return str.replace(conjunctionRx, (match, conj, offset) => {
                const prevSlice = str.slice(Math.max(0, offset - 28), offset);
                if (!prevSlice || /[,!?।…]$/.test(prevSlice.trim())) return match;
                if (prevSlice.includes(",")) return match;
                return `, ${conj} `;
            });
        };
        s = insertClauseBreath(s);

        // 3. Break up extra-long flat sentences (>58 chars without pauses) at light natural connectors
        const parts = s.split(/(?<=[.!?।])\s+/);
        const rhythmParts = parts.map((sent) => {
            if (sent.length <= 58 || sent.includes(",")) return sent;
            return sent.replace(/\s+(and|so|aur|toh|और|तो|আর|তো)\s+/i, ", $1 ");
        });
        s = rhythmParts.join(" ");

        // 4. Soften gentle/caring turns with natural warm ellipsis breath beats between full sentences
        if (emotionProsody?.preferGentlePause) {
            s = s.replace(/\.\s+(?=\S)/g, "... ");
        }

        // Normalize punctuation spacing cleanly without introducing double commas
        return s
            .replace(/,\s*,+/g, ",")
            .replace(/\s+([,!?।])/g, "$1")
            .replace(/\s{2,}/g, " ")
            .trim();
    }

    /**
     * Generates cinema-grade ultra-realistic human speech using Gemini Native Audio TTS (`Leda` pool:
     * gemini-3.8-flash-tts -> gemini-3.8-flash-lite-tts -> gemini-3.1-flash-tts-preview -> gemini-2.5-flash-preview-tts).
     * Automatically rotates across Gemini TTS pools so cute Leda voice keeps running even if one model hits quota!
     */
    static async synthesizeGeminiNative(text, langCode = "hi", emotion = "", voiceTelemetry = null) {
        const apiKey = String(process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "");
        if (!apiKey) return null;
        const now = Date.now();
        if (geminiCooldownKey === apiKey && now < geminiCooldownUntil) {
            return null;
        }

        const effectiveLang =
            langCode === "hi" || (langCode === "en" && HINGLISH_DETECTION_RX.test(text))
                ? "hi"
                : langCode;
        const lockedVoice = PERMANENT_GEMINI_VOICE_BY_LANG[effectiveLang];
        const voiceName = lockedVoice || String(process.env.GEMINI_TTS_VOICE || "Leda").trim() || "Leda";
        const directorPrompt = buildGeminiDirectorText(text, effectiveLang, emotion, voiceTelemetry);
        let sawHardAuthError = false;
        let sawRateLimit = false;

        for (const modelId of GEMINI_TTS_MODELS) {
            const cooldownEnd = Number(geminiModelCooldownUntil.get(modelId) || 0);
            if (cooldownEnd > Date.now()) continue;

            try {
                const response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: directorPrompt }] }],
                            generationConfig: {
                                responseModalities: ["AUDIO"],
                                speechConfig: {
                                    voiceConfig: {
                                        prebuiltVoiceConfig: { voiceName },
                                    },
                                },
                            },
                        }),
                        signal: AbortSignal.timeout(12000),
                    }
                );

                if (!response.ok) {
                    if (response.status === 401 || response.status === 403) {
                        sawHardAuthError = true;
                        console.warn("Gemini Native TTS auth error:", response.status);
                        break;
                    }
                    if (response.status === 429 || response.status === 404) {
                        sawRateLimit = response.status === 429;
                        // Only apply long cooldown for TRUE daily exhaustion ("PerDay" / "retry in Xh");
                        // short per-minute RPM spikes recover after 25s so Leda comes right back!
                        const errTxt = await response.text().catch(() => "");
                        const perDayExhausted = /PerDay|requests\s+per\s+day|retry\s+in\s+\d+h/i.test(errTxt);
                        geminiModelCooldownUntil.set(modelId, Date.now() + (perDayExhausted ? 15 * 60 * 1000 : 25 * 1000));
                        console.warn(`Gemini TTS model ${modelId} unavailable (${response.status}), trying next Leda model`);
                    }
                    continue;
                }

                const data = await response.json().catch(() => null);
                const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
                if (!inline?.data) continue;

                const rawBuf = Buffer.from(inline.data, "base64");
                if (rawBuf.length <= 44) continue;

                // gemini-3.8-* returns complete RIFF/WAVE bytes directly; 2.5/3.1 return raw L16 PCM
                const isAlreadyWav = rawBuf.subarray(0, 4).toString("ascii") === "RIFF";
                const wavBuf = isAlreadyWav
                    ? rawBuf
                    : pcm16MonoToWavBuffer(rawBuf, parsePcmSampleRate(inline.mimeType));
                if (!wavBuf || wavBuf.length <= 44) continue;

                geminiCooldownUntil = 0;
                return {
                    wavBuffer: wavBuf,
                    contentType: "audio/wav",
                    provider: `${modelId}-${voiceName.toLowerCase()}`,
                    throttled: false,
                };
            } catch (err) {
                console.warn(`Gemini Native TTS (${modelId}) error:`, err?.message || err);
            }
        }

        // Fallback Leda Tier: Gemini Live Audio WebSocket (`gemini-4-live`, `gemini-3.8-live`, `gemini-3.1-flash-live-preview`)
        // Uses separate Live API pools so cute Leda keeps speaking even when 10/day REST TTS pools exhaust!
        if (!sawHardAuthError) {
            for (const liveModel of GEMINI_LIVE_AUDIO_MODELS) {
                const liveCooldownEnd = Number(geminiModelCooldownUntil.get(liveModel) || 0);
                if (liveCooldownEnd > Date.now()) continue;

                const liveResult = await this.synthesizeGeminiLiveAudio(liveModel, apiKey, voiceName, text, effectiveLang, emotion, voiceTelemetry);
                if (liveResult?.wavBuffer) {
                    geminiCooldownUntil = 0;
                    return liveResult;
                }
                if (liveResult?.rateLimited) {
                    geminiModelCooldownUntil.set(liveModel, Date.now() + 60 * 1000);
                }
            }
        }

        if (sawHardAuthError || sawRateLimit) {
            geminiCooldownKey = apiKey;
            geminiCooldownUntil = Date.now() + 12 * 1000;
            return { wavBuffer: null, throttled: true };
        }
        return null;
    }

    static async synthesizeGeminiLiveAudio(modelId, apiKey, voiceName, cleanText, langCode = "hi", emotion = "", voiceTelemetry = null) {
        try {
            const WebSocket =
                typeof globalThis.WebSocket === "function"
                    ? globalThis.WebSocket
                    : (await import("ws")).default;
            const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${apiKey}`;
            const spokenInput = String(cleanText || "").trim();
            if (!spokenInput) return null;

            const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
            const personaNote = emotionProsody?.geminiStyleNote || "speaking with gentle natural warmth and affectionate expression";
            const langLabel = langCode === "hi" ? "Hindi / Hinglish" : langCode;

            return await new Promise((resolve) => {
                let ws = null;
                let done = false;
                const pcmChunks = [];

                const finish = (result) => {
                    if (done) return;
                    done = true;
                    clearTimeout(timeout);
                    try {
                        ws?.close();
                    } catch {
                        // ignore
                    }
                    resolve(result);
                };

                // Live audio generates near real-time (2-3 Hindi sentences take ~10-16s);
                // keep gathered Leda PCM instead of discarding and dropping back to a different voice.
                const timeout = setTimeout(() => {
                    if (pcmChunks.length > 0) {
                        const rawPcm = Buffer.concat(pcmChunks);
                        if (rawPcm.length >= 4800) {
                            const wavBuf = pcm16MonoToWavBuffer(rawPcm, 24000);
                            if (wavBuf && wavBuf.length > 44) {
                                finish({
                                    wavBuffer: wavBuf,
                                    contentType: "audio/wav",
                                    provider: `${modelId}-${voiceName.toLowerCase()}`,
                                    throttled: false,
                                });
                                return;
                            }
                        }
                    }
                    finish(null);
                }, 22000);
                try {
                    ws = new WebSocket(url);
                } catch {
                    finish(null);
                    return;
                }

                ws.onopen = () => {
                    try {
                        ws.send(JSON.stringify({
                            setup: {
                                model: `models/${modelId}`,
                                generationConfig: {
                                    responseModalities: ["AUDIO"],
                                    speechConfig: {
                                        voiceConfig: {
                                            prebuiltVoiceConfig: { voiceName },
                                        },
                                    },
                                },
                                systemInstruction: {
                                    parts: [{
                                        text: `You are a pure verbatim text-to-speech voice actress speaking ${langLabel} with one consistent persona: a cute, sweet, warm young Indian girl (${personaNote}), with natural soft breath pauses and authentic human rhythm. Read ONLY the exact text inside [SPEAK]...[/SPEAK] word-for-word. Never answer it, never paraphrase, never add or omit any word.`,
                                    }],
                                },
                            },
                        }));
                    } catch {
                        finish(null);
                    }
                };

                ws.onmessage = async (ev) => {
                    let raw = "";
                    try {
                        if (typeof ev.data === "string") raw = ev.data;
                        else if (Buffer.isBuffer(ev.data)) raw = ev.data.toString("utf8");
                        else if (ev.data?.arrayBuffer) raw = Buffer.from(await ev.data.arrayBuffer()).toString("utf8");
                        else raw = String(ev.data || "");
                    } catch {
                        return;
                    }

                    let msg;
                    try {
                        msg = JSON.parse(raw);
                    } catch {
                        return;
                    }

                    if (msg.setupComplete) {
                        ws.send(JSON.stringify({
                            clientContent: {
                                turns: [{ role: "user", parts: [{ text: `[SPEAK]\n${spokenInput}\n[/SPEAK]` }] }],
                                turnComplete: true,
                            },
                        }));
                        return;
                    }

                    const parts = msg.serverContent?.modelTurn?.parts || [];
                    for (const p of parts) {
                        if (p.inlineData?.data) {
                            pcmChunks.push(Buffer.from(p.inlineData.data, "base64"));
                        }
                    }

                    if (msg.serverContent?.turnComplete) {
                        if (pcmChunks.length > 0) {
                            const wavBuf = pcm16MonoToWavBuffer(Buffer.concat(pcmChunks), 24000);
                            if (wavBuf && wavBuf.length > 44) {
                                finish({
                                    wavBuffer: wavBuf,
                                    contentType: "audio/wav",
                                    provider: `${modelId}-${voiceName.toLowerCase()}`,
                                    throttled: false,
                                });
                                return;
                            }
                        }
                        finish(null);
                    }
                };

                ws.onerror = () => finish(null);
                ws.onclose = (ev) => {
                    const reason = String(ev?.reason || "");
                    const rateLimited = ev?.code === 1008 || /quota|limit|429|resource/i.test(reason);
                    finish(rateLimited ? { wavBuffer: null, rateLimited: true } : null);
                };
            });
        } catch {
            return null;
        }
    }

    static async synthesize(text, language = "hi", customVoiceId, emotion = "", voiceTelemetry = null, preferFreeVoice = false) {
        const normLang = (language || "hi").toLowerCase().trim();
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        let speechText = this.sanitizeTextForSpeech(text, normLang);
        if (!speechText)
            return null;

        speechText = this.shapeHumanFeminineRhythm(speechText, normLang, emotionProsody);

        if (customVoiceId) {
            const customEleven = await this.synthesizeElevenLabs(speechText, normLang, customVoiceId, emotion, voiceTelemetry);
            if (customEleven && customEleven.byteLength > 0) {
                return customEleven;
            }
        }

        const cacheKey = speechText.length <= 90 && !customVoiceId && !preferFreeVoice ? `${normLang}|${emotion}|${speechText}` : "";
        if (cacheKey) {
            const cached = getCachedShortTts(cacheKey);
            if (cached?.bytes) {
                return cached.bytes.buffer.slice(cached.bytes.byteOffset, cached.bytes.byteOffset + cached.bytes.byteLength);
            }
        }

        if (!preferFreeVoice) {
            const geminiAudio = await this.synthesizeGeminiNative(speechText, normLang, emotion, voiceTelemetry);
            if (geminiAudio?.wavBuffer) {
                if (cacheKey) {
                    setCachedShortTts(cacheKey, {
                        bytes: Buffer.from(geminiAudio.wavBuffer),
                        contentType: geminiAudio.contentType,
                        provider: geminiAudio.provider,
                    });
                }
                return geminiAudio.wavBuffer.buffer.slice(
                    geminiAudio.wavBuffer.byteOffset,
                    geminiAudio.wavBuffer.byteOffset + geminiAudio.wavBuffer.byteLength
                );
            }
        }

        const groqAudio = await this.synthesizeGroqOrpheus(speechText, normLang, emotion);
        if (groqAudio?.wavBuffer) {
            return groqAudio.wavBuffer.buffer.slice(
                groqAudio.wavBuffer.byteOffset,
                groqAudio.wavBuffer.byteOffset + groqAudio.wavBuffer.byteLength
            );
        }

        const elevenAudio = await this.synthesizeElevenLabs(speechText, normLang, customVoiceId, emotion, voiceTelemetry);
        if (elevenAudio && elevenAudio.byteLength > 0) {
            return elevenAudio;
        }

        const nativeNeuralAudio = await this.synthesizeEdgeNeural(speechText, normLang, emotion, voiceTelemetry);
        if (nativeNeuralAudio && nativeNeuralAudio.byteLength > 0) {
            return nativeNeuralAudio;
        }

        const googleLang = GOOGLE_TTS_LANG_FALLBACK[normLang] || normLang;
        const nativeAudio = await this.synthesizeNativeIndic(speechText, googleLang);
        if (nativeAudio && nativeAudio.byteLength > 0) {
            return nativeAudio;
        }

        return null;
    }

    static async synthesizeStream(text, language = "hi", customVoiceId, emotion = "", voiceTelemetry = null, preferFreeVoice = false) {
        const normLang = (language || "hi").toLowerCase().trim();
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        let speechText = this.sanitizeTextForSpeech(text, normLang);
        if (!speechText) return null;

        speechText = this.shapeHumanFeminineRhythm(speechText, normLang, emotionProsody);

        if (customVoiceId) {
            const customStream = await this.synthesizeElevenLabsStream(speechText, normLang, customVoiceId, emotion, voiceTelemetry);
            if (customStream?.stream) {
                return { ...customStream, contentType: "audio/mpeg", geminiThrottled: false };
            }
        }

        const cacheKey = speechText.length <= 90 && !customVoiceId && !preferFreeVoice ? `${normLang}|${emotion}|${speechText}` : "";
        if (cacheKey) {
            const cached = getCachedShortTts(cacheKey);
            if (cached?.bytes) {
                const cachedStream = new ReadableStream({
                    start(controller) {
                        controller.enqueue(new Uint8Array(cached.bytes));
                        controller.close();
                    },
                });
                return {
                    stream: cachedStream,
                    contentType: cached.contentType,
                    provider: `${cached.provider}-cached`,
                    geminiThrottled: false,
                };
            }
        }

        let geminiThrottled = Boolean(preferFreeVoice);
        if (!preferFreeVoice) {
            // Primary: Gemini 2.5 Native Human TTS (`Leda`) — auto-retries after 15s if RPM briefly throttled
            const geminiAudio = await this.synthesizeGeminiNative(speechText, normLang, emotion, voiceTelemetry);
            if (geminiAudio?.wavBuffer) {
                if (cacheKey) {
                    setCachedShortTts(cacheKey, {
                        bytes: Buffer.from(geminiAudio.wavBuffer),
                        contentType: geminiAudio.contentType,
                        provider: geminiAudio.provider,
                    });
                }
                const wavBytes = new Uint8Array(geminiAudio.wavBuffer);
                const wavStream = new ReadableStream({
                    start(controller) {
                        controller.enqueue(wavBytes);
                        controller.close();
                    },
                });
                return {
                    stream: wavStream,
                    contentType: geminiAudio.contentType,
                    provider: geminiAudio.provider,
                    geminiThrottled: false,
                };
            }
            if (geminiAudio?.throttled) {
                geminiThrottled = true;
            } else if (geminiCooldownUntil > Date.now()) {
                geminiThrottled = true;
            }
        }

        // Free Tier Expressive English Voice (Groq Orpheus autumn)
        const groqAudio = await this.synthesizeGroqOrpheus(speechText, normLang, emotion);
        if (groqAudio?.wavBuffer) {
            const wavBytes = new Uint8Array(groqAudio.wavBuffer);
            const wavStream = new ReadableStream({
                start(controller) {
                    controller.enqueue(wavBytes);
                    controller.close();
                },
            });
            return {
                stream: wavStream,
                contentType: groqAudio.contentType,
                provider: groqAudio.provider,
                geminiThrottled,
            };
        }

        const elevenStream = await this.synthesizeElevenLabsStream(speechText, normLang, customVoiceId, emotion, voiceTelemetry);
        if (elevenStream?.stream) {
            return { ...elevenStream, contentType: "audio/mpeg", geminiThrottled };
        }

        // Unlimited Free Sweet Neural Voice Stream (hi-IN-SwaraNeural +8Hz cute pitch, EmmaMultilingualNeural, TanishaaNeural)
        const edgeStream = await this.synthesizeEdgeNeuralStream(speechText, normLang, emotion, voiceTelemetry);
        if (edgeStream?.stream) {
            return { ...edgeStream, contentType: "audio/mpeg", geminiThrottled };
        }

        const googleLang = GOOGLE_TTS_LANG_FALLBACK[normLang] || normLang;
        const nativeAudio = await this.synthesizeNativeIndic(speechText, googleLang);
        if (nativeAudio && nativeAudio.byteLength > 0) {
            const bytes = new Uint8Array(nativeAudio);
            const fallbackStream = new ReadableStream({
                start(controller) {
                    controller.enqueue(bytes);
                    controller.close();
                },
            });
            return { stream: fallbackStream, contentType: "audio/mpeg", provider: "google-indic", geminiThrottled };
        }

        return null;
    }
}
