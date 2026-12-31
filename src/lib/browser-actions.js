/**
 * Voice Browser Action Parser & Media Resolver
 * Supports Level 1 (In-app YouTube/Spotify player + browser tab launch)
 * and Level 2 (Local Windows PC Companion runner).
 */

export const KNOWN_SITE_CATALOG = {
  youtube: {
    name: "YouTube",
    url: "https://www.youtube.com",
    searchUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    aliases: ["youtube", "you tube", "yt", "यूट्यूब", "ইউটিউব"],
  },
  instagram: {
    name: "Instagram",
    url: "https://www.instagram.com",
    aliases: ["instagram", "insta", "snsta", "instgram", "ig", "इंस्टाग्राम", "ইনস্টাগ্রাম"],
  },
  facebook: {
    name: "Facebook",
    url: "https://www.facebook.com",
    aliases: ["facebook", "face book", "fb", "फेसबुक", "ফেসবুক"],
  },
  spotify: {
    name: "Spotify",
    url: "https://open.spotify.com",
    deepLink: (q) => (q ? `spotify:search:${encodeURIComponent(q)}` : "spotify:"),
    searchUrl: (q) => `https://open.spotify.com/search/${encodeURIComponent(q)}`,
    aliases: ["spotify", "sportify", "spotyfy", "स्पॉटिफाई", "স্পটিফাই"],
  },
  whatsapp: {
    name: "WhatsApp Web",
    url: "https://web.whatsapp.com",
    aliases: ["whatsapp", "whats app", "wp", "व्हाट्सएप", "হোয়াটসঅ্যাপ"],
  },
  gmail: {
    name: "Gmail",
    url: "https://mail.google.com",
    aliases: ["gmail", "g mail", "email", "mail"],
  },
  maps: {
    name: "Google Maps",
    url: "https://maps.google.com",
    searchUrl: (q) => `https://www.google.com/maps/search/${encodeURIComponent(q)}`,
    aliases: ["google maps", "maps", "map", "navigation"],
  },
  github: {
    name: "GitHub",
    url: "https://github.com",
    aliases: ["github", "git hub"],
  },
  twitter: {
    name: "X (Twitter)",
    url: "https://x.com",
    aliases: ["twitter", "x.com"],
  },
  linkedin: {
    name: "LinkedIn",
    url: "https://www.linkedin.com",
    aliases: ["linkedin", "linked in"],
  },
  netflix: {
    name: "Netflix",
    url: "https://www.netflix.com",
    aliases: ["netflix"],
  },
  primevideo: {
    name: "Prime Video",
    url: "https://www.primevideo.com",
    aliases: ["prime video", "amazon prime"],
  },
  amazon: {
    name: "Amazon",
    url: "https://www.amazon.in",
    searchUrl: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`,
    aliases: ["amazon"],
  },
  flipkart: {
    name: "Flipkart",
    url: "https://www.flipkart.com",
    searchUrl: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["flipkart"],
  },
  google: {
    name: "Google",
    url: "https://www.google.com",
    searchUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["google"],
  },
};

const OPEN_VERB_RX = /\b(?:open|okpen|launch|start|go\s+to|visit|load|show\s+me|kholo|khol|chalu\s+karo|open\s+karo|khule\s+dao|kholo\s+to)\b|(?:खोलो|खोल|चलाओ|ओपन|খোলো|খুলে\s+দাও)/i;
const PLAY_VERB_RX = /\b(?:play|bajao|baja|chalao|chala|sunao|suno|listen\s+to|put\s+on|chalau)\b|(?:बजाओ|चलाओ|सुनाओ|बजा|বাজাও|চালাও|শোনাও)/i;
const MUSIC_NOUN_RX = /\b(?:music|song|songs|gaana|gana|track|beats|lofi|lo-fi|playlist|video|videos|gaan)\b|(?:गाना|गाने|संगीत|म्यूजिक|ভিডিও|গান)/i;

function findSiteEntry(text) {
  const lower = String(text || "").toLowerCase();
  for (const [key, entry] of Object.entries(KNOWN_SITE_CATALOG)) {
    for (const alias of entry.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, "i").test(lower)) {
        return { key, entry, matchedAlias: alias };
      }
    }
  }
  return null;
}

function cleanMediaQuery(rawText, matchedAlias = "") {
  let q = String(rawText || "").trim();
  const stripPatterns = [
    /\b(?:hey|hay|hi|ok|okay|please|bro|indica)\b/gi,
    /\b(?:open|okpen|launch|start|play|bajao|baja|chalao|chala|sunao|kholo|khol|karo|karke|kar\s+ke|kardo|kar\s+do|kore|diye|de|do|on|in|pe|par|me|mein|and|then|to|the|for\s+me|khule\s+dao)\b/gi,
    /(?:खोलो|बजाओ|चलाओ|सुनाओ|करो|करके|दो|पे|पर|में|और|খোলো|বাজাও|চালাও|শোনাও|করে|দাও)/gi,
  ];
  if (matchedAlias) {
    const escaped = matchedAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    q = q.replace(new RegExp(`\\b${escaped}\\b`, "gi"), " ");
  }
  for (const rx of stripPatterns) {
    q = q.replace(rx, " ");
  }
  q = q.replace(/[.!?,।]+/g, " ").replace(/\s+/g, " ").trim();
  if (/^(?:some\s+)?(?:music|song|songs|gaana|gana|gaan|video|videos|anything)$/i.test(q)) {
    return "trending bollywood lofi chill hits";
  }
  return q;
}

export function isSafeActionUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000 || /[\r\n\s"'`<>|;$]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "spotify:";
  } catch {
    return /^spotify:(?:track|album|playlist|artist|search):[A-Za-z0-9%._+-]+$/i.test(trimmed) || trimmed === "spotify:";
  }
}

