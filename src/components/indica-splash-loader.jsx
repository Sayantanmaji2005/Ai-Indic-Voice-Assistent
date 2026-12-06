"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const splashImages = [
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1550684376-efcbd6e3f031?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1604871000636-074fa5117945?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1555448248-2571daf6344b?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1574169208507-84376144848b?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1563089145-599997674d42?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?q=55&w=640&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1518640467707-6811f4a6ab73?q=55&w=640&auto=format&fit=crop",
];

function IndicaWordmark({ className, decorative = false, sequential = false }) {
    return (
        <span className={className} aria-hidden={decorative || undefined}>
            {["I", "n", "d", "i", "c", "a"].map((letter, index) => (
                <span
                    key={index}
                    className={`indica-splash-letter ${index === 5 ? "indica-splash-accent" : ""} ${sequential ? "is-sequential" : ""}`}
                    style={sequential ? { "--letter-idx": index } : undefined}
                >
                    {letter}
                </span>
            ))}
        </span>
    );
}

export function IndicaSplashLoader({ onComplete }) {
    const [isVisible, setIsVisible] = useState(true);
    const [isFadingOut, setIsFadingOut] = useState(false);
    const [isSplitPhase, setIsSplitPhase] = useState(false);
    const onCompleteRef = useRef(onComplete);
    const hasFinishedRef = useRef(false);

    useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);

    const finish = useCallback(() => {
        if (hasFinishedRef.current) return;
        hasFinishedRef.current = true;
        setIsFadingOut(true);
        window.setTimeout(() => {
            setIsVisible(false);
            onCompleteRef.current?.();
        }, 320);
    }, []);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            if (!hasFinishedRef.current) {
                hasFinishedRef.current = true;
                setIsVisible(false);
                onCompleteRef.current?.();
            }
            return undefined;
        }

        // Wait cleanly for all 6 letters (I-n-d-i-c-a) to finish revealing before mounting split halves (zero flicker)
        const splitTimer = window.setTimeout(() => {
            setIsSplitPhase(true);
        }, 3450);

        const finishTimer = window.setTimeout(finish, 6450);
        return () => {
            window.clearTimeout(splitTimer);
            window.clearTimeout(finishTimer);
        };
    }, [finish]);

    if (!isVisible) return null;

    return (
        <div
            className={`indica-aesthetic-splash-screen indica-center-chat-splash ${isFadingOut ? "aesthetic-splash-fade-out" : ""}`}
            role="status"
            aria-live="polite"
            aria-label="Loading Indica"
        >
            <div className="indica-splash-center-stage" aria-hidden="true">
                {/* Preload montage images quietly at opacity 0; activate only in split phase */}
                <div className={`indica-splash-montage ${isSplitPhase ? "is-active" : ""}`}>
                    {splashImages.map((src, index) => (
                        <img
                            key={src}
                            className="indica-splash-montage-img"
                            src={src}
                            alt=""
                            loading="eager"
                            decoding="async"
                            style={{ "--montage-index": index }}
                        />
                    ))}
                    <div className="indica-splash-montage-shade" />
                </div>

                {!isSplitPhase ? (
                    <IndicaWordmark
                        className="indica-splash-split-word splash-word-full"
                        sequential
                    />
                ) : (
                    <>
                        <IndicaWordmark className="indica-splash-split-word splash-word-top" decorative />
                        <IndicaWordmark className="indica-splash-split-word splash-word-bottom" decorative />
                        <div className="indica-splash-chat-card is-active">
                            <p className="indica-splash-chat-tagline">Your voice feels at home here.</p>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
