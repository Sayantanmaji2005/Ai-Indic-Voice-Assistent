"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Mic, Radio } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { SearchWorkspace } from "@/components/search-workspace";
import { IndicaLandingPage } from "@/components/indica-landing-page";
import { IndicaSplashLoader } from "@/components/indica-splash-loader";
import { IndicaLiveAssistant } from "@/components/indica-live-assistant";
import { useWakeWord } from "@/hooks/use-wake-word";
import { playLiveSessionStartSound, playLiveSessionEndSound } from "@/lib/audio-cues";
import { clearLiveSessionSnapshot, loadLiveSessionSnapshot } from "@/lib/live-session-store";

export default function HomePage() {
    const { isAuthenticated, isInitialized, openAuthModal } = useAuth();
    const [initialLaunchQuery, setInitialLaunchQuery] = useState(undefined);
    const [initialLaunchLang, setInitialLaunchLang] = useState(undefined);
    const [initialLivePrompt, setInitialLivePrompt] = useState("");
    const [resumedLiveSessionId, setResumedLiveSessionId] = useState(null);
    const [showSplash, setShowSplash] = useState(true);
    const [splashUnderlayMounted, setSplashUnderlayMounted] = useState(false);
    const [splashUnderlayReady, setSplashUnderlayReady] = useState(false);
    const [splashKey, setSplashKey] = useState(0);
    const [currentView, setCurrentView] = useState("workspace");
    const [viewTransition, setViewTransition] = useState("idle");
    const [isLiveOpen, setIsLiveOpen] = useState(false);
    const [liveStagePhase, setLiveStagePhase] = useState("closed"); // 'closed' | 'opening' | 'open' | 'closing'
    const [isWorkspaceMicActive, setIsWorkspaceMicActive] = useState(false);
    const prevAuthRef = useRef(null);
    const viewTimerRef = useRef(null);
    const viewSettleTimerRef = useRef(null);
    const liveTimerRef = useRef(null);

    const clearViewTimers = useCallback(() => {
        if (viewTimerRef.current) {
            clearTimeout(viewTimerRef.current);
            viewTimerRef.current = null;
        }
        if (viewSettleTimerRef.current) {
            clearTimeout(viewSettleTimerRef.current);
            viewSettleTimerRef.current = null;
        }
    }, []);

    const clearLiveTimers = useCallback(() => {
        if (liveTimerRef.current) {
            clearTimeout(liveTimerRef.current);
            liveTimerRef.current = null;
        }
    }, []);

    useEffect(() => {
        const activeSnapshot = loadLiveSessionSnapshot();
        if (activeSnapshot?.isActive) {
            clearViewTimers();
            clearLiveTimers();
            setSplashUnderlayMounted(true);
            setSplashUnderlayReady(true);
            setShowSplash(false);
            setIsLiveOpen(true);
            setLiveStagePhase("open");
        }
    }, [clearViewTimers, clearLiveTimers]);

    useEffect(() => {
        return () => {
            clearViewTimers();
            clearLiveTimers();
        };
    }, [clearViewTimers, clearLiveTimers]);

    const switchViewSmoothly = useCallback((targetView, beforeSwap) => {
        clearViewTimers();
        if (currentView === targetView) {
            if (beforeSwap) beforeSwap();
            return;
        }
        const exitPhase = targetView === "workspace" ? "to-workspace-exit" : "to-landing-exit";
        const enterPhase = targetView === "workspace" ? "to-workspace-enter" : "to-landing-enter";
        setViewTransition(exitPhase);

        viewTimerRef.current = setTimeout(() => {
            if (beforeSwap) beforeSwap();
            setCurrentView(targetView);
            if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "instant" });
            }
            setViewTransition(enterPhase);

            viewSettleTimerRef.current = setTimeout(() => {
                setViewTransition("idle");
            }, 420);
        }, 230);
    }, [clearViewTimers, currentView]);

    // Trigger the 7-second Indica splash sequence on Login and Logout
    useEffect(() => {
        if (!isInitialized) return;
        if (prevAuthRef.current !== null && prevAuthRef.current !== isAuthenticated) {
            clearViewTimers();
            setViewTransition("idle");
            setSplashUnderlayMounted(false);
            setSplashUnderlayReady(false);
            setSplashKey((k) => k + 1);
            setShowSplash(true);
            if (!isAuthenticated) {
                setCurrentView("landing");
            } else {
                setCurrentView("workspace");
            }
        }
        prevAuthRef.current = isAuthenticated;
    }, [isAuthenticated, isInitialized, clearViewTimers]);

    const openLiveWithTransition = useCallback((prompt = "", clearResumeId = false, playStartAudio = true) => {
        clearLiveTimers();
        if (playStartAudio) {
            playLiveSessionStartSound();
        }
        setInitialLivePrompt(prompt);
        if (clearResumeId) setResumedLiveSessionId(null);
        setIsLiveOpen(true);
        setLiveStagePhase("opening");
        liveTimerRef.current = setTimeout(() => {
            setLiveStagePhase("open");
        }, 460);
    }, [clearLiveTimers]);

    const closeLiveWithTransition = useCallback((afterClose) => {
        clearLiveTimers();
        playLiveSessionEndSound();
        setLiveStagePhase("closing");
        liveTimerRef.current = setTimeout(() => {
            setIsLiveOpen(false);
            setLiveStagePhase("closed");
            setInitialLivePrompt("");
            if (afterClose) afterClose();
        }, 310);
    }, [clearLiveTimers]);

    // Global "Hey Indica" / "Hay Indica" wake-word activation (with optional trailing command)
    const handleWakeWordTrigger = useCallback((transcript, trailingCommand = "") => {
        console.log("Wake word triggered:", transcript, "Trailing:", trailingCommand);
        openLiveWithTransition(trailingCommand || "", false, false);
    }, [openLiveWithTransition]);

    const {
        isListeningForWakeWord,
        wakeWordDetected,
        wakeModeSupported,
        needsTapToArm,
        permissionDenied,
        isHearingAudio,
        lastHeardSnippet,
        toggleWakeWordListener,
    } = useWakeWord({
        enabled: !isLiveOpen && !isWorkspaceMicActive, // Prevent Android/iOS single-mic hardware conflicts
        onWakeWord: handleWakeWordTrigger,
    });

    const handleLaunchLiveAssistant = useCallback(() => {
        openLiveWithTransition("", true);
    }, [openLiveWithTransition]);

    const handleCloseLiveAssistant = useCallback(() => {
        clearLiveSessionSnapshot();
        closeLiveWithTransition();
    }, [closeLiveWithTransition]);

    const handleEndCallToChat = useCallback((sessionId) => {
        clearLiveSessionSnapshot();
        closeLiveWithTransition(() => {
            if (isAuthenticated) {
                setCurrentView("workspace");
                if (sessionId) {
                    setResumedLiveSessionId(sessionId);
                }
            }
        });
    }, [closeLiveWithTransition, isAuthenticated]);

    // If user is NOT authenticated with Google, clicking any app launch prompt opens Google Sign-In
    const handleLaunchApp = useCallback((query, language) => {
        if (!isAuthenticated) {
            openAuthModal();
            return;
        }
        switchViewSmoothly("workspace", () => {
            setInitialLaunchQuery(query);
            setInitialLaunchLang(language);
        });
    }, [isAuthenticated, openAuthModal, switchViewSmoothly]);

    const handleOpenInWorkspace = useCallback((query, language) => {
        clearLiveSessionSnapshot();
        closeLiveWithTransition(() => {
            if (!isAuthenticated) {
                openAuthModal();
                return;
            }
            switchViewSmoothly("workspace", () => {
                setInitialLaunchQuery(query);
                setInitialLaunchLang(language);
            });
        });
    }, [closeLiveWithTransition, isAuthenticated, openAuthModal, switchViewSmoothly]);

    const handleSplashMountUnderlay = useCallback(() => {
        setSplashUnderlayMounted(true);
    }, []);

    const handleSplashRevealReady = useCallback(() => {
        setSplashUnderlayMounted(true);
        setSplashUnderlayReady(true);
    }, []);

    const handleSplashComplete = useCallback(() => {
        setSplashUnderlayMounted(true);
        setSplashUnderlayReady(true);
        setShowSplash(false);
    }, []);

    const handleReturnHome = useCallback(() => {
        switchViewSmoothly("landing", () => {
            setInitialLaunchQuery(undefined);
            setInitialLaunchLang(undefined);
        });
    }, [switchViewSmoothly]);

    const isWorkspaceView = isInitialized && isAuthenticated && currentView === "workspace";
    const isLiveActiveOverlay = liveStagePhase === "opening" || liveStagePhase === "open";
    const stageTransitionClass = [
        "page-stage-shell",
        isWorkspaceView ? "is-workspace-stage" : "is-landing-stage",
        viewTransition !== "idle" ? `stage-${viewTransition}` : "",
        isLiveActiveOverlay ? "stage-receded-for-live" : "",
        showSplash && !splashUnderlayReady ? "stage-under-splash" : "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <>
            {/* Global 8-second Slow-Motion Signature Splash Loader on page refresh, login, and logout */}
            {showSplash && (
                <IndicaSplashLoader
                    key={splashKey}
                    onMountUnderlay={handleSplashMountUnderlay}
                    onRevealReady={handleSplashRevealReady}
                    onComplete={handleSplashComplete}
                />
            )}

            {/* Live Voice Assistant Fullscreen Overlay */}
            {isLiveOpen && (
                <IndicaLiveAssistant
                    isOpen={isLiveOpen && liveStagePhase !== "closing"}
                    isClosing={liveStagePhase === "closing"}
                    onClose={handleCloseLiveAssistant}
                    onReturnToChat={handleEndCallToChat}
                    initialLanguage={initialLaunchLang || "auto"}
                    initialPrompt={initialLivePrompt}
                    onOpenInWorkspace={handleOpenInWorkspace}
                />
            )}

            {/* Choreographed Spatial Page Stage (mounted silently after Phase 1 letter animation so I->n never lags) */}
            {(!showSplash || splashUnderlayMounted) && (
                <div className={stageTransitionClass}>
                {isWorkspaceView ? (
                    <SearchWorkspace
                        initialQuery={initialLaunchQuery}
                        initialLanguage={initialLaunchLang}
                        initialSessionId={resumedLiveSessionId}
                        onReturnHome={handleReturnHome}
                        onLaunchLiveAssistant={handleLaunchLiveAssistant}
                        onMicStateChange={setIsWorkspaceMicActive}
                        wakeSupported={wakeModeSupported}
                        isWakeListening={isListeningForWakeWord}
                        wakeNeedsTapToArm={needsTapToArm}
                        wakePermissionDenied={permissionDenied}
                        wakeHearingAudio={isHearingAudio}
                        onToggleWake={toggleWakeWordListener}
                    />
                ) : (
                    <IndicaLandingPage
                        onLaunchApp={handleLaunchApp}
                        onLaunchLiveAssistant={handleLaunchLiveAssistant}
                    />
                )}
            </div>
            )}

            {/* Single Unified Floating Live with Indica Launcher + Hay Indica Wake Toggle */}
            <FloatingVoiceLauncher
                isHidden={isLiveActiveOverlay || viewTransition === "to-workspace-exit" || viewTransition === "to-landing-exit"}
                isListening={isListeningForWakeWord}
                isTriggered={wakeWordDetected}
                wakeSupported={wakeModeSupported && !isWorkspaceView}
                needsTapToArm={needsTapToArm}
                permissionDenied={permissionDenied}
                isHearingAudio={isHearingAudio}
                lastHeardSnippet={lastHeardSnippet}
                onToggleWake={toggleWakeWordListener}
                onLaunch={handleLaunchLiveAssistant}
            />
        </>
    );
}

