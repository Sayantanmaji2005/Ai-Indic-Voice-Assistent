import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const GIT_CACHE_TTL_MS = 60 * 1000;
const HISTORY_CACHE_TTL_MS = 45 * 1000;
const MILESTONE_CACHE_TTL_MS = 90 * 1000;
const MAX_CACHED_USERS = 80;

let cachedCommits = [];
let cachedCommitsAt = 0;

const userHistoryCache = new Map();
const linkedContextCache = new Map();

function trimMapLRU(map, maxEntries = MAX_CACHED_USERS) {
    while (map.size > maxEntries) {
        const oldestKey = map.keys().next().value;
        if (oldestKey === undefined) break;
        map.delete(oldestKey);
    }
}

/**
 * Clears per-user cross-session history & milestone caches when conversations are created, pinned, renamed, or deleted.
 */
export function invalidateUserContextCache(userId) {
    if (!userId) return;
    const key = String(userId);
    userHistoryCache.delete(key);
    linkedContextCache.delete(key);
}

/**
 * Caches a user's cross-session history array in memory (45s TTL) to eliminate repeated DB latency during multi-turn debugging calls.
 */
export async function getCachedUserHistoryForSync(userId, email, loaderFn) {
    if (!userId || typeof loaderFn !== "function") return [];
    const key = String(userId);
    const now = Date.now();
    const cached = userHistoryCache.get(key);
    if (cached && now - cached.cachedAt < HISTORY_CACHE_TTL_MS) {
        return cached.items;
    }

    const items = await loaderFn(userId, email);
    const safeItems = Array.isArray(items) ? items : [];
    userHistoryCache.set(key, { items: safeItems, cachedAt: now });
    trimMapLRU(userHistoryCache);
    return safeItems;
}

const MILESTONE_RX = /\b(?:commit|push(?:ed)?|deploy(?:ed)?|build|fixed|fix|bug|feature|roadmap|milestone|project|refactor|api|database|exam|chapter|assignment|completed|finished|launched)\b/i;

const STOPWORDS = new Set([
    "about", "after", "again", "already", "also", "because", "before", "being",
    "could", "should", "would", "there", "these", "those", "their", "them",
    "this", "that", "what", "when", "where", "which", "while", "with", "your",
    "indica", "live", "chat", "voice", "update", "make", "from", "into",
]);

function extractTopicTokens(text = "") {
    return new Set(
        String(text || "")
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
    );
}

function toIsoDateString(ts) {
    if (!ts) return "";
    const d = new Date(Number(ts) || ts);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
}

/**
 * Safely reads recent git commits from the local workspace (with 60s cache)
 * or Vercel deployment metadata when running in a serverless runtime without `.git`.
 */
export async function getRecentGitCommits(limit = 6) {
    const safeLimit = Math.max(1, Math.min(12, Number(limit) || 6));
    const now = Date.now();
    if (cachedCommits.length > 0 && now - cachedCommitsAt < GIT_CACHE_TTL_MS) {
        return cachedCommits.slice(0, safeLimit);
    }

    try {
        const { stdout } = await execFileAsync(
            "git",
            ["log", `-n`, String(safeLimit), "--pretty=format:%h|%cs|%s"],
            { cwd: process.cwd(), timeout: 1200 }
        );
        const parsed = String(stdout || "")
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
                const [hash = "", date = "", ...msgParts] = line.split("|");
                return {
                    hash: hash.trim(),
                    date: date.trim(),
                    message: msgParts.join("|").trim().slice(0, 140),
                };
            })
            .filter((c) => c.hash && c.message);

        if (parsed.length > 0) {
            cachedCommits = parsed;
            cachedCommitsAt = now;
            return parsed.slice(0, safeLimit);
        }
    } catch {
        // Ignore when `.git` or git binary isn't available (e.g., serverless prod)
    }

    const vercelSha = String(process.env.VERCEL_GIT_COMMIT_SHA || "").trim().slice(0, 7);
    const vercelMsg = String(process.env.VERCEL_GIT_COMMIT_MESSAGE || "").trim().slice(0, 140);
    if (vercelSha && vercelMsg) {
        const fallback = [{ hash: vercelSha, date: toIsoDateString(now), message: vercelMsg }];
        cachedCommits = fallback;
        cachedCommitsAt = now;
        return fallback;
    }

    return [];
}

