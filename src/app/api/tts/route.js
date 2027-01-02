import { NextResponse } from "next/server";
import { ServerTtsService } from "@/lib/server/tts-service";

export const maxDuration = 60;

export async function POST(request) {
    try {
        const { text, language, voiceId, emotion, voiceTelemetry, stream = true, preferFreeVoice = false } = (await request.json());
        if (!text || !text.trim()) {
            return NextResponse.json({ success: false, message: "No text provided" }, { status: 400 });
        }

        if (stream !== false) {
            const streamed = await ServerTtsService.synthesizeStream(text, language, voiceId, emotion, voiceTelemetry, Boolean(preferFreeVoice));
            if (streamed?.stream) {
                const ct = streamed.contentType || "audio/mpeg";
                return new Response(streamed.stream, {
                    status: 200,
                    headers: {
                        "Content-Type": ct,
                        "Cache-Control": "no-store, max-age=0",
                        "X-Accel-Buffering": "no",
                        "X-Indica-Tts-Stream": ct.includes("audio/mpeg") ? "1" : "0",
                        "X-Indica-Tts-Provider": streamed.provider || "stream",
                        ...(streamed.geminiThrottled ? { "X-Indica-Tts-Gemini-Throttled": "1" } : {}),
                    },
                });
            }
        }

        const audioBuffer = await ServerTtsService.synthesize(text, language, voiceId, emotion, voiceTelemetry, Boolean(preferFreeVoice));
        if (!audioBuffer) {
            return NextResponse.json(
                { success: false, fallback: true, message: "Speech audio is temporarily unavailable. Use browser speech or try again shortly." },
                {
                    status: 503,
                    headers: { "Retry-After": "10" },
                }
            );
        }
        return new Response(audioBuffer, {
            status: 200,
            headers: {
                "Content-Type": "audio/mpeg",
                "Cache-Control": "public, max-age=3600",
            },
        });
    }
    catch (error) {
        console.error("TTS generation error:", error);
        return NextResponse.json({ success: false, fallback: true, message: "TTS failed" }, { status: 500 });
    }
}
