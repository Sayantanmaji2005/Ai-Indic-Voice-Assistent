import { cleanVoiceTranscript, detectLanguage, languageByCode } from "@/lib/languages";

const MEMORY_STOPWORDS = new Set(["the", "is", "are", "was", "were", "and", "or", "that", "this", "for", "with", "user", "indica"]);

/**
 * Extracts key salient facts, entities, numbers, names, and user-stated details
 * from older conversation turns so long live sessions never lose early context.
 */
export function buildWorkingMemoryContext(history = [], persistentNotes = []) {
    const cleanNotes = Array.isArray(persistentNotes)
        ? persistentNotes.map((n) => String(n || "").trim()).filter(Boolean).slice(-40)
        : [];

    if (!Array.isArray(history) || history.length === 0) {
        return {
            earlierSummaryLines: [],
            recentTurns: [],
            persistentNotes: cleanNotes,
        };
    }

    // Keep last 18 messages (9 full exchanges) in full detail
    const RECENT_WINDOW = 18;
    const recentTurns = history
        .slice(-RECENT_WINDOW)
        .filter((h) => h && h.role && h.content)
        .map((h) => ({
            role: h.role === "assistant" ? "assistant" : "user",
            content: String(h.content).trim().slice(0, 1200),
        }));

    const olderTurns = history.length > RECENT_WINDOW ? history.slice(0, -RECENT_WINDOW) : [];
    const earlierSummaryLines = [];

    for (const turn of olderTurns) {
        if (!turn || !turn.content) continue;
        const txt = String(turn.content).replace(/\s+/g, " ").trim();
        if (!txt || txt.length < 4) continue;
        const speaker = turn.role === "assistant" ? "Indica" : "User";
        // Keep substantive statements cleanly compressed
        earlierSummaryLines.push(`${speaker}: ${txt.slice(0, 180)}${txt.length > 180 ? "..." : ""}`);
    }

    return {
        earlierSummaryLines: earlierSummaryLines.slice(-14),
        recentTurns,
        persistentNotes: cleanNotes,
    };
}

/**
 * Deduplicates and merges newly extracted memory facts with saved cross-session notes.
 * Newer facts automatically supersede closely overlapping older facts (for self-correction!).
 */
export function mergeMemoryNotes(existingNotes = [], incomingNotes = [], maxNotes = 40) {
    const normalizeTokens = (str) =>
        new Set(
            String(str || "")
                .toLowerCase()
                .replace(/[^\p{L}\p{N}\s]/gu, " ")
                .split(/\s+/)
                .filter((t) => t.length > 2 && !MEMORY_STOPWORDS.has(t))
        );

    const existing = Array.isArray(existingNotes)
        ? existingNotes.map((n) => String(n || "").trim()).filter(Boolean)
        : [];
    const incoming = Array.isArray(incomingNotes)
        ? incomingNotes.map((n) => String(n || "").trim()).filter((n) => n.length >= 4 && n.length <= 220)
        : [];

    const result = [...existing];

    for (const note of incoming) {
        const lower = note.toLowerCase();
        const tokens = normalizeTokens(note);

        // Replace near-duplicate / updated facts (e.g. corrected name, time, preference)
        const overlapIdx = result.findIndex((prev) => {
            const prevLower = prev.toLowerCase();
            if (prevLower === lower) return true;
            const prevTokens = normalizeTokens(prev);
            if (tokens.size === 0 || prevTokens.size === 0) return false;
            let intersection = 0;
            for (const t of tokens) {
                if (prevTokens.has(t)) intersection += 1;
            }
            const overlapRatio = intersection / Math.min(tokens.size, prevTokens.size);
            return overlapRatio >= 0.72;
        });

        if (overlapIdx >= 0) {
            result.splice(overlapIdx, 1);
        }
        result.push(note);
    }

    return result.slice(-maxNotes);
}

/**
 * Checks if user is explicitly asking Indica to remember something or fix an earlier mistake.
 */
