"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Mic, MicOff, PhoneOff, X, ChevronDown, Check, MessageSquare, ArrowUpRight, Globe, Sparkles, Send } from "lucide-react";
import { languages, languageByCode } from "@/lib/languages";
import { getVoiceAgentForLanguage } from "@/lib/agents/indic-voice-agents";
import { useAuth } from "@/lib/auth-context";

// 12-bar natural acoustic wave graduated envelope (mirrored left & right for balanced mobile & desktop presentation)
const ACOUSTIC_WAVE_WEIGHTS = [0.16, 0.24, 0.38, 0.56, 0.8, 1.0, 0.86, 0.64, 0.48, 0.7, 0.5, 0.28];

// 120 FPS High-Precision Living Acoustic Stage - GPU Composited
function IndicaAcousticVisualizer({
    state,
    isMuted = false,
    isUserSpeaking = false,
    onOrbClick,
    analyserRef,
}) {
    const leftBarsRef = useRef([]);
    const rightBarsRef = useRef([]);
    const haloRef = useRef(null);
    const coreRef = useRef(null);
    const animationFrameRef = useRef(null);

    useEffect(() => {
        let isRunning = true;
        let prevTime = performance.now();
        let smoothLevel = 0.08;
        const freqData = analyserRef?.current ? new Uint8Array(analyserRef.current.frequencyBinCount) : null;

        const animateWaveform = (now) => {
            if (!isRunning) return;

            const dt = Math.min((now - prevTime) / 1000, 0.05);
            prevTime = now;

            let targetLevel = 0.08;
            if (isMuted || state === "idle") {
                targetLevel = 0.06;
            } else if (state === "listening") {
                if (analyserRef?.current && isUserSpeaking && freqData) {
                    try {
                        analyserRef.current.getByteFrequencyData(freqData);
                        let sum = 0;
                        const count = Math.min(12, freqData.length);
                        for (let i = 0; i < count; i++) {
                            sum += freqData[i * 2] || 0;
                        }
                        const avg = sum / (count * 255);
                        targetLevel = Math.max(0.16, Math.min(1.0, avg * 2.5));
                    } catch {
                        const t = now * 0.004;
                        targetLevel = 0.58 + 0.3 * Math.sin(t);
                    }
                } else if (isUserSpeaking) {
                    const t = now * 0.0042;
                    targetLevel = 0.62 + 0.28 * Math.sin(t);
                } else {
                    const t = now * 0.0017;
                    targetLevel = 0.14 + 0.07 * Math.sin(t);
                }
            } else if (state === "speaking") {
                const t = now * 0.0032;
                targetLevel = 0.56 + 0.3 * Math.sin(t);
            } else if (state === "thinking") {
                const t = now * 0.0022;
                targetLevel = 0.34 + 0.16 * Math.sin(t);
            }

            const lerpFactor = 1 - Math.exp(-dt * 14);
            smoothLevel += (targetLevel - smoothLevel) * lerpFactor;

            const time = now * 0.0024;
            const leftBars = leftBarsRef.current;
            const rightBars = rightBarsRef.current;

            for (let i = 0; i < 12; i++) {
                const weight = ACOUSTIC_WAVE_WEIGHTS[i];
                const waveAmp = isMuted ? 0.04 : 0.14;

                const rhythmWaveLeft = Math.sin(time * 3.1 + i * 0.42) * waveAmp + Math.cos(time * 1.8 - i * 0.3) * (waveAmp * 0.55);
                const voiceSurgeLeft = smoothLevel * 0.68 * Math.sin((i / 11) * Math.PI);
                const scaleLeft = Math.max(0.1, Math.min(1.0, weight * (0.3 + smoothLevel * 0.7) + rhythmWaveLeft * (0.2 + smoothLevel * 0.8) + voiceSurgeLeft));
                const opacityLeft = isMuted ? 0.32 : Math.max(0.42, 0.36 + scaleLeft * 0.64);

                const elL = leftBars[i];
                if (elL) {
                    elL.style.transform = `scaleY(${scaleLeft.toFixed(3)}) translateZ(0)`;
                    elL.style.opacity = opacityLeft.toFixed(2);
                }

                const rhythmWaveRight = Math.sin(time * 3.1 - i * 0.42) * waveAmp + Math.cos(time * 1.8 + i * 0.3) * (waveAmp * 0.55);
                const voiceSurgeRight = smoothLevel * 0.68 * Math.sin((i / 11) * Math.PI);
                const scaleRight = Math.max(0.1, Math.min(1.0, weight * (0.3 + smoothLevel * 0.7) + rhythmWaveRight * (0.2 + smoothLevel * 0.8) + voiceSurgeRight));
                const opacityRight = isMuted ? 0.32 : Math.max(0.42, 0.36 + scaleRight * 0.64);

                const elR = rightBars[i];
                if (elR) {
                    elR.style.transform = `scaleY(${scaleRight.toFixed(3)}) translateZ(0)`;
                    elR.style.opacity = opacityRight.toFixed(2);
                }
            }

            if (haloRef.current) {
                const haloScale = (1 + smoothLevel * 0.24 + Math.sin(time * 2.1) * 0.025).toFixed(3);
                const haloOpacity = isMuted ? "0.25" : (0.72 + smoothLevel * 0.28).toFixed(2);
                haloRef.current.style.transform = `scale(${haloScale}) translateZ(0)`;
                haloRef.current.style.opacity = haloOpacity;
            }

            if (coreRef.current) {
                const coreScale = (1 + smoothLevel * 0.08 + Math.sin(time * 2.1) * 0.012).toFixed(3);
                coreRef.current.style.transform = `scale(${coreScale}) translateZ(0)`;
            }

            animationFrameRef.current = requestAnimationFrame(animateWaveform);
        };

        animationFrameRef.current = requestAnimationFrame(animateWaveform);

        return () => {
            isRunning = false;
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [state, isMuted, isUserSpeaking, analyserRef]);

    return (
        <div className="indica-live-soundstage-row">
            {/* LEFT FLOWING AUDIO WAVE RHYTHM */}
            <div className="indica-equalizer-cluster left">
                {ACOUSTIC_WAVE_WEIGHTS.map((_, idx) => (
                    <span
                        key={`left-${idx}`}
                        ref={(el) => { leftBarsRef.current[idx] = el; }}
                        className="indica-sound-bar"
                    />
                ))}
            </div>

            {/* CENTRAL LIVING ACOUSTIC ORB */}
            <div
                className={`indica-live-orb-button-wrap state-${isMuted ? "muted" : state}`}
                onClick={onOrbClick}
                role="button"
                tabIndex={0}
                title={state === "speaking" ? "Tap to interrupt" : "Tap to speak or send"}
            >
                {/* Soft Feathered Circular Glow Halo (No rectangular paint boundary clipping) */}
                <div
                    ref={haloRef}
                    className="indica-orb-ambient-halo"
                />

                {/* Animated Listening Pulse Halo */}
                {!isMuted && state === "listening" && (
                    <div className="indica-orb-pulse-ring" />
                )}

                {/* Beveled Liquid-Glass Outer Ring */}
                <div className="indica-orb-bevel-ring">
                    <div className="indica-orb-neon-ring">
                        <div
                            ref={coreRef}
                            className="indica-orb-navy-core"
                        >
                            {isMuted ? (
                                <MicOff size={34} strokeWidth={2.1} className="indica-core-mic-icon muted-icon" />
                            ) : (
                                <Mic size={36} strokeWidth={2.1} className="indica-core-mic-icon" />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT FLOWING AUDIO WAVE RHYTHM */}
            <div className="indica-equalizer-cluster right">
                {ACOUSTIC_WAVE_WEIGHTS.map((_, idx) => (
                    <span
                        key={`right-${idx}`}
                        ref={(el) => { rightBarsRef.current[idx] = el; }}
                        className="indica-sound-bar"
                    />
                ))}
            </div>
        </div>
    );
}

export function IndicaLiveAssistant({
    isOpen = true,
    onClose,
    initialLanguage = "auto",
    initialPrompt = "",
    onOpenInWorkspace,
}) {
    const { addToHistory } = useAuth();
    const [state, setState] = useState("listening"); // 'listening' | 'thinking' | 'speaking' | 'idle'
    const [selectedLanguage, setSelectedLanguage] = useState(initialLanguage);
    const [activeAgent, setActiveAgent] = useState(() => getVoiceAgentForLanguage(initialLanguage === "auto" ? "hi" : initialLanguage));
    const [detectedLangCode, setDetectedLangCode] = useState(null);
    const [langDropdownOpen, setLangDropdownOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

    const [showTranscript, setShowTranscript] = useState(true);
    const [currentUserText, setCurrentUserText] = useState("");
    const [currentAiText, setCurrentAiText] = useState("");
    const [isHearingAudio, setIsHearingAudio] = useState(false);
    const [conversationHistory, setConversationHistory] = useState([]);
    const chatScrollRef = useRef(null);

    useEffect(() => {
        if (chatScrollRef.current) {
            chatScrollRef.current.scrollTo({
                top: chatScrollRef.current.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [conversationHistory, currentUserText, currentAiText, state]);

    const [liveSearchSources, setLiveSearchSources] = useState([]);
    const [lastSearchQuery, setLastSearchQuery] = useState("");

    // References
    const recognitionRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const micStreamRef = useRef(null);
    const micSourceNodeRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const currentAudioRef = useRef(null);
    const isMutedRef = useRef(false);
    const silenceTimerRef = useRef(null);
    const speechSafetyTimerRef = useRef(null);
    const vadIntervalRef = useRef(null);
    const amplifiedDestRef = useRef(null);
    const stateRef = useRef(state);
    const selectedLanguageRef = useRef(selectedLanguage);
    const conversationHistoryRef = useRef(conversationHistory);
    const isProcessingTurnRef = useRef(false);
    const isStartingRef = useRef(false);
    const userSpokeRef = useRef(false);
    const liveTextRef = useRef("");
    const detectedLanguageRef = useRef(null);
    const startListeningRef = useRef(null);
    const idleFollowupTimerRef = useRef(null);
    const idlePromptCountRef = useRef(0);
    const consecutiveErrorsRef = useRef(0);
    const sessionTokenRef = useRef(0);
    const initialPromptHandledRef = useRef(false);

    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    useEffect(() => {
        isMutedRef.current = isMuted;
    }, [isMuted]);

    useEffect(() => {
        selectedLanguageRef.current = selectedLanguage;
    }, [selectedLanguage]);

    useEffect(() => {
        conversationHistoryRef.current = conversationHistory;
    }, [conversationHistory]);

    // Resolve valid BCP-47 speech recognition locale
    const getResolvedSpeechLocale = useCallback((langCode) => {
        if (!langCode || langCode === "auto") {
            if (detectedLanguageRef.current && detectedLanguageRef.current !== "auto") {
                const info = languageByCode(detectedLanguageRef.current);
                return info.speechCode || "en-IN";
            }
            if (typeof navigator !== "undefined") {
                const navLang = (navigator.languages?.[0] || navigator.language || "").toLowerCase();
                if (navLang.startsWith("bn")) return "bn-IN";
                if (navLang.startsWith("hi")) return "hi-IN";
                if (navLang.startsWith("ta")) return "ta-IN";
                if (navLang.startsWith("te")) return "te-IN";
                if (navLang.startsWith("mr")) return "mr-IN";
                if (navLang.startsWith("gu")) return "gu-IN";
                if (navLang.startsWith("pa")) return "pa-IN";
                if (navLang.startsWith("kn")) return "kn-IN";
                if (navLang.startsWith("ml")) return "ml-IN";
                if (navLang.startsWith("en")) return "en-IN";
            }
            return "en-IN";
        }
        const langInfo = languageByCode(langCode);
        return langInfo.speechCode || "hi-IN";
    }, []);

    const initAudioContext = useCallback(() => {
        if (typeof window === "undefined") return;
        if (!audioContextRef.current) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                const ctx = new AudioCtx();
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 64;
                analyser.smoothingTimeConstant = 0.7;
                audioContextRef.current = ctx;
                analyserRef.current = analyser;
            }
        }
    }, []);

    const connectMicToAnalyser = useCallback(async (stream) => {
        try {
            initAudioContext();
            const ctx = audioContextRef.current;
            const analyser = analyserRef.current;
            if (!ctx || !analyser) return null;

            if (ctx.state === "suspended") {
                await ctx.resume();
            }
            if (micSourceNodeRef.current) {
                try {
                    micSourceNodeRef.current.disconnect();
                } catch {
                    // ignore
                }
            }

            const source = ctx.createMediaStreamSource(stream);
            micSourceNodeRef.current = source;

            // High-sensitivity vocal boost chain:
            // 1. 85Hz high-pass filter cuts AC/fan hum & wind rumble
            const highpass = ctx.createBiquadFilter();
            highpass.type = "highpass";
            highpass.frequency.value = 85;

            // 2. 2.4x pre-amp gain boosts soft/distant voices
            const preampGain = ctx.createGain();
            preampGain.gain.value = 2.4;

            // 3. Soft-knee compressor prevents loud voice clipping
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = -18;
            compressor.knee.value = 14;
            compressor.ratio.value = 5;
            compressor.attack.value = 0.004;
            compressor.release.value = 0.2;

            // Destination stream for amplified Groq Whisper capture (never connected to speakers!)
            const dest = ctx.createMediaStreamDestination();
            amplifiedDestRef.current = dest;

            source.connect(highpass);
            highpass.connect(preampGain);
            preampGain.connect(compressor);
            compressor.connect(analyser);
            compressor.connect(dest);

            return dest.stream;
        } catch (err) {
            console.warn("Mic analyser notice:", err);
            return null;
        }
    }, [initAudioContext]);

    const clearSpeechSafetyTimer = useCallback(() => {
        if (speechSafetyTimerRef.current) {
            clearTimeout(speechSafetyTimerRef.current);
            speechSafetyTimerRef.current = null;
        }
    }, []);

    const stopAiSpeech = useCallback(() => {
        clearSpeechSafetyTimer();
        if (currentAudioRef.current) {
            try {
                currentAudioRef.current.onended = null;
                currentAudioRef.current.onerror = null;
                currentAudioRef.current.pause();
                currentAudioRef.current.currentTime = 0;
            } catch {
                // ignore
            }
            currentAudioRef.current = null;
        }
        if (typeof window !== "undefined" && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
    }, [clearSpeechSafetyTimer]);

    const resetIdleTimer = useCallback(() => {
        if (idleFollowupTimerRef.current) {
            clearTimeout(idleFollowupTimerRef.current);
            idleFollowupTimerRef.current = null;
        }
    }, []);

    const finishSpeakingAndListen = useCallback(() => {
        clearSpeechSafetyTimer();
        isProcessingTurnRef.current = false;
        if (!isMutedRef.current) {
            setState("listening");
            setTimeout(() => {
                if (stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                    startListeningRef.current?.();
                }
            }, 140);
        } else {
            setState("idle");
        }
    }, [clearSpeechSafetyTimer]);

    // Fallback SpeechSynthesis
    const fallbackBrowserSpeech = useCallback((text, lang) => {
        if (typeof window === "undefined" || !window.speechSynthesis) {
            finishSpeakingAndListen();
            return;
        }

        try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            const langInfo = languageByCode(lang || "en");
            utterance.lang = langInfo.speechCode || "en-IN";
            utterance.rate = 1.0;
            utterance.pitch = 1.0;

            const voices = window.speechSynthesis.getVoices();
            const matchingVoice = voices.find((v) =>
                v.lang.toLowerCase().startsWith(langInfo.code.toLowerCase())
            );
            if (matchingVoice) utterance.voice = matchingVoice;

            utterance.onend = () => finishSpeakingAndListen();
            utterance.onerror = () => finishSpeakingAndListen();

            // Safety timeout in case Chromium speechSynthesis fails to fire onend
            clearSpeechSafetyTimer();
            const safetyDurationMs = Math.min(24000, Math.max(4500, text.length * 85));
            speechSafetyTimerRef.current = setTimeout(() => {
                if (isProcessingTurnRef.current) {
                    try {
                        window.speechSynthesis.cancel();
                    } catch {
                        // ignore
                    }
                    finishSpeakingAndListen();
                }
            }, safetyDurationMs);

            window.speechSynthesis.speak(utterance);
        } catch {
            finishSpeakingAndListen();
        }
    }, [finishSpeakingAndListen, clearSpeechSafetyTimer]);

    // Synthesize high-fidelity voice and play cleanly
    const playAiSpokenResponse = useCallback(async (text, lang) => {
        stopAiSpeech();

        // Pause recognition while AI speaks to prevent echo loop
        if (recognitionRef.current) {
            sessionTokenRef.current += 1;
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        try {
            const ttsRes = await fetch("/api/tts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text,
                    language: lang,
                }),
                signal: AbortSignal.timeout(10000),
            });

            if (ttsRes.ok) {
                const blob = await ttsRes.blob();
                if (blob.size > 200) {
                    const audioUrl = URL.createObjectURL(blob);
                    const audio = new Audio(audioUrl);
                    currentAudioRef.current = audio;

                    audio.onended = () => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudioRef.current = null;
                        finishSpeakingAndListen();
                    };

                    audio.onerror = () => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudioRef.current = null;
                        fallbackBrowserSpeech(text, lang);
                    };

                    clearSpeechSafetyTimer();
                    speechSafetyTimerRef.current = setTimeout(() => {
                        if (isProcessingTurnRef.current && currentAudioRef.current === audio) {
                            URL.revokeObjectURL(audioUrl);
                            currentAudioRef.current = null;
                            finishSpeakingAndListen();
                        }
                    }, 30000);

                    await audio.play();
                    return;
                }
            }
        } catch (e) {
            console.warn("TTS fetch attempt notice:", e);
        }

        fallbackBrowserSpeech(text, lang);
    }, [stopAiSpeech, fallbackBrowserSpeech, finishSpeakingAndListen, clearSpeechSafetyTimer]);

    // Process user spoken query -> Live AI chat -> Voice playback
    const processUserSpokenTurn = useCallback(async (spokenText) => {
        const text = spokenText?.trim();
        if (!text || isProcessingTurnRef.current) return;

        resetIdleTimer();
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }

        // Invalidate current recognition session immediately
        sessionTokenRef.current += 1;
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        idlePromptCountRef.current = 0;
        isProcessingTurnRef.current = true;
        liveTextRef.current = "";
        userSpokeRef.current = false;
        setState("thinking");
        setCurrentUserText("");
        setCurrentAiText("");
        setLastSearchQuery(text);

        const prevHistory = conversationHistoryRef.current || [];
        const newHistory = [...prevHistory, { role: "user", content: text }];
        conversationHistoryRef.current = newHistory;
        setConversationHistory(newHistory);

        try {
            const clientTimezone = typeof Intl !== "undefined"
                ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
                : "Asia/Kolkata";
            const clientTime = new Date().toLocaleString("en-IN", {
                dateStyle: "full",
                timeStyle: "short",
            });

            const res = await fetch("/api/live-chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: text,
                    history: prevHistory,
                    language: selectedLanguageRef.current,
                    clientTime,
                    clientTimezone,
                }),
                signal: AbortSignal.timeout(15000),
            });

            if (!res.ok) {
                throw new Error(`Live chat HTTP ${res.status}`);
            }

            const data = await res.json();
            const reply = data.reply || (selectedLanguageRef.current === "bn" ? "আমি আপনার কথা শুনেছি।" : "I hear you clearly.");
            const replyLang = data.language || selectedLanguageRef.current;

            if (data.language) {
                detectedLanguageRef.current = data.language;
                setDetectedLangCode(data.language);
            }

            if (data.agent) {
                setActiveAgent(data.agent);
            } else if (replyLang) {
                setActiveAgent(getVoiceAgentForLanguage(replyLang));
            }

            setCurrentAiText(reply);
            const withAssistant = [...newHistory, { role: "assistant", content: reply }];
            conversationHistoryRef.current = withAssistant;
            setConversationHistory(withAssistant);

            if (data.sources && Array.isArray(data.sources) && data.sources.length > 0) {
                setLiveSearchSources(data.sources);
            } else {
                setLiveSearchSources([]);
            }

            // Persist substantive spoken turns into user's safe chat history
            if (text.length >= 4) {
                const liveSources = Array.isArray(data.sources) ? data.sources : [];
                addToHistory?.(text, replyLang, "ai", {
                    query: text,
                    language: replyLang,
                    mode: "ai",
                    confidence: "high",
                    usedLiveSources: liveSources.length > 0,
                    whyThisAnswer: liveSources.length > 0
                        ? "Generated from Indica Live conversational voice AI with real-time web grounding."
                        : "Generated from Indica Live conversational voice AI.",
                    answer: reply,
                    executiveSummary: reply,
                    spokenExplanation: reply,
                    sources: liveSources,
                    images: [],
                    keyFacts: [],
                    related: [],
                    reasoningSteps: [],
                });
            }

            setState("speaking");
            await playAiSpokenResponse(reply, replyLang);
        } catch (err) {
            console.error("Live turn processing error:", err);
            const fallbackReply = selectedLanguageRef.current === "bn"
                ? "দুঃখিত, একটু সমস্যা হয়েছে। অনুগ্রহ করে আবার বলুন।"
                : selectedLanguageRef.current === "hi"
                ? "माफ़ कीजिए, नेटवर्क में थोड़ी दिक्कत आई। कृपया फिर से बोलिए।"
                : "I missed that for a moment due to a network hiccup. Please go ahead and say it again.";

            setCurrentAiText(fallbackReply);
            const withFallback = [...newHistory, { role: "assistant", content: fallbackReply }];
            conversationHistoryRef.current = withFallback;
            setConversationHistory(withFallback);
            setState("speaking");
            await playAiSpokenResponse(fallbackReply, selectedLanguageRef.current === "auto" ? "en" : selectedLanguageRef.current);
        }
    }, [addToHistory, playAiSpokenResponse, resetIdleTimer]);

    // Fallback: Transcribe audio using server Whisper if Web Speech API produced nothing
    const transcribeWithServerWhisper = useCallback(async () => {
        if (!audioChunksRef.current.length || isProcessingTurnRef.current) return;
        try {
            setState("thinking");
            const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
            audioChunksRef.current = [];

            const formData = new FormData();
            formData.append("file", audioBlob, "speech.webm");
            if (selectedLanguageRef.current && selectedLanguageRef.current !== "auto") {
                formData.append("language", selectedLanguageRef.current);
            }

            const res = await fetch("/api/stt", {
                method: "POST",
                body: formData,
                signal: AbortSignal.timeout(12000),
            });

            if (res.ok) {
                const data = await res.json();
                if (data.success && data.text?.trim()) {
                    await processUserSpokenTurn(data.text.trim());
                    return;
                }
            }
        } catch (e) {
            console.warn("Server STT backup notice:", e);
        }

        setState("listening");
        startListeningRef.current?.();
    }, [processUserSpokenTurn]);

    // High-sensitivity amplified MediaRecorder + Voice Activity Detection fallback (Whisper Large v3)
    const stopVadCapture = useCallback(() => {
        if (vadIntervalRef.current) {
            clearInterval(vadIntervalRef.current);
            vadIntervalRef.current = null;
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            try {
                mediaRecorderRef.current.stop();
            } catch {
                // ignore
            }
        }
        mediaRecorderRef.current = null;
        setIsHearingAudio(false);
    }, []);

    const startAmplifiedWhisperCapture = useCallback(async (token) => {
        if (!navigator.mediaDevices?.getUserMedia) {
            setState("idle");
            return;
        }
        try {
            if (!micStreamRef.current) {
                micStreamRef.current = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                        channelCount: 1,
                    },
                });
            }
            const boostedStream = (await connectMicToAnalyser(micStreamRef.current)) || micStreamRef.current;

            if (token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current) {
                return;
            }

            audioChunksRef.current = [];
            if (typeof MediaRecorder !== "undefined") {
                const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
                    ? "audio/webm;codecs=opus"
                    : "audio/webm";
                const recorder = new MediaRecorder(boostedStream, { mimeType, audioBitsPerSecond: 128000 });
                recorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
                };
                recorder.start(200);
                mediaRecorderRef.current = recorder;
            }

            setState("listening");

            // RMS Voice Activity Detection loop: responds 950ms after speech pause
            if (vadIntervalRef.current) clearInterval(vadIntervalRef.current);
            const analyser = analyserRef.current;
            const timeDomain = analyser ? new Uint8Array(analyser.fftSize) : null;
            let hasDetectedSpeech = false;
            let lastSpeechTs = Date.now();

            vadIntervalRef.current = setInterval(() => {
                if (token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current || !analyser || !timeDomain) {
                    stopVadCapture();
                    return;
                }

                analyser.getByteTimeDomainData(timeDomain);
                let sumSquares = 0;
                for (let i = 0; i < timeDomain.length; i++) {
                    const centered = (timeDomain[i] - 128) / 128;
                    sumSquares += centered * centered;
                }
                const rms = Math.sqrt(sumSquares / timeDomain.length);

                if (rms > 0.022) {
                    hasDetectedSpeech = true;
                    userSpokeRef.current = true;
                    lastSpeechTs = Date.now();
                    setIsHearingAudio(true);
                } else {
                    setIsHearingAudio(false);
                    if (hasDetectedSpeech && Date.now() - lastSpeechTs > 950) {
                        stopVadCapture();
                        setTimeout(() => {
                            if (token === sessionTokenRef.current && audioChunksRef.current.length > 0) {
                                void transcribeWithServerWhisper();
                            }
                        }, 140);
                    }
                }
            }, 90);
        } catch (err) {
            console.warn("Amplified Whisper capture notice:", err);
            setState("idle");
        }
    }, [connectMicToAnalyser, stopVadCapture, transcribeWithServerWhisper]);

    // Start speech recognition listening with strict session token isolation + boosted fallback
    const startListening = useCallback(async () => {
        if (typeof window === "undefined" || isMutedRef.current || isStartingRef.current || isProcessingTurnRef.current) return;
        isStartingRef.current = true;
        const token = ++sessionTokenRef.current;

        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
        stopVadCapture();

        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        liveTextRef.current = "";
        userSpokeRef.current = false;
        setIsHearingAudio(false);

        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            await startAmplifiedWhisperCapture(token);
            isStartingRef.current = false;
            return;
        }

        try {
            const recognition = new Recognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.maxAlternatives = 5;
            recognition.lang = getResolvedSpeechLocale(selectedLanguageRef.current);

            recognition.onstart = () => {
                if (token !== sessionTokenRef.current) return;
                setState("listening");
                isStartingRef.current = false;
                consecutiveErrorsRef.current = 0;
            };

            recognition.onsoundstart = () => {
                if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                setIsHearingAudio(true);
            };

            recognition.onspeechstart = () => {
                if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                setIsHearingAudio(true);
                resetIdleTimer();
            };

            recognition.onspeechend = () => {
                if (token !== sessionTokenRef.current) return;
                setIsHearingAudio(false);
            };

            recognition.onsoundend = () => {
                if (token !== sessionTokenRef.current) return;
                setIsHearingAudio(false);
            };

            recognition.onresult = (event) => {
                if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                consecutiveErrorsRef.current = 0;

                let finalTranscript = "";
                let interimTranscript = "";
                let hasFinal = false;

                for (let i = 0; i < event.results.length; i++) {
                    const textPiece = event.results[i][0]?.transcript || "";
                    if (event.results[i].isFinal) {
                        finalTranscript += textPiece + " ";
                        hasFinal = true;
                    } else {
                        interimTranscript += textPiece;
                    }
                }

                const liveText = (finalTranscript + interimTranscript).trim();
                if (liveText) {
                    resetIdleTimer();
                    idlePromptCountRef.current = 0;
                    liveTextRef.current = liveText;
                    userSpokeRef.current = true;
                    setIsHearingAudio(true);
                    setCurrentUserText(liveText);

                    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

                    // Crisp natural turn-taking: 850ms after a final phrase, 1350ms during interim pause
                    const pauseThreshold = hasFinal ? 850 : 1350;

                    silenceTimerRef.current = setTimeout(() => {
                        if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                        const finalUtterance = liveTextRef.current.trim();
                        if (stateRef.current === "listening" && finalUtterance.length > 0) {
                            setIsHearingAudio(false);
                            processUserSpokenTurn(finalUtterance);
                        }
                    }, pauseThreshold);
                }
            };

            recognition.onerror = (event) => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                setIsHearingAudio(false);
                if (event.error === "aborted" || event.error === "no-speech") return;
                console.warn("Speech recognition notice:", event.error);
                consecutiveErrorsRef.current += 1;

                if (event.error === "network" || event.error === "service-not-allowed") {
                    // Seamlessly fall back to 2.4x Pre-Amp + Groq Whisper if browser Speech API is unavailable
                    recognitionRef.current = null;
                    void startAmplifiedWhisperCapture(token);
                    return;
                }

                if (event.error === "not-allowed" || consecutiveErrorsRef.current > 3) {
                    setState("idle");
                }
            };

            recognition.onend = () => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                setIsHearingAudio(false);
                recognitionRef.current = null;

                // CRITICAL: If browser ended utterance with pending speech text, flush it IMMEDIATELY!
                const pendingText = liveTextRef.current.trim();
                if (pendingText && stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                    if (silenceTimerRef.current) {
                        clearTimeout(silenceTimerRef.current);
                        silenceTimerRef.current = null;
                    }
                    processUserSpokenTurn(pendingText);
                    return;
                }

                if (userSpokeRef.current && !pendingText && audioChunksRef.current.length > 0) {
                    transcribeWithServerWhisper();
                    return;
                }

                if (stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                    if (consecutiveErrorsRef.current >= 2) {
                        void startAmplifiedWhisperCapture(token);
                        return;
                    }
                    // Ultra-fast 150ms restart eliminates blind gaps between phrases!
                    setTimeout(() => {
                        if (token === sessionTokenRef.current && stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                            startListeningRef.current?.();
                        }
                    }, 150);
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            isStartingRef.current = false;
            recognitionRef.current = null;
            void startAmplifiedWhisperCapture(token);
        }
    }, [getResolvedSpeechLocale, processUserSpokenTurn, resetIdleTimer, startAmplifiedWhisperCapture, stopVadCapture, transcribeWithServerWhisper]);

    startListeningRef.current = startListening;
    useEffect(() => {
        startListeningRef.current = startListening;
    }, [startListening]);

    // Mount Lifecycle (with optional trailing command from "Hey Indica <question>")
    useEffect(() => {
        let timer = null;
        if (isOpen) {
            initialPromptHandledRef.current = false;
            initAudioContext();

            if (initialPrompt && initialPrompt.trim() && !initialPromptHandledRef.current) {
                initialPromptHandledRef.current = true;
                timer = setTimeout(() => {
                    processUserSpokenTurn(initialPrompt.trim());
                }, 220);
            } else {
                timer = setTimeout(() => {
                    startListeningRef.current?.();
                }, 380);
            }
        }

        return () => {
            if (timer) clearTimeout(timer);
            sessionTokenRef.current += 1;
            resetIdleTimer();
            stopAiSpeech();
            stopVadCapture();
            if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
            }
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.onend = null;
                    recognitionRef.current.onerror = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            if (micStreamRef.current) {
                micStreamRef.current.getTracks().forEach((track) => track.stop());
                micStreamRef.current = null;
            }
        };
    }, [isOpen, initialPrompt, initAudioContext, stopAiSpeech, stopVadCapture, resetIdleTimer, processUserSpokenTurn]);

    const handleSelectLanguage = (code) => {
        setSelectedLanguage(code);
        setLangDropdownOpen(false);
        const agent = getVoiceAgentForLanguage(code === "auto" ? "hi" : code);
        setActiveAgent(agent);
        stopAiSpeech();
        stopVadCapture();
        isProcessingTurnRef.current = false;
        sessionTokenRef.current += 1;
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }
        setTimeout(() => {
            if (!isMutedRef.current) {
                setState("listening");
                startListeningRef.current?.();
            }
        }, 160);
    };

    const handleSendPendingSpeechNow = () => {
        const pending = liveTextRef.current.trim();
        if (pending && !isProcessingTurnRef.current) {
            processUserSpokenTurn(pending);
        }
    };

    const handleOrbClick = () => {
        consecutiveErrorsRef.current = 0;
        if (state === "speaking") {
            stopAiSpeech();
            stopVadCapture();
            isProcessingTurnRef.current = false;
            setState("listening");
            setTimeout(() => startListeningRef.current?.(), 100);
        } else if (state === "listening") {
            if (liveTextRef.current.trim()) {
                processUserSpokenTurn(liveTextRef.current.trim());
            } else if (audioChunksRef.current.length > 0) {
                stopVadCapture();
                transcribeWithServerWhisper();
            } else {
                // Re-arm microphone smoothly if user taps orb while waiting
                sessionTokenRef.current += 1;
                startListeningRef.current?.();
            }
        } else if (state === "idle" || isMuted) {
            setIsMuted(false);
            isProcessingTurnRef.current = false;
            setState("listening");
            setTimeout(() => startListeningRef.current?.(), 100);
        }
    };

    const handleToggleMute = () => {
        if (isMuted) {
            setIsMuted(false);
            isProcessingTurnRef.current = false;
            setState("listening");
            setTimeout(() => startListeningRef.current?.(), 100);
        } else {
            setIsMuted(true);
            sessionTokenRef.current += 1;
            stopAiSpeech();
            stopVadCapture();
            isProcessingTurnRef.current = false;
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.onend = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            setState("idle");
        }
    };

    if (!isOpen) return null;

    const activeLangCode = detectedLangCode || (selectedLanguage === "auto" ? "hi" : selectedLanguage);
    const activeVoiceLabel = selectedLanguage === "auto" && detectedLangCode
        ? `${languageByCode(detectedLangCode).nativeLabel} Voice`
        : `${activeAgent.nativeLanguage} Voice`;
    const activeStateLabel = state === "speaking"
        ? "Speaking"
        : state === "thinking"
        ? "Reasoning"
        : isMuted || state === "idle"
        ? "Paused"
        : "Listening";

    let heroSubtitle = selectedLanguage === "auto"
        ? "Speak naturally in Bengali (বাংলা), Hindi (हिन्दी), Marathi or English — I'm ready."
        : `Speak now in ${activeAgent.language} (${activeAgent.nativeLanguage}) — I'm ready.`;

    if (state === "thinking") {
        if (activeLangCode === "bn") {
            heroSubtitle = "উত্তর তৈরি হচ্ছে... একটু অপেক্ষা করুন।";
        } else if (activeLangCode === "hi") {
            heroSubtitle = "जवाब तैयार हो रहा है... बस एक पल।";
        } else {
            heroSubtitle = "Formulating a thoughtful voice response for you...";
        }
    } else if (state === "speaking") {
        if (activeLangCode === "bn") {
            heroSubtitle = "থামাতে চাইলে বৃত্তে আলতো চাপুন বা কথা বলুন।";
        } else if (activeLangCode === "hi") {
            heroSubtitle = "रोकने के लिए गोले पर टैप करें या बोलना शुरू करें।";
        } else {
            heroSubtitle = "Tap the glowing orb anytime to interrupt or ask a follow-up.";
        }
    } else if (isMuted || state === "idle") {
        heroSubtitle = "Microphone is paused. Tap the orb or mic icon below to resume.";
    }

    const hasDialogueContent = conversationHistory.length > 0 || Boolean(currentUserText);

    return (
        <div className="indica-live-aesthetic-wrapper">
            {/* Ambient Editorial Acoustic Mesh & Warm Dune Glow */}
            <div className="indica-live-ambient-backdrop" />
            <div className="indica-live-acoustic-rings" />

            {/* TOP BAR */}
            <header className="indica-live-aesthetic-header">
                {/* Designer Wordmark */}
                <div
                    className="designer-brand-wordmark live-brand-pill"
                    onClick={onClose}
                    style={{ cursor: "pointer" }}
                    role="button"
                    tabIndex={0}
                    aria-label="Return / Close Live Assistant"
                >
                    <span className="wordmark-main">
                        Indic<span className="wordmark-highlight">a</span>
                    </span>
                    <span className="wordmark-badge">LIVE AI</span>
                </div>

                {/* Desktop Status Pill (Hidden on Mobile so never duplicated) */}
                <div className="indica-live-agent-pill desktop-only-pill" title={`Indica - ${activeAgent.language} Voice Companion`}>
                    <span className={`indica-agent-dot ${isMuted || state === "idle" ? "paused" : state === "thinking" ? "thinking" : ""}`} />
                    <span className="indica-agent-name">{activeStateLabel}</span>
                    <span className="indica-agent-sep">•</span>
                    <span className="indica-agent-lang">{activeVoiceLabel}</span>
                </div>

                {/* Top-Right Controls */}
                <div className="indica-live-top-actions">
                    <div className="indica-live-lang-dropdown-anchor">
                        <button
                            type="button"
                            className="indica-live-aesthetic-lang-btn"
                            onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                            title="Choose Spoken Language"
                        >
                            <span>{languageByCode(selectedLanguage).nativeLabel || "Auto Detect"}</span>
                            <ChevronDown size={14} className={langDropdownOpen ? "rotate-180 transition-transform" : "transition-transform"} />
                        </button>

                        {langDropdownOpen && (
                            <div className="indica-live-aesthetic-lang-popover">
                                <button
                                    type="button"
                                    className={`indica-live-aesthetic-lang-item ${selectedLanguage === "auto" ? "active" : ""}`}
                                    onClick={() => handleSelectLanguage("auto")}
                                >
                                    <span>Auto Detect (Adaptive Tuning)</span>
                                    {selectedLanguage === "auto" && <Check size={14} />}
                                </button>
                                {languages.filter((l) => l.code !== "auto").map((l) => (
                                    <button
                                        key={l.code}
                                        type="button"
                                        className={`indica-live-aesthetic-lang-item ${selectedLanguage === l.code ? "active" : ""}`}
                                        onClick={() => handleSelectLanguage(l.code)}
                                    >
                                        <div className="flex items-center justify-between w-full pr-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-semibold text-slate-800">{l.nativeLabel}</span>
                                                <span className="text-xs text-slate-500">({l.label})</span>
                                            </div>
                                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                                {l.script}
                                            </span>
                                        </div>
                                        {selectedLanguage === l.code && <Check size={14} className="text-emerald-600 shrink-0 ml-1.5" />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="indica-live-aesthetic-close-btn"
                        title="Close Live Assistant"
                        aria-label="Close"
                    >
                        <X size={18} strokeWidth={2.2} />
                    </button>
                </div>
            </header>

            {/* CENTER STAGE */}
            <main className="indica-live-aesthetic-center">
                <IndicaAcousticVisualizer
                    state={state}
                    isMuted={isMuted}
                    isUserSpeaking={state === "listening" && (isHearingAudio || Boolean(currentUserText && currentUserText.trim()))}
                    onOrbClick={handleOrbClick}
                    analyserRef={analyserRef}
                />

                {/* Mobile-only Status Badge (Never duplicates the desktop header pill!) */}
                <div className="indica-live-center-status-badge mobile-only-pill">
                    <span className={`indica-agent-dot ${isMuted || state === "idle" ? "paused" : state === "thinking" ? "thinking" : ""}`} />
                    <span className="status-badge-lang">{activeVoiceLabel}</span>
                    <span className="status-badge-sep">•</span>
                    <span className="status-badge-state">{activeStateLabel}</span>
                </div>

                {/* TYPOGRAPHY HEADINGS */}
                <div className="indica-live-text-stack">
                    <h2 className="indica-live-hero-title">
                        {state === "speaking" ? (
                            <>Indica is <span className="editorial-serif-italic">Speaking</span></>
                        ) : state === "thinking" ? (
                            <>Indica is <span className="editorial-serif-italic">Reasoning...</span></>
                        ) : isMuted || state === "idle" ? (
                            <>Microphone <span className="editorial-serif-italic">Paused</span></>
                        ) : (
                            <>Indica is <span className="editorial-serif-italic">Listening...</span></>
                        )}
                    </h2>
                    <p className="indica-live-hero-subtitle">{heroSubtitle}</p>
                </div>

                {/* LIVE CONVERSATION STREAM IN POLISHED EDITORIAL GLASS CARD */}
                {showTranscript && (
                    <div className="indica-live-dialogue-wrapper">
                        <div className="indica-live-dialogue-card">
                            <div ref={chatScrollRef} className="indica-live-dialogue-stream">
                                {!hasDialogueContent && state !== "thinking" ? (
                                    <div className="indica-dialogue-empty-hint">
                                        <Sparkles size={15} className="hint-icon" />
                                        <span>Speak naturally in any Indian language. Indica listens, reasons, and replies with human warmth.</span>
                                    </div>
                                ) : (
                                    <>
                                        {conversationHistory.map((turn, idx) => (
                                            <div
                                                key={`hist-${idx}`}
                                                className={`indica-dialogue-turn ${turn.role === "user" ? "turn-user" : "turn-assistant"}`}
                                            >
                                                <div className="turn-header">
                                                    <span className="turn-author">
                                                        {turn.role === "user" ? "You" : "Indica"}
                                                    </span>
                                                </div>
                                                <div className="turn-bubble">{turn.content}</div>
                                            </div>
                                        ))}

                                        {/* Live streaming speech capture with instant Send button */}
                                        {state === "listening" && currentUserText && (
                                            <div className="indica-dialogue-turn turn-user is-active-turn">
                                                <div className="turn-header">
                                                    <span className="turn-author">You</span>
                                                    <span className="live-streaming-indicator">
                                                        <span className="streaming-dot" /> Speaking...
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="live-instant-send-btn"
                                                        onClick={handleSendPendingSpeechNow}
                                                        title="Send now"
                                                    >
                                                        <Send size={11} />
                                                        <span>Send</span>
                                                    </button>
                                                </div>
                                                <div className="turn-bubble">{currentUserText}</div>
                                            </div>
                                        )}

                                        {/* Live reasoning progress bubble */}
                                        {state === "thinking" && (
                                            <div className="indica-dialogue-turn turn-assistant is-active-turn">
                                                <div className="turn-header">
                                                    <span className="turn-author">Indica</span>
                                                    <span className="live-streaming-indicator">
                                                        <span className="streaming-dot" /> Thinking...
                                                    </span>
                                                </div>
                                                <div className="turn-bubble thinking-dots-bubble">
                                                    <span className="thinking-dot" />
                                                    <span className="thinking-dot" />
                                                    <span className="thinking-dot" />
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Live Search Engine Grounding & Chat Workspace Integration */}
                        {liveSearchSources.length > 0 && (
                            <div className="indica-live-grounding-row">
                                <div className="indica-live-source-pill">
                                    <Globe size={13} />
                                    <span>Grounded with {liveSearchSources.length} Live Web Sources</span>
                                </div>
                                <button
                                    type="button"
                                    className="indica-live-workspace-jump-btn"
                                    onClick={() => onOpenInWorkspace && onOpenInWorkspace(lastSearchQuery || currentUserText, selectedLanguage)}
                                    title="Explore comprehensive multi-source citations and visual evidence in chat workspace"
                                >
                                    <span>Open in Chat Workspace</span>
                                    <ArrowUpRight size={13} />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* BOTTOM FLOATING CONTROLS DOCK */}
            <footer className="indica-live-aesthetic-footer">
                <div className="indica-live-floating-dock">
                    <button
                        type="button"
                        className={`indica-live-dock-btn ${showTranscript ? "active" : ""}`}
                        onClick={() => setShowTranscript(!showTranscript)}
                        title={showTranscript ? "Hide live conversation" : "Show live conversation"}
                    >
                        <MessageSquare size={18} />
                    </button>

                    <button
                        type="button"
                        className={`indica-live-dock-btn mic-action ${isMuted || state === "idle" ? "muted" : "active"}`}
                        onClick={handleToggleMute}
                        title={isMuted || state === "idle" ? "Resume microphone" : "Pause microphone"}
                    >
                        {isMuted || state === "idle" ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>

                    <button
                        type="button"
                        className="indica-live-dock-btn end-call"
                        onClick={onClose}
                        title="End Live Conversation"
                    >
                        <PhoneOff size={18} />
                    </button>
                </div>
            </footer>
        </div>
    );
}
