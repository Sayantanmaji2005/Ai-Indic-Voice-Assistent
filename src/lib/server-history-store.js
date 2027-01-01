import fs from "fs/promises";
import os from "os";
import path from "path";
import { getMongoDb } from "@/lib/mongodb";
import { invalidateUserContextCache } from "@/lib/server-context-sync";

const MAX_HISTORY_ITEMS = 200;
let indexesPromise;

async function getCollections() {
  const db = await getMongoDb();
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      db.collection("history_items").createIndex(
        { userId: 1, dedupeKey: 1 },
        { unique: true, name: "history_user_dedupe_unique" }
      ),
      db.collection("history_items").createIndex(
        { userId: 1, pinned: -1, timestamp: -1 },
        { name: "history_user_recent" }
      ),
      db.collection("history_migrations").createIndex(
        { userId: 1 },
        { unique: true, name: "history_migration_user_unique" }
      ),
    ]).catch((error) => {
      indexesPromise = null;
      throw error;
    });
  }
  await indexesPromise;
  return {
    items: db.collection("history_items"),
    migrations: db.collection("history_migrations"),
  };
}

function sanitizeUserKey(email) {
  return String(email || "").toLowerCase().trim().replace(/[^a-z0-9_.-]/g, "_");
}

function sanitizeAttachmentMeta(att) {
  if (!att || typeof att !== "object" || !att.name) return undefined;
  const rawPreview = att.previewUrl || (typeof att.data === "string" && String(att.type || "").startsWith("image/") ? att.data : undefined);
  const safePreview = typeof rawPreview === "string" && rawPreview.startsWith("data:image/") && rawPreview.length <= 140000 ? rawPreview : undefined;
  return {
    name: String(att.name).slice(0, 180),
    type: String(att.type || "application/octet-stream").slice(0, 120),
    ...(att.size ? { size: Number(att.size) } : {}),
    ...(safePreview ? { previewUrl: safePreview, data: safePreview } : {}),
  };
}