export function detectBrowserActionIntent(rawText = "") {
  const clean = String(rawText || "").trim();
  if (!clean) return null;

  const hasOpen = OPEN_VERB_RX.test(clean);
  const hasPlay = PLAY_VERB_RX.test(clean);
  const hasMusic = MUSIC_NOUN_RX.test(clean);
  const siteMatch = findSiteEntry(clean);

  // Explicit domain request e.g. "open reddit.com" or "open vercel.com"
  const domainMatch = clean.match(/\b([a-z0-9-]+\.(?:com|in|org|io|ai|app|net|co\.in|edu|gov))\b/i);

  if (siteMatch) {
    const { key, entry, matchedAlias } = siteMatch;
    if (key === "spotify" && (hasPlay || hasMusic || hasOpen)) {
      const q = cleanMediaQuery(clean, matchedAlias);
      const wantsPlay = hasPlay || hasMusic;
      return {
        type: wantsPlay ? "spotify_play" : "open_site",
        siteKey: "spotify",
        siteName: "Spotify",
        query: q,
        url: q ? entry.searchUrl(q) : entry.url,
        deepLinkUrl: entry.deepLink(q),
      };
    }

    if (key === "youtube" && (hasPlay || hasMusic)) {
      const q = cleanMediaQuery(clean, matchedAlias);
      return {
        type: "youtube_play",
        siteKey: "youtube",
        siteName: "YouTube",
        query: q || "top trending music",
        url: entry.searchUrl(q || "top trending music"),
      };
    }

    if (hasOpen || hasPlay) {
      const q = cleanMediaQuery(clean, matchedAlias);
      return {
        type: "open_site",
        siteKey: key,
        siteName: entry.name,
        query: q,
        url: q && entry.searchUrl ? entry.searchUrl(q) : entry.url,
        ...(entry.deepLink ? { deepLinkUrl: entry.deepLink(q) } : {}),
      };
    }
  }

  // Generic "play <song/music>" without naming a platform -> play via YouTube embed + link!
  if (hasPlay && (hasMusic || clean.split(/\s+/).length <= 8)) {
    const q = cleanMediaQuery(clean);
    if (q) {
      return {
        type: "youtube_play",
        siteKey: "youtube",
        siteName: "YouTube",
        query: q,
        url: KNOWN_SITE_CATALOG.youtube.searchUrl(q),
      };
    }
  }

  if (hasOpen && domainMatch?.[1]) {
    const host = domainMatch[1].toLowerCase();
    return {
      type: "open_site",
      siteKey: host,
      siteName: host,
      query: "",
      url: `https://${host}`,
    };
  }

  return null;
}

