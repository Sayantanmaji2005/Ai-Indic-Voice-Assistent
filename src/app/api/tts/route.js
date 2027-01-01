import { NextResponse } from "next/server";
import { ServerTtsService } from "@/lib/server/tts-service";
export async function POST(request) {
    try {
        const { text, language, voiceId, emotion, voiceTelemetry } = (await request.json());
        if (!text || !text.trim()) {
            return NextResponse.json({ success: false, message: "No text provided" }, { status: 400 });
        }
        const audioBuffer = await ServerTtsService.synthesize(text, language, voiceId, emotion, voiceTelemetry);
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
