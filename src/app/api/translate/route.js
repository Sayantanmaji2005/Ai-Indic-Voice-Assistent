import { NextResponse } from "next/server";
import { languageByCode } from "@/lib/languages";

const GROQ_TRANSLATE_MODELS = [
    process.env.GROQ_MODEL,
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "llama-3.1-8b-instant",
].filter(Boolean);

function buildTranslationPrompt(langMeta) {
    return [
        `You are an expert native literary and conversational translator for ${langMeta.label} (${langMeta.nativeLabel}).`,
        `Translate the user-provided text accurately, naturally, and idiomatically into ${langMeta.label} (${langMeta.nativeLabel}).`,
        `Write strictly in authentic ${langMeta.script} script (unless English is requested).`,
        "Preserve all markdown formatting (headings, bullet lists, bold emphasis, numbered lists, URLs, code blocks), proper names, and numerical values faithfully.",
        "Return ONLY the translated text. Do not include any preamble, explanations, labels, or surrounding quotes.",
    ].join("\n");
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
        const openAiKey = process.env.OPENAI_API_KEY;
        let translatedText = "";

        if (groqKey) {
            for (const model of GROQ_TRANSLATE_MODELS) {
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
                            temperature: 0.25,
                            max_tokens: 1800,
                        }),
                        signal: AbortSignal.timeout(12000),
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const candidate = data.choices?.[0]?.message?.content?.trim();
                        if (candidate) {
                            translatedText = candidate;
                            break;
                        }
                    }
                } catch (err) {
                    console.warn(`Groq translate (${model}) notice:`, err);
                }
            }
        }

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
                        temperature: 0.25,
                        max_tokens: 1800,
                    }),
                    signal: AbortSignal.timeout(12000),
                });

                if (res.ok) {
                    const data = await res.json();
                    translatedText = data.choices?.[0]?.message?.content?.trim() || "";
                }
            } catch (err) {
                console.warn("OpenAI translate notice:", err);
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
