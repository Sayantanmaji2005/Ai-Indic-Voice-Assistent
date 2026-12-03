"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// Expanded multi-lingual & phonetic wake patterns for Indica (handles soft voices & Indian accents)
const WAKE_PATTERNS = [
    /(?:^|\b)(?:hey|hay|he|hi|hai|hello|hallo|ok|okay|aye|eh|oi|ei|eye|say|play|open|ask|listen|sun|suno|shun|shuno|bolo|bolun|namaste|nomoshkar|oye|ay|ai|are|my)?\s*(?:indica|indika|endica|endika|indico|indiga|indeca|endeca|intica|entica|undica|idika|india|indira|indigo|indicate|indicates|indicated|indicator|in\s*the\s*car|hindi\s*ka|hindi\s*car|hindi\s*call|integra)(?:\b|$)/i,
    // Bengali (বাংলা)
    /(?:^|\b)(?:হে|হাই|হ্যালো|এই|শোনো|শুনুন|বলো|বলুন|নমস্কার)?\s*(?:ইন্ডিকা|ইন্দিকা|ইনডিকা|ইন্ডিয়া|ইন্দিয়া)(?:\b|$)/i,
    // Hindi & Marathi (हिन्दी / मराठी)
    /(?:^|\b)(?:हे|हाय|हेलो|अरे|सुनो|सुनिए|बोलो|बोलिए|नमस्ते|नमस्कार)?\s*(?:इंडिका|इन्डिका|इंडिया|इन्डिया)(?:\b|$)/i,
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
    "in the car",
    "hindi ka",
    "hindi car",
    "hindi call",
    "hey india",
    "hay india",
    "hi india",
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
    "a indica",
    "the indica",
    "ইন্ডিকা",
    "ইন্দিকা",
    "ইনডিকা",
    "इंडिका",
    "इन्डिका",
    "ఇండికా",
    "இண்டிகா",
];

const WAKE_GREETINGS = new Set([
    "hey", "hay", "he", "hi", "hai", "hello", "hallo", "ok", "okay",
    "aye", "eh", "oi", "ei", "eye", "a", "the", "say", "open", "ask",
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
        // Direct standalone close match (indica, indika, endica, indico, indiga, indika)
        if (w.length >= 5 && editDistance(w, "indica") <= 1) {
            return true;
        }
        // Preceded by wake greeting ("hay", "hey", "hi", "ok", "suno", etc.): allow distance <= 2 (catches "india", "indigo", "indira", "idika")
        if (i > 0 && WAKE_GREETINGS.has(words[i - 1]) && w.length >= 4 && editDistance(w, "indica") <= 2) {
            return true;
        }
    }
    return false;
}

const TRAILING_COMMAND_REGEX =
    /^(?:.*?\b(?:(?:hey|hay|he|hi|hai|hello|hallo|ok|okay|aye|eh|oi|ei|eye|say|open|ask|listen|sun|suno|shun|shuno|bolo|bolun|namaste|nomoshkar|oye|ay|ai|are|a|the)\s+)?(?:indica|indika|endica|endika|indico|indiga|india|indira|indigo|indicate|indicates|indicated|indicator|in\s*the\s*car|indeca|endeca|ইন্ডিকা|ইন্দিকা|ইনডিকা|इंडिका|इन्डिका|ఇండికా|இண்டிகா))\b[,.\s:;-]*(.*)$/i;

function extractTrailingCommand(transcript) {
    if (!transcript) return "";
    const match = transcript.trim().match(TRAILING_COMMAND_REGEX);
    if (!match || !match[1]) return "";
    return match[1].replace(/^[,.\s:;-]+/, "").trim();
}