export function normalizeBrainBrowserAction(rawAction) {
  if (!rawAction || typeof rawAction !== "object") return null;
  const rawType = String(rawAction.type || "").toLowerCase().trim();
  const target = String(rawAction.target || rawAction.site || "").trim();
  const query = String(rawAction.query || "").trim().slice(0, 140);
  if (!rawType && !target) return null;

  const siteMatch = findSiteEntry(target) || findSiteEntry(rawType);
  if (rawType === "youtube_play" || (siteMatch?.key === "youtube" && query)) {
    const q = query || "top trending music";
    return {
      type: "youtube_play",
      siteKey: "youtube",
      siteName: "YouTube",
      query: q,
      url: KNOWN_SITE_CATALOG.youtube.searchUrl(q),
    };
  }

  if (rawType === "spotify_play" || siteMatch?.key === "spotify") {
    const isPlay = rawType === "spotify_play" || Boolean(query);
    return {
      type: isPlay ? "spotify_play" : "open_site",
      siteKey: "spotify",
      siteName: "Spotify",
      query,
      url: query ? KNOWN_SITE_CATALOG.spotify.searchUrl(query) : KNOWN_SITE_CATALOG.spotify.url,
      deepLinkUrl: KNOWN_SITE_CATALOG.spotify.deepLink(query),
    };
  }

  if (siteMatch) {
    const { key, entry } = siteMatch;
    return {
      type: "open_site",
      siteKey: key,
      siteName: entry.name,
      query,
      url: query && entry.searchUrl ? entry.searchUrl(query) : entry.url,
      ...(entry.deepLink ? { deepLinkUrl: entry.deepLink(query) } : {}),
    };
  }

  const rawUrl = String(rawAction.url || "").trim();
  if (isSafeActionUrl(rawUrl)) {
    return {
      type: "open_site",
      siteKey: target || "web",
      siteName: target || "Website",
      query,
      url: rawUrl,
    };
  }

  if (/^[a-z0-9-]+\.[a-z]{2,}(?:\.[a-z]{2,})?$/i.test(target)) {
    return {
      type: "open_site",
      siteKey: target.toLowerCase(),
      siteName: target,
      query,
      url: `https://${target.toLowerCase()}`,
    };
  }

  return null;
}

async function resolveYouTubeVideoId(query) {
  const q = String(query || "").trim();
  if (!q) return null;

  // 1. Direct lightweight YouTube HTML search scrape for first watch?v= ID
  try {
    const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(3800),
    });
    if (res.ok) {
      const html = await res.text();
      const match = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
      if (match?.[1]) {
        return match[1];
      }
    }
  } catch {
    // fallback to Tavily below
  }

  // 2. Fallback via Tavily API if configured
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (tavilyKey) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: `site:youtube.com/watch ${q}`,
          max_results: 3,
          search_depth: "basic",
        }),
        signal: AbortSignal.timeout(3800),
      });
      if (res.ok) {
        const data = await res.json();
        for (const item of data?.results || []) {
          const m = String(item?.url || "").match(/[?&]v=([A-Za-z0-9_-]{11})/);
          if (m?.[1]) return m[1];
        }
      }
    } catch {
      // ignore
    }
  }

  return null;
}

async function resolveSpotifyEntity(query) {
  const q = String(query || "").trim();
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (!q || !tavilyKey) return null;

  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: `site:open.spotify.com ${q}`,
        max_results: 4,
        search_depth: "basic",
      }),
      signal: AbortSignal.timeout(3800),
    });
    if (res.ok) {
      const data = await res.json();
      for (const item of data?.results || []) {
        const m = String(item?.url || "").match(/open\.spotify\.com\/(track|playlist|album)\/([A-Za-z0-9]+)/i);
        if (m?.[1] && m?.[2]) {
          return { kind: m[1].toLowerCase(), id: m[2], title: item.title || q };
        }
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function resolveMediaActionDetails(action) {
  if (!action) return null;
  const resolved = { ...action };

  if (action.type === "youtube_play") {
    const videoId = await resolveYouTubeVideoId(action.query || "trending music");
    if (videoId) {
      resolved.videoId = videoId;
      resolved.url = `https://www.youtube.com/watch?v=${videoId}&autoplay=1`;
      resolved.embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
      resolved.title = action.query ? `${action.query} — YouTube` : "YouTube Player";
    } else {
      resolved.title = action.query ? `YouTube Search: ${action.query}` : "YouTube";
    }
    return resolved;
  }

  if (action.type === "spotify_play") {
    const q = action.query || "trending bollywood hits";
    const [spEntity, backupYtId] = await Promise.all([
      resolveSpotifyEntity(q),
      resolveYouTubeVideoId(`${q} audio`),
    ]);

    if (spEntity) {
      resolved.url = `https://open.spotify.com/${spEntity.kind}/${spEntity.id}`;
      resolved.embedUrl = `https://open.spotify.com/embed/${spEntity.kind}/${spEntity.id}?utm_source=generator`;
      resolved.deepLinkUrl = `spotify:${spEntity.kind}:${spEntity.id}`;
      resolved.title = spEntity.title || `${q} — Spotify`;
    } else {
      resolved.url = KNOWN_SITE_CATALOG.spotify.searchUrl(q);
      resolved.deepLinkUrl = KNOWN_SITE_CATALOG.spotify.deepLink(q);
      resolved.title = `Spotify: ${q}`;
      if (backupYtId) {
        // Also provide instant playable YouTube audio embed right inside Indica while Spotify opens!
        resolved.embedUrl = `https://www.youtube.com/embed/${backupYtId}?autoplay=1&rel=0`;
        resolved.embedLabel = "Instant Music Stream";
      }
    }
    return resolved;
  }

  resolved.title = action.siteName || "Browser Action";
  return resolved;
}
