"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// Expanded multi-lingual & phonetic wake patterns for Indica (handles soft voices & Indian accents)
const WAKE_PATTERNS = [
    /(?:^|\b)(?:hey|hay|he|hi|hai|hello|hallo|ok|okay|aye|eh|oi|ei|eye|say|play|open|ask|start|wake|listen|sun|suno|shun|shuno|bolo|bolun|namaste|nomoshkar|oye|ay|ai|are|a|the|my)?\s*(?:indica|indika|endica|endika|indico|indiga|indeca|endeca|intica|entica|undica|idika|hindika|handica|andika|andica|indeeka|indeeca|indyka|indic|ndka|nd\s*ka|in\s*dika|india|indian|indira|indigo|indicate|indicates|indicated|indicator|in\s*the\s*car|indie\s*car|indie\s*ka|indy\s*car|handy\s*car|hindi\s*ka|hindi\s*car|hindi\s*call|integra)(?:\b|$)/i,
    // Bengali (বাংলা)
    /(?:^|\b)(?:হে|হাই|হ্যালো|এই|শোনো|শুনুন|বলো|বলুন|নমস্কার)?\s*(?:ইন্ডিকা|ইন্দিকা|ইনডিকা|ইন্ডিয়া|ইন্দিয়া)(?:\b|$)/i,
    // Hindi & Marathi (हिन्दी / मराठी)
    /(?:^|\b)(?:हे|हाय|हेलो|अरे|सुनो|सुनिए|बोलो|बोलिए|नमस्ते|नमस्कार)?\s*(?:इंडिका|इन्डिका|इंदिका|इंडिया|इन्डिया)(?:\b|$)/i,
    // Telugu & Tamil
    /(?:^|\b)(?:హే|నమస్కారం)?\s*ఇండికా(?:\b|$)/i,
    /(?:^|\b)(?:ஹே|வணக்கம்)?\s*இண்டிகா(?:\b|$)/i,
];

const DIRECT_WAKE_WORDS = [
    "indica",
    "indika",
    "endica",
    "endika",
    "indico",
    "indiga",
    "indeca",
    "endeca",
    "intica",
    "entica",
    "hindika",
    "handica",
    "andika",
    "andica",
    "indeeka",
    "indeeca",
    "indyka",
    "ndka",
    "nd ka",
    "in dika",
    "in the car",
    "indie car",
    "indie ka",
    "indy car",
    "handy car",
    "hindi ka",
    "hindi car",
    "hindi call",
    "hey india",
    "hay india",
    "hi india",
    "he india",
    "hey indian",
    "hay indian",
    "a india",
    "ok india",
    "okay india",
    "hey indigo",
    "hay indigo",
    "hi indigo",
    "hey indicate",
    "hay indicate",
    "hey indira",
    "hay indira",
    "hey integra",
    "hey indic",
    "hay indic",
    "a indica",
    "the indica",
    "ইন্ডিকা",
    "ইন্দিকা",
    "ইনডিকা",
    "इंडिका",
    "इन्डिका",
    "इंदिका",
    "ఇండికా",
    "இண்டிகா",
];

const WAKE_GREETINGS = new Set([
    "hey", "hay", "he", "hi", "hai", "hello", "hallo", "ok", "okay",
    "aye", "eh", "oi", "ei", "eye", "a", "the", "say", "open", "ask", "start", "wake",
    "suno", "sun", "shuno", "shun", "bolo", "bolun", "oye", "are", "namaste", "nomoshkar",
]);

function editDistance(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (Math.abs(m - n) > 3) return 99;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        }
    }
    return dp[m][n];
}

function soundsLikeIndica(normalized) {
    const words = normalized.split(" ").filter(Boolean);
    for (let i = 0; i < words.length; i++) {
        const w = words[i];
        if (w.length >= 4 && editDistance(w, "indica") <= 1) {
            return true;
        }
        if (i > 0 && WAKE_GREETINGS.has(words[i - 1]) && w.length >= 4 && editDistance(w, "indica") <= 2) {
            return true;
        }
        // Check adjacent merged short words e.g. "in di ka" / "in de car"
        if (i < words.length - 1) {
            const combined2 = words[i] + words[i + 1];
            if (combined2.length >= 5 && editDistance(combined2, "indica") <= 2) {
                return true;
            }
        }
    }
    return false;
}

