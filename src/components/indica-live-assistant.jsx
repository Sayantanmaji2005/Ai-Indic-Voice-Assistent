"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { Mic, MicOff, PhoneOff, X, ChevronDown, Check, MessageSquare, ArrowUpRight, Globe, Sparkles } from "lucide-react";
import { languages, languageByCode } from "@/lib/languages";
import { getVoiceAgentForLanguage, INDIC_VOICE_AGENTS } from "@/lib/agents/indic-voice-agents";

// 12-bar natural acoustic wave graduated envelope (mirrored left & right for perfect mobile & desktop balance)
const ACOUSTIC_WAVE_WEIGHTS = [0.15, 0.22, 0.38, 0.58, 0.82, 1.0, 0.88, 0.65, 0.48, 0.72, 0.52, 0.28];

// 120 FPS High-Precision Living Acoustic Stage - Zero-React-Re-renders GPU Composited
function IndicaAcousticVisualizer({
    state,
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

            // Frame-rate independent delta time (smooth on 60Hz, 90Hz, 120Hz, 144Hz)
            const dt = Math.min((now - prevTime) / 1000, 0.05);
            prevTime = now;

            // Compute target acoustic energy level based on state and microphone
            let targetLevel = 0.08;
            if (state === "listening") {
                if (analyserRef?.current && isUserSpeaking && freqData) {
                    try {
                        analyserRef.current.getByteFrequencyData(freqData);
                        let sum = 0;
                        const count = Math.min(12, freqData.length);
                        for (let i = 0; i < count; i++) {
                            sum += freqData[i * 2] || 0;
                        }
                        const avg = sum / (count * 255);
                        targetLevel = Math.max(0.14, Math.min(1.0, avg * 2.5));
                    } catch {
                        const t = now * 0.004;
                        targetLevel = 0.58 + 0.32 * Math.sin(t);
                    }
                } else if (isUserSpeaking) {
                    const t = now * 0.004;
                    targetLevel = 0.58 + 0.32 * Math.sin(t);
                } else {
                    const t = now * 0.0016;
                    targetLevel = 0.12 + 0.06 * Math.sin(t);
                }
            } else if (state === "speaking") {
                const t = now * 0.0028;
                targetLevel = 0.52 + 0.3 * Math.sin(t);
            } else if (state === "thinking") {
                const t = now * 0.002;
                targetLevel = 0.32 + 0.16 * Math.sin(t);
            }

            // Exponential smoothing for continuous 120 FPS fluid motion
            const lerpFactor = 1 - Math.exp(-dt * 14);
            smoothLevel += (targetLevel - smoothLevel) * lerpFactor;

            const time = now * 0.0024;

            // Direct GPU transform update for left and right bars (Zero Layout Thrashing, Zero React Re-renders!)
            const leftBars = leftBarsRef.current;
            const rightBars = rightBarsRef.current;

            for (let i = 0; i < 12; i++) {
                const weight = ACOUSTIC_WAVE_WEIGHTS[i];

                // Dynamic multi-frequency acoustic sound rhythm
                const rhythmWaveLeft = Math.sin(time * 3.2 + i * 0.42) * 0.14 + Math.cos(time * 1.8 - i * 0.3) * 0.08;
                const voiceSurgeLeft = smoothLevel * 0.72 * Math.sin((i / 11) * Math.PI);
                const scaleLeft = Math.max(0.1, Math.min(1.0, weight * (0.32 + smoothLevel * 0.68) + rhythmWaveLeft * (0.2 + smoothLevel * 0.8) + voiceSurgeLeft));
                const opacityLeft = Math.max(0.4, 0.35 + scaleLeft * 0.65);

                const elL = leftBars[i];
                if (elL) {
                    elL.style.transform = `scaleY(${scaleLeft.toFixed(3)}) translateZ(0)`;
                    elL.style.opacity = opacityLeft.toFixed(2);
                }

                // Symmetrical acoustic wave rhythm for right cluster
                const rhythmWaveRight = Math.sin(time * 3.2 - i * 0.42) * 0.14 + Math.cos(time * 1.8 + i * 0.3) * 0.08;
                const voiceSurgeRight = smoothLevel * 0.72 * Math.sin((i / 11) * Math.PI);
                const scaleRight = Math.max(0.1, Math.min(1.0, weight * (0.32 + smoothLevel * 0.68) + rhythmWaveRight * (0.2 + smoothLevel * 0.8) + voiceSurgeRight));
                const opacityRight = Math.max(0.4, 0.35 + scaleRight * 0.65);

                const elR = rightBars[i];
                if (elR) {
                    elR.style.transform = `scaleY(${scaleRight.toFixed(3)}) translateZ(0)`;
                    elR.style.opacity = opacityRight.toFixed(2);
                }
            }

            // Center Ambient Glow Halo & Core
            if (haloRef.current) {
                const haloScale = (1 + smoothLevel * 0.28 + Math.sin(time * 2.2) * 0.03).toFixed(3);
                const haloOpacity = (0.75 + smoothLevel * 0.25).toFixed(2);
                haloRef.current.style.transform = `scale(${haloScale}) translateZ(0)`;
                haloRef.current.style.opacity = haloOpacity;
            }

            if (coreRef.current) {
                const coreScale = (1 + smoothLevel * 0.12 + Math.sin(time * 2.2) * 0.015).toFixed(3);
                coreRef.current.style.transform = `scale(${coreScale}) translateZ(0)`;
            }

            animationFrameRef.current = requestAnimationFrame(animateWaveform);
        };

        animationFrameRef.current = requestAnimationFrame(animateWaveform);

        return () => {
            isRunning = false;
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [state, isUserSpeaking, analyserRef]);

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
                className="indica-live-orb-button-wrap"
                onClick={onOrbClick}
                role="button"
                tabIndex={0}
                title={state === "speaking" ? "Tap to interrupt" : "Tap to speak / send"}
            >
                {/* Outer Soft Golden Ambient Glow Halo */}
                <div
                    ref={haloRef}
                    className="indica-orb-ambient-halo"
                />

                {/* Beveled Outer Ring */}
                <div className="indica-orb-bevel-ring">
                    <div className="indica-orb-neon-ring">
                        <div
                            ref={coreRef}
                            className="indica-orb-navy-core"
                        >
                            <Mic size={40} strokeWidth={2.2} className="indica-core-mic-icon" />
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
    onOpenInWorkspace,
}) {
    const [state, setState] = useState("listening"); // 'listening' | 'thinking' | 'speaking' | 'idle'
    const [selectedLanguage, setSelectedLanguage] = useState(initialLanguage);
    const [activeAgent, setActiveAgent] = useState(() => getVoiceAgentForLanguage(initialLanguage === "auto" ? "hi" : initialLanguage));
    const [detectedLangCode, setDetectedLangCode] = useState(null);
    const [langDropdownOpen, setLangDropdownOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

    const [showTranscript, setShowTranscript] = useState(true);
    const [currentUserText, setCurrentUserText] = useState("");
    const [currentAiText, setCurrentAiText] = useState("");
    const [conversationHistory, setConversationHistory] = useState([]);
    const chatScrollRef = useRef(null);

    // Auto-scroll conversation stream to latest turn smoothly
    useEffect(() => {
        if (chatScrollRef.current) {
            chatScrollRef.current.scrollTo({
                top: chatScrollRef.current.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [conversationHistory, currentUserText, currentAiText]);

    // Live search grounding states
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
    const stateRef = useRef(state);
    const selectedLanguageRef = useRef(selectedLanguage);
    const isProcessingTurnRef = useRef(false);
    const isStartingRef = useRef(false);
    const userSpokeRef = useRef(false);
    const liveTextRef = useRef("");
    const detectedLanguageRef = useRef(null);
    const startListeningRef = useRef(null);
    const idleFollowupTimerRef = useRef(null);
    const idlePromptCountRef = useRef(0);
    const consecutiveErrorsRef = useRef(0);

    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    useEffect(() => {
        isMutedRef.current = isMuted;
    }, [isMuted]);

    useEffect(() => {
        selectedLanguageRef.current = selectedLanguage;
    }, [selectedLanguage]);

    // Resolve valid BCP-47 speech recognition locale (Never pass "auto" to Web Speech API!)
    const getResolvedSpeechLocale = useCallback((langCode) => {
        if (!langCode || langCode === "auto") {
            // If user has already spoken and we auto-detected their active language, use that locale:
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

    // Initialize Web Audio Context for visualizer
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

    // Connect user mic stream to frequency analyser (NEVER CONNECT TO DESTINATION!)
    const connectMicToAnalyser = useCallback(async (stream) => {
        try {
            initAudioContext();
            if (!audioContextRef.current || !analyserRef.current) return;
            if (audioContextRef.current.state === "suspended") {
                await audioContextRef.current.resume();
            }
            if (micSourceNodeRef.current) {
                try {
                    micSourceNodeRef.current.disconnect();
                } catch {
                    // ignore
                }
            }
            const source = audioContextRef.current.createMediaStreamSource(stream);
            micSourceNodeRef.current = source;
            source.connect(analyserRef.current);
            // CRITICAL: We NEVER connect source or analyser to audioContext.destination!
            // This 100% guarantees the user will NEVER hear their own voice echoing back!
        } catch (err) {
            console.warn("Mic analyser notice:", err);
        }
    }, [initAudioContext]);

    // Stop currently playing AI audio
    const stopAiSpeech = useCallback(() => {
        if (currentAudioRef.current) {
            try {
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
    }, []);

    // Fallback SpeechSynthesis
    const fallbackBrowserSpeech = useCallback((text, lang) => {
        if (typeof window === "undefined" || !window.speechSynthesis) {
            isProcessingTurnRef.current = false;
            setState("listening");
            startListeningRef.current?.();
            return;
        }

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

        utterance.onend = () => {
            isProcessingTurnRef.current = false;
            if (!isMutedRef.current) {
                setState("listening");
                startListeningRef.current?.();
            } else {
                setState("idle");
            }
        };

        utterance.onerror = () => {
            isProcessingTurnRef.current = false;
            setState("listening");
            startListeningRef.current?.();
        };

        window.speechSynthesis.speak(utterance);
    }, []);

    // Synthesize voice and play
    const playAiSpokenResponse = useCallback(async (text, lang) => {
        stopAiSpeech();

        // Halt mic recognition while Indica is speaking to eliminate voice feedback loop & stutter
        if (recognitionRef.current) {
            try {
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
                        isProcessingTurnRef.current = false;
                        if (!isMutedRef.current) {
                            setState("listening");
                            // 100ms swift clearance buffer before reactivating microphone
                            setTimeout(() => {
                                if (stateRef.current === "listening" && !isMutedRef.current) {
                                    startListeningRef.current?.();
                                    scheduleIdleCheck();
                                }
                            }, 100);
                        } else {
                            setState("idle");
                        }
                    };

                    audio.onerror = () => {
                        URL.revokeObjectURL(audioUrl);
                        fallbackBrowserSpeech(text, lang);
                    };

                    await audio.play();
                    return;
                }
            }
        } catch (e) {
            console.warn("TTS fetch attempt notice:", e);
        }

        fallbackBrowserSpeech(text, lang);
    }, [stopAiSpeech, fallbackBrowserSpeech]);

    // Idle Thoughtful Follow-up: Asks if user has any other query like a real caring human friend
    const resetIdleTimer = useCallback(() => {
        if (idleFollowupTimerRef.current) {
            clearTimeout(idleFollowupTimerRef.current);
            idleFollowupTimerRef.current = null;
        }
    }, []);

    const triggerIdleNudge = useCallback(() => {
        if (stateRef.current !== "listening" || isMutedRef.current || isProcessingTurnRef.current) return;
        if (idlePromptCountRef.current >= 2) return;
        idlePromptCountRef.current += 1;

        const lang = detectedLanguageRef.current || selectedLanguageRef.current || "hi";
        let idleNudge = "क्या कोई और सवाल है आपका? मैं सुन रही हूँ।";
        if (lang === "bn") idleNudge = "আর কিছু জানতে চান? আমি শুনছি কিন্তু।";
        else if (lang === "mr") idleNudge = "अजून काही विचारायचं आहे का? मी ऐकतेय.";
        else if (lang === "ta") idleNudge = "வேறு ஏதேனும் கேள்வி உள்ளதா? நான் கேட்கிறேன்.";
        else if (lang === "te") idleNudge = "ఇంకేమైనా తెలుసుకోవాలనుకుంటున్నారా? నేను వింటున్నాను.";
        else if (lang === "gu") idleNudge = "બીજું કંઈ પૂછવું છે? હું સાંભળી રહી છું.";
        else if (lang === "en") idleNudge = "Do you have any other questions on your mind? I'm listening.";

        setCurrentAiText(idleNudge);
        setState("speaking");
        playAiSpokenResponse(idleNudge, lang);
    }, [playAiSpokenResponse]);

    const scheduleIdleCheck = useCallback(() => {
        resetIdleTimer();
        if (idlePromptCountRef.current < 2) {
            idleFollowupTimerRef.current = setTimeout(() => {
                triggerIdleNudge();
            }, 14000);
        }
    }, [resetIdleTimer, triggerIdleNudge]);

    // Process user spoken query -> Live AI chat -> Voice playback
    const processUserSpokenTurn = useCallback(async (spokenText) => {
        const text = spokenText?.trim();
        if (!text || isProcessingTurnRef.current) return;

        resetIdleTimer();
        idlePromptCountRef.current = 0;
        isProcessingTurnRef.current = true;
        setState("thinking");
        setCurrentUserText(text);
        setLastSearchQuery(text);

        const newHistory = [...conversationHistory, { role: "user", content: text }];
        setConversationHistory(newHistory);

        try {
            const res = await fetch("/api/live-chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: text,
                    history: newHistory,
                    language: selectedLanguageRef.current,
                }),
            });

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
            setConversationHistory((prev) => [...prev, { role: "assistant", content: reply }]);

            // Store search sources if live search was used
            if (data.sources && Array.isArray(data.sources) && data.sources.length > 0) {
                setLiveSearchSources(data.sources);
            } else {
                setLiveSearchSources([]);
            }

            // Synthesize voice and speak
            setState("speaking");
            await playAiSpokenResponse(reply, replyLang);
        } catch (err) {
            console.error("Live turn processing error:", err);
            isProcessingTurnRef.current = false;
            setState("listening");
            startListeningRef.current?.();
        }
    }, [conversationHistory, playAiSpokenResponse]);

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
            });

            if (res.ok) {
                const data = await res.json();
                if (data.success && data.text?.trim()) {
                    processUserSpokenTurn(data.text.trim());
                    return;
                }
            }
        } catch (e) {
            console.warn("Server STT backup notice:", e);
        }

        setState("listening");
        startListeningRef.current?.();
    }, [processUserSpokenTurn]);

    // Start speech recognition listening with singleton safety
    const startListening = useCallback(async () => {
        if (typeof window === "undefined" || isMutedRef.current || isStartingRef.current) return;
        isStartingRef.current = true;

        if (recognitionRef.current) {
            try {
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

        // 1. Web Speech API Engine (Exclusive mic capture — zero getUserMedia conflict on mobile!)
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            // Web Speech not supported: start MediaRecorder for Whisper fallback
            if (!micStreamRef.current && navigator.mediaDevices?.getUserMedia) {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({
                        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                    });
                    micStreamRef.current = stream;

                    if (typeof MediaRecorder !== "undefined" && !mediaRecorderRef.current) {
                        audioChunksRef.current = [];
                        const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
                            ? "audio/webm;codecs=opus"
                            : "audio/webm";
                        const recorder = new MediaRecorder(stream, { mimeType });
                        recorder.ondataavailable = (e) => {
                            if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
                        };
                        recorder.start(250);
                        mediaRecorderRef.current = recorder;
                    }
                } catch (err) {
                    console.warn("Fallback mic getUserMedia notice:", err);
                }
            }
            isStartingRef.current = false;
            return;
        }

        try {
            const recognition = new Recognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = getResolvedSpeechLocale(selectedLanguageRef.current);

            recognition.onstart = () => {
                setState("listening");
                isStartingRef.current = false;
                consecutiveErrorsRef.current = 0;
            };

            recognition.onresult = (event) => {
                consecutiveErrorsRef.current = 0;
                let finalTranscript = "";
                let interimTranscript = "";
                let hasFinal = false;
                for (let i = 0; i < event.results.length; i++) {
                    const textPiece = event.results[i][0].transcript;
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
                    setCurrentUserText(liveText);

                    // Natural human turn-taking:
                    // Allow ample breathing room for user to pause, think, and complete their sentence.
                    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                    const wordCount = liveText.trim().split(/\s+/).length;
                    const pauseThreshold = wordCount <= 3 ? 2800 : (hasFinal ? 2000 : 3000);

                    silenceTimerRef.current = setTimeout(() => {
                        if (stateRef.current === "listening" && liveText.length > 0) {
                            try {
                                recognition.stop();
                            } catch {
                                // ignore
                            }
                            processUserSpokenTurn(liveText);
                        }
                    }, pauseThreshold);
                }
            };

            recognition.onerror = (event) => {
                isStartingRef.current = false;
                if (event.error === "aborted" || event.error === "no-speech") return;
                console.warn("Speech recognition notice:", event.error);
                consecutiveErrorsRef.current += 1;

                if (event.error === "not-allowed" || event.error === "service-not-allowed" || consecutiveErrorsRef.current > 2) {
                    setState("idle");
                }
            };

            recognition.onend = () => {
                isStartingRef.current = false;

                // Fallback to Whisper if mic was active but Web Speech missed the transcript
                if (userSpokeRef.current && !liveTextRef.current && audioChunksRef.current.length > 0) {
                    transcribeWithServerWhisper();
                    return;
                }

                if (stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                    if (consecutiveErrorsRef.current > 2) {
                        setState("idle");
                        return;
                    }
                    setTimeout(() => {
                        if (stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                            startListeningRef.current?.();
                        }
                    }, 400);
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            isStartingRef.current = false;
        }
    }, [connectMicToAnalyser, getResolvedSpeechLocale, processUserSpokenTurn, transcribeWithServerWhisper]);

    // Keep startListeningRef updated immediately on render & in effect
    startListeningRef.current = startListening;
    useEffect(() => {
        startListeningRef.current = startListening;
    }, [startListening]);

    // Mount Lifecycle with 300ms clean handover
    useEffect(() => {
        let timer = null;
        if (isOpen) {
            initAudioContext();
            timer = setTimeout(() => {
                startListeningRef.current?.();
            }, 300);
        }

        return () => {
            if (timer) clearTimeout(timer);
            resetIdleTimer();
            stopAiSpeech();
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onend = null;
                    recognitionRef.current.onerror = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                try {
                    mediaRecorderRef.current.stop();
                } catch {
                    // ignore
                }
            }
            if (micStreamRef.current) {
                micStreamRef.current.getTracks().forEach((track) => track.stop());
                micStreamRef.current = null;
            }
        };
    }, [isOpen, initAudioContext, stopAiSpeech]);

    // Handle Language Change from dropdown
    const handleSelectLanguage = (code) => {
        setSelectedLanguage(code);
        setLangDropdownOpen(false);
        const agent = getVoiceAgentForLanguage(code === "auto" ? "hi" : code);
        setActiveAgent(agent);
        stopAiSpeech();
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onend = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }
        setTimeout(() => {
            if (!isMutedRef.current) {
                startListeningRef.current?.();
            }
        }, 150);
    };

    // Handle Orb Click: Interrupt or Manual Send Turn
    const handleOrbClick = () => {
        consecutiveErrorsRef.current = 0;
        if (state === "speaking") {
            stopAiSpeech();
            setState("listening");
            startListeningRef.current?.();
        } else if (state === "listening") {
            if (liveTextRef.current.trim()) {
                if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                if (recognitionRef.current) {
                    try {
                        recognitionRef.current.stop();
                    } catch {
                        // ignore
                    }
                }
                processUserSpokenTurn(liveTextRef.current);
            } else if (audioChunksRef.current.length > 0) {
                transcribeWithServerWhisper();
            }
        } else if (state === "idle" || isMuted) {
            setIsMuted(false);
            setState("listening");
            startListeningRef.current?.();
        }
    };

    // Toggle Mute
    const handleToggleMute = () => {
        if (isMuted) {
            setIsMuted(false);
            setState("listening");
            startListeningRef.current?.();
        } else {
            setIsMuted(true);
            stopAiSpeech();
            if (recognitionRef.current) {
                try {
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

    let heroTitle = "Indica is Listening...";
    let heroSubtitle = selectedLanguage === "auto"
        ? "Speak now in Bengali (বাংলা), Hindi (हिन्दी), Marathi or any language — I'm ready."
        : `Speak now in ${activeAgent.language} (${activeAgent.nativeLanguage}) — I'm ready.`;

    if (state === "thinking") {
        if (activeLangCode === "bn") {
            heroTitle = "ইন্ডিকা ভাবছে...";
            heroSubtitle = "উত্তর তৈরি হচ্ছে... মনে আর কোনো প্রশ্ন আছে কি?";
        } else if (activeLangCode === "hi") {
            heroTitle = "इंडिका सोच रही है...";
            heroSubtitle = "जवाब तैयार हो रहा है... क्या मन में कोई और सवाल है?";
        } else if (activeLangCode === "mr") {
            heroTitle = "इंडिका विचार करत आहे...";
            heroSubtitle = "उत्तर तयार होत आहे... मनात अजून काही प्रश्न आहे का?";
        } else if (activeLangCode === "ta") {
            heroTitle = "இண்டிகா யோசிக்கிறது...";
            heroSubtitle = "பதில் தயாராகிறது... வேறு ஏதேனும் கேள்வி உள்ளதா?";
        } else if (activeLangCode === "te") {
            heroTitle = "ఇండికా ఆలోచిస్తోంది...";
            heroSubtitle = "సమాధానం సిద్ధమవుతోంది... ఇంకా ఏమైనా ప్రశ్న ఉందా?";
        } else if (activeLangCode === "gu") {
            heroTitle = "ઇન્ડિકા વિચારી રહી છે...";
            heroSubtitle = "જવાબ તૈયાર થઈ રહ્યો છે... મનમાં બીજો કોઈ પ્રશ્ન છે?";
        } else {
            heroTitle = "Indica is Thinking...";
            heroSubtitle = "Formulating your answer... any other queries on your mind?";
        }
    } else if (state === "speaking") {
        if (activeLangCode === "bn") {
            heroTitle = "ইন্ডিকা উত্তর দিচ্ছে";
            heroSubtitle = "থামাতে চাইলে বৃত্তে আলতো চাপুন বা কথা বলুন।";
        } else if (activeLangCode === "hi") {
            heroTitle = "इंडिका बोल रही है";
            heroSubtitle = "रोकने के लिए गोले पर टैप करें या बोलना शुरू करें।";
        } else {
            heroTitle = "Indica is Speaking";
            heroSubtitle = "Tap the glowing circle or speak to interrupt.";
        }
    } else if (isMuted) {
        heroTitle = "Microphone Muted";
        heroSubtitle = "Tap the microphone below to resume conversation.";
    }

    return (
        <div className="indica-live-aesthetic-wrapper">
            {/* Ambient Editorial Acoustic Mesh & Warm Dune Glow */}
            <div className="indica-live-ambient-backdrop" />
            <div className="indica-live-acoustic-rings" />

            {/* TOP BAR */}
            <header className="indica-live-aesthetic-header">
                {/* Designer Pure Typographic Wordmark */}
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

                {/* Central Status Pill (Desktop only to prevent mobile overflow) */}
                <div className="indica-live-agent-pill desktop-only-pill" title={`Indica - ${activeAgent.language} Voice Companion`}>
                    <span className="indica-agent-dot" />
                    <span className="indica-agent-name">
                        {state === "speaking" ? "Indica Speaking" : state === "thinking" ? "Indica Reasoning" : "Listening..."}
                    </span>
                    <span className="indica-agent-sep">•</span>
                    <span className="indica-agent-lang">
                        {selectedLanguage === "auto" && detectedLangCode
                            ? `${languageByCode(detectedLangCode).nativeLabel} Voice`
                            : `${activeAgent.nativeLanguage} Voice`}
                    </span>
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
                                    <span>✨ Auto Detect (Adaptive Voice Tuning)</span>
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
                    isUserSpeaking={state === "listening" && Boolean(currentUserText && currentUserText.trim())}
                    onOrbClick={handleOrbClick}
                    analyserRef={analyserRef}
                />

                {/* CENTER STATUS BADGE (Balanced on all screen sizes) */}
                <div className="indica-live-center-status-badge">
                    <span className="indica-agent-dot" />
                    <span className="status-badge-lang">
                        {selectedLanguage === "auto" && detectedLangCode
                            ? `${languageByCode(detectedLangCode).nativeLabel} Voice`
                            : `${activeAgent.nativeLanguage} Voice`}
                    </span>
                    <span className="status-badge-sep">•</span>
                    <span className="status-badge-state">
                        {state === "speaking" ? "Speaking" : state === "thinking" ? "Reasoning" : isMuted ? "Muted" : "Listening"}
                    </span>
                </div>

                {/* TYPOGRAPHY HEADINGS (Didone Editorial Luxury) */}
                <div className="indica-live-text-stack">
                    <h2 className="indica-live-hero-title">
                        {state === "speaking" ? (
                            <>Indica is <span className="editorial-serif-italic">Speaking</span></>
                        ) : state === "thinking" ? (
                            <>Indica is <span className="editorial-serif-italic">Reasoning...</span></>
                        ) : isMuted ? (
                            <>Microphone <span className="editorial-serif-italic">Muted</span></>
                        ) : (
                            <>Indica is <span className="editorial-serif-italic">Listening...</span></>
                        )}
                    </h2>
                    <p className="indica-live-hero-subtitle">{heroSubtitle}</p>
                </div>

                {/* LIVE DYNAMIC CONVERSATION STREAM (HUMAN & SMOOTH STREAMING) */}
                {showTranscript && (
                    <div className="indica-live-dialogue-wrapper">
                        <div ref={chatScrollRef} className="indica-live-dialogue-stream">
                            {conversationHistory.length === 0 && !currentUserText && !currentAiText ? (
                                <div className="indica-dialogue-empty-hint">
                                    <Sparkles size={15} className="hint-icon" />
                                    <span>Speak naturally in any Indian language. Indica listens, reasons, and converses with human warmth.</span>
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
                                            <p className="turn-bubble">{turn.content}</p>
                                        </div>
                                    ))}

                                    {/* Active Live Turn while Speaking */}
                                    {(state === "listening" || state === "thinking") && currentUserText && (
                                        <div className="indica-dialogue-turn turn-user is-active-turn">
                                            <div className="turn-header">
                                                <span className="turn-author">You</span>
                                                <span className="live-streaming-indicator">
                                                    <span className="streaming-dot" /> Speaking...
                                                </span>
                                            </div>
                                            <p className="turn-bubble">{currentUserText}</p>
                                        </div>
                                    )}

                                    {state === "speaking" && currentAiText && (
                                        <div className="indica-dialogue-turn turn-assistant is-active-turn">
                                            <div className="turn-header">
                                                <span className="turn-author">Indica</span>
                                                <span className="live-streaming-indicator">
                                                    <span className="streaming-dot" /> Voice Response
                                                </span>
                                            </div>
                                            <p className="turn-bubble">{currentAiText}</p>
                                        </div>
                                    )}
                                </>
                            )}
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
                        className={`indica-live-dock-btn mic-action ${isMuted ? "muted" : "active"}`}
                        onClick={handleToggleMute}
                        title={isMuted ? "Unmute microphone" : "Mute microphone"}
                    >
                        {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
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
