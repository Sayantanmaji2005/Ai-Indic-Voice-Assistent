/**
 * Live Indica Session Persistence & Update Reconnection Store
 * Preserves active call conversation, mid-sentence speech draft, language,
 * split-stage topic, and active media player across browser refreshes and pushed updates.
 */

const LIVE_SESSION_KEY = "indica_live_session_snapshot_v1";
const DEFAULT_TTL_MS = 25 * 60 * 1000; // 25 minutes

function sanitizeHistoryForStorage(history = []) {
  if (!Array.isArray(history)) return [];
  return history.slice(-26).map((turn) => {
    if (!turn || typeof turn !== "object") return turn;
    const cleanTurn = {
      role: turn.role === "assistant" ? "assistant" : "user",
      content: String(turn.content || "").slice(0, 4000),
    };
    if (turn.detailedSummary) cleanTurn.detailedSummary = String(turn.detailedSummary).slice(0, 5000);
    if (turn.visualTitle) cleanTurn.visualTitle = String(turn.visualTitle).slice(0, 160);
    if (turn.browsedQuery) cleanTurn.browsedQuery = String(turn.browsedQuery).slice(0, 200);
    if (Array.isArray(turn.sources) && turn.sources.length > 0) {
      cleanTurn.sources = turn.sources.slice(0, 6);
    }
    if (Array.isArray(turn.images) && turn.images.length > 0) {
      cleanTurn.images = turn.images.slice(0, 6).filter((img) => {
        const src = String(img?.url || img || "");
        return src && !src.startsWith("data:") && src.length < 700;
      });
    }
    if (turn.detectedEmotion) cleanTurn.detectedEmotion = String(turn.detectedEmotion);
    if (turn.emotionCue) cleanTurn.emotionCue = String(turn.emotionCue);
    if (turn.selfLearned) cleanTurn.selfLearned = String(turn.selfLearned);
    if (turn.usedVision) cleanTurn.usedVision = true;
    if (turn.usedScreenShare) cleanTurn.usedScreenShare = true;
    if (turn.isProactive) cleanTurn.isProactive = true;
    if (turn.browserAction?.url) cleanTurn.browserAction = turn.browserAction;
    return cleanTurn;
  });
}

function sanitizeMediaPlayerForStorage(player) {
  if (!player || typeof player !== "object" || !player.url) return null;
  return {
    id: String(player.id || `act_${Date.now()}`),
    type: String(player.type || "open_site"),
    siteKey: String(player.siteKey || "web"),
    siteName: String(player.siteName || "Web"),
    title: String(player.title || player.siteName || "Action"),
    query: String(player.query || ""),
    url: String(player.url),
    embedUrl: String(player.embedUrl || ""),
    deepLinkUrl: String(player.deepLinkUrl || ""),
    embedActive: Boolean(player.embedActive),
    launchedVia: String(player.launchedVia || "in-app"),
    isMinimized: Boolean(player.isMinimized),
    queue: Array.isArray(player.queue) ? player.queue.slice(0, 5) : [],
    queueIndex: Number(player.queueIndex) || 0,
  };
}

export function saveLiveSessionSnapshot(snapshot) {
  if (typeof window === "undefined" || !snapshot?.isActive) return;
  try {
    const payload = {
      isActive: true,
      sessionId: String(snapshot.sessionId || ""),
      updatedAt: Date.now(),
      callStartedAt: Number(snapshot.callStartedAt) || Date.now(),
      reconnectReason: String(snapshot.reconnectReason || "active"),
      selectedLanguage: String(snapshot.selectedLanguage || "auto"),
      detectedLangCode: snapshot.detectedLangCode ? String(snapshot.detectedLangCode) : null,
      showTranscript: snapshot.showTranscript !== false,
      isMuted: Boolean(snapshot.isMuted),
      cameraEnabled: snapshot.cameraEnabled !== false,
      cameraFacingMode: snapshot.cameraFacingMode === "environment" ? "environment" : "user",
      isSplitStageActive: Boolean(snapshot.isSplitStageActive),
      mainStageTopic: String(snapshot.mainStageTopic || ""),
      currentUserText: String(snapshot.currentUserText || "").slice(0, 800),
      currentAiText: String(snapshot.currentAiText || "").slice(0, 3000),
      lastSearchQuery: String(snapshot.lastSearchQuery || "").slice(0, 400),
      pendingDraftText: String(snapshot.pendingDraftText || "").slice(0, 800),
      wasThinking: Boolean(snapshot.wasThinking),
      wasSpeaking: Boolean(snapshot.wasSpeaking),
      detectedMood: String(snapshot.detectedMood || ""),
      detectedMoodCue: String(snapshot.detectedMoodCue || ""),
      mediaPaused: Boolean(snapshot.mediaPaused),
      mediaMuted: Boolean(snapshot.mediaMuted),
      activeMediaPlayer: sanitizeMediaPlayerForStorage(snapshot.activeMediaPlayer),
      conversationHistory: sanitizeHistoryForStorage(snapshot.conversationHistory),
    };
    const serialized = JSON.stringify(payload);
    try {
      window.sessionStorage?.setItem(LIVE_SESSION_KEY, serialized);
    } catch {
      // ignore sessionStorage quota errors
    }
    try {
      window.localStorage?.setItem(LIVE_SESSION_KEY, serialized);
    } catch {
      // ignore localStorage quota errors
    }
  } catch {
    // never block call lifecycle
  }
}

export function loadLiveSessionSnapshot(maxAgeMs = DEFAULT_TTL_MS) {
  if (typeof window === "undefined") return null;
  const sources = [];
  try {
    const ss = window.sessionStorage?.getItem(LIVE_SESSION_KEY);
    if (ss) sources.push(ss);
  } catch {
    // ignore
  }
  try {
    const ls = window.localStorage?.getItem(LIVE_SESSION_KEY);
    if (ls) sources.push(ls);
  } catch {
    // ignore
  }

  for (const raw of sources) {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed?.isActive) continue;
      const age = Date.now() - Number(parsed.updatedAt || 0);
      if (age < 0 || age > maxAgeMs) {
        clearLiveSessionSnapshot();
        return null;
      }
      return parsed;
    } catch {
      // try next storage
    }
  }
  return null;
}

export function markLiveSessionReconnectReason(reason = "update") {
  const current = loadLiveSessionSnapshot();
  if (!current) return false;
  saveLiveSessionSnapshot({
    ...current,
    reconnectReason: reason,
  });
  return true;
}

export function clearLiveSessionSnapshot() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.removeItem(LIVE_SESSION_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage?.removeItem(LIVE_SESSION_KEY);
  } catch {
    // ignore
  }
}
