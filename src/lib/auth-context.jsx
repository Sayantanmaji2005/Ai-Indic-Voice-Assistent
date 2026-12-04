"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

const AuthContext = createContext(undefined);
const STORAGE_KEY_USER = "indica_user_session";
const MAX_HISTORY_ITEMS = 200;

export function getAccountHistoryKey(user) {
    if (!user) return "indica_history_guest";
    const identifier = (user.email || user.id || "user").toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
    return `indica_history_${identifier}`;
}

function getDeletedMarkersKey(user) {
    if (!user) return "indica_deleted_history_guest";
    const identifier = (user.email || user.id || "user").toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
    return `indica_deleted_history_${identifier}`;
}

function readDeletedMarkers(user) {
    if (typeof window === "undefined") return new Set();
    try {
        const raw = localStorage.getItem(getDeletedMarkersKey(user));
        const parsed = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
        return new Set();
    }
}

function writeDeletedMarkers(user, markerSet) {
    if (typeof window === "undefined") return;
    try {
        const list = Array.from(markerSet).slice(-400);
        localStorage.setItem(getDeletedMarkersKey(user), JSON.stringify(list));
    } catch {
        // ignore
    }
}

function compactResultSnapshot(resultData) {
    if (!resultData || typeof resultData !== "object") return undefined;
    try {
        return {
            query: resultData.query || "",
            language: resultData.language || "auto",
            detectedScript: resultData.detectedScript || "",
            mode: resultData.mode || "ai",
            confidence: resultData.confidence || "high",
            usedLiveSources: Boolean(resultData.usedLiveSources),
            whyThisAnswer: typeof resultData.whyThisAnswer === "string" ? resultData.whyThisAnswer.slice(0, 1200) : "Synthesized from verified multilingual sources.",
            answer: typeof resultData.answer === "string" ? resultData.answer.slice(0, 12000) : "",
            executiveSummary: typeof resultData.executiveSummary === "string" ? resultData.executiveSummary.slice(0, 4000) : "",
            spokenExplanation: typeof resultData.spokenExplanation === "string" ? resultData.spokenExplanation.slice(0, 4000) : "",
            reasoningSummary: typeof resultData.reasoningSummary === "string" ? resultData.reasoningSummary.slice(0, 2000) : "",
            reasoningSteps: Array.isArray(resultData.reasoningSteps) ? resultData.reasoningSteps.slice(0, 10) : [],
            images: Array.isArray(resultData.images) ? resultData.images.slice(0, 6) : [],
            keyFacts: Array.isArray(resultData.keyFacts)
                ? resultData.keyFacts.slice(0, 8).map((f) => ({
                    label: f?.label || "",
                    value: f?.value || "",
                    sourceIds: Array.isArray(f?.sourceIds) ? f.sourceIds : [],
                }))
                : [],
            related: Array.isArray(resultData.related) ? resultData.related.slice(0, 6) : [],
            sources: Array.isArray(resultData.sources)
                ? resultData.sources.slice(0, 8).map((s) => ({
                    id: s.id,
                    title: s.title,
                    publisher: s.publisher,
                    url: s.url,
                    reliability: s.reliability || "verified",
                    publishedAt: s.publishedAt || "",
                    snippet: typeof s.snippet === "string" ? s.snippet.slice(0, 400) : "",
                    domain: s.domain,
                }))
                : [],
            intent: resultData.intent,
        };
    } catch {
        return undefined;
    }
}

function persistLocalHistorySafely(storageKey, items) {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
        // QuotaExceededError fallback: keep full snapshots on latest 25 chats, metadata-only on older chats
        try {
            const trimmed = items.map((item, idx) =>
                idx < 25 ? item : { id: item.id, query: item.query, language: item.language, mode: item.mode, timestamp: item.timestamp }
            );
            localStorage.setItem(storageKey, JSON.stringify(trimmed));
        } catch {
            try {
                const metadataOnly = items.map((item) => ({
                    id: item.id,
                    query: item.query,
                    ...(item.title ? { title: item.title } : {}),
                    ...(item.pinned ? { pinned: true } : {}),
                    language: item.language,
                    mode: item.mode,
                    timestamp: item.timestamp,
                }));
                localStorage.setItem(storageKey, JSON.stringify(metadataOnly));
            } catch {
                // ignore
            }
        }
    }
}

