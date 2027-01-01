/**
 * Voice Browser Action Parser & High-Accuracy Network Media/Platform Resolver
 * Supports Level 1 (Official In-App YouTube/Spotify Embeds + Browser Tab Launch)
 * and Level 2 (Local Windows PC Companion runner).
 */

const BROWSER_FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9,hi;q=0.8,bn;q=0.8",
};

export const KNOWN_SITE_CATALOG = {
  ytmusic: {
    name: "YouTube Music",
    url: "https://music.youtube.com",
    domain: "music.youtube.com",
    searchUrl: (q) => `https://music.youtube.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["youtube music", "yt music", "ytmusic", "यूट्यूब म्यूजिक", "ইউটিউব মিউজিক"],
  },
  youtube: {
    name: "YouTube",
    url: "https://www.youtube.com",
    domain: "youtube.com",
    searchUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    aliases: ["youtube", "you tube", "yt", "यूट्यूब", "ইউটিউব"],
  },
  spotify: {
    name: "Spotify",
    url: "https://open.spotify.com",
    domain: "open.spotify.com",
    deepLink: (q) => (q ? `spotify:search:${encodeURIComponent(q)}` : "spotify:"),
    searchUrl: (q) => `https://open.spotify.com/search/${encodeURIComponent(q)}`,
    aliases: ["spotify", "sportify", "spotyfy", "स्पॉटिफाई", "স্পটিফাই"],
  },
  jiosaavn: {
    name: "JioSaavn",
    url: "https://www.jiosaavn.com",
    domain: "jiosaavn.com",
    searchUrl: (q) => `https://www.jiosaavn.com/search/song/${encodeURIComponent(q)}`,
    aliases: ["jiosaavn", "jio saavn", "saavn", "जियोसावन"],
  },
  gaana: {
    name: "Gaana",
    url: "https://gaana.com",
    domain: "gaana.com",
    searchUrl: (q) => `https://gaana.com/search/${encodeURIComponent(q)}`,
    aliases: ["gaana.com", "gaana app"],
  },
  soundcloud: {
    name: "SoundCloud",
    url: "https://soundcloud.com",
    domain: "soundcloud.com",
    searchUrl: (q) => `https://soundcloud.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["soundcloud", "sound cloud"],
  },
  instagram: {
    name: "Instagram",
    url: "https://www.instagram.com",
    domain: "instagram.com",
    searchUrl: (q) => {
      const handle = cleanSocialHandle(q);
      return handle
        ? `https://www.instagram.com/${encodeURIComponent(handle)}/`
        : `https://www.instagram.com/explore/tags/${encodeURIComponent(q.replace(/\s+/g, ""))}/`;
    },
    aliases: ["instagram", "insta", "snsta", "instgram", "ig", "इंस्टाग्राम", "ইনস্টাগ্রাম"],
  },
  facebook: {
    name: "Facebook",
    url: "https://www.facebook.com",
    domain: "facebook.com",
    searchUrl: (q) => `https://www.facebook.com/search/top/?q=${encodeURIComponent(q)}`,
    aliases: ["facebook", "face book", "fb", "फेसबुक", "ফেসবুক"],
  },
  twitter: {
    name: "X (Twitter)",
    url: "https://x.com",
    domain: "x.com",
    searchUrl: (q) => {
      const handle = cleanSocialHandle(q);
      return handle ? `https://x.com/${encodeURIComponent(handle)}` : `https://x.com/search?q=${encodeURIComponent(q)}`;
    },
    aliases: ["twitter", "x.com", "twiter", "ट्विटर", "টুইটার"],
  },
  threads: {
    name: "Threads",
    url: "https://www.threads.net",
    domain: "threads.net",
    searchUrl: (q) => {
      const handle = cleanSocialHandle(q);
      return handle
        ? `https://www.threads.net/@${encodeURIComponent(handle)}`
        : `https://www.threads.net/search?q=${encodeURIComponent(q)}`;
    },
    aliases: ["threads", "thread app", "threads.net", "थ्रेड्स"],
  },
  reddit: {
    name: "Reddit",
    url: "https://www.reddit.com",
    domain: "reddit.com",
    searchUrl: (q) => {
      const subMatch = String(q || "").match(/^r\/([A-Za-z0-9_]+)$/i);
      return subMatch
        ? `https://www.reddit.com/r/${encodeURIComponent(subMatch[1])}/`
        : `https://www.reddit.com/search/?q=${encodeURIComponent(q)}`;
    },
    aliases: ["reddit", "redit", "रेडिट", "রেডিট"],
  },
  linkedin: {
    name: "LinkedIn",
    url: "https://www.linkedin.com",
    domain: "linkedin.com",
    searchUrl: (q) => `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(q)}`,
    aliases: ["linkedin", "linked in", "लिंक्डइन"],
  },
  snapchat: {
    name: "Snapchat",
    url: "https://web.snapchat.com",
    domain: "snapchat.com",
    searchUrl: (q) => `https://www.snapchat.com/add/${encodeURIComponent(cleanSocialHandle(q) || q.replace(/\s+/g, ""))}`,
    aliases: ["snapchat", "snap chat", "स्नैपचैट", "স্ন্যাপচ্যাট"],
  },
  pinterest: {
    name: "Pinterest",
    url: "https://www.pinterest.com",
    domain: "pinterest.com",
    searchUrl: (q) => `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`,
    aliases: ["pinterest", "pintrest", "पिनटेरेस्ट"],
  },
  quora: {
    name: "Quora",
    url: "https://www.quora.com",
    domain: "quora.com",
    searchUrl: (q) => `https://www.quora.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["quora", "कोरा"],
  },
  twitch: {
    name: "Twitch",
    url: "https://www.twitch.tv",
    domain: "twitch.tv",
    searchUrl: (q) => `https://www.twitch.tv/search?term=${encodeURIComponent(q)}`,
    aliases: ["twitch", "ट्विच"],
  },
  whatsapp: {
    name: "WhatsApp Web",
    url: "https://web.whatsapp.com",
    domain: "web.whatsapp.com",
    aliases: ["whatsapp", "whats app", "whatapp", "wp", "व्हाट्सएप", "হোয়াটসঅ্যাপ"],
  },
  telegram: {
    name: "Telegram Web",
    url: "https://web.telegram.org",
    domain: "telegram.org",
    searchUrl: (q) => `https://t.me/${encodeURIComponent(cleanSocialHandle(q) || q.replace(/\s+/g, ""))}`,
    aliases: ["telegram", "tele gram", "टेलीग्राम", "টেলিগ্রাম"],
  },
  discord: {
    name: "Discord",
    url: "https://discord.com/app",
    domain: "discord.com",
    aliases: ["discord", "डिस्कॉर्ड", "ডিসকর্ড"],
  },
  gmail: {
    name: "Gmail",
    url: "https://mail.google.com",
    domain: "mail.google.com",
    searchUrl: (q) => `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(q)}`,
    aliases: ["gmail", "g mail", "google mail", "email", "mail"],
  },
  drive: {
    name: "Google Drive",
    url: "https://drive.google.com",
    domain: "drive.google.com",
    searchUrl: (q) => `https://drive.google.com/drive/search?q=${encodeURIComponent(q)}`,
    aliases: ["google drive", "gdrive"],
  },
  maps: {
    name: "Google Maps",
    url: "https://maps.google.com",
    domain: "google.com/maps",
    searchUrl: (q) => `https://www.google.com/maps/search/${encodeURIComponent(q)}`,
    aliases: ["google maps", "maps", "map", "navigation", "मैप्स", "ম্যাপ"],
  },
  github: {
    name: "GitHub",
    url: "https://github.com",
    domain: "github.com",
    searchUrl: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["github", "git hub", "गिटहब"],
  },
  netflix: {
    name: "Netflix",
    url: "https://www.netflix.com",
    domain: "netflix.com",
    searchUrl: (q) => `https://www.netflix.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["netflix", "नेटफ्लिक्स"],
  },
  primevideo: {
    name: "Prime Video",
    url: "https://www.primevideo.com",
    domain: "primevideo.com",
    searchUrl: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodeURIComponent(q)}`,
    aliases: ["prime video", "amazon prime", "amazon prime video", "प्राइम वीडियो"],
  },
  hotstar: {
    name: "JioHotstar",
    url: "https://www.hotstar.com",
    domain: "hotstar.com",
    searchUrl: (q) => `https://www.hotstar.com/in/explore?search_query=${encodeURIComponent(q)}`,
    aliases: ["hotstar", "jiohotstar", "jio hotstar", "disney hotstar", "हॉटस्टार"],
  },
  amazon: {
    name: "Amazon",
    url: "https://www.amazon.in",
    domain: "amazon.in",
    searchUrl: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`,
    aliases: ["amazon", "अमेज़न", "আমাজন"],
  },
  flipkart: {
    name: "Flipkart",
    url: "https://www.flipkart.com",
    domain: "flipkart.com",
    searchUrl: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["flipkart", "फ्लिपकार्ट", "ফ্লিপকার্ট"],
  },
  myntra: {
    name: "Myntra",
    url: "https://www.myntra.com",
    domain: "myntra.com",
    searchUrl: (q) => `https://www.myntra.com/${encodeURIComponent(q.replace(/\s+/g, "-"))}`,
    aliases: ["myntra", "मिंत्रा"],
  },
  zomato: {
    name: "Zomato",
    url: "https://www.zomato.com",
    domain: "zomato.com",
    aliases: ["zomato", "ज़ोमैटो"],
  },
  swiggy: {
    name: "Swiggy",
    url: "https://www.swiggy.com",
    domain: "swiggy.com",
    aliases: ["swiggy", "स्विगी"],
  },
  wikipedia: {
    name: "Wikipedia",
    url: "https://en.wikipedia.org",
    domain: "en.wikipedia.org",
    searchUrl: (q) => `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`,
    aliases: ["wikipedia", "wiki", "विकिपीडिया", "উইকিপিডিয়া"],
  },
  chatgpt: {
    name: "ChatGPT",
    url: "https://chatgpt.com",
    domain: "chatgpt.com",
    searchUrl: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`,
    aliases: ["chatgpt", "chat gpt", "openai"],
  },
  claude: {
    name: "Claude",
    url: "https://claude.ai",
    domain: "claude.ai",
    aliases: ["claude ai", "claude.ai"],
  },
  perplexity: {
    name: "Perplexity",
    url: "https://www.perplexity.ai",
    domain: "perplexity.ai",
    searchUrl: (q) => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}`,
    aliases: ["perplexity", "perplexity ai"],
  },
  canva: {
    name: "Canva",
    url: "https://www.canva.com",
    domain: "canva.com",
    aliases: ["canva"],
  },
  notion: {
    name: "Notion",
    url: "https://www.notion.so",
    domain: "notion.so",
    aliases: ["notion"],
  },
  google: {
    name: "Google",
    url: "https://www.google.com",
    domain: "google.com",
    searchUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    aliases: ["google", "गूगल", "গুগল"],
  },
};

