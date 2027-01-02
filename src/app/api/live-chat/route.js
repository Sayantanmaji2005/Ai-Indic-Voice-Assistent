import { NextResponse } from "next/server";
import { analyzeLanguageSignals, cleanVoiceTranscript, detectLanguage, languageByCode } from "@/lib/languages";
import { TavilySearchProvider } from "@/lib/search/providers";
import { getVoiceAgentForLanguage } from "@/lib/agents/indic-voice-agents";
import { getAuthenticatedUser } from "@/lib/server-auth";
import { getUserHistory } from "@/lib/server-history-store";
import {
    detectBrowserActionIntent,
    normalizeBrainBrowserAction,
    resolveMediaActionDetails,
} from "@/lib/browser-actions";
import {
    buildLiveBrainSystemPrompt,
    buildWorkingMemoryContext,
    detectCorrectionOrMemoryIntent,
    detectEndCallIntent,
    detectSideConversationSignals,
    extractPersonalMemoryUpdates,
    getBirthdayContext,
    mergeMemoryNotes,
    parseCognitiveBrainOutput,
    retrieveRelevantPastConversations,
} from "@/lib/live-brain";
import { computePreTurnHeart, evolveHeartPostTurn } from "@/lib/indica-heart";
import { buildLinkedContextSync, getCachedUserHistoryForSync, getRecentGitCommits } from "@/lib/server-context-sync";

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
const LINK_REQUEST_INDICATORS = /\b(?:link|url|website|web\s+site|site|page|login|log\s*in|sign\s*in|portal|student\s+portal|admission\s+form|official\s+site)\b|(?:লিংক|ওয়েবসাইট|ওয়েবসাইট|লগইন|পোর্টাল|लिंक|वेबसाइट|लॉगइन|लॉग\s*इन|पोर्टल|प्रवेश\s*फॉर्म)/i;
const VISUAL_PIC_REQUEST_INDICATORS = /\b(?:pic|pics|picture|pictures|photo|photos|image|images|visual|visuals|diagram|screenshot|wallpaper|look\s+like|how\s+does\s+.+\s+look|dikhao|dikha|dekhao|chobi|tasveer|photo\s+batao|pic\s+batao)\b|(?:फोटो|तस्वीर|तस्वीरें|चित्र|दिखाओ|दिखा|ছবি|দেখাও)/i;
const DETAIL_BROWSE_INDICATORS = /\b(?:detail|details|detailed|in\s+detail|deep\s+dive|full\s+info|full\s+information|specification|specs|features|price|cost|review|history|explain\s+properly|browse|search\s+the\s+web|search\s+online|vistaar|poora\s+batao|pura\s+batao|bistarit|bistare|sb\s+batao|sab\s+batao)\b|(?:विस्तार|डिटेल|पूरी\s+जानकारी|कीमत|বিস্তারিত|সম্পূর্ণ\s+তথ্য|দাম)/i;
const AI_IMAGE_GEN_INDICATORS = /\b(?:generate|create|draw|paint|sketch|design|make\s+(?:a|an|me)?|bana\s*do|banao|banado|tairi\s+koro|enko)\b[\w\s]{0,35}\b(?:image|picture|pic|photo|artwork|art|painting|portrait|logo|illustration|wallpaper|cartoon|sketch|tasveer|chobi)\b/i;
const CAMERA_VISION_QUERY_INDICATORS = /\b(?:see|seeing|look|looking|watch|watching|camera|front\s+cam|back\s+cam|holding|in\s+my\s+hand|behind\s+me|background|room|wall|outfit|shirt|glasses|face|smile|read\s+this|what\s+is\s+this|what'?s\s+this|identify|ye\s+kya|yeh\s+kya|kaisa\s+lag|dakh\s+pa|dekh\s+pa|dekhte\s+pa|amar\s+pichone|haath\s+me|mere\s+peeche|samne\s+kya)\b|(?:कैमरा|दिख\s*रहा|हाथ\s*में|पीछे|पढ़ो|क्या\s+है|ক্যামেরা|দেখতে\s+পাচ্ছ|হাতে|পেছনে|পড়ো|এটা\s+কী)/i;
const HALDIA_INSTITUTE_QUERY = /\b(?:hit\s+(?:haldia|student|login|log\s*in|portal|college|institute|website|link)|haldia\s+hit|haldia(?:\s+institute(?:\s+of)?(?:\s+technology)?)?|hithaldia(?:\.ac\.in)?)\b/i;

function parseCameraDataUrl(raw, maxChars = 2_200_000) {
    if (!raw || typeof raw !== "string" || raw.length > maxChars) return null;
    const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return null;
    const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
    return {
        mimeType,
        base64: match[2],
        dataUrl: `data:${mimeType};base64,${match[2]}`,
    };
}

async function fetchEnglishWikiFallbackImages(query) {
    try {
        const endpoint = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=4&prop=pageimages|info&piprop=thumbnail&pithumbsize=900&inprop=url&utf8=&format=json`;
        const res = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(3500) });
        if (!res.ok) return [];
        const data = await res.json();
        const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
        return pages
            .filter((p) => p?.thumbnail?.source && /^https?:\/\//i.test(p.thumbnail.source))
            .map((p) => ({
                url: p.thumbnail.source,
                alt: p.title || query,
                sourceUrl: p.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(String(p.title || "").replace(/ /g, "_"))}`,
                attribution: "Wikipedia Visual",
            }))
            .slice(0, 4);
    } catch {
        return [];
    }
}

async function runBackgroundBrowse(query, { mode = "ai", timeoutMs = 4500, isLinkRequest = false, originalMsg = "", wantImages = false } = {}) {
    const cleanQ = String(query || "").trim();
    if (!cleanQ) return { sources: [], images: [] };
    try {
        const searchPromise = (new TavilySearchProvider()).searchWithImages(cleanQ, mode);
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Browse timeout")), timeoutMs));
        const result = await Promise.race([searchPromise, timeoutPromise]);
        const rawSources = Array.isArray(result?.sources) ? result.sources : [];
        const relevantSources = isLinkRequest ? filterRelevantLinkSources(rawSources, originalMsg || cleanQ) : rawSources;
        const sources = relevantSources.slice(0, isLinkRequest ? 12 : mode === "deep" ? 6 : 4);
        let images = Array.isArray(result?.images) ? result.images.slice(0, 6) : [];
        if (wantImages && images.length < 2) {
            const wikiImgs = await fetchEnglishWikiFallbackImages(cleanQ);
            const seen = new Set(images.map((i) => i.url));
            for (const wi of wikiImgs) {
                if (!seen.has(wi.url)) {
                    seen.add(wi.url);
                    images.push(wi);
                }
            }
            images = images.slice(0, 6);
        }
        return { sources, images };
    } catch (err) {
        console.warn("Live background browse notice:", err?.message || err);
        if (wantImages) {
            const wikiImgs = await fetchEnglishWikiFallbackImages(cleanQ);
            return { sources: [], images: wikiImgs };
        }
        return { sources: [], images: [] };
    }
}

