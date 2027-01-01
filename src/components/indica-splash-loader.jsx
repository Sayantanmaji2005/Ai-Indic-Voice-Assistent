"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const splashImages = [
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1550684376-efcbd6e3f031?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1604871000636-074fa5117945?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1555448248-2571daf6344b?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1574169208507-84376144848b?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1563089145-599997674d42?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?q=50&w=360&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1518640467707-6811f4a6ab73?q=50&w=360&auto=format&fit=crop",
];

function IndicaLettersRow({ sequential = false, whiteContrast = false }) {
    return ["I", "n", "d", "i", "c", "a"].map((letter, index) => (
        <span
            key={index}
            className={`indica-splash-letter ${index === 5 ? "indica-splash-accent" : ""} ${whiteContrast && index !== 5 ? "is-white-ink" : ""} ${sequential ? "is-sequential" : ""}`}
            style={sequential ? { "--letter-idx": index } : undefined}
        >
            {letter}
        </span>
    ));
}

function IndicaWordmark({ className, decorative = false, sequential = false, withContrastOverlay = false }) {
    return (
        <span className={className} aria-hidden={decorative || undefined}>
            <IndicaLettersRow sequential={sequential} />
            {withContrastOverlay && (
                <span className="indica-splash-contrast-overlay" aria-hidden="true">
                    <IndicaLettersRow whiteContrast />
                </span>
            )}
        </span>
    );
}

export function IndicaSplashLoader({ onMountUnderlay, onRevealReady, onComplete }) {
    const [isVisible, setIsVisible] = useState(true);
    const [isFontReady, setIsFontReady] = useState(false);
    const [shouldMountMontage, setShouldMountMontage] = useState(false);
    const [isFadingOut, setIsFadingOut] = useState(false);
    const [isSplitPhase, setIsSplitPhase] = useState(false);
    const onMountUnderlayRef = useRef(onMountUnderlay);
    const onRevealReadyRef = useRef(onRevealReady);
    const onCompleteRef = useRef(onComplete);
    const hasFinishedRef = useRef(false);
    const sequenceStartedRef = useRef(false);

    useEffect(() => {
        onMountUnderlayRef.current = onMountUnderlay;
        onRevealReadyRef.current = onRevealReady;
        onCompleteRef.current = onComplete;
    }, [onMountUnderlay, onRevealReady, onComplete]);

    const finish = useCallback(() => {
        if (hasFinishedRef.current) return;
        hasFinishedRef.current = true;
        onMountUnderlayRef.current?.();
        onRevealReadyRef.current?.();
        window.requestAnimationFrame(() => {
            setIsFadingOut(true);
        });
        window.setTimeout(() => {
            setIsVisible(false);
            onCompleteRef.current?.();
        }, 850);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return undefined;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            if (!hasFinishedRef.current) {
                hasFinishedRef.current = true;
                onMountUnderlayRef.current?.();
                onRevealReadyRef.current?.();
                setIsVisible(false);
                onCompleteRef.current?.();
            }
            return undefined;
        }

        let cancelled = false;
        let montageTimer = null;
        let splitTimer = null;
        let underlayMountTimer = null;
        let revealUnderlayTimer = null;
        let finishTimer = null;

        const startSequence = () => {
            if (cancelled || sequenceStartedRef.current) return;
            sequenceStartedRef.current = true;

            // Double RAF guarantees clean compositor frame before letter 0 begins gliding
            window.requestAnimationFrame(() => {
                if (cancelled) return;
                setIsFontReady(true);

                // Keep network/main thread completely free during 0.0s->3.35s (I -> n -> d -> i -> c -> a)
                montageTimer = window.setTimeout(() => {
                    if (!cancelled) setShouldMountMontage(true);
                }, 3350);

                splitTimer = window.setTimeout(() => {
                    if (!cancelled) setIsSplitPhase(true);
                }, 3800);

                // Mount underlying main UI silently after letter reveal completes
                underlayMountTimer = window.setTimeout(() => {
                    if (!cancelled) onMountUnderlayRef.current?.();
                }, 4300);

                revealUnderlayTimer = window.setTimeout(() => {
                    if (!cancelled) onRevealReadyRef.current?.();
                }, 6900);

                finishTimer = window.setTimeout(finish, 7150);
            });
        };

        // Specifically load Unbounded 800 first so glyph metrics never jump between 'I' and 'n'
        const fontTimeout = window.setTimeout(startSequence, 700);
        if (document.fonts && typeof document.fonts.load === "function") {
            document.fonts
                .load('800 48px "Unbounded"')
                .then(() => {
                    window.clearTimeout(fontTimeout);
                    startSequence();
                })
                .catch(() => {
                    window.clearTimeout(fontTimeout);
                    startSequence();
                });
        } else {
            window.clearTimeout(fontTimeout);
            startSequence();
        }

        return () => {
            cancelled = true;
            window.clearTimeout(fontTimeout);
            if (montageTimer) window.clearTimeout(montageTimer);
            if (splitTimer) window.clearTimeout(splitTimer);
            if (underlayMountTimer) window.clearTimeout(underlayMountTimer);
            if (revealUnderlayTimer) window.clearTimeout(revealUnderlayTimer);
            if (finishTimer) window.clearTimeout(finishTimer);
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
                {/* Mount montage tiles ONLY after Phase 1 letter-by-letter animation finishes (0 lag on I->n) */}
                {shouldMountMontage && (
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
                )}

                {isFontReady && (!isSplitPhase ? (
                    <IndicaWordmark
                        className="indica-splash-split-word splash-word-full"
                        sequential
                    />
                ) : (
                    <>
                        <IndicaWordmark
                            className="indica-splash-split-word splash-word-top"
                            decorative
                            withContrastOverlay
                        />
                        <IndicaWordmark
                            className="indica-splash-split-word splash-word-bottom"
                            decorative
                            withContrastOverlay
                        />
                        <div className="indica-splash-chat-card is-active">
                            <p className="indica-splash-chat-tagline">Your voice feels at home here.</p>
                        </div>
                    </>
                ))}
            </div>
        </div>
    );
}
