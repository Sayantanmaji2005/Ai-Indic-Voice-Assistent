import { getMongoDb } from "@/lib/mongodb";
import { mergeMemoryNotes } from "@/lib/live-brain";

const MAX_MEMORY_NOTES = 400;
let memoryIndexPromise;

async function getMemoryCollection() {
  const db = await getMongoDb();
  if (!memoryIndexPromise) {
    memoryIndexPromise = db
      .collection("user_memory")
      .createIndex({ userId: 1 }, { unique: true, name: "user_memory_userId_unique" })
      .catch((error) => {
        memoryIndexPromise = null;
        throw error;
      });
  }
  await memoryIndexPromise;
  return db.collection("user_memory");
}

function sanitizeNotes(notes) {
  if (!Array.isArray(notes)) return [];
  return notes
    .map((n) => String(n || "").trim())
    .filter((n) => n.length >= 4 && n.length <= 240)
    .slice(-MAX_MEMORY_NOTES);
}

export async function getUserBrainNotes(userId) {
  if (!userId) return [];
  const col = await getMemoryCollection();
  const doc = await col.findOne({ userId: String(userId) });
  return sanitizeNotes(doc?.brainNotes);
}

export async function saveUserBrainNotes(userId, incomingNotes = [], { replaceAll = false } = {}) {
  if (!userId) return [];
  const col = await getMemoryCollection();
  const key = String(userId);
  const existingDoc = replaceAll ? null : await col.findOne({ userId: key });
  const existing = sanitizeNotes(existingDoc?.brainNotes);
  const cleanIncoming = sanitizeNotes(incomingNotes);

  const nextNotes = replaceAll
    ? cleanIncoming
    : mergeMemoryNotes(existing, cleanIncoming, MAX_MEMORY_NOTES);

  await col.updateOne(
    { userId: key },
    {
      $set: {
        userId: key,
        brainNotes: nextNotes,
        updatedAt: Date.now(),
      },
    },
    { upsert: true }
  );
  return nextNotes;
}

export async function deleteUserBrainNote(userId, noteText) {
  if (!userId) return [];
  const col = await getMemoryCollection();
  const key = String(userId);
  const existingDoc = await col.findOne({ userId: key });
  const existing = sanitizeNotes(existingDoc?.brainNotes);
  const target = String(noteText || "").trim();
  const nextNotes = target ? existing.filter((n) => n !== target) : [];

  await col.updateOne(
    { userId: key },
    {
      $set: {
        userId: key,
        brainNotes: nextNotes,
        updatedAt: Date.now(),
      },
    },
    { upsert: true }
  );
  return nextNotes;
}
