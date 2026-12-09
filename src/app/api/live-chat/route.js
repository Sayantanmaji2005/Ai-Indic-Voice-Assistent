import { NextResponse } from "next/server";
import { analyzeLanguageSignals, cleanVoiceTranscript, detectLanguage, languageByCode } from "@/lib/languages";
import { TavilySearchProvider } from "@/lib/search/providers";
import { getVoiceAgentForLanguage } from "@/lib/agents/indic-voice-agents";
import {
    buildLiveBrainSystemPrompt,
    buildWorkingMemoryContext,
    detectCorrectionOrMemoryIntent,
    detectEndCallIntent,
    extractPersonalMemoryUpdates,
    getBirthdayContext,
    mergeMemoryNotes,
    parseCognitiveBrainOutput,
} from "@/lib/live-brain";

function getFarewellFallback(langCode = "en") {
    switch (langCode) {
        case "hi":
            return "ठीक है, बाद में बात करते हैं! अपना ख्याल रखना।";
        case "bn":
            return "ঠিক আছে, পরে কথা হবে! ভালো থেকো।";
        case "mr":
            return "ठीक आहे, नंतर बोलूया! काळजी घ्या.";
        case "ta":
            return "சரி, பிறகு பேசலாம்! கவனமாக இருங்கள்.";
        case "te":
            return "సరే, తర్వాత మాట్లాడదాం! జాగ్రత్తగా ఉండండి.";
        case "gu":
            return "સારું, પછી વાત કરીએ! તમારું ધ્યાન રાખજો.";
        case "kn":
            return "ಸರಿ, ಮುಂದೆ ಮಾತಾಡೋಣ! ಕಾಳಜಿ ವಹಿಸಿ.";
        case "ml":
            return "ശരി, പിന്നെ സംസാരിക്കാം! ശ്രദ്ധിക്കണേ.";
        case "pa":
            return "ਠੀਕ ਹੈ, ਫਿਰ ਗੱਲ ਕਰਦੇ ਹਾਂ! ਆਪਣਾ ਧਿਆਨ ਰੱਖਣਾ।";
        case "or":
            return "ଠିକ୍ ଅଛି, ପରେ କଥା ହେବା! ଭଲରେ ରୁହନ୍ତୁ।";
        case "as":
            return "ঠিক আছে, পিছত কথা পাতিম! ভালে থাকিব।";
        case "ne":
            return "हुन्छ, पछि कुरा गरौंला! आफ्नो ख्याल राख्नुहोला।";
        case "bho":
            return "ठीक बा, फेर बात कइल जाई! आपन ख्याल रखीं।";
        case "mai":
            return "ठीक अछि, बाद मे बात करब! अपन ध्यान राखू।";
        case "sa":
            return "अस्तु, पुनः मिलामः! शुभं भवतु।";
        case "kok":
            return "बरें आसा, उपरांत उलोवया! काळजी घे।";
        case "ur":
            return "ٹھیک ہے، پھر بات کرتے ہیں! اپنا خیال رکھیے گا۔";
        case "ks":
            return "ٹھیک چھُ، پتہ کرو کَتھ! پنُن خیال تھاوِزیو۔";
        case "sd":
            return "ٺيڪ آهي، پوءِ ڳالهائينداسين! پنهنجو خيال رکجو.";
        case "doi":
            return "ठीक ऐ, फ्ही गल्ल करगे! अपना ख्याल रक्खो।";
        case "sat":
            return "ᱴᱷᱤᱠ ᱜᱮᱭᱟ, ᱛᱟᱭᱚᱢ ᱛᱮ ᱵᱚᱱ ᱜᱟᱞᱢᱟᱨᱟᱣᱟ! ᱱᱟᱯᱟᱭ ᱛᱮ ᱛᱟᱦᱮᱸᱱ ᱢᱮ᱾";
        case "mni":
            return "ꯐꯖꯔꯦ, ꯃꯇꯨꯡꯗꯥ ꯋꯥꯔꯤ ꯁꯥꯅꯔꯁꯤ! ꯅꯤꯡꯊꯤꯅꯥ ꯂꯩꯌꯨ꯫";
        case "brx":
            return "थिक दं, उनाव रायलायगोन! मोजांङै था।";
        default:
            return "Alright, talk to you later! Take care.";
    }
}