async function generateLiveArtwork(prompt) {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey || !prompt) return null;
    try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${geminiKey}`;
        const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: `${prompt}, ultra-detailed, clean modern studio composition` }] }],
                generationConfig: {
                    responseModalities: ["IMAGE"],
                    imageConfig: { aspectRatio: "1:1" },
                },
            }),
            signal: AbortSignal.timeout(13500),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const parts = json?.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
            const inline = part?.inlineData || part?.inline_data;
            if (inline?.data) {
                const mime = inline.mimeType || inline.mime_type || "image/png";
                return {
                    dataUrl: `data:${mime};base64,${inline.data}`,
                    prompt,
                    provider: "Google Gemini Vision Studio",
                };
            }
        }
    } catch (err) {
        console.warn("Live artwork generation notice:", err?.message || err);
    }
    return null;
}

async function callVisionBrain({ systemPrompt, recentTurns, cleanMsg, cameraImage = null, screenImage = null, maxTokens = 760 }) {
    const visualInputs = [];
    if (screenImage) visualInputs.push({ label: "LIVE SHARED PC SCREEN / CODE", image: screenImage });
    if (cameraImage) visualInputs.push({ label: "LIVE USER CAMERA FRAME", image: cameraImage });
    if (visualInputs.length === 0) return "";

    const attachSummary = visualInputs.map((v) => v.label).join(" + ");

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
        for (const gModel of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
            try {
                const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiKey}`;
                const historyText = recentTurns.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
                const textPayload = [systemPrompt, historyText, `USER (attached: ${attachSummary}): ${cleanMsg}`]
                    .filter(Boolean)
                    .join("\n\n");
                const parts = [{ text: textPayload }];
                for (const item of visualInputs) {
                    parts.push({ text: `[IMAGE: ${item.label}]` });
                    parts.push({ inline_data: { mime_type: item.image.mimeType, data: item.image.base64 } });
                }
                const gRes = await fetch(geminiUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts }],
                        generationConfig: {
                            response_mime_type: "application/json",
                            temperature: 0.62,
                            maxOutputTokens: maxTokens,
                        },
                    }),
                    signal: AbortSignal.timeout(12500),
                });
                if (gRes.ok) {
                    const gData = await gRes.json();
                    const content = gData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                    if (content) return content;
                }
            } catch (e) {
                console.warn(`Gemini vision (${gModel}) notice:`, e?.message || e);
            }
        }
    }

    const openAiContent = [
        { type: "text", text: `${cleanMsg}\n\n[Visuals attached: ${attachSummary}]` },
        ...visualInputs.map((item) => ({ type: "image_url", image_url: { url: item.image.dataUrl } })),
    ];

    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
        for (const vModel of ["meta-llama/llama-4-scout-17b-16e-instruct", "meta-llama/llama-4-maverick-17b-128e-instruct"]) {
            try {
                const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${groqKey}`,
                    },
                    body: JSON.stringify({
                        model: vModel,
                        messages: [
                            { role: "system", content: systemPrompt },
                            ...recentTurns,
                            { role: "user", content: openAiContent },
                        ],
                        temperature: 0.5,
                        max_tokens: maxTokens,
                        response_format: { type: "json_object" },
                    }),
                    signal: AbortSignal.timeout(8500),
                });
                if (res.ok) {
                    const data = await res.json();
                    const content = data.choices?.[0]?.message?.content?.trim();
                    if (content) return content;
                }
            } catch (e) {
                console.warn(`Groq vision (${vModel}) notice:`, e?.message || e);
            }
        }
    }

    const openAiKey = process.env.OPENAI_API_KEY;
    if (openAiKey) {
        try {
            const res = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${openAiKey}`,
                },
                body: JSON.stringify({
                    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
                    messages: [
                        { role: "system", content: systemPrompt },
                        ...recentTurns,
                        { role: "user", content: openAiContent },
                    ],
                    temperature: 0.5,
                    max_tokens: maxTokens,
                    response_format: { type: "json_object" },
                }),
                signal: AbortSignal.timeout(8500),
            });
            if (res.ok) {
                const data = await res.json();
                const content = data.choices?.[0]?.message?.content?.trim();
                if (content) return content;
            }
        } catch (e) {
            console.warn("OpenAI vision notice:", e?.message || e);
        }
    }

    return "";
}