// Pre-sort aliases longest-first so multi-word entries ("youtube music", "google maps", "amazon prime")
// always match before generic base names ("youtube", "google", "amazon").
const SORTED_ALIAS_INDEX = Object.entries(KNOWN_SITE_CATALOG)
  .flatMap(([key, entry]) =>
    entry.aliases.map((alias) => ({
      key,
      entry,
      alias,
      escaped: alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    }))
  )
  .sort((a, b) => b.alias.length - a.alias.length);

const OPEN_VERB_RX = /\b(?:open|okpen|opn|launch|start|go\s+to|visit|load|browse|search|find|check|show\s+me|kholo|khol|chalu\s+karo|open\s+karo|khule\s+dao|kholo\s+to|dekhao|dhundo)\b|(?:खोलो|खोल|चलाओ|ओपन|सर्च|ढूंढो|दिखाओ|খোলো|খুলে\s+দাও|সার্চ|দেখাও)/i;
const PLAY_VERB_RX = /\b(?:play|bajao|baja|chalao|chala|sunao|suno|listen\s+to|put\s+on|chalau|stream)\b|(?:बजाओ|चलाओ|सुनाओ|बजा|বাজাও|চালাও|শোনাও)/i;
const MUSIC_NOUN_RX = /\b(?:music|song|songs|gaana|gana|track|beats|lofi|lo-fi|playlist|video|videos|gaan|podcast)\b|(?:गाना|गाने|संगीत|म्यूजिक|ভিডিও|গান)/i;

