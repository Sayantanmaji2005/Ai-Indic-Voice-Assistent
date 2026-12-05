import { NextResponse } from "next/server";
import {
    getUserHistory,
    addUserHistoryItem,
    syncUserHistoryList,
    updateUserHistoryItem,
    deleteUserHistoryItem,
    clearUserHistory,
} from "@/lib/server-history-store";

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get("email");

        if (!email) {
            return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 });
        }

        const history = await getUserHistory(email);
        return NextResponse.json({ success: true, history });
    } catch (error) {
        console.error("[API /api/history GET error]:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch history" }, { status: 500 });
    }
}

export async function POST(request) {
    try {
        const body = await request.json();
        const { email, item, items } = body;

        if (!email) {
            return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 });
        }

        if (Array.isArray(items)) {
            const updatedHistory = await syncUserHistoryList(email, items);
            return NextResponse.json({ success: true, history: updatedHistory });
        }

        if (!item || !item.query) {
            return NextResponse.json({ success: false, error: "Query item is required" }, { status: 400 });
        }

        const updatedHistory = await addUserHistoryItem(email, item);
        return NextResponse.json({ success: true, history: updatedHistory });
    } catch (error) {
        console.error("[API /api/history POST error]:", error);
        return NextResponse.json({ success: false, error: "Failed to save history item" }, { status: 500 });
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json();
        const { email, id, query, pinned, title, timestamp } = body;

        if (!email) {
            return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 });
        }

        if (!id && !query) {
            return NextResponse.json({ success: false, error: "Item id or query is required" }, { status: 400 });
        }

        const updatedHistory = await updateUserHistoryItem(email, { id, query, pinned, title, timestamp });
        return NextResponse.json({ success: true, history: updatedHistory });
    } catch (error) {
        console.error("[API /api/history PATCH error]:", error);
        return NextResponse.json({ success: false, error: "Failed to update history item" }, { status: 500 });
    }
}

export async function DELETE(request) {
    try {
        const body = await request.json();
        const { email, id, clearAll } = body;

        if (!email) {
            return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 });
        }

        if (clearAll) {
            const updatedHistory = await clearUserHistory(email);
            return NextResponse.json({ success: true, history: updatedHistory });
        }

        if (!id) {
            return NextResponse.json({ success: false, error: "Item id is required" }, { status: 400 });
        }

        const updatedHistory = await deleteUserHistoryItem(email, id);
        return NextResponse.json({ success: true, history: updatedHistory });
    } catch (error) {
        console.error("[API /api/history DELETE error]:", error);
        return NextResponse.json({ success: false, error: "Failed to delete history item" }, { status: 500 });
    }
}
