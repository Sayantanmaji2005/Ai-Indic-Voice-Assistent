"use client";

import { useEffect, useRef, useState, useCallback } from "react";

export function IndicaSplashLoader({ onComplete }) {
    const [isVisible, setIsVisible] = useState(true);
    const [isFadingOut, setIsFadingOut] = useState(false);
    const [revealedCount, setRevealedCount] = useState(0);
    const [isAllRevealed, setIsAllRevealed] = useState(false);
    const onCompleteRef = useRef(onComplete);
    const hasFinishedRef = useRef(false);

    useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);

    // Exact titlecase matching designer wordmark: Indic + terracotta a
    const letters = [
        { char: "I", isAccent: false },
        { char: "n", isAccent: false },
        { char: "d", isAccent: false },
        { char: "i", isAccent: false },
        { char: "c", isAccent: false },
        { char: "a", isAccent: true },
    ];

    const finish = useCallback(() => {
        if (hasFinishedRef.current) return;
        hasFinishedRef.current = true;
        setIsFadingOut(true);
        setTimeout(() => {
            setIsVisible(false);
            if (onCompleteRef.current) {
                onCompleteRef.current();
            }
        }, 500); // 500ms smooth fadeout to complete 4 seconds
    }, []);

    useEffect(() => {
        const timers = [];

        // Staggered letter-by-letter reveal across 4.0 seconds total duration
        // Letter 1 (I): 350ms
        // Letter 2 (n): 800ms
        // Letter 3 (d): 1250ms
        // Letter 4 (i): 1700ms
        // Letter 5 (c): 2150ms
        // Letter 6 (a): 2600ms
        letters.forEach((_, index) => {
            const t = setTimeout(() => {
                setRevealedCount(index + 1);
            }, 350 + index * 450);
            timers.push(t);
        });

        // Mark all letters complete
        const allDoneTimer = setTimeout(() => {
            setIsAllRevealed(true);
        }, 2750);
        timers.push(allDoneTimer);

        // Smooth fadeout trigger at 3.5s, finishing fully at 4.0s
        const fadeOutTimer = setTimeout(() => {
            finish();
        }, 3500);
        timers.push(fadeOutTimer);

        // Safety hard finish at 4.0s
        const hardFinishTimer = setTimeout(() => {
            finish();
        }, 4000);
        timers.push(hardFinishTimer);

        return () => {
            timers.forEach(clearTimeout);
        };
    }, [finish]);

    if (!isVisible) return null;

    return (
        <div
            className={`indica-aesthetic-splash-screen ${isFadingOut ? "aesthetic-splash-fade-out" : ""}`}
            role="status"
            aria-live="polite"
            aria-label="Loading Indica"
        >
            {/* Pure white background with dead-center brand name only */}
            <div className="aesthetic-splash-content">
                <h1 className={`aesthetic-splash-brand-title ${isAllRevealed ? "brand-title-all-revealed" : ""}`}>
                    {letters.map((item, index) => {
                        const isRevealed = index < revealedCount;
                        const isCurrent = index === revealedCount - 1;
                        return (
                            <span
                                key={index}
                                className={`aesthetic-splash-letter ${
                                    isRevealed ? "letter-revealed" : "letter-hidden"
                                } ${isCurrent ? "letter-current-pop" : ""} ${
                                    item.isAccent ? "letter-accent-terracotta" : "letter-navy"
                                }`}
                            >
                                {item.char}
                            </span>
                        );
                    })}
                </h1>
            </div>
        </div>
    );
}