/**
 * Extracts significant cross-session chat milestones and links them with matching git commits
 * by date or overlapping engineering/project terms so Indica maintains true project continuity.
 */
export function buildLinkedContextSync({
    userId = "",
    historyItems = [],
    gitCommits = [],
    brainNotes = [],
    currentSessionId = "",
    limit = 6,
} = {}) {
    const commits = Array.isArray(gitCommits) ? gitCommits.slice(0, 6) : [];
    const safeNotes = Array.isArray(brainNotes) ? brainNotes : [];
    const safeHistory = Array.isArray(historyItems) ? historyItems : [];

    // Fast O(1) signature check so multi-turn debugging sessions skip redundant tokenization & commit scoring
    const signature = [
        commits[0]?.hash || "",
        safeHistory.length,
        safeHistory[0]?.timestamp || 0,
        safeNotes.length,
        String(currentSessionId || ""),
        limit,
    ].join("|");

    if (userId) {
        const cached = linkedContextCache.get(String(userId));
        if (cached && cached.signature === signature && Date.now() - cached.cachedAt < MILESTONE_CACHE_TTL_MS) {
            return cached.result;
        }
    }

    const noteMilestones = safeNotes
        .map((n) => String(n || "").trim())
        .filter((n) => /^(?:project\s+milestone|milestone):/i.test(n))
        .slice(-4);

    const commitTokens = commits.map((c) => ({
        ...c,
        tokens: extractTopicTokens(c.message),
    }));

    const milestones = [];
    const seenKeys = new Set();

    for (const item of safeHistory) {
        if (!item || (currentSessionId && String(item.id) === String(currentSessionId))) continue;
        const msgs = Array.isArray(item.messages) ? item.messages : [];
        const title = String(item.title || item.query || "").replace(/\s+/g, " ").trim();
        const combinedText = [
            title,
            ...msgs.slice(-4).map((m) => String(m?.content || "").slice(0, 220)),
        ].join(" ");

        const isMilestoneWorthy =
            Boolean(item.pinned) ||
            msgs.length >= 4 ||
            MILESTONE_RX.test(combinedText);

        if (!isMilestoneWorthy || (!title && msgs.length === 0)) continue;

        const sessionDate = toIsoDateString(item.timestamp);
        const sessionTokens = extractTopicTokens(combinedText);

        let linkedCommit = null;
        let bestOverlap = 0;
        for (const c of commitTokens) {
            let shared = 0;
            for (const tok of sessionTokens) {
                if (c.tokens.has(tok)) shared += 1;
            }
            const sameDay = Boolean(sessionDate && c.date && sessionDate === c.date);
            const score = shared * 2 + (sameDay ? 1 : 0);
            if (score > bestOverlap && (shared >= 2 || (sameDay && shared >= 1))) {
                bestOverlap = score;
                linkedCommit = c;
            }
        }

        const lastAssistant = [...msgs].reverse().find((m) => m?.role === "assistant" && m?.content);
        const outcomeSnippet = lastAssistant
            ? String(lastAssistant.content).replace(/\s+/g, " ").trim().slice(0, 120)
            : title.slice(0, 120);

        const label = title ? title.slice(0, 68) : "Conversation Milestone";
        const dedupe = label.toLowerCase();
        if (seenKeys.has(dedupe)) continue;
        seenKeys.add(dedupe);

        milestones.push({
            date: sessionDate || "Recent",
            title: label,
            outcome: outcomeSnippet,
            pinned: Boolean(item.pinned),
            linkedCommit: linkedCommit ? `${linkedCommit.hash} (${linkedCommit.message.slice(0, 60)})` : "",
            score: (item.pinned ? 4 : 0) + (linkedCommit ? 3 : 0) + Math.min(3, msgs.length / 2),
        });
    }

    milestones.sort((a, b) => b.score - a.score);
    const topMilestones = milestones.slice(0, limit);

    const result = {
        commits,
        milestones: topMilestones,
        noteMilestones,
    };

    if (userId) {
        linkedContextCache.set(String(userId), {
            signature,
            cachedAt: Date.now(),
            result,
        });
        trimMapLRU(linkedContextCache);
    }

    return result;
}
