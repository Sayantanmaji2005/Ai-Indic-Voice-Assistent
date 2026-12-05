import fs from "fs/promises";
import os from "os";
import path from "path";

const PRIMARY_DATA_DIR = path.join(process.cwd(), "data");
const FALLBACK_DATA_DIR = path.join(os.tmpdir(), "indica_data");

let resolvedDataDir = null;

function sanitizeUserKey(emailOrId) {
    if (!emailOrId) return "guest";
    return String(emailOrId).toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
}

async function resolveWritableDir() {
    if (resolvedDataDir) return resolvedDataDir;

    for (const candidate of [PRIMARY_DATA_DIR, FALLBACK_DATA_DIR]) {
        try {
            await fs.mkdir(candidate, { recursive: true });
            const probe = path.join(candidate, `.probe_${Date.now()}`);
            await fs.writeFile(probe, "ok", "utf8");
            await fs.unlink(probe);
            resolvedDataDir = candidate;
            return resolvedDataDir;
        } catch {
            // Try next writable directory (e.g. /tmp on read-only serverless filesystems)
        }
    }

    resolvedDataDir = FALLBACK_DATA_DIR;
    return resolvedDataDir;
}

async function getHistoryFilePath() {
    const dir = await resolveWritableDir();
    return path.join(dir, "user_history.json");
}

async function ensureDataFile() {
    try {
        const historyFile = await getHistoryFilePath();
        try {
            await fs.access(historyFile);
        } catch {
            await fs.writeFile(historyFile, JSON.stringify({}, null, 2), "utf8");
        }
        return historyFile;
    } catch (err) {
        console.warn("[ServerHistoryStore] Error ensuring data file:", err);
        return null;
    }
}

async function readAllHistory() {
    const historyFile = await ensureDataFile();
    if (!historyFile) return {};
    try {
        const raw = await fs.readFile(historyFile, "utf8");
        return JSON.parse(raw || "{}");
    } catch {
        return {};
    }
}

async function writeAllHistory(data) {
    const historyFile = await ensureDataFile();
    if (!historyFile) return;
    const dir = path.dirname(historyFile);
    const tempFile = path.join(dir, `user_history_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.tmp`);
    try {
        await fs.writeFile(tempFile, JSON.stringify(data, null, 2), "utf8");
        await fs.rename(tempFile, historyFile);
    } catch (err) {
        console.warn("[ServerHistoryStore] Write failed:", err);
        try {
            await fs.unlink(tempFile);
        } catch {
            // ignore
        }
    }
}

export async function getUserHistory(emailOrId) {
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    return Array.isArray(all[key]) ? all[key] : [];
}

function sanitizeAttachmentMeta(att) {
    if (!att || typeof att !== "object" || !att.name) return undefined;
    return {
        name: String(att.name).slice(0, 180),
        type: String(att.type || "application/octet-stream").slice(0, 120),
        ...(att.size ? { size: Number(att.size) } : {}),
    };
}

function sanitizeMessages(messages) {
    if (!Array.isArray(messages)) return undefined;
    const clean = messages
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .slice(-40)
        .map((m) => {
            const attMeta = sanitizeAttachmentMeta(m.attachment);
            return {
                role: m.role,
                content: m.content.slice(0, 6000),
                timestamp: m.timestamp || Date.now(),
                ...(m.language ? { language: m.language } : {}),
                ...(attMeta ? { attachment: attMeta } : {}),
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
            };
        });
    return clean.length > 0 ? clean : undefined;
}

export async function addUserHistoryItem(emailOrId, item) {
    if (!item || !item.query) return [];
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    const existing = Array.isArray(all[key]) ? all[key] : [];
    const cleanMsgs = sanitizeMessages(item.messages);

    const newItem = {
        id: item.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        query: String(item.query).trim(),
        ...(item.title ? { title: String(item.title).trim() } : {}),
        ...(item.type ? { type: item.type } : {}),
        pinned: Boolean(item.pinned),
        ...(cleanMsgs ? { messages: cleanMsgs } : {}),
        language: item.language || "auto",
        mode: item.mode || "ai",
        timestamp: item.timestamp || Date.now(),
    };

    const filtered = existing.filter(
        (existingItem) =>
            existingItem.id !== newItem.id &&
            existingItem.query.toLowerCase().trim() !== newItem.query.toLowerCase().trim()
    );

    const updated = [newItem, ...filtered].slice(0, 200);
    all[key] = updated;

    await writeAllHistory(all);
    return updated;
}

