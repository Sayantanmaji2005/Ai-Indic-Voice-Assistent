import { NextResponse } from "next/server";
import { detectLanguage, languageByCode } from "@/lib/languages";

const STYLE_MODIFIERS = {
  photorealistic: "ultra-detailed photorealistic photography, natural lighting, crisp focus, high dynamic range",
  cinematic: "cinematic movie still, dramatic atmospheric lighting, 35mm lens depth of field, rich color grading",
  illustration: "clean modern editorial digital illustration, refined color palette, crisp vector-inspired composition",
  artistic: "expressive fine art painting, textured brushwork, balanced composition, gallery quality",
  minimal: "minimalist studio design, clean negative space, soft diffused shadows, modern aesthetic",
};

const DIMENSIONS = {
  square: { width: 1024, height: 1024, geminiRatio: "1:1" },
  landscape: { width: 1280, height: 720, geminiRatio: "16:9" },
  portrait: { width: 768, height: 1024, geminiRatio: "3:4" },
};

/**
 * Provider 0: Google Gemini Native Image Generation (gemini-2.5-flash-image / Nano Banana)
 */
async function generateWithGeminiImage(prompt, geminiRatio = "1:1") {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return null;

  const models = ["gemini-2.5-flash-image"];
  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["IMAGE"],
            imageConfig: { aspectRatio: geminiRatio },
          },
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.warn(`Gemini image (${model}) HTTP ${res.status}:`, errText.slice(0, 180));
        continue;
      }

      const json = await res.json();
      const parts = json?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        const inline = part?.inlineData || part?.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || "image/png";
          return {
            dataUrl: `data:${mime};base64,${inline.data}`,
            provider: "Google Gemini (gemini-2.5-flash-image)",
          };
        }
      }
    } catch (err) {
      console.warn(`Gemini image (${model}) notice:`, err?.message || err);
    }
  }
  return null;
}

/**
 * Enhances and translates Indic/Hinglish prompts into clear English image prompts
 * plus produces a warm localized summary & spoken explanation.
 */
