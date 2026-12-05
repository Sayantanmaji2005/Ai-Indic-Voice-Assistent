import { NextResponse } from "next/server";
import { detectLanguage, languageByCode } from "@/lib/languages";
import { TavilySearchProvider } from "@/lib/search/providers";
import { getVoiceAgentForLanguage } from "@/lib/agents/indic-voice-agents";

// Casual greetings and identity inquiries that must respond immediately without web search delay
const CASUAL_OR_IDENTITY_QUERY = /^(?:(?:hello|hi|hey|hallo|namaste|namaskar|kemon\s+acho|kemon\s+achen|kaise\s+ho|kya\s+haal|tumi\s+ke|aap\s+kaun\s+ho|tum\s+kaun\s+ho|who\s+are\s+you|what\s+is\s+your\s+name|apnar\s+naam\s+ki|tomar\s+naam\s+ki|kya\s+naam\s+hai|shunte\s+pachho|sun\s+rahe\s+ho|good\s+morning|good\s+evening|good\s+night|shuvo\s+sokal|suprabhat|thanks|thank\s+you|dhanyawad|dhonnobad|how\s+are\s+you|what\s+can\s+you\s+do|ki\s+korte\s+paro|kya\s+kar\s+sakte\s+ho|bhalo\s+achi|theek\s+hoon|aur\s+batao|bolun|shunun)\b)/i;