function cleanSocialHandle(raw = "") {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("@") && /^@[A-Za-z0-9._-]{2,40}$/.test(trimmed)) {
    return trimmed.slice(1);
  }
  if (/^[A-Za-z0-9._-]{2,35}$/.test(trimmed) && /[._0-9]/.test(trimmed)) {
    return trimmed;
  }
  return "";
}

function findSiteEntry(text) {
  const lower = String(text || "").toLowerCase();
  if (!lower) return null;
  for (const item of SORTED_ALIAS_INDEX) {
    if (new RegExp(`(?:^|\\b)${item.escaped}(?:\\b|$)`, "i").test(lower)) {
      return { key: item.key, entry: item.entry, matchedAlias: item.alias };
    }
  }
  return null;
}

function cleanMediaQuery(rawText, matchedAlias = "") {
  let q = String(rawText || "").trim();
  const stripPatterns = [
    /\b(?:hey|hay|hi|ok|okay|please|bro|indica)\b/gi,
    /\b(?:open|okpen|opn|launch|start|play|bajao|baja|chalao|chala|sunao|browse|search|find|check|show|kholo|khol|karo|karke|kar\s+ke|kardo|kar\s+do|kore|diye|de|do|on|in|pe|par|me|mein|and|then|to|the|for\s+me|khule\s+dao|dekhao|profile|page|account|channel|website|site|app)\b/gi,
    /(?:खोलो|बजाओ|चलाओ|सुनाओ|करो|करके|दो|पे|पर|में|और|दिखाओ|प्रोफाइल|पेज|सर्च|খোলো|বাজাও|চালাও|শোনাও|করে|দাও|দেখাও)/gi,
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

export function extractYouTubeVideoId(input = "") {
  const str = String(input || "").trim();
  if (!str) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(str)) return str;
  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/live\/([A-Za-z0-9_-]{11})/,
    /"videoId":"([A-Za-z0-9_-]{11})"/,
  ];
  for (const rx of patterns) {
    const match = str.match(rx);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function buildYouTubeEmbedUrl(videoId, { autoplay = true } = {}) {
  const cleanId = extractYouTubeVideoId(videoId);
  if (!cleanId) return "";
  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    rel: "0",
    enablejsapi: "1",
    playsinline: "1",
    modestbranding: "1",
  });
  return `https://www.youtube.com/embed/${cleanId}?${params.toString()}`;
}

