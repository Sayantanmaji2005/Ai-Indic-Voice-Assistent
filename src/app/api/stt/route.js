import { NextResponse } from "next/server";
import {
    analyzeLanguageSignals,
    cleanVoiceTranscript,
    isBengaliPhoneticsInDevanagari,
    isBhojpuriPhoneticsInDevanagari,
    isMarathiPhoneticsInDevanagari,
} from "@/lib/languages";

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
};

// Whisper famously hallucinates generic YouTube/caption strings on silence or faint room hum
const WHISPER_HALLUCINATIONS = [
    /^(?:thank\s+you\s+(?:so\s+much\s+)?for\s+watching|thanks\s+for\s+watching)[.!\s]*$/i,
    /^(?:please\s+)?(?:like,?\s+)?(?:share\s+and\s+)?subscribe(?:\s+to\s+(?:my|our)\s+channel)?[.!\s]*$/i,
    /^(?:subtitles\s+by|transcribed\s+by|captioned\s+by|amara\.org|mbc\s+news|copyright)[.\s\w-]*$/i,
    /^(?:you|bye|bye-bye|silence|music|applause|laughter|foreign|♪+)[.!\s]*$/i,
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
};

function refineSpokenLanguage(text, whisperDetectedLang, preferredLang, lastLang = "en") {
    if (preferredLang && preferredLang !== "auto") {
        return { language: preferredLang, confidence: 0.94 };
    }
    // 1. High-precision Bengali script check
    if (/[\u0980-\u09FF]/.test(text)) {
        return { language: "bn", confidence: 0.98 };
    }
    // 2. Check if Devanagari contains Bengali speech phonetics
    if (isBengaliPhoneticsInDevanagari(text)) {
        return { language: "bn", confidence: 0.94 };
    }
    // 3. Check for Marathi in Devanagari
    if (isMarathiPhoneticsInDevanagari(text)) {
        return { language: "mr", confidence: 0.95 };
    }
    // 4. Check for Bhojpuri markers
    if (isBhojpuriPhoneticsInDevanagari(text)) {
        return { language: "bho", confidence: 0.91 };
    }
    // 5. Pure Hindi Devanagari
    if (/[\u0900-\u097F]/.test(text)) {
        return { language: "hi", confidence: 0.96 };
    }
    // 6. Other Dravidian and Regional scripts
    if (/[\u0B80-\u0BFF]/.test(text)) return { language: "ta", confidence: 0.98 };
    if (/[\u0C00-\u0C7F]/.test(text)) return { language: "te", confidence: 0.98 };
    if (/[\u0D00-\u0D7F]/.test(text)) return { language: "ml", confidence: 0.98 };
    if (/[\u0C80-\u0CFF]/.test(text)) return { language: "kn", confidence: 0.98 };
    if (/[\u0A80-\u0AFF]/.test(text)) return { language: "gu", confidence: 0.98 };
    if (/[\u0A00-\u0A7F]/.test(text)) return { language: "pa", confidence: 0.98 };
    if (/[\u0B00-\u0B7F]/.test(text)) return { language: "or", confidence: 0.98 };
    if (/[\u0600-\u06FF]/.test(text)) return { language: "ur", confidence: 0.96 };

    // 7. Weighted Romanized vocabulary & command detection (Banglish, Hinglish, Tanglish, etc.)
    const signal = analyzeLanguageSignals(text, "auto", whisperDetectedLang && whisperDetectedLang !== "auto" ? whisperDetectedLang : lastLang);
    if (signal.language && signal.language !== "en") {
        return { language: signal.language, confidence: signal.confidence };
    }
    // 8. If Whisper's acoustic head confidently picked an Indic language even when text was Romanized
    if (whisperDetectedLang && whisperDetectedLang !== "auto" && whisperDetectedLang !== "en" && signal.method !== "english-indicators") {
        return { language: whisperDetectedLang, confidence: 0.8 };
    }
    return { language: signal.language || "en", confidence: signal.confidence || 0.72 };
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

        const groqKey = process.env.GROQ_API_KEY;
        const openAiKey = process.env.OPENAI_API_KEY;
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
                    groqForm.append("file", file, file.name || "audio.webm");
                    groqForm.append("model", model);
                    groqForm.append("response_format", "verbose_json");
                    groqForm.append("prompt", basePrompt);
                    groqForm.append("temperature", "0");
                    if (preferredLanguage && preferredLanguage !== "auto" && preferredLanguage !== "en") {
                        groqForm.append("language", preferredLanguage);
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
                        if (indicInfo && !indicInfo.regex.test(rawText) && !looksMixedEnglishQuestion && file) {
                            try {
                                const refineForm = new FormData();
                                refineForm.append("file", file, file.name || "audio.webm");
                                refineForm.append("model", model);
                                refineForm.append("response_format", "verbose_json");
                                refineForm.append("language", langAnalysis.language === "bho" ? "hi" : langAnalysis.language);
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
                    } else {
                        const errText = await res.text();
                        console.warn(`Groq Whisper (${model}) error response:`, errText);
                    }
                } catch (groqErr) {
                    console.warn(`Groq Whisper (${model}) transcription exception:`, groqErr);
                }
            }
        }

        // 2. Fallback to OpenAI Whisper (whisper-1)
        if (openAiKey) {
            try {
                const openAiForm = new FormData();
                openAiForm.append("file", file, file.name || "audio.webm");
                openAiForm.append("model", "whisper-1");
                openAiForm.append("response_format", "verbose_json");
                openAiForm.append("prompt", basePrompt);
                openAiForm.append("temperature", "0");
                if (preferredLanguage && preferredLanguage !== "auto" && preferredLanguage !== "en") {
                    openAiForm.append("language", preferredLanguage);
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
                }
            } catch (openAiErr) {
                console.warn("OpenAI Whisper fallback exception:", openAiErr);
            }
        }
        return NextResponse.json({ success: false, message: "Could not transcribe audio using server whisper engines" }, { status: 502 });
    } catch (error) {
        console.error("STT route error:", error);
        return NextResponse.json({ success: false, message: "Internal server error during speech transcription" }, { status: 500 });
    }
}
