import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const HISTORY_FILE = path.join(DATA_DIR, "user_history.json");

function sanitizeUserKey(emailOrId) {
    if (!emailOrId) return "guest";
    return String(emailOrId).toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
}

async function ensureDataFile() {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });
        try {
            await fs.access(HISTORY_FILE);
        } catch {
            await fs.writeFile(HISTORY_FILE, JSON.stringify({}, null, 2), "utf8");
        }
    } catch (err) {
        console.warn("[ServerHistoryStore] Error ensuring data file:", err);
    }
}

async function readAllHistory() {
    await ensureDataFile();
    try {
        const raw = await fs.readFile(HISTORY_FILE, "utf8");
        return JSON.parse(raw || "{}");
    } catch {
        return {};
    }
}

async function writeAllHistory(data) {
    await ensureDataFile();
    const tempFile = path.join(DATA_DIR, `user_history_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.tmp`);
    try {
        await fs.writeFile(tempFile, JSON.stringify(data, null, 2), "utf8");
        await fs.rename(tempFile, HISTORY_FILE);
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
        language: item.language || "auto",
        mode: item.mode || "ai",
        timestamp: item.timestamp || Date.now(),
    };

    // Filter out duplicates with the same query
    const filtered = existing.filter(
        (existingItem) => existingItem.query.toLowerCase() !== newItem.query.toLowerCase()
    );

    // Keep latest 50 history queries
    const updated = [newItem, ...filtered].slice(0, 50);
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
    // First index existing server items
    for (const item of existing) {
        if (item && item.query) {
            map.set(item.query.toLowerCase().trim(), item);
        }
    }
    // Merge incoming items
    for (const item of incomingItems) {
        if (item && item.query) {
            const q = item.query.toLowerCase().trim();
            if (!map.has(q) || (item.timestamp && item.timestamp > (map.get(q).timestamp || 0))) {
                map.set(q, item);
            }
        }
    }

    const merged = Array.from(map.values())
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        .slice(0, 50);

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
