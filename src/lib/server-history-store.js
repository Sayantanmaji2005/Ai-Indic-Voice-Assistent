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

export async function addUserHistoryItem(emailOrId, item) {
    if (!item || !item.query) return [];
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    const existing = Array.isArray(all[key]) ? all[key] : [];

    const newItem = {
        id: item.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        query: String(item.query).trim(),
        ...(item.title ? { title: String(item.title).trim() } : {}),
        ...(item.pinned ? { pinned: true } : {}),
        language: item.language || "auto",
        mode: item.mode || "ai",
        timestamp: item.timestamp || Date.now(),
    };

    const filtered = existing.filter(
        (existingItem) => existingItem.query.toLowerCase().trim() !== newItem.query.toLowerCase().trim()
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
    for (const item of existing) {
        if (item && item.query) {
            map.set(String(item.query).toLowerCase().trim(), {
                id: item.id,
                query: String(item.query).trim(),
                ...(item.title ? { title: String(item.title).trim() } : {}),
                ...(item.pinned ? { pinned: true } : {}),
                language: item.language || "auto",
                mode: item.mode || "ai",
                timestamp: item.timestamp || 0,
            });
        }
    }

    for (const item of incomingItems) {
        if (item && item.query) {
            const q = String(item.query).toLowerCase().trim();
            const current = map.get(q);
            if (!current || (item.timestamp && item.timestamp >= (current.timestamp || 0))) {
                const resolvedTitle = item.title !== undefined ? String(item.title).trim() : current?.title;
                const resolvedPinned = item.pinned !== undefined ? Boolean(item.pinned) : Boolean(current?.pinned);
                map.set(q, {
                    id: item.id || current?.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                    query: String(item.query).trim(),
                    ...(resolvedTitle ? { title: resolvedTitle } : {}),
                    ...(resolvedPinned ? { pinned: true } : {}),
                    language: item.language || current?.language || "auto",
                    mode: item.mode || current?.mode || "ai",
                    timestamp: item.timestamp || current?.timestamp || Date.now(),
                });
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

export async function clearUserHistory(emailOrId) {
    const key = sanitizeUserKey(emailOrId);
    const all = await readAllHistory();
    all[key] = [];

    await writeAllHistory(all);
    return [];
}