const TRAILING_COMMAND_REGEX =
    /^(?:.*?\b(?:(?:hey|hay|he|hi|hai|hello|hallo|ok|okay|aye|eh|oi|ei|eye|say|open|ask|start|wake|listen|sun|suno|shun|shuno|bolo|bolun|namaste|nomoshkar|oye|ay|ai|are|a|the)\s+)?(?:indica|indika|endica|endika|indico|indiga|india|indira|indigo|indicate|indicates|indicated|indicator|indic|in\s*the\s*car|indeca|endeca|ইন্ডিকা|ইন্দিকা|ইনডিকা|इंडिका|इन्डिका|ఇండికా|இண்டிகா))\b[,.\s:;-]*(.*)$/i;

function extractTrailingCommand(transcript) {
    if (!transcript) return "";
    const match = transcript.trim().match(TRAILING_COMMAND_REGEX);
    if (!match || !match[1]) return "";
    return match[1].replace(/^[,.\s:;-]+/, "").trim();
}

function playWakeChime() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } catch {
        // ignore
    }
}

function isMobileDevice() {
    if (typeof window === "undefined" || typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    const isTouchScreen = (navigator.maxTouchPoints > 0 || "ontouchstart" in window) && window.innerWidth <= 820;
    return Boolean(isMobileUA || isTouchScreen);
}

export function useWakeWord({
    enabled = true,
    onWakeWord,
    language = "en-IN",
}) {
    const [isListeningForWakeWord, setIsListeningForWakeWord] = useState(false);
    const [wakeWordDetected, setWakeWordDetected] = useState(false);
    const [hasMicPermission, setHasMicPermission] = useState(false);
    const [wakeModeSupported, setWakeModeSupported] = useState(true);
    const [needsTapToArm, setNeedsTapToArm] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [isHearingAudio, setIsHearingAudio] = useState(false);
    const [lastHeardSnippet, setLastHeardSnippet] = useState("");
    const [engineMode, setEngineMode] = useState("webspeech"); // 'webspeech' | 'whisper'

    const recognitionRef = useRef(null);
    const restartTimeoutRef = useRef(null);
    const isExplicitlyStoppedRef = useRef(false);
    const userMutedWakeRef = useRef(false);
    const needsUserGestureRef = useRef(false);
    const userArmedRef = useRef(false);
    const enabledRef = useRef(enabled);
    const onWakeWordRef = useRef(onWakeWord);
    const isStartingRef = useRef(false);
    const consecutiveErrorsRef = useRef(0);
    const lastTriggeredAtRef = useRef(0);
    const sessionTokenRef = useRef(0);
    const heardClearTimerRef = useRef(null);
    const hasMicPermissionRef = useRef(false);
    const soundHeardThisSessionRef = useRef(false);
    const receivedResultThisSessionRef = useRef(false);
    const silentMissCountRef = useRef(0);
    const soundWatchdogRef = useRef(null);

    // Whisper VAD fallback refs (used when Web Speech API is unavailable or blocked by network/privacy browser)
    const vadStreamRef = useRef(null);
    const vadCtxRef = useRef(null);
    const vadIntervalRef = useRef(null);
    const vadRecorderRef = useRef(null);
    const vadChunksRef = useRef([]);
    const vadBusyRef = useRef(false);

    useEffect(() => {
        onWakeWordRef.current = onWakeWord;
    }, [onWakeWord]);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const hasMedia = Boolean(navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
            setWakeModeSupported(Boolean(Recognition || hasMedia));
        }
    }, []);

    const showHeardFlash = useCallback((text) => {
        if (!text) return;
        const clean = text.trim().slice(0, 32);
        setLastHeardSnippet(clean);
        if (heardClearTimerRef.current) clearTimeout(heardClearTimerRef.current);
        heardClearTimerRef.current = setTimeout(() => {
            setLastHeardSnippet("");
        }, 2500);
    }, []);

    const checkTranscriptForWakeWord = useCallback((transcript) => {
        if (!transcript) return false;
        const normalized = transcript
            .toLowerCase()
            .replace(/[.,!?;:।_/-]/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        if (!normalized) return false;

        if (DIRECT_WAKE_WORDS.some((w) => normalized.includes(w))) {
            return true;
        }

        for (const pattern of WAKE_PATTERNS) {
            if (pattern.test(normalized)) {
                return true;
            }
        }

        if (soundsLikeIndica(normalized)) {
            return true;
        }

        return false;
    }, []);

    const teardownWhisperVad = useCallback(() => {
        if (vadIntervalRef.current) {
            clearInterval(vadIntervalRef.current);
            vadIntervalRef.current = null;
        }
        if (vadRecorderRef.current && vadRecorderRef.current.state !== "inactive") {
            try {
                vadRecorderRef.current.stop();
            } catch {
                // ignore
            }
        }
        vadRecorderRef.current = null;
        vadChunksRef.current = [];
        vadBusyRef.current = false;
        if (vadStreamRef.current) {
            vadStreamRef.current.getTracks().forEach((t) => t.stop());
            vadStreamRef.current = null;
        }
        if (vadCtxRef.current) {
            try {
                void vadCtxRef.current.close();
            } catch {
                // ignore
            }
            vadCtxRef.current = null;
        }
    }, []);

    const teardownRecognition = useCallback(() => {
        sessionTokenRef.current += 1;
        if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
            restartTimeoutRef.current = null;
        }
        if (soundWatchdogRef.current) {
            clearTimeout(soundWatchdogRef.current);
            soundWatchdogRef.current = null;
        }
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onsoundstart = null;
                recognitionRef.current.onspeechstart = null;
                recognitionRef.current.onspeechend = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }
        teardownWhisperVad();
        isStartingRef.current = false;
        setIsHearingAudio(false);
        setIsListeningForWakeWord(false);
    }, [teardownWhisperVad]);

    const fireWakeTrigger = useCallback((transcript, rollingTranscript = "") => {
        const now = Date.now();
        if (now - lastTriggeredAtRef.current < 2200) return;
        lastTriggeredAtRef.current = now;

        const trailingCommand = extractTrailingCommand(rollingTranscript || transcript);
        playWakeChime();
        setWakeWordDetected(true);
        setLastHeardSnippet("");
        teardownRecognition();

        // Short 70ms buffer ensures browser speech recognizer releases mic before Live modal grabs it
        setTimeout(() => {
            if (onWakeWordRef.current) {
                onWakeWordRef.current(transcript, trailingCommand);
            }
        }, 70);

        setTimeout(() => setWakeWordDetected(false), 1800);
    }, [teardownRecognition]);

    // Amplified Whisper + RMS VAD wake engine fallback (works on Brave, Firefox, VPNs, or blocked WebSpeech)
    const startWhisperVadFallback = useCallback(async () => {
        if (typeof window === "undefined" || !enabledRef.current || isExplicitlyStoppedRef.current) return;
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
            setWakeModeSupported(false);
            return;
        }
        if (vadStreamRef.current) return;

        const token = ++sessionTokenRef.current;
        setEngineMode("whisper");

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 1,
                },
            });

            if (token !== sessionTokenRef.current || !enabledRef.current || isExplicitlyStoppedRef.current) {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }

            vadStreamRef.current = stream;
            setHasMicPermission(true);
            setPermissionDenied(false);
            setNeedsTapToArm(false);
            setIsListeningForWakeWord(true);

            let captureStream = stream;
            let analyser = null;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                const ctx = new AudioCtx();
                vadCtxRef.current = ctx;
                if (ctx.state === "suspended") await ctx.resume();

                const src = ctx.createMediaStreamSource(stream);
                const highpass = ctx.createBiquadFilter();
                highpass.type = "highpass";
                highpass.frequency.value = 85;

                const gain = ctx.createGain();
                gain.gain.value = 2.5;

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
            }

            if (!analyser) return;

            const timeData = new Uint8Array(analyser.fftSize);
            let speechStartedAt = 0;
            let lastLoudAt = 0;
            let ambientNoiseFloor = 0.012;
            let inFlightStt = 0;

            const beginPhraseRecording = () => {
                if (vadRecorderRef.current || inFlightStt >= 2) return;
                vadChunksRef.current = [];
                const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
                    ? "audio/webm;codecs=opus"
                    : "audio/webm";
                const recorder = new MediaRecorder(captureStream, { mimeType, audioBitsPerSecond: 64000 });
                recorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) vadChunksRef.current.push(e.data);
                };
                recorder.onstop = async () => {
                    const chunks = vadChunksRef.current;
                    vadChunksRef.current = [];
                    vadRecorderRef.current = null;
                    if (!chunks.length || token !== sessionTokenRef.current) return;

                    inFlightStt += 1;
                    vadBusyRef.current = inFlightStt >= 2;
                    try {
                        const blob = new Blob(chunks, { type: mimeType });
                        if (blob.size < 1400) return;
                        const formData = new FormData();
                        formData.append("file", blob, "wake.webm");
                        formData.append("mode", "wake");
                        const res = await fetch("/api/stt", {
                            method: "POST",
                            body: formData,
                            signal: AbortSignal.timeout(5500),
                        });
                        if (res.ok) {
                            const data = await res.json();
                            const text = data?.text?.trim();
                            if (text && token === sessionTokenRef.current) {
                                showHeardFlash(text);
                                if (checkTranscriptForWakeWord(text)) {
                                    fireWakeTrigger(text, text);
                                }
                            }
                        }
                    } catch {
                        // ignore transient STT errors
                    } finally {
                        inFlightStt = Math.max(0, inFlightStt - 1);
                        vadBusyRef.current = inFlightStt >= 2;
                    }
                };
                vadRecorderRef.current = recorder;
                recorder.start(140);
            };

            vadIntervalRef.current = setInterval(() => {
                if (token !== sessionTokenRef.current || !enabledRef.current || isExplicitlyStoppedRef.current) {
                    teardownWhisperVad();
                    return;
                }

                analyser.getByteTimeDomainData(timeData);
                let sum = 0;
                for (let i = 0; i < timeData.length; i++) {
                    const v = (timeData[i] - 128) / 128;
                    sum += v * v;
                }
                const rms = Math.sqrt(sum / timeData.length);
                const now = Date.now();

                // Adaptive ambient noise floor so room fan/AC hum never falsely triggers "Hearing..."
                if (!speechStartedAt) {
                    ambientNoiseFloor = ambientNoiseFloor * 0.96 + Math.min(rms, 0.04) * 0.04;
                }
                const speechThreshold = Math.max(0.022, ambientNoiseFloor * 2.1);

                if (rms > speechThreshold) {
                    setIsHearingAudio(true);
                    if (!speechStartedAt) {
                        speechStartedAt = now;
                        beginPhraseRecording();
                    }
                    lastLoudAt = now;
                } else {
                    setIsHearingAudio(false);
                }

                // Finish snippet after 420ms silence OR max 2.2s phrase capture
                if (speechStartedAt && ((now - lastLoudAt > 420) || (now - speechStartedAt > 2200))) {
                    speechStartedAt = 0;
                    if (vadRecorderRef.current && vadRecorderRef.current.state !== "inactive") {
                        try {
                            vadRecorderRef.current.stop();
                        } catch {
                            // ignore
                        }
                    }
                }
            }, 90);
        } catch (err) {
            console.warn("Whisper VAD wake fallback notice:", err);
            if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
                setPermissionDenied(true);
            }
            setNeedsTapToArm(true);
            setIsListeningForWakeWord(false);
        }
    }, [checkTranscriptForWakeWord, fireWakeTrigger, showHeardFlash, teardownWhisperVad]);

    const stopWakeWordListener = useCallback(() => {
        isExplicitlyStoppedRef.current = true;
        enabledRef.current = false;
        teardownRecognition();
    }, [teardownRecognition]);

    const initSpeechRecognition = useCallback((forceAllowOnMobile = false) => {
        if (typeof window === "undefined" || !enabledRef.current || isExplicitlyStoppedRef.current || userMutedWakeRef.current) {
            return;
        }

        if (isMobileDevice() && !forceAllowOnMobile && !userArmedRef.current) {
            setNeedsTapToArm(true);
            return;
        }

        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            if (forceAllowOnMobile || userArmedRef.current) {
                void startWhisperVadFallback();
            } else {
                setNeedsTapToArm(true);
            }
            return;
        }

        if (isStartingRef.current || recognitionRef.current) {
            return;
        }

        const token = ++sessionTokenRef.current;
        setEngineMode("webspeech");

        try {
            isStartingRef.current = true;
            const recognition = new Recognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = language || "en-IN";
            recognition.maxAlternatives = 5;

            recognition.onstart = () => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                needsUserGestureRef.current = false;
                soundHeardThisSessionRef.current = false;
                receivedResultThisSessionRef.current = false;
                setPermissionDenied(false);
                setNeedsTapToArm(false);
                consecutiveErrorsRef.current = 0;
                hasMicPermissionRef.current = true;
                setIsListeningForWakeWord(true);
                setHasMicPermission(true);

                // Proactively refresh Chrome WebSpeech if idle > 45s so continuous wake recognition never stalls silently
                if (soundWatchdogRef.current) clearTimeout(soundWatchdogRef.current);
                soundWatchdogRef.current = setTimeout(() => {
                    if (token === sessionTokenRef.current && recognitionRef.current === recognition && !soundHeardThisSessionRef.current) {
                        try {
                            recognition.stop();
                        } catch {
                            // ignore
                        }
                    }
                }, 45000);
            };

            const armSoundWatchdog = () => {
                if (soundWatchdogRef.current) clearTimeout(soundWatchdogRef.current);
                soundWatchdogRef.current = setTimeout(() => {
                    if (
                        token === sessionTokenRef.current &&
                        soundHeardThisSessionRef.current &&
                        !receivedResultThisSessionRef.current &&
                        enabledRef.current &&
                        !isExplicitlyStoppedRef.current
                    ) {
                        // Web Speech heard sound ('Hearing...') but hung without transcribing — escalate to Amplified Whisper!
                        teardownRecognition();
                        void startWhisperVadFallback();
                    }
                }, 3200);
            };

            recognition.onsoundstart = () => {
                if (token !== sessionTokenRef.current) return;
                soundHeardThisSessionRef.current = true;
                setIsHearingAudio(true);
                armSoundWatchdog();
            };

            recognition.onspeechstart = () => {
                if (token !== sessionTokenRef.current) return;
                soundHeardThisSessionRef.current = true;
                setIsHearingAudio(true);
                armSoundWatchdog();
            };

            recognition.onspeechend = () => {
                if (token === sessionTokenRef.current) setIsHearingAudio(false);
            };

            recognition.onresult = (event) => {
                if (token !== sessionTokenRef.current) return;
                if (soundWatchdogRef.current) {
                    clearTimeout(soundWatchdogRef.current);
                    soundWatchdogRef.current = null;
                }
                receivedResultThisSessionRef.current = true;
                silentMissCountRef.current = 0;
                setIsHearingAudio(true);
                consecutiveErrorsRef.current = 0;

                const startIdx = Math.max(0, event.resultIndex - 2);
                const rollingChunks = [];
                for (let k = startIdx; k < event.results.length; k++) {
                    const piece = event.results[k]?.[0]?.transcript?.trim();
                    if (piece) rollingChunks.push(piece);
                }
                const rollingTranscript = rollingChunks.join(" ").trim();
                if (rollingTranscript) {
                    showHeardFlash(rollingTranscript);
                }

                const candidates = [];
                if (rollingTranscript) candidates.push(rollingTranscript);

                for (let i = Math.max(0, event.resultIndex - 1); i < event.results.length; i++) {
                    const result = event.results[i];
                    if (!result) continue;
                    for (let j = 0; j < result.length; j++) {
                        if (result[j]?.transcript) {
                            candidates.push(result[j].transcript);
                        }
                    }
                }

                for (const candidate of candidates) {
                    if (checkTranscriptForWakeWord(candidate)) {
                        fireWakeTrigger(candidate, rollingTranscript || candidate);
                        return;
                    }
                }
            };

            recognition.onerror = (event) => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                setIsHearingAudio(false);
                if (soundWatchdogRef.current) {
                    clearTimeout(soundWatchdogRef.current);
                    soundWatchdogRef.current = null;
                }
                if (event.error === "aborted") {
                    return;
                }
                if (event.error === "no-speech") {
                    // If sound WAS heard before 'no-speech', count as a miss and escalate to Whisper VAD
                    if (soundHeardThisSessionRef.current && !receivedResultThisSessionRef.current) {
                        silentMissCountRef.current += 1;
                    }
                    return;
                }
                consecutiveErrorsRef.current += 1;

                if (event.error === "not-allowed") {
                    needsUserGestureRef.current = true;
                    setPermissionDenied(true);
                    setNeedsTapToArm(true);
                    setIsListeningForWakeWord(false);
                    recognitionRef.current = null;
                    return;
                }

                if (event.error === "audio-capture") {
                    recognitionRef.current = null;
                    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
                    restartTimeoutRef.current = setTimeout(() => {
                        if (enabledRef.current && !isExplicitlyStoppedRef.current) {
                            initSpeechRecognition(userArmedRef.current || forceAllowOnMobile);
                        }
                    }, 550);
                    return;
                }

                // If Web Speech API cannot connect (network / service-not-allowed / Brave), switch cleanly to Amplified Whisper VAD!
                if (event.error === "network" || event.error === "service-not-allowed") {
                    recognitionRef.current = null;
                    if (userArmedRef.current || forceAllowOnMobile || hasMicPermissionRef.current || !isMobileDevice()) {
                        void startWhisperVadFallback();
                    } else {
                        setNeedsTapToArm(true);
                        setIsListeningForWakeWord(false);
                    }
                }
            };

            recognition.onend = () => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                setIsHearingAudio(false);
                if (soundWatchdogRef.current) {
                    clearTimeout(soundWatchdogRef.current);
                    soundWatchdogRef.current = null;
                }
                recognitionRef.current = null;

                if (soundHeardThisSessionRef.current && !receivedResultThisSessionRef.current) {
                    silentMissCountRef.current += 1;
                }

                if (isMobileDevice() && !userArmedRef.current && !forceAllowOnMobile) {
                    setIsListeningForWakeWord(false);
                    return;
                }

                if (enabledRef.current && !isExplicitlyStoppedRef.current && !needsUserGestureRef.current && !userMutedWakeRef.current) {
                    const shouldEscalateToWhisper =
                        consecutiveErrorsRef.current >= 2 ||
                        silentMissCountRef.current >= 1;

                    if (shouldEscalateToWhisper) {
                        if (userArmedRef.current || forceAllowOnMobile || hasMicPermissionRef.current) {
                            silentMissCountRef.current = 0;
                            void startWhisperVadFallback();
                        } else {
                            setNeedsTapToArm(true);
                            setIsListeningForWakeWord(false);
                        }
                        return;
                    }

                    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
                    restartTimeoutRef.current = setTimeout(() => {
                        if (enabledRef.current && !isExplicitlyStoppedRef.current && !needsUserGestureRef.current) {
                            initSpeechRecognition(userArmedRef.current || forceAllowOnMobile);
                        }
                    }, 180);
                } else {
                    setIsListeningForWakeWord(false);
                }
            };

            // CRITICAL: Call recognition.start() synchronously (no await beforehand!) so browser user gesture stays valid!
            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            isStartingRef.current = false;
            recognitionRef.current = null;
            if (userArmedRef.current || forceAllowOnMobile || hasMicPermissionRef.current) {
                void startWhisperVadFallback();
            } else {
                needsUserGestureRef.current = true;
                setNeedsTapToArm(true);
            }
        }
    }, [checkTranscriptForWakeWord, fireWakeTrigger, language, showHeardFlash, startWhisperVadFallback, teardownRecognition]);

    // Synchronous user-gesture arming! Works 100% cleanly on Chrome, Edge, Safari, Android!
    const startWakeWordListener = useCallback(() => {
        if (typeof window === "undefined") return;
        userMutedWakeRef.current = false;
        userArmedRef.current = true;
        enabledRef.current = true;
        isExplicitlyStoppedRef.current = false;
        needsUserGestureRef.current = false;
        setPermissionDenied(false);
        setNeedsTapToArm(false);
        consecutiveErrorsRef.current = 0;

        // Release any stale recognizer synchronously before starting fresh
        teardownRecognition();
        initSpeechRecognition(true);
    }, [initSpeechRecognition, teardownRecognition]);

    const toggleWakeWordListener = useCallback(() => {
        if (isListeningForWakeWord) {
            userMutedWakeRef.current = true;
            userArmedRef.current = false;
            stopWakeWordListener();
            setNeedsTapToArm(true);
        } else {
            startWakeWordListener();
        }
    }, [isListeningForWakeWord, startWakeWordListener, stopWakeWordListener]);

    useEffect(() => {
        enabledRef.current = enabled;
        if (!enabled) {
            stopWakeWordListener();
            return;
        }

        if (userMutedWakeRef.current) return;

        isExplicitlyStoppedRef.current = false;
        needsUserGestureRef.current = false;

        if (isMobileDevice() && !userArmedRef.current) {
            setIsListeningForWakeWord(false);
            setNeedsTapToArm(true);
            return;
        }

        let cancelled = false;
        const attemptAutoStart = async () => {
            if (cancelled) return;
            if (navigator.permissions?.query) {
                try {
                    const perm = await navigator.permissions.query({ name: "microphone" });
                    if (cancelled) return;
                    if (perm.state === "granted") {
                        hasMicPermissionRef.current = true;
                        setHasMicPermission(true);
                        setPermissionDenied(false);
                        initSpeechRecognition(userArmedRef.current);
                        return;
                    }
                    if (perm.state === "denied") {
                        setPermissionDenied(true);
                        setNeedsTapToArm(true);
                        return;
                    }
                    // 'prompt': Wait cleanly for user interaction / click on "Enable Hay Indica"
                    needsUserGestureRef.current = true;
                    setNeedsTapToArm(true);
                    return;
                } catch {
                    // Permissions API unsupported -> try starting
                }
            }
            initSpeechRecognition(userArmedRef.current);
        };

        const timer = setTimeout(() => {
            if (enabledRef.current && !isExplicitlyStoppedRef.current) {
                void attemptAutoStart();
            }
        }, 620);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [enabled, initSpeechRecognition, stopWakeWordListener]);

    // Unlock wake-word cleanly on first explicit click / key interaction if permission is granted
    useEffect(() => {
        if (!enabled) return;

        const handleUserGesture = () => {
            if (userMutedWakeRef.current) return;
            if (isMobileDevice() && !userArmedRef.current) return;
            if (enabledRef.current && !isExplicitlyStoppedRef.current && !recognitionRef.current && !vadStreamRef.current && !isStartingRef.current) {
                needsUserGestureRef.current = false;
                initSpeechRecognition(userArmedRef.current);
            }
        };

        window.addEventListener("click", handleUserGesture, { passive: true });
        window.addEventListener("keydown", handleUserGesture, { passive: true });

        return () => {
            window.removeEventListener("click", handleUserGesture);
            window.removeEventListener("keydown", handleUserGesture);
        };
    }, [enabled, initSpeechRecognition]);

    useEffect(() => {
        return () => {
            if (heardClearTimerRef.current) clearTimeout(heardClearTimerRef.current);
        };
    }, []);

    return {
        isListeningForWakeWord,
        wakeWordDetected,
        hasMicPermission,
        wakeModeSupported,
        needsTapToArm,
        permissionDenied,
        isHearingAudio,
        lastHeardSnippet,
        engineMode,
        startWakeWordListener,
        stopWakeWordListener,
        toggleWakeWordListener,
    };
}
