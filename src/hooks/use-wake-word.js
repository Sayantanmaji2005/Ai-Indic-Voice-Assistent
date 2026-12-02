"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// Multi-lingual & phonetic wake patterns for Indica
const WAKE_PATTERNS = [
    // English & Spoken Hindi/Bengali Phonetic Variations (e.g. "hay indica", "hey indica", "hi indica", "ok indica", "hey india", etc.)
    /(?:^|\b)(?:hey|hay|he|hi|hai|hello|hallo|ok|okay|listen|sun|suno|shun|shuno|bolo|bolun|namaste|nomoshkar|ei|oye|ay|ai|are)?\s*(?:indica|indika|endica|endika|indico|indiga|india|indira|in\s*the\s*car|indicator|indeca|endeca)(?:\b|$)/i,
    // Bengali (বাংলা)
    /(?:^|\b)(?:হে|হাই|হ্যালো|শোনো|শুনুন|বলো|বলুন|নমস্কার)?\s*(?:ইন্ডিকা|ইন্দিকা|ইনডিকা)(?:\b|$)/i,
    // Hindi & Marathi (हिन्दी / मराठी)
    /(?:^|\b)(?:हे|हाय|हेलो|सुनो|सुनिए|बोलो|बोलिए|नमस्ते|नमस्कार)?\s*(?:इंडिका|इन्डिका)(?:\b|$)/i,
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
    "indicator",
    "indeca",
    "endeca",
    "in the car",
    "hindi ka",
    "hindi car",
    "hey india",
    "hay india",
    "hi india",
    "ইন্ডিকা",
    "ইন্দিকা",
    "ইনডিকা",
    "इंडिका",
    "इन्डिका",
    "ఇండికా",
    "இண்டிகா",
];

const TRAILING_COMMAND_REGEX =
    /^(?:.*?\b(?:(?:hey|hay|he|hi|hai|hello|hallo|ok|okay|listen|sun|suno|shun|shuno|bolo|bolun|namaste|nomoshkar|ei|oye|ay|ai|are)\s+)?(?:indica|indika|endica|endika|indico|indiga|india|indira|in\s*the\s*car|indicator|indeca|endeca|ইন্ডিকা|ইন্দিকা|ইনডিকা|इंडिका|इन्डिका|ఇండికా|இண்டிகா))\b[,.\s:;-]*(.*)$/i;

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

    const recognitionRef = useRef(null);
    const restartTimeoutRef = useRef(null);
    const isExplicitlyStoppedRef = useRef(false);
    const needsUserGestureRef = useRef(false);
    const enabledRef = useRef(enabled);
    const onWakeWordRef = useRef(onWakeWord);
    const isStartingRef = useRef(false);
    const consecutiveErrorsRef = useRef(0);
    const lastTriggeredAtRef = useRef(0);

    useEffect(() => {
        onWakeWordRef.current = onWakeWord;
    }, [onWakeWord]);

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

        if (/(?:hey|hay|hi|hai|hello|oye|ei|sun|suno)\s+(?:india|indira|in\s*the\s*car|integra|indicator)/i.test(normalized)) {
            return true;
        }

        return false;
    }, []);

    const teardownRecognition = useCallback(() => {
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

        // On mobile devices, avoid unprompted background mic polling unless explicitly requested by user action
        if (isMobileDevice() && !forceAllowOnMobile) {
            return;
        }

        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            return;
        }

        if (isStartingRef.current || recognitionRef.current) {
            return;
        }

        try {
            isStartingRef.current = true;
            const recognition = new Recognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = language || "en-IN";
            recognition.maxAlternatives = 3;

            recognition.onstart = () => {
                isStartingRef.current = false;
                needsUserGestureRef.current = false;
                consecutiveErrorsRef.current = 0;
                setIsListeningForWakeWord(true);
                setHasMicPermission(true);
            };

            recognition.onresult = (event) => {
                const now = Date.now();
                if (now - lastTriggeredAtRef.current < 2400) return;

                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const result = event.results[i];
                    for (let j = 0; j < result.length; j++) {
                        const transcript = result[j].transcript;
                        if (checkTranscriptForWakeWord(transcript)) {
                            lastTriggeredAtRef.current = Date.now();
                            const trailingCommand = extractTrailingCommand(transcript);
                            playWakeChime();
                            setWakeWordDetected(true);

                            // Release browser SpeechRecognition cleanly before handing off to Live Assistant
                            teardownRecognition();

                            if (onWakeWordRef.current) {
                                onWakeWordRef.current(transcript, trailingCommand);
                            }
                            setTimeout(() => setWakeWordDetected(false), 1800);
                            return;
                        }
                    }
                }
            };

            recognition.onerror = (event) => {
                isStartingRef.current = false;
                if (event.error === "aborted" || event.error === "no-speech") {
                    return;
                }
                consecutiveErrorsRef.current += 1;

                if (event.error === "not-allowed" || event.error === "service-not-allowed") {
                    needsUserGestureRef.current = true;
                    setIsListeningForWakeWord(false);
                    recognitionRef.current = null;
                }
            };

            recognition.onend = () => {
                isStartingRef.current = false;
                recognitionRef.current = null;

                if (isMobileDevice() && !forceAllowOnMobile) {
                    setIsListeningForWakeWord(false);
                    return;
                }

                if (enabledRef.current && !isExplicitlyStoppedRef.current && !needsUserGestureRef.current) {
                    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
                    const delay = consecutiveErrorsRef.current > 2 ? 2200 : 550;
                    restartTimeoutRef.current = setTimeout(() => {
                        if (enabledRef.current && !isExplicitlyStoppedRef.current && !needsUserGestureRef.current) {
                            initSpeechRecognition(forceAllowOnMobile);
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
        }
    }, [checkTranscriptForWakeWord, language, teardownRecognition]);

    const startWakeWordListener = useCallback(() => {
        if (typeof window === "undefined") return;
        enabledRef.current = true;
        isExplicitlyStoppedRef.current = false;
        needsUserGestureRef.current = false;
        consecutiveErrorsRef.current = 0;
        initSpeechRecognition(true);
    }, [initSpeechRecognition]);

    useEffect(() => {
        enabledRef.current = enabled;
        if (!enabled) {
            stopWakeWordListener();
            return;
        }

        isExplicitlyStoppedRef.current = false;
        needsUserGestureRef.current = false;

        if (isMobileDevice()) {
            setIsListeningForWakeWord(false);
            return;
        }

        const timer = setTimeout(() => {
            if (enabledRef.current && !isExplicitlyStoppedRef.current) {
                initSpeechRecognition(false);
            }
        }, 380);

        return () => clearTimeout(timer);
    }, [enabled, initSpeechRecognition, stopWakeWordListener]);

    // Unlock wake-word listener gracefully after any user interaction if initial autoplay was blocked
    useEffect(() => {
        if (!enabled) return;

        const handleUserGesture = () => {
            if (isMobileDevice()) return;
            if (enabledRef.current && !isExplicitlyStoppedRef.current && !recognitionRef.current && !isStartingRef.current) {
                needsUserGestureRef.current = false;
                initSpeechRecognition(false);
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
        startWakeWordListener,
        stopWakeWordListener,
    };
}
