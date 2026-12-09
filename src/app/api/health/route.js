import { NextResponse } from "next/server";

export async function GET() {
    const providers = {
        search: Boolean(process.env.TAVILY_API_KEY) ? "tavily" : "multi-engine-preview",
        ai: Boolean(process.env.GROQ_API_KEY)
            ? `groq (${process.env.GROQ_MODEL || "qwen/qwen3.8-27b"})`
            : Boolean(process.env.GEMINI_API_KEY)
            ? "gemini-2.5-flash"
            : Boolean(process.env.OPENAI_API_KEY)
            ? `openai (${process.env.OPENAI_MODEL || "gpt-4o-mini"})`
            : "local-synthesizer",
        tts: Boolean(process.env.ELEVENLABS_API_KEY) ? "elevenlabs-multilingual + edge-neural" : "edge-neural",
        imageGen: Boolean(process.env.GEMINI_API_KEY)
            ? "gemini-2.5-flash-image"
            : Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN)
            ? "cloudflare-flux"
            : "pollinations-flux-free",
        database: Boolean(process.env.MONGODB_URI) ? "mongodb" : "local-json-store",
        visionConfigured: Boolean(process.env.GEMINI_API_KEY),
    };
    return NextResponse.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        version: "0.1.0",
        providers,
        uptime: process.uptime(),
    });
}
