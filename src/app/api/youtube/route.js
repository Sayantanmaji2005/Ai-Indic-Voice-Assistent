import { NextResponse } from "next/server";
import {
  buildYouTubeEmbedUrl,
  extractYouTubeVideoId,
  fetchYouTubeOEmbed,
  resolveMediaActionDetails,
  searchYouTubeVideos,
} from "@/lib/browser-actions";

const YOUTUBE_PROXY_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store, max-age=0",
};

function jsonResponse(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: YOUTUBE_PROXY_HEADERS,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: YOUTUBE_PROXY_HEADERS,
  });
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const query = String(searchParams.get("q") || searchParams.get("query") || "").trim();
    const rawIdOrUrl = String(searchParams.get("v") || searchParams.get("videoId") || searchParams.get("url") || "").trim();
    const limit = Math.min(Math.max(Number(searchParams.get("limit") || 5), 1), 10);

    const videoId = extractYouTubeVideoId(rawIdOrUrl);
    if (videoId) {
      const metadata = await fetchYouTubeOEmbed(videoId);
      return jsonResponse({
        ok: Boolean(metadata),
        mode: "metadata",
        videoId,
        embedUrl: buildYouTubeEmbedUrl(videoId),
        metadata,
      });
    }

    if (!query) {
      return jsonResponse(
        { ok: false, error: "Provide a 'q' search query or 'v'/'url' video identifier." },
        400
      );
    }

    const results = await searchYouTubeVideos(query, limit);
    return jsonResponse({
      ok: true,
      mode: "search",
      query,
      count: results.length,
      primary: results[0] || null,
      results,
    });
  } catch (error) {
    console.error("YouTube GET proxy error:", error);
    return jsonResponse(
      { ok: false, error: error?.message || "YouTube lookup failed." },
      500
    );
  }
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "search").toLowerCase().trim();
    const query = String(body?.query || body?.q || "").trim();
    const rawIdOrUrl = String(body?.videoId || body?.v || body?.url || "").trim();
    const limit = Math.min(Math.max(Number(body?.limit || 5), 1), 10);

    if (action === "metadata") {
      const videoId = extractYouTubeVideoId(rawIdOrUrl || query);
      if (!videoId) {
        return jsonResponse({ ok: false, error: "Valid YouTube videoId or URL required." }, 400);
      }
      const metadata = await fetchYouTubeOEmbed(videoId);
      return jsonResponse({
        ok: Boolean(metadata),
        mode: "metadata",
        videoId,
        embedUrl: buildYouTubeEmbedUrl(videoId),
        metadata,
      });
    }

    if (action === "resolve") {
      const siteKey = String(body?.siteKey || "youtube").trim();
      const targetQuery = query || "trending music";
      const resolved = await resolveMediaActionDetails({
        type: siteKey === "spotify" ? "spotify_play" : "youtube_play",
        siteKey,
        siteName: siteKey === "ytmusic" ? "YouTube Music" : siteKey === "spotify" ? "Spotify" : "YouTube",
        query: targetQuery,
      });
      return jsonResponse({
        ok: Boolean(resolved),
        mode: "resolve",
        action: resolved,
      });
    }

    if (!query) {
      return jsonResponse({ ok: false, error: "Search query is required." }, 400);
    }

    const results = await searchYouTubeVideos(query, limit);
    return jsonResponse({
      ok: true,
      mode: "search",
      query,
      count: results.length,
      primary: results[0] || null,
      results,
    });
  } catch (error) {
    console.error("YouTube POST proxy error:", error);
    return jsonResponse(
      { ok: false, error: error?.message || "YouTube proxy request failed." },
      500
    );
  }
}