async function prepareImagePromptAndCopy(rawPrompt, preferredLanguage = "auto", style = "photorealistic") {
  const detected = detectLanguage(rawPrompt, preferredLanguage);
  const langInfo = languageByCode(detected);
  const styleHint = STYLE_MODIFIERS[style] || STYLE_MODIFIERS.photorealistic;

  const fallbackResult = {
    language: langInfo.code,
    enhancedPrompt: `${rawPrompt.trim()}, ${styleHint}`,
    executiveSummary:
      langInfo.code === "hi"
        ? `"${rawPrompt}" के लिए AI स्टूडियो इमेज सफलतापूर्वक तैयार की गई है।`
        : langInfo.code === "bn"
        ? `"${rawPrompt}"-এর জন্য AI স্টুডিও ছবি সফলভাবে তৈরি করা হয়েছে।`
        : `Generated AI studio artwork for "${rawPrompt}".`,
    spokenExplanation:
      langInfo.code === "hi"
        ? "लीजिए, आपके बताए गए विवरण के अनुसार शानदार AI तस्वीर तैयार हो गई है। आप इसे नीचे देख और डाउनलोड कर सकते हैं।"
        : langInfo.code === "bn"
        ? "আপনার বর্ণনা অনুযায়ী দারুণ একটি AI ছবি তৈরি হয়ে গেছে। আপনি নিচে থেকে ছবিটি দেখতে এবং ডাউনলোড করতে পারবেন।"
        : "Your custom AI image is ready based on your description. You can preview or download it right below.",
  };

  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  const instruction = `You are an expert AI visual prompt engineer and multilingual Indian assistant.
User Input: "${rawPrompt}"
Requested Style: "${style}" (${styleHint})
User Language: ${langInfo.label} (${langInfo.nativeLabel}, code: "${langInfo.code}")

Tasks:
1. "enhancedPrompt": Translate/convert the user's request (even if in Hindi, Bengali, Tamil, Hinglish, etc.) into a crisp, vivid, accurate ENGLISH image-generation prompt (max 55 words) incorporating the requested style naturally. Strip command words like "generate image of", "tasveer banao", "chobi bano", "make a photo of".
2. "executiveSummary": Write 1 short polished sentence in ${langInfo.label} (${langInfo.nativeLabel}) describing the created visual.
3. "spokenExplanation": Write 1-2 gentle, natural spoken sentences in ${langInfo.label} (${langInfo.nativeLabel}) telling the user their image is ready to view and download.

Respond ONLY with valid JSON:
{
  "enhancedPrompt": "...",
  "executiveSummary": "...",
  "spokenExplanation": "..."
}`;

  try {
    if (groqKey) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
          messages: [{ role: "user", content: instruction }],
          response_format: { type: "json_object" },
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const payload = await res.json();
        const raw = payload.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            language: langInfo.code,
            enhancedPrompt: parsed.enhancedPrompt || fallbackResult.enhancedPrompt,
            executiveSummary: parsed.executiveSummary || fallbackResult.executiveSummary,
            spokenExplanation: parsed.spokenExplanation || fallbackResult.spokenExplanation,
          };
        }
      }
    }
    if (geminiKey) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: instruction }] }],
          generationConfig: { response_mime_type: "application/json", temperature: 0.3 },
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const gData = await res.json();
        const raw = gData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            language: langInfo.code,
            enhancedPrompt: parsed.enhancedPrompt || fallbackResult.enhancedPrompt,
            executiveSummary: parsed.executiveSummary || fallbackResult.executiveSummary,
            spokenExplanation: parsed.spokenExplanation || fallbackResult.spokenExplanation,
          };
        }
      }
    }
  } catch (err) {
    console.warn("Prompt enhancement fallback triggered:", err?.message || err);
  }

  return fallbackResult;
}

/**
 * Provider 1: Cloudflare Workers AI (Free 10,000 Neurons/day, zero watermark)
 */
async function generateWithCloudflare(prompt, width, height) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) return null;

  const model = process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell";
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;

  const bodyPayload = model.includes("flux")
    ? { prompt, steps: 4 }
    : { prompt, width, height, num_steps: 20 };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bodyPayload),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.warn("Cloudflare Workers AI image error:", res.status, errText.slice(0, 200));
    return null;
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = await res.json();
    const b64 = json?.result?.image;
    if (b64) {
      return {
        dataUrl: `data:image/jpeg;base64,${b64}`,
        provider: "Cloudflare Workers AI (FLUX.1)",
      };
    }
    return null;
  }

  if (contentType.startsWith("image/")) {
    const arr = await res.arrayBuffer();
    if (arr.byteLength > 1024) {
      return {
        dataUrl: `data:${contentType};base64,${Buffer.from(arr).toString("base64")}`,
        provider: "Cloudflare Workers AI",
      };
    }
  }
  return null;
}

/**
 * Provider 2: Pollinations.ai (Zero-config free fallback, optional API key)
 */