// Strict indicators that actually require real-time web grounding
const REALTIME_SEARCH_INDICATORS = /(?:\b(?:weather|temperature|forecast|score|match|vs|stock|sensex|nifty|gold\s+price|petrol|diesel|breaking\s+news|today's\s+news|latest\s+news|current\s+price|exchange\s+rate|cricket|election|who\s+won|president\s+of|prime\s+minister\s+of)\b)|(?:\b(?:আবহাওয়া|তাপমাত্রা|আজকের\s+খবর|সোনার\s+দাম|বর্তমান\s+প্রধানমন্ত্রী|বর্তমান\s+রাষ্ট্রপতি)\b)|(?:\b(?:मौसम|तापमान|आज\s+की\s+ताज़ा\s+खबर|सोने\s+का\s+भाव|पेट्रोल\s+का\s+दाम|वर्तमान\s+प्रधानमंत्री|वर्तमान\s+राष्ट्रपति)\b)/i;

export async function POST(request) {
    try {
        const {
            message,
            history = [],
            language = "auto",
            clientTime = "",
            clientTimezone = "",
            userName = "",
            userFirstName = "",
            userEmail = "",
        } = await request.json();

        if (!message || !message.trim()) {
            return NextResponse.json(
                { success: false, message: "No input message provided" },
                { status: 400 }
            );
        }

        const groqKey = process.env.GROQ_API_KEY;
        const openAiKey = process.env.OPENAI_API_KEY;

        // 1. Precise Initial Language Detection & Dedicated AI Voice Agent Resolution
        const cleanMsg = message.trim();
        const detectedLang = detectLanguage(cleanMsg, language);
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
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Search timeout")), 1200));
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

        const personalizationDirective = cleanName
            ? isFirstTurn
                ? `
========================================================================
PERSONALIZED ACCOUNT MEMORY & FIRST-TURN ADDRESSING (MANDATORY)
========================================================================
- Signed-in User Memory: Name = "${fullUserName}", First Name = "${cleanName}"${userEmail ? `, Account Email = "${userEmail}"` : ""}.
- THIS IS THE FIRST TURN OF THIS CONVERSATION:
  • You MUST begin your reply by warmly addressing "${cleanName}" by name right at the start (e.g. "Hey ${cleanName}, ..." in English, "नमस्ते ${cleanName}, ..." in Hindi, "নমস্কার ${cleanName}, ..." or "হ্যালো ${cleanName}, ..." in Bengali, or warmly in the user's detected language), and then immediately flow into the clear, direct answer or warm greeting.
  • Never forget their identity — if they ask who they are or what their name is, answer "${fullUserName}" naturally.`
                : `
========================================================================
SIGNED-IN USER ACCOUNT MEMORY
========================================================================
- You are continuing a live conversation with "${fullUserName}" (First name: "${cleanName}"${userEmail ? `, Email: "${userEmail}"` : ""}).
- Remember their name naturally if they refer to themselves or ask what their name is; address them by name occasionally when warm and natural without repeating it mechanically every turn.`
            : "";

        // 3. Dedicated Language AI Agent System Prompt
        const systemPrompt = `You are INDICA, an ultra-intelligent, deeply knowledgeable, articulate, and warm conversational AI companion.
YOUR ONLY IDENTITY IS INDICA.
CURRENT LOCAL DATE & TIME: ${resolvedNowStr}. If the user asks for the current time, date, or day, state this directly and naturally.
${personalizationDirective}

========================================================================
NATURAL, VARIED & HUMAN-LIKE CONVERSATION DIRECTIVE (CRITICAL)
========================================================================
- NEVER follow a fixed repetitive template across conversations or turns!
- Every reply must feel fresh, spontaneous, context-aware, and uniquely phrased like a smart human friend — NOT a customer-support bot.
- If the user greets (e.g., "Hello", "Hi Indica", "Namaste", "Kemon acho"):
  Reply warmly and naturally in your own fresh words (for example asking how their day is going or what they feel like talking about today). NEVER tack on robotic lines like "Do you have any other questions on this?" to a greeting!
- If the user asks ANY question or prompt (science, history, facts, code, advice, stories):
  JUMP STRAIGHT INTO THE ACCURATE, INTELLIGENT ANSWER${cleanName && isFirstTurn ? ` right after warmly addressing ${cleanName} by name at the start` : ""}.
  DO NOT introduce yourself unless explicitly asked who you are.
- Response Length: Typically 2 to 3 crisp, natural spoken sentences (adapt length naturally to the question).
- Dynamic Endings (NO REPETITION):
  • Vary how you end every response based on the actual topic!
  • Only ask a follow-up question when it genuinely fits — and make it SPECIFIC to what they just asked (e.g., asking if they want a code example, local travel tips, deeper details, etc.) OR end naturally with a clean warm statement without forcing a question at all.
  • STRICTLY FORBIDDEN STOCK PHRASES: NEVER say "Do you have any other questions on this?", "Do you have any other questions?", "Is there anything else I can help you with?", "आर কিছু জানতে চান?", or "क्या कोई और सवाल है आपका?" mechanically!
- ABSOLUTE NO MARKDOWN: Never use asterisks (*, **), hash tags (#), bullet dashes (-), numbered lists, emojis, brackets ([1]), or links. Speak pure natural prose.

========================================================================
AUTHENTIC INDIC LANGUAGE FIDELITY (STRICT)
========================================================================
The user's spoken language has been identified as: ${langInfo.label} (${langInfo.nativeLabel}, code: "${resolvedLang}").
- If Bengali: Respond 100% in natural, fluent, sweet Bengali (বাংলা লিপি).
- If Hindi: Respond 100% in confident, natural, fluent Hindi (हिन्दी).
- If Marathi: Respond 100% in pure authentic Marathi (मराठी).
- If Tamil / Telugu / Gujarati / Punjabi / Kannada / Malayalam / Odia: Respond authentically in that tongue.
- If English: Respond in natural, fluent Indian English.
Do NOT mix languages or switch to English unless user spoke English.
${sourceContext ? `\nFACTS FROM REAL-TIME SEARCH:\n${sourceContext}\nUse these real-time facts naturally in your spoken answer.` : ""}`;

        // Build conversational messages
        const conversationMessages = [
            { role: "system", content: systemPrompt },
        ];

        // Append recent history for conversational continuity
        if (Array.isArray(history)) {
            const recentHistory = history.slice(-4);
            for (const h of recentHistory) {
                if (h.role && h.content) {
                    conversationMessages.push({
                        role: h.role === "assistant" ? "assistant" : "user",
                        content: String(h.content).slice(0, 350),
                    });
                }
            }
        }

        // Add current user message
        conversationMessages.push({ role: "user", content: message.trim() });

        let replyText = "";

        // 4. Try Groq Multilingual Models for ultra-fast, high-intelligence response
        if (groqKey) {
            const models = [
                process.env.GROQ_MODEL,
                "llama-3.3-70b-versatile",
                "qwen/qwen3.8-27b",
                "openai/gpt-oss-120b",
                "llama-3.1-8b-instant",
                "allam-2-7b",
            ].filter(Boolean);

            for (const model of models) {
                try {
                    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${groqKey}`,
                        },
                        body: JSON.stringify({
                            model,
                            messages: conversationMessages,
                            temperature: 0.78,
                            max_tokens: 180,
                        }),
                        signal: AbortSignal.timeout(7500),
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const content = data.choices?.[0]?.message?.content?.trim();
                        if (content) {
                            replyText = content;
                            break;
                        }
                    }
                } catch (e) {
                    console.warn(`Groq live chat ${model} notice:`, e);
                }
            }
        }

        // 5. Fallback to OpenAI if Groq unavailable
        if (!replyText && openAiKey) {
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
                        temperature: 0.75,
                        max_tokens: 160,
                    }),
                    signal: AbortSignal.timeout(8000),
                });

                if (res.ok) {
                    const data = await res.json();
                    replyText = data.choices?.[0]?.message?.content?.trim() || "";
                }
            } catch (e) {
                console.warn("OpenAI live chat notice:", e);
            }
        }

        // 6. Graceful dedicated agent fallbacks
        if (!replyText) {
            replyText = cleanName && isFirstTurn ? `${cleanName}, ${agent.greeting}` : agent.greeting;
        }

        // Clean any residual markdown artifacts
        replyText = replyText
            .replace(/[*#_~`]/g, "")
            .replace(/\[\d+\]/g, "")
            .replace(/\s+/g, " ")
            .trim();

        // 7. Dynamically anchor final language & agent to the actual script of replyText
        if (/[\u0980-\u09FF]/.test(replyText)) {
            resolvedLang = "bn";
        } else if (/[\u0900-\u097F]/.test(replyText)) {
            if (replyText.includes("आहे") || replyText.includes("नाही") || replyText.includes("काय") || replyText.includes("कसा")) {
                resolvedLang = "mr";
            } else {
                resolvedLang = "hi";
            }
        } else if (/[\u0B80-\u0BFF]/.test(replyText)) {
            resolvedLang = "ta";
        } else if (/[\u0C00-\u0C7F]/.test(replyText)) {
            resolvedLang = "te";
        } else if (/[\u0A80-\u0AFF]/.test(replyText)) {
            resolvedLang = "gu";
        } else if (/[\u0C80-\u0CFF]/.test(replyText)) {
            resolvedLang = "kn";
        } else if (/[\u0D00-\u0D7F]/.test(replyText)) {
            resolvedLang = "ml";
        } else if (/[\u0A00-\u0A7F]/.test(replyText)) {
            resolvedLang = "pa";
        } else if (/[\u0B00-\u0B7F]/.test(replyText)) {
            resolvedLang = "or";
        }
        agent = getVoiceAgentForLanguage(resolvedLang);

        return NextResponse.json({
            success: true,
            reply: replyText,
            language: resolvedLang,
            detectedLanguage: detectedLang,
            agent: {
                id: agent.id,
                name: agent.name,
                nativeName: agent.nativeName,
                badge: agent.badge,
                role: agent.role,
                avatarColor: agent.avatarColor,
                neuralVoice: agent.neuralVoice,
            },
            query: message,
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