export async function syncUserHistoryList(emailOrId, incomingItems) {
    if (!Array.isArray(incomingItems)) return getUserHistory(emailOrId);
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    const existing = Array.isArray(all[key]) ? all[key] : [];

    const map = new Map();
    const toKey = (item) =>
        item.type === "live" || String(item.id || "").startsWith("live_")
            ? `id:${item.id}`
            : `q:${String(item.query).toLowerCase().trim()}`;

    for (const item of existing) {
        if (item && item.query) {
            const cleanMsgs = sanitizeMessages(item.messages);
            map.set(toKey(item), {
                id: item.id,
                query: String(item.query).trim(),
                ...(item.title ? { title: String(item.title).trim() } : {}),
                ...(item.type ? { type: item.type } : {}),
                pinned: Boolean(item.pinned),
                ...(cleanMsgs ? { messages: cleanMsgs } : {}),
                language: item.language || "auto",
                mode: item.mode || "ai",
                timestamp: item.timestamp || 0,
            });
        }
    }

    for (const item of incomingItems) {
        if (item && item.query) {
            const k = toKey(item);
            const current = map.get(k);
            const incomingMsgs = sanitizeMessages(item.messages);
            const currentMsgs = current?.messages;
            const resolvedMsgs =
                incomingMsgs && (!currentMsgs || incomingMsgs.length >= currentMsgs.length)
                    ? incomingMsgs
                    : currentMsgs;

            if (!current || (item.timestamp && item.timestamp >= (current.timestamp || 0))) {
                const resolvedTitle = item.title !== undefined ? String(item.title).trim() : current?.title;
                const resolvedPinned = item.pinned !== undefined ? Boolean(item.pinned) : Boolean(current?.pinned);
                const resolvedType = item.type || current?.type;
                map.set(k, {
                    id: item.id || current?.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                    query: String(item.query).trim(),
                    ...(resolvedTitle ? { title: resolvedTitle } : {}),
                    ...(resolvedType ? { type: resolvedType } : {}),
                    pinned: resolvedPinned,
                    ...(resolvedMsgs ? { messages: resolvedMsgs } : {}),
                    language: item.language || current?.language || "auto",
                    mode: item.mode || current?.mode || "ai",
                    timestamp: item.timestamp || current?.timestamp || Date.now(),
                });
            } else if (resolvedMsgs && current && (!currentMsgs || resolvedMsgs.length > currentMsgs.length)) {
                map.set(k, { ...current, messages: resolvedMsgs });
            }
        }
    }

    const merged = Array.from(map.values())
        .sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.timestamp || 0) - (a.timestamp || 0)))
        .slice(0, 200);

    all[key] = merged;
    await writeAllHistory(all);
    return merged;
}

export async function deleteUserHistoryItem(emailOrId, itemId) {
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    const existing = Array.isArray(all[key]) ? all[key] : [];

    const updated = existing.filter((item) => item.id !== itemId);
    all[key] = updated;

    await writeAllHistory(all);
    return updated;
}

export async function updateUserHistoryItem(emailOrId, { id, query, pinned, title, timestamp }) {
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    const existing = Array.isArray(all[key]) ? all[key] : [];
    const normalizedQuery = query ? String(query).trim().toLowerCase() : "";

    let updated = existing.map((item) => {
        const matches =
            (id && item.id === id) ||
            (normalizedQuery && String(item.query || "").trim().toLowerCase() === normalizedQuery);
        if (!matches) return item;
        return {
            ...item,
            ...(pinned !== undefined ? { pinned: Boolean(pinned) } : {}),
            ...(title !== undefined ? { title: String(title).trim() } : {}),
            timestamp: Math.max((item.timestamp || 0) + 1, timestamp || Date.now()),
        };
    });

    updated = updated
        .sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.timestamp || 0) - (a.timestamp || 0)))
        .slice(0, 200);

    all[key] = updated;
    await writeAllHistory(all);
    return updated;
}

export async function clearUserHistory(emailOrId) {
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    all[key] = [];

    await writeAllHistory(all);
    return [];
}