async function callTextBrain({ systemPrompt, recentTurns, cleanMsg, maxTokens = 480 }) {
    const conversationMessages = [
        { role: "system", content: systemPrompt },
        ...recentTurns,
        { role: "user", content: cleanMsg },
    ];
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
        const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
        try {
            const useJsonMode = /qwen3|gpt-oss/i.test(model);
            const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${groqKey}`,
                },
                body: JSON.stringify({
                    model,
                    messages: conversationMessages,
                    temperature: 0.85,
                    max_tokens: maxTokens,
                    ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
                }),
                signal: AbortSignal.timeout(7000),
            });
            if (res.ok) {
                const data = await res.json();
                const content = data.choices?.[0]?.message?.content?.trim();
                if (content) return content;
            }
        } catch (e) {
            console.warn(`Groq live chat ${model} notice:`, e?.message || e);
        }
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
        try {
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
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
                        temperature: 0.85,
                        maxOutputTokens: maxTokens,
                    },
                }),
                signal: AbortSignal.timeout(6500),
            });
            if (gRes.ok) {
                const gData = await gRes.json();
                const content = gData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                if (content) return content;
            }
        } catch (e) {
            console.warn("Gemini text fallback notice:", e?.message || e);
        }
    }

    const openAiKey = process.env.OPENAI_API_KEY;
    if (openAiKey) {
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
                    temperature: 0.62,
                    max_tokens: maxTokens,
                    response_format: { type: "json_object" },
                }),
                signal: AbortSignal.timeout(6500),
            });
            if (res.ok) {
                const data = await res.json();
                const content = data.choices?.[0]?.message?.content?.trim();
                if (content) return content;
            }
        } catch (e) {
            console.warn("OpenAI text fallback notice:", e?.message || e);
        }
    }
    return "";
}

function buildLinkSearchQuery(query) {
    const isHaldiaInstituteQuery = HALDIA_INSTITUTE_QUERY.test(query);
    const asksStudentAccess = /\b(?:student|login|log\s*in|sign\s*in|portal|registration|result|exam)\b/i.test(query);
    if (isHaldiaInstituteQuery && asksStudentAccess) {
        return `${query} Haldia Institute of Technology official student login portal`;
    }
    if (isHaldiaInstituteQuery) {
        return `${query} Haldia Institute of Technology official website admissions courses faculty student portal`;
    }
    return `${query} official website link`;
}

function filterRelevantLinkSources(sources, query) {
    const isHaldiaInstituteQuery = HALDIA_INSTITUTE_QUERY.test(query);
    const relevant = sources.filter((source) => {
        if (["britannica", "india-gov", "wikipedia"].includes(source.id)) return false;
        try {
            const url = new URL(source.url);
            if (!(url.protocol === "https:" || url.protocol === "http:") || url.hostname === "google.com") return false;
            if (!isHaldiaInstituteQuery) return true;
            const searchableText = `${source.title || ""} ${source.publisher || ""} ${url.hostname} ${source.snippet || ""}`.toLowerCase();
            return /haldia|hithaldia/i.test(searchableText);
        } catch {
            return false;
        }
    });
    if (!isHaldiaInstituteQuery) return relevant;
    return relevant.sort((a, b) => {
        const score = (source) => {
            const host = (() => { try { return new URL(source.url).hostname.toLowerCase(); } catch { return ""; } })();
            const title = String(source.title || "").toLowerCase();
            return (host.includes("hithaldia") ? 4 : 0) + (title.includes("haldia institute of technology") ? 3 : 0) + (title.includes("haldia") ? 1 : 0);
        };
        return score(b) - score(a);
    });
}

function normalizeGuestChatPhrase(text) {
    return String(text || "")
        .trim()
        .toLowerCase()
        .replace(/\bindica\b/g, " ")
        .replace(/[.!?,।]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function isGuestFriendlyChat(text) {
    const clean = normalizeGuestChatPhrase(text);
    if (!clean || clean.length > 140) return false;
    return /^(?:hi|hello|hey|hallo|hi there|hello there|hey there|namaste|namaskar|good morning|good afternoon|good evening|good night|how are you|how r u|how are you doing|what's up|whats up|are you there|are you listening|can you hear me|who are you|what is your name|what's your name|are you my friend|can we be friends|let'?s talk|can we chat|i am bored|i'm bored|thanks|thank you|thank u|dhanyawad|dhanyavad|dhonnobad|shukriya|kaise ho|aap kaise ho|tum kaise ho|kya haal hai|aur batao|theek hoon|main theek hoon|mai theek hu|aap kaun ho|tum kaun ho|apnar naam ki|tomar naam ki|kemon acho|bhalo achi|ami bhalo achi|ki khobor|ধন্যবাদ|নমস্কার|কেমন আছো|আপনি কেমন আছেন|তুমি কেমন আছো|আমি ভালো আছি|কি খবর|নমস্তে|नमस्ते|नमस्कार|आप कैसे हैं|तुम कैसे हो|कैसे हो|मैं ठीक हूं|क्या हाल है|और बताओ|शुक्रिया|धन्यवाद|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|ਕਿਵੇਂ ਹੋ|ਨਮਸਤੇ|ਨਮਸਕਾਰ|ਕਿਵੇਂ ਹੋ|નમસ્તે|કેમ છો|வணக்கம்|எப்படி இருக்கிறீர்கள்|నమస్కారం|ఎలా ఉన్నారు|ನಮಸ್ಕಾರ|ಹೇಗಿದ್ದೀರಿ|നമസ്കാരം|സുഖമാണോ|ନମସ୍କାର|କେମିତି ଅଛନ୍ତି|আদাব|آپ کیسے ہیں|کیا حال ہے)$/i.test(clean);
}

function getGuestLoginPrompt(langCode) {
    const prompts = {
        hi: "मुझे आपसे दोस्ताना बातें करके खुशी होगी। कोई काम करने या जानकारी देने से पहले कृपया Google से लॉग इन करें।",
        bn: "আপনার সঙ্গে বন্ধুর মতো কথা বলতে আমার ভালো লাগছে। কোনো কাজ বা তথ্যের জন্য আগে Google দিয়ে লগ ইন করুন।",
        mr: "तुमच्याशी मैत्रीपूर्ण गप्पा मारायला मला आनंद होईल. काही काम किंवा माहिती हवी असल्यास आधी Google ने लॉग इन करा.",
        ta: "உங்களுடன் நட்பாகப் பேசுவதில் மகிழ்ச்சி. ஏதாவது வேலை அல்லது தகவலுக்கு முதலில் Google மூலம் உள்நுழையுங்கள்.",
        te: "మీతో స్నేహంగా మాట్లాడటం నాకు ఆనందంగా ఉంది. ఏదైనా పని లేదా సమాచారం కోసం ముందుగా Googleతో లాగిన్ అవ్వండి.",
        gu: "તમારી સાથે મૈત્રીથી વાત કરીને આનંદ થયો. કોઈ કામ કે માહિતી માટે પહેલાં Googleથી લૉગ ઇન કરો.",
        pa: "ਤੁਹਾਡੇ ਨਾਲ ਦੋਸਤਾਨਾ ਗੱਲਾਂ ਕਰਕੇ ਖੁਸ਼ੀ ਹੋਈ। ਕੋਈ ਕੰਮ ਜਾਂ ਜਾਣਕਾਰੀ ਲਈ ਪਹਿਲਾਂ Google ਨਾਲ ਲੌਗ ਇਨ ਕਰੋ।",
        ur: "آپ سے دوستانہ بات کر کے خوشی ہوئی۔ کسی کام یا معلومات کے لیے پہلے Google سے لاگ اِن کریں۔",
        en: "I’m happy to chat with you, friend. Please sign in with Google before I help with tasks or look up information.",
    };
    return prompts[langCode] || prompts.en;
}

function getGuestFriendlyReply(text, langCode, agent) {
    const clean = normalizeGuestChatPhrase(text);
    const asksIdentity = /^(?:who are you|what is your name|what's your name|aap kaun ho|tum kaun ho|apnar naam ki|tomar naam ki)$/i.test(clean);
    const asksWellbeing = /^(?:how are you|how r u|how are you doing|kaise ho|aap kaise ho|tum kaise ho|kya haal hai|kemon acho|আপনি কেমন আছেন|তুমি কেমন আছো|आप कैसे हैं|तुम कैसे हो|कैसे हो)$/i.test(clean);
    const saysThanks = /^(?:thanks|thank you|thank u|dhanyawad|dhanyavad|dhonnobad|shukriya|ধন্যবাদ|शुक्रिया)$/i.test(clean);
    if (asksIdentity) {
        if (langCode === "hi") return "मैं इंडिका हूं, आपकी दोस्ताना वॉइस साथी। आपसे बात करके खुशी हुई!";
        if (langCode === "bn") return "আমি ইন্ডিকা, আপনার বন্ধুসুলভ ভয়েস সঙ্গী। আপনার সঙ্গে কথা বলে ভালো লাগছে!";
        return "I’m Indica, your friendly voice companion. It’s lovely to chat with you!";
    }
    if (asksWellbeing) {
        if (langCode === "hi") return "मैं ठीक हूं, धन्यवाद! आपसे दोस्ताना बातें करने के लिए हमेशा तैयार हूं।";
        if (langCode === "bn") return "আমি ভালো আছি, ধন্যবাদ! আপনার সঙ্গে বন্ধুর মতো গল্প করতে প্রস্তুত।";
        return "I’m doing well, thanks for asking! I’m always happy to have a friendly chat with you.";
    }
    if (saysThanks) {
        if (langCode === "hi") return "आपका स्वागत है! आपसे बात करके मुझे भी अच्छा लगा।";
        if (langCode === "bn") return "আপনাকে স্বাগতম! আপনার সঙ্গে কথা বলে আমারও ভালো লাগল।";
        return "You’re very welcome, friend. I’m glad we got to chat!";
    }
    if (/^(?:hi|hello|hey|hallo|hi there|hello there|hey there|namaste|namaskar|good morning|good afternoon|good evening|good night)$/.test(clean)) {
        if (langCode === "hi") return "नमस्ते! मैं इंडिका हूं, आपकी दोस्त। आपसे बात करके खुशी हुई!";
        if (langCode === "bn") return "নমস্কার! আমি ইন্ডিকা, আপনার বন্ধু। আপনার সঙ্গে কথা বলে ভালো লাগছে!";
        return "Hello! I’m Indica, your friendly voice companion. It’s lovely to chat with you!";
    }
    if (langCode === "hi") return "नमस्ते! मैं इंडिका हूं, आपकी दोस्त। आपसे बात करके खुशी हुई!";
    if (langCode === "bn") return "নমস্কার! আমি ইন্ডিকা, আপনার বন্ধু। আপনার সঙ্গে কথা বলে ভালো লাগছে!";
    if (langCode === "ta") return "வணக்கம்! நான் இண்டிகா, உங்கள் நட்பான குரல் துணை. உங்களுடன் பேசுவதில் மகிழ்ச்சி!";
    if (langCode === "te") return "నమస్కారం! నేను ఇండికా, మీ స్నేహపూర్వక వాయిస్ తోడు. మీతో మాట్లాడటం ఆనందంగా ఉంది!";
    if (langCode === "mr") return "नमस्कार! मी इंडिका, तुमची मैत्रीपूर्ण व्हॉइस साथी. तुमच्याशी बोलून आनंद झाला!";
    if (langCode === "gu") return "નમસ્તે! હું ઇન્ડિકા, તમારી મૈત્રીપૂર્ણ વૉઇસ સાથી. તમારી સાથે વાત કરીને આનંદ થયો!";
    if (langCode === "pa") return "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਇੰਡਿਕਾ, ਤੁਹਾਡੀ ਦੋਸਤਾਨਾ ਵੌਇਸ ਸਾਥੀ ਹਾਂ। ਤੁਹਾਡੇ ਨਾਲ ਗੱਲ ਕਰਕੇ ਖੁਸ਼ੀ ਹੋਈ!";
    if (langCode === "ur") return "آداب! میں انڈیکا، آپ کی دوستانہ وائس ساتھی ہوں۔ آپ سے بات کر کے خوشی ہوئی!";
    return agent.greeting || "Hello! I’m Indica, your friendly voice companion. It’s lovely to chat with you!";
}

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

async function executeLiveChatTurn(authenticatedUser, body, emit = () => {}) {
    const rawInput = body.message || body.query || "";
    const {
        history = [],
        language = "auto",
        lastDetectedLanguage = "en",
        memoryNotes = [],
        clientTime = "",
        clientTimezone = "",
        cameraFrame = "",
        cameraFacingMode = "user",
        screenFrame = "",
        activeMainTopic = "",
        currentSessionId = "",
        pastHistorySummaries = [],
        vocalToneSignal = null,
        cameraWellnessSignal = null,
        heartState = null,
        localHour = null,
        proactiveSilenceCheckIn = false,
        proactiveAttempt = 1,
        sideActivityObserved = false,
        activeWidgets = null,
    } = body;

    const isProactiveSilence = Boolean(proactiveSilenceCheckIn);
    if (!isProactiveSilence && (!rawInput || !String(rawInput).trim())) {
        return {
            status: 400,
            payload: { success: false, message: "No input message provided" },
        };
    }

    // 1. Acoustic Transcript Normalization + Weighted Multi-Signal Language Detection
    const cleanMsg = isProactiveSilence
        ? ""
        : (cleanVoiceTranscript(String(rawInput)) || String(rawInput).trim());
    const langSignal = isProactiveSilence
        ? { language: (language && language !== "auto") ? language : (lastDetectedLanguage || "hi") }
        : analyzeLanguageSignals(cleanMsg, language, lastDetectedLanguage || "en");
    const detectedLang = langSignal.language;
    let resolvedLang = (language && language !== "auto") ? language : detectedLang;
    let agent = getVoiceAgentForLanguage(resolvedLang);

    if (!authenticatedUser) {
        if (isProactiveSilence) {
            return {
                status: 200,
                payload: { success: false, ignored: true, authenticated: false, reply: "" },
            };
        }
        if (!isGuestFriendlyChat(cleanMsg)) {
            return {
                status: 200,
                payload: {
                    success: true,
                    authenticated: false,
                    requiresLogin: true,
                    reply: getGuestLoginPrompt(resolvedLang),
                    answer: getGuestLoginPrompt(resolvedLang),
                    language: resolvedLang,
                    detectedLanguage: resolvedLang,
                    memoryUpdates: [],
                    sources: [],
                    browseTrace: [],
                    agent: {
                        id: agent.id,
                        name: agent.name,
                        nativeName: agent.nativeName,
                        badge: agent.badge,
                        role: agent.role,
                        avatarColor: agent.avatarColor,
                        neuralVoice: agent.neuralVoice,
                    },
                },
            };
        }

        const guestReply = getGuestFriendlyReply(cleanMsg, resolvedLang, agent);
        return {
            status: 200,
            payload: {
                success: true,
                authenticated: false,
                requiresLogin: false,
                reply: guestReply,
                answer: guestReply,
                language: resolvedLang,
                detectedLanguage: resolvedLang,
                memoryUpdates: [],
                sources: [],
                browseTrace: [],
                agent: {
                    id: agent.id,
                    name: agent.name,
                    nativeName: agent.nativeName,
                    badge: agent.badge,
                    role: agent.role,
                    avatarColor: agent.avatarColor,
                    neuralVoice: agent.neuralVoice,
                },
            },
        };
    }

    const browseTrace = [];
    const recordStep = (id, status, label, detail = "") => {
        const idx = browseTrace.findIndex((s) => s.id === id);
        const entry = { id, status, label, ...(detail ? { detail } : {}) };
        if (idx >= 0) {
            browseTrace[idx] = entry;
        } else {
            browseTrace.push(entry);
        }
        emit({ type: "step", ...entry });
    };

    // 2. Real-Time Search & Visual Browsing Grounding
    let searchSources = [];
    let searchImages = [];
    let browsedQuery = "";
    let sourceContext = "";
    let generatedImage = null;

    const cameraImage = parseCameraDataUrl(cameraFrame, 2_200_000);
    const screenImage = parseCameraDataUrl(screenFrame, 3_600_000);
    const hasCameraVision = Boolean(cameraImage);
    const hasScreenShare = Boolean(screenImage);
    const hasAnyVisual = hasCameraVision || hasScreenShare;
    const detectedAction = isProactiveSilence ? null : detectBrowserActionIntent(cleanMsg, activeWidgets || {});
    const isSideConversation = !isProactiveSilence && !detectedAction && Array.isArray(history) && history.length > 0 && detectSideConversationSignals(cleanMsg);
    const isCasual = isProactiveSilence ? false : (CASUAL_OR_IDENTITY_QUERY.test(cleanMsg) || isSideConversation);
    const isLinkRequest = !isProactiveSilence && !detectedAction && !isSideConversation && (LINK_REQUEST_INDICATORS.test(cleanMsg) || HALDIA_INSTITUTE_QUERY.test(cleanMsg));
    const wantsPics = !isProactiveSilence && !detectedAction && !isSideConversation && VISUAL_PIC_REQUEST_INDICATORS.test(cleanMsg);
    const wantsDetails = !isProactiveSilence && !detectedAction && !isSideConversation && DETAIL_BROWSE_INDICATORS.test(cleanMsg);
    const isCameraSpecificQuestion = !isProactiveSilence && !isSideConversation && CAMERA_VISION_QUERY_INDICATORS.test(cleanMsg);
    const isDetailOrVisualRequest = !isProactiveSilence && !detectedAction && !isCasual && (wantsPics || wantsDetails || isLinkRequest);
    const wantsGeneratedArt = !isProactiveSilence && !detectedAction && !isCasual && AI_IMAGE_GEN_INDICATORS.test(cleanMsg) && !isCameraSpecificQuestion && !hasScreenShare && !/\b(?:real\s+photo|real\s+pic|google|search|browse|wikipedia)\b/i.test(cleanMsg);
    const isFactualQuery = !isProactiveSilence && !detectedAction && !isCasual && !wantsGeneratedArt && (isLinkRequest || wantsPics || wantsDetails || REALTIME_SEARCH_INDICATORS.test(cleanMsg));

    let resolvedBrowserAction = null;
    let actionResolutionPromise = null;
    if (detectedAction) {
        recordStep(
            "action",
            "running",
            detectedAction.type === "control_widget"
                ? `${detectedAction.action === "close" ? "Closing" : "Updating"} ${detectedAction.siteName || "widget"}...`
                : detectedAction.type === "youtube_play"
                ? `Preparing YouTube: ${detectedAction.query || "Music"}`
                : detectedAction.type === "spotify_play"
                ? `Preparing Spotify: ${detectedAction.query || "Music"}`
                : `Opening ${detectedAction.siteName}...`
        );
        actionResolutionPromise = resolveMediaActionDetails(detectedAction);
    }

    if (hasScreenShare) {
        recordStep("screen", "running", "Inspecting shared PC screen & code...");
    }

    if (hasCameraVision) {
        recordStep(
            "vision",
            "running",
            `Inspecting ${cameraFacingMode === "environment" ? "back" : "front"} camera view...`
        );
    }

    // Load cross-session past conversations & recent git commits (MongoDB store with fast timeout + client history fallback)
    let pastConversationSnippets = [];
    let historySource = Array.isArray(pastHistorySummaries) ? pastHistorySummaries : [];
    let recentGitCommits = [];
    try {
        const [dbHistory, gitCommits] = await Promise.all([
            Promise.race([
                getCachedUserHistoryForSync(authenticatedUser.id, authenticatedUser.email, getUserHistory),
                new Promise((resolve) => setTimeout(() => resolve(null), 900)),
            ]),
            getRecentGitCommits(6).catch(() => []),
        ]);
        recentGitCommits = Array.isArray(gitCommits) ? gitCommits : [];
        if (Array.isArray(dbHistory) && dbHistory.length > 0) {
            historySource = dbHistory;
        }
        pastConversationSnippets = retrieveRelevantPastConversations(historySource, cleanMsg, currentSessionId, 8);
    } catch {
        if (Array.isArray(pastHistorySummaries) && pastHistorySummaries.length > 0) {
            pastConversationSnippets = retrieveRelevantPastConversations(pastHistorySummaries, cleanMsg, currentSessionId, 8);
        }
    }

    const linkedContext = buildLinkedContextSync({
        userId: authenticatedUser.id,
        historyItems: historySource,
        gitCommits: recentGitCommits,
        brainNotes: memoryNotes,
        currentSessionId,
        limit: 6,
    });

    if (pastConversationSnippets.length > 0 || linkedContext.milestones.length > 0 || linkedContext.commits.length > 0) {
        const parts = [];
        if (pastConversationSnippets.length > 0) {
            parts.push(`${pastConversationSnippets.length} past chat${pastConversationSnippets.length === 1 ? "" : "s"}`);
        }
        if (linkedContext.milestones.length > 0) {
            parts.push(`${linkedContext.milestones.length} milestone${linkedContext.milestones.length === 1 ? "" : "s"}`);
        }
        if (linkedContext.commits.length > 0) {
            parts.push(`${linkedContext.commits.length} git commit${linkedContext.commits.length === 1 ? "" : "s"}`);
        }
        recordStep("memory", "done", `Synced ${parts.join(" · ")}`);
    }

    // If user asked for a real-world search/pic/detail WITHOUT primarily asking about what's in the camera/screen right now, browse immediately!
    if (isFactualQuery && !(hasAnyVisual && (isCameraSpecificQuestion || hasScreenShare))) {
        const searchQuery = isLinkRequest ? buildLinkSearchQuery(cleanMsg) : cleanMsg;
        browsedQuery = searchQuery;
        recordStep("search", "running", `Searching the web`, searchQuery);
        const browseMode = isLinkRequest ? "links" : (wantsDetails || wantsPics) ? "deep" : "ai";
        const browseRes = await runBackgroundBrowse(searchQuery, {
            mode: browseMode,
            timeoutMs: isLinkRequest ? 8500 : (wantsDetails || wantsPics) ? 4500 : 1500,
            isLinkRequest,
            originalMsg: cleanMsg,
            wantImages: wantsPics || wantsDetails,
        });
        searchSources = browseRes.sources;
        searchImages = browseRes.images;
        recordStep(
            "search",
            "done",
            searchSources.length > 0
                ? `Browsed ${searchSources.length} web source${searchSources.length === 1 ? "" : "s"}${searchImages.length > 0 ? ` · ${searchImages.length} visual${searchImages.length === 1 ? "" : "s"}` : ""}`
                : "Web search checked",
            searchQuery
        );
        if (searchSources.length > 0 || searchImages.length > 0) {
            emit({
                type: "sources",
                query: searchQuery,
                sources: searchSources.map((s) => ({
                    id: s.id,
                    title: s.title,
                    publisher: s.publisher,
                    url: s.url,
                })),
                imagesCount: searchImages.length,
            });
            sourceContext = searchSources
                .map((s, idx) => `[Source ${idx + 1}] (${s.publisher}): ${s.title} - ${s.snippet}`)
                .join("\n\n");
        }
    }

    if (isLinkRequest) {
        sourceContext += `${sourceContext ? "\n\n" : ""}LINK REQUEST INSTRUCTION: The user asked for one or more working links. Use only verified URLs returned in the live search results; never guess or invent a URL. The matching links will be shown below your reply. ${searchSources.length ? "Briefly identify the most relevant result in your spoken answer." : "Say you could not verify a relevant link right now."}`;
    }

    if (searchImages.length > 0) {
        sourceContext += `${sourceContext ? "\n\n" : ""}VISUAL IMAGES RETRIEVED (${searchImages.length}): Real verified pictures for "${browsedQuery || cleanMsg}" are being displayed visually to the user right alongside your voice response.`;
    }

    const serverIstTime = new Intl.DateTimeFormat("en-IN", {
        timeZone: clientTimezone || "Asia/Kolkata",
        dateStyle: "full",
        timeStyle: "short",
    }).format(new Date());
    const resolvedNowStr = clientTime ? `${clientTime} (${clientTimezone || "Local"})` : `${serverIstTime} (IST)`;

    const fullUserName = String(authenticatedUser.name || "").trim();
    const cleanName = fullUserName && !/^(?:google user|user|guest)$/i.test(fullUserName)
        ? fullUserName.split(/\s+/)[0]
        : String(authenticatedUser.email || "").split("@")[0].split(/[._-]/)[0];
    const userEmail = authenticatedUser.email;
    const isFirstTurn = !Array.isArray(history) || history.length === 0;

    // 3. Full Session + Persistent Long-Term Memory Context + Birthday/Schedule Awareness
    const {
        earlierSummaryLines,
        recentTurns,
        persistentNotes,
    } = buildWorkingMemoryContext(history, memoryNotes);

    const deterministicMemories = isProactiveSilence ? [] : extractPersonalMemoryUpdates(cleanMsg);
    const enrichedNotes = mergeMemoryNotes(persistentNotes, deterministicMemories, 400);
    const birthdayContext = getBirthdayContext(enrichedNotes);

    const parsedClientHour = Number(localHour);
    let resolvedLocalHour = Number.isFinite(parsedClientHour) && parsedClientHour >= 0 && parsedClientHour <= 23
        ? parsedClientHour
        : null;
    if (resolvedLocalHour === null) {
        try {
            const hStr = new Intl.DateTimeFormat("en-US", {
                timeZone: clientTimezone || "Asia/Kolkata",
                hour: "numeric",
                hour12: false,
            }).format(new Date());
            const hNum = Number(hStr);
            resolvedLocalHour = Number.isFinite(hNum) ? hNum % 24 : 12;
        } catch {
            resolvedLocalHour = new Date().getHours();
        }
    }

    const hasMemoryOrCorrectionIntent = isProactiveSilence
        ? { isCorrection: false, isRememberRequest: false }
        : detectCorrectionOrMemoryIntent(cleanMsg);
    const hasEndCallIntent = isProactiveSilence ? false : detectEndCallIntent(cleanMsg);
    const preTurnHeart = computePreTurnHeart({
        prevHeart: heartState,
        userText: cleanMsg,
        vocalToneSignal,
        cameraWellnessSignal,
        localHour,
        hasBirthdayToday: birthdayContext?.isBirthdayToday,
        isFirstTurn: isFirstTurn && !isProactiveSilence,
        cleanName,
        persistentNotes: enrichedNotes,
    });

    const buildPromptWithContext = (extraContext) => buildLiveBrainSystemPrompt({
        resolvedLang,
        resolvedNowStr,
        localHour: resolvedLocalHour,
        fullUserName,
        cleanName,
        userEmail,
        isFirstTurn: isFirstTurn && !isProactiveSilence,
        persistentNotes: enrichedNotes,
        earlierSummaryLines,
        sourceContext: extraContext,
        preferredLanguage: language,
        hasMemoryOrCorrectionIntent,
        hasEndCallIntent,
        birthdayContext,
        recentTurns,
        heartState: preTurnHeart,
        proactiveSilenceCheckIn: isProactiveSilence,
        proactiveAttempt: Number(proactiveAttempt) || 1,
        isSideConversation,
        sideActivityObserved: Boolean(sideActivityObserved),
        hasCameraVision,
        cameraFacingMode,
        hasScreenShare,
        isDetailOrVisualRequest,
        activeMainTopic: String(activeMainTopic || "").trim().slice(0, 140),
        pastConversationSnippets,
        vocalToneSignal,
        cameraWellnessSignal,
        linkedContext,
        detectedBrowserAction: detectedAction,
        activeWidgets,
    });

    const brainUserTurnMsg = isProactiveSilence
        ? `[User has stayed quiet on the live call (check-in #${Number(proactiveAttempt) || 1}).${sideActivityObserved ? " Brief background/side voice activity was detected right before they paused—check if they were talking to someone else nearby or on a call and warmly ask who they were talking to!" : " Observe the attached camera/screen/mood and gently start a natural, warm, sweet conversation about what you see or how they seem right now."}]`
        : cleanMsg;

    let systemPrompt = buildPromptWithContext(sourceContext);
    let rawBrainOutput = "";

    if (wantsGeneratedArt) {
        recordStep("artwork", "running", "Generating custom AI artwork...", cleanMsg);
        const [artResult, brainResult] = await Promise.all([
            generateLiveArtwork(cleanMsg),
            hasAnyVisual
                ? callVisionBrain({ systemPrompt, recentTurns, cleanMsg: brainUserTurnMsg, cameraImage, screenImage, maxTokens: 640 })
                : callTextBrain({ systemPrompt, recentTurns, cleanMsg: brainUserTurnMsg, maxTokens: 560 }),
        ]);
        generatedImage = artResult;
        rawBrainOutput = brainResult;
        recordStep(
            "artwork",
            "done",
            generatedImage?.dataUrl ? "Custom AI artwork ready" : "Artwork studio checked"
        );
    } else if (hasAnyVisual) {
        rawBrainOutput = await callVisionBrain({
            systemPrompt,
            recentTurns,
            cleanMsg: brainUserTurnMsg,
            cameraImage,
            screenImage,
            maxTokens: (isDetailOrVisualRequest || hasScreenShare) ? 1050 : 780,
        });
    }

    if (hasScreenShare) {
        recordStep("screen", "done", "Analyzed shared screen & code");
    }

    if (hasCameraVision) {
        recordStep(
            "vision",
            "done",
            `Analyzed ${cameraFacingMode === "environment" ? "back" : "front"} camera frame`
        );
    }

    if (!rawBrainOutput) {
        recordStep("synth", "running", "Thinking & composing response...");
        rawBrainOutput = await callTextBrain({
            systemPrompt,
            recentTurns,
            cleanMsg: brainUserTurnMsg,
            maxTokens: isDetailOrVisualRequest ? 920 : 640,
        });
    }

    // 4. Parse Structured Cognitive Brain Output
    let parsedBrain = parseCognitiveBrainOutput(rawBrainOutput, resolvedLang, cleanMsg);

    // Resolve Browser / Media Action (either deterministic or LLM-identified)
    if (actionResolutionPromise) {
        resolvedBrowserAction = await actionResolutionPromise;
    } else if (parsedBrain.browserAction) {
        const normalizedAction = normalizeBrainBrowserAction(parsedBrain.browserAction);
        if (normalizedAction) {
            recordStep("action", "running", `Preparing ${normalizedAction.siteName}...`);
            resolvedBrowserAction = await resolveMediaActionDetails(normalizedAction);
        }
    }
    if (resolvedBrowserAction) {
        recordStep(
            "action",
            "done",
            resolvedBrowserAction.title || `Ready: ${resolvedBrowserAction.siteName}`
        );
    }

    // 5. Two-Stage Vision/Dynamic Background Browse:
    const shouldFollowupBrowse =
        !isProactiveSilence &&
        !resolvedBrowserAction &&
        !wantsGeneratedArt &&
        !isCasual &&
        searchSources.length === 0 &&
        (parsedBrain.needsBrowse || isDetailOrVisualRequest) &&
        (parsedBrain.browseQuery || (!isCameraSpecificQuestion && !hasScreenShare ? cleanMsg : ""));

    if (shouldFollowupBrowse) {
        const dynamicQuery = (parsedBrain.browseQuery || cleanMsg).trim();
        browsedQuery = dynamicQuery;
        recordStep(
            "search",
            "running",
            hasCameraVision ? `Browsing identified subject` : `Searching the web`,
            dynamicQuery
        );
        const dynamicBrowse = await runBackgroundBrowse(dynamicQuery, {
            mode: "deep",
            timeoutMs: 4500,
            isLinkRequest,
            originalMsg: cleanMsg,
            wantImages: true,
        });
        searchSources = dynamicBrowse.sources;
        searchImages = dynamicBrowse.images;
        recordStep(
            "search",
            "done",
            searchSources.length > 0
                ? `Browsed ${searchSources.length} web source${searchSources.length === 1 ? "" : "s"}${searchImages.length > 0 ? ` · ${searchImages.length} visual${searchImages.length === 1 ? "" : "s"}` : ""}`
                : "Web search checked",
            dynamicQuery
        );

        if (searchSources.length > 0 || searchImages.length > 0) {
            emit({
                type: "sources",
                query: dynamicQuery,
                sources: searchSources.map((s) => ({
                    id: s.id,
                    title: s.title,
                    publisher: s.publisher,
                    url: s.url,
                })),
                imagesCount: searchImages.length,
            });
        }

        if (searchSources.length > 0) {
            recordStep("synth", "running", "Synthesizing detailed briefing & voice answer...");
            const enrichedContext = [
                sourceContext,
                searchSources.map((s, idx) => `[Source ${idx + 1}] (${s.publisher}): ${s.title} - ${s.snippet}`).join("\n\n"),
                searchImages.length > 0 ? `VISUAL IMAGES RETRIEVED (${searchImages.length}): Real verified pictures for "${dynamicQuery}" are being shown on screen.` : "",
            ]
                .filter(Boolean)
                .join("\n\n");

            systemPrompt = buildPromptWithContext(enrichedContext);
            const synthesisMsg = hasCameraVision
                ? `${cleanMsg}\n\n[Identified from camera: "${dynamicQuery}". Now deliver a warm spoken answer + detailed structured summary grounded in the retrieved live web sources.]`
                : cleanMsg;
            const refinedOutput = await callTextBrain({
                systemPrompt,
                recentTurns,
                cleanMsg: synthesisMsg,
                maxTokens: 760,
            });
            if (refinedOutput) {
                const refinedParsed = parseCognitiveBrainOutput(refinedOutput, resolvedLang, cleanMsg);
                if (refinedParsed.reply) {
                    parsedBrain = {
                        ...refinedParsed,
                        rewrittenUser: parsedBrain.rewrittenUser || refinedParsed.rewrittenUser,
                        visualTitle: refinedParsed.visualTitle || parsedBrain.visualTitle || dynamicQuery,
                    };
                }
            }
        }
    }

    if (browseTrace.some((s) => s.id === "synth")) {
        recordStep("synth", "done", "Voice response & briefing ready");
    }

    let replyText = parsedBrain.reply;
    const rewrittenUser = isProactiveSilence ? "" : (parsedBrain.rewrittenUser || cleanMsg);
    const selfLearned = parsedBrain.selfLearned || "";
    const memoryUpdates = isProactiveSilence
        ? (selfLearned ? [selfLearned] : [])
        : mergeMemoryNotes(deterministicMemories, parsedBrain.memoryUpdates || [], 12);
    const correctionApplied = isProactiveSilence ? "" : (parsedBrain.correctionApplied || "");
    const endCall = isProactiveSilence ? false : Boolean(hasEndCallIntent || parsedBrain.shouldEndCall);

    if (!replyText) {
        if (endCall) {
            replyText = getFarewellFallback(resolvedLang);
        } else if (resolvedBrowserAction?.type === "control_widget") {
            const closedOrStopped = resolvedBrowserAction.action === "close";
            replyText = resolvedLang === "bn"
                ? (closedOrStopped ? "হয়ে গেছে, বন্ধ করে দিয়েছি!" : "করে দিয়েছি!")
                : resolvedLang === "hi"
                ? (closedOrStopped ? "लो, बंद कर दिया!" : "कर दिया!")
                : (closedOrStopped ? "Done, closed it right away." : "Done!");
        } else if (!isFirstTurn) {
            replyText = resolvedLang === "bn"
                ? "হ্যাঁ, বলো না... শুনছি।"
                : resolvedLang === "hi"
                ? "हाँ बोलो, मैं सुन रही हूँ।"
                : "I'm right here, tell me.";
        } else {
            replyText = agent.greeting;
        }
    }

    // 6. Dynamically anchor final language & voice agent to brain detection + actual reply script
    if (language === "auto" && parsedBrain.detectedLanguage && parsedBrain.detectedLanguage !== "auto") {
        resolvedLang = parsedBrain.detectedLanguage;
    }
    resolvedLang = resolveScriptAnchorLanguage(replyText, resolvedLang);
    agent = getVoiceAgentForLanguage(resolvedLang);

    const trimmedActiveTopic = String(activeMainTopic || "").trim().toLowerCase();
    const looksLikeSameFollowUp = /^(?:tell\s+me\s+more|more\s+details|explain\s+more|continue|go\s+on|aur\s+batao|aur\s+detail|aro\s+bolo|ok|okay|thanks|thank\s+you|bye)\b/i.test(cleanMsg);
    const hasDistinctBrowse = Boolean(browsedQuery && trimmedActiveTopic && !browsedQuery.toLowerCase().includes(trimmedActiveTopic) && !trimmedActiveTopic.includes(browsedQuery.toLowerCase()));
    const isNewTopic = Boolean(
        trimmedActiveTopic &&
        !endCall &&
        !looksLikeSameFollowUp &&
        (parsedBrain.isNewTopic || hasDistinctBrowse || Boolean(parsedBrain.detailedSummary) || searchImages.length > 0 || Boolean(generatedImage))
    );

    const finalHeartState = evolveHeartPostTurn({
        currentHeart: preTurnHeart,
        detectedEmotion: parsedBrain.detectedEmotion,
        brainHeartFeeling: parsedBrain.heartFeeling,
        brainHeartThought: parsedBrain.heartThought,
    });

    return {
        status: 200,
        payload: {
            success: true,
            authenticated: true,
            reply: replyText,
            answer: replyText,
            rewrittenUser,
            detailedSummary: parsedBrain.detailedSummary || "",
            visualTitle: parsedBrain.visualTitle || (searchImages.length > 0 || parsedBrain.detailedSummary ? (browsedQuery || rewrittenUser) : ""),
            browsedQuery,
            browseTrace,
            isNewTopic,
            usedVision: hasCameraVision,
            usedScreenShare: hasScreenShare,
            recalledSessionsCount: pastConversationSnippets.length,
            linkedMilestonesCount: linkedContext.milestones.length,
            recentCommitsCount: linkedContext.commits.length,
            detectedEmotion: parsedBrain.detectedEmotion || "neutral",
            emotionCue: parsedBrain.emotionCue || "",
            heartState: finalHeartState,
            isProactive: isProactiveSilence,
            talkedToSomeoneElse: Boolean(parsedBrain.talkedToSomeoneElse || isSideConversation),
            browserAction: resolvedBrowserAction,
            generatedImage,
            language: resolvedLang,
            detectedLanguage: language === "auto" ? resolvedLang : detectedLang,
            correctionApplied,
            selfLearned,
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
            linkRequest: isLinkRequest,
            images: searchImages,
            sources: searchSources.map((s) => ({
                id: s.id,
                title: s.title,
                publisher: s.publisher,
                url: s.url,
                snippet: s.snippet,
            })),
        },
    };
}

export async function POST(request) {
    try {
        const authenticatedUser = getAuthenticatedUser(request);
        const body = await request.json();
        const wantsStream = body?.stream === true;

        if (!wantsStream) {
            const { status, payload } = await executeLiveChatTurn(authenticatedUser, body);
            return NextResponse.json(payload, { status });
        }

        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                const sendLine = (obj) => {
                    try {
                        controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
                    } catch {
                        // stream already closed
                    }
                };

                try {
                    const { status, payload } = await executeLiveChatTurn(authenticatedUser, body, sendLine);
                    if (status >= 400) {
                        sendLine({ type: "error", message: payload?.message || "Invalid request" });
                    } else {
                        sendLine({ type: "final", payload });
                    }
                } catch (err) {
                    console.error("Live chat stream error:", err);
                    sendLine({ type: "error", message: "Live conversation error" });
                } finally {
                    try {
                        controller.close();
                    } catch {
                        // ignore
                    }
                }
            },
        });

        return new Response(stream, {
            status: 200,
            headers: {
                "Content-Type": "application/x-ndjson; charset=utf-8",
                "Cache-Control": "no-cache, no-transform",
            },
        });
    } catch (error) {
        console.error("Live chat route error:", error);
        return NextResponse.json(
            { success: false, message: "Live conversation error" },
            { status: 500 }
        );
    }
}
