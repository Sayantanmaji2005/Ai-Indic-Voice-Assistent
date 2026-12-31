import { NextResponse } from "next/server";
import { analyzeLanguageSignals, cleanVoiceTranscript } from "@/lib/languages";

const WHISPER_INDIAN_PROMPT = "Hey Indica, Hi Indica, ইন্ডিকা, इंडिका. বাংলা, हिन्दी, Hinglish, Banglish, Tanglish, English, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, اردو. Everyday Indian conversational voice: weather, news, recipes, trains, gold price, coding, studies, reminders, personal notes, corrections.";
const WAKE_WORD_PROMPT = "Hey Indica, Hay Indica, Hi Indica, Indica, Hey Indica what is, হে ইন্ডিকা, हे इंडिका.";

const NATIVE_INDIC_PROMPTS = {
    hi: {
        regex: /[\u0900-\u097F]/,
        prompt: "हिन्दी और हिंग्लिश की स्वाभाविक बातचीत, आज का मौसम, ताज़ा खबर, सोने का भाव, ट्रेन का समय, नाम और याद रखने वाली बातें, सही लिखें।",
    },
    bn: {
        regex: /[\u0980-\u09FF]/,
        prompt: "বাংলা স্বাভাবিক কথ্য ভাষা, আবহাওয়া কেমন, আজকের খবর, সোনার দাম, ট্রেনের টিকিট, রান্নার রেসিপি, ডাক্তার ও ওষুধ, প্রতিদিনের সাহায্য।",
    },
    ta: {
        regex: /[\u0B80-\u0BFF]/,
        prompt: "தமிழ் உரையாடல், இன்றைய வானிலை, முக்கிய செய்திகள், தங்கம் விலை, ரயில் நேரம், சமையல் குறிப்புகள், அன்றாட வாழ்க்கைத் தகவல்கள்.",
    },
    te: {
        regex: /[\u0C00-\u0C7F]/,
        prompt: "తెలుగు సంభాషణ, నేటి వాతావరణం, తాజా వార్తలు, బంగారం ధర, రైలు సమయాలు, వంటల సమాచారం, రోజువారీ వివరాలు.",
    },
    mr: {
        regex: /(?:आहे|नाही|काय|झाला|केला|होता|कसा)/,
        prompt: "मराठी संभाषण, आजचे हवामान, ताज्या बातम्या, सोन्याचे भाव, लोकल ट्रेन अपडेट, रोजच्या कामाची माहिती, रेसिपी.",
    },
    gu: {
        regex: /[\u0A80-\u0AFF]/,
        prompt: "ગુજરાતી ભાષા, ભારતના વર્તમાન વડાપ્રધાન કોણ છે, આજનું હવામાન કેવું છે, રોજની વાતચીત.",
    },
    kn: {
        regex: /[\u0C80-\u0CFF]/,
        prompt: "ಕನ್ನಡ ಭಾಷೆ, ಭಾರತದ ಪ್ರಸ್ತುತ ಪ್ರಧಾನ ಮಂತ್ರಿ ಯಾರು, ಇಂದಿನ ಹವಾಮಾನ, ದಿನನಿತ್ಯದ ಮಾತುಕತೆ.",
    },
    ml: {
        regex: /[\u0D00-\u0D7F]/,
        prompt: "മലയാള ഭാഷ, ഭാരതത്തിന്റെ ഇപ്പോഴത്തെ പ്രധാനമന്ത്രി ആരാണ്, ഇന്നത്തെ കാലാവസ്ഥ, സംഭാഷണം.",
    },
    pa: {
        regex: /[\u0A00-\u0A7F]/,
        prompt: "ਪੰਜਾਬੀ ਭਾਸ਼ਾ, ਭਾਰਤ ਦੇ ਮੌਜੂਦਾ ਪ੍ਰਧਾਨ ਮੰਤਰੀ ਕੌਣ ਹਨ, ਅੱਜ ਦਾ ਮੌਸਮ ਕਿਹੋ ਜਿਹਾ ਹੈ।",
    },
    or: {
        regex: /[\u0B00-\u0B7F]/,
        prompt: "ଓଡ଼ିଆ ଭାଷା, ଭାରତର ବର୍ତ୍ତମାନର ପ୍ରଧାନମନ୍ତ୍ରୀ କିଏ, ଆଜିର ପାଣିପାଗ।",
    },
    ur: {
        regex: /[\u0600-\u06FF]/,
        prompt: "اردو زبان، بھارت کے موجودہ وزیر اعظم کون ہیں، آج کا موسم کیسا ہے۔",
    },
    as: {
        regex: /[\u0980-\u09FF]/,
        prompt: "অসমীয়া ভাষা, ভাৰতৰ বৰ্তমান প্ৰধানমন্ত্ৰী কোন, আজিৰ বতৰ কেনেকুৱা।",
    },
    bho: {
        regex: /[\u0900-\u097F]/,
        prompt: "भोजपुरी बातचीत, का हाल बा, आज के मौसम, ताजा खबर।",
    },
    ne: {
        regex: /[\u0900-\u097F]/,
        prompt: "नेपाली भाषा, आजको मौसम कस्तो छ, ताजा समाचार, दैनिक कुराकानी।",
    },
    sa: {
        regex: /[\u0900-\u097F]/,
        prompt: "संस्कृतम् संभाषणम्, अद्य किं समाचारम्, नमस्ते।",
    },
    mai: {
        regex: /[\u0900-\u097F]/,
        prompt: "मैथिली बातचीत, अहाँ केहेन छी, आइ के मौसम।",
    },
    kok: {
        regex: /[\u0900-\u097F]/,
        prompt: "कोंकणी संभाषण, आयचें हवामान कशें आसा।",
    },
    sd: {
        regex: /[\u0600-\u06FF\u0900-\u097F]/,
        prompt: "सिंधी سنڌي ڳالهه ٻولهه، اڄ جي موسم।",
    },
};