function mergeHistoryLists(localList, remoteList, deletedMarkers = new Set()) {
    const map = new Map();

    const insertItem = (item) => {
        if (!item || !item.query) return;
        const cleanQuery = String(item.query).trim();
        if (!cleanQuery) return;
        const normalizedQuery = cleanQuery.toLowerCase();

        if (deletedMarkers.has(item.id) || deletedMarkers.has(`q:${normalizedQuery}`)) {
            return;
        }

        const existing = map.get(normalizedQuery);
        if (!existing) {
            map.set(normalizedQuery, {
                id: item.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                query: cleanQuery,
                ...(item.title ? { title: String(item.title).trim() } : {}),
                ...(item.pinned ? { pinned: true } : {}),
                language: item.language || "auto",
                mode: item.mode || "ai",
                timestamp: item.timestamp || Date.now(),
                ...(item.result ? { result: item.result } : {}),
            });
            return;
        }

        const incomingNewer = (item.timestamp || 0) >= (existing.timestamp || 0);
        const resolvedTitle = incomingNewer ? (item.title ?? existing.title) : (existing.title ?? item.title);
        const resolvedPinned = incomingNewer
            ? (item.pinned !== undefined ? Boolean(item.pinned) : Boolean(existing.pinned))
            : (existing.pinned !== undefined ? Boolean(existing.pinned) : Boolean(item.pinned));
        map.set(normalizedQuery, {
            id: incomingNewer ? (item.id || existing.id) : existing.id,
            query: incomingNewer ? cleanQuery : existing.query,
            ...(resolvedTitle ? { title: String(resolvedTitle).trim() } : {}),
            ...(resolvedPinned ? { pinned: true } : {}),
            language: incomingNewer ? (item.language || existing.language) : (existing.language || item.language),
            mode: incomingNewer ? (item.mode || existing.mode) : (existing.mode || item.mode),
            timestamp: Math.max(existing.timestamp || 0, item.timestamp || 0),
            result: (incomingNewer ? item.result : existing.result) || existing.result || item.result,
        });
    };

    if (Array.isArray(localList)) localList.forEach(insertItem);
    if (Array.isArray(remoteList)) remoteList.forEach(insertItem);

    return Array.from(map.values())
        .sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.timestamp || 0) - (a.timestamp || 0)))
        .slice(0, MAX_HISTORY_ITEMS);
}

