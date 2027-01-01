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
    hi: "hi-IN-SwaraNeural",               // Authentic Hindi Female (Sweet, warm, human cadence)
    en: "en-US-AvaMultilingualNeural",    // Copilot conversational multilingual female (Expressive, Caring, Friendly)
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

    // Subtle sentiment pitch contours (-2Hz..+3Hz), tempo modulation, and SSML pause breathing beats
    // tuned to match human vocal chords cleanly without vocoder artifacts.
    if (isVisuallyStrained || clean === "sad" || clean === "tired" || clean === "stressed" || clean === "frustrated" || clean === "tender" || clean === "caring" || clean === "concerned") {
        const veryTired = fatigueScore >= 75 || clean === "tired" || clean === "sad";
        return {
            edgePitch: veryTired ? "-2Hz" : "-1Hz",
            edgeRate: veryTired ? "-6%" : "-4%",
            targetSpeed: veryTired ? 0.90 : 0.94,
            stabilityDelta: veryTired ? 0.12 : 0.08,
            styleDelta: -0.04,
            baseBreakMs: veryTired ? 245 : 220,
            preferGentlePause: true,
        };
    }
    if (clean === "happy" || clean === "excited" || clean === "overjoyed" || clean === "proud" || clean === "playful") {
        return {
            edgePitch: "+3Hz",
            edgeRate: "+3%",
            targetSpeed: 1.05,
            stabilityDelta: -0.08,
            styleDelta: 0.16,
            baseBreakMs: 165,
            preferGentlePause: false,
        };
    }
    if (clean === "touched" || clean === "warm" || clean === "peaceful") {
        return {
            edgePitch: "+1Hz",
            edgeRate: "-1%",
            targetSpeed: 0.97,
            stabilityDelta: 0.02,
            styleDelta: 0.10,
            baseBreakMs: 205,
            preferGentlePause: false,
        };
    }
    return {
        edgePitch: "+1Hz",
        edgeRate: "+0%",
        targetSpeed: 1.0,
        stabilityDelta: -0.02,
        styleDelta: 0.06,
        baseBreakMs: 190,
        preferGentlePause: false,
    };
}

const ELEVEN_COOLDOWN_MS = 10 * 60 * 1000;
const EDGE_SSML_COOLDOWN_MS = 5 * 60 * 1000;
let elevenCooldownUntil = 0;
let elevenCooldownKey = "";
let edgeMultiProsodyCooldownUntil = 0;

function parseEdgePercent(str = "+0%") {
    const m = String(str || "").match(/([+-]?\d+)/);
    return m ? Number(m[1]) : 0;
}

function parseEdgeHz(str = "+0Hz") {
    const m = String(str || "").match(/([+-]?\d+)/);
    return m ? Number(m[1]) : 0;
}

function formatEdgePercent(num = 0) {
    const clamped = Math.max(-18, Math.min(18, Math.round(num)));
    return `${clamped >= 0 ? "+" : ""}${clamped}%`;
}

function formatEdgeHz(num = 0) {
    const clamped = Math.max(-4, Math.min(5, Math.round(num)));
    return `${clamped >= 0 ? "+" : ""}${clamped}Hz`;
}