function FloatingVoiceLauncher({
    isHidden,
    isListening,
    isTriggered,
    wakeSupported,
    needsTapToArm,
    permissionDenied,
    isHearingAudio,
    lastHeardSnippet,
    onToggleWake,
    onLaunch,
}) {
    return (
        <div className={`aesthetic-floating-corner-launcher ${isHidden ? "is-receded" : ""}`}>
            {lastHeardSnippet && (
                <div className="floating-heard-toast" role="status">
                    Heard: &ldquo;{lastHeardSnippet}&rdquo;
                </div>
            )}

            {wakeSupported && (
                <button
                    type="button"
                    className={`floating-wake-arm-btn ${isListening ? "armed" : ""} ${permissionDenied ? "denied" : ""} ${isHearingAudio ? "hearing" : ""}`}
                    onClick={onToggleWake}
                    title={
                        permissionDenied
                            ? "Microphone blocked in browser settings — allow mic & click here"
                            : isListening
                            ? "Hands-free 'Hay Indica' wake-up is ON (Click to pause)"
                            : "Tap to enable hands-free 'Hay Indica' voice wake-up"
                    }
                    aria-label="Toggle Hay Indica hands-free wake word"
                >
                    <Radio size={13} className={isListening ? "wake-radio-pulse" : ""} />
                    <span>
                        {permissionDenied
                            ? "Allow Mic"
                            : isListening
                            ? isHearingAudio
                                ? "Hearing..."
                                : "Hay Indica ON"
                            : needsTapToArm
                            ? "Enable Hay Indica"
                            : "Hay Indica OFF"}
                    </span>
                </button>
            )}

            <button
                type="button"
                className={`floating-launcher-btn ${isTriggered ? "is-triggered" : ""}`}
                onClick={onLaunch}
                title={
                    isListening
                        ? "Say 'Hay Indica' anytime or click to open Live with Indica"
                        : "Click to start Live with Indica"
                }
            >
                <div className="floating-mic-circle">
                    <Mic size={15} />
                    <span className={`mic-pulse-ring ${isListening ? "active" : ""}`} />
                </div>
                <div className="floating-launcher-content">
                    <span className="launcher-text">
                        {isTriggered ? "Launching Live..." : "Live with Indica"}
                    </span>
                    <span className="launcher-wake-hint">
                        <span className={`wake-hint-dot ${isListening ? "online" : "ready"}`} />
                        {isTriggered
                            ? "Wake word detected"
                            : isListening
                            ? "Say 'Hay Indica'"
                            : "Tap to speak"}
                    </span>
                </div>
            </button>
        </div>
    );
}