const WIDGET_CLOSE_VERB_RX = /\b(?:close|band|bandh|bnd|off|shut|hide|remove|dismiss|gayab|hata|hatao|bhagao|khatam|stop|clear|chhod|chhodo|nikal|nikalo)\b|(?:बंद|गायब|हटाओ|रोको|खत्म|छोड़ो|হটাও|বন্ধ|গায়েব|সরাও|থামাও)/i;
const WIDGET_PAUSE_VERB_RX = /\b(?:pause|rok\s+do|roko|tham|thama|thamao)\b|(?:पॉज|रोको|থামাও)/i;
const WIDGET_RESUME_VERB_RX = /\b(?:resume|unpause|continue|phir\s+se\s+chalao|dobara\s+chalao|play\s+again)\b|(?:फिर\s+से\s+चलाओ|आगे\s+बढ़ाओ)/i;
const WIDGET_MUTE_VERB_RX = /\b(?:mute|awaaz\s+band|awaz\s+band|sound\s+off|volume\s+off)\b|(?:म्यूट|आवाज़\s+बंद)/i;
const WIDGET_UNMUTE_VERB_RX = /\b(?:unmute|awaaz\s+chalu|awaz\s+khol|sound\s+on|volume\s+on)\b|(?:अनम्यूट|आवाज़\s+चालू)/i;
const WIDGET_NEXT_VERB_RX = /\b(?:next\s+(?:song|track|video)|agla\s+(?:gaana|gana|song|video)|dusra\s+(?:gaana|gana|song|video)|change\s+(?:song|track|video)|skip\s+(?:song|track|video))\b|(?:अगला\s+(?:गाना|वीडियो)|दूसरा\s+(?:गाना|वीडियो))/i;
const WIDGET_MIN_VERB_RX = /\b(?:minimize|minimise|chhota\s+kar|chota\s+kar|collapse|shrink)\b|(?:छोटा\s+करो|मिनिमाइज)/i;
const WIDGET_MAX_VERB_RX = /\b(?:expand|maximize|maximise|bada\s+kar|bda\s+kar|full\s*size)\b|(?:बड़ा\s+करो)/i;