async function generateWithPollinations(prompt, width, height) {
  const seed = Math.floor(Math.random() * 1000000);
  const pollinationsKey = process.env.POLLINATIONS_API_KEY;
  const encoded = encodeURIComponent(prompt);

  const candidates = [];
  if (pollinationsKey) {
    candidates.push({
      url: `https://gen.pollinations.ai/image/${encoded}?width=${width}&height=${height}&model=flux&seed=${seed}&nologo=true`,
      headers: { Authorization: `Bearer ${pollinationsKey}` },
      label: "Pollinations AI (FLUX)",
    });
  }
  candidates.push(
    {
      url: `https://image.pollinations.ai/prompt/${encoded}?width=${width}&height=${height}&nologo=true&seed=${seed}&model=flux`,
      headers: { "User-Agent": "Indica-AI-Studio/1.0" },
      label: "Pollinations AI (FLUX Free)",
    },
    {
      url: `https://image.pollinations.ai/prompt/${encoded}?width=${Math.min(width, 1024)}&height=${Math.min(height, 1024)}&nologo=true&seed=${seed}`,
      headers: { "User-Agent": "Indica-AI-Studio/1.0" },
      label: "Pollinations AI Free",
    }
  );

  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate.url, {
        headers: candidate.headers,
        signal: AbortSignal.timeout(26000),
      });
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) continue;
      const arr = await res.arrayBuffer();
      if (arr.byteLength < 2048) continue;
      return {
        dataUrl: `data:${contentType.split(";")[0]};base64,${Buffer.from(arr).toString("base64")}`,
        provider: candidate.label,
      };
    } catch (err) {
      console.warn("Pollinations candidate failed:", candidate.label, err?.message || err);
    }
  }
  return null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const rawPrompt = String(body.prompt || body.query || "").trim();
    if (!rawPrompt) {
      return NextResponse.json(
        { success: false, message: "Please describe the photo or artwork you want Indica to generate." },
        { status: 400 }
      );
    }

    const style = STYLE_MODIFIERS[body.style] ? body.style : "photorealistic";
    const aspectRatio = DIMENSIONS[body.aspectRatio] ? body.aspectRatio : "square";
    const { width, height, geminiRatio } = DIMENSIONS[aspectRatio];

    const prepared = await prepareImagePromptAndCopy(rawPrompt, body.language || "auto", style);

    let generated = await generateWithGeminiImage(prepared.enhancedPrompt, geminiRatio);
    if (!generated) {
      generated = await generateWithCloudflare(prepared.enhancedPrompt, width, height);
    }
    if (!generated) {
      generated = await generateWithPollinations(prepared.enhancedPrompt, width, height);
    }

    if (!generated) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Free image generator is temporarily busy. Please try again in a few seconds, or configure CLOUDFLARE_ACCOUNT_ID & CLOUDFLARE_API_TOKEN in .env.local for dedicated free FLUX generation (10k Neurons/day).",
        },
        { status: 503 }
      );
    }

    const answerMarkdown = [
      `### 🎨 AI Studio Image Generated`,
      "",
      `**Original Request:** ${rawPrompt}`,
      "",
      `**Studio Visual Prompt:** ${prepared.enhancedPrompt}`,
      "",
      `- **Resolution:** ${width} × ${height} (${aspectRatio})`,
      `- **Art Style:** ${style.replace("_", " ")}`,
      `- **Engine:** ${generated.provider}`,
    ].join("\n");

    return NextResponse.json({
      success: true,
      data: {
        query: rawPrompt,
        language: prepared.language,
        mode: "generate_image",
        confidence: "high",
        usedLiveSources: false,
        executiveSummary: prepared.executiveSummary,
        spokenExplanation: prepared.spokenExplanation,
        answer: answerMarkdown,
        whyThisAnswer: `Generated custom artwork using ${generated.provider} with multilingual prompt optimization.`,
        reasoningSummary: `Translated request into an English studio prompt and synthesized a ${width}x${height} ${style} image.`,
        reasoningSteps: [
          `Detected input language (${prepared.language}) and extracted visual subjects`,
          `Engineered detailed ${style} visual prompt for diffusion synthesis`,
          `Rendered ${width}×${height} artwork via ${generated.provider}`,
        ],
        sources: [],
        images: [],
        related: [
          `${rawPrompt} in cinematic style`,
          `${rawPrompt} minimalist illustration`,
        ],
        generatedImage: {
          dataUrl: generated.dataUrl,
          prompt: rawPrompt,
          enhancedPrompt: prepared.enhancedPrompt,
          provider: generated.provider,
          width,
          height,
          style,
          aspectRatio,
        },
      },
    });
  } catch (error) {
    console.error("Image generation error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to generate image right now. Please try again." },
      { status: 500 }
    );
  }
}