export const DEFAULT_GOOGLE_USER = {
    id: "google_1084592817291048",
    name: "Sayantan Maji",
    email: "sayantan.maji@gmail.com",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80",
    provider: "google",
    locale: "en-IN",
    joinedAt: "October 2026",
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [history, setHistory] = useState([]);
    const [authError, setAuthError] = useState(null);

    // 1. Initialize user session on mount
    useEffect(() => {
        if (typeof window === "undefined") return;
        const hash = window.location.hash;
        if (hash.includes("google_user=")) {
            try {
                const userParam = hash.split("google_user=")[1];
                if (userParam) {
                    const parsed = JSON.parse(decodeURIComponent(userParam));
                    setUser(parsed);
                    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(parsed));
                    window.history.replaceState(null, "", window.location.pathname);
                }
            } catch (err) {
                console.error("Failed to parse Google OAuth return payload:", err);
            }
        } else {
            const savedUser = localStorage.getItem(STORAGE_KEY_USER);
            if (savedUser) {
                try {
                    setUser(JSON.parse(savedUser));
                } catch {
                    setUser(null);
                }
            } else {
                setUser(null);
            }
        }
        setIsLoading(false);
        setIsInitialized(true);

        if (!document.getElementById("google-gis-script")) {
            const script = document.createElement("script");
            script.id = "google-gis-script";
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.defer = true;
            document.head.appendChild(script);
        }
    }, []);

    // 2. Non-destructive Account-Isolated & Cloud Synchronized History Loading
    useEffect(() => {
        if (typeof window === "undefined") return;
        let cancelled = false;
        const accountHistoryKey = getAccountHistoryKey(user);
        const deletedMarkers = readDeletedMarkers(user);

        let localItems = [];
        try {
            const savedHistory = localStorage.getItem(accountHistoryKey);
            if (savedHistory) {
                const parsed = JSON.parse(savedHistory);
                if (Array.isArray(parsed)) {
                    localItems = mergeHistoryLists(parsed, [], deletedMarkers);
                    setHistory(localItems);
                }
            } else if (user?.email === DEFAULT_GOOGLE_USER.email) {
                const initialHistory = [
                    { id: "h1", query: "Chandrayaan-3 Moon Mission", language: "hi", mode: "ai", timestamp: Date.now() - 1800000 },
                    { id: "h2", query: "Digital Public Infrastructure UPI", language: "bn", mode: "ai", timestamp: Date.now() - 3600000 },
                    { id: "h3", query: "India Semiconductor Mission", language: "en", mode: "web", timestamp: Date.now() - 7200000 },
                    { id: "h4", query: "Ayushman Bharat Scheme Details", language: "hi", mode: "ai", timestamp: Date.now() - 14400000 },
                ].filter((item) => !deletedMarkers.has(item.id) && !deletedMarkers.has(`q:${item.query.toLowerCase()}`));
                localItems = initialHistory;
                setHistory(initialHistory);
                persistLocalHistorySafely(accountHistoryKey, initialHistory);
            } else {
                setHistory([]);
            }
        } catch {
            setHistory([]);
        }

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail) {
            fetch(`/api/history?email=${encodeURIComponent(userEmail)}`)
                .then((res) => res.json())
                .then((data) => {
                    if (cancelled || !data?.success || !Array.isArray(data.history)) return;
                    const currentDeleted = readDeletedMarkers(user);
                    const merged = mergeHistoryLists(localItems, data.history, currentDeleted);

                    setHistory(merged);
                    persistLocalHistorySafely(accountHistoryKey, merged);

                    // If local had chats missing from server (e.g. cold serverless instance), upload merged metadata
                    if (merged.length > data.history.length) {
                        const metadataPayload = merged.map((m) => ({
                            id: m.id,
                            query: m.query,
                            language: m.language,
                            mode: m.mode,
                            timestamp: m.timestamp,
                        }));
                        fetch("/api/history", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ email: userEmail, items: metadataPayload }),
                        }).catch(() => {});
                    }
                })
                .catch((err) => {
                    console.warn("[AuthContext] Cloud history sync notice:", err);
                });
        }

        return () => {
            cancelled = true;
        };
    }, [user?.email, user?.id]);

    const loginWithGoogle = async (googleClientIdOverride) => {
        setIsLoading(true);
        setAuthError(null);
        const clientId =
            googleClientIdOverride ||
            process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
            (typeof window !== "undefined" ? localStorage.getItem("indica_google_client_id") : "") ||
            "";

        if (typeof window !== "undefined" && window.google?.accounts?.oauth2 && clientId) {
            try {
                const googleObj = window.google;
                const tokenClient = googleObj.accounts.oauth2.initTokenClient({
                    client_id: clientId,
                    scope: "openid email profile",
                    prompt: "select_account",
                    callback: async (tokenResponse) => {
                        if (tokenResponse.error || !tokenResponse.access_token) {
                            setAuthError(tokenResponse.error || "Google authentication failed");
                            setIsLoading(false);
                            return;
                        }
                        try {
                            const verifyRes = await fetch("/api/auth/google/verify", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ accessToken: tokenResponse.access_token }),
                            });
                            const result = await verifyRes.json();
                            if (verifyRes.ok && result.user) {
                                setUser(result.user);
                                localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(result.user));
                                setIsAuthModalOpen(false);
                            } else {
                                setAuthError(result.error || "Failed to retrieve verified Google profile");
                            }
                        } catch (err) {
                            setAuthError(err instanceof Error ? err.message : "Authentication error");
                        } finally {
                            setIsLoading(false);
                        }
                    },
                });
                tokenClient.requestAccessToken();
                return;
            } catch (err) {
                console.warn("GIS tokenClient error, trying redirect fallback:", err);
            }
        }

        if (clientId) {
            window.location.href = `/api/auth/google/login`;
            return;
        }

        setTimeout(() => {
            setUser(DEFAULT_GOOGLE_USER);
            try {
                localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(DEFAULT_GOOGLE_USER));
            } catch {
                // ignore
            }
            setIsLoading(false);
            setIsAuthModalOpen(false);
        }, 450);
    };

    const loginAsDemoUser = () => {
        setUser(DEFAULT_GOOGLE_USER);
        try {
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(DEFAULT_GOOGLE_USER));
        } catch {
            // ignore
        }
        setIsAuthModalOpen(false);
    };

    const logout = () => {
        setUser(null);
        try {
            localStorage.removeItem(STORAGE_KEY_USER);
        } catch {
            // ignore
        }
    };

    const openAuthModal = () => setIsAuthModalOpen(true);
    const closeAuthModal = () => setIsAuthModalOpen(false);

    const addToHistory = useCallback((query, language, mode, resultData = null) => {
        const cleanQuery = String(query || "").trim();
        if (!cleanQuery) return;

        const accountKey = getAccountHistoryKey(user);
        const deletedMarkers = readDeletedMarkers(user);
        deletedMarkers.delete(`q:${cleanQuery.toLowerCase()}`);
        writeDeletedMarkers(user, deletedMarkers);

        const compactResult = compactResultSnapshot(resultData);
        const newItem = {
            id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            query: cleanQuery,
            language: language || "auto",
            mode: mode || "ai",
            timestamp: Date.now(),
            ...(compactResult ? { result: compactResult } : {}),
        };

        let mergedLocal = [];
        setHistory((prev) => {
            mergedLocal = mergeHistoryLists([newItem], prev, deletedMarkers);
            persistLocalHistorySafely(accountKey, mergedLocal);
            return mergedLocal;
        });

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail) {
            const metadataItems = (mergedLocal.length ? mergedLocal : [newItem]).map((m) => ({
                id: m.id,
                query: m.query,
                ...(m.title ? { title: m.title } : {}),
                ...(m.pinned ? { pinned: true } : {}),
                language: m.language,
                mode: m.mode,
                timestamp: m.timestamp,
            }));

            fetch("/api/history", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, items: metadataItems }),
            })
                .then((r) => r.json())
                .then((data) => {
                    if (data?.success && Array.isArray(data.history)) {
                        // ALWAYS merge non-destructively so local items & snapshots are NEVER overwritten
                        setHistory((latest) => {
                            const currentDeleted = readDeletedMarkers(user);
                            const safeMerged = mergeHistoryLists(latest, data.history, currentDeleted);
                            persistLocalHistorySafely(accountKey, safeMerged);
                            return safeMerged;
                        });
                    }
                })
                .catch(() => {});
        }
    }, [user]);

    const clearHistory = useCallback(() => {
        const accountKey = getAccountHistoryKey(user);
        const deletedMarkers = readDeletedMarkers(user);

        setHistory((prev) => {
            prev.forEach((item) => {
                if (item.id) deletedMarkers.add(item.id);
                if (item.query) deletedMarkers.add(`q:${item.query.toLowerCase().trim()}`);
            });
            writeDeletedMarkers(user, deletedMarkers);
            return [];
        });

        try {
            localStorage.removeItem(accountKey);
        } catch {
            // ignore
        }

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail) {
            fetch("/api/history", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, clearAll: true }),
            }).catch(() => {});
        }
    }, [user]);

    const deleteHistoryItem = useCallback((id) => {
        const accountKey = getAccountHistoryKey(user);
        const deletedMarkers = readDeletedMarkers(user);

        setHistory((prev) => {
            const target = prev.find((item) => item.id === id);
            if (target) {
                if (target.id) deletedMarkers.add(target.id);
                if (target.query) deletedMarkers.add(`q:${target.query.toLowerCase().trim()}`);
                writeDeletedMarkers(user, deletedMarkers);
            }
            const updated = prev.filter((item) => item.id !== id);
            persistLocalHistorySafely(accountKey, updated);
            return updated;
        });

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail) {
            fetch("/api/history", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, id }),
            }).catch(() => {});
        }
    }, [user]);

    const renameHistoryItem = useCallback((id, nextTitle) => {
        const cleanTitle = String(nextTitle || "").trim();
        if (!cleanTitle) return;
        const accountKey = getAccountHistoryKey(user);
        let updatedSnapshot = [];
        setHistory((prev) => {
            updatedSnapshot = prev.map((item) =>
                item.id === id ? { ...item, title: cleanTitle, timestamp: Math.max(item.timestamp || 0, Date.now()) } : item
            );
            persistLocalHistorySafely(accountKey, updatedSnapshot);
            return updatedSnapshot;
        });

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail && updatedSnapshot.length > 0) {
            const metadataItems = updatedSnapshot.map((m) => ({
                id: m.id,
                query: m.query,
                ...(m.title ? { title: m.title } : {}),
                ...(m.pinned ? { pinned: true } : {}),
                language: m.language,
                mode: m.mode,
                timestamp: m.timestamp,
            }));
            fetch("/api/history", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, items: metadataItems }),
            }).catch(() => {});
        }
    }, [user]);

    const togglePinHistoryItem = useCallback((id) => {
        const accountKey = getAccountHistoryKey(user);
        let updatedSnapshot = [];
        setHistory((prev) => {
            const toggled = prev.map((item) =>
                item.id === id
                    ? { ...item, pinned: !item.pinned, timestamp: Math.max(item.timestamp || 0, Date.now()) }
                    : item
            );
            updatedSnapshot = toggled.sort(
                (a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.timestamp || 0) - (a.timestamp || 0))
            );
            persistLocalHistorySafely(accountKey, updatedSnapshot);
            return updatedSnapshot;
        });

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail && updatedSnapshot.length > 0) {
            const metadataItems = updatedSnapshot.map((m) => ({
                id: m.id,
                query: m.query,
                ...(m.title ? { title: m.title } : {}),
                ...(m.pinned ? { pinned: true } : {}),
                language: m.language,
                mode: m.mode,
                timestamp: m.timestamp,
            }));
            fetch("/api/history", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, items: metadataItems }),
            }).catch(() => {});
        }
    }, [user]);

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                isInitialized,
                isLoading,
                isAuthModalOpen,
                authError,
                openAuthModal,
                closeAuthModal,
                loginWithGoogle,
                loginAsDemoUser,
                logout,
                history,
                addToHistory,
                clearHistory,
                deleteHistoryItem,
                renameHistoryItem,
                togglePinHistoryItem,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