function buildRhythmicEdgeSsml(voice, cleanText, emotionProsody = {}) {
    const voiceLangMatch = /\b[a-z]{2,}-[A-Z]{2}\b/.exec(String(voice || ""));
    const locale = voiceLangMatch ? voiceLangMatch[0] : "hi-IN";
    const baseRate = parseEdgePercent(emotionProsody.edgeRate || "+0%");
    const basePitch = parseEdgeHz(emotionProsody.edgePitch || "+0Hz");
    const sentenceBreakMs = Number(emotionProsody.baseBreakMs) || 195;

    // Split cleanly into natural spoken sentences keeping punctuation
    const segments = String(cleanText || "")
        .match(/[^.!?।…]+(?:[.!?।…]+["”]?|$)/g)
        ?.map((s) => s.trim())
        .filter(Boolean) || [String(cleanText || "").trim()];

    const escapeXml = (s) => String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");

    const injectClauseBreaks = (segText) => {
        // Turn thoughtful ellipses & natural commas inside a sentence into real SSML micro-delays
        const escaped = escapeXml(segText);
        const softMs = Math.max(120, Math.round(sentenceBreakMs * 0.72));
        const breathMs = Math.min(280, Math.round(sentenceBreakMs * 1.2));
        return escaped
            .replace(/\s*(?:\.\.\.|…)\s+/g, ` <break time="${breathMs}ms"/> `)
            .replace(/,\s+(?=\S)/g, `, <break time="${softMs}ms"/> `);
    };

    const blocks = [];
    segments.forEach((seg, idx) => {
        const isQuestion = /\?$/.test(seg);
        const isExclaim = /!$/.test(seg);
        const isSoftEllipsis = /\.\.\.$|…$/.test(seg);
        const wordCount = seg.split(/\s+/).filter(Boolean).length;
        const isShortHook = wordCount <= 5 && idx === 0;

        let rateOffset = idx % 2 === 0 ? 1 : -1;
        let pitchDelta = 0;
        let volume = "+0%";

        if (isExclaim || isShortHook) {
            rateOffset = 3;
            pitchDelta = 2;
            volume = "+3%";
        } else if (isQuestion) {
            rateOffset = 1;
            pitchDelta = 2;
        } else if (isSoftEllipsis || (segments.length > 1 && idx === segments.length - 1)) {
            rateOffset = -3;
            pitchDelta = -1;
            volume = "-2%";
        }

        const segRate = formatEdgePercent(baseRate + rateOffset);
        const segPitch = formatEdgeHz(basePitch + pitchDelta);
        blocks.push(
            `<prosody pitch="${segPitch}" rate="${segRate}" volume="${volume}">${injectClauseBreaks(seg)}</prosody>`
        );

        if (idx < segments.length - 1) {
            const gapMs = isSoftEllipsis ? Math.min(280, sentenceBreakMs + 50) : sentenceBreakMs;
            blocks.push(`<break time="${gapMs}ms"/>`);
        }
    });

    const hasExplicitPauseOrMulti = segments.length > 1 || /[,;…]|\.\.\./.test(String(cleanText || "")) || basePitch !== 0;
    return {
        isMulti: hasExplicitPauseOrMulti && blocks.length > 0,
        xmlSafeSingle: escapeXml(cleanText),
        ssml: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${locale}"><voice name="${voice}">${blocks.join(" ")}</voice></speak>`,
    };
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
    static async synthesizeEdgeNeural(text, langCode, emotion = "", voiceTelemetry = null) {
        const voice = Object.prototype.hasOwnProperty.call(NATIVE_INDIC_NEURAL_VOICES, langCode)
            ? NATIVE_INDIC_NEURAL_VOICES[langCode]
            : NATIVE_INDIC_NEURAL_VOICES.hi;
        if (!voice) return null;

        const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        const built = buildRhythmicEdgeSsml(voice, text, emotionProsody);

        const runEdgeRequest = async (useMultiProsody) => {
            let tts = null;
            try {
                tts = new MsEdgeTTS();
                await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
                const { audioStream } = useMultiProsody
                    ? tts.rawToStream(built.ssml)
                    : tts.toStream(built.xmlSafeSingle, {
                        pitch: emotionProsody.edgePitch,
                        rate: emotionProsody.edgeRate,
                        volume: "+0%",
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
                        audioStream.destroy();
                        closeSafely();
                        resolve(null);
                    }, 12000);
                    audioStream.on("data", (chunk) => chunks.push(chunk));
                    audioStream.on("end", () => {
                        clearTimeout(timeout);
                        closeSafely();
                        if (!chunks.length) return resolve(null);
                        const buf = Buffer.concat(chunks);
                        resolve(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
                    });
                    audioStream.on("error", (err) => {
                        clearTimeout(timeout);
                        closeSafely();
                        console.warn("Edge neural stream error:", err?.message || err);
                        resolve(null);
                    });
                });
            } catch (err) {
                try {
                    tts?.close?.();
                } catch {
                    // ignore
                }
                console.warn("Edge neural synthesis init error:", err?.message || err);
                return null;
            }
        };

        if (Date.now() >= edgeMultiProsodyCooldownUntil && built.isMulti && built.ssml) {
            const multiBuf = await runEdgeRequest(true);
            if (multiBuf && multiBuf.byteLength > 0) {
                return multiBuf;
            }
            edgeMultiProsodyCooldownUntil = Date.now() + EDGE_SSML_COOLDOWN_MS;
        }

        return runEdgeRequest(false);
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
     * Progressive streaming variant of Edge Neural TTS — resolves immediately on the very first MP3 frame
     * and yields remaining audio frames live without waiting for full synthesis completion.
     */
    static async synthesizeEdgeNeuralStream(text, langCode, emotion = "", voiceTelemetry = null) {
        const voice = Object.prototype.hasOwnProperty.call(NATIVE_INDIC_NEURAL_VOICES, langCode)
            ? NATIVE_INDIC_NEURAL_VOICES[langCode]
            : NATIVE_INDIC_NEURAL_VOICES.hi;
        if (!voice) return null;

        const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        const built = buildRhythmicEdgeSsml(voice, text, emotionProsody);

        const openStream = (useMultiProsody) =>
            new Promise(async (resolve) => {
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
                    const { audioStream } = useMultiProsody
                        ? tts.rawToStream(built.ssml)
                        : tts.toStream(built.xmlSafeSingle, {
                            pitch: emotionProsody.edgePitch,
                            rate: emotionProsody.edgeRate,
                            volume: "+0%",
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
                            resolve({ stream: webStream, provider: useMultiProsody ? "edge-ssml-stream" : "edge-stream" });
                        } else if (!streamEnded && controllerRef) {
                            try {
                                controllerRef.enqueue(bytes);
                            } catch {
                                // ignore closed controller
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

                    audioStream.on("error", (err) => {
                        console.warn("Edge neural stream error:", err?.message || err);
                        finishFail();
                    });
                } catch (err) {
                    console.warn("Edge neural stream init error:", err?.message || err);
                    finishFail();
                }
            });

        if (Date.now() >= edgeMultiProsodyCooldownUntil && built.isMulti && built.ssml) {
            const ssmlStream = await openStream(true);
            if (ssmlStream) return ssmlStream;
            edgeMultiProsodyCooldownUntil = Date.now() + EDGE_SSML_COOLDOWN_MS;
        }

        return openStream(false);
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

    static async synthesize(text, language = "hi", customVoiceId, emotion = "", voiceTelemetry = null) {
        const normLang = (language || "hi").toLowerCase().trim();
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        let speechText = this.sanitizeTextForSpeech(text, normLang);
        if (!speechText)
            return null;

        speechText = this.shapeHumanFeminineRhythm(speechText, normLang, emotionProsody);

        // Prefer the configured ElevenLabs voice first. Its key and voice ID are
        // configured for this app; trying Edge first can add a long delay before
        // the preferred voice is even requested.
        const elevenAudio = await this.synthesizeElevenLabs(speechText, normLang, customVoiceId, emotion, voiceTelemetry);
        if (elevenAudio && elevenAudio.byteLength > 0) {
            return elevenAudio;
        }

        // Keep Edge Neural and Google as server-side fallbacks before the client
        // needs to fall back to the browser's generic voice.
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

    static async synthesizeStream(text, language = "hi", customVoiceId, emotion = "", voiceTelemetry = null) {
        const normLang = (language || "hi").toLowerCase().trim();
        const emotionProsody = getEmotionProsodyProfile(emotion, voiceTelemetry);
        let speechText = this.sanitizeTextForSpeech(text, normLang);
        if (!speechText) return null;

        speechText = this.shapeHumanFeminineRhythm(speechText, normLang, emotionProsody);

        const elevenStream = await this.synthesizeElevenLabsStream(speechText, normLang, customVoiceId, emotion, voiceTelemetry);
        if (elevenStream?.stream) {
            return elevenStream;
        }

        const edgeStream = await this.synthesizeEdgeNeuralStream(speechText, normLang, emotion, voiceTelemetry);
        if (edgeStream?.stream) {
            return edgeStream;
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
            return { stream: fallbackStream, provider: "google-indic" };
        }

        return null;
    }
}