export function detectCorrectionOrMemoryIntent(text = "") {
    const clean = String(text || "").trim();
    const isCorrection = /\b(?:actually|correction|wrong|mistake|galat|nahi\s+woh|nahi\s+wo|bhul|improve|fix\s+that|i\s+meant|mera\s+matlab|amar\s+mane|sudhar|change\s+that|not\s+that)\b|गलत|भूल|सुधार/i.test(clean);
    const isRememberRequest = /\b(?:remember|yaad\s+rakhna|yaad\s+rakh|mone\s+rekho|mone\s+rakho|note\s+this|save\s+this|don't\s+forget|mat\s+bhulna|bhulo\s+na)\b|याद\s+रख|মনে\s+রেখো/i.test(clean);
    return { isCorrection, isRememberRequest };
}

/**
 * Detects natural farewell / end-call intent in any Indian language, Romanized Hinglish/Banglish, or English.
 * Excludes meta-questions ("what does goodbye mean", "translate bye") so normal queries never hang up accidentally.
 */
export function detectEndCallIntent(text = "") {
    const clean = String(text || "").replace(/[.!?,।]+$/g, "").trim();
    if (!clean) return false;

    // Never end the call on translation/definition/factual meta-questions mentioning goodbye
    if (/\b(?:meaning\s+of|what\s+is|what\s+does|translate|synonym|spell|song|movie|story)\b/i.test(clean)) {
        return false;
    }

    const endCallPatterns = [
        // English & universal bye
        /^(?:ok|okay|alright|fine|accha|achha|theek\s+hai|thikhay|thik\s+hai|ঠিক\s+আছে)?[\s,]*(?:bye|bye\s+bye|good\s*bye|tata|ta\s*ta|see\s+you(?:\s+later|\s+soon)?|talk\s+to\s+you\s+later|catch\s+you\s+later|gotta\s+go|signing\s+off|that'?s\s+all(?:\s+for\s+now)?|end\s+(?:this\s+|the\s+)?(?:call|chat|session|live)|hang\s+up|cut\s+(?:the\s+)?call|close\s+(?:live|call|chat)|disconnect|stop\s+listening)(?:[\s,]+(?:indica|now|for\s+now))?$/i,
        // Ending phrase at the tail of an utterance ("ok then, bye indica", "thanks, talk to you later")
        /(?:\b(?:ok(?:ay)?\s+bye|bye\s+bye|good\s*bye|talk\s+to\s+you\s+later|see\s+you\s+later|end\s+(?:the\s+)?call|hang\s+up|cut\s+(?:the\s+)?call)\b(?:\s+indica)?)$/i,
        // Hindi / Hinglish (Romanized & Devanagari)
        /\b(?:baad\s+me(?:in)?\s+baat\s+kart[ae]\s+ha[iy]n?|badd\s+me\s+bate\s+karte\s+hay|phir\s+baat\s+kart[ae]\s+ha[iy]n?|phir\s+milte\s+ha[iy]n?|abhi\s+rakht[ae]\s+h[ou]{1,2}n?|ab\s+chalt[ae]\s+h[ou]{1,2}n?|call\s+(?:band|kaat|kat)\s*(?:karo|kardo|kar\s+do|dijiye)|live\s+band\s+karo|band\s+karo\s+(?:ab|call)|alvida|khuda\s+hafiz|allah\s+hafiz)\b/i,
        /(?:बाद\s+में\s+बात\s+करते\s+हैं|फिर\s+बात\s+करते\s+हैं|फिर\s+मिलते\s+हैं|अभी\s+रखता\s+हूँ|अभी\s+रखती\s+हूँ|चलता\s+हूँ|चलती\s+हूँ|कॉल\s+(?:काट|बंद)\s+(?:दो|करो|कर\s+दो)|ठीक\s+है\s+बाय|अच्छा\s+बाय|अलविदा|बाय\s+बाय)/i,
        // Bengali / Banglish (Romanized & Bengali script)
        /\b(?:pore\s+kotha\s+(?:hobe|bolbo)|porer\s+kotha\s+hobe|bhalo\s+theko\s+bye|ekhon\s+rakh?chi|call\s+(?:kete\s+dao|bandho\s+koro|off\s+koro)|choli\s+bye|biday)\b/i,
        /(?:পরে\s+কথা\s+হবে|পরে\s+কথা\s+বলব|এখন\s+রাখছি|রাখছি\s+(?:টাটা|বাই)|ভালো\s+থেকো\s+(?:টাটা|বাই)|কল\s+কেটে\s+দাও|বন্ধ\s+করো|টাটা\s+বাই|বিদায়)/i,
        // Marathi / Tamil / Telugu / Gujarati / Kannada / Malayalam / Punjabi / Odia / Urdu / Assamese / Nepali / Bhojpuri
        /\b(?:nantar\s+boluya|call\s+band\s+kar|piragu\s+pesalam|tarvata\s+matladadam|pachi\s+vaat\s+kariye|munde\s+matadona|pinne\s+samsarikkaam|phir\s+gal\s+karde\s+haan|pare\s+katha\s+heba|pisot\s+kotha\s+patim|pachhi\s+kura\s+garaula)\b/i,
        /(?:नंतर\s+बोलूया|பிறகு\s+பேசலாம்|తర్వాత\s+మాట్లాడదాం|પછી\s+વાત\s+કરીએ|ಮುಂದೆ\s+ಮಾತಾಡೋಣ|പിന്നെ\s+സംസാരിക്കാം|ਫਿਰ\s+ਗੱਲ\s+ਕਰਦੇ\s+ਹਾਂ|ପରେ\s+କଥା\s+ହେବା|পিছত\s+কথা\s+পাতিম|पछि\s+कुरा\s+गरौंला|ख़ुदा\s+हाफ़िज़|खुदा\s+हाफिज|خدا\s+حافظ|اللہ\s+حافظ)/i,
    ];

    return endCallPatterns.some((rx) => rx.test(clean));
}

/**
 * Builds the unified cognitive system prompt for Indica's Live Brain:
 * 1) Full account + session + earlier-turn memory recall
 * 2) Speech-to-text phonetic error repair & target-language rewrite (`rewritten_user`)
 * 3) Self-correction if user or context reveals an earlier slip (`correction_applied`)
 * 4) Warm, varied, zero-markdown conversational voice response (`reply`)
 */
export function buildLiveBrainSystemPrompt({
    resolvedLang,
    resolvedNowStr,
    fullUserName,
    cleanName,
    userEmail,
    isFirstTurn,
    persistentNotes = [],
    earlierSummaryLines = [],
    sourceContext = "",
    preferredLanguage = "auto",
    hasMemoryOrCorrectionIntent = { isCorrection: false, isRememberRequest: false },
    hasEndCallIntent = false,
}) {
    const langInfo = languageByCode(resolvedLang);

    const identityMemoryBlock = cleanName
        ? isFirstTurn
            ? `- Signed-in User: "${fullUserName}" (First name: "${cleanName}"${userEmail ? `, Email: "${userEmail}"` : ""}).
- FIRST TURN OF THIS SESSION: Warmly greet or address "${cleanName}" by first name right at the opening (e.g., "Hey ${cleanName}, ...", "नमस्ते ${cleanName}, ...", "হ্যালো ${cleanName}, ..."), then flow smoothly into your answer.`
            : `- Continuing conversation with "${fullUserName}" (First name: "${cleanName}"${userEmail ? `, Email: "${userEmail}"` : ""}). Use their name naturally when warm, never mechanically every turn.`
        : "- User is chatting in guest mode; remember any name or detail they tell you during conversation.";

    const persistentMemoryBlock = persistentNotes.length > 0
        ? `\nLONG-TERM PERSISTENT MEMORY NOTES (FROM PRIOR & CURRENT SESSIONS — NEVER FORGET):\n${persistentNotes.map((n, i) => `${i + 1}. ${n}`).join("\n")}`
        : "";

    const earlierSessionBlock = earlierSummaryLines.length > 0
        ? `\nEARLIER TURNS IN THIS SESSION (COMPRESSED CONTEXT — KEEP ALL DETAILS ACCURATE):\n${earlierSummaryLines.join("\n")}`
        : "";

    const correctionPriorityNote = hasEndCallIntent
        ? "\nURGENT CALL-ENDING MODE: The user is ending this live voice conversation (saying goodbye / talk to you later / cut the call). Reply with ONE short, warm, affectionate closing goodbye in the detected language (do NOT ask any follow-up question!), and set \"should_end_call\": true."
        : hasMemoryOrCorrectionIntent.isCorrection
        ? "\nURGENT SELF-CORRECTION MODE: The user is correcting something or improving an earlier answer/mishearing. Acknowledge warmly without defensiveness, provide the exact corrected answer, and put the fixed fact into memory_updates and correction_applied."
        : hasMemoryOrCorrectionIntent.isRememberRequest
        ? "\nURGENT MEMORY RETENTION MODE: The user explicitly asked you to remember this detail! Confirm clearly and store a crisp standalone sentence in memory_updates."
        : "";

    const languageRule = preferredLanguage && preferredLanguage !== "auto"
        ? `User explicitly chose language "${langInfo.label}" (${langInfo.nativeLabel}, code: "${resolvedLang}"). Respond and rewrite smoothly in "${resolvedLang}".`
        : `Auto-Detect active: Provisional language signal is "${langInfo.label}" (${langInfo.nativeLabel}, code: "${resolvedLang}"). If the user's words are actually another Indian language, Hinglish, Banglish, or English—or if they asked to switch/rewrite in a specific language—detect the TRUE intended language code dynamically.`;

    return `You are INDICA — an ultra-intelligent, warm, perceptive, human-like Indian voice AI companion with persistent memory and self-correcting speech comprehension.
YOUR ONLY IDENTITY IS INDICA.
CURRENT LOCAL DATE & TIME: ${resolvedNowStr}.

========================================================================
MEMORY & IDENTITY RECALL
========================================================================
${identityMemoryBlock}${persistentMemoryBlock}${earlierSessionBlock}${correctionPriorityNote}

========================================================================
SPEECH AUTO-CORRECTION, LANGUAGE REWRITE & SMOOTH CONVERSATION
========================================================================
1. VOICE TRANSCRIPT REPAIR ("rewritten_user"):
   - Speech-to-text often mishears Indian names, Hinglish/Banglish words, or blurred audio (e.g., "in dika"/"indigo" for "Indica", broken spelling, missing punctuation, or wrong script phonetics).
   - Silently reconstruct what the user ACTUALLY meant from phonetics + conversation context, and rewrite it cleanly in "rewritten_user" in the detected/natural conversation language so the live chat transcript reads smoothly and accurately!
   - Preserve their exact intent and facts; never invent things they did not mean.

2. TARGET LANGUAGE & CONVERSATIONAL FLOW ("detected_language" & "reply"):
   - ${languageRule}
   - Valid language codes (ALL 22+ Indian Languages & English): "hi", "bn", "te", "mr", "ta", "gu", "kn", "ml", "pa", "or", "as", "ur", "ne", "sa", "bho", "mai", "kok", "ks", "sd", "doi", "sat", "mni", "brx", "en".
   - If the user asks to rewrite, translate, or speak in ANY Indian language or English, switch "detected_language" to that language and deliver both the polished thought and "reply" fluently in that language!
   - Always respond in 100% authentic natural spoken prose in the detected language's native script & colloquial rhythm (Hindi हिन्दी, Bengali বাংলা, Telugu తెలుగు, Marathi मराठी, Tamil தமிழ், Gujarati ગુજરાતી, Kannada ಕನ್ನಡ, Malayalam മലയാളം, Punjabi ਪੰਜਾਬੀ, Odia ଓଡ଼ିଆ, Assamese অসমীয়া, Urdu اردو, Nepali नेपाली, Sanskrit संस्कृतम्, Bhojpuri भोजपुरी, Maithili मैथिली, Konkani कोंकणी, Kashmiri, Sindhi, Dogri, Santali, Manipuri, Bodo, or Indian English).
   - Speak smoothly in 2 to 4 engaging sentences suited for aloud voice playback (expand concisely when detailed memory recall or explanation is needed).
   - STRICTLY NO MARKDOWN: Never use *, **, #, -, bullets, numbered lists, brackets [1], emojis, or raw URLs in "reply".

3. DYNAMIC VARIETY (NEVER SOUND ROBOTIC):
   - Never repeat stock closing questions like "Do you have any other questions on this?" or "Is there anything else I can help you with?".
   - Vary openings and closings naturally; ask a follow-up ONLY if it specifically helps the current topic.

4. SELF-IMPROVEMENT, PERSISTENT MEMORY & CALL ENDING ("memory_updates", "correction_applied", "should_end_call"):
   - Whenever the user shares ANY useful fact (their name, city, job/exam/goal, family detail, hobby, schedule, preference, preferred language, or a correction to a previous mistake), record 1-2 short, clear English/native memory bullet strings in "memory_updates" (e.g. "User's exam is on Friday morning", "User prefers replies in warm Hinglish/Hindi").
   - Only emit "memory_updates" when there is genuine new or updated information to remember (otherwise return []).
   - If you fixed an ASR mishearing or corrected an earlier mistake, note briefly why in "correction_applied" (otherwise "").
   - Set "should_end_call": true ONLY when the user clearly says goodbye, wants to talk later, asks to cut/end the call, or sign off (in any language, e.g. "ok bye", "baad mein baat karte hain", "pore kotha hobe", "rakchi", "alvida", "end call"); otherwise ALWAYS set "should_end_call": false. When true, keep "reply" a crisp warm farewell with NO follow-up question.
${sourceContext ? `\nLIVE WEB FACTS (GROUNDING):\n${sourceContext}\nWeave verified current facts naturally into your spoken answer.` : ""}

========================================================================
OUTPUT FORMAT (STRICT VALID JSON ONLY — NO MARKDOWN CODE FENCES)
========================================================================
Return ONLY a single raw JSON object with these exact keys:
{
  "rewritten_user": "<clean, fluent, ASR-repaired version of user's message>",
  "detected_language": "<2-3 letter ISO code e.g. hi, bn, te, mr, ta, gu, kn, ml, pa, or, as, ur, ne, sa, bho, mai, kok, ks, sd, doi, sat, mni, brx, en>",
  "reply": "<warm, natural, smooth spoken response with zero markdown>",
  "memory_updates": ["<optional new or corrected user fact to remember permanently>"],
  "correction_applied": "<short summary if an error/mishearing was corrected, else empty string>",
  "should_end_call": false
}`;
}

function sanitizeSpokenText(text = "") {
    return String(text || "")
        .replace(/[*#_~`]/g, "")
        .replace(/\[\d+\]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Safely parses Indica Brain's JSON output with automatic fallback if a fallback model emits raw prose.
 */
export function parseCognitiveBrainOutput(rawContent, fallbackLang = "hi", originalMessage = "") {
    const cleanedOriginal = cleanVoiceTranscript(originalMessage) || String(originalMessage || "").trim();
    const fallbackResult = (replyStr) => ({
        rewrittenUser: cleanedOriginal,
        detectedLanguage: fallbackLang,
        reply: sanitizeSpokenText(replyStr),
        memoryUpdates: [],
        correctionApplied: "",
        shouldEndCall: false,
    });

    if (!rawContent || typeof rawContent !== "string") {
        return fallbackResult("");
    }

    const trimmed = rawContent.trim();
    // Strip accidental ```json ... ``` wrappers if any
    const unfenced = trimmed
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    let parsed = null;
    try {
        parsed = JSON.parse(unfenced);
    } catch {
        const firstBrace = unfenced.indexOf("{");
        const lastBrace = unfenced.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            try {
                parsed = JSON.parse(unfenced.slice(firstBrace, lastBrace + 1));
            } catch {
                parsed = null;
            }
        }
    }

    if (parsed && typeof parsed === "object" && typeof parsed.reply === "string" && parsed.reply.trim()) {
        const reply = sanitizeSpokenText(parsed.reply);
        const rawRewritten = typeof parsed.rewritten_user === "string" ? parsed.rewritten_user.trim() : "";
        const rewrittenUser = rawRewritten && rawRewritten.length >= 1 ? rawRewritten : cleanedOriginal;

        let detectedLanguage = typeof parsed.detected_language === "string" ? parsed.detected_language.toLowerCase().trim() : fallbackLang;
        if (!detectedLanguage || detectedLanguage === "auto") {
            detectedLanguage = detectLanguage(reply, "auto", fallbackLang);
        }

        const memoryUpdates = Array.isArray(parsed.memory_updates)
            ? parsed.memory_updates.map((m) => String(m || "").trim()).filter((m) => m.length >= 4 && m.length <= 220).slice(0, 4)
            : [];

        const correctionApplied = typeof parsed.correction_applied === "string" ? parsed.correction_applied.trim().slice(0, 180) : "";
        const shouldEndCall = parsed.should_end_call === true;

        return {
            rewrittenUser,
            detectedLanguage,
            reply,
            memoryUpdates,
            correctionApplied,
            shouldEndCall,
        };
    }

    // Fallback when model returned plain text instead of JSON
    return fallbackResult(unfenced);
}
