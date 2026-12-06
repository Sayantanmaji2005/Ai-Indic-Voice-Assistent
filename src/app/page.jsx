"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Mic, Radio } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { SearchWorkspace } from "@/components/search-workspace";
import { IndicaLandingPage } from "@/components/indica-landing-page";
import { IndicaSplashLoader } from "@/components/indica-splash-loader";
import { IndicaLiveAssistant } from "@/components/indica-live-assistant";
import { useWakeWord } from "@/hooks/use-wake-word";

export default function HomePage() {
    const { isAuthenticated, isInitialized, openAuthModal } = useAuth();
    const [initialLaunchQuery, setInitialLaunchQuery] = useState(undefined);
    const [initialLaunchLang, setInitialLaunchLang] = useState(undefined);
    const [initialLivePrompt, setInitialLivePrompt] = useState("");
    const [resumedLiveSessionId, setResumedLiveSessionId] = useState(null);
    const [showSplash, setShowSplash] = useState(true);
    const [splashKey, setSplashKey] = useState(0);
    const [currentView, setCurrentView] = useState("workspace");
    const [isLiveOpen, setIsLiveOpen] = useState(false);
    const [isWorkspaceMicActive, setIsWorkspaceMicActive] = useState(false);
    const prevAuthRef = useRef(null);

    // Trigger the 7-second Indica splash sequence on Login and Logout
    useEffect(() => {
        if (!isInitialized) return;
        if (prevAuthRef.current !== null && prevAuthRef.current !== isAuthenticated) {
            setSplashKey((k) => k + 1);
            setShowSplash(true);
            if (!isAuthenticated) {
                setCurrentView("landing");
            } else {
                setCurrentView("workspace");
            }
        }
        prevAuthRef.current = isAuthenticated;
    }, [isAuthenticated, isInitialized]);

    // Global "Hey Indica" / "Hay Indica" wake-word activation (with optional trailing command)
    const handleWakeWordTrigger = useCallback((transcript, trailingCommand = "") => {
        console.log("Wake word triggered:", transcript, "Trailing:", trailingCommand);
        setInitialLivePrompt(trailingCommand || "");
        setIsLiveOpen(true);
    }, []);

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
        setInitialLivePrompt("");
        setResumedLiveSessionId(null);
        setIsLiveOpen(true);
    }, []);

    const handleCloseLiveAssistant = useCallback(() => {
        setIsLiveOpen(false);
        setInitialLivePrompt("");
    }, []);

    const handleEndCallToChat = useCallback((sessionId) => {
        setIsLiveOpen(false);
        setInitialLivePrompt("");
        if (isAuthenticated) {
            setCurrentView("workspace");
            if (sessionId) {
                setResumedLiveSessionId(sessionId);
            }
        }
    }, [isAuthenticated]);

    // If user is NOT authenticated with Google, clicking any app launch prompt opens Google Sign-In
    const handleLaunchApp = useCallback((query, language) => {
        if (!isAuthenticated) {
            openAuthModal();
            return;
        }
        setInitialLaunchQuery(query);
        setInitialLaunchLang(language);
        setCurrentView("workspace");
    }, [isAuthenticated, openAuthModal]);

    const handleOpenInWorkspace = useCallback((query, language) => {
        setIsLiveOpen(false);
        setInitialLivePrompt("");
        if (!isAuthenticated) {
            openAuthModal();
            return;
        }
        setInitialLaunchQuery(query);
        setInitialLaunchLang(language);
        setCurrentView("workspace");
    }, [isAuthenticated, openAuthModal]);

    const handleSplashComplete = useCallback(() => {
        setShowSplash(false);
    }, []);

    const handleReturnHome = useCallback(() => {
        setInitialLaunchQuery(undefined);
        setInitialLaunchLang(undefined);
        setCurrentView("landing");
    }, []);

    const isWorkspaceView = isInitialized && isAuthenticated && currentView === "workspace";

    return (
        <>
            {/* Global 7-second Splash Loader on page refresh, login, and logout */}
            {showSplash && <IndicaSplashLoader key={splashKey} onComplete={handleSplashComplete} />}

            {/* Live Voice Assistant Fullscreen Overlay */}
            {isLiveOpen && (
                <IndicaLiveAssistant
                    isOpen={isLiveOpen}
                    onClose={handleCloseLiveAssistant}
                    onReturnToChat={handleEndCallToChat}
                    initialLanguage={initialLaunchLang || "auto"}
                    initialPrompt={initialLivePrompt}
                    onOpenInWorkspace={handleOpenInWorkspace}
                />
            )}

            {/* 1. Authenticated users in workspace view go straight to SearchWorkspace */}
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
                /* 2. Unauthenticated landing page OR user clicked Home */
                <IndicaLandingPage
                    onLaunchApp={handleLaunchApp}
                    onLaunchLiveAssistant={handleLaunchLiveAssistant}
                />
            )}

            {/* Single Unified Floating Voice Assistant Launcher + Hay Indica Wake Toggle */}
            {!isLiveOpen && (
                <FloatingVoiceLauncher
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
            )}
        </>
    );
}

function FloatingVoiceLauncher({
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
        <div className="aesthetic-floating-corner-launcher">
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
                        ? "Say 'Hay Indica' anytime or click to talk"
                        : "Click to talk to Indica Voice Assistant"
                }
            >
                <div className="floating-mic-circle">
                    <Mic size={15} />
                    <span className={`mic-pulse-ring ${isListening ? "active" : ""}`} />
                </div>
                <div className="floating-launcher-content">
                    <span className="launcher-text">
                        {isTriggered ? "Launching Indica..." : "Talk to Indica"}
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