const WIDGET_TARGET_MEDIA_RX = /\b(?:youtube|yt|spotify|jiosaavn|gaana|player|video|music|gaana|gana|song|media|widget|widgets|embed|iframe)\b|(?:यूट्यूब|स्पॉटिफाई|प्लेयर|गाना|वीडियो|म्यूजिक|विजेट|ইউটিউব|স্পটিফাই|প্লেয়ার|গান|ভিডিও)/i;
const WIDGET_TARGET_CAMERA_RX = /\b(?:camera|cam|webcam|front\s+cam|back\s+cam|video\s+cam)\b|(?:कैमरा|ক্যামেরা)/i;
const WIDGET_TARGET_SCREEN_RX = /\b(?:screen\s*share|screenshare|screen)\b|(?:स्क्रीन|স্ক্রিন)/i;
const WIDGET_TARGET_POPUP_RX = /\b(?:popup|popups|pop-up|card|cards)\b|(?:पॉपअप|कार्ड)/i;
const WIDGET_TARGET_SPLIT_RX = /\b(?:chat\s*box|transcript|side\s*panel|center\s+view|split)\b|(?:चैट\s*बॉक्स|ट्रांसक्रिप्ट)/i;
const WIDGET_TARGET_ALL_RX = /\b(?:all\s+widgets|sab\s+widget|sabhi\s+widget|sara\s+widget|sab\s+band|everything|sobkichu)\b|(?:सब\s+(?:विजेट|बंद)|सभी\s+विजेट|সব\s+(?:বন্ধ|কিছু))/i;
const STILL_OPEN_COMPLAINT_RX = /\b(?:abhi\s+tak|still|not\s+closed|nahi\s+hua|nhi\s+hua|gayab\s+nahi|band\s+nahi|close\s+it|band\s+karo|band\s+kar\s+do|hata\s+do|hatao)\b|(?:अभी\s+तक|नहीं\s+हुआ|गायब\s+नहीं|बंद\s+नहीं|बंद\s+कर\s+दो)/i;

export function detectWidgetControlIntent(rawText = "", widgetContext = {}) {
  const clean = String(rawText || "").trim();
  if (!clean) return null;

  // Never hijack meta questions or full call hangup phrases unless a widget/media noun is named
  if (/\b(?:what\s+does|meaning\s+of|how\s+to\s+close)\b/i.test(clean)) return null;
  const hasExplicitCallWord = /\b(?:call|phone\s+call|live\s+call)\b|(?:कॉल|কল)/i.test(clean);

  const hasClose = WIDGET_CLOSE_VERB_RX.test(clean);
  const hasPause = WIDGET_PAUSE_VERB_RX.test(clean);
  const hasResume = WIDGET_RESUME_VERB_RX.test(clean);
  const hasMute = WIDGET_MUTE_VERB_RX.test(clean);
  const hasUnmute = WIDGET_UNMUTE_VERB_RX.test(clean);
  const hasNext = WIDGET_NEXT_VERB_RX.test(clean);
  const hasMin = WIDGET_MIN_VERB_RX.test(clean);
  const hasMax = WIDGET_MAX_VERB_RX.test(clean);

  if (!(hasClose || hasPause || hasResume || hasMute || hasUnmute || hasNext || hasMin || hasMax)) {
    return null;
  }

  let target = "";
  if (WIDGET_TARGET_ALL_RX.test(clean)) {
    target = "all";
  } else if (WIDGET_TARGET_CAMERA_RX.test(clean)) {
    target = "camera";
  } else if (WIDGET_TARGET_SCREEN_RX.test(clean)) {
    target = "screen";
  } else if (WIDGET_TARGET_POPUP_RX.test(clean)) {
    target = "popups";
  } else if (WIDGET_TARGET_SPLIT_RX.test(clean)) {
    target = "split_stage";
  } else if (WIDGET_TARGET_MEDIA_RX.test(clean)) {
    target = "media";
  }

  if (hasExplicitCallWord && !target) {
    return null;
  }

  const hasAnyActiveWidget = Boolean(
    widgetContext?.hasActiveMedia ||
      widgetContext?.hasPopups ||
      widgetContext?.hasScreen ||
      widgetContext?.hasSplitStage ||
      widgetContext?.hasCamera
  );

  if (!target) {
    // Allow unmute/mute of user's own mic vs active media widget safely: only map generic pause/resume/next/close when an overlay widget is active OR user explicitly complains ("abhi tak band nahi hua")
    const isFollowUpClose = hasClose && STILL_OPEN_COMPLAINT_RX.test(clean);
    if (!hasAnyActiveWidget && !isFollowUpClose) {
      return null;
    }
    if (widgetContext?.hasActiveMedia || isFollowUpClose) {
      target = "media";
    } else if (widgetContext?.hasPopups) {
      target = "popups";
    } else if (widgetContext?.hasScreen) {
      target = "screen";
    } else if (widgetContext?.hasSplitStage) {
      target = "split_stage";
    } else {
      return null;
    }
  }

  // Decide action priority (mute/unmute before close since "awaaz band" ends in "band")
  let action = "close";
  if (hasUnmute && target === "media") action = "unmute";
  else if (hasMute && target === "media") action = "mute";
  else if (hasNext) {
    action = "next";
    target = "media";
  } else if (hasMin) action = "minimize";
  else if (hasMax) action = "expand";
  else if (hasResume && !hasClose) action = "resume";
  else if (hasPause && !hasClose) action = "pause";
  else action = "close";

  const targetLabels = {
    media: widgetContext?.mediaSiteName || "Media Player",
    camera: "Camera Vision",
    screen: "Screen Share",
    popups: "Topic Popups",
    split_stage: "Chat Panel",
    all: "All Floating Widgets",
  };

  return {
    type: "control_widget",
    action,
    target,
    siteKey: target,
    siteName: targetLabels[target] || "Widget",
    title: `${action.charAt(0).toUpperCase() + action.slice(1)} ${targetLabels[target] || "Widget"}`,
  };
}