// Cheerful 2-tone chime sound when wake word is triggered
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

    const recognitionRef = useRef(null);
    const restartTimeoutRef = useRef(null);
    const isExplicitlyStoppedRef = useRef(false);
    const needsUserGestureRef = useRef(false);
    const mobileUserArmedRef = useRef(false);
    const enabledRef = useRef(enabled);
    const onWakeWordRef = useRef(onWakeWord);
    const isStartingRef = useRef(false);
    const consecutiveErrorsRef = useRef(0);
    const lastTriggeredAtRef = useRef(0);
    const sessionTokenRef = useRef(0);

    useEffect(() => {
        onWakeWordRef.current = onWakeWord;
    }, [onWakeWord]);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            setWakeModeSupported(Boolean(Recognition));
        }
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

    const teardownRecognition = useCallback(() => {
        sessionTokenRef.current += 1;
        if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
            restartTimeoutRef.current = null;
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
        isStartingRef.current = false;
        setIsListeningForWakeWord(false);
    }, []);

    const stopWakeWordListener = useCallback(() => {
        isExplicitlyStoppedRef.current = true;
        enabledRef.current = false;
        teardownRecognition();
    }, [teardownRecognition]);

    const initSpeechRecognition = useCallback((forceAllowOnMobile = false) => {
        if (typeof window === "undefined" || !enabledRef.current || isExplicitlyStoppedRef.current) {
            return;
        }

        // On mobile, only start wake-word listener once user explicitly arms it (prevents unprompted mic blinking)
        if (isMobileDevice() && !forceAllowOnMobile && !mobileUserArmedRef.current) {
            setNeedsTapToArm(true);
            return;
        }

        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            setWakeModeSupported(false);
            return;
        }

        if (isStartingRef.current || recognitionRef.current) {
            return;
        }

        const token = ++sessionTokenRef.current;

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
                setNeedsTapToArm(false);
                consecutiveErrorsRef.current = 0;
                setIsListeningForWakeWord(true);
                setHasMicPermission(true);
            };

            recognition.onresult = (event) => {
                if (token !== sessionTokenRef.current) return;
                const now = Date.now();
                if (now - lastTriggeredAtRef.current < 2200) return;

                // Build rolling window of recent results so "Hay..." + "Indica" split across chunks still matches!
                const startIdx = Math.max(0, event.resultIndex - 2);
                const rollingChunks = [];
                for (let k = startIdx; k < event.results.length; k++) {
                    const piece = event.results[k]?.[0]?.transcript?.trim();
                    if (piece) rollingChunks.push(piece);
                }
                const rollingTranscript = rollingChunks.join(" ").trim();

                // Check rolling combined transcript FIRST, then individual alternatives per result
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
                        lastTriggeredAtRef.current = Date.now();
                        const trailingCommand = extractTrailingCommand(rollingTranscript || candidate);
                        playWakeChime();
                        setWakeWordDetected(true);

                        teardownRecognition();

                        if (onWakeWordRef.current) {
                            onWakeWordRef.current(candidate, trailingCommand);
                        }
                        setTimeout(() => setWakeWordDetected(false), 1800);
                        return;
                    }
                }
            };

            recognition.onerror = (event) => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                if (event.error === "aborted" || event.error === "no-speech") {
                    return;
                }
                consecutiveErrorsRef.current += 1;

                if (event.error === "not-allowed" || event.error === "service-not-allowed") {
                    needsUserGestureRef.current = true;
                    setNeedsTapToArm(true);
                    setIsListeningForWakeWord(false);
                    recognitionRef.current = null;
                }
            };

            recognition.onend = () => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                recognitionRef.current = null;

                if (isMobileDevice() && !mobileUserArmedRef.current && !forceAllowOnMobile) {
                    setIsListeningForWakeWord(false);
                    return;
                }

                if (enabledRef.current && !isExplicitlyStoppedRef.current && !needsUserGestureRef.current) {
                    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
                    // Rapid 220ms restart keeps wake word continuously alert with minimal blind gap
                    const delay = consecutiveErrorsRef.current > 2 ? 1800 : 220;
                    restartTimeoutRef.current = setTimeout(() => {
                        if (enabledRef.current && !isExplicitlyStoppedRef.current && !needsUserGestureRef.current) {
                            initSpeechRecognition(mobileUserArmedRef.current || forceAllowOnMobile);
                        }
                    }, delay);
                } else {
                    setIsListeningForWakeWord(false);
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            isStartingRef.current = false;
            recognitionRef.current = null;
            needsUserGestureRef.current = true;
            setNeedsTapToArm(true);
        }
    }, [checkTranscriptForWakeWord, language, teardownRecognition]);

    // Explicitly arm wake word (unlocks mic with user gesture on BOTH desktop and mobile!)
    const startWakeWordListener = useCallback(async () => {
        if (typeof window === "undefined") return;
        mobileUserArmedRef.current = true;
        enabledRef.current = true;
        isExplicitlyStoppedRef.current = false;
        needsUserGestureRef.current = false;
        setNeedsTapToArm(false);
        consecutiveErrorsRef.current = 0;

        // Warm mic permission via quick getUserMedia probe if permission hasn't been granted yet,
        // then immediately release tracks before starting SpeechRecognition!
        if (!hasMicPermission && navigator.mediaDevices?.getUserMedia) {
            try {
                const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                tempStream.getTracks().forEach((t) => t.stop());
                setHasMicPermission(true);
            } catch (err) {
                console.warn("Wake word mic permission notice:", err);
                needsUserGestureRef.current = true;
                setNeedsTapToArm(true);
                return;
            }
        }

        initSpeechRecognition(true);
    }, [hasMicPermission, initSpeechRecognition]);

    const toggleWakeWordListener = useCallback(() => {
        if (isListeningForWakeWord) {
            mobileUserArmedRef.current = false;
            stopWakeWordListener();
            setNeedsTapToArm(true);
        } else {
            void startWakeWordListener();
        }
    }, [isListeningForWakeWord, startWakeWordListener, stopWakeWordListener]);

    useEffect(() => {
        enabledRef.current = enabled;
        if (!enabled) {
            stopWakeWordListener();
            return;
        }

        isExplicitlyStoppedRef.current = false;
        needsUserGestureRef.current = false;

        if (isMobileDevice() && !mobileUserArmedRef.current) {
            setIsListeningForWakeWord(false);
            setNeedsTapToArm(true);
            return;
        }

        let cancelled = false;
        const attemptAutoStart = async () => {
            if (cancelled) return;
            // Check mic permission silently first when Permissions API is supported
            if (navigator.permissions?.query) {
                try {
                    const perm = await navigator.permissions.query({ name: "microphone" });
                    if (cancelled) return;
                    if (perm.state === "granted") {
                        setHasMicPermission(true);
                        initSpeechRecognition(mobileUserArmedRef.current);
                        return;
                    }
                    if (perm.state === "prompt" || perm.state === "denied") {
                        needsUserGestureRef.current = true;
                        setNeedsTapToArm(true);
                        return;
                    }
                } catch {
                    // Permissions API doesn't support 'microphone' on Safari/Firefox — proceed to start attempt
                }
            }
            initSpeechRecognition(mobileUserArmedRef.current);
        };

        const timer = setTimeout(() => {
            if (enabledRef.current && !isExplicitlyStoppedRef.current) {
                void attemptAutoStart();
            }
        }, 380);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [enabled, initSpeechRecognition, stopWakeWordListener]);

    // Unlock wake-word listener gracefully after first pointer/key interaction on Desktop
    useEffect(() => {
        if (!enabled) return;

        const handleUserGesture = () => {
            if (isMobileDevice() && !mobileUserArmedRef.current) return;
            if (enabledRef.current && !isExplicitlyStoppedRef.current && !recognitionRef.current && !isStartingRef.current) {
                needsUserGestureRef.current = false;
                initSpeechRecognition(mobileUserArmedRef.current);
            }
        };

        window.addEventListener("pointerdown", handleUserGesture, { passive: true });
        window.addEventListener("keydown", handleUserGesture, { passive: true });

        return () => {
            window.removeEventListener("pointerdown", handleUserGesture);
            window.removeEventListener("keydown", handleUserGesture);
        };
    }, [enabled, initSpeechRecognition]);

    return {
        isListeningForWakeWord,
        wakeWordDetected,
        hasMicPermission,
        wakeModeSupported,
        needsTapToArm,
        startWakeWordListener,
        stopWakeWordListener,
        toggleWakeWordListener,
    };
}