function sanitizeDocumentTemplate(tpl) {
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

function sanitizeGeneratedImage(gen) {
  if (!gen || typeof gen !== "object") return undefined;
  const safeDataUrl =
    typeof gen.dataUrl === "string" && gen.dataUrl.startsWith("data:image/") && gen.dataUrl.length <= 260000
      ? gen.dataUrl
      : undefined;
  if (!safeDataUrl && !gen.prompt) return undefined;
  return {
    ...(safeDataUrl ? { dataUrl: safeDataUrl } : {}),
    ...(gen.prompt ? { prompt: String(gen.prompt).slice(0, 300) } : {}),
    ...(gen.enhancedPrompt ? { enhancedPrompt: String(gen.enhancedPrompt).slice(0, 400) } : {}),
    ...(gen.provider ? { provider: String(gen.provider).slice(0, 90) } : {}),
    ...(gen.width ? { width: Number(gen.width) } : {}),
    ...(gen.height ? { height: Number(gen.height) } : {}),
    ...(gen.style ? { style: String(gen.style).slice(0, 40) } : {}),
    ...(gen.aspectRatio ? { aspectRatio: String(gen.aspectRatio).slice(0, 24) } : {}),
  };
}

function sanitizeResultMeta(res) {
  if (!res || typeof res !== "object") return undefined;
  const att = sanitizeAttachmentMeta(res.attachedFile);
  const genImg = sanitizeGeneratedImage(res.generatedImage);
  const docTpl = sanitizeDocumentTemplate(res.documentTemplate);
  const out = {
    ...(res.query ? { query: String(res.query).slice(0, 400) } : {}),
    ...(res.language ? { language: String(res.language).slice(0, 24) } : {}),
    ...(res.mode ? { mode: String(res.mode).slice(0, 40) } : {}),
    ...(res.confidence ? { confidence: String(res.confidence).slice(0, 24) } : {}),
    ...(res.answer ? { answer: String(res.answer).slice(0, 12000) } : {}),
    ...(res.executiveSummary ? { executiveSummary: String(res.executiveSummary).slice(0, 4000) } : {}),
    ...(res.spokenExplanation ? { spokenExplanation: String(res.spokenExplanation).slice(0, 4000) } : {}),
    ...(res.whyThisAnswer ? { whyThisAnswer: String(res.whyThisAnswer).slice(0, 800) } : {}),
    ...(res.documentCategory ? { documentCategory: String(res.documentCategory).slice(0, 60) } : {}),
    ...(res.documentTitle ? { documentTitle: String(res.documentTitle).slice(0, 180) } : {}),
    ...(res.isGeneratedDocument ? { isGeneratedDocument: true } : {}),
    ...(docTpl ? { documentTemplate: docTpl } : {}),
    ...(genImg ? { generatedImage: genImg } : {}),
    ...(att ? { attachedFile: att } : {}),
    ...(Array.isArray(res.sources) && res.sources.length > 0
      ? {
          sources: res.sources.slice(0, 6).map((s) => ({
            id: s.id,
            title: s.title,
            publisher: s.publisher,
            url: s.url,
          })),
        }
      : {}),
  };
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeMessages(messages) {
  if (!Array.isArray(messages)) return undefined;
  const clean = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-40)
    .map((m) => {
      const attMeta = sanitizeAttachmentMeta(m.attachment);
      const resMeta = sanitizeResultMeta(m.result);
      return {
        role: m.role,
        content: m.content.slice(0, 10000),
        timestamp: m.timestamp || Date.now(),
        ...(m.language ? { language: m.language } : {}),
        ...(attMeta ? { attachment: attMeta } : {}),
        ...(resMeta ? { result: resMeta } : {}),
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

function normalizeHistoryItem(item) {
  if (!item || !item.query) return null;
  const cleanMsgs = sanitizeMessages(item.messages);
  const cleanResult = sanitizeResultMeta(item.result);
  return {
    id: String(item.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`),
    query: String(item.query).trim(),
    ...(item.title ? { title: String(item.title).trim() } : {}),
    ...(item.type ? { type: String(item.type) } : {}),
    pinned: Boolean(item.pinned),
    ...(cleanMsgs ? { messages: cleanMsgs } : {}),
    ...(cleanResult ? { result: cleanResult } : {}),
    language: item.language || "auto",
    mode: item.mode || "ai",
    timestamp: item.timestamp || Date.now(),
  };
}

function getDedupeKey(item) {
  return item.type === "live" || String(item.id || "").startsWith("live_")
    ? `id:${item.id}`
    : `q:${String(item.query).toLowerCase().trim()}`;
}

function serializeDocument(doc) {
  const { _id, userId, dedupeKey, ...item } = doc;
  return item;
}

function sortHistory(items) {
  return items
    .sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.timestamp || 0) - (a.timestamp || 0)))
    .slice(0, MAX_HISTORY_ITEMS);
}

async function persistMergedHistory(itemsCollection, userId, merged) {
  const docs = merged.map((item) => ({
    userId,
    dedupeKey: getDedupeKey(item),
    ...item,
  }));

  if (docs.length) {
    await itemsCollection.bulkWrite(
      docs.map((doc) => ({
        updateOne: {
          filter: { userId, dedupeKey: doc.dedupeKey },
          update: { $set: doc },
          upsert: true,
        },
      })),
      { ordered: false }
    );
  }

  await itemsCollection.deleteMany({
    userId,
    dedupeKey: { $nin: docs.map((doc) => doc.dedupeKey) },
  });
  invalidateUserContextCache(userId);
}

async function readLegacyHistory(email) {
  const emailKey = sanitizeUserKey(email);
  if (!emailKey) return [];
  const candidates = [
    path.join(process.cwd(), "data", "user_history.json"),
    path.join(os.tmpdir(), "indica_data", "user_history.json"),
  ];

  for (const filePath of candidates) {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const all = JSON.parse(raw || "{}");
      if (Array.isArray(all[emailKey])) return all[emailKey];
    } catch {
      // Try the next location; there may be no legacy file on a fresh install.
    }
  }
  return [];
}

async function migrateLegacyHistory(userId, email, itemsCollection, migrationsCollection) {
  if (!email || await migrationsCollection.findOne({ userId })) return;

  const legacyItems = await readLegacyHistory(email);
  const byKey = new Map();
  for (const rawItem of legacyItems) {
    const item = normalizeHistoryItem(rawItem);
    if (item) byKey.set(getDedupeKey(item), item);
  }

  const existing = await itemsCollection.find({ userId }).toArray();
  for (const doc of existing) byKey.set(doc.dedupeKey, serializeDocument(doc));
  await persistMergedHistory(itemsCollection, userId, sortHistory(Array.from(byKey.values())));

  try {
    await migrationsCollection.insertOne({ userId, migratedAt: new Date() });
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }
}

async function loadHistory(userId, email) {
  if (!userId) throw new Error("Verified user ID is required for history access.");
  const { items, migrations } = await getCollections();
  await migrateLegacyHistory(userId, email, items, migrations);
  const docs = await items.find({ userId }).sort({ pinned: -1, timestamp: -1 }).limit(MAX_HISTORY_ITEMS).toArray();
  return { items, history: docs.map(serializeDocument) };
}

export async function getUserHistory(userId, email) {
  const { history } = await loadHistory(userId, email);
  return history;
}

export async function addUserHistoryItem(userId, item, email) {
  const normalized = normalizeHistoryItem(item);
  if (!normalized) return [];
  const { items, history } = await loadHistory(userId, email);
  const dedupeKey = getDedupeKey(normalized);
  const merged = sortHistory([normalized, ...history.filter((current) => getDedupeKey(current) !== dedupeKey)]);
  await persistMergedHistory(items, userId, merged);
  return merged;
}

export async function syncUserHistoryList(userId, incomingItems, email) {
  if (!Array.isArray(incomingItems)) return getUserHistory(userId, email);
  const { items, history: existing } = await loadHistory(userId, email);
  const map = new Map();

  for (const rawItem of existing) {
    const item = normalizeHistoryItem(rawItem);
    if (item) map.set(getDedupeKey(item), item);
  }

  for (const rawItem of incomingItems) {
    const item = normalizeHistoryItem(rawItem);
    if (!item) continue;
    const key = getDedupeKey(item);
    const current = map.get(key);
    const incomingMsgs = item.messages;
    const currentMsgs = current?.messages;
    const resolvedMsgs = !incomingMsgs
      ? currentMsgs
      : !currentMsgs
      ? incomingMsgs
      : (incomingMsgs.length >= currentMsgs.length
          ? incomingMsgs.map((im, idx) => {
              const cm = currentMsgs[idx];
              const mergedResult = im.result || cm?.result
                ? { ...(cm?.result || {}), ...(im.result || {}), ...(cm?.result?.generatedImage?.dataUrl && !im.result?.generatedImage?.dataUrl ? { generatedImage: { ...(im.result?.generatedImage || {}), ...cm.result.generatedImage } } : {}) }
                : undefined;
              return {
                ...im,
                ...(mergedResult ? { result: mergedResult } : {}),
                ...(cm?.attachment?.previewUrl && im.attachment && !im.attachment.previewUrl
                  ? { attachment: { ...im.attachment, previewUrl: cm.attachment.previewUrl, data: cm.attachment.previewUrl } }
                  : {}),
              };
            })
          : currentMsgs);
    const resolvedResult = item.result || current?.result
      ? {
          ...(current?.result || {}),
          ...(item.result || {}),
          ...(current?.result?.generatedImage?.dataUrl && !item.result?.generatedImage?.dataUrl
            ? { generatedImage: { ...(item.result?.generatedImage || {}), ...current.result.generatedImage } }
            : {}),
        }
      : undefined;

    if (!current || (rawItem.timestamp && rawItem.timestamp >= (current.timestamp || 0))) {
      map.set(key, {
        id: item.id || current?.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        query: item.query,
        ...(rawItem.title !== undefined ? { title: String(rawItem.title).trim() } : current?.title ? { title: current.title } : {}),
        ...(item.type || current?.type ? { type: item.type || current.type } : {}),
        pinned: rawItem.pinned !== undefined ? Boolean(rawItem.pinned) : Boolean(current?.pinned),
        ...(resolvedMsgs ? { messages: resolvedMsgs } : {}),
        ...(resolvedResult ? { result: resolvedResult } : {}),
        language: rawItem.language || current?.language || "auto",
        mode: rawItem.mode || current?.mode || "ai",
        timestamp: rawItem.timestamp || current?.timestamp || Date.now(),
      });
    } else if (current) {
      map.set(key, {
        ...current,
        ...(resolvedMsgs ? { messages: resolvedMsgs } : {}),
        ...(resolvedResult ? { result: resolvedResult } : {}),
      });
    }
  }

  const merged = sortHistory(Array.from(map.values()));
  await persistMergedHistory(items, userId, merged);
  return merged;
}

export async function deleteUserHistoryItem(userId, itemId, email) {
  const { items, history } = await loadHistory(userId, email);
  await items.deleteOne({ userId, id: String(itemId) });
  invalidateUserContextCache(userId);
  return history.filter((item) => item.id !== itemId);
}

export async function updateUserHistoryItem(userId, { id, query, pinned, title, timestamp }, email) {
  const { items, history } = await loadHistory(userId, email);
  const normalizedQuery = query ? String(query).trim().toLowerCase() : "";
  const target = history.find((item) =>
    (id && item.id === id) ||
    (normalizedQuery && String(item.query || "").trim().toLowerCase() === normalizedQuery)
  );
  if (!target) return history;

  const updated = {
    ...target,
    ...(pinned !== undefined ? { pinned: Boolean(pinned) } : {}),
    ...(title !== undefined ? { title: String(title).trim() } : {}),
    timestamp: Math.max((target.timestamp || 0) + 1, timestamp || Date.now()),
  };
  const dedupeKey = getDedupeKey(target);
  const merged = sortHistory(history.map((item) => getDedupeKey(item) === dedupeKey ? updated : item));
  await persistMergedHistory(items, userId, merged);
  return merged;
}

export async function clearUserHistory(userId, email) {
  const { items } = await loadHistory(userId, email);
  await items.deleteMany({ userId });
  invalidateUserContextCache(userId);
  return [];
}