const WHISPER_ISO_ALIAS = {
    bho: "hi",
    mai: "hi",
    doi: "hi",
    brx: "hi",
    sat: "hi",
    kok: "mr",
    mni: "bn",
    ks: "ur",
};

function toWhisperIsoLanguage(code) {
    const clean = String(code || "").toLowerCase().trim();
    if (!clean || clean === "auto" || clean === "en") return null;
    return WHISPER_ISO_ALIAS[clean] || (clean.length === 2 ? clean : "hi");
}

// Whisper famously hallucinates generic YouTube/caption strings on silence or faint room hum
const WHISPER_HALLUCINATIONS = [
    /^(?:thank\s+you\s+(?:so\s+much\s+)?for\s+watching|thanks\s+for\s+watching)[.!\s]*$/i,
    /^(?:please\s+)?(?:like,?\s+)?(?:share\s+and\s+)?subscribe(?:\s+to\s+(?:my|our)\s+channel)?[.!\s]*$/i,
    /^(?:subtitles\s+by|transcribed\s+by|captioned\s+by|amara\.org|mbc\s+news|copyright)[.\s\w-]*$/i,
    /^(?:you|bye|bye-bye|silence|music|applause|laughter|foreign|♪+)[.!\s]*$/i,
    /^(?:https?:\/\/|www\.)\S+$/i,
    /^[.\s,?!\-_*~`'"]+$/,
];

function isWhisperHallucination(text, segments = []) {
    const clean = String(text || "").trim();
    if (!clean) return true;
    if (WHISPER_HALLUCINATIONS.some((rx) => rx.test(clean))) {
        return true;
    }
    // Check Whisper segment no_speech_prob metadata if available and text is very short
    if (Array.isArray(segments) && segments.length > 0 && clean.split(/\s+/).length <= 3) {
        const avgNoSpeech = segments.reduce((acc, s) => acc + (Number(s?.no_speech_prob) || 0), 0) / segments.length;
        const avgLogProb = segments.reduce((acc, s) => acc + (Number(s?.avg_logprob) || 0), 0) / segments.length;
        if (avgNoSpeech > 0.78 && avgLogProb < -1.1) {
            return true;
        }
    }
    return false;
}

// Language code mapping from Whisper language names to Indica language codes
const whisperLanguageMap = {
    bengali: "bn",
    bangla: "bn",
    hindi: "hi",
    english: "en",
    telugu: "te",
    tamil: "ta",
    marathi: "mr",
    gujarati: "gu",
    kannada: "kn",
    malayalam: "ml",
    punjabi: "pa",
    odia: "or",
    oriya: "or",
    urdu: "ur",
    assamese: "as",
    nepali: "ne",
    sanskrit: "sa",
    bhojpuri: "bho",
    maithili: "mai",
    konkani: "kok",
    kashmiri: "ks",
    sindhi: "sd",
    dogri: "doi",
    santali: "sat",
    manipuri: "mni",
    bodo: "brx",
};

function refineSpokenLanguage(text, whisperDetectedLang, preferredLang, lastLang = "en") {
    if (preferredLang && preferredLang !== "auto") {
        return { language: preferredLang, confidence: 0.94 };
    }
    const signal = analyzeLanguageSignals(
        text,
        "auto",
        whisperDetectedLang && whisperDetectedLang !== "auto" ? whisperDetectedLang : lastLang
    );
    if (signal.method && signal.method.startsWith("script-") || signal.method.startsWith("phonetic-") || signal.method === "explicit-command") {
        return { language: signal.language, confidence: signal.confidence };
    }
    if (signal.language && signal.language !== "en") {
        return { language: signal.language, confidence: signal.confidence };
    }
    if (whisperDetectedLang && whisperDetectedLang !== "auto" && whisperDetectedLang !== "en" && signal.method !== "english-indicators") {
        return { language: whisperDetectedLang, confidence: 0.8 };
    }
    return { language: signal.language || "en", confidence: signal.confidence || 0.72 };
}

function toGeminiAudioMime(rawType = "", fileName = "") {
    const clean = String(rawType || "").split(";")[0].trim().toLowerCase();
    if (clean === "audio/webm" || clean === "audio/mp4" || clean === "audio/ogg" || clean === "audio/wav" || clean === "audio/mpeg") {
        return clean;
    }
    const lowerName = String(fileName || "").toLowerCase();
    if (lowerName.endsWith(".mp4") || lowerName.endsWith(".m4a")) return "audio/mp4";
    if (lowerName.endsWith(".ogg") || lowerName.endsWith(".opus")) return "audio/ogg";
    if (lowerName.endsWith(".wav")) return "audio/wav";
    return "audio/webm";
}

async function transcribeWithGeminiAudio(audioBuffer, mimeType, preferredLanguage, lastLanguage, contextHint, mode) {
    const geminiKey = String(process.env.GEMINI_API_KEY || "").trim();
    if (!geminiKey || !audioBuffer || audioBuffer.byteLength === 0) return null;

    const base64Audio = Buffer.from(audioBuffer).toString("base64");
    const langHint = preferredLanguage && preferredLanguage !== "auto"
        ? `Target spoken language code is "${preferredLanguage}". Transcribe in its native script (or natural mixed Romanized script if spoken in Hinglish/English).`
        : `The speaker may speak Indian English, Hindi, Bengali, Hinglish, Banglish, or any Indian language (last language: ${lastLanguage || "en"}).`;
    const promptText = [
        mode === "wake"
            ? "Listen to the audio and transcribe if the speaker says 'Hey Indica' or a short command."
            : "Transcribe the spoken speech in the audio verbatim and accurately.",
        langHint,
        contextHint ? `Context hint: ${contextHint}` : "",
        'If the audio contains only silence, breathing, or background noise with no clear words, return {"text":"","language":"en"}.',
        'Return ONLY valid JSON: {"text":"<exact transcript or empty string>","language":"<2-letter ISO code like en, hi, bn, ta, te, mr, gu, kn, ml, pa, ur>"}',
    ].filter(Boolean).join(" ");

    for (const model of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [
                        {
                            role: "user",
                            parts: [
                                { text: promptText },
                                {
                                    inlineData: {
                                        mimeType,
                                        data: base64Audio,
                                    },
                                },
                            ],
                        },
                    ],
                    generationConfig: {
                        temperature: 0,
                        maxOutputTokens: 320,
                        responseMimeType: "application/json",
                    },
                }),
                signal: AbortSignal.timeout(10000),
            });

            if (!res.ok) {
                const errDetail = await res.text().catch(() => "");
                console.warn(`Gemini STT (${model}) error:`, res.status, errDetail.slice(0, 180));
                continue;
            }
            const data = await res.json();
            const rawOut = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
            if (!rawOut.trim()) return { empty: true, engine: model };

            let parsedText = "";
            let parsedLang = "";
            try {
                const parsed = JSON.parse(rawOut);
                parsedText = String(parsed?.text || "").trim();
                parsedLang = String(parsed?.language || "").toLowerCase().trim();
            } catch {
                parsedText = rawOut.replace(/^```json|```$/gi, "").trim();
            }

            if (!parsedText || isWhisperHallucination(parsedText)) {
                return { empty: true, engine: model };
            }
            return {
                text: parsedText,
                detectedLanguage: parsedLang || "en",
                engine: model,
            };
        } catch (err) {
            console.warn(`Gemini STT (${model}) exception:`, err?.message || err);
        }
    }
    return null;
}

export async function POST(request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file");
        const preferredLanguage = String(formData.get("language") || "auto").trim() || "auto";
        const mode = String(formData.get("mode") || "speech").trim();
        const contextHint = String(formData.get("contextHint") || "").trim().slice(0, 180);
        const lastLanguage = String(formData.get("lastLanguage") || "").trim();

        if (!file || file.size === 0) {
            return NextResponse.json({ success: false, message: "No audio file provided" }, { status: 400 });
        }

        const groqKey = String(process.env.GROQ_API_KEY || "").trim();
        const openAiKey = String(process.env.OPENAI_API_KEY || "").trim();
        const geminiKey = String(process.env.GEMINI_API_KEY || "").trim();
        const cleanMime = toGeminiAudioMime(file.type, file.name);
        const audioArrayBuffer = await file.arrayBuffer();
        const normalizedBlob = new Blob([audioArrayBuffer], { type: cleanMime });
        const cleanFileName = cleanMime === "audio/mp4" ? "speech.mp4" : cleanMime === "audio/ogg" ? "speech.ogg" : cleanMime === "audio/wav" ? "speech.wav" : "speech.webm";
        let anyProviderSucceededWithEmptySpeech = false;
        const providerDiagnostics = { size: audioArrayBuffer.byteLength, mime: cleanMime };

        const basePrompt = mode === "wake"
            ? WAKE_WORD_PROMPT
            : contextHint
            ? `${WHISPER_INDIAN_PROMPT} Context: ${contextHint}`
            : WHISPER_INDIAN_PROMPT;

        // 1. Try Groq Whisper Large v3 (Turbo first in low-latency wake mode, Large v3 first for full multi-voice accuracy)
        if (groqKey) {
            const groqWhisperModels = mode === "wake"
                ? ["whisper-large-v3-turbo", "whisper-large-v3"]
                : ["whisper-large-v3", "whisper-large-v3-turbo"];

            for (const model of groqWhisperModels) {
                try {
                    const groqForm = new FormData();
                    groqForm.append("file", normalizedBlob, cleanFileName);
                    groqForm.append("model", model);
                    groqForm.append("response_format", "verbose_json");
                    groqForm.append("prompt", basePrompt);
                    groqForm.append("temperature", "0");
                    const preferredWhisperLang = toWhisperIsoLanguage(preferredLanguage);
                    if (preferredWhisperLang) {
                        groqForm.append("language", preferredWhisperLang);
                    }
                    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${groqKey}`,
                        },
                        body: groqForm,
                        signal: AbortSignal.timeout(8000),
                    });
                    if (res.ok) {
                        const data = await res.json();
                        let rawText = (data.text || "").trim();
                        if (isWhisperHallucination(rawText, data.segments)) {
                            return NextResponse.json({
                                success: false,
                                ignored: true,
                                message: "Ignored ambient silence or whisper noise hallucination",
                            });
                        }

                        const rawLang = (data.language || "").toLowerCase().trim();
                        const whisperMapped = whisperLanguageMap[rawLang] || rawLang;
                        let langAnalysis = refineSpokenLanguage(rawText, whisperMapped, preferredLanguage, lastLanguage || "en");

                        // Universal Indic Refinement Pass:
                        // If acoustic language was identified as an Indic tongue (or mis-scripted into Latin/wrong script)
                        // and isn't primarily English conversation, run a crisp native-prompt pass for exact regional accuracy.
                        const indicInfo = mode === "wake" ? null : NATIVE_INDIC_PROMPTS[langAnalysis.language];
                        const looksMixedEnglishQuestion = /\b(?:what|how|when|where|explain|tell me|write|code)\b/i.test(rawText) && preferredLanguage === "auto";
                        if (indicInfo && !indicInfo.regex.test(rawText) && !looksMixedEnglishQuestion) {
                            try {
                                const refineForm = new FormData();
                                refineForm.append("file", normalizedBlob, cleanFileName);
                                refineForm.append("model", model);
                                refineForm.append("response_format", "verbose_json");
                                const refineLangParam = toWhisperIsoLanguage(langAnalysis.language) || "hi";
                                refineForm.append("language", refineLangParam);
                                refineForm.append("prompt", contextHint ? `${indicInfo.prompt} (${contextHint})` : indicInfo.prompt);
                                refineForm.append("temperature", "0");
                                const refineRes = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
                                    method: "POST",
                                    headers: {
                                        Authorization: `Bearer ${groqKey}`,
                                    },
                                    body: refineForm,
                                    signal: AbortSignal.timeout(6000),
                                });
                                if (refineRes.ok) {
                                    const refineData = await refineRes.json();
                                    const refinedCandidate = (refineData.text || "").trim();
                                    if (refinedCandidate && !isWhisperHallucination(refinedCandidate, refineData.segments)) {
                                        rawText = refinedCandidate;
                                        langAnalysis = refineSpokenLanguage(rawText, langAnalysis.language, preferredLanguage, lastLanguage || "en");
                                    }
                                }
                            } catch (refineErr) {
                                console.warn(`${langAnalysis.language} refinement pass notice:`, refineErr);
                            }
                        }

                        const cleanedText = cleanVoiceTranscript(rawText);
                        if (cleanedText) {
                            return NextResponse.json({
                                success: true,
                                text: cleanedText,
                                rawText,
                                detectedLanguage: langAnalysis.language,
                                confidence: langAnalysis.confidence,
                                engine: `groq-${model}`,
                            });
                        }
                        anyProviderSucceededWithEmptySpeech = true;
                        break;
                    } else {
                        const errText = await res.text();
                        providerDiagnostics[`groq_${model}`] = res.status;
                        console.warn(`Groq Whisper (${model}) error response:`, res.status, errText);
                    }
                } catch (groqErr) {
                    providerDiagnostics[`groq_${model}`] = groqErr?.name || "error";
                    console.warn(`Groq Whisper (${model}) transcription exception:`, groqErr);
                }
            }
        }

        // 2. Fallback to OpenAI Whisper (whisper-1)
        if (openAiKey) {
            try {
                const openAiForm = new FormData();
                openAiForm.append("file", normalizedBlob, cleanFileName);
                openAiForm.append("model", "whisper-1");
                openAiForm.append("response_format", "verbose_json");
                openAiForm.append("prompt", basePrompt);
                openAiForm.append("temperature", "0");
                const fallbackWhisperLang = toWhisperIsoLanguage(preferredLanguage);
                if (fallbackWhisperLang) {
                    openAiForm.append("language", fallbackWhisperLang);
                }
                const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${openAiKey}`,
                    },
                    body: openAiForm,
                    signal: AbortSignal.timeout(9000),
                });
                if (res.ok) {
                    const data = await res.json();
                    const rawText = (data.text || "").trim();
                    if (isWhisperHallucination(rawText, data.segments)) {
                        return NextResponse.json({
                            success: false,
                            ignored: true,
                            message: "Ignored ambient silence or whisper noise hallucination",
                        });
                    }
                    const rawLang = (data.language || "").toLowerCase().trim();
                    const whisperMapped = whisperLanguageMap[rawLang] || rawLang;
                    const langAnalysis = refineSpokenLanguage(rawText, whisperMapped, preferredLanguage, lastLanguage || "en");
                    const cleanedText = cleanVoiceTranscript(rawText);
                    if (cleanedText) {
                        return NextResponse.json({
                            success: true,
                            text: cleanedText,
                            rawText,
                            detectedLanguage: langAnalysis.language,
                            confidence: langAnalysis.confidence,
                            engine: "openai-whisper-1",
                        });
                    }
                    anyProviderSucceededWithEmptySpeech = true;
                } else {
                    providerDiagnostics.openai = res.status;
                    console.warn("OpenAI Whisper fallback failed:", { status: res.status });
                }
            } catch (openAiErr) {
                providerDiagnostics.openai = openAiErr?.name || "error";
                console.warn("OpenAI Whisper fallback exception:", openAiErr);
            }
        }

        // 3. Fallback to Google Gemini Multimodal Audio Transcription (runs seamlessly on Vercel when GEMINI_API_KEY is set)
        if (geminiKey) {
            const geminiRes = await transcribeWithGeminiAudio(
                audioArrayBuffer,
                cleanMime,
                preferredLanguage,
                lastLanguage,
                contextHint,
                mode
            );
            if (!geminiRes) {
                providerDiagnostics.gemini = "failed";
            } else if (geminiRes?.empty) {
                anyProviderSucceededWithEmptySpeech = true;
            } else if (geminiRes?.text) {
                const rawText = geminiRes.text;
                const langAnalysis = refineSpokenLanguage(rawText, geminiRes.detectedLanguage, preferredLanguage, lastLanguage || "en");
                const cleanedText = cleanVoiceTranscript(rawText);
                if (cleanedText) {
                    return NextResponse.json({
                        success: true,
                        text: cleanedText,
                        rawText,
                        detectedLanguage: langAnalysis.language,
                        confidence: langAnalysis.confidence,
                        engine: geminiRes.engine,
                    });
                }
                anyProviderSucceededWithEmptySpeech = true;
            }
        }

        if (anyProviderSucceededWithEmptySpeech) {
            return NextResponse.json({
                success: false,
                ignored: true,
                message: "No clear speech detected in audio clip",
            });
        }

        console.warn("All STT engines failed:", providerDiagnostics);
        return NextResponse.json(
            { success: false, message: "Speech transcription engines are temporarily unavailable", diagnostics: providerDiagnostics },
            { status: 503 }
        );
    } catch (error) {
        console.error("STT route error:", error);
        return NextResponse.json({ success: false, message: "Internal server error during speech transcription" }, { status: 500 });
    }
}
