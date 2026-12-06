import { NextResponse } from "next/server";
import { languageByCode } from "@/lib/languages";

const GTX_LANG_MAP = {
    bho: "bho",
    mai: "mai",
    kok: "gom",
    mni: "mni-Mtei",
};

function getGroqTranslateModels() {
    const ordered = [
        "openai/gpt-oss-20b",
        process.env.GROQ_MODEL,
        "qwen/qwen3.8-27b",
        "openai/gpt-oss-120b",
        "allam-2-7b",
    ].filter(Boolean);
    return Array.from(new Set(ordered));
}

function cleanTranslatedOutput(raw) {
    if (!raw) return "";
    return String(raw)
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .trim();
}

function buildTranslationPrompt(langMeta) {
    return [
        `You are an expert native literary and conversational translator for ${langMeta.label} (${langMeta.nativeLabel}).`,
        `Translate the user-provided text accurately, naturally, and idiomatically into ${langMeta.label} (${langMeta.nativeLabel}).`,
        `Write strictly in authentic ${langMeta.script} script (unless English is requested).`,
        "Preserve all markdown formatting (headings, bullet lists, bold emphasis, numbered lists, URLs, code blocks), proper names, and numerical values faithfully.",
        "Return ONLY the translated text. Do not include any preamble, explanations, labels, thinking tags, or surrounding quotes.",
    ].join("\n");
}

function splitTextIntoChunks(text, maxLen = 1400) {
    if (text.length <= maxLen) return [text];
    const paragraphs = text.split(/\n{2,}/);
    const chunks = [];
    let current = "";
    for (const para of paragraphs) {
        if (!current) {
            if (para.length <= maxLen) {
                current = para;
            } else {
                for (let i = 0; i < para.length; i += maxLen) {
                    chunks.push(para.slice(i, i + maxLen));
                }
            }
        } else if (current.length + 2 + para.length <= maxLen) {
            current += "\n\n" + para;
        } else {
            chunks.push(current);
            if (para.length <= maxLen) {
                current = para;
            } else {
                current = "";
                for (let i = 0; i < para.length; i += maxLen) {
                    chunks.push(para.slice(i, i + maxLen));
                }
            }
        }
    }
    if (current) chunks.push(current);
    return chunks;
}

async function translateViaGoogleGtx(text, targetCode) {
    const tl = GTX_LANG_MAP[targetCode] || targetCode;
    const chunks = splitTextIntoChunks(text, 1400);
    const translatedParts = [];

    for (const chunk of chunks) {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(chunk)}`;
        const res = await fetch(url, {
            method: "GET",
            headers: { "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) return "";
        const data = await res.json().catch(() => null);
        if (!Array.isArray(data?.[0])) return "";
        const piece = data[0].map((seg) => (Array.isArray(seg) ? seg[0] || "" : "")).join("");
        if (!piece) return "";
        translatedParts.push(piece);
    }

    return translatedParts.join("\n\n").trim();
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => ({}));
        const rawText = typeof body?.text === "string" ? body.text.trim() : "";
        const targetCode = typeof body?.targetLanguage === "string" ? body.targetLanguage.trim().toLowerCase() : "";

        if (!rawText) {
            return NextResponse.json({ success: false, message: "Text to translate is required." }, { status: 400 });
        }
        if (!targetCode || targetCode === "auto") {
            return NextResponse.json({ success: false, message: "Valid target language is required." }, { status: 400 });
        }

        const text = rawText.slice(0, 12000);
        const langMeta = languageByCode(targetCode);
        const systemPrompt = buildTranslationPrompt(langMeta);

        const groqKey = process.env.GROQ_API_KEY;
        const geminiKey = process.env.GEMINI_API_KEY;
        const openAiKey = process.env.OPENAI_API_KEY;
        let translatedText = "";

        // 1. Groq fast models (with generous max_tokens so reasoning models never truncate content)
        if (groqKey) {
            const models = getGroqTranslateModels();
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
                            messages: [
                                { role: "system", content: systemPrompt },
                                { role: "user", content: text },
                            ],
                            temperature: 0.2,
                            max_tokens: 4096,
                        }),
                        signal: AbortSignal.timeout(14000),
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const candidate = cleanTranslatedOutput(data.choices?.[0]?.message?.content);
                        if (candidate) {
                            translatedText = candidate;
                            break;
                        }
                    } else {
                        const errPreview = await res.text().catch(() => "");
                        console.warn(`Groq translate (${model}) HTTP ${res.status}:`, errPreview.slice(0, 180));
                    }
                } catch (err) {
                    console.warn(`Groq translate (${model}) notice:`, err);
                }
            }
        }

        // 2. Google Gemini Flash fallback (if configured)
        if (!translatedText && geminiKey) {
            for (const gModel of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
                try {
                    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiKey}`;
                    const gRes = await fetch(geminiUrl, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: `${systemPrompt}\n\n${text}` }] }],
                            generationConfig: { temperature: 0.2 },
                        }),
                        signal: AbortSignal.timeout(12000),
                    });
                    if (gRes.ok) {
                        const gData = await gRes.json();
                        const candidate = cleanTranslatedOutput(gData.candidates?.[0]?.content?.parts?.[0]?.text);
                        if (candidate) {
                            translatedText = candidate;
                            break;
                        }
                    }
                } catch (gemErr) {
                    console.warn(`Gemini translate (${gModel}) notice:`, gemErr);
                }
            }
        }

        // 3. OpenAI fallback (if configured & active)
        if (!translatedText && openAiKey) {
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
                            { role: "user", content: text },
                        ],
                        temperature: 0.2,
                        max_tokens: 4096,
                    }),
                    signal: AbortSignal.timeout(12000),
                });

                if (res.ok) {
                    const data = await res.json();
                    translatedText = cleanTranslatedOutput(data.choices?.[0]?.message?.content);
                }
            } catch (err) {
                console.warn("OpenAI translate notice:", err);
            }
        }

        // 4. Zero-quota Google Translate fallback (guarantees high availability even under LLM rate limits)
        if (!translatedText) {
            try {
                translatedText = await translateViaGoogleGtx(text, langMeta.code);
            } catch (gtxErr) {
                console.warn("GTX translate fallback notice:", gtxErr);
            }
        }

        if (!translatedText) {
            return NextResponse.json(
                { success: false, message: "Translation service is temporarily unavailable." },
                { status: 503 }
            );
        }

        return NextResponse.json({
            success: true,
            translatedText,
            targetLanguage: langMeta.code,
            targetLabel: langMeta.label,
            nativeLabel: langMeta.nativeLabel,
            script: langMeta.script,
            direction: langMeta.direction || "ltr",
        });
    } catch (error) {
        console.error("Translate API error:", error);
        return NextResponse.json(
            { success: false, message: "Failed to translate message." },
            { status: 500 }
        );
    }
}
