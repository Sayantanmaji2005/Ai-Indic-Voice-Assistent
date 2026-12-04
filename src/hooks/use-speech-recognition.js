"use client";
import { useEffect, useRef, useState } from "react";
import { IndicaApiClient } from "@/lib/api-client";
import { detectLanguage, languageByCode, languages } from "@/lib/languages";

function isMobileBrowser() {
    if (typeof window === "undefined" || typeof navigator === "undefined") return false;
    return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || "");
}

function pickSupportedMimeType() {
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
    const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    for (const m of candidates) {
        try {
            if (MediaRecorder.isTypeSupported(m)) return m;
        } catch {
            // ignore
        }
    }
    return "";
}

export function useSpeechRecognition({ language, onSpeechResult, onSpeechEnd, onError }) {
    const [isListening, setIsListening] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const recognitionRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const activeMimeTypeRef = useRef("audio/webm");
    const audioChunksRef = useRef([]);
    const transcriptRef = useRef("");
    const mediaStreamRef = useRef(null);
    const audioContextRef = useRef(null);
    const silenceTimerRef = useRef(null);
    const vadIntervalRef = useRef(null);
    const isStoppingRef = useRef(false);
    const selectedLanguage = languageByCode(language);

    const resetSilenceTimer = (delayMs = 1800) => {
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
        }
        silenceTimerRef.current = setTimeout(() => {
            if (transcriptRef.current.trim().length > 0 || audioChunksRef.current.length > 0) {
                stopListening();
            }
        }, delayMs);
    };

    const clearVadTimer = () => {
        if (vadIntervalRef.current) {
            clearInterval(vadIntervalRef.current);
            vadIntervalRef.current = null;
        }
    };

    async function startAmplifiedWhisperRecorder() {
        clearVadTimer();
        let stream = null;
        try {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                        channelCount: 1,
                    },
                });
                mediaStreamRef.current = stream;

                // Boost microphone pre-amp sensitivity (2.3x + high-pass filter + limiter)
                let captureStream = stream;
                let analyser = null;
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    try {
                        const ctx = new AudioCtx();
                        if (ctx.state === "suspended") {
                            await ctx.resume().catch(() => {});
                        }
                        audioContextRef.current = ctx;
                        const src = ctx.createMediaStreamSource(stream);
                        const highpass = ctx.createBiquadFilter();
                        highpass.type = "highpass";
                        highpass.frequency.value = 85;

                        const gain = ctx.createGain();
                        gain.gain.value = 2.3;

                        const compressor = ctx.createDynamicsCompressor();
                        compressor.threshold.value = -18;
                        compressor.ratio.value = 5;

                        analyser = ctx.createAnalyser();
                        analyser.fftSize = 256;

                        const dest = ctx.createMediaStreamDestination();
                        src.connect(highpass);
                        highpass.connect(gain);
                        gain.connect(compressor);
                        compressor.connect(analyser);
                        compressor.connect(dest);
                        captureStream = dest.stream;
                    } catch {
                        captureStream = stream;
                    }
                }

                if (typeof MediaRecorder !== "undefined") {
                    const mimeType = pickSupportedMimeType();
                    const recorder = mimeType
                        ? new MediaRecorder(captureStream, { mimeType, audioBitsPerSecond: 128000 })
                        : new MediaRecorder(captureStream);
                    activeMimeTypeRef.current = recorder.mimeType || mimeType || "audio/webm";
                    recorder.ondataavailable = (e) => {
                        if (e.data && e.data.size > 0) {
                            audioChunksRef.current.push(e.data);
                        }
                    };
                    recorder.start(150);
                    mediaRecorderRef.current = recorder;
                }

                setIsListening(true);

                // Adaptive RMS Voice Activity Detection (auto-stops 1050ms after speech ends on mobile/fallback!)
                if (analyser) {
                    const buf = new Uint8Array(analyser.fftSize);
                    let speechStartedAt = 0;
                    let lastLoudAt = 0;
                    let noiseFloor = 0.012;
                    const openedAt = Date.now();

                    vadIntervalRef.current = setInterval(() => {
                        if (isStoppingRef.current) {
                            clearVadTimer();
                            return;
                        }
                        analyser.getByteTimeDomainData(buf);
                        let sum = 0;
                        for (let i = 0; i < buf.length; i++) {
                            const centered = (buf[i] - 128) / 128;
                            sum += centered * centered;
                        }
                        const rms = Math.sqrt(sum / buf.length);
                        const now = Date.now();

                        if (!speechStartedAt) {
                            noiseFloor = noiseFloor * 0.95 + Math.min(rms, 0.035) * 0.05;
                        }
                        const threshold = Math.max(0.02, noiseFloor * 2.15);

                        if (rms > threshold) {
                            if (!speechStartedAt) speechStartedAt = now;
                            lastLoudAt = now;
                        } else if (speechStartedAt && now - lastLoudAt > 1050) {
                            clearVadTimer();
                            stopListening();
                            return;
                        }

                        if ((speechStartedAt && now - speechStartedAt > 12000) || (!speechStartedAt && now - openedAt > 10000)) {
                            clearVadTimer();
                            stopListening();
                        }
                    }, 90);
                } else {
                    resetSilenceTimer(8000);
                }
                return true;
            }
        } catch (mediaErr) {
            console.warn("MediaRecorder mic access error:", mediaErr);
            onError?.("Microphone permission required. Please allow microphone access and try again.");
            return false;
        }
        return false;
    }

    async function startListening() {
        if (typeof window === "undefined") return;
        transcriptRef.current = "";
        audioChunksRef.current = [];
        isStoppingRef.current = false;

        // On mobile (Android/iOS), browser SpeechRecognition continuous mode drops every 2s & loops beeps;
        // Amplified MediaRecorder + Groq Whisper VAD gives uninterrupted mobile capture!
        const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
        if (!Recognition || isMobileBrowser()) {
            await startAmplifiedWhisperRecorder();
            return;
        }

        try {
            const recognition = new Recognition();
            let speechLang = selectedLanguage.speechCode;
            if (language === "auto" || speechLang === "auto") {
                let detectedLocale = "en-IN";
                if (typeof navigator !== "undefined") {
                    const userLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
                    for (const uLang of userLangs) {
                        if (!uLang) continue;
                        const prefix = uLang.toLowerCase().split("-")[0];
                        const match = languages.find((l) => l.code === prefix && l.code !== "auto");
                        if (match) {
                            detectedLocale = match.speechCode;
                            break;
                        }
                    }
                }
                speechLang = detectedLocale;
            }
            recognition.lang = speechLang;
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.maxAlternatives = 5;

            recognition.onspeechstart = () => {
                resetSilenceTimer(6000);
            };

            recognition.onresult = (event) => {
                let interim = "";
                let final = "";
                for (let i = 0; i < (event.results.length || 0); i++) {
                    const item = event.results[i];
                    if (item?.isFinal) {
                        final += (item[0]?.transcript || "") + " ";
                    } else if (item?.[0]) {
                        interim += item[0].transcript;
                    }
                }
                const currentText = (final.trim() + (interim ? " " + interim.trim() : "")).trim() || event.results[0]?.[0]?.transcript || "";
                if (currentText) {
                    transcriptRef.current = currentText;
                    onSpeechResult?.(currentText, Boolean(final));
                    const silenceWindow = Boolean(final) ? 1100 : 1800;
                    resetSilenceTimer(silenceWindow);
                }
            };

            recognition.onerror = (err) => {
                if (err?.error === "aborted") return;
                if (err?.error === "network" || err?.error === "service-not-allowed" || err?.error === "audio-capture" || err?.error === "no-speech") {
                    try { recognition.abort(); } catch {}
                    recognitionRef.current = null;
                    if (!isStoppingRef.current && !transcriptRef.current.trim()) {
                        void startAmplifiedWhisperRecorder();
                    }
                    return;
                }
                console.warn("Browser SpeechRecognition notice:", err?.error);
            };

            recognition.onend = () => {
                if (!isStoppingRef.current) {
                    if (transcriptRef.current.trim()) {
                        void handleFinishListening();
                        return;
                    }
                    void startAmplifiedWhisperRecorder();
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
            setIsListening(true);
            resetSilenceTimer(10000);
        } catch (err) {
            console.warn("Browser speech recognition could not start, using boosted Whisper:", err);
            await startAmplifiedWhisperRecorder();
        }
    }

    async function handleFinishListening() {
        if (isStoppingRef.current) return;
        isStoppingRef.current = true;
        clearVadTimer();
        setIsListening(false);
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
        const recorder = mediaRecorderRef.current;
        mediaRecorderRef.current = null;
        if (recorder && recorder.state !== "inactive") {
            try { recorder.stop(); } catch {}
        }
        await new Promise((r) => setTimeout(r, 150));

        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }
        if (audioContextRef.current) {
            try { void audioContextRef.current.close(); } catch {}
            audioContextRef.current = null;
        }

        const blobType = activeMimeTypeRef.current || recorder?.mimeType || "audio/webm";
        const chunks = audioChunksRef.current;
        if (chunks.length > 0) {
            setIsTranscribing(true);
            const audioBlob = new Blob(chunks, { type: blobType });
            try {
                const whisperResult = await IndicaApiClient.transcribeAudio(audioBlob, language);
                if (whisperResult && whisperResult.text && whisperResult.text.trim()) {
                    const finalWhisperText = whisperResult.text.trim();
                    const finalDetectedLang = whisperResult.detectedLanguage || detectLanguage(finalWhisperText, language);
                    setIsTranscribing(false);
                    transcriptRef.current = finalWhisperText;
                    onSpeechResult?.(finalWhisperText, true);
                    onSpeechEnd?.(finalWhisperText, finalDetectedLang, audioBlob);
                    return;
                }
            } catch (whisperErr) {
                console.warn("Whisper transcription failed, falling back to browser transcript:", whisperErr);
            } finally {
                setIsTranscribing(false);
            }
        }
        const browserText = transcriptRef.current.trim();
        if (browserText) {
            const detected = detectLanguage(browserText, language);
            const fallbackBlob = audioChunksRef.current.length > 0 ? new Blob(audioChunksRef.current, { type: blobType }) : undefined;
            onSpeechEnd?.(browserText, detected, fallbackBlob);
        } else {
            onError?.("I couldn't hear clearly. Please check your microphone and speak again.");
        }
    }

    function stopListening() {
        clearVadTimer();
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            } catch {}
        }
        void handleFinishListening();
    }

    useEffect(() => {
        return () => {
            clearVadTimer();
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            try { recognitionRef.current?.stop(); } catch {}
            mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
            try { void audioContextRef.current?.close(); } catch {}
        };
    }, []);

    return {
        isListening,
        isTranscribing,
        startListening,
        stopListening,
    };
}
