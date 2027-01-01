"use client";
import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { getBirthdayContext, mergeMemoryNotes } from "@/lib/live-brain";

const AuthContext = createContext(undefined);
const STORAGE_KEY_USER = "indica_user_session";
const MAX_HISTORY_ITEMS = 200;

export function getAccountHistoryKey(user) {
    if (!user) return "indica_history_guest";
    const identifier = (user.email || user.id || "user").toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
    return `indica_history_${identifier}`;
}

export function getAccountMemoryKey(user) {
    if (!user) return "indica_memory_guest";
    const identifier = (user.email || user.id || "user").toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
    return `indica_memory_${identifier}`;
}

function toNaturalTitleCase(name) {
    return String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => (w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
        .join(" ");
}

function resolveAccountDisplayName(user) {
    if (!user) return "";
    const rawName = String(user.name || "").trim();
    const lowerName = rawName.toLowerCase();
    const isGeneric = !rawName || lowerName === "google user" || lowerName === "user" || lowerName === "guest" || rawName.includes("@");
    if (!isGeneric) {
        return toNaturalTitleCase(rawName);
    }

    const email = String(user.email || "").trim();
    if (!email.includes("@")) return rawName || "";
    const localPart = email.split("@")[0];
    const parts = localPart
        .split(/[._-]+/)
        .map((p) => p.replace(/\d+$/g, "").trim())
        .filter(Boolean);
    if (!parts.length) return "";
    return parts
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
        .join(" ");
}

function extractFirstName(fullName) {
    const clean = String(fullName || "").trim();
    if (!clean) return "";
    return clean.split(/\s+/)[0];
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

function compactAttachment(att) {
    if (!att || typeof att !== "object" || !att.name) return undefined;
    const rawPreview = att.previewUrl || (typeof att.data === "string" && String(att.type || "").startsWith("image/") ? att.data : undefined);
    const safePreview = typeof rawPreview === "string" && rawPreview.length <= 120000 ? rawPreview : undefined;
    return {
        name: String(att.name).slice(0, 180),
        type: String(att.type || "application/octet-stream").slice(0, 120),
        ...(att.size ? { size: Number(att.size) } : {}),
        ...(safePreview ? { previewUrl: safePreview, data: safePreview } : {}),
    };
}

function compactDocumentTemplate(tpl) {
    if (!tpl || typeof tpl !== "object") return undefined;
    return {
        type: String(tpl.type || "general_document").slice(0, 50),
        title: String(tpl.title || "Structured Overview").slice(0, 180),
        ...(tpl.subtitle ? { subtitle: String(tpl.subtitle).slice(0, 220) } : {}),
        ...(tpl.statusBadge ? { statusBadge: String(tpl.statusBadge).slice(0, 90) } : {}),
        ...(tpl.statusTone ? { statusTone: String(tpl.statusTone).slice(0, 24) } : {}),
        highlights: Array.isArray(tpl.highlights)
            ? tpl.highlights.slice(0, 6).map((h) => ({
                label: String(h?.label || "").slice(0, 60),
                value: String(h?.value || "").slice(0, 120),
            }))
            : [],
        metrics: Array.isArray(tpl.metrics)
            ? tpl.metrics.slice(0, 18).map((m) => ({
                name: String(m?.name || "").slice(0, 90),
                value: String(m?.value || "").slice(0, 90),
                reference: String(m?.reference || "").slice(0, 90),
                status: String(m?.status || "info").slice(0, 20),
            }))
            : [],
        sections: Array.isArray(tpl.sections)
            ? tpl.sections.slice(0, 6).map((s) => ({
                heading: String(s?.heading || "").slice(0, 100),
                items: Array.isArray(s?.items) ? s.items.slice(0, 8).map((i) => String(i || "").slice(0, 220)) : [],
            }))
            : [],
        recommendations: Array.isArray(tpl.recommendations)
            ? tpl.recommendations.slice(0, 6).map((r) => String(r || "").slice(0, 240))
            : [],
    };
}

function compactResultSnapshot(resultData, { omitHeavyImages = false } = {}) {
    if (!resultData || typeof resultData !== "object") return undefined;
    try {
        const compactedFile = omitHeavyImages
            ? (resultData.attachedFile?.name
                ? {
                    name: String(resultData.attachedFile.name).slice(0, 180),
                    type: String(resultData.attachedFile.type || "application/octet-stream").slice(0, 120),
                    ...(resultData.attachedFile.size ? { size: Number(resultData.attachedFile.size) } : {}),
                }
                : undefined)
            : compactAttachment(resultData.attachedFile);
        const docTemplate = compactDocumentTemplate(resultData.documentTemplate);
        const genDataUrl = !omitHeavyImages && typeof resultData.generatedImage?.dataUrl === "string" && resultData.generatedImage.dataUrl.length <= 260000
            ? resultData.generatedImage.dataUrl
            : undefined;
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
            ...(compactedFile ? { attachedFile: compactedFile } : {}),
            ...(resultData.documentCategory ? { documentCategory: resultData.documentCategory } : {}),
            ...(resultData.documentTitle ? { documentTitle: String(resultData.documentTitle).slice(0, 180) } : {}),
            ...(resultData.isGeneratedDocument ? { isGeneratedDocument: true } : {}),
            ...(docTemplate ? { documentTemplate: docTemplate } : {}),
            ...(resultData.generatedImage && (genDataUrl || resultData.generatedImage.prompt)
                ? {
                    generatedImage: {
                        ...(genDataUrl ? { dataUrl: genDataUrl } : {}),
                        prompt: String(resultData.generatedImage.prompt || "").slice(0, 300),
                        enhancedPrompt: String(resultData.generatedImage.enhancedPrompt || "").slice(0, 400),
                        provider: resultData.generatedImage.provider || "Indica AI Studio",
                        width: resultData.generatedImage.width,
                        height: resultData.generatedImage.height,
                        style: resultData.generatedImage.style,
                        aspectRatio: resultData.generatedImage.aspectRatio,
                    },
                }
                : {}),
            ...(typeof resultData.extractedOcrText === "string" && resultData.extractedOcrText.trim()
                ? { extractedOcrText: resultData.extractedOcrText.slice(0, 8000) }
                : {}),
            ...(resultData.ocrSource ? { ocrSource: resultData.ocrSource } : {}),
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

function compactMessagesForStorage(messages, { omitHeavyImages = false } = {}) {
    if (!Array.isArray(messages)) return undefined;
    const clean = messages
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .slice(-40)
        .map((m) => {
            const att = omitHeavyImages
                ? (m.attachment?.name
                    ? { name: String(m.attachment.name).slice(0, 180), type: String(m.attachment.type || "application/octet-stream").slice(0, 120), ...(m.attachment.size ? { size: Number(m.attachment.size) } : {}) }
                    : undefined)
                : compactAttachment(m.attachment);
            const resSnap = m.result ? compactResultSnapshot(m.result, { omitHeavyImages }) : undefined;
            return {
                role: m.role,
                content: m.content.slice(0, 8000),
                timestamp: m.timestamp || Date.now(),
                ...(m.language ? { language: m.language } : {}),
                ...(att ? { attachment: att } : {}),
                ...(Array.isArray(m.sources) && m.sources.length > 0
                    ? {
                        sources: m.sources.slice(0, 5).map((s) => ({
                            id: s.id,
                            title: s.title,
                            publisher: s.publisher,
                            url: s.url,
                        })),
                    }
                    : {}),
                ...(resSnap ? { result: resSnap } : {}),
            };
        });
    return clean.length > 0 ? clean : undefined;
}

function mergeTwoResultObjects(olderRes, newerRes) {
    if (!olderRes && !newerRes) return undefined;
    const a = olderRes || {};
    const b = newerRes || {};
    const mergedGenImg = (a.generatedImage || b.generatedImage)
        ? {
            ...(a.generatedImage || {}),
            ...(b.generatedImage || {}),
            ...(!(b.generatedImage?.dataUrl) && a.generatedImage?.dataUrl ? { dataUrl: a.generatedImage.dataUrl } : {}),
        }
        : undefined;
    const mergedAtt = (a.attachedFile || b.attachedFile)
        ? {
            ...(a.attachedFile || {}),
            ...(b.attachedFile || {}),
            ...(!(b.attachedFile?.previewUrl) && a.attachedFile?.previewUrl
                ? { previewUrl: a.attachedFile.previewUrl, data: a.attachedFile.previewUrl }
                : {}),
        }
        : undefined;
    return {
        ...a,
        ...b,
        ...(b.documentTemplate || a.documentTemplate ? { documentTemplate: b.documentTemplate || a.documentTemplate } : {}),
        ...(b.isGeneratedDocument || a.isGeneratedDocument ? { isGeneratedDocument: true } : {}),
        ...(mergedGenImg ? { generatedImage: mergedGenImg } : {}),
        ...(mergedAtt ? { attachedFile: mergedAtt } : {}),
    };
}

function hydrateItemMedia(item) {
    if (!item || typeof item !== "object") return item;
    const msgs = Array.isArray(item.messages) ? item.messages : undefined;
    let res = item.result;
    if (msgs && res?.generatedImage && !res.generatedImage.dataUrl) {
        const msgWithImg = [...msgs].reverse().find((m) => m?.result?.generatedImage?.dataUrl);
        if (msgWithImg) {
            res = {
                ...res,
                generatedImage: {
                    ...res.generatedImage,
                    dataUrl: msgWithImg.result.generatedImage.dataUrl,
                },
            };
        }
    }
    return {
        ...item,
        ...(res ? { result: res } : {}),
    };
}

function buildSyncMetadataList(items) {
    let imageQuota = 0;
    return (Array.isArray(items) ? items : []).map((m) => {
        const hasMsgImage = Array.isArray(m.messages) && m.messages.some((msg) => msg?.result?.generatedImage?.dataUrl || msg?.attachment?.previewUrl);
        const hasTopImage = Boolean(m.result?.generatedImage?.dataUrl);
        const keepImageData = (hasMsgImage || hasTopImage) && imageQuota < 20;
        if (keepImageData) imageQuota += 1;

        const cleanMsgs = compactMessagesForStorage(m.messages, { omitHeavyImages: !keepImageData });
        // Avoid duplicating heavy base64 image data on both m.result and m.messages[] during network sync
        const topResult = m.result
            ? compactResultSnapshot(m.result, { omitHeavyImages: !keepImageData || Boolean(hasMsgImage && cleanMsgs) })
            : undefined;
        return {
            id: m.id,
            query: m.query,
            ...(m.title ? { title: m.title } : {}),
            ...(m.type ? { type: m.type } : {}),
            pinned: Boolean(m.pinned),
            ...(cleanMsgs ? { messages: cleanMsgs } : {}),
            ...(topResult ? { result: topResult } : {}),
            language: m.language,
            mode: m.mode,
            timestamp: m.timestamp,
        };
    });
}

function persistLocalHistorySafely(storageKey, items) {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
        // QuotaExceededError fallback: keep full image previews on newest chats, preserve lightweight templates & text on all
        for (const keepCount of [20, 8, 3, 0]) {
            try {
                const trimmed = items.map((item, idx) => {
                    const omitHeavyImages = idx >= keepCount;
                    return {
                        id: item.id,
                        query: item.query,
                        ...(item.title ? { title: item.title } : {}),
                        ...(item.type ? { type: item.type } : {}),
                        pinned: Boolean(item.pinned),
                        ...(item.messages ? { messages: compactMessagesForStorage(item.messages, { omitHeavyImages }) } : {}),
                        ...(item.result ? { result: compactResultSnapshot(item.result, { omitHeavyImages: true }) } : {}),
                        language: item.language,
                        mode: item.mode,
                        timestamp: item.timestamp,
                    };
                });
                localStorage.setItem(storageKey, JSON.stringify(trimmed));
                return;
            } catch {
                // try smaller retention cap
            }
        }
    }
}

function mergeHistoryLists(localList, remoteList, deletedMarkers = new Set()) {
    const map = new Map();

    const insertItem = (rawItem) => {
        const item = hydrateItemMedia(rawItem);
        if (!item || !item.query) return;
        const cleanQuery = String(item.query).trim();
        if (!cleanQuery) return;
        const normalizedQuery = cleanQuery.toLowerCase();
        const isLive = item.type === "live" || String(item.id || "").startsWith("live_");
        const dedupeKey = isLive && item.id ? `id:${item.id}` : `q:${normalizedQuery}`;

        if (deletedMarkers.has(item.id) || (!isLive && deletedMarkers.has(`q:${normalizedQuery}`))) {
            return;
        }

        const existing = map.get(dedupeKey);
        const incomingMsgs = compactMessagesForStorage(item.messages);
        if (!existing) {
            map.set(dedupeKey, {
                id: item.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                query: cleanQuery,
                ...(item.title ? { title: String(item.title).trim() } : {}),
                ...(item.type ? { type: item.type } : {}),
                pinned: Boolean(item.pinned),
                ...(incomingMsgs ? { messages: incomingMsgs } : {}),
                language: item.language || "auto",
                mode: item.mode || "ai",
                timestamp: item.timestamp || Date.now(),
                ...(item.result ? { result: compactResultSnapshot(item.result) } : {}),
            });
            return;
        }

        const incomingNewer = (item.timestamp || 0) >= (existing.timestamp || 0);
        const resolvedTitle = incomingNewer ? (item.title ?? existing.title) : (existing.title ?? item.title);
        const resolvedPinned = incomingNewer
            ? (item.pinned !== undefined ? Boolean(item.pinned) : Boolean(existing.pinned))
            : (existing.pinned !== undefined ? Boolean(existing.pinned) : Boolean(item.pinned));
        const resolvedType = item.type || existing.type;
        const existingMsgs = existing.messages;
        const mergeMsgPair = (baseMsg, altMsg) => {
            const mergedRes = mergeTwoResultObjects(altMsg?.result, baseMsg?.result);
            const altPreview = altMsg?.attachment?.previewUrl || altMsg?.attachment?.data;
            const hasBasePreview = Boolean(baseMsg?.attachment?.previewUrl || baseMsg?.attachment?.data);
            return {
                ...baseMsg,
                ...(mergedRes ? { result: mergedRes } : {}),
                ...(altPreview && baseMsg?.attachment && !hasBasePreview
                    ? { attachment: { ...baseMsg.attachment, previewUrl: altPreview, data: altPreview } }
                    : {}),
            };
        };
        const resolvedMsgs = !existingMsgs
            ? incomingMsgs
            : !incomingMsgs
            ? existingMsgs
            : (incomingMsgs.length > existingMsgs.length
                ? incomingMsgs.map((im, idx) => mergeMsgPair(im, existingMsgs[idx]))
                : existingMsgs.map((em, idx) => mergeMsgPair(em, incomingMsgs[idx])));

        const mergedResult = incomingNewer
            ? mergeTwoResultObjects(existing.result, item.result)
            : mergeTwoResultObjects(item.result, existing.result);

        map.set(dedupeKey, hydrateItemMedia({
            id: incomingNewer ? (item.id || existing.id) : existing.id,
            query: incomingNewer ? cleanQuery : existing.query,
            ...(resolvedTitle ? { title: String(resolvedTitle).trim() } : {}),
            ...(resolvedType ? { type: resolvedType } : {}),
            pinned: Boolean(resolvedPinned),
            ...(resolvedMsgs ? { messages: resolvedMsgs } : {}),
            language: incomingNewer ? (item.language || existing.language) : (existing.language || item.language),
            mode: incomingNewer ? (item.mode || existing.mode) : (existing.mode || item.mode),
            timestamp: Math.max(existing.timestamp || 0, item.timestamp || 0),
            ...(mergedResult ? { result: mergedResult } : {}),
        }));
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
    const historyRef = useRef([]);
    const [brainNotes, setBrainNotes] = useState([]);
    const brainNotesRef = useRef([]);
    const [authError, setAuthError] = useState(null);

    useEffect(() => {
        historyRef.current = history;
    }, [history]);

    useEffect(() => {
        brainNotesRef.current = brainNotes;
    }, [brainNotes]);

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

    // 1.5 Persistent Per-Account Name & Brain Fact Memory (local + MongoDB cloud sync)
    useEffect(() => {
        if (typeof window === "undefined") return;
        let cancelled = false;
        const memKey = getAccountMemoryKey(user);
        let localNotes = [];
        try {
            const savedRaw = localStorage.getItem(memKey);
            const parsed = savedRaw ? JSON.parse(savedRaw) : null;
            localNotes = Array.isArray(parsed?.brainNotes) ? parsed.brainNotes.filter(Boolean).slice(-60) : [];
            brainNotesRef.current = localNotes;
            setBrainNotes(localNotes);
        } catch {
            brainNotesRef.current = [];
            setBrainNotes([]);
        }

        if (user?.id) {
            fetch("/api/memory")
                .then((r) => r.json())
                .then((data) => {
                    if (cancelled || !data?.success || !Array.isArray(data.brainNotes)) return;
                    const merged = mergeMemoryNotes(data.brainNotes, brainNotesRef.current || localNotes, 400);
                    brainNotesRef.current = merged;
                    setBrainNotes(merged);
                    try {
                        const resolvedName = resolveAccountDisplayName(user);
                        const firstName = extractFirstName(resolvedName);
                        localStorage.setItem(
                            memKey,
                            JSON.stringify({
                                userName: resolvedName || user?.name || "",
                                userFirstName: firstName || resolvedName || "",
                                userEmail: user?.email || "",
                                brainNotes: merged,
                                updatedAt: Date.now(),
                            })
                        );
                    } catch {
                        // ignore quota
                    }
                    if (merged.length > data.brainNotes.length) {
                        fetch("/api/memory", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ notes: merged }),
                        }).catch(() => {});
                    }
                })
                .catch(() => {});
        }

        return () => {
            cancelled = true;
        };
    }, [user?.email, user?.name, user?.id, user]);

    const saveBrainMemoryNotes = useCallback((incomingNotes = []) => {
        if (!Array.isArray(incomingNotes) || incomingNotes.length === 0) return;
        const nextNotes = mergeMemoryNotes(brainNotesRef.current || [], incomingNotes, 400);
        brainNotesRef.current = nextNotes;
        setBrainNotes(nextNotes);

        if (typeof window !== "undefined") {
            try {
                const memKey = getAccountMemoryKey(user);
                const resolvedName = resolveAccountDisplayName(user);
                const firstName = extractFirstName(resolvedName);
                const payload = {
                    userName: resolvedName || user?.name || "",
                    userFirstName: firstName || resolvedName || "",
                    userEmail: user?.email || "",
                    brainNotes: nextNotes,
                    updatedAt: Date.now(),
                };
                localStorage.setItem(memKey, JSON.stringify(payload));
            } catch {
                // ignore storage quota errors
            }
        }

        if (user?.id) {
            fetch("/api/memory", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ notes: nextNotes }),
            }).catch(() => {});
        }
    }, [user]);

    const removeBrainMemoryNote = useCallback((noteText = "") => {
        const target = String(noteText || "").trim();
        const nextNotes = target ? (brainNotesRef.current || []).filter((n) => n !== target) : [];
        brainNotesRef.current = nextNotes;
        setBrainNotes(nextNotes);

        if (typeof window !== "undefined") {
            try {
                const memKey = getAccountMemoryKey(user);
                const resolvedName = resolveAccountDisplayName(user);
                const firstName = extractFirstName(resolvedName);
                localStorage.setItem(
                    memKey,
                    JSON.stringify({
                        userName: resolvedName || user?.name || "",
                        userFirstName: firstName || resolvedName || "",
                        userEmail: user?.email || "",
                        brainNotes: nextNotes,
                        updatedAt: Date.now(),
                    })
                );
            } catch {
                // ignore
            }
        }

        if (user?.id) {
            fetch("/api/memory", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ note: target }),
            }).catch(() => {});
        }
    }, [user]);

    const userMemory = useMemo(() => {
        const birthdayContext = getBirthdayContext(brainNotes);
        if (!user) {
            return brainNotes.length > 0
                ? { userName: "", userFirstName: "", userEmail: "", brainNotes, birthdayContext }
                : null;
        }
        const resolvedName = resolveAccountDisplayName(user);
        const firstName = extractFirstName(resolvedName);
        if (!resolvedName && !user.email && brainNotes.length === 0) return null;
        return {
            userName: resolvedName || user.name || "",
            userFirstName: firstName || resolvedName || "",
            userEmail: user.email || "",
            brainNotes,
            birthdayContext,
        };
    }, [user, brainNotes]);

    useEffect(() => {
        if (typeof window === "undefined" || !user) return;
        const resolvedName = resolveAccountDisplayName(user);
        const firstName = extractFirstName(resolvedName);
        if (!resolvedName && !user.email) return;
        try {
            const memKey = getAccountMemoryKey(user);
            const existingRaw = localStorage.getItem(memKey);
            const existingParsed = existingRaw ? JSON.parse(existingRaw) : null;
            const existingNotes = Array.isArray(existingParsed?.brainNotes) ? existingParsed.brainNotes : (brainNotesRef.current || []);
            const payload = {
                userName: resolvedName || user.name || "",
                userFirstName: firstName || resolvedName || "",
                userEmail: user.email || "",
                brainNotes: existingNotes,
                updatedAt: Date.now(),
            };
            localStorage.setItem(memKey, JSON.stringify(payload));
        } catch {
            // ignore storage quota errors
        }
    }, [user?.email, user?.name, user?.id, user]);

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
                        fetch("/api/history", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ email: userEmail, items: buildSyncMetadataList(merged) }),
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
        fetch("/api/auth/logout", { method: "POST", keepalive: true }).catch(() => {});
        try {
            localStorage.removeItem(STORAGE_KEY_USER);
        } catch {
            // ignore
        }
    };

    const openAuthModal = () => setIsAuthModalOpen(true);
    const closeAuthModal = () => setIsAuthModalOpen(false);

    const syncToServer = useCallback((itemsSnapshot) => {
        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (!userEmail || !Array.isArray(itemsSnapshot)) return;
        const accountKey = getAccountHistoryKey(user);

        fetch("/api/history", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: userEmail, items: buildSyncMetadataList(itemsSnapshot) }),
        })
            .then((r) => r.json())
            .then((data) => {
                if (data?.success && Array.isArray(data.history)) {
                    setHistory((latest) => {
                        const currentDeleted = readDeletedMarkers(user);
                        const safeMerged = mergeHistoryLists(latest, data.history, currentDeleted);
                        persistLocalHistorySafely(accountKey, safeMerged);
                        return safeMerged;
                    });
                }
            })
            .catch(() => {});
    }, [user]);

    const addToHistory = useCallback((query, language, mode, resultData = null, existingChatId = null, attachmentSnapshot = null) => {
        const cleanQuery = String(query || "").trim();
        if (!cleanQuery) return null;

        const accountKey = getAccountHistoryKey(user);
        const deletedMarkers = readDeletedMarkers(user);
        deletedMarkers.delete(`q:${cleanQuery.toLowerCase()}`);
        writeDeletedMarkers(user, deletedMarkers);

        const compactResult = compactResultSnapshot(resultData);
        const userAtt = compactAttachment(attachmentSnapshot || compactResult?.attachedFile);
        const now = Date.now();
        const assistantAnswer = compactResult?.answer || compactResult?.executiveSummary || "";
        const turnMessages = [
            {
                role: "user",
                content: cleanQuery,
                timestamp: now,
                language: language || "auto",
                ...(userAtt ? { attachment: userAtt } : {}),
            },
            ...(assistantAnswer
                ? [{
                    role: "assistant",
                    content: assistantAnswer,
                    timestamp: now + 1,
                    language: language || "auto",
                    ...(compactResult?.sources ? { sources: compactResult.sources } : {}),
                    result: compactResult,
                }]
                : []),
        ];

        let targetId = existingChatId;
        const prevList = historyRef.current || [];
        const existingTarget = targetId ? prevList.find((item) => item.id === targetId) : null;
        let mergedLocal = [];

        if (existingTarget) {
            const updatedMessages = compactMessagesForStorage([
                ...(Array.isArray(existingTarget.messages) ? existingTarget.messages : []),
                ...turnMessages,
            ]);
            const updatedTarget = {
                ...existingTarget,
                language: language || existingTarget.language,
                mode: mode || existingTarget.mode,
                timestamp: now,
                ...(updatedMessages ? { messages: updatedMessages } : {}),
                ...(compactResult ? { result: compactResult } : {}),
            };
            mergedLocal = mergeHistoryLists([updatedTarget], prevList.filter((p) => p.id !== existingTarget.id), deletedMarkers);
        } else {
            targetId = `hist_${now}_${Math.random().toString(36).substring(2, 7)}`;
            const newItem = {
                id: targetId,
                query: cleanQuery,
                type: "chat",
                pinned: false,
                language: language || "auto",
                mode: mode || "ai",
                timestamp: now,
                messages: turnMessages,
                ...(compactResult ? { result: compactResult } : {}),
            };
            mergedLocal = mergeHistoryLists([newItem], prevList, deletedMarkers);
        }

        historyRef.current = mergedLocal;
        setHistory(mergedLocal);
        persistLocalHistorySafely(accountKey, mergedLocal);
        syncToServer(mergedLocal);
        return targetId;
    }, [user, syncToServer]);

    // Gemini Live style: Persist ALL turns of a Live Voice session into ONE single unified conversation!
    const saveLiveSessionTurn = useCallback(({
        sessionId,
        language = "auto",
        userText,
        assistantText,
        sources = [],
        images = [],
        detailedSummary = "",
        visualTitle = "",
        generatedImage = null,
    }) => {
        const cleanUser = String(userText || "").trim();
        const cleanAi = String(assistantText || "").trim();
        if (!sessionId || !cleanUser) return;

        const accountKey = getAccountHistoryKey(user);
        const deletedMarkers = readDeletedMarkers(user);
        deletedMarkers.delete(sessionId);
        writeDeletedMarkers(user, deletedMarkers);

        const now = Date.now();
        const trivialGreeting = /^(?:hi|hello|hey|hay|namaste|nomoshkar|helo|oye)[.!?\s]*$/i.test(cleanUser);
        const prevList = historyRef.current || [];
        const existing = prevList.find((item) => item.id === sessionId);
        const prevMsgs = Array.isArray(existing?.messages) ? existing.messages : [];
        const hasRichMedia =
            (Array.isArray(images) && images.length > 0) ||
            Boolean(detailedSummary) ||
            Boolean(generatedImage?.dataUrl);
        const assistantResult = hasRichMedia
            ? {
                query: visualTitle || cleanUser,
                language,
                answer: detailedSummary || cleanAi,
                executiveSummary: cleanAi,
                images: Array.isArray(images) ? images.slice(0, 6) : [],
                sources: Array.isArray(sources) ? sources.slice(0, 6) : [],
                ...(generatedImage?.dataUrl ? { generatedImage } : {}),
            }
            : undefined;
        const appended = [
            ...prevMsgs,
            { role: "user", content: cleanUser, timestamp: now, language },
            ...(cleanAi
                ? [{
                    role: "assistant",
                    content: detailedSummary ? `${cleanAi}\n\n${detailedSummary}` : cleanAi,
                    timestamp: now + 1,
                    language,
                    ...(Array.isArray(sources) && sources.length > 0 ? { sources } : {}),
                    ...(assistantResult ? { result: assistantResult } : {}),
                }]
                : []),
        ];
        const cleanMsgs = compactMessagesForStorage(appended);

        // Pick a meaningful conversation title from the first real question
        let nextQuery = existing?.query || cleanUser;
        if (existing?.query && /^(?:hi|hello|hey|hay|namaste|nomoshkar|live voice)/i.test(existing.query) && !trivialGreeting) {
            nextQuery = cleanUser;
        }

        const updatedLiveItem = {
            id: sessionId,
            query: nextQuery,
            ...(existing?.title ? { title: existing.title } : {}),
            pinned: Boolean(existing?.pinned),
            type: "live",
            language: language || existing?.language || "auto",
            mode: "live",
            timestamp: now,
            messages: cleanMsgs,
        };

        const mergedLocal = mergeHistoryLists([updatedLiveItem], prevList.filter((p) => p.id !== sessionId), deletedMarkers);
        historyRef.current = mergedLocal;
        setHistory(mergedLocal);
        persistLocalHistorySafely(accountKey, mergedLocal);
        syncToServer(mergedLocal);
    }, [user, syncToServer]);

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
        if (!cleanTitle || !id) return;
        const accountKey = getAccountHistoryKey(user);
        const prevList = historyRef.current || [];
        const target = prevList.find((item) => item.id === id);
        if (!target) return;

        const nextTs = Math.max((target.timestamp || 0) + 1, Date.now());
        const updatedSnapshot = prevList.map((item) =>
            item.id === id ? { ...item, title: cleanTitle, timestamp: nextTs } : item
        );
        historyRef.current = updatedSnapshot;
        setHistory(updatedSnapshot);
        persistLocalHistorySafely(accountKey, updatedSnapshot);

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail) {
            fetch("/api/history", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: userEmail,
                    id: target.id,
                    query: target.query,
                    title: cleanTitle,
                    timestamp: nextTs,
                }),
            }).catch(() => {});
        }
    }, [user]);

    const togglePinHistoryItem = useCallback((id) => {
        if (!id) return;
        const accountKey = getAccountHistoryKey(user);
        const prevList = historyRef.current || [];
        const target = prevList.find((item) => item.id === id);
        if (!target) return;

        const nextPinned = !Boolean(target.pinned);
        const nextTs = Math.max((target.timestamp || 0) + 1, Date.now());
        const toggled = prevList.map((item) =>
            item.id === id
                ? { ...item, pinned: nextPinned, timestamp: nextTs }
                : item
        );
        const updatedSnapshot = toggled.sort(
            (a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.timestamp || 0) - (a.timestamp || 0))
        );
        historyRef.current = updatedSnapshot;
        setHistory(updatedSnapshot);
        persistLocalHistorySafely(accountKey, updatedSnapshot);

        const userEmail = user?.email || (user?.id ? `${user.id}@indica.user` : null);
        if (userEmail) {
            fetch("/api/history", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: userEmail,
                    id: target.id,
                    query: target.query,
                    pinned: nextPinned,
                    timestamp: nextTs,
                }),
            }).catch(() => {});
        }
    }, [user]);

    return (
        <AuthContext.Provider
            value={{
                user,
                userMemory,
                saveBrainMemoryNotes,
                removeBrainMemoryNote,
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
                saveLiveSessionTurn,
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