// Casual greetings and identity inquiries that must respond immediately without web search delay
const CASUAL_OR_IDENTITY_QUERY = /^(?:(?:hello|hi|hey|hallo|namaste|namaskar|kemon\s+acho|kemon\s+achen|kaise\s+ho|kya\s+haal|tumi\s+ke|aap\s+kaun\s+ho|tum\s+kaun\s+ho|who\s+are\s+you|what\s+is\s+your\s+name|apnar\s+naam\s+ki|tomar\s+naam\s+ki|kya\s+naam\s+hai|shunte\s+pachho|sun\s+rahe\s+ho|good\s+morning|good\s+evening|good\s+night|shuvo\s+sokal|suprabhat|thanks|thank\s+you|dhanyawad|dhonnobad|how\s+are\s+you|what\s+can\s+you\s+do|ki\s+korte\s+paro|kya\s+kar\s+sakte\s+ho|bhalo\s+achi|theek\s+hoon|aur\s+batao|bolun|shunun)\b)/i;

// Indicators that genuinely require real-time web grounding (English, Hindi, Bengali + Romanized Hinglish/Banglish)
const REALTIME_SEARCH_INDICATORS = /(?:\b(?:weather|temperature|forecast|score|match|vs|stock|sensex|nifty|gold\s+price|gold\s+rate|silver\s+price|petrol|diesel|breaking\s+news|today's\s+news|latest\s+news|current\s+price|exchange\s+rate|cricket|ipl|election|who\s+won|president\s+of|prime\s+minister\s+of|chief\s+minister|mausam|taaza\s+khabar|aaj\s+ka\s+mausam|aaj\s+ki\s+khabar|sona\s+ka\s+bhav|ajker\s+weather|ajker\s+khobor|abohawa|sonar\s+dam|train\s+status|live\s+score|bitcoin|crypto)\b)|(?:আবহাওয়া|আবহাওয়া|তাপমাত্রা|আজকের\s+খবর|সোনার\s+দাম|বর্তমান\s+প্রধানমন্ত্রী|বর্তমান\s+রাষ্ট্রপতি|আজকের\s+আবহাওয়া)|(?:मौसम|तापमान|आज\s+की\s+ताज़ा\s+खबर|ताज़ा\s+खबर|सोने\s+का\s+भाव|पेट्रोल\s+का\s+दाम|वर्तमान\s+प्रधानमंत्री|वर्तमान\s+राष्ट्रपति|लाइव\s+स्कोर)/i;

function resolveScriptAnchorLanguage(text, currentLang) {
    if (!text) return currentLang;
    if (/[\u0980-\u09FF]/.test(text)) {
        return ["bn", "as", "mni"].includes(currentLang) ? currentLang : "bn";
    }
    if (/[\u0900-\u097F]/.test(text)) {
        if (text.includes("आहे") || text.includes("नाही") || text.includes("काय") || text.includes("कसा") || text.includes("तुम्ही")) {
            return "mr";
        }
        return ["hi", "mr", "bho", "mai", "ne", "sa", "kok", "doi", "brx", "sd"].includes(currentLang)
            ? currentLang
            : "hi";
    }
    if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
    if (/[\u0C00-\u0C7F]/.test(text)) return "te";
    if (/[\u0A80-\u0AFF]/.test(text)) return "gu";
    if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
    if (/[\u0D00-\u0D7F]/.test(text)) return "ml";
    if (/[\u0A00-\u0A7F]/.test(text)) return "pa";
    if (/[\u0B00-\u0B7F]/.test(text)) return "or";
    if (/[\u0600-\u06FF]/.test(text)) {
        return ["ur", "ks", "sd"].includes(currentLang) ? currentLang : "ur";
    }
    if (/\p{Script=Ol_Chiki}/u.test(text)) return "sat";
    if (/\p{Script=Meetei_Mayek}/u.test(text)) return "mni";
    return currentLang;
}

export async function POST(request) {
    try {
        const body = await request.json();
        const rawInput = body.message || body.query || "";
        const {
            history = [],
            language = "auto",
            lastDetectedLanguage = "en",
            memoryNotes = [],
            clientTime = "",
            clientTimezone = "",
            userName = "",
            userFirstName = "",
            userEmail = "",
        } = body;

        if (!rawInput || !String(rawInput).trim()) {
            return NextResponse.json(
                { success: false, message: "No input message provided" },
                { status: 400 }
            );
        }

        const groqKey = process.env.GROQ_API_KEY;
        const openAiKey = process.env.OPENAI_API_KEY;

        // 1. Acoustic Transcript Normalization + Weighted Multi-Signal Language Detection
        const cleanMsg = cleanVoiceTranscript(String(rawInput)) || String(rawInput).trim();
        const langSignal = analyzeLanguageSignals(cleanMsg, language, lastDetectedLanguage || "en");
        const detectedLang = langSignal.language;
        let resolvedLang = (language && language !== "auto") ? language : detectedLang;
        let langInfo = languageByCode(resolvedLang);
        let agent = getVoiceAgentForLanguage(resolvedLang);

        // 2. Real-Time Search Grounding (Only for genuine real-time facts, never for greetings)
        let searchSources = [];
        let sourceContext = "";

        const isCasual = CASUAL_OR_IDENTITY_QUERY.test(cleanMsg);
        const isFactualQuery = !isCasual && REALTIME_SEARCH_INDICATORS.test(cleanMsg);

        if (isFactualQuery) {
            try {
                const searchPromise = (new TavilySearchProvider()).searchWithImages(cleanMsg, "ai");
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Search timeout")), 1350));
                const searchResult = await Promise.race([searchPromise, timeoutPromise]);
                if (searchResult && Array.isArray(searchResult.sources) && searchResult.sources.length > 0) {
                    searchSources = searchResult.sources.slice(0, 3);
                    sourceContext = searchSources
                        .map((s, idx) => `[Source ${idx + 1}] (${s.publisher}): ${s.title} - ${s.snippet}`)
                        .join("\n\n");
                }
            } catch (searchErr) {
                console.warn("Live chat search grounding notice:", searchErr);
            }
        }

        const serverIstTime = new Intl.DateTimeFormat("en-IN", {
            timeZone: clientTimezone || "Asia/Kolkata",
            dateStyle: "full",
            timeStyle: "short",
        }).format(new Date());
        const resolvedNowStr = clientTime ? `${clientTime} (${clientTimezone || "Local"})` : `${serverIstTime} (IST)`;

        const cleanName = String(userFirstName || "").trim() || (userName ? String(userName).trim().split(/\s+/)[0] : "");
        const fullUserName = String(userName || cleanName || "").trim();
        const isFirstTurn = !Array.isArray(history) || history.length === 0;

        // 3. Full Session + Persistent Long-Term Memory Context + Birthday/Schedule Awareness
        const {
            earlierSummaryLines,
            recentTurns,
            persistentNotes,
        } = buildWorkingMemoryContext(history, memoryNotes);

        const deterministicMemories = extractPersonalMemoryUpdates(cleanMsg);
        const enrichedNotes = mergeMemoryNotes(persistentNotes, deterministicMemories, 60);
        const birthdayContext = getBirthdayContext(enrichedNotes);

        const hasMemoryOrCorrectionIntent = detectCorrectionOrMemoryIntent(cleanMsg);
        const hasEndCallIntent = detectEndCallIntent(cleanMsg);

        const systemPrompt = buildLiveBrainSystemPrompt({
            resolvedLang,
            resolvedNowStr,
            fullUserName,
            cleanName,
            userEmail,
            isFirstTurn,
            persistentNotes: enrichedNotes,
            earlierSummaryLines,
            sourceContext,
            preferredLanguage: language,
            hasMemoryOrCorrectionIntent,
            hasEndCallIntent,
            birthdayContext,
        });

        const conversationMessages = [
            { role: "system", content: systemPrompt },
            ...recentTurns,
            { role: "user", content: cleanMsg },
        ];

        let rawBrainOutput = "";

        // 4. Try Groq Verified Ultra-Fast Cognitive Models with JSON structure
        if (groqKey) {
            const models = Array.from(
                new Set(
                    [
                        process.env.GROQ_MODEL,
                        "openai/gpt-oss-20b",
                        "qwen/qwen3.8-27b",
                        "openai/gpt-oss-120b",
                        "allam-2-7b",
                    ].filter(Boolean)
                )
            );

            for (const model of models) {
                try {
                    const useJsonMode = /qwen3|gpt-oss/i.test(model);
                    const payload = {
                        model,
                        messages: conversationMessages,
                        temperature: 0.65,
                        max_tokens: 460,
                        ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
                    };

                    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${groqKey}`,
                        },
                        body: JSON.stringify(payload),
                        signal: AbortSignal.timeout(9000),
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const content = data.choices?.[0]?.message?.content?.trim();
                        if (content) {
                            rawBrainOutput = content;
                            break;
                        }
                    } else if (useJsonMode) {
                        const retryRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${groqKey}`,
                            },
                            body: JSON.stringify({
                                model,
                                messages: conversationMessages,
                                temperature: 0.65,
                                max_tokens: 460,
                            }),
                            signal: AbortSignal.timeout(9000),
                        });
                        if (retryRes.ok) {
                            const retryData = await retryRes.json();
                            const content = retryData.choices?.[0]?.message?.content?.trim();
                            if (content) {
                                rawBrainOutput = content;
                                break;
                            }
                        }
                    }
                } catch (e) {
                    console.warn(`Groq live chat ${model} notice:`, e);
                }
            }
        }

        // 5. Fallback to Gemini Flash if configured
        const geminiKey = process.env.GEMINI_API_KEY;
        if (!rawBrainOutput && geminiKey) {
            for (const gModel of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
                try {
                    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiKey}`;
                    const flatPrompt = [
                        systemPrompt,
                        ...recentTurns.map((m) => `${m.role.toUpperCase()}: ${m.content}`),
                        `USER: ${cleanMsg}`,
                    ].join("\n\n");
                    const gRes = await fetch(geminiUrl, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: flatPrompt }] }],
                            generationConfig: {
                                response_mime_type: "application/json",
                                temperature: 0.65,
                            },
                        }),
                        signal: AbortSignal.timeout(8000),
                    });
                    if (gRes.ok) {
                        const gData = await gRes.json();
                        const content = gData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                        if (content) {
                            rawBrainOutput = content;
                            break;
                        }
                    }
                } catch (gemErr) {
                    console.warn(`Gemini live chat ${gModel} notice:`, gemErr);
                }
            }
        }

        // 6. Fallback to OpenAI if available
        if (!rawBrainOutput && openAiKey) {
            try {
                const res = await fetch("https://api.openai.com/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${openAiKey}`,
                    },
                    body: JSON.stringify({
                        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
                        messages: conversationMessages,
                        temperature: 0.65,
                        max_tokens: 320,
                        response_format: { type: "json_object" },
                    }),
                    signal: AbortSignal.timeout(8000),
                });

                if (res.ok) {
                    const data = await res.json();
                    rawBrainOutput = data.choices?.[0]?.message?.content?.trim() || "";
                }
            } catch (e) {
                console.warn("OpenAI live chat notice:", e);
            }
        }

        // 6. Parse Structured Cognitive Brain Output (Reply + Rewritten Query + Memory Updates + Correction)
        const parsedBrain = parseCognitiveBrainOutput(rawBrainOutput, resolvedLang, cleanMsg);
        let replyText = parsedBrain.reply;
        const rewrittenUser = parsedBrain.rewrittenUser || cleanMsg;
        const memoryUpdates = mergeMemoryNotes(deterministicMemories, parsedBrain.memoryUpdates || [], 8);
        const correctionApplied = parsedBrain.correctionApplied || "";
        const endCall = Boolean(hasEndCallIntent || parsedBrain.shouldEndCall);

        if (!replyText) {
            if (endCall) {
                replyText = getFarewellFallback(resolvedLang);
            } else {
                replyText = cleanName && isFirstTurn ? `${cleanName}, ${agent.greeting}` : agent.greeting;
            }
        }

        // 7. Dynamically anchor final language & voice agent to brain detection + actual reply script
        if (language === "auto" && parsedBrain.detectedLanguage && parsedBrain.detectedLanguage !== "auto") {
            resolvedLang = parsedBrain.detectedLanguage;
        }
        resolvedLang = resolveScriptAnchorLanguage(replyText, resolvedLang);
        agent = getVoiceAgentForLanguage(resolvedLang);

        return NextResponse.json({
            success: true,
            reply: replyText,
            answer: replyText,
            rewrittenUser,
            language: resolvedLang,
            detectedLanguage: language === "auto" ? resolvedLang : detectedLang,
            correctionApplied,
            memoryUpdates,
            endCall,
            agent: {
                id: agent.id,
                name: agent.name,
                nativeName: agent.nativeName,
                badge: agent.badge,
                role: agent.role,
                avatarColor: agent.avatarColor,
                neuralVoice: agent.neuralVoice,
            },
            query: cleanMsg,
            sources: searchSources.map((s) => ({
                id: s.id,
                title: s.title,
                publisher: s.publisher,
                url: s.url,
                snippet: s.snippet,
            })),
        });
    } catch (error) {
        console.error("Live chat route error:", error);
        return NextResponse.json(
            { success: false, message: "Live conversation error" },
            { status: 500 }
        );
    }
}
