import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/server-auth";
import {
  getUserBrainNotes,
  saveUserBrainNotes,
  deleteUserBrainNote,
} from "@/lib/server-memory-store";

function unauthorized() {
  return NextResponse.json(
    { success: false, error: "Sign in to access saved personal memory." },
    { status: 401 }
  );
}

export async function GET(request) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();
    const brainNotes = await getUserBrainNotes(user.id);
    return NextResponse.json({ success: true, brainNotes });
  } catch (error) {
    console.error("[API /api/memory GET error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load memory" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();
    const body = await request.json();
    const { notes, replaceAll } = body;
    if (!Array.isArray(notes)) {
      return NextResponse.json(
        { success: false, error: "Notes array is required" },
        { status: 400 }
      );
    }
    const brainNotes = await saveUserBrainNotes(user.id, notes, {
      replaceAll: Boolean(replaceAll),
    });
    return NextResponse.json({ success: true, brainNotes });
  } catch (error) {
    console.error("[API /api/memory POST error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to save memory" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();
    const body = await request.json().catch(() => ({}));
    const brainNotes = await deleteUserBrainNote(user.id, body.note || "");
    return NextResponse.json({ success: true, brainNotes });
  } catch (error) {
    console.error("[API /api/memory DELETE error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update memory" },
      { status: 500 }
    );
  }
}
