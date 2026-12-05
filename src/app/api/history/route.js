import { NextResponse } from "next/server";
import {
    getUserHistory,
    addUserHistoryItem,
    syncUserHistoryList,
    updateUserHistoryItem,
    deleteUserHistoryItem,
    clearUserHistory,
} from "@/lib/server-history-store";
import { getAuthenticatedUser } from "@/lib/server-auth";

function unauthorized() {
    return NextResponse.json({ success: false, error: "Sign in to access saved history." }, { status: 401 });
}

export async function GET(request) {
    try {
        const user = getAuthenticatedUser(request);
        if (!user) return unauthorized();
        const history = await getUserHistory(user.id, user.email);
        return NextResponse.json({ success: true, history });
    } catch (error) {
        console.error("[API /api/history GET error]:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch history" }, { status: 500 });
    }
}

export async function POST(request) {
    try {
        const user = getAuthenticatedUser(request);
        if (!user) return unauthorized();
        const body = await request.json();
        const { item, items } = body;

        if (Array.isArray(items)) {
            const updatedHistory = await syncUserHistoryList(user.id, items, user.email);
            return NextResponse.json({ success: true, history: updatedHistory });
        }

        if (!item || !item.query) {
            return NextResponse.json({ success: false, error: "Query item is required" }, { status: 400 });
        }

        const updatedHistory = await addUserHistoryItem(user.id, item, user.email);
        return NextResponse.json({ success: true, history: updatedHistory });
    } catch (error) {
        console.error("[API /api/history POST error]:", error);
        return NextResponse.json({ success: false, error: "Failed to save history item" }, { status: 500 });
    }
}

export async function PATCH(request) {
    try {
        const user = getAuthenticatedUser(request);
        if (!user) return unauthorized();
        const body = await request.json();
        const { id, query, pinned, title, timestamp } = body;

        if (!id && !query) {
            return NextResponse.json({ success: false, error: "Item id or query is required" }, { status: 400 });
        }

        const updatedHistory = await updateUserHistoryItem(user.id, { id, query, pinned, title, timestamp }, user.email);
        return NextResponse.json({ success: true, history: updatedHistory });
    } catch (error) {
        console.error("[API /api/history PATCH error]:", error);
        return NextResponse.json({ success: false, error: "Failed to update history item" }, { status: 500 });
    }
}

export async function DELETE(request) {
    try {
        const user = getAuthenticatedUser(request);
        if (!user) return unauthorized();
        const body = await request.json();
        const { id, clearAll } = body;

        if (clearAll) {
            const updatedHistory = await clearUserHistory(user.id, user.email);
            return NextResponse.json({ success: true, history: updatedHistory });
        }

        if (!id) {
            return NextResponse.json({ success: false, error: "Item id is required" }, { status: 400 });
        }

        const updatedHistory = await deleteUserHistoryItem(user.id, id, user.email);
        return NextResponse.json({ success: true, history: updatedHistory });
    } catch (error) {
        console.error("[API /api/history DELETE error]:", error);
        return NextResponse.json({ success: false, error: "Failed to delete history item" }, { status: 500 });
    }
}