export function detectBrowserActionIntent(rawText = "", widgetContext = {}) {
  const clean = String(rawText || "").trim();
  if (!clean) return null;

  // Always check widget/player close & playback controls BEFORE open/play so
  // "youtube band kar do" or "abhi tak band nahi hua" closes instead of playing songs named "Stop"/"Close"!
  const controlAction = detectWidgetControlIntent(clean, widgetContext);
  if (controlAction) {
    return controlAction;
  }

  const hasOpen = OPEN_VERB_RX.test(clean);
  const hasPlay = PLAY_VERB_RX.test(clean);
  const hasMusic = MUSIC_NOUN_RX.test(clean);
  const siteMatch = findSiteEntry(clean);

  // Explicit domain request e.g. "open reddit.com" or "open vercel.com"
  const domainMatch = clean.match(
    /\b([a-z0-9-]+\.(?:com|in|org|io|ai|app|net|co\.in|dev|tv|me|edu|gov))\b/i
  );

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

    if ((key === "youtube" || key === "ytmusic") && (hasPlay || hasMusic)) {
      const q = cleanMediaQuery(clean, matchedAlias);
      return {
        type: "youtube_play",
        siteKey: key,
        siteName: entry.name,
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

  // Generic "play <song/music>" without naming a platform -> play via official YouTube embed + link!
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

  if (rawType === "control_widget" || rawType === "close_widget" || rawType === "widget_control") {
    const rawOp = String(rawAction.action || (rawType === "close_widget" ? "close" : "") || "close")
      .toLowerCase()
      .trim();
    const validOps = new Set(["close", "pause", "resume", "mute", "unmute", "next", "minimize", "expand"]);
    const op = validOps.has(rawOp) ? rawOp : "close";

    let normTarget = String(rawAction.target || rawAction.widget || "media").toLowerCase().trim();
    if (/youtube|yt|spotify|music|player|video|media|widget/.test(normTarget) && !/camera|screen|popup|split|all/.test(normTarget)) {
      normTarget = "media";
    } else if (/camera|cam/.test(normTarget)) {
      normTarget = "camera";
    } else if (/screen/.test(normTarget)) {
      normTarget = "screen";
    } else if (/popup|card/.test(normTarget)) {
      normTarget = "popups";
    } else if (/split|chat|transcript/.test(normTarget)) {
      normTarget = "split_stage";
    } else if (/all|everything|sab/.test(normTarget)) {
      normTarget = "all";
    } else if (!["media", "camera", "screen", "popups", "split_stage", "all"].includes(normTarget)) {
      normTarget = "media";
    }

    return {
      type: "control_widget",
      action: op,
      target: normTarget,
      siteKey: normTarget,
      siteName:
        normTarget === "camera"
          ? "Camera Vision"
          : normTarget === "screen"
          ? "Screen Share"
          : normTarget === "popups"
          ? "Topic Popups"
          : normTarget === "split_stage"
          ? "Chat Panel"
          : normTarget === "all"
          ? "All Widgets"
          : "Media Player",
    };
  }

  const siteMatch = findSiteEntry(target) || findSiteEntry(rawType);
  if (
    rawType === "youtube_play" ||
    ((siteMatch?.key === "youtube" || siteMatch?.key === "ytmusic") && query)
  ) {
    const key = siteMatch?.key === "ytmusic" ? "ytmusic" : "youtube";
    const entry = KNOWN_SITE_CATALOG[key];
    const q = query || "top trending music";
    return {
      type: "youtube_play",
      siteKey: key,
      siteName: entry.name,
      query: q,
      url: entry.searchUrl(q),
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

export async function fetchYouTubeOEmbed(videoId) {
  const cleanId = extractYouTubeVideoId(videoId);
  if (!cleanId) return null;

  const fallbackThumb = `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`;
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${cleanId}`
    )}&format=json`;
    const res = await fetch(oembedUrl, {
      headers: BROWSER_FETCH_HEADERS,
      signal: AbortSignal.timeout(3200),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        videoId: cleanId,
        title: String(data?.title || "").trim() || `YouTube (${cleanId})`,
        authorName: String(data?.author_name || "").trim(),
        authorUrl: String(data?.author_url || "").trim(),
        thumbnailUrl: String(data?.thumbnail_url || "").trim() || fallbackThumb,
        watchUrl: `https://www.youtube.com/watch?v=${cleanId}`,
        embedUrl: buildYouTubeEmbedUrl(cleanId),
      };
    }
  } catch {
    // Graceful fallback below
  }

  return {
    videoId: cleanId,
    title: `YouTube (${cleanId})`,
    authorName: "",
    authorUrl: "",
    thumbnailUrl: fallbackThumb,
    watchUrl: `https://www.youtube.com/watch?v=${cleanId}`,
    embedUrl: buildYouTubeEmbedUrl(cleanId),
  };
}

function parseYouTubeSearchHtml(html, limit = 5) {
  const results = [];
  const seen = new Set();
  if (!html) return results;

  // Prefer structured ytInitialData videoRenderer titles + channels over blind regex
  const rendererRx = /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[\s\S]{0,1800}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)+)"\}/g;
  let match;
  while ((match = rendererRx.exec(html)) !== null && results.length < limit) {
    const videoId = match[1];
    if (!videoId || seen.has(videoId)) continue;
    seen.add(videoId);
    let title = match[2];
    try {
      title = JSON.parse(`"${title}"`);
    } catch {
      title = title.replace(/\\"/g, '"');
    }
    const ownerSlice = html.slice(match.index, match.index + 2400);
    const ownerMatch = ownerSlice.match(/"ownerText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)+)"/);
    const lengthMatch = ownerSlice.match(/"lengthText":\{[^}]*"simpleText":"([^"]+)"/);
    results.push({
      videoId,
      title,
      authorName: ownerMatch?.[1] ? ownerMatch[1].replace(/\\"/g, '"') : "",
      duration: lengthMatch?.[1] || "",
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: buildYouTubeEmbedUrl(videoId),
    });
  }

  // Fallback raw ID scan if YouTube layout uses alternative JSON structure
  if (results.length === 0) {
    const idRx = /"videoId":"([A-Za-z0-9_-]{11})"/g;
    while ((match = idRx.exec(html)) !== null && results.length < limit) {
      const videoId = match[1];
      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);
      results.push({
        videoId,
        title: "",
        authorName: "",
        duration: "",
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: buildYouTubeEmbedUrl(videoId),
      });
    }
  }

  return results;
}

export async function searchYouTubeVideos(query, limit = 5) {
  const q = String(query || "").trim();
  const maxItems = Math.min(Math.max(Number(limit) || 5, 1), 10);
  if (!q) return [];

  // Direct ID or YouTube URL shortcut
  const directId = extractYouTubeVideoId(q);
  if (directId) {
    const meta = await fetchYouTubeOEmbed(directId);
    return meta ? [meta] : [];
  }

  const candidates = [];
  const seen = new Set();

  // 1. Direct server-side YouTube HTML search (with browser UA + Accept-Language)
  try {
    const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
      headers: BROWSER_FETCH_HEADERS,
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const html = await res.text();
      for (const item of parseYouTubeSearchHtml(html, maxItems)) {
        if (!seen.has(item.videoId)) {
          seen.add(item.videoId);
          candidates.push(item);
        }
      }
    }
  } catch {
    // Fall through to high-accuracy network fallbacks
  }

  // 2. Fallback via Tavily domain-scoped search if direct scrape returned empty
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (candidates.length === 0 && tavilyKey) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: `site:youtube.com/watch ${q}`,
          max_results: maxItems,
          search_depth: "basic",
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json();
        for (const item of data?.results || []) {
          const videoId = extractYouTubeVideoId(item?.url || "");
          if (videoId && !seen.has(videoId)) {
            seen.add(videoId);
            candidates.push({
              videoId,
              title: String(item?.title || "").replace(/\s*-\s*YouTube$/i, "").trim(),
              authorName: "",
              duration: "",
              thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
              embedUrl: buildYouTubeEmbedUrl(videoId),
            });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // Enrich top result via official YouTube oEmbed if title was missing
  if (candidates[0] && !candidates[0].title) {
    const meta = await fetchYouTubeOEmbed(candidates[0].videoId);
    if (meta) {
      candidates[0] = { ...candidates[0], ...meta };
    }
  }

  return candidates.slice(0, maxItems);
}

async function resolveYouTubeVideoId(query) {
  const results = await searchYouTubeVideos(query, 1);
  return results[0] || null;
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

async function resolveSocialOrWebUrlViaNetwork(action) {
  const q = String(action?.query || "").trim();
  const siteKey = String(action?.siteKey || "").toLowerCase();
  if (!q || !siteKey) return null;

  const entry = KNOWN_SITE_CATALOG[siteKey];
  const domain = entry?.domain;
  if (!domain) return null;

  // Wikipedia OpenSearch fast official API (no key needed)
  if (siteKey === "wikipedia") {
    try {
      const res = await fetch(
        `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=1&format=json`,
        { headers: BROWSER_FETCH_HEADERS, signal: AbortSignal.timeout(2600) }
      );
      if (res.ok) {
        const data = await res.json();
        const url = data?.[3]?.[0];
        const title = data?.[1]?.[0];
        if (isSafeActionUrl(url)) {
          return { url, title: title ? `${title} — Wikipedia` : action.title };
        }
      }
    } catch {
      // fall through
    }
  }

  // GitHub official repo/user fast API (for clean queries without Tavily)
  if (siteKey === "github") {
    try {
      const res = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=1`,
        { headers: { ...BROWSER_FETCH_HEADERS, Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(2600) }
      );
      if (res.ok) {
        const data = await res.json();
        const topRepo = data?.items?.[0];
        if (topRepo?.html_url && isSafeActionUrl(topRepo.html_url)) {
          return { url: topRepo.html_url, title: `${topRepo.full_name} — GitHub` };
        }
      }
    } catch {
      // fall through
    }
  }

  // High-accuracy Tavily domain-scoped lookup for social media profiles/pages (Instagram, Facebook, X, LinkedIn, Reddit, Threads, Pinterest, Quora, etc.)
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (tavilyKey) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: `site:${domain} ${q}`,
          max_results: 3,
          search_depth: "basic",
        }),
        signal: AbortSignal.timeout(3400),
      });
      if (res.ok) {
        const data = await res.json();
        const best = (data?.results || []).find((item) => isSafeActionUrl(item?.url) && String(item.url).includes(domain));
        if (best?.url) {
          return {
            url: best.url,
            title: best.title ? String(best.title).trim().slice(0, 72) : `${q} — ${entry.name}`,
          };
        }
      }
    } catch {
      // graceful searchUrl fallback stays intact
    }
  }

  return null;
}

export async function resolveMediaActionDetails(action) {
  if (!action) return null;
  if (action.type === "control_widget") {
    return { ...action };
  }
  const resolved = { ...action };

  if (action.type === "youtube_play") {
    const isYtMusic = action.siteKey === "ytmusic";
    const ytHits = await searchYouTubeVideos(action.query || "trending music", 5);
    const top = ytHits[0] || null;
    if (top?.videoId) {
      resolved.videoId = top.videoId;
      resolved.url = isYtMusic
        ? `https://music.youtube.com/watch?v=${top.videoId}`
        : `https://www.youtube.com/watch?v=${top.videoId}&autoplay=1`;
      resolved.embedUrl = buildYouTubeEmbedUrl(top.videoId, { autoplay: true });
      resolved.thumbnailUrl = top.thumbnailUrl || "";
      resolved.authorName = top.authorName || "";
      resolved.title = top.title || (action.query ? `${action.query} — ${action.siteName || "YouTube"}` : "YouTube Player");
      resolved.queue = ytHits.slice(0, 5);
    } else {
      resolved.title = action.query ? `${action.siteName || "YouTube"} Search: ${action.query}` : (action.siteName || "YouTube");
    }
    return resolved;
  }

  if (action.type === "spotify_play") {
    const q = action.query || "trending bollywood hits";
    const [spEntity, backupYt] = await Promise.all([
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
      if (backupYt?.videoId) {
        resolved.videoId = backupYt.videoId;
        resolved.embedUrl = buildYouTubeEmbedUrl(backupYt.videoId, { autoplay: true });
        resolved.embedLabel = "Instant Music Stream";
      }
    }
    return resolved;
  }

  // High-powered network deep-link lookup when user asks to open a specific profile/topic on social media or web
  if (action.query) {
    const networkResolved = await resolveSocialOrWebUrlViaNetwork(action);
    if (networkResolved?.url) {
      resolved.url = networkResolved.url;
      resolved.title = networkResolved.title || `${action.query} — ${action.siteName || "Web"}`;
      return resolved;
    }
    resolved.title = `${action.query} — ${action.siteName || "Browser"}`;
    return resolved;
  }

  resolved.title = action.siteName || "Browser Action";
  return resolved;
}
