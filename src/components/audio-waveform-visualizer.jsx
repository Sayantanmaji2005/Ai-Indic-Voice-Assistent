"use client";

import React, { useEffect, useRef } from "react";

const BAR_COUNT = 24;

/**
 * Responsive real-time Web Audio API (AudioContext + AnalyserNode) frequency bar visualizer.
 * Shares existing mic/TTS AnalyserNode refs when provided (zero duplicate mic streams) and can also
 * initialize its own AudioContext + AnalyserNode if used standalone with `enableStandaloneMic`.
 */
export function AudioWaveformVisualizer({
    analyserRef = null,
    ttsAnalyserRef = null,
    ttsWordPulseRef = null,
    state = "listening",
    isMuted = false,
    isUserSpeaking = false,
    enableStandaloneMic = false,
    className = "",
}) {
    const canvasRef = useRef(null);
    const wrapRef = useRef(null);
    const liveStateRef = useRef({ state, isMuted, isUserSpeaking });
    const standaloneAudioRef = useRef({ ctx: null, analyser: null, stream: null });

    useEffect(() => {
        liveStateRef.current = { state, isMuted, isUserSpeaking };
    }, [state, isMuted, isUserSpeaking]);

    // Optional standalone AudioContext + AnalyserNode capture when no external analyserRef is supplied
    useEffect(() => {
        if (!enableStandaloneMic || analyserRef?.current) return undefined;
        let active = true;

        const initMicAnalyser = async () => {
            try {
                if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                if (!active) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }
                const ctx = new AudioCtx();
                const source = ctx.createMediaStreamSource(stream);
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 128;
                analyser.smoothingTimeConstant = 0.72;
                source.connect(analyser);
                standaloneAudioRef.current = { ctx, analyser, stream };
            } catch {
                // Ignore if microphone permission is denied or unavailable
            }
        };

        void initMicAnalyser();

        return () => {
            active = false;
            const { ctx, stream } = standaloneAudioRef.current;
            standaloneAudioRef.current = { ctx: null, analyser: null, stream: null };
            stream?.getTracks?.().forEach((t) => {
                try {
                    t.stop();
                } catch {
                    // ignore
                }
            });
            if (ctx && ctx.state !== "closed") {
                void ctx.close().catch(() => {});
            }
        };
    }, [enableStandaloneMic, analyserRef]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const wrap = wrapRef.current;
        if (!canvas || !wrap) return undefined;

        let rafId = null;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        let width = wrap.clientWidth || 228;
        let height = wrap.clientHeight || 30;
        const levels = new Float32Array(BAR_COUNT).fill(0.08);
        let freqBuffer = null;

        const syncSize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = Math.max(140, wrap.clientWidth || 228);
            height = Math.max(24, wrap.clientHeight || 30);
            const targetW = Math.round(width * dpr);
            const targetH = Math.round(height * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }
        };

        syncSize();
        let ro = null;
        if (typeof ResizeObserver !== "undefined") {
            ro = new ResizeObserver(syncSize);
            ro.observe(wrap);
        } else {
            window.addEventListener("resize", syncSize, { passive: true });
        }

        const drawFrame = (now) => {
            const ctx = canvas.getContext("2d");
            if (!ctx) {
                rafId = requestAnimationFrame(drawFrame);
                return;
            }

            const { state: curState, isMuted: curMuted, isUserSpeaking: curSpeaking } = liveStateRef.current;
            const isSpeakingAi = curState === "speaking" && !curMuted;
            const isThinking = curState === "thinking" && !curMuted;
            const isListening = curState === "listening" && !curMuted;

            const activeAnalyser = isSpeakingAi
                ? ttsAnalyserRef?.current || null
                : analyserRef?.current || standaloneAudioRef.current.analyser || null;

            let binData = null;
            if (!curMuted && activeAnalyser && typeof activeAnalyser.getByteFrequencyData === "function") {
                const count = activeAnalyser.frequencyBinCount || 64;
                if (!freqBuffer || freqBuffer.length !== count) {
                    freqBuffer = new Uint8Array(count);
                }
                activeAnalyser.getByteFrequencyData(freqBuffer);
                binData = freqBuffer;
            }

            const t = now * 0.004;
            const pulseAge = ttsWordPulseRef?.current ? (now - ttsWordPulseRef.current) / 1000 : 99;
            const wordEnvelope = pulseAge >= 0 && pulseAge < 0.36 ? Math.sin((pulseAge / 0.36) * Math.PI) : 0;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            const gap = 3;
            const barWidth = Math.max(2.2, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);
            const midCenter = (BAR_COUNT - 1) / 2;

            for (let i = 0; i < BAR_COUNT; i++) {
                // Symmetrical distribution from center outward for a balanced live waveform
                const distFromCenter = Math.abs(i - midCenter) / midCenter;
                const centerWeight = 1 - distFromCenter * 0.55;
                let target = 0.08;

                if (curMuted || curState === "idle") {
                    target = 0.08;
                } else if (isThinking) {
                    target = 0.14 + (0.28 * (0.5 + 0.5 * Math.sin(t * 1.6 - i * 0.42))) * centerWeight;
                } else if (isSpeakingAi) {
                    if (binData) {
                        const binIdx = Math.min(binData.length - 1, Math.floor(distFromCenter * Math.min(28, binData.length - 2)) + 1);
                        target = Math.max(0.14, (binData[binIdx] / 255) * (0.65 + 0.45 * centerWeight));
                    } else {
                        const harmonic = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 0.72) * Math.cos(t * 1.15 - i * 0.35);
                        target = (0.22 + harmonic * (0.42 + wordEnvelope * 0.34)) * centerWeight;
                    }
                } else if (isListening && binData) {
                    // Focus on human speech frequency bins (bins 1..30)
                    const binIdx = Math.min(binData.length - 1, 1 + Math.round(distFromCenter * Math.min(26, binData.length - 3)));
                    const rawNorm = binData[binIdx] / 255;
                    const ambientFloor = curSpeaking ? 0.16 : 0.09 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.8 + i * 0.5));
                    target = Math.max(ambientFloor, rawNorm * (0.78 + 0.35 * centerWeight));
                }

                const lerpSpeed = target > levels[i] ? 0.36 : 0.2;
                levels[i] += (Math.min(1, target) - levels[i]) * lerpSpeed;

                const barH = Math.max(3, levels[i] * (height - 4));
                const x = i * (barWidth + gap);
                const y = (height - barH) / 2;
                const radius = Math.min(barWidth / 2, barH / 2);

                if (curMuted || curState === "idle") {
                    ctx.fillStyle = "rgba(10, 14, 18, 0.25)";
                } else if (isSpeakingAi) {
                    ctx.fillStyle = i % 3 === 0 ? "#4f46e5" : "#0a0e12";
                } else if (isThinking) {
                    ctx.fillStyle = "rgba(15, 118, 110, 0.78)";
                } else if (curSpeaking || levels[i] > 0.26) {
                    ctx.fillStyle = "#0a0e12";
                } else {
                    ctx.fillStyle = "rgba(10, 14, 18, 0.58)";
                }

                ctx.beginPath();
                if (typeof ctx.roundRect === "function") {
                    ctx.roundRect(x, y, barWidth, barH, radius);
                } else {
                    ctx.rect(x, y, barWidth, barH);
                }
                ctx.fill();
            }

            rafId = requestAnimationFrame(drawFrame);
        };

        rafId = requestAnimationFrame(drawFrame);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            if (ro) {
                ro.disconnect();
            } else {
                window.removeEventListener("resize", syncSize);
            }
        };
    }, [analyserRef, ttsAnalyserRef, ttsWordPulseRef]);

    return (
        <div
            ref={wrapRef}
            className={`indica-audio-waveform-pill ${isMuted ? "is-muted" : `state-${state}`} ${className}`.trim()}
            aria-hidden="true"
        >
            <canvas ref={canvasRef} className="indica-audio-waveform-canvas" />
        </div>
    );
}
