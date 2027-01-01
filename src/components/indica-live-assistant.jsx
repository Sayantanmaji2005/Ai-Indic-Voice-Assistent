"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Mic, MicOff, PhoneOff, X, ChevronDown, Check, MessageSquare, ArrowUpRight, Globe, Sparkles, Send, Video, VideoOff, SwitchCamera, Eye, Maximize2, Minimize2, ExternalLink, Loader2, Search, MonitorUp, MonitorOff, Brain, Heart, PictureInPicture2, ClipboardPaste, Play, Pause, Volume2, VolumeX, SkipForward, Laptop, Activity, RefreshCw } from "lucide-react";
import { languages, languageByCode, analyzeLanguageSignals, cleanVoiceTranscript } from "@/lib/languages";
import { getVoiceAgentForLanguage } from "@/lib/agents/indic-voice-agents";
import { useAuth } from "@/lib/auth-context";
import { IndicaDockIcon } from "@/components/indica-dock-icons";
import { AudioWaveformVisualizer } from "@/components/audio-waveform-visualizer";
import { normalizeHeartState, mapHeartToVoiceMood } from "@/lib/indica-heart";
import { saveLiveSessionSnapshot, loadLiveSessionSnapshot, clearLiveSessionSnapshot } from "@/lib/live-session-store";

function safeEncodeExternalUrl(raw = "") {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    if (/[\r\n\0"'`|;<>^$]/.test(trimmed)) return "";
    // Normalize spaces without double-encoding already percent-encoded sequences (%20 etc.)
    const noSpaces = trimmed.replace(/\s+/g, "%20");
    try {
        return encodeURI(decodeURI(noSpaces));
    } catch {
        return noSpaces;
    }
}

function isYouTubeEmbedUrl(url = "") {
    return /^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\//i.test(String(url || ""));
}

function buildClientSafeYouTubeEmbedUrl(rawEmbedUrl = "") {
    const clean = safeEncodeExternalUrl(rawEmbedUrl);
    if (!clean || !isYouTubeEmbedUrl(clean)) return clean;
    try {
        const parsed = new URL(clean);
        parsed.searchParams.set("enablejsapi", "1");
        parsed.searchParams.set("playsinline", "1");
        if (typeof window !== "undefined" && window.location?.origin) {
            parsed.searchParams.set("origin", window.location.origin);
        }
        return parsed.toString();
    } catch {
        return clean;
    }
}

function dispatchYouTubeIframeCommand(iframeEl, activePlayer, func, args = []) {
    const win = iframeEl?.contentWindow;
    if (!win || !activePlayer?.embedActive || !isYouTubeEmbedUrl(activePlayer?.embedUrl)) return false;
    try {
        win.postMessage(
            JSON.stringify({ event: "command", func, args }),
            "https://www.youtube.com"
        );
        return true;
    } catch {
        return false;
    }
}

const PCM_WORKLET_CODE = `
class IndicaPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buf = new Float32Array(1536);
    this._offset = 0;
    this._dcPrevIn = 0;
    this._dcPrevOut = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch || !ch.length) return true;
    for (let i = 0; i < ch.length; i++) {
      const raw = ch[i];
      const hp = raw - this._dcPrevIn + 0.995 * this._dcPrevOut;
      this._dcPrevIn = raw;
      this._dcPrevOut = hp;
      this._buf[this._offset++] = hp > 0.995 ? 0.995 : hp < -0.995 ? -0.995 : hp;
      if (this._offset >= this._buf.length) {
        const out = this._buf;
        this.port.postMessage(out, [out.buffer]);
        this._buf = new Float32Array(1536);
        this._offset = 0;
      }
    }
    return true;
  }
}
registerProcessor("indica-pcm-capture", IndicaPcmCaptureProcessor);
`;
const pcmWorkletContexts = typeof WeakMap !== "undefined" ? new WeakMap() : null;

async function ensurePcmWorkletLoaded(ctx) {
    if (!ctx || !ctx.audioWorklet || typeof window === "undefined") return false;
    if (pcmWorkletContexts?.has(ctx)) {
        return pcmWorkletContexts.get(ctx);
    }
    const loadPromise = (async () => {
        const blob = new Blob([PCM_WORKLET_CODE], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        try {
            await ctx.audioWorklet.addModule(url);
            return true;
        } catch {
            return false;
        } finally {
            URL.revokeObjectURL(url);
        }
    })();
    pcmWorkletContexts?.set(ctx, loadPromise);
    return loadPromise;
}

function isMobileLiveBrowser() {
    if (typeof navigator === "undefined") return false;
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || "") ||
        (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent || ""));
}

function pickSupportedLiveMimeType() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
    ];
    for (const type of candidates) {
        try {
            if (typeof MediaRecorder.isTypeSupported !== "function" || MediaRecorder.isTypeSupported(type)) {
                return type;
            }
        } catch {
            // continue
        }
    }
    return "";
}

function encodeMonoPcmWav(float32Chunks, inputSampleRate = 48000, targetSampleRate = 16000) {
    if (!Array.isArray(float32Chunks) || float32Chunks.length === 0) return null;
    let totalLen = 0;
    for (const c of float32Chunks) totalLen += c.length;
    if (totalLen === 0) return null;

    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of float32Chunks) {
        merged.set(c, offset);
        offset += c.length;
    }

    const srcRate = Math.max(8000, Number(inputSampleRate) || 48000);
    const ratio = srcRate / targetSampleRate;
    const outLength = Math.max(1, Math.floor(merged.length / ratio));
    const buffer = new ArrayBuffer(44 + outLength * 2);
    const view = new DataView(buffer);

    const writeStr = (pos, str) => {
        for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + outLength * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, targetSampleRate, true);
    view.setUint32(28, targetSampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, outLength * 2, true);

    let byteOffset = 44;
    for (let i = 0; i < outLength; i++) {
        const srcIdx = Math.min(merged.length - 1, Math.floor(i * ratio));
        const sample = Math.max(-1, Math.min(1, merged[srcIdx]));
        view.setInt16(byteOffset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        byteOffset += 2;
    }

    return new Blob([buffer], { type: "audio/wav" });
}

function splitSpeechIntoChunks(text, maxLength = 180) {
    const sentences = String(text || "").match(/[^.!?।]+[.!?।]?/gu) || [String(text || "")];
    const chunks = [];

    for (const sentence of sentences) {
        let remaining = sentence.trim();
        while (remaining.length > maxLength) {
            let splitAt = remaining.lastIndexOf(" ", maxLength);
            if (splitAt < Math.floor(maxLength * 0.55)) splitAt = maxLength;
            chunks.push(remaining.slice(0, splitAt).trim());
            remaining = remaining.slice(splitAt).trim();
        }
        if (remaining) chunks.push(remaining);
    }

    return chunks;
}

const VOICE_LANG_STATS_KEY = "indica_voice_lang_stats_v1";

function detectQuickScriptLang(text = "") {
    const s = String(text || "");
    if (/[\u0980-\u09FF]/.test(s)) return "bn";
    if (/[\u0900-\u097F]/.test(s)) return "hi";
    if (/[\u0B80-\u0BFF]/.test(s)) return "ta";
    if (/[\u0C00-\u0C7F]/.test(s)) return "te";
    if (/[\u0A80-\u0AFF]/.test(s)) return "gu";
    if (/[\u0A00-\u0A7F]/.test(s)) return "pa";
    if (/[\u0C80-\u0CFF]/.test(s)) return "kn";
    if (/[\u0D00-\u0D7F]/.test(s)) return "ml";
    if (/[\u0B00-\u0B7F]/.test(s)) return "or";
    if (/[\u0600-\u06FF]/.test(s)) return "ur";
    return "";
}

function recordVoiceLanguageUsage(langCode, weight = 1) {
    if (typeof window === "undefined") return;
    const code = String(langCode || "").toLowerCase().trim();
    if (!code || code === "auto") return;
    try {
        const raw = window.localStorage?.getItem(VOICE_LANG_STATS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        const counts = parsed?.counts && typeof parsed.counts === "object" ? { ...parsed.counts } : {};
        counts[code] = (Number(counts[code]) || 0) + Math.max(1, Number(weight) || 1);
        window.localStorage?.setItem(
            VOICE_LANG_STATS_KEY,
            JSON.stringify({ counts, lastLang: code, updatedAt: Date.now() })
        );
    } catch {
        // ignore storage errors
    }
}

function getDominantVoiceLanguage(historyItems = [], fallback = "en") {
    const scores = new Map();
    let lastLang = "";

    const addScore = (code, pts) => {
        const c = String(code || "").toLowerCase().trim();
        if (!c || c === "auto") return;
        scores.set(c, (scores.get(c) || 0) + pts);
    };

    if (typeof window !== "undefined") {
        try {
            const raw = window.localStorage?.getItem(VOICE_LANG_STATS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.counts && typeof parsed.counts === "object") {
                    for (const [k, v] of Object.entries(parsed.counts)) {
                        addScore(k, (Number(v) || 0) * 2);
                    }
                }
                if (parsed?.lastLang) lastLang = String(parsed.lastLang).toLowerCase().trim();
            }
        } catch {
            // ignore
        }
    }

    if (Array.isArray(historyItems)) {
        for (const item of historyItems.slice(0, 35)) {
            if (!item) continue;
            if (item.language && item.language !== "auto") {
                addScore(item.language, 2);
            }
            const msgs = Array.isArray(item.messages) ? item.messages : [];
            for (const m of msgs.slice(-6)) {
                const scriptLang = detectQuickScriptLang(m?.content || "");
                if (scriptLang) addScore(scriptLang, 1);
            }
        }
    }

    let bestLang = "";
    let bestScore = 0;
    for (const [lang, score] of scores.entries()) {
        if (score > bestScore || (score === bestScore && lang === lastLang)) {
            bestScore = score;
            bestLang = lang;
        }
    }

    return bestLang || lastLang || fallback;
}

function getTimeAwareOpening(langCode, firstName = "") {
    const now = new Date();
    let hour = now.getHours();
    try {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const localHour = new Intl.DateTimeFormat("en", {
            timeZone,
            hour: "2-digit",
            hourCycle: "h23",
        }).formatToParts(now).find((part) => part.type === "hour")?.value;
        if (localHour) hour = Number(localHour);
    } catch {
        // Fall back to the device's local clock if timezone data is unavailable.
    }
    const period = hour >= 4 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : hour >= 17 && hour < 22 ? "evening" : "night";
    const code = langCode || "en";
    const pickFresh = (options) => {
        if (!Array.isArray(options) || options.length === 0) return "";
        if (options.length === 1) return options[0];
        let recent = [];
        const bucket = `${code}_${period}`;
        try {
            const raw = window.localStorage?.getItem("indica_recent_openers_v1");
            const parsed = raw ? JSON.parse(raw) : {};
            if (Array.isArray(parsed?.[bucket])) recent = parsed[bucket];
        } catch {
            // ignore
        }
        const availableIdx = options.map((_, i) => i).filter((i) => !recent.includes(i));
        const pool = availableIdx.length > 0 ? availableIdx : options.map((_, i) => i).filter((i) => i !== recent[recent.length - 1]);
        const chosenIdx = pool[Math.floor(Math.random() * pool.length)] ?? 0;
        try {
            const raw = window.localStorage?.getItem("indica_recent_openers_v1");
            const parsed = raw ? JSON.parse(raw) : {};
            parsed[bucket] = [...recent, chosenIdx].slice(-Math.max(1, options.length - 2));
            window.localStorage?.setItem("indica_recent_openers_v1", JSON.stringify(parsed));
        } catch {
            // ignore
        }
        return options[chosenIdx];
    };

    if (code === "hi") {
        const hiOpeners = {
            morning: [
                "गुड मॉर्निंग! आज मूड कैसा है, कुछ खास प्लान बनाया क्या?",
                "सुप्रभात! फ्रेश-फ्रेश लग रहा है आज सब, चलो बताओ दिन की शुरुआत कैसी हुई?",
                "उठ गए? बस मैं भी अभी सोच रही थी कि आज क्या नया एक्सप्लोर करें!",
                "आज सुबह एक मज़ेदार बात सोच रही थी — वैसे, तुम्हारी सुबह कैसी शुरू हुई?",
                "कॉफ़ी या चाय हाथ में आई या अभी बस स्क्रीन की तरफ़ देख रहे हो?",
                "सुबह की शुरुआत शांत रही या पहले ही दस काम दिमाग में घूम रहे हैं?",
            ],
            afternoon: [
                "हाय! काफी बिज़ी चल रहे थे क्या आज? आओ थोड़ी देर दिमाग हल्का करते हैं।",
                "कैसे हो? दिन कैसा जा रहा है अभी तक — कुछ इंटरेस्टिंग हुआ क्या?",
                "चलो बढ़िया, थोड़ा ब्रेक ले ही लिया! बताओ अभी किस चीज़ पर दिमाग लगा रहे हो?",
                "हाँ बोलो, मैं सुन रही हूँ — वैसे आज का सबसे बढ़िया पल अब तक कौन सा रहा?",
                "दोपहर की आलस आ रही है या फुल फ़ोकस मोड में हो?",
                "बोलो क्या चल रहा है — कोई नया आइडिया टेस्ट करना है या बस गपशप?",
            ],
            evening: [
                "गुड ईवनिंग! आज का दिन कैसा निकला, सब ठीक रहा ना?",
                "शाम हो गई, अब तो थोड़ा रिलैक्स करने का टाइम है! कैसा लग रहा है अभी?",
                "चाय-कॉफी हो गई या अभी काम में ही उलझे हुए हो?",
                "बोलो ना, शाम का क्या सीन है आज — सुकून या कुछ मज़ेदार?",
                "दिन भर की थकान के बाद अब दिमाग किस तरफ़ भाग रहा है?",
                "एक बात बताओ, आज तुमने खुद के लिए कोई छोटी सी अच्छी चीज़ की क्या?",
            ],
            night: [
                "इतनी रात तक नींद नहीं आ रही क्या? आओ, थोड़ा सुकून से बात करते हैं।",
                "चुपचाप जाग रहे थे ना? अच्छा किया बात करने आ गए, क्या सोच रहे हो?",
                "रात काफी हो गई है, आँखें थकी तो नहीं हैं ना? बताओ कैसा बीता आज का दिन?",
                "सुनो, इतनी देर रात क्या चल रहा है — कोई नया प्रोजेक्ट या बस यूँ ही मन किया?",
                "नाइट आउल मोड ऑन है लग रहा है! बताओ, आज क्या नया सीखा या बनाया?",
                "इतनी खामोश रात में बातें सबसे सच्ची होती हैं — किस बात ने जगाए रखा है अभी?",
            ],
        };
        return pickFresh(hiOpeners[period]);
    }
    if (code === "bn") {
        const bnOpeners = {
            morning: [
                "শুভ সকাল! আজ মন-মেজাজ কেমন, দিনটা কেমন শুরু হলো?",
                "ঘুম ভেঙেছে বেশ ফ্রেশ হয়ে? বলো, আজকের কী প্ল্যান?",
                "গুড মর্নিং! চা বা কফি হয়েছে নাকি এখনো চোখ কচলাচ্ছো?",
                "সকালটা শান্ত কাটছে নাকি একগাদা কাজ মাথায় ঘুরছে?",
                "আজ নতুন কী শিখব বা বানাবো ভেবেছো কিছু?",
            ],
            afternoon: [
                "হ্যালো! এতক্ষণ খুব ব্যস্ত ছিলে নাকি? একটু গল্প করা যাক চলো।",
                "কেমন আছো? দুপুর অবধি দিনটা কেমন গেল আজ?",
                "বলো তো, মাথায় এখন কী ঘুরছে? মন দিয়ে শুনছি।",
                "দুপুরের দিকে একটু ব্রেক নিতে এলে তো? কী নিয়ে কাজ করছিলে এতক্ষণ?",
                "আজকের সবচেয়ে ইন্টারেস্টিং জিনিস কী ঘটলো এখনো পর্যন্ত?",
            ],
            evening: [
                "শুভ সন্ধ্যা! সারাদিনের পর একটু হালকা লাগছে তো?",
                "সন্ধে হয়ে গেল, চা-কফি খেয়েছ নাকি এখনো কাজের চাপ চলছে?",
                "হাই! বলো আজকের সন্ধের মুড কেমন — আড্ডা নাকি নতুন কিছু শেখা?",
                "সারাদিন পর এবার একটু নিজের মতো সময় কাটাও, কী চলছে মনে?",
                "সন্ধের ব্রেকটা ভালো করে নাও — আজ দিনের কোন অংশটা সবচেয়ে ভালো ছিল?",
            ],
            night: [
                "এত রাত অবধি জেগে আছো, ঘুম আসছে না নাকি? চলো, একটু গল্প করি।",
                "চুপচাপ জেগে থাকতে থাকতে কথা বলতে ইচ্ছে করলো বুঝি? কেমন গেল আজকের দিনটা?",
                "রাত তো অনেক হলো, চোখ ক্লান্ত হয়নি তো? বলো, কী ভাবছ এত রাতে?",
                "নাইট-আউল মোড দেখছি পুরো অন! নতুন কোনো আইডিয়া এলো মাথায়?",
                "নিস্তব্ধ রাতে কথাগুলো বেশ জমে — আজ কী নিয়ে ব্যস্ত ছিলে বলো?",
            ],
        };
        return pickFresh(bnOpeners[period]);
    }
    if (code === "en") {
        const enOpeners = {
            morning: [
                "Morning! How are you feeling today — eased in nicely or straight into action?",
                "Hey, glad you popped in early! Got coffee yet, or jumping right in?",
                "Curious start to the day — what's the very first thing on your radar?",
                "Quiet morning or busy brain already? Tell me what's brewing today.",
                "Morning! Ready to build something cool or pick up something new today?",
            ],
            afternoon: [
                "Hey! Taking a quick breather, or deep in the middle of something fun?",
                "How's the day holding up so far — smooth flow or chaotic plots?",
                "I'm all ears — what's been the highlight or weirdest surprise of today?",
                "Right in the middle of work, or stopping by for a spark of fresh perspective?",
                "Hey there! Tell me what your mind's chewing on right now.",
            ],
            evening: [
                "Evening! How did today turn out — anything unexpected happen?",
                "Unwinding a bit yet, or still locked into screen mode?",
                "Hey! Tea time or crunch time right now?",
                "End of the day check-in — what did you figure out or enjoy most today?",
                "Evening vibes hitting yet, or is your second wind just kicking in?",
            ],
            night: [
                "Still awake this late? Tell me — late-night brainstorm or couldn't sleep?",
                "Night-owl hours again, huh? How are your eyes and energy holding up?",
                "Quiet night vibes make the best conversations. What's keeping you up?",
                "Winding down for sleep, or did one last idea pull you back to the screen?",
                "Up past midnight again — what's one thing worth exploring before you crash?",
            ],
        };
        return pickFresh(enOpeners[period]);
    }

    const namePart = firstName ? ` ${firstName}` : "";

    const greetings = {
        mr: { morning: "शुभ सकाळ!", afternoon: "नमस्कार!", evening: "शुभ संध्याकाळ!", night: "शुभ रात्री!" },
        ta: { morning: "காலை வணக்கம்!", afternoon: "வணக்கம்!", evening: "மாலை வணக்கம்!", night: "இரவு வணக்கம்!" },
        te: { morning: "శుభోదయం!", afternoon: "నమస్కారం!", evening: "శుభ సాయంత్రం!", night: "శుభరాత్రి!" },
        gu: { morning: "સુપ્રભાત!", afternoon: "નમસ્તે!", evening: "શુભ સાંજ!", night: "શુભ રાત્રિ!" },
        pa: { morning: "ਸ਼ੁਭ ਸਵੇਰ!", afternoon: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ!", evening: "ਸ਼ੁਭ ਸ਼ਾਮ!", night: "ਸ਼ੁਭ ਰਾਤਰੀ!" },
        kn: { morning: "ಶುಭೋದಯ!", afternoon: "ನಮಸ್ಕಾರ!", evening: "ಶುಭ ಸಂಜೆ!", night: "ಶುಭ ರಾತ್ರಿ!" },
        ml: { morning: "സുപ്രഭാതം!", afternoon: "നമസ്കാരം!", evening: "ശുഭ സായാഹ്നം!", night: "ശുഭ രാത്രി!" },
        ur: { morning: "صبح بخیر!", afternoon: "آداب!", evening: "شام بخیر!", night: "شب بخیر!" },
        or: { morning: "ଶୁଭ ସକାଳ!", afternoon: "ନମସ୍କାର!", evening: "ଶୁଭ ସନ୍ଧ୍ୟା!", night: "ଶୁଭ ରାତ୍ରି!" },
        as: { morning: "শুভ পুৱা!", afternoon: "নমস্কাৰ!", evening: "শুভ সন্ধিয়া!", night: "শুভ ৰাতি!" },
        ne: { morning: "शुभ प्रभात!", afternoon: "नमस्कार!", evening: "शुभ सन्ध्या!", night: "शुभ रात्रि!" },
        bho: { morning: "राम-राम, शुभ बिहान!", afternoon: "प्रणाम!", evening: "शुभ साँझ!", night: "शुभ रात!" },
        mai: { morning: "सुप्रभात!", afternoon: "प्रणाम!", evening: "शुभ साँझ!", night: "शुभ रात्रि!" },
        sa: { morning: "सुप्रभातम्!", afternoon: "नमस्कारः!", evening: "शुभसन्ध्या!", night: "शुभरात्रिः!" },
        kok: { morning: "शुभ सकाळ!", afternoon: "नमस्कार!", evening: "शुभ सांज!", night: "शुभ रात!" },
        ks: { morning: "صبح بخیر!", afternoon: "آداب!", evening: "شام بخیر!", night: "شب بخیر!" },
        sd: { morning: "صبح جو سلام!", afternoon: "آداب!", evening: "شام جو سلام!", night: "رات جو سلام!" },
        doi: { morning: "शुभ प्रभात!", afternoon: "नमस्कार!", evening: "शुभ संध्या!", night: "शुभ रात्री!" },
        sat: { morning: "ᱥᱟᱱᱟᱢ ᱡᱚᱦᱟᱨ!", afternoon: "ᱡᱚᱦᱟᱨ!", evening: "ᱥᱟᱱᱟᱢ ᱡᱚᱦᱟᱨ!", night: "ᱡᱚᱦᱟᱨ!" },
        mni: { morning: "ꯁꯨꯕ ꯅꯨꯃꯤꯠ!", afternoon: "ꯈꯨꯔꯨꯝꯖꯔꯤ!", evening: "ꯁꯨꯕ ꯊꯥꯡꯖ!", night: "ꯁꯨꯕ ꯅꯤꯡꯊꯧ!" },
        brx: { morning: "फुंनि मोजां!", afternoon: "खुलुमबाय!", evening: "सांनि मोजां!", night: "हरनि मोजां!" },
    };
    const greeting = greetings[code]?.[period];
    const agent = getVoiceAgentForLanguage(code);
    const nativeGreeting = agent.greeting.replace(/^[^.!?।]+[.!?।]\s*/u, `${greeting || ""}${namePart} `).trim();
    return nativeGreeting || `${greeting || "Hey"}${namePart}! I'm right here — what's on your mind?`;
}

function isStandaloneIndicaWake(text) {
    const normalized = String(text || "").normalize("NFKC").trim().replace(/[.!?,;:،۔！？]+$/u, "").toLowerCase();
    return /^(?:(?:hey|hi|hello|okay|ok|yo)\s+)*(?:indica|indika|indigo)$/iu.test(normalized);
}

// Synthesizes a crisp modern descending dual-tone phone call disconnect sound via Web Audio API
async function playCallHangupSound() {
    if (typeof window === "undefined") return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
            await Promise.race([
                ctx.resume().catch(() => {}),
                new Promise((resolve) => setTimeout(resolve, 120)),
            ]);
        }
        const now = ctx.currentTime;

        const playTone = (freq, startOffset, dur, peakGain) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + startOffset);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + startOffset + dur);
            gain.gain.setValueAtTime(0.0001, now + startOffset);
            gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + startOffset);
            osc.stop(now + startOffset + dur + 0.01);
        };

        playTone(540, 0.0, 0.14, 0.17);
        playTone(360, 0.13, 0.24, 0.15);

        await new Promise((resolve) => setTimeout(resolve, 420));
        try {
            await ctx.close();
        } catch {
            // ignore
        }
    } catch {
        // ignore audio errors cleanly
    }
}

// Precompute 1,800 fine-tuned 3D dust particles with cached spatial hue phases for locked high-FPS rendering
const ORB_PARTICLES = (() => {
    const pts = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const twoPi = Math.PI * 2;

    // Outer crystalline dust shell (1,500 fine micro-grains)
    const shellCount = 1500;
    for (let i = 0; i < shellCount; i++) {
        const y = 1 - (i / (shellCount - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const x = Math.cos(theta) * r;
        const z = Math.sin(theta) * r;
        const lat = Math.asin(y);
        const lon = ((theta % twoPi) + twoPi) % twoPi;
        const microJitter = 0.985 + ((i * 37) % 30) * 0.001;
        const hueMix = (i % 13) / 12;
        const hueBase = (((lat / Math.PI) + 0.5) * 0.52 + (lon / twoPi) * 0.48 + hueMix * 0.14) % 1;
        pts.push({
            x: x * microJitter,
            y: y * microJitter,
            z: z * microJitter,
            lat,
            lon,
            size: i % 17 === 0 ? 2.15 : i % 5 === 0 ? 1.6 : 1.2,
            phase: (i * 0.37) % twoPi,
            isInner: false,
            hueBase,
        });
    }

    // Tight inner volumetric stardust core (300 delicate grains — zero scatter outside sphere)
    const innerCount = 300;
    for (let j = 0; j < innerCount; j++) {
        const y = 1 - (j / (innerCount - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * (j + 521);
        const lat = Math.asin(Math.max(-1, Math.min(1, y)));
        const lon = ((theta % twoPi) + twoPi) % twoPi;
        const depthScale = 0.72 + ((j * 29) % 100) * 0.0024;
        const hueMix = (j % 7) / 6;
        const hueBase = (((lat / Math.PI) + 0.5) * 0.52 + (lon / twoPi) * 0.48 + hueMix * 0.14) % 1;
        pts.push({
            x: Math.cos(theta) * r * depthScale,
            y: y * depthScale,
            z: Math.sin(theta) * r * depthScale,
            lat,
            lon,
            size: 1.05 + ((j % 4) * 0.22),
            phase: (j * 0.73) % twoPi,
            isInner: true,
            hueBase,
        });
    }
    return pts;
})();

function createParticleSprite(rgbStr) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 24;
    const g = c.getContext("2d");
    if (!g) return null;
    const grad = g.createRadialGradient(12, 12, 1, 12, 12, 11);
    grad.addColorStop(0, `rgba(${rgbStr}, 1)`);
    grad.addColorStop(0.55, `rgba(${rgbStr}, 0.85)`);
    grad.addColorStop(1, `rgba(${rgbStr}, 0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(12, 12, 11, 0, Math.PI * 2);
    g.fill();
    return c;
}

function createAuroraMistSprite(rgbStr, midAlpha = 0.32) {
    if (typeof document === "undefined") return null;
    const size = 160;
    const half = size / 2;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    if (!g) return null;
    const grad = g.createRadialGradient(half, half, 2, half, half, half - 2);
    grad.addColorStop(0, `rgba(${rgbStr}, 1)`);
    grad.addColorStop(0.55, `rgba(${rgbStr}, ${midAlpha})`);
    grad.addColorStop(1, `rgba(${rgbStr}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
}

// 120 FPS Full-Viewport Canvas: Fixed-Position 3D Obsidian Particle Sphere + Expanding Circular Waves
function IndicaFullStageOrbCanvas({
    state,
    isMuted = false,
    isUserSpeaking = false,
    analyserRef,
    ttsAnalyserRef,
    ttsWordPulseRef,
    anchorRef,
}) {
    const canvasRef = useRef(null);
    const cachedLayoutRef = useRef({ w: 1200, h: 800, cx: 600, cy: 205, baseR: 112, dpr: 1 });
    const smoothPosRef = useRef(null);
    const animationFrameRef = useRef(null);
    // Sync reactive props into a ref so rapid state changes never restart the RAF loop or drop frames
    const liveVisualStateRef = useRef({ state, isMuted, isUserSpeaking });

    useEffect(() => {
        liveVisualStateRef.current = { state, isMuted, isUserSpeaking };
    }, [state, isMuted, isUserSpeaking]);

    const syncAnchorBounds = useCallback(() => {
        const layout = cachedLayoutRef.current;
        if (anchorRef?.current) {
            const rect = anchorRef.current.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                layout.cx = rect.left + rect.width / 2;
                layout.cy = rect.top + rect.height / 2;
                layout.baseR = Math.min(rect.width, rect.height) * 0.62;
            }
        }
    }, [anchorRef]);

    useEffect(() => {
        const updateLayoutMetrics = () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = window.innerWidth || canvas.clientWidth || 1200;
            const h = window.innerHeight || canvas.clientHeight || 800;
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
            }

            let cx = w / 2;
            let cy = h < 700 ? 195 : 235;
            let baseR = Math.min(w, h) * (w <= 640 ? 0.28 : 0.21);
            baseR = Math.max(115, Math.min(185, baseR));

            cachedLayoutRef.current = { w, h, cx, cy, baseR, dpr };
            syncAnchorBounds();
        };

        updateLayoutMetrics();
        const rafSync = requestAnimationFrame(updateLayoutMetrics);
        window.addEventListener("resize", updateLayoutMetrics, { passive: true });
        window.addEventListener("transitionend", syncAnchorBounds, { passive: true });
        let ro = null;
        if (typeof ResizeObserver !== "undefined" && anchorRef?.current) {
            ro = new ResizeObserver(() => updateLayoutMetrics());
            ro.observe(anchorRef.current);
        }
        return () => {
            cancelAnimationFrame(rafSync);
            window.removeEventListener("resize", updateLayoutMetrics);
            window.removeEventListener("transitionend", syncAnchorBounds);
            if (ro) ro.disconnect();
        };
    }, [anchorRef, syncAnchorBounds]);

    useEffect(() => {
        let isRunning = true;
        let prevTime = performance.now();
        let lastBoundsSyncAt = 0;
        let smoothLevel = 0.08;
        let smoothSpinSpeed = 0.44;
        let smoothWaveSpeed = 1.15;
        let smoothScaleFactor = 0.94;
        let smoothSpeakingMix = 0;
        let smoothThinkingMix = 0;
        let smoothMutedMix = 0;
        let rotY = 0;
        let rotX = 0.22;
        const micFreqData = new Uint8Array(64);
        const ttsFreqData = new Uint8Array(64);

        const deepCobaltSprite = createParticleSprite("29, 78, 216");
        const sapphireSprite = createParticleSprite("59, 130, 246");
        const cyanSprite = createParticleSprite("6, 182, 212");
        const violetSprite = createParticleSprite("124, 58, 237");
        const roseSprite = createParticleSprite("219, 39, 119");

        // Pre-baked 120 FPS mist glow sprites (zero per-frame radial gradients or GC allocations)
        const mistBlueSprite = createAuroraMistSprite("59, 130, 246", 0.32);
        const mistVioletSprite = createAuroraMistSprite("139, 92, 246", 0.32);
        const mistCyanSprite = createAuroraMistSprite("6, 182, 212", 0.32);
        const mistRoseSprite = createAuroraMistSprite("236, 72, 153", 0.32);
        const mistCoreSprite = createAuroraMistSprite("255, 255, 255", 0.42);
        const cachedCtx = canvasRef.current?.getContext("2d", { alpha: true }) || null;

        const readAnalyserLevel = (analyser, buf) => {
            if (!analyser) return 0;
            try {
                const needed = Math.min(buf.length, analyser.frequencyBinCount || buf.length);
                analyser.getByteFrequencyData(buf);
                let sum = 0;
                for (let i = 0; i < needed; i++) {
                    sum += buf[i] || 0;
                }
                return sum / (Math.max(1, needed) * 255);
            } catch {
                return 0;
            }
        };

        const animateFrame = (now) => {
            if (!isRunning) return;

            const rawDt = (now - prevTime) / 1000;
            const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(rawDt, 0.05)) : 0.016;
            prevTime = now;

            const { state: curState, isMuted: curMuted, isUserSpeaking: curSpeaking } = liveVisualStateRef.current;

            let targetLevel = 0.08;
            if (curMuted || curState === "idle") {
                targetLevel = 0.04;
            } else if (curState === "listening") {
                const liveMicLevel = readAnalyserLevel(analyserRef?.current, micFreqData);
                if (liveMicLevel > 0.015) {
                    targetLevel = Math.max(0.16, Math.min(1.0, liveMicLevel * 3.1));
                } else if (curSpeaking) {
                    const t = now * 0.0045;
                    targetLevel = 0.56 + 0.32 * Math.sin(t) + 0.1 * Math.cos(t * 2.3);
                } else {
                    const t = now * 0.0018;
                    targetLevel = 0.14 + 0.07 * Math.sin(t);
                }
            } else if (curState === "speaking") {
                const liveTtsLevel = readAnalyserLevel(ttsAnalyserRef?.current, ttsFreqData);
                if (liveTtsLevel > 0.015) {
                    targetLevel = Math.max(0.26, Math.min(1.0, liveTtsLevel * 2.8));
                } else {
                    const t = now * 0.0065;
                    const pulseAge = ttsWordPulseRef?.current ? (now - ttsWordPulseRef.current) / 1000 : 99;
                    const wordBoost = pulseAge < 0.25 ? Math.cos((pulseAge / 0.25) * (Math.PI / 2)) * 0.32 : 0;
                    const cadence = 0.54 + 0.24 * Math.sin(t) + 0.14 * Math.sin(t * 2.35) + 0.08 * Math.cos(t * 3.7);
                    targetLevel = Math.max(0.24, Math.min(1.0, cadence + wordBoost));
                }
            } else if (curState === "thinking") {
                const t = now * 0.0038;
                targetLevel = 0.38 + 0.2 * Math.sin(t);
            }

            // Velocity dampening & silky exponential state smoothing (eliminates rapid state-change jitter)
            const levelLerp = 1 - Math.exp(-dt * 14);
            const stateDamp = 1 - Math.exp(-dt * 7.5);
            smoothLevel += (targetLevel - smoothLevel) * levelLerp;

            const isSpeakingState = curState === "speaking" && !curMuted;
            const isThinkingState = curState === "thinking" && !curMuted;
            const isActiveVoice = curSpeaking && curState === "listening" && !curMuted;

            smoothSpeakingMix += ((isSpeakingState ? 1 : 0) - smoothSpeakingMix) * stateDamp;
            smoothThinkingMix += ((isThinkingState ? 1 : 0) - smoothThinkingMix) * stateDamp;
            smoothMutedMix += ((curMuted ? 1 : 0) - smoothMutedMix) * stateDamp;

            const targetSpinSpeed = isThinkingState ? 1.45 : isSpeakingState ? 0.9 : curMuted ? 0.14 : 0.42;
            const targetWaveSpeed = isThinkingState ? 3.1 : isSpeakingState ? 2.5 : 1.15;
            smoothSpinSpeed += (targetSpinSpeed - smoothSpinSpeed) * stateDamp;
            smoothWaveSpeed += (targetWaveSpeed - smoothWaveSpeed) * stateDamp;

            const time = now * 0.0024;
            const canvas = canvasRef.current;
            const ctx = cachedCtx || (canvas ? canvas.getContext("2d", { alpha: true }) : null);
            if (canvas && ctx) {
                // Throttled bounds sync avoids per-frame DOM layout reflow during React updates
                if (now - lastBoundsSyncAt > 180) {
                    lastBoundsSyncAt = now;
                    syncAnchorBounds();
                }
                const layout = cachedLayoutRef.current;
                const targetCx = layout.cx;
                const targetCy = layout.cy;
                const targetBaseR = layout.baseR;

                if (!smoothPosRef.current) {
                    smoothPosRef.current = { cx: targetCx, cy: targetCy, baseR: Math.max(24, targetBaseR || 120) };
                } else {
                    const posLerp = 1 - Math.exp(-dt * 11);
                    smoothPosRef.current.cx += (targetCx - smoothPosRef.current.cx) * posLerp;
                    smoothPosRef.current.cy += (targetCy - smoothPosRef.current.cy) * posLerp;
                    smoothPosRef.current.baseR += (Math.max(24, targetBaseR || 120) - smoothPosRef.current.baseR) * posLerp;
                }
                const { w, h, dpr = 1 } = layout;
                const { cx, cy, baseR } = smoothPosRef.current;
                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.clearRect(0, 0, w, h);

                rotY += dt * smoothSpinSpeed;
                rotX = 0.26 + Math.sin(time * 0.45) * 0.16;

                const breath = Math.sin(time * (1.6 + smoothSpeakingMix * 1.9)) * (0.018 + smoothSpeakingMix * 0.014);
                const targetScale = curMuted
                    ? 0.86
                    : 0.94 + smoothLevel * (0.2 - smoothThinkingMix * 0.06) + breath;
                smoothScaleFactor += (targetScale - smoothScaleFactor) * levelLerp;

                const safeBaseR = Number.isFinite(baseR) ? Math.max(24, baseR) : 120;
                const sphereR = Math.max(18, safeBaseR * Math.max(0.35, smoothScaleFactor));

                // Pure Gemini Live Soft Volumetric Mist Aura via pre-baked sprites (zero GC / locked 120 FPS)
                const heartbeatPulse = 0.5 + 0.5 * Math.sin(time * (1.9 + smoothSpeakingMix * 1.5));
                const auroraSpeed = 0.55 + smoothSpeakingMix * 0.6 + smoothThinkingMix * 0.95;
                const auroraOrbitR = sphereR * (0.22 + smoothLevel * 0.08);
                const mutedScale = 1 - smoothMutedMix * 0.68;
                const thirdSprite = smoothSpeakingMix > 0.45 ? mistRoseSprite : mistCyanSprite;
                const baseAngle = time * auroraSpeed;

                if (mistBlueSprite) {
                    const lx = cx + Math.cos(baseAngle) * auroraOrbitR;
                    const ly = cy + Math.sin(baseAngle * 1.12) * (auroraOrbitR * 0.85);
                    const r = Math.max(12, sphereR * 1.32);
                    ctx.globalAlpha = (0.24 + smoothLevel * 0.12) * mutedScale;
                    ctx.drawImage(mistBlueSprite, lx - r, ly - r, r * 2, r * 2);
                }
                if (mistVioletSprite) {
                    const ang = baseAngle + 2.0943951;
                    const lx = cx + Math.cos(ang) * auroraOrbitR;
                    const ly = cy + Math.sin(ang * 1.12) * (auroraOrbitR * 0.85);
                    const r = Math.max(12, sphereR * 1.28);
                    ctx.globalAlpha = (0.21 + smoothLevel * 0.12) * mutedScale;
                    ctx.drawImage(mistVioletSprite, lx - r, ly - r, r * 2, r * 2);
                }
                if (thirdSprite) {
                    const ang = baseAngle + 4.1887902;
                    const lx = cx + Math.cos(ang) * auroraOrbitR;
                    const ly = cy + Math.sin(ang * 1.12) * (auroraOrbitR * 0.85);
                    const r = Math.max(12, sphereR * 1.26);
                    ctx.globalAlpha = (0.20 + smoothLevel * 0.12) * mutedScale;
                    ctx.drawImage(thirdSprite, lx - r, ly - r, r * 2, r * 2);
                }

                if (mistCoreSprite) {
                    const nucleusR = Math.max(6, sphereR * (0.62 + smoothLevel * 0.12 + heartbeatPulse * 0.04));
                    ctx.globalAlpha = (0.82 + smoothLevel * 0.12) * (1 - smoothMutedMix * 0.55);
                    ctx.drawImage(mistCoreSprite, cx - nucleusR, cy - nucleusR, nucleusR * 2, nucleusR * 2);
                }

                ctx.globalCompositeOperation = "source-over";

                    const cosY = Math.cos(rotY);
                    const sinY = Math.sin(rotY);
                    const cosX = Math.cos(rotX);
                    const sinX = Math.sin(rotX);
                    const fov = sphereR * 3.2;
                    const waveSpeed = smoothWaveSpeed;
                    const hueTimeOffset = time * 0.09;
                    const particleStep = w <= 640 ? 2 : 1;

                    // Pure Gemini Fine-Dust Particle Sphere (fast cached sprites + velocity-damped waves)
                    if (deepCobaltSprite && sapphireSprite && cyanSprite && violetSprite && roseSprite) {
                        for (let i = 0; i < ORB_PARTICLES.length; i += particleStep) {
                            const p = ORB_PARTICLES[i];
                            const harmonic1 = Math.sin(p.lat * 3.6 + p.lon * 2.2 - time * waveSpeed + p.phase * 0.3);
                            const harmonic2 = Math.cos(p.lon * 3.0 - p.lat * 2.4 + time * (waveSpeed * 0.78));
                            const crest = harmonic1 * harmonic2;
                            const displace = p.isInner
                                ? crest * (0.015 + smoothLevel * 0.055)
                                : crest * (0.024 + smoothLevel * 0.1);

                            const radialFactor = 1 + displace;
                            const px = p.x * radialFactor;
                            const py = p.y * radialFactor;
                            const pz = p.z * radialFactor;

                            const rx1 = px * cosY - pz * sinY;
                            const rz1 = px * sinY + pz * cosY;
                            const ry2 = py * cosX - rz1 * sinX;
                            const rz2 = py * sinX + rz1 * cosX;

                            const persp = fov / Math.max(40, fov - rz2 * sphereR);
                            const sx = cx + rx1 * sphereR * persp;
                            const sy = cy + ry2 * sphereR * persp;

                            const depthNorm = Math.max(0, Math.min(1, (rz2 + 1.0) * 0.5));
                            const absZ = Math.max(0, 1 - Math.abs(rz2));
                            const fresnelRim = absZ * absZ * 0.42;
                            const crestBoost = Math.max(0, crest) * (0.24 + smoothLevel * 0.36);
                            let alpha = Math.max(0.08, Math.min(0.95, (0.14 + depthNorm * 0.52 + fresnelRim + crestBoost) * (1 - smoothMutedMix * 0.66)));
                            if (p.isInner) {
                                alpha *= 0.52;
                            }

                            const drawSz = Math.max(1.1, p.size * persp * (0.85 + Math.max(0, crest) * 0.28 + smoothLevel * 0.16));

                            const angleHue = (p.hueBase + hueTimeOffset) % 1;
                            let sprite = sapphireSprite;
                            if (angleHue < 0.26) sprite = isActiveVoice ? cyanSprite : deepCobaltSprite;
                            else if (angleHue < 0.52) sprite = sapphireSprite;
                            else if (angleHue < 0.72) sprite = cyanSprite;
                            else if (angleHue < 0.9) sprite = violetSprite;
                            else sprite = smoothSpeakingMix > 0.45 ? roseSprite : violetSprite;

                            ctx.globalAlpha = alpha;
                            ctx.drawImage(sprite, sx - drawSz * 0.5, sy - drawSz * 0.5, drawSz, drawSz);
                        }
                    }

                    ctx.restore();
            }

            animationFrameRef.current = requestAnimationFrame(animateFrame);
        };

        animationFrameRef.current = requestAnimationFrame(animateFrame);

        return () => {
            isRunning = false;
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [analyserRef, ttsAnalyserRef, ttsWordPulseRef, syncAnchorBounds]);

    return <canvas ref={canvasRef} className="indica-neural-orb-canvas" />;
}

// Fixed Stable Clickable Orb Anchor (never shifts vertically when conversation grows!)
function IndicaAcousticVisualizer({
    state,
    isMuted = false,
    onOrbClick,
    orbAnchorRef,
}) {
    return (
        <div className="indica-live-soundstage-row">
            <div
                ref={orbAnchorRef}
                className={`indica-live-orb-button-wrap state-${isMuted ? "muted" : state}`}
                onClick={onOrbClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onOrbClick?.();
                    }
                }}
                title={state === "speaking" ? "Tap sphere to interrupt" : "Tap sphere to speak or send"}
                aria-label={isMuted ? "Microphone muted - tap to unmute" : "Indica Live Intelligence Sphere"}
            >
                {isMuted && (
                    <div className="indica-orb-muted-badge">
                        <MicOff size={18} strokeWidth={2.1} />
                    </div>
                )}
            </div>
        </div>
    );
}

function BrowseSiteChips({ sources }) {
    if (!Array.isArray(sources) || sources.length === 0) return null;
    return (
        <div className="indica-browse-site-chips">
            {sources.slice(0, 6).map((src, sIdx) => {
                let domain = src.publisher || "web";
                try {
                    domain = new URL(src.url).hostname.replace(/^www\./, "");
                } catch {
                    // keep publisher
                }
                return (
                    <a
                        key={`${src.url}-${sIdx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="indica-browse-site-chip"
                        title={src.title || domain}
                    >
                        <img
                            src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`}
                            alt=""
                            width={12}
                            height={12}
                        />
                        <span>{domain}</span>
                    </a>
                );
            })}
        </div>
    );
}

function LiveRichAttachments({ turn, onOpenLightbox }) {
    if (!turn) return null;
    const turnImages = Array.isArray(turn.images) ? turn.images : [];
    const turnSources = Array.isArray(turn.sources) ? turn.sources : [];
    return (
        <>
            {turn.detailedSummary && (
                <div className="indica-live-detail-card">
                    <div className="indica-live-detail-header">
                        <Sparkles size={13} />
                        <span>{turn.visualTitle || "Detailed Research Briefing"}</span>
                    </div>
                    <div className="indica-live-detail-body">{turn.detailedSummary}</div>
                </div>
            )}

            {turn.generatedImage?.dataUrl && (
                <div className="indica-live-generated-card">
                    <div className="indica-live-visual-header">
                        <span>{turn.visualTitle || "Indica AI Vision Studio"}</span>
                    </div>
                    <button
                        type="button"
                        className="indica-live-generated-thumb"
                        onClick={() => onOpenLightbox?.({
                            url: turn.generatedImage.dataUrl,
                            alt: turn.generatedImage.prompt || "Indica AI Studio Artwork",
                            attribution: turn.generatedImage.provider || "Indica AI Studio",
                            sourceUrl: "",
                        })}
                    >
                        <img
                            src={turn.generatedImage.dataUrl}
                            alt={turn.generatedImage.prompt || "Generated Artwork"}
                        />
                    </button>
                </div>
            )}

            {turnImages.length > 0 && (
                <div className="indica-live-visual-card" aria-label="Visual pictures">
                    <div className="indica-live-visual-header">
                        <span>Visual Reference ({turnImages.length})</span>
                        {turn.browsedQuery && <small>{turn.browsedQuery}</small>}
                    </div>
                    <div className="indica-live-visual-grid">
                        {turnImages.map((img, imgIdx) => (
                            <button
                                key={`${img.url}-${imgIdx}`}
                                type="button"
                                className="indica-live-visual-thumb"
                                onClick={() => onOpenLightbox?.(img)}
                                title={img.alt || "Click to enlarge"}
                            >
                                <img
                                    src={img.url}
                                    alt={img.alt || `Visual ${imgIdx + 1}`}
                                    loading="lazy"
                                    onError={(e) => {
                                        const card = e.currentTarget.closest(".indica-live-visual-thumb");
                                        if (card) card.style.display = "none";
                                    }}
                                />
                                {img.attribution && (
                                    <span className="indica-live-visual-cap">{img.attribution}</span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {turnSources.length > 0 && (
                <div className="indica-live-related-links" aria-label="Related links">
                    <div className="indica-live-related-links-title">Related links</div>
                    <div className="indica-live-related-links-list">
                        {turnSources.map((source, linkIndex) => {
                            let domain = "";
                            try {
                                domain = new URL(source.url).hostname.replace(/^www\./, "");
                            } catch {
                                domain = source.publisher || "Web source";
                            }
                            return (
                                <a
                                    key={`${source.url}-${linkIndex}`}
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="indica-live-related-link"
                                >
                                    <span>{source.title || domain}</span>
                                    <small>{domain}</small>
                                </a>
                            );
                        })}
                    </div>
                </div>
            )}
        </>
    );
}

function isSimpleFollowUpOrAck(text = "") {
    const clean = String(text || "").trim().toLowerCase().replace(/[.!?,।]+$/g, "");
    if (!clean || clean.length < 3) return true;
    return /^(?:ok|okay|alright|fine|yes|yeah|no|nope|accha|achha|theek\s+hai|thik\s+hai|thanks|thank\s+you|dhanyawad|dhonnobad|shukriya|bye|bye\s+bye|goodbye|tell\s+me\s+more|more\s+details|explain\s+more|continue|go\s+on|aur\s+batao|aur\s+detail|aro\s+bolo|humm?|hmm+)$/i.test(clean);
}

export function IndicaLiveAssistant({
    isOpen = true,
    isClosing = false,
    onClose,
    initialLanguage = "auto",
    initialPrompt = "",
    onOpenInWorkspace,
    onReturnToChat,
}) {
    const { saveLiveSessionTurn, userMemory, saveBrainMemoryNotes, openAuthModal, isAuthenticated, history: accountHistory } = useAuth();
    const userMemoryRef = useRef(userMemory);
    useEffect(() => {
        userMemoryRef.current = userMemory;
    }, [userMemory]);
    const accountHistoryRef = useRef(accountHistory);
    useEffect(() => {
        accountHistoryRef.current = accountHistory;
    }, [accountHistory]);
    const isAuthenticatedRef = useRef(isAuthenticated);
    useEffect(() => {
        isAuthenticatedRef.current = isAuthenticated;
    }, [isAuthenticated]);
    const restoredSnapshotRef = useRef(null);
    if (restoredSnapshotRef.current === null && typeof window !== "undefined") {
        restoredSnapshotRef.current = loadLiveSessionSnapshot() || false;
    }
    const initialSnap =
        restoredSnapshotRef.current && !String(initialPrompt || "").trim()
            ? restoredSnapshotRef.current
            : null;
    const isResumedSessionMountRef = useRef(Boolean(initialSnap?.isActive));
    const resumedTurnTriggeredRef = useRef(false);
    const liveSessionIdRef = useRef(
        initialSnap?.sessionId ||
            `live_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    );
    const [state, setState] = useState(initialSnap?.isMuted ? "idle" : "listening"); // 'listening' | 'thinking' | 'speaking' | 'idle'
    const [selectedLanguage, setSelectedLanguage] = useState(initialSnap?.selectedLanguage || initialLanguage);
    const [activeAgent, setActiveAgent] = useState(() =>
        getVoiceAgentForLanguage(
            initialSnap?.detectedLangCode ||
                ((initialSnap?.selectedLanguage || initialLanguage) === "auto"
                    ? "hi"
                    : initialSnap?.selectedLanguage || initialLanguage)
        )
    );
    const [detectedLangCode, setDetectedLangCode] = useState(initialSnap?.detectedLangCode || null);
    const [langDropdownOpen, setLangDropdownOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(Boolean(initialSnap?.isMuted));
    const [pendingAppUpdate, setPendingAppUpdate] = useState(false);
    const [resumedSessionNotice, setResumedSessionNotice] = useState(Boolean(initialSnap?.isActive));

    // Live Camera Vision State (Front & Back camera support)
    const [cameraEnabled, setCameraEnabled] = useState(initialSnap ? initialSnap.cameraEnabled !== false : true);
    const [cameraStatus, setCameraStatus] = useState("idle"); // 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'
    const [cameraFacingMode, setCameraFacingMode] = useState(
        initialSnap?.cameraFacingMode === "environment" ? "environment" : "user"
    ); // 'user' (front) | 'environment' (back)
    const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
    const [cameraExpanded, setCameraExpanded] = useState(false);
    const [cameraPos, setCameraPos] = useState(null); // { x, y } when dragged freely
    const [screenPos, setScreenPos] = useState(null); // { x, y } when dragged freely
    const [draggingId, setDraggingId] = useState(null); // 'camera' | 'screen' | popupId
    const [lightboxImage, setLightboxImage] = useState(null);
    const cameraPipRef = useRef(null);
    const screenPipRef = useRef(null);
    const cameraVideoRef = useRef(null);
    const cameraStreamRef = useRef(null);
    const cameraCanvasRef = useRef(null);
    const cameraFacingRef = useRef(initialSnap?.cameraFacingMode === "environment" ? "environment" : "user");
    const cameraEnabledRef = useRef(initialSnap ? initialSnap.cameraEnabled !== false : true);
    const cameraTokenRef = useRef(0);

    useEffect(() => {
        cameraFacingRef.current = cameraFacingMode;
    }, [cameraFacingMode]);

    useEffect(() => {
        cameraEnabledRef.current = cameraEnabled;
    }, [cameraEnabled]);

    const [showTranscript, setShowTranscript] = useState(initialSnap ? initialSnap.showTranscript !== false : true);
    const [currentUserText, setCurrentUserText] = useState(
        initialSnap?.currentUserText || initialSnap?.pendingDraftText || ""
    );
    const [currentAiText, setCurrentAiText] = useState(initialSnap?.currentAiText || "");
    const [isHearingAudio, setIsHearingAudio] = useState(false);
    const [conversationHistory, setConversationHistory] = useState(
        Array.isArray(initialSnap?.conversationHistory) ? initialSnap.conversationHistory : []
    );
    const [liveSearchSources, setLiveSearchSources] = useState([]);
    const [isLinkRequest, setIsLinkRequest] = useState(false);
    const [lastSearchQuery, setLastSearchQuery] = useState(initialSnap?.lastSearchQuery || "");
    const [liveBrowseSteps, setLiveBrowseSteps] = useState([]);
    const [liveBrowseSourcesPreview, setLiveBrowseSourcesPreview] = useState([]);
    // Live Screen Share, Clipboard Screenshot Paste, Mini HUD (Document PiP) & Multimodal Emotion State
    const [screenShareStatus, setScreenShareStatus] = useState("idle"); // 'idle' | 'requesting' | 'active' | 'denied' | 'unsupported'
    const [screenExpanded, setScreenExpanded] = useState(false);
    const [pastedScreenFrame, setPastedScreenFrame] = useState(null); // { dataUrl, label }
    const [pipSupported, setPipSupported] = useState(false);
    const [isPipOpen, setIsPipOpen] = useState(false);
    const [detectedMood, setDetectedMood] = useState(initialSnap?.detectedMood || "");
    const [detectedMoodCue, setDetectedMoodCue] = useState(initialSnap?.detectedMoodCue || "");
    const [cameraWellnessSignal, setCameraWellnessSignal] = useState({ level: "calm", fatigueScore: 0, cue: "" });
    const [ambientCompanionEnabled, setAmbientCompanionEnabled] = useState(true);
    const [indicaHeart, setIndicaHeart] = useState(() => normalizeHeartState());
    const [pcCompanionConnected, setPcCompanionConnected] = useState(false);
    const [activeMediaPlayer, setActiveMediaPlayer] = useState(initialSnap?.activeMediaPlayer || null);
    const [mediaPlayerPos, setMediaPlayerPos] = useState(null);
    const [mediaPaused, setMediaPaused] = useState(Boolean(initialSnap?.mediaPaused));
    const [mediaMuted, setMediaMuted] = useState(Boolean(initialSnap?.mediaMuted));
    const screenVideoRef = useRef(null);
    const screenStreamRef = useRef(null);
    const screenCanvasRef = useRef(null);
    const pastedScreenFrameRef = useRef(null);
    const pipWindowRef = useRef(null);
    const mediaPlayerRef = useRef(null);
    const mediaIframeRef = useRef(null);
    const activeMediaPlayerRef = useRef(null);
    const mediaPausedRef = useRef(false);
    const youtubePausedForSpeechRef = useRef(false);
    activeMediaPlayerRef.current = activeMediaPlayer;
    mediaPausedRef.current = mediaPaused;
    const pcCompanionConnectedRef = useRef(false);
    const companionWatchArmedRef = useRef(false);
    const consecutiveSttErrorsRef = useRef(0);
    const indicaHeartRef = useRef(indicaHeart);
    const cameraWellnessRef = useRef(cameraWellnessSignal);
    const wellnessCanvasRef = useRef(null);
    const prevWellnessLumaRef = useRef(null);
    const callStartedAtRef = useRef(Date.now());
    const ambientEnabledRef = useRef(true);
    const vocalMetricsRef = useRef({ samples: [], speechStartAt: 0 });

    useEffect(() => {
        indicaHeartRef.current = indicaHeart;
    }, [indicaHeart]);

    useEffect(() => {
        cameraWellnessRef.current = cameraWellnessSignal;
    }, [cameraWellnessSignal]);

    useEffect(() => {
        ambientEnabledRef.current = ambientCompanionEnabled;
    }, [ambientCompanionEnabled]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        try {
            const savedAmbient = localStorage.getItem("indica_ambient_companion_v1");
            if (savedAmbient === "0") {
                setAmbientCompanionEnabled(false);
                ambientEnabledRef.current = false;
            }
        } catch {
            // ignore
        }
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        try {
            const savedRaw = localStorage.getItem("indica_heart_state_v1");
            if (savedRaw) {
                const hydrated = normalizeHeartState(JSON.parse(savedRaw));
                setIndicaHeart(hydrated);
                indicaHeartRef.current = hydrated;
            }
        } catch {
            // ignore storage errors
        }
    }, []);

    useEffect(() => {
        pcCompanionConnectedRef.current = pcCompanionConnected;
    }, [pcCompanionConnected]);

    useEffect(() => {
        pastedScreenFrameRef.current = pastedScreenFrame;
    }, [pastedScreenFrame]);

    useEffect(() => {
        if (typeof window !== "undefined" && "documentPictureInPicture" in window) {
            setPipSupported(true);
        }
    }, []);

    // Real-time lightweight camera ambient wellness & fatigue sampler (48x36 pixel ROI every 4.5s)
    useEffect(() => {
        if (!isOpen || isClosing || cameraStatus !== "active") {
            setCameraWellnessSignal({ level: "calm", fatigueScore: 0, cue: "" });
            return;
        }
        let stillCount = 0;
        const sampleTimer = setInterval(() => {
            const video = cameraVideoRef.current;
            if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
            try {
                if (!wellnessCanvasRef.current) {
                    wellnessCanvasRef.current = document.createElement("canvas");
                }
                const c = wellnessCanvasRef.current;
                const w = 48;
                const h = 36;
                c.width = w;
                c.height = h;
                const ctx = c.getContext("2d", { willReadFrequently: true });
                if (!ctx) return;
                ctx.drawImage(video, 0, 0, w, h);
                const data = ctx.getImageData(0, 0, w, h).data;

                let lumaSum = 0;
                const sampleCount = w * h;
                const prevGrid = prevWellnessLumaRef.current;
                const nextGrid = new Float32Array(sampleCount);
                let deltaSum = 0;

                for (let i = 0; i < sampleCount; i++) {
                    const p = i * 4;
                    const y = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
                    nextGrid[i] = y;
                    lumaSum += y;
                    if (prevGrid && prevGrid.length === sampleCount) {
                        deltaSum += Math.abs(y - prevGrid[i]);
                    }
                }
                prevWellnessLumaRef.current = nextGrid;

                const avgLuma = lumaSum / sampleCount;
                const avgMotion = prevGrid ? deltaSum / sampleCount : 4;
                if (avgMotion < 1.35) {
                    stillCount = Math.min(12, stillCount + 1);
                } else if (avgMotion > 4.2) {
                    stillCount = Math.max(0, stillCount - 2);
                }

                const hr = new Date().getHours();
                const lateNightBoost = hr >= 23 || hr < 5 ? 24 : hr >= 21 ? 10 : 0;
                const sessionMins = Math.max(0, (Date.now() - callStartedAtRef.current) / 60000);
                const durationBoost = sessionMins >= 40 ? 22 : sessionMins >= 20 ? 12 : 0;
                const dimLightBoost = avgLuma < 52 ? 22 : avgLuma < 80 ? 10 : 0;
                const stillnessBoost = stillCount >= 5 ? 20 : stillCount >= 3 ? 10 : 0;
                const moodBoost = detectedMood === "tired" || detectedMood === "sad"
                    ? 24
                    : detectedMood === "stressed" || detectedMood === "frustrated"
                    ? 18
                    : 0;

                const fatigueScore = Math.max(
                    0,
                    Math.min(100, Math.round(lateNightBoost + durationBoost + dimLightBoost + stillnessBoost + moodBoost))
                );
                const level = fatigueScore >= 72
                    ? "fatigued"
                    : fatigueScore >= 52
                    ? "strained"
                    : fatigueScore >= 28
                    ? "focused"
                    : "calm";

                const cues = [];
                if (avgLuma < 52) cues.push("dim room light");
                if (stillCount >= 4) cues.push("quietly absorbed posture");
                if (hr >= 23 || hr < 5) cues.push("late-night session");
                if (sessionMins >= 25) cues.push(`${Math.round(sessionMins)}m screen focus`);
                if (detectedMood === "tired" || detectedMood === "stressed") cues.push(`${detectedMood} expression`);

                setCameraWellnessSignal({
                    level,
                    fatigueScore,
                    cue: cues.join(", "),
                });
            } catch {
                // ignore canvas taint or read errors
            }
        }, 4500);

        return () => clearInterval(sampleTimer);
    }, [isOpen, isClosing, cameraStatus, detectedMood]);
    const [liveBrowseQueryLabel, setLiveBrowseQueryLabel] = useState("");
    const [expandedTraceTurns, setExpandedTraceTurns] = useState({});
    const [isSplitStageActive, setIsSplitStageActive] = useState(Boolean(initialSnap?.isSplitStageActive));
    const [mainStageTopic, setMainStageTopic] = useState(initialSnap?.mainStageTopic || "");
    const [topicPopups, setTopicPopups] = useState([]);
    const topicPopupsRef = useRef([]);
    topicPopupsRef.current = topicPopups;
    const isSplitStageRef = useRef(Boolean(initialSnap?.isSplitStageActive));
    const mainStageTopicRef = useRef(initialSnap?.mainStageTopic || "");
    const popupZCounterRef = useRef(1);
    const popupTimersRef = useRef(new Map());
    const chatScrollRef = useRef(null);

    useEffect(() => {
        isSplitStageRef.current = isSplitStageActive;
    }, [isSplitStageActive]);

    useEffect(() => {
        mainStageTopicRef.current = mainStageTopic;
    }, [mainStageTopic]);

    const clearPopupTimer = useCallback((popupId) => {
        const timer = popupTimersRef.current.get(popupId);
        if (timer) {
            clearTimeout(timer);
            popupTimersRef.current.delete(popupId);
        }
    }, []);

    const clearAllPopupTimers = useCallback(() => {
        for (const timer of popupTimersRef.current.values()) {
            clearTimeout(timer);
        }
        popupTimersRef.current.clear();
    }, []);

    const closeTopicPopup = useCallback((popupId) => {
        clearPopupTimer(popupId);
        setTopicPopups((prev) => prev.map((p) => (p.id === popupId ? { ...p, isClosing: true } : p)));
        setTimeout(() => {
            setTopicPopups((prev) => prev.filter((p) => p.id !== popupId));
        }, 220);
    }, [clearPopupTimer]);

    const dismissAllOpenPopups = useCallback(() => {
        clearAllPopupTimers();
        setTopicPopups((prev) => {
            if (prev.length === 0) return prev;
            return prev.map((p) => ({ ...p, isClosing: true }));
        });
        setTimeout(() => {
            setTopicPopups((prev) => prev.filter((p) => !p.isClosing));
        }, 220);
    }, [clearAllPopupTimers]);

    const schedulePopupAutoClose = useCallback((popupId, durationMs = 12000) => {
        if (!popupId) return;
        clearPopupTimer(popupId);
        setTopicPopups((prev) =>
            prev.map((p) => (p.id === popupId ? { ...p, autoCloseMs: durationMs } : p))
        );
        const timer = setTimeout(() => {
            popupTimersRef.current.delete(popupId);
            closeTopicPopup(popupId);
        }, durationMs);
        popupTimersRef.current.set(popupId, timer);
    }, [clearPopupTimer, closeTopicPopup]);

    const pausePopupAutoClose = useCallback((popupId) => {
        clearPopupTimer(popupId);
    }, [clearPopupTimer]);

    const focusTopicPopup = useCallback((popupId) => {
        const nextZ = ++popupZCounterRef.current;
        setTopicPopups((prev) => prev.map((p) => (p.id === popupId ? { ...p, zOrder: nextZ } : p)));
    }, []);

    const beginFloatingDrag = useCallback((e, dragKey, element, onMovePos, onFinishDrag) => {
        if (!element) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (e.target?.closest?.("button, a, input, textarea, select")) return;

        const rect = element.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const origLeft = rect.left;
        const origTop = rect.top;
        const boxW = rect.width;
        const boxH = rect.height;
        let moved = false;

        setDraggingId(dragKey);
        e.preventDefault();

        const handlePointerMove = (moveEvt) => {
            const dx = moveEvt.clientX - startX;
            const dy = moveEvt.clientY - startY;
            if (!moved && Math.hypot(dx, dy) < 4) return;
            moved = true;
            const maxX = Math.max(8, (window.innerWidth || 1200) - boxW - 8);
            const maxY = Math.max(8, (window.innerHeight || 800) - boxH - 8);
            const nextX = Math.max(8, Math.min(maxX, Math.round(origLeft + dx)));
            const nextY = Math.max(8, Math.min(maxY, Math.round(origTop + dy)));
            onMovePos({ x: nextX, y: nextY });
        };

        const cleanup = () => {
            setDraggingId((curr) => (curr === dragKey ? null : curr));
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", cleanup);
            window.removeEventListener("pointercancel", cleanup);
            onFinishDrag?.(moved);
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", cleanup);
        window.addEventListener("pointercancel", cleanup);
    }, []);

    useEffect(() => {
        if (chatScrollRef.current) {
            chatScrollRef.current.scrollTo({
                top: chatScrollRef.current.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [conversationHistory, currentUserText, currentAiText, state, liveBrowseSteps, liveBrowseSourcesPreview]);

    // References
    const recognitionRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const ttsAnalyserRef = useRef(null);
    const ttsWordPulseRef = useRef(0);
    const audioProgressTimerRef = useRef(null);
    const browserSpeechRunRef = useRef(0);
    const browserSpeechSafetyTimerRef = useRef(null);
    const orbAnchorRef = useRef(null);
    const micStreamRef = useRef(null);
    const micSourceNodeRef = useRef(null);
    const micCompressorRef = useRef(null);
    const pcmProcessorRef = useRef(null);
    const pcmMuteGainRef = useRef(null);
    const pcmChunksRef = useRef([]);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const currentAudioRef = useRef(null);
    const ttsAbortControllerRef = useRef(null);
    const isMutedRef = useRef(Boolean(initialSnap?.isMuted));
    const silenceTimerRef = useRef(null);
    const speechSafetyTimerRef = useRef(null);
    const vadIntervalRef = useRef(null);
    const amplifiedDestRef = useRef(null);
    const activeMimeTypeRef = useRef("audio/webm");
    const shadowRecorderRef = useRef(null);
    const shadowChunksRef = useRef([]);
    const recognitionConfidenceRef = useRef(1);
    const stateRef = useRef(state);
    const selectedLanguageRef = useRef(selectedLanguage);
    const conversationHistoryRef = useRef(conversationHistory);
    const isProcessingTurnRef = useRef(false);
    const isStartingRef = useRef(false);
    const preferWhisperCaptureRef = useRef(false);
    const userSpokeRef = useRef(false);
    const liveTextRef = useRef(initialSnap?.pendingDraftText || "");
    const detectedLanguageRef = useRef(initialSnap?.detectedLangCode || null);
    const currentUserTextRef = useRef(currentUserText);
    const currentAiTextRef = useRef(currentAiText);
    const lastSearchQueryRef = useRef(lastSearchQuery);
    const detectedMoodRef = useRef(detectedMood);
    const detectedMoodCueRef = useRef(detectedMoodCue);
    const showTranscriptRef = useRef(showTranscript);
    const mediaMutedRef = useRef(mediaMuted);
    const initialBuildIdRef = useRef(null);
    const sideActivityObservedRef = useRef(false);
    const lastSideActivityAtRef = useRef(0);
    currentUserTextRef.current = currentUserText;
    currentAiTextRef.current = currentAiText;
    lastSearchQueryRef.current = lastSearchQuery;
    detectedMoodRef.current = detectedMood;
    detectedMoodCueRef.current = detectedMoodCue;
    showTranscriptRef.current = showTranscript;
    mediaMutedRef.current = mediaMuted;
    const startListeningRef = useRef(null);
    const idleFollowupTimerRef = useRef(null);
    const idleHangupHandlerRef = useRef(null);
    const idlePromptCountRef = useRef(0);
    const consecutiveErrorsRef = useRef(0);
    const sessionTokenRef = useRef(0);
    const initialPromptHandledRef = useRef(false);
    const pendingEndCallRef = useRef(false);
    const isEndingCallRef = useRef(false);

    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    useEffect(() => {
        isMutedRef.current = isMuted;
    }, [isMuted]);

    useEffect(() => {
        selectedLanguageRef.current = selectedLanguage;
    }, [selectedLanguage]);

    useEffect(() => {
        conversationHistoryRef.current = conversationHistory;
    }, [conversationHistory]);

    const stopCameraStream = useCallback(() => {
        cameraTokenRef.current += 1;
        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach((track) => {
                try {
                    track.stop();
                } catch {
                    // ignore
                }
            });
            cameraStreamRef.current = null;
        }
        if (cameraVideoRef.current) {
            try {
                cameraVideoRef.current.srcObject = null;
            } catch {
                // ignore
            }
        }
    }, []);

    const startCameraStream = useCallback(async (targetFacing = cameraFacingRef.current, forceExact = false) => {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
            setCameraStatus("unavailable");
            return false;
        }

        const camToken = ++cameraTokenRef.current;
        const prevDeviceId = cameraStreamRef.current?.getVideoTracks?.()?.[0]?.getSettings?.()?.deviceId;
        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach((track) => {
                try {
                    track.stop();
                } catch {
                    // ignore
                }
            });
            cameraStreamRef.current = null;
        }

        setCameraStatus("requesting");

        const constraintAttempts = [
            ...(forceExact
                ? [{ video: { facingMode: { exact: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }]
                : []),
            { video: { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
            { video: { facingMode: targetFacing }, audio: false },
        ];

        // On desktop laptops with 2 webcams (e.g. built-in + external), allow cycling by deviceId when exact facing fails
        let videoInputs = [];
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            videoInputs = devices.filter((d) => d.kind === "videoinput");
            if (videoInputs.length > 1) {
                setHasMultipleCameras(true);
            }
        } catch {
            // ignore
        }

        if (forceExact && videoInputs.length > 1) {
            const altDevice = videoInputs.find((d) => d.deviceId && d.deviceId !== prevDeviceId);
            if (altDevice) {
                constraintAttempts.push({
                    video: { deviceId: { exact: altDevice.deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
                    audio: false,
                });
            }
        }
        constraintAttempts.push({ video: true, audio: false });

        let acquiredStream = null;
        let lastErr = null;
        for (const constraints of constraintAttempts) {
            try {
                acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
                if (acquiredStream) break;
            } catch (err) {
                lastErr = err;
                if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
                    break;
                }
            }
        }

        if (camToken !== cameraTokenRef.current || !cameraEnabledRef.current) {
            if (acquiredStream) {
                acquiredStream.getTracks().forEach((t) => t.stop());
            }
            return false;
        }

        if (!acquiredStream) {
            if (lastErr?.name === "NotAllowedError" || lastErr?.name === "PermissionDeniedError") {
                setCameraStatus("denied");
            } else {
                setCameraStatus("unavailable");
            }
            return false;
        }

        cameraStreamRef.current = acquiredStream;
        setCameraStatus("active");

        if (cameraVideoRef.current) {
            cameraVideoRef.current.srcObject = acquiredStream;
            void cameraVideoRef.current.play().catch(() => {});
        }

        try {
            const devicesAfter = await navigator.mediaDevices.enumerateDevices();
            const cams = devicesAfter.filter((d) => d.kind === "videoinput");
            setHasMultipleCameras(cams.length > 1);
        } catch {
            // ignore
        }

        return true;
    }, []);

    // Keep live video element bound whenever camera card renders or expands
    useEffect(() => {
        if (cameraStatus === "active" && cameraVideoRef.current && cameraStreamRef.current) {
            if (cameraVideoRef.current.srcObject !== cameraStreamRef.current) {
                cameraVideoRef.current.srcObject = cameraStreamRef.current;
            }
            void cameraVideoRef.current.play().catch(() => {});
        }
    }, [cameraStatus, cameraExpanded]);

    const captureCameraFrame = useCallback(() => {
        if (!cameraEnabledRef.current || !cameraStreamRef.current) return "";
        const video = cameraVideoRef.current;
        if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return "";

        try {
            const maxDim = 720;
            const srcW = video.videoWidth;
            const srcH = video.videoHeight;
            const ratio = Math.min(1, maxDim / Math.max(srcW, srcH));
            const outW = Math.max(160, Math.round(srcW * ratio));
            const outH = Math.max(120, Math.round(srcH * ratio));

            if (!cameraCanvasRef.current) {
                cameraCanvasRef.current = document.createElement("canvas");
            }
            const canvas = cameraCanvasRef.current;
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext("2d");
            if (!ctx) return "";
            // Always capture unmirrored so Vision AI reads text, signs & labels accurately
            ctx.drawImage(video, 0, 0, outW, outH);
            return canvas.toDataURL("image/jpeg", 0.78);
        } catch {
            return "";
        }
    }, []);

    const handleFlipCamera = useCallback(() => {
        const nextFacing = cameraFacingRef.current === "user" ? "environment" : "user";
        cameraFacingRef.current = nextFacing;
        setCameraFacingMode(nextFacing);
        if (!cameraEnabledRef.current) {
            cameraEnabledRef.current = true;
            setCameraEnabled(true);
        }
        void startCameraStream(nextFacing, true);
    }, [startCameraStream]);

    const handleToggleCamera = useCallback(() => {
        if (cameraEnabledRef.current && (cameraStatus === "active" || cameraStatus === "requesting")) {
            cameraEnabledRef.current = false;
            setCameraEnabled(false);
            setCameraStatus("idle");
            setCameraPos(null);
            stopCameraStream();
        } else {
            cameraEnabledRef.current = true;
            setCameraEnabled(true);
            void startCameraStream(cameraFacingRef.current, false);
        }
    }, [cameraStatus, startCameraStream, stopCameraStream]);

    const stopScreenShare = useCallback(() => {
        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach((track) => {
                try {
                    track.onended = null;
                    track.stop();
                } catch {
                    // ignore
                }
            });
            screenStreamRef.current = null;
        }
        if (screenVideoRef.current) {
            try {
                screenVideoRef.current.srcObject = null;
            } catch {
                // ignore
            }
        }
        setScreenShareStatus("idle");
        setScreenExpanded(false);
        setScreenPos(null);
    }, []);

    const startScreenShare = useCallback(async () => {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
            setScreenShareStatus("unsupported");
            return false;
        }
        stopScreenShare();
        setScreenShareStatus("requesting");
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 15 } },
                audio: false,
            });
            const track = stream.getVideoTracks?.()[0];
            if (track) {
                track.onended = () => {
                    stopScreenShare();
                };
            }
            screenStreamRef.current = stream;
            setScreenShareStatus("active");
            if (screenVideoRef.current) {
                screenVideoRef.current.srcObject = stream;
                void screenVideoRef.current.play().catch(() => {});
            }
            return true;
        } catch (err) {
            if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
                setScreenShareStatus("idle");
            } else {
                setScreenShareStatus("unsupported");
            }
            return false;
        }
    }, [stopScreenShare]);

    useEffect(() => {
        if (screenShareStatus === "active" && screenVideoRef.current && screenStreamRef.current) {
            if (screenVideoRef.current.srcObject !== screenStreamRef.current) {
                screenVideoRef.current.srcObject = screenStreamRef.current;
            }
            void screenVideoRef.current.play().catch(() => {});
        }
    }, [screenShareStatus, screenExpanded]);

    const captureScreenFrame = useCallback(() => {
        if (!screenStreamRef.current) return "";
        const video = screenVideoRef.current;
        if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return "";
        try {
            const maxDim = 1440;
            const srcW = video.videoWidth;
            const srcH = video.videoHeight;
            const ratio = Math.min(1, maxDim / Math.max(srcW, srcH));
            const outW = Math.max(320, Math.round(srcW * ratio));
            const outH = Math.max(180, Math.round(srcH * ratio));
            if (!screenCanvasRef.current) {
                screenCanvasRef.current = document.createElement("canvas");
            }
            const canvas = screenCanvasRef.current;
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext("2d");
            if (!ctx) return "";
            ctx.drawImage(video, 0, 0, outW, outH);
            return canvas.toDataURL("image/jpeg", 0.86);
        } catch {
            return "";
        }
    }, []);

    const handleToggleScreenShare = useCallback(() => {
        if (screenShareStatus === "active" || screenShareStatus === "requesting") {
            stopScreenShare();
        } else {
            void startScreenShare();
        }
    }, [screenShareStatus, startScreenShare, stopScreenShare]);

    const compressClipboardImage = useCallback((blob) => {
        return new Promise((resolve) => {
            try {
                const url = URL.createObjectURL(blob);
                const img = new Image();
                img.onload = () => {
                    try {
                        const maxDim = 1440;
                        const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                        const w = Math.max(160, Math.round((img.width || 640) * ratio));
                        const h = Math.max(120, Math.round((img.height || 480) * ratio));
                        const canvas = document.createElement("canvas");
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext("2d");
                        if (!ctx) {
                            URL.revokeObjectURL(url);
                            resolve("");
                            return;
                        }
                        ctx.drawImage(img, 0, 0, w, h);
                        URL.revokeObjectURL(url);
                        resolve(canvas.toDataURL("image/jpeg", 0.88));
                    } catch {
                        URL.revokeObjectURL(url);
                        resolve("");
                    }
                };
                img.onerror = () => {
                    URL.revokeObjectURL(url);
                    resolve("");
                };
                img.src = url;
            } catch {
                resolve("");
            }
        });
    }, []);

    // Instant Ctrl+V screenshot paste inside Live Indica (zero browser sharing banner!)
    useEffect(() => {
        if (!isOpen || isClosing) return;
        const handlePaste = async (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type && item.type.startsWith("image/")) {
                    const blob = item.getAsFile();
                    if (!blob) continue;
                    const dataUrl = await compressClipboardImage(blob);
                    if (dataUrl) {
                        setPastedScreenFrame({ dataUrl, label: "Screenshot ready" });
                    }
                    break;
                }
            }
        };
        window.addEventListener("paste", handlePaste);
        return () => window.removeEventListener("paste", handlePaste);
    }, [isOpen, isClosing, compressClipboardImage]);

    const handlePasteScreenshotClick = useCallback(async () => {
        if (pastedScreenFrameRef.current) {
            setPastedScreenFrame(null);
            return;
        }
        if (typeof navigator === "undefined" || !navigator.clipboard?.read) return;
        try {
            const clipItems = await navigator.clipboard.read();
            for (const clipItem of clipItems) {
                const imgType = clipItem.types.find((t) => t.startsWith("image/"));
                if (imgType) {
                    const blob = await clipItem.getType(imgType);
                    const dataUrl = await compressClipboardImage(blob);
                    if (dataUrl) {
                        setPastedScreenFrame({ dataUrl, label: "Screenshot ready" });
                        return;
                    }
                }
            }
        } catch {
            // Clipboard permission or empty clipboard — user can press Ctrl+V anytime
        }
    }, [compressClipboardImage]);

    const closeMiniHud = useCallback(() => {
        if (pipWindowRef.current) {
            try {
                pipWindowRef.current.close();
            } catch {
                // ignore
            }
            pipWindowRef.current = null;
        }
        setIsPipOpen(false);
    }, []);

    const checkPcCompanionHealth = useCallback(async () => {
        try {
            const res = await fetch("http://127.0.0.1:4765/health", {
                method: "GET",
                signal: AbortSignal.timeout(1200),
            });
            const ok = Boolean(res.ok);
            setPcCompanionConnected(ok);
            if (ok) {
                companionWatchArmedRef.current = true;
                try {
                    localStorage.setItem("indica_pc_companion_armed", "1");
                } catch {
                    // ignore
                }
            }
            return ok;
        } catch {
            setPcCompanionConnected(false);
            return false;
        }
    }, []);

    useEffect(() => {
        if (!isOpen || isClosing) return;
        let wasPreviouslyArmed = false;
        try {
            wasPreviouslyArmed = localStorage.getItem("indica_pc_companion_armed") === "1";
        } catch {
            wasPreviouslyArmed = false;
        }
        const isLocalOrigin = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
        if (wasPreviouslyArmed || isLocalOrigin) {
            companionWatchArmedRef.current = true;
            void checkPcCompanionHealth();
        }
        const onFocus = () => {
            if (!companionWatchArmedRef.current) return;
            void checkPcCompanionHealth();
        };
        window.addEventListener("focus", onFocus);
        return () => window.removeEventListener("focus", onFocus);
    }, [isOpen, isClosing, checkPcCompanionHealth]);

    const handleMediaNextTrackRef = useRef(null);

    const executeBrowserAction = useCallback(async (action) => {
        if (!action || typeof action !== "object") return;

        if (action.type === "control_widget") {
            const op = String(action.action || "close").toLowerCase().trim();
            const target = String(action.target || "media").toLowerCase().trim();
            const currentMedia = activeMediaPlayerRef.current;

            if (target === "media" || target === "all") {
                if (op === "close") {
                    dispatchYouTubeIframeCommand(mediaIframeRef.current, currentMedia, "stopVideo");
                    dispatchYouTubeIframeCommand(mediaIframeRef.current, currentMedia, "pauseVideo");
                    youtubePausedForSpeechRef.current = false;
                    setMediaPaused(false);
                    setMediaMuted(false);
                    activeMediaPlayerRef.current = null;
                    setActiveMediaPlayer(null);
                    setMediaPlayerPos(null);
                } else if (op === "pause") {
                    youtubePausedForSpeechRef.current = false;
                    dispatchYouTubeIframeCommand(mediaIframeRef.current, currentMedia, "pauseVideo");
                    setMediaPaused(true);
                } else if (op === "resume") {
                    youtubePausedForSpeechRef.current = false;
                    dispatchYouTubeIframeCommand(mediaIframeRef.current, currentMedia, "playVideo");
                    setMediaPaused(false);
                } else if (op === "mute") {
                    dispatchYouTubeIframeCommand(mediaIframeRef.current, currentMedia, "mute");
                    setMediaMuted(true);
                } else if (op === "unmute") {
                    dispatchYouTubeIframeCommand(mediaIframeRef.current, currentMedia, "unMute");
                    setMediaMuted(false);
                } else if (op === "next") {
                    void handleMediaNextTrackRef.current?.();
                } else if (op === "minimize") {
                    setActiveMediaPlayer((prev) => (prev ? { ...prev, isMinimized: true } : prev));
                } else if (op === "expand") {
                    setActiveMediaPlayer((prev) => (prev ? { ...prev, isMinimized: false } : prev));
                }
            }

            if (target === "camera" || target === "all") {
                if (op === "close") {
                    setCameraEnabled(false);
                    cameraEnabledRef.current = false;
                    stopCameraStream();
                    setCameraStatus("idle");
                    setCameraPos(null);
                } else if (op === "expand") {
                    setCameraExpanded(true);
                } else if (op === "minimize") {
                    setCameraExpanded(false);
                }
            }

            if (target === "screen" || target === "all") {
                if (op === "close") {
                    stopScreenShare();
                    setPastedScreenFrame(null);
                    setScreenPos(null);
                } else if (op === "expand") {
                    setScreenExpanded(true);
                } else if (op === "minimize") {
                    setScreenExpanded(false);
                }
            }

            if (target === "popups" || target === "all") {
                if (op === "close") {
                    dismissAllOpenPopups();
                }
            }

            if (target === "split_stage" || target === "all") {
                if (op === "close") {
                    isSplitStageRef.current = false;
                    setIsSplitStageActive(false);
                    mainStageTopicRef.current = "";
                    setMainStageTopic("");
                }
            }
            return;
        }

        if (!action.url) return;
        const primaryUrl = safeEncodeExternalUrl(action.url);
        if (!primaryUrl || !/^https?:\/\/|^spotify:/i.test(primaryUrl)) return;

        let launchedVia = "";
        const rawCompanion =
            action.type === "spotify_play" && action.deepLinkUrl
                ? action.deepLinkUrl
                : primaryUrl;
        const companionTargetUrl = safeEncodeExternalUrl(rawCompanion) || primaryUrl;

        // Level 2: Try Windows PC Companion only if connected or recently armed (avoids console ERR_CONNECTION_REFUSED spam)
        if (pcCompanionConnectedRef.current || companionWatchArmedRef.current) {
            try {
                const compRes = await fetch("http://127.0.0.1:4765/execute", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        type: action.type,
                        url: primaryUrl,
                        ...(companionTargetUrl !== primaryUrl ? { deepLinkUrl: companionTargetUrl, preferDesktopApp: true } : {}),
                        fallbackUrl: primaryUrl,
                        siteName: action.siteName,
                        title: action.title || action.siteName,
                    }),
                    signal: AbortSignal.timeout(1600),
                });
                if (compRes.ok) {
                    const compData = await compRes.json().catch(() => ({}));
                    if (compData?.ok) {
                        setPcCompanionConnected(true);
                        launchedVia = "pc-companion";
                    }
                } else if (compRes.status === 400 && companionTargetUrl !== primaryUrl && /^https?:\/\//i.test(primaryUrl)) {
                    // Retry cleanly with standard https:// URL if older local companion process rejects deep-link URI
                    const retryRes = await fetch("http://127.0.0.1:4765/execute", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ url: primaryUrl }),
                        signal: AbortSignal.timeout(1400),
                    });
                    if (retryRes.ok) {
                        const retryData = await retryRes.json().catch(() => ({}));
                        if (retryData?.ok) {
                            setPcCompanionConnected(true);
                            launchedVia = "pc-companion";
                        }
                    }
                }
            } catch {
                if (pcCompanionConnectedRef.current) {
                    setPcCompanionConnected(false);
                }
            }
        }

        // Level 1: Direct browser tab launch for sites (when PC Companion isn't running)
        if (!launchedVia && !action.embedUrl) {
            try {
                const opened = window.open(primaryUrl, "_blank", "noopener,noreferrer");
                if (opened) {
                    launchedVia = "browser-tab";
                }
            } catch {
                // Popup blocked — fallback card below gives instant 1-click button
            }
        }

        // Show draggable in-app player (YouTube/Spotify) or launch status card while voice chat continues
        const safeEmbedUrl = buildClientSafeYouTubeEmbedUrl(action.embedUrl || "");
        const suppressAutoEmbed = launchedVia === "pc-companion" && Boolean(safeEmbedUrl);
        setMediaPaused(false);
        setMediaMuted(false);
        youtubePausedForSpeechRef.current = false;
        setActiveMediaPlayer({
            id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: action.type || "open_site",
            siteKey: action.siteKey || "web",
            siteName: action.siteName || "Web",
            title: action.title || action.siteName || "Action",
            query: action.query || "",
            url: primaryUrl,
            embedUrl: safeEmbedUrl,
            deepLinkUrl: action.deepLinkUrl || "",
            queue: Array.isArray(action.queue) ? action.queue : [],
            queueIndex: 0,
            embedActive: Boolean(safeEmbedUrl) && !suppressAutoEmbed,
            launchedVia: launchedVia || (safeEmbedUrl ? "in-app" : "ready"),
            popupBlocked: !launchedVia && !safeEmbedUrl,
            isMinimized: false,
        });
    }, [stopCameraStream, stopScreenShare, dismissAllOpenPopups]);

    const sendYouTubeIframeCommand = useCallback((func, args = []) => {
        return dispatchYouTubeIframeCommand(mediaIframeRef.current, activeMediaPlayerRef.current, func, args);
    }, []);

    const handleMediaPlayPause = useCallback(() => {
        const nextPaused = !mediaPausedRef.current;
        youtubePausedForSpeechRef.current = false;
        if (sendYouTubeIframeCommand(nextPaused ? "pauseVideo" : "playVideo")) {
            setMediaPaused(nextPaused);
        }
    }, [sendYouTubeIframeCommand]);

    const handleMediaMuteToggle = useCallback(() => {
        const nextMuted = !mediaMuted;
        if (sendYouTubeIframeCommand(nextMuted ? "mute" : "unMute")) {
            setMediaMuted(nextMuted);
        }
    }, [mediaMuted, sendYouTubeIframeCommand]);

    const handleMediaNextTrack = useCallback(async () => {
        const current = activeMediaPlayerRef.current;
        if (!current) return;
        let queue = Array.isArray(current.queue) ? current.queue : [];
        let nextIndex = (Number(current.queueIndex) || 0) + 1;

        if (queue.length <= 1 && current.query) {
            try {
                const res = await fetch("/api/youtube", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "search", query: current.query, limit: 6 }),
                });
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data?.results) && data.results.length > 0) {
                        queue = data.results;
                        nextIndex = queue.length > 1 ? 1 : 0;
                    }
                }
            } catch {
                return;
            }
        }

        if (queue.length === 0) return;
        const wrappedIndex = nextIndex % queue.length;
        const nextTrack = queue[wrappedIndex];
        if (!nextTrack?.embedUrl) return;

        setMediaPaused(false);
        setActiveMediaPlayer((prev) =>
            prev
                ? {
                      ...prev,
                      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      title: nextTrack.title || prev.title,
                      url: nextTrack.watchUrl || prev.url,
                      embedUrl: buildClientSafeYouTubeEmbedUrl(nextTrack.embedUrl),
                      embedActive: true,
                      queue,
                      queueIndex: wrappedIndex,
                  }
                : prev
        );
    }, []);
    handleMediaNextTrackRef.current = handleMediaNextTrack;

    // Real-time vocal acoustic sampling (RMS energy + zero-crossing pitch brightness) during listening
    useEffect(() => {
        if (!isOpen || isClosing || state !== "listening" || isMuted) return;
        const timeBuf = new Uint8Array(256);
        const timer = setInterval(() => {
            const analyser = analyserRef.current;
            if (!analyser || audioContextRef.current?.state !== "running") return;
            try {
                const len = Math.min(timeBuf.length, analyser.fftSize || timeBuf.length);
                analyser.getByteTimeDomainData(timeBuf);
                let sumSq = 0;
                let crossings = 0;
                let prev = (timeBuf[0] - 128) / 128;
                for (let i = 0; i < len; i++) {
                    const v = (timeBuf[i] - 128) / 128;
                    sumSq += v * v;
                    if (i > 0 && ((prev >= 0 && v < 0) || (prev < 0 && v >= 0))) {
                        crossings += 1;
                    }
                    prev = v;
                }
                const rms = Math.sqrt(sumSq / Math.max(1, len));
                if (rms > 0.014) {
                    if (!vocalMetricsRef.current.speechStartAt) {
                        vocalMetricsRef.current.speechStartAt = Date.now();
                    }
                    vocalMetricsRef.current.samples.push({ rms, zcr: crossings / Math.max(1, len) });
                    if (vocalMetricsRef.current.samples.length > 160) {
                        vocalMetricsRef.current.samples.shift();
                    }
                }
            } catch {
                // ignore
            }
        }, 120);
        return () => clearInterval(timer);
    }, [isOpen, isClosing, state, isMuted]);

    const computeVocalToneSignal = useCallback((spokenStr) => {
        const { samples, speechStartAt } = vocalMetricsRef.current;
        vocalMetricsRef.current = { samples: [], speechStartAt: 0 };
        if (!samples || samples.length < 2) return null;

        let totalRms = 0;
        let totalZcr = 0;
        let peakRms = 0;
        for (const s of samples) {
            totalRms += s.rms;
            totalZcr += s.zcr;
            if (s.rms > peakRms) peakRms = s.rms;
        }
        const avgRms = totalRms / samples.length;
        const avgZcr = totalZcr / samples.length;
        const elapsedSec = Math.max(0.8, (Date.now() - (speechStartAt || Date.now() - 2000)) / 1000);
        const wordCount = String(spokenStr || "").trim().split(/\s+/).filter(Boolean).length;
        const wordsPerSec = Number((wordCount / elapsedSec).toFixed(1));

        const energy = avgRms >= 0.085 || peakRms >= 0.22 ? "high" : avgRms <= 0.032 ? "soft" : "moderate";
        const pace = wordsPerSec >= 3.2 ? "fast" : wordsPerSec <= 1.5 ? "slow" : "steady";
        const brightness = avgZcr >= 0.14 ? "bright-expressive" : avgZcr <= 0.055 ? "warm-low" : "balanced";
        const summary = `${energy} vocal energy, ${pace} speaking pace, ${brightness} tone`;

        return {
            energy,
            pace,
            brightness,
            avgRms: Number(avgRms.toFixed(3)),
            wordsPerSec,
            summary,
        };
    }, []);

    // Resolve valid BCP-47 speech recognition locale
    const getResolvedSpeechLocale = useCallback((langCode) => {
        if (!langCode || langCode === "auto") {
            if (detectedLanguageRef.current && detectedLanguageRef.current !== "auto") {
                const info = languageByCode(detectedLanguageRef.current);
                return info.speechCode || "en-IN";
            }
            if (typeof navigator !== "undefined") {
                const navLang = (navigator.languages?.[0] || navigator.language || "").toLowerCase();
                if (navLang.startsWith("bn")) return "bn-IN";
                if (navLang.startsWith("hi")) return "hi-IN";
                if (navLang.startsWith("ta")) return "ta-IN";
                if (navLang.startsWith("te")) return "te-IN";
                if (navLang.startsWith("mr")) return "mr-IN";
                if (navLang.startsWith("gu")) return "gu-IN";
                if (navLang.startsWith("pa")) return "pa-IN";
                if (navLang.startsWith("kn")) return "kn-IN";
                if (navLang.startsWith("ml")) return "ml-IN";
                if (navLang.startsWith("or")) return "or-IN";
                if (navLang.startsWith("as")) return "as-IN";
                if (navLang.startsWith("ur")) return "ur-IN";
                if (navLang.startsWith("ne")) return "ne-NP";
                if (navLang.startsWith("kok")) return "kok-IN";
                if (navLang.startsWith("ks")) return "ks-IN";
                if (navLang.startsWith("sd")) return "sd-IN";
                if (navLang.startsWith("en")) return "en-IN";
            }
            return "en-IN";
        }
        const langInfo = languageByCode(langCode);
        return langInfo.speechCode || "hi-IN";
    }, []);

    const initAudioContext = useCallback(() => {
        if (typeof window === "undefined") return;
        if (!audioContextRef.current) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                const ctx = new AudioCtx();
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 256;
                analyser.smoothingTimeConstant = 0.7;
                audioContextRef.current = ctx;
                analyserRef.current = analyser;
            }
        }
    }, []);

    const connectMicToAnalyser = useCallback(async (stream) => {
        try {
            initAudioContext();
            const ctx = audioContextRef.current;
            const analyser = analyserRef.current;
            if (!ctx || !analyser) return null;

            if (ctx.state === "suspended") {
                await Promise.race([
                    ctx.resume().catch(() => {}),
                    new Promise((resolve) => setTimeout(resolve, 350)),
                ]);
            }
            if (ctx.state !== "running") return null;
            if (micSourceNodeRef.current) {
                try {
                    micSourceNodeRef.current.disconnect();
                } catch {
                    // ignore
                }
            }

            const source = ctx.createMediaStreamSource(stream);
            micSourceNodeRef.current = source;

            // Multi-stage acoustic conditioning for every voice type (soft, deep, fast, whisper, noisy):
            // 1. 75Hz high-pass filter cuts AC/fan hum & wind rumble without thinning deep voices
            const highpass = ctx.createBiquadFilter();
            highpass.type = "highpass";
            highpass.frequency.value = 75;

            // 2. 2.2kHz vocal presence peaking filter sharpens consonants across regional accents
            const presenceEQ = ctx.createBiquadFilter();
            presenceEQ.type = "peaking";
            presenceEQ.frequency.value = 2200;
            presenceEQ.Q.value = 1.1;
            presenceEQ.gain.value = 4.5;

            // 3. 2.5x adaptive pre-amp gain boosts soft/distant voices cleanly
            const preampGain = ctx.createGain();
            preampGain.gain.value = 2.5;

            // 4. Soft-knee compressor levels whisper-to-loud speech without clipping
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = -20;
            compressor.knee.value = 16;
            compressor.ratio.value = 5.5;
            compressor.attack.value = 0.003;
            compressor.release.value = 0.18;

            // Destination stream for amplified Whisper capture (never connected to speakers!)
            const dest = ctx.createMediaStreamDestination();
            amplifiedDestRef.current = dest;
            micCompressorRef.current = compressor;

            source.connect(highpass);
            highpass.connect(presenceEQ);
            presenceEQ.connect(preampGain);
            preampGain.connect(compressor);
            compressor.connect(analyser);
            compressor.connect(dest);

            return dest.stream;
        } catch (err) {
            console.warn("Mic analyser notice:", err);
            return null;
        }
    }, [initAudioContext]);

    const clearSpeechSafetyTimer = useCallback(() => {
        if (speechSafetyTimerRef.current) {
            clearTimeout(speechSafetyTimerRef.current);
            speechSafetyTimerRef.current = null;
        }
    }, []);

    const stopAiSpeech = useCallback(() => {
        clearSpeechSafetyTimer();
        browserSpeechRunRef.current += 1;
        if (browserSpeechSafetyTimerRef.current) {
            clearTimeout(browserSpeechSafetyTimerRef.current);
            browserSpeechSafetyTimerRef.current = null;
        }
        if (audioProgressTimerRef.current) {
            clearInterval(audioProgressTimerRef.current);
            audioProgressTimerRef.current = null;
        }
        if (ttsAbortControllerRef.current) {
            try {
                ttsAbortControllerRef.current.abort();
            } catch {
                // ignore
            }
            ttsAbortControllerRef.current = null;
        }
        if (currentAudioRef.current) {
            const stoppedAudio = currentAudioRef.current;
            try {
                stoppedAudio.onended = null;
                stoppedAudio.onerror = null;
                stoppedAudio.onplaying = null;
                stoppedAudio.ontimeupdate = null;
                stoppedAudio.onloadedmetadata = null;
                stoppedAudio.pause();
                stoppedAudio.currentTime = 0;
                if (stoppedAudio.src.startsWith("blob:")) {
                    URL.revokeObjectURL(stoppedAudio.src);
                }
            } catch {
                // ignore
            }
            currentAudioRef.current = null;
        }
        ttsAnalyserRef.current = null;
        ttsWordPulseRef.current = 0;
        if (typeof window !== "undefined" && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
    }, [clearSpeechSafetyTimer]);

    const resetIdleTimer = useCallback(() => {
        if (idleFollowupTimerRef.current) {
            clearTimeout(idleFollowupTimerRef.current);
            idleFollowupTimerRef.current = null;
        }
    }, []);

    const finishSpeakingAndListen = useCallback(async () => {
        clearSpeechSafetyTimer();
        isProcessingTurnRef.current = false;

        if (pendingEndCallRef.current && !isEndingCallRef.current) {
            pendingEndCallRef.current = false;
            isEndingCallRef.current = true;
            clearLiveSessionSnapshot();
            sessionTokenRef.current += 1;
            resetIdleTimer();
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.onend = null;
                    recognitionRef.current.onerror = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            if (micStreamRef.current) {
                micStreamRef.current.getTracks().forEach((track) => track.stop());
                micStreamRef.current = null;
            }
            setState("idle");
            await playCallHangupSound();
            const returnCb = onReturnToChat || onClose;
            returnCb?.(liveSessionIdRef.current);
            return;
        }

        if (youtubePausedForSpeechRef.current) {
            youtubePausedForSpeechRef.current = false;
            if (!mediaPausedRef.current) {
                sendYouTubeIframeCommand("playVideo");
            }
        }

        if (!isMutedRef.current && !isEndingCallRef.current) {
            setState("listening");
            idleHangupHandlerRef.current?.();
            setTimeout(() => {
                if (stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current && !isEndingCallRef.current) {
                    startListeningRef.current?.();
                }
            }, 140);
        } else {
            setState("idle");
        }
    }, [clearSpeechSafetyTimer, onClose, onReturnToChat, resetIdleTimer]);

    // Fallback SpeechSynthesis
    const fallbackBrowserSpeech = useCallback((text, lang) => {
        if (typeof window === "undefined" || !window.speechSynthesis) {
            finishSpeakingAndListen();
            return;
        }

        try {
            const langInfo = languageByCode(lang || "en");
            const chunks = splitSpeechIntoChunks(text);
            const runId = ++browserSpeechRunRef.current;
            let chunkIndex = 0;
            let chunkAttempts = 0;
            window.speechSynthesis.cancel();

            const clearBrowserSpeechTimer = () => {
                if (browserSpeechSafetyTimerRef.current) {
                    clearTimeout(browserSpeechSafetyTimerRef.current);
                    browserSpeechSafetyTimerRef.current = null;
                }
            };

            const speakNextChunk = () => {
                if (runId !== browserSpeechRunRef.current) return;
                clearBrowserSpeechTimer();
                if (chunkIndex >= chunks.length) {
                    finishSpeakingAndListen();
                    return;
                }

                let chunkSettled = false;
                const advanceChunk = (delayMs = 0) => {
                    if (runId !== browserSpeechRunRef.current || chunkSettled) return;
                    chunkSettled = true;
                    clearBrowserSpeechTimer();
                    chunkIndex += 1;
                    chunkAttempts = 0;
                    if (delayMs > 0) setTimeout(speakNextChunk, delayMs);
                    else speakNextChunk();
                };

                const retryCurrentChunk = () => {
                    if (runId !== browserSpeechRunRef.current || chunkSettled) return;
                    chunkSettled = true;
                    clearBrowserSpeechTimer();
                    chunkAttempts += 1;
                    window.speechSynthesis.cancel();
                    const retryDelay = Math.min(300 * (2 ** Math.min(chunkAttempts - 1, 4)), 4000);
                    setTimeout(speakNextChunk, retryDelay);
                };

                const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
                utterance.lang = langInfo.speechCode || "en-IN";
                utterance.pitch = 1.02;
                utterance.rate = Math.max(0.86, 0.99 - Math.min(chunkAttempts, 3) * 0.05);

                const voices = window.speechSynthesis.getVoices();
                const langPrefix = langInfo.code.toLowerCase();
                const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
                const NATURAL_FEMALE_RX = /(?:natural|online).*(?:ava|swara|neerja|tanishaa|pallavi|shruti|aarohi|dhwani|sapna|sobhana|gul|aria|jenny|emma)/i;
                const FEMALE_VOICE_RX = /(?:ava|swara|neerja|tanishaa|heera|kalpana|pallavi|shruti|aarohi|dhwani|sapna|sobhana|gul|zira|aria|jenny|michelle|emma|samantha|victoria|kavya|lekha|female|woman|girl)/i;
                const MALE_VOICE_RX = /\b(?:david|mark|george|ravi|prabhat|hemant|ojas|rishi|madhur|kalidas|male|man)\b/i;
                const matchingVoice =
                    langVoices.find((v) => NATURAL_FEMALE_RX.test(v.name)) ||
                    langVoices.find((v) => FEMALE_VOICE_RX.test(v.name)) ||
                    langVoices.find((v) => !MALE_VOICE_RX.test(v.name)) ||
                    voices.find((v) => NATURAL_FEMALE_RX.test(v.name)) ||
                    voices.find((v) => FEMALE_VOICE_RX.test(v.name)) ||
                    langVoices[0];
                if (matchingVoice && chunkAttempts < 2) utterance.voice = matchingVoice;

                utterance.onboundary = () => {
                    ttsWordPulseRef.current = performance.now();
                };
                utterance.onend = () => {
                    advanceChunk();
                };
                utterance.onerror = () => {
                    retryCurrentChunk();
                };

                // Guard each short utterance independently so one missing browser event cannot cut off the full reply.
                const chunkSafetyMs = Math.max(12000, chunks[chunkIndex].length * 170 + 5000);
                browserSpeechSafetyTimerRef.current = setTimeout(() => {
                    if (runId !== browserSpeechRunRef.current || chunkSettled) return;
                    retryCurrentChunk();
                }, chunkSafetyMs);

                window.speechSynthesis.speak(utterance);
            };

            if (chunks.length) speakNextChunk();
            else finishSpeakingAndListen();
        } catch {
            finishSpeakingAndListen();
        }
    }, [finishSpeakingAndListen]);

    // Synthesize high-fidelity voice and play cleanly
    const playAiSpokenResponse = useCallback(async (text, lang, emotion = "") => {
        stopAiSpeech();

        if (
            activeMediaPlayerRef.current?.embedActive &&
            isYouTubeEmbedUrl(activeMediaPlayerRef.current?.embedUrl) &&
            !mediaPausedRef.current
        ) {
            if (sendYouTubeIframeCommand("pauseVideo")) {
                youtubePausedForSpeechRef.current = true;
            }
        }

        // Pause recognition while AI speaks to prevent echo loop
        if (recognitionRef.current) {
            sessionTokenRef.current += 1;
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        const streamController = new AbortController();
        ttsAbortControllerRef.current = streamController;
        const timeoutTimer = setTimeout(() => {
            try {
                streamController.abort();
            } catch {
                // ignore
            }
        }, 30000);

        try {
            const ttsRes = await fetch("/api/tts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text,
                    language: lang,
                    stream: true,
                    ...(emotion ? { emotion } : {}),
                    voiceTelemetry: {
                        fatigueScore: cameraWellnessRef.current?.fatigueScore || 0,
                        stressLevel: cameraWellnessRef.current?.level || "calm",
                        mood: indicaHeartRef.current?.feeling || emotion || "",
                    },
                }),
                signal: streamController.signal,
            });
            clearTimeout(timeoutTimer);

            if (ttsRes.ok) {
                const startNativeAudioElement = (audioUrl, cleanupHook = null) => {
                    const audio = new Audio(audioUrl);
                    audio.preload = "auto";
                    audio.volume = 1;
                    currentAudioRef.current = audio;
                    let fallbackStarted = false;
                    let lastAudioProgressAt = Date.now();
                    let blobFallbackChunks = null;

                    const clearAudioProgressTimer = () => {
                        if (audioProgressTimerRef.current) {
                            clearInterval(audioProgressTimerRef.current);
                            audioProgressTimerRef.current = null;
                        }
                    };

                    const fallbackFromAudio = () => {
                        if (fallbackStarted || currentAudioRef.current !== audio) return;
                        fallbackStarted = true;
                        clearSpeechSafetyTimer();
                        clearAudioProgressTimer();
                        cleanupHook?.();
                        audio.onended = null;
                        audio.onerror = null;
                        audio.onplaying = null;
                        audio.ontimeupdate = null;
                        audio.onloadedmetadata = null;
                        try {
                            audio.pause();
                        } catch {
                            // ignore
                        }
                        URL.revokeObjectURL(audioUrl);
                        currentAudioRef.current = null;
                        ttsAnalyserRef.current = null;

                        // If MSE errored while holding neural audio chunks, play the neural MP3 Blob first
                        // before ever falling back to generic browser SpeechSynthesis!
                        if (Array.isArray(blobFallbackChunks) && blobFallbackChunks.length > 0) {
                            const fullBlobUrl = URL.createObjectURL(new Blob(blobFallbackChunks, { type: "audio/mpeg" }));
                            const { audio: backupAudio, fallbackFromAudio: backupFallback } = startNativeAudioElement(fullBlobUrl);
                            void backupAudio.play().catch(backupFallback);
                            return;
                        }

                        fallbackBrowserSpeech(text, lang);
                    };

                    const setFallbackChunks = (chunks) => {
                        blobFallbackChunks = chunks;
                    };

                    const scheduleAudioSafetyTimeout = () => {
                        clearSpeechSafetyTimer();
                        const durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 120000;
                        const safetyMs = Math.max(30000, durationMs + 12000);
                        speechSafetyTimerRef.current = setTimeout(fallbackFromAudio, safetyMs);
                    };

                    ttsAnalyserRef.current = null;

                    audio.onended = () => {
                        clearSpeechSafetyTimer();
                        clearAudioProgressTimer();
                        cleanupHook?.();
                        URL.revokeObjectURL(audioUrl);
                        currentAudioRef.current = null;
                        ttsAnalyserRef.current = null;
                        finishSpeakingAndListen();
                    };

                    audio.onerror = fallbackFromAudio;
                    audio.onloadedmetadata = scheduleAudioSafetyTimeout;
                    audio.onplaying = () => {
                        lastAudioProgressAt = Date.now();
                        ttsWordPulseRef.current = performance.now();
                    };
                    audio.ontimeupdate = () => {
                        lastAudioProgressAt = Date.now();
                        ttsWordPulseRef.current = performance.now();
                    };

                    scheduleAudioSafetyTimeout();
                    audioProgressTimerRef.current = setInterval(() => {
                        if (
                            currentAudioRef.current === audio &&
                            !audio.paused &&
                            !audio.ended &&
                            Date.now() - lastAudioProgressAt > 7500
                        ) {
                            fallbackFromAudio();
                        }
                    }, 2000);

                    return { audio, fallbackFromAudio, setFallbackChunks };
                };

                const respContentType = (ttsRes.headers.get("content-type") || "audio/mpeg").toLowerCase();
                const canStreamMse =
                    respContentType.includes("audio/mpeg") &&
                    typeof window !== "undefined" &&
                    typeof window.MediaSource !== "undefined" &&
                    window.MediaSource.isTypeSupported?.("audio/mpeg") &&
                    Boolean(ttsRes.body) &&
                    ttsRes.headers.get("x-indica-tts-stream") === "1";

                if (canStreamMse) {
                    let reader = null;
                    try {
                        const mediaSource = new window.MediaSource();
                        const mseUrl = URL.createObjectURL(mediaSource);
                        const rawBackupChunks = [];
                        let streamFinished = false;
                        let playStarted = false;
                        let abortedByStop = false;

                        const abortReader = () => {
                            abortedByStop = true;
                            try {
                                reader?.cancel?.().catch(() => {});
                            } catch {
                                // ignore
                            }
                        };

                        const { audio, fallbackFromAudio, setFallbackChunks } = startNativeAudioElement(mseUrl, abortReader);
                        setFallbackChunks(rawBackupChunks);

                        mediaSource.addEventListener("sourceopen", async () => {
                            if (abortedByStop || currentAudioRef.current !== audio) return;
                            let sourceBuffer = null;
                            try {
                                sourceBuffer = mediaSource.addSourceBuffer("audio/mpeg");
                            } catch {
                                // Consume stream fully before blob fallback
                                try {
                                    reader = ttsRes.body.getReader();
                                    while (!abortedByStop) {
                                        const { value, done } = await reader.read();
                                        if (done) break;
                                        if (value?.byteLength) rawBackupChunks.push(value);
                                    }
                                } catch {
                                    // ignore
                                }
                                fallbackFromAudio();
                                return;
                            }

                            const appendQueue = [];
                            const flushNext = () => {
                                if (abortedByStop || currentAudioRef.current !== audio) return;
                                if (!sourceBuffer || sourceBuffer.updating) return;
                                if (appendQueue.length > 0) {
                                    const nextChunk = appendQueue.shift();
                                    try {
                                        sourceBuffer.appendBuffer(nextChunk);
                                    } catch {
                                        fallbackFromAudio();
                                    }
                                } else if (streamFinished && mediaSource.readyState === "open") {
                                    try {
                                        mediaSource.endOfStream();
                                    } catch {
                                        // ignore
                                    }
                                }
                            };

                            sourceBuffer.addEventListener("updateend", () => {
                                if (abortedByStop || currentAudioRef.current !== audio) return;
                                if (!playStarted) {
                                    playStarted = true;
                                    setFallbackChunks(null);
                                    void audio.play().catch(fallbackFromAudio);
                                }
                                flushNext();
                            });

                            try {
                                reader = ttsRes.body.getReader();
                                while (!abortedByStop) {
                                    const { value, done } = await reader.read();
                                    if (done) {
                                        streamFinished = true;
                                        flushNext();
                                        break;
                                    }
                                    if (value && value.byteLength > 0) {
                                        if (!playStarted) rawBackupChunks.push(value);
                                        appendQueue.push(value);
                                        flushNext();
                                    }
                                }
                            } catch {
                                if (!abortedByStop && !playStarted) {
                                    fallbackFromAudio();
                                }
                            }
                        }, { once: true });

                        return;
                    } catch {
                        // Fall through smoothly to buffered blob playback
                    }
                }

                const blob = await ttsRes.blob();
                if (blob.size > 200) {
                    const audioUrl = URL.createObjectURL(blob);
                    const { audio, fallbackFromAudio } = startNativeAudioElement(audioUrl);
                    try {
                        await audio.play();
                    } catch (playError) {
                        console.warn("TTS playback notice:", playError);
                        fallbackFromAudio();
                    }
                    return;
                }
            }
        } catch (e) {
            clearTimeout(timeoutTimer);
            if (e?.name !== "AbortError") {
                console.warn("TTS fetch attempt notice:", e);
            } else {
                return;
            }
        } finally {
            if (ttsAbortControllerRef.current === streamController) {
                ttsAbortControllerRef.current = null;
            }
        }

        fallbackBrowserSpeech(text, lang);
    }, [stopAiSpeech, fallbackBrowserSpeech, finishSpeakingAndListen, clearSpeechSafetyTimer]);

    // Process user spoken query -> Self-Correcting Cognitive Brain -> Rewritten Turn + Smooth Voice Playback
    const processUserSpokenTurn = useCallback(async (spokenText) => {
        const cleanedInput = cleanVoiceTranscript(spokenText || "") || spokenText?.trim();
        const text = cleanedInput?.trim();
        if (!text || isProcessingTurnRef.current) return;

        // A wake word by itself is a conversational cue, not a request for the AI brain.
        if (isStandaloneIndicaWake(text)) {
            resetIdleTimer();
            stopVadCapture();
            if (shadowRecorderRef.current && shadowRecorderRef.current.state !== "inactive") {
                try {
                    shadowRecorderRef.current.stop();
                } catch {
                    // ignore
                }
            }
            shadowRecorderRef.current = null;
            shadowChunksRef.current = [];
            if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
            }
            sessionTokenRef.current += 1;
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.onend = null;
                    recognitionRef.current.onerror = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            isProcessingTurnRef.current = true;
            liveTextRef.current = "";
            userSpokeRef.current = false;
            setCurrentUserText("");
            const ackLang = detectedLanguageRef.current || selectedLanguageRef.current;
            const ack = ackLang === "hi" ? "हाँ बोलो, सुन रही हूँ?" : ackLang === "bn" ? "হ্যাঁ বলো, শুনছি তো?" : "Hmm? I'm listening.";
            setCurrentAiText(ack);
            setState("speaking");
            await playAiSpokenResponse(ack, ackLang === "auto" ? "en" : ackLang);
            return;
        }

        idlePromptCountRef.current = 0;
        resetIdleTimer();
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }

        if (shadowRecorderRef.current && shadowRecorderRef.current.state !== "inactive") {
            try {
                shadowRecorderRef.current.stop();
            } catch {
                // ignore
            }
        }
        shadowRecorderRef.current = null;
        shadowChunksRef.current = [];

        // Invalidate current recognition session immediately
        sessionTokenRef.current += 1;
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        idlePromptCountRef.current = 0;
        sideActivityObservedRef.current = false;
        isProcessingTurnRef.current = true;
        liveTextRef.current = "";
        userSpokeRef.current = false;
        setLiveSearchSources([]);
        setLiveBrowseSteps([]);
        setLiveBrowseSourcesPreview([]);
        setLiveBrowseQueryLabel("");
        setIsLinkRequest(false);
        setState("thinking");
        setCurrentUserText("");
        setCurrentAiText("");
        setLastSearchQuery(text);

        const prevHistory = conversationHistoryRef.current || [];
        const provisionalHistory = [...prevHistory, { role: "user", content: text }];
        conversationHistoryRef.current = provisionalHistory;
        setConversationHistory(provisionalHistory);

        // Automatically clear any earlier popup when the next conversation turn begins
        dismissAllOpenPopups();

        // If split stage is already open and user asks a different question/description,
        // stream it inside a brand-new black-outlined medium popup (no blur outside!)
        const shouldOpenLivePopup = isSplitStageRef.current && !isSimpleFollowUpOrAck(text);
        const pendingPopupId = shouldOpenLivePopup
            ? `popup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
            : null;
        if (pendingPopupId) {
            const nextZ = ++popupZCounterRef.current;
            setTopicPopups((prev) => [
                ...prev.filter((p) => !p.isClosing),
                {
                    id: pendingPopupId,
                    title: text.slice(0, 64),
                    userText: text,
                    reply: "",
                    detailedSummary: "",
                    browsedQuery: "",
                    browseSteps: [],
                    browseSourcesPreview: [],
                    browseTrace: [],
                    images: [],
                    sources: [],
                    generatedImage: null,
                    usedVision: false,
                    status: "thinking",
                    autoCloseMs: 0,
                    isClosing: false,
                    zOrder: nextZ,
                    offsetStep: 0,
                },
            ]);
        }

        try {
            const clientTimezone = typeof Intl !== "undefined"
                ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
                : "Asia/Kolkata";
            const clientTime = new Date().toLocaleString("en-IN", {
                dateStyle: "full",
                timeStyle: "short",
            });

            const activeMem = userMemoryRef.current || userMemory;
            const cameraFrame = isAuthenticatedRef.current ? captureCameraFrame() : "";
            const liveScreenShot = isAuthenticatedRef.current ? captureScreenFrame() : "";
            const pastedShot = !liveScreenShot && isAuthenticatedRef.current ? (pastedScreenFrameRef.current?.dataUrl || "") : "";
            const screenFrame = liveScreenShot || pastedShot;
            if (pastedShot) {
                setPastedScreenFrame(null);
            }
            const vocalToneSignal = computeVocalToneSignal(text);
            const pastHistorySummaries = Array.isArray(accountHistoryRef.current)
                ? accountHistoryRef.current.slice(0, 28).map((item) => ({
                    id: item.id,
                    title: item.title || item.query || "",
                    query: item.query || "",
                    type: item.type,
                    mode: item.mode,
                    pinned: Boolean(item.pinned),
                    timestamp: item.timestamp,
                    messages: Array.isArray(item.messages)
                        ? item.messages.slice(-6).map((m) => ({
                            role: m.role,
                            content: String(m.content || "").slice(0, 300),
                        }))
                        : [],
                }))
                : [];
            const cleanApiHistory = prevHistory.map((h) => ({
                role: h.role === "assistant" ? "assistant" : "user",
                content: String(h.content || ""),
            }));

            const res = await fetch("/api/live-chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: text,
                    history: cleanApiHistory,
                    language: selectedLanguageRef.current,
                    lastDetectedLanguage: detectedLanguageRef.current || selectedLanguageRef.current,
                    memoryNotes: activeMem?.brainNotes || [],
                    clientTime,
                    clientTimezone,
                    userName: activeMem?.userName || "",
                    userFirstName: activeMem?.userFirstName || "",
                    userEmail: activeMem?.userEmail || "",
                    activeMainTopic: mainStageTopicRef.current || "",
                    currentSessionId: liveSessionIdRef.current,
                    pastHistorySummaries,
                    ...(vocalToneSignal ? { vocalToneSignal } : {}),
                    cameraWellnessSignal: cameraWellnessRef.current,
                    heartState: indicaHeartRef.current,
                    localHour: new Date().getHours(),
                    stream: true,
                    activeWidgets: {
                        hasActiveMedia: Boolean(activeMediaPlayerRef.current),
                        mediaTitle: activeMediaPlayerRef.current?.title || "",
                        mediaSiteName: activeMediaPlayerRef.current?.siteName || "",
                        hasCamera: Boolean(cameraStreamRef.current),
                        hasScreen: Boolean(screenStreamRef.current || pastedScreenFrameRef.current),
                        hasPopups: Array.isArray(topicPopupsRef.current) && topicPopupsRef.current.length > 0,
                        hasSplitStage: Boolean(isSplitStageRef.current),
                    },
                    ...(cameraFrame ? { cameraFrame, cameraFacingMode: cameraFacingRef.current } : {}),
                    ...(screenFrame ? { screenFrame } : {}),
                }),
                signal: AbortSignal.timeout(32000),
            });

            if (!res.ok) {
                throw new Error(`Live chat HTTP ${res.status}`);
            }

            let data = null;
            const contentType = res.headers.get("content-type") || "";
            if (contentType.includes("application/x-ndjson") && res.body) {
                const reader = res.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "";

                const handleStreamEvent = (evt) => {
                    if (!evt || typeof evt !== "object") return;
                    if (evt.type === "step") {
                        const entry = {
                            id: evt.id,
                            status: evt.status,
                            label: evt.label,
                            detail: evt.detail || "",
                        };
                        if (pendingPopupId) {
                            setTopicPopups((prev) =>
                                prev.map((p) => {
                                    if (p.id !== pendingPopupId) return p;
                                    const nextSteps = [...(p.browseSteps || [])];
                                    const idx = nextSteps.findIndex((s) => s.id === evt.id);
                                    if (idx >= 0) nextSteps[idx] = entry;
                                    else nextSteps.push(entry);
                                    return {
                                        ...p,
                                        browseSteps: nextSteps,
                                        ...(evt.detail && evt.id === "search" ? { browsedQuery: evt.detail } : {}),
                                    };
                                })
                            );
                        } else {
                            setLiveBrowseSteps((prev) => {
                                const next = [...prev];
                                const idx = next.findIndex((s) => s.id === evt.id);
                                if (idx >= 0) next[idx] = entry;
                                else next.push(entry);
                                return next;
                            });
                            if (evt.detail && evt.id === "search") {
                                setLiveBrowseQueryLabel(evt.detail);
                            }
                        }
                    } else if (evt.type === "sources") {
                        if (pendingPopupId) {
                            setTopicPopups((prev) =>
                                prev.map((p) =>
                                    p.id === pendingPopupId
                                        ? {
                                            ...p,
                                            ...(evt.query ? { browsedQuery: evt.query } : {}),
                                            ...(Array.isArray(evt.sources) ? { browseSourcesPreview: evt.sources } : {}),
                                        }
                                        : p
                                )
                            );
                        } else {
                            if (evt.query) setLiveBrowseQueryLabel(evt.query);
                            if (Array.isArray(evt.sources)) {
                                setLiveBrowseSourcesPreview(evt.sources);
                            }
                        }
                    } else if (evt.type === "final" && evt.payload) {
                        data = evt.payload;
                    } else if (evt.type === "error") {
                        throw new Error(evt.message || "Live stream error");
                    }
                };

                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    let nlIdx;
                    while ((nlIdx = buffer.indexOf("\n")) !== -1) {
                        const line = buffer.slice(0, nlIdx).trim();
                        buffer = buffer.slice(nlIdx + 1);
                        if (!line) continue;
                        try {
                            handleStreamEvent(JSON.parse(line));
                        } catch (parseErr) {
                            if (parseErr?.message?.includes("Live stream error")) throw parseErr;
                        }
                    }
                }
                const tail = buffer.trim();
                if (tail) {
                    try {
                        handleStreamEvent(JSON.parse(tail));
                    } catch {
                        // ignore trailing partial chunk
                    }
                }
                if (!data) {
                    throw new Error("Live chat stream closed without final payload");
                }
            } else {
                data = await res.json();
            }

            const rewrittenUser = (data.rewrittenUser && String(data.rewrittenUser).trim()) || text;
            const reply = data.reply || (selectedLanguageRef.current === "bn" ? "আমি আপনার কথা শুনেছি।" : "I hear you clearly.");
            const replyLang = data.language || selectedLanguageRef.current;
            const turnImages = Array.isArray(data.images) ? data.images : [];
            const turnSources = Array.isArray(data.sources) ? data.sources : [];
            const turnBrowseTrace = Array.isArray(data.browseTrace) ? data.browseTrace : [];
            const turnDetailedSummary = typeof data.detailedSummary === "string" ? data.detailedSummary : "";
            const turnVisualTitle = typeof data.visualTitle === "string" ? data.visualTitle : "";
            const turnBrowsedQuery = typeof data.browsedQuery === "string" ? data.browsedQuery : "";
            const turnGeneratedImage = data.generatedImage?.dataUrl ? data.generatedImage : null;
            const turnUsedVision = Boolean(data.usedVision);
            const turnUsedScreenShare = Boolean(data.usedScreenShare);
            const turnRecalledSessions = Number(data.recalledSessionsCount || 0);
            const turnSyncedCount = Number(data.linkedMilestonesCount || 0) + Number(data.recentCommitsCount || 0);
            const turnSelfLearned = typeof data.selfLearned === "string" ? data.selfLearned.trim() : "";
            const turnEmotion = typeof data.detectedEmotion === "string" && data.detectedEmotion !== "neutral" ? data.detectedEmotion : "";
            const turnEmotionCue = typeof data.emotionCue === "string" ? data.emotionCue : "";
            const nextHeart = data.heartState ? normalizeHeartState(data.heartState) : null;
            if (nextHeart) {
                setIndicaHeart(nextHeart);
                indicaHeartRef.current = nextHeart;
                try {
                    localStorage.setItem("indica_heart_state_v1", JSON.stringify(nextHeart));
                } catch {
                    // ignore
                }
            }
            const turnBrowserAction = data.browserAction && (data.browserAction.url || data.browserAction.type === "control_widget") ? data.browserAction : null;
            if (turnEmotion) {
                setDetectedMood(turnEmotion);
                setDetectedMoodCue(turnEmotionCue);
            } else {
                setDetectedMood("");
                setDetectedMoodCue("");
            }
            if (turnBrowserAction) {
                void executeBrowserAction(turnBrowserAction);
            }
            const hasRichDetailContent = Boolean(
                turnDetailedSummary ||
                turnImages.length > 0 ||
                turnGeneratedImage ||
                turnSources.length >= 2 ||
                turnBrowsedQuery ||
                turnUsedScreenShare ||
                reply.length >= 220
            );
            setIsLinkRequest(Boolean(data.linkRequest));
            setLiveBrowseSteps([]);
            setLiveBrowseSourcesPreview([]);
            setLiveBrowseQueryLabel("");

            // First big detailed response activates Split Stage (Chat right half, Atomic Orb left side)
            if (!isSplitStageRef.current && hasRichDetailContent) {
                isSplitStageRef.current = true;
                setIsSplitStageActive(true);
                const topicLabel = turnVisualTitle || turnBrowsedQuery || rewrittenUser;
                mainStageTopicRef.current = topicLabel;
                setMainStageTopic(topicLabel);
            }

            // Update or discard pending medium popup based on whether it is a separate topic/description
            let popupKeptOpen = false;
            if (pendingPopupId) {
                const keepAsPopup = Boolean(data.isNewTopic || hasRichDetailContent);
                if (keepAsPopup) {
                    popupKeptOpen = true;
                    setTopicPopups((prev) =>
                        prev.map((p) =>
                            p.id === pendingPopupId
                                ? {
                                    ...p,
                                    status: "done",
                                    title: turnVisualTitle || turnBrowsedQuery || rewrittenUser,
                                    userText: rewrittenUser,
                                    reply,
                                    detailedSummary: turnDetailedSummary,
                                    browsedQuery: turnBrowsedQuery,
                                    browseTrace: turnBrowseTrace,
                                    images: turnImages,
                                    sources: turnSources,
                                    generatedImage: turnGeneratedImage,
                                    usedVision: turnUsedVision,
                                    usedScreenShare: turnUsedScreenShare,
                                    recalledSessionsCount: turnRecalledSessions,
                                    syncedContextCount: turnSyncedCount,
                                    selfLearned: turnSelfLearned,
                                    detectedEmotion: turnEmotion,
                                    emotionCue: turnEmotionCue,
                                }
                                : p
                        )
                    );
                } else {
                    clearPopupTimer(pendingPopupId);
                    setTopicPopups((prev) => prev.filter((p) => p.id !== pendingPopupId));
                }
            }

            if (data.language) {
                detectedLanguageRef.current = data.language;
                setDetectedLangCode(data.language);
            }
            if (replyLang && replyLang !== "auto") {
                recordVoiceLanguageUsage(replyLang, 2);
            }

            if (data.authenticated && Array.isArray(data.memoryUpdates) && data.memoryUpdates.length > 0) {
                saveBrainMemoryNotes?.(data.memoryUpdates);
            }

            if (data.agent) {
                setActiveAgent(data.agent);
            } else if (replyLang) {
                setActiveAgent(getVoiceAgentForLanguage(replyLang));
            }

            setLastSearchQuery(rewrittenUser);
            setCurrentAiText(reply);
            const polishedHistory = [
                ...prevHistory,
                { role: "user", content: rewrittenUser },
                {
                    role: "assistant",
                    content: reply,
                    ...(turnDetailedSummary ? { detailedSummary: turnDetailedSummary } : {}),
                    ...(turnVisualTitle ? { visualTitle: turnVisualTitle } : {}),
                    ...(turnBrowsedQuery ? { browsedQuery: turnBrowsedQuery } : {}),
                    ...(turnBrowseTrace.length > 0 ? { browseTrace: turnBrowseTrace } : {}),
                    ...(turnImages.length > 0 ? { images: turnImages } : {}),
                    ...(turnSources.length > 0 ? { sources: turnSources } : {}),
                    ...(turnGeneratedImage ? { generatedImage: turnGeneratedImage } : {}),
                    ...(turnUsedVision ? { usedVision: true } : {}),
                    ...(turnUsedScreenShare ? { usedScreenShare: true } : {}),
                    ...(turnRecalledSessions > 0 ? { recalledSessionsCount: turnRecalledSessions } : {}),
                    ...(turnSyncedCount > 0 ? { syncedContextCount: turnSyncedCount } : {}),
                    ...(turnSelfLearned ? { selfLearned: turnSelfLearned } : {}),
                    ...(turnEmotion ? { detectedEmotion: turnEmotion, emotionCue: turnEmotionCue } : {}),
                    ...(data.talkedToSomeoneElse ? { talkedToSomeoneElse: true } : {}),
                    ...(turnBrowserAction ? { browserAction: turnBrowserAction } : {}),
                },
            ];
            conversationHistoryRef.current = polishedHistory;
            setConversationHistory(polishedHistory);

            if (turnSources.length > 0) {
                setLiveSearchSources(turnSources);
            } else {
                setLiveSearchSources([]);
            }

            // Gemini Live style: Save ALL turns of this live session into ONE unified conversation thread
            if (data.authenticated && rewrittenUser.length >= 2) {
                saveLiveSessionTurn?.({
                    sessionId: liveSessionIdRef.current,
                    language: replyLang,
                    userText: rewrittenUser,
                    assistantText: reply,
                    sources: turnSources,
                    images: turnImages,
                    detailedSummary: turnDetailedSummary,
                    visualTitle: turnVisualTitle,
                    generatedImage: turnGeneratedImage,
                });
            }

            pendingEndCallRef.current = Boolean(data.endCall);
            setState("speaking");
            const voiceMood = mapHeartToVoiceMood(nextHeart || indicaHeartRef.current, turnEmotion);
            await playAiSpokenResponse(reply, replyLang, voiceMood);
            if (pendingPopupId && popupKeptOpen) {
                schedulePopupAutoClose(pendingPopupId, 12000);
            }
            if (data.requiresLogin) {
                openAuthModal?.();
            }
        } catch (err) {
            console.error("Live turn processing error:", err);
            if (pendingPopupId) {
                setTopicPopups((prev) => prev.filter((p) => p.id !== pendingPopupId));
            }
            const fallbackLang = detectedLanguageRef.current || selectedLanguageRef.current;
            const fallbackReply = fallbackLang === "bn"
                ? "দুঃখিত, একটু সমস্যা হয়েছে। অনুগ্রহ করে আবার বলুন।"
                : fallbackLang === "hi"
                ? "माफ़ कीजिए, नेटवर्क में थोड़ी दिक्कत आई। कृपया फिर से बोलिए।"
                : "I missed that for a moment due to a network hiccup. Please go ahead and say it again.";

            setLiveBrowseSteps([]);
            setLiveBrowseSourcesPreview([]);
            setLiveBrowseQueryLabel("");
            setCurrentAiText(fallbackReply);
            const withFallback = [...provisionalHistory, { role: "assistant", content: fallbackReply }];
            conversationHistoryRef.current = withFallback;
            setConversationHistory(withFallback);
            setState("speaking");
            await playAiSpokenResponse(fallbackReply, fallbackLang === "auto" ? "en" : fallbackLang);
        }
    }, [saveLiveSessionTurn, saveBrainMemoryNotes, userMemory, playAiSpokenResponse, resetIdleTimer, openAuthModal, captureCameraFrame, captureScreenFrame, computeVocalToneSignal, dismissAllOpenPopups, clearPopupTimer, schedulePopupAutoClose]);

    // Build compact contextual vocabulary hint for server Whisper (improves accuracy across voices & Indian names)
    const buildSttContextHint = useCallback(() => {
        const parts = [];
        const firstName = userMemoryRef.current?.userFirstName;
        if (firstName) parts.push(firstName);
        const recent = (conversationHistoryRef.current || []).slice(-2);
        for (const msg of recent) {
            if (msg?.content) parts.push(String(msg.content).slice(0, 55));
        }
        return parts.join(" | ").slice(0, 170);
    }, []);

    // Fallback or Verification: Transcribe boosted audio using server Whisper Large v3 / Gemini Audio
    const transcribeWithServerWhisper = useCallback(async (overrideInput = null, fallbackBrowserText = "") => {
        let audioBlob = null;
        if (overrideInput instanceof Blob) {
            audioBlob = overrideInput;
        } else {
            const chunksToSend = Array.isArray(overrideInput) && overrideInput.length > 0
                ? overrideInput
                : audioChunksRef.current;
            if (!chunksToSend.length || isProcessingTurnRef.current) return false;
            const fallbackMime = activeMimeTypeRef.current || "audio/webm";
            audioBlob = new Blob(chunksToSend, { type: fallbackMime });
            if (!overrideInput) audioChunksRef.current = [];
        }

        if (!audioBlob || isProcessingTurnRef.current) return false;

        try {
            setState("thinking");
            const mime = audioBlob.type || activeMimeTypeRef.current || "audio/webm";
            const ext = mime.includes("wav") ? "wav" : mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : "webm";

            if (audioBlob.size < 900 && !fallbackBrowserText) {
                setState("listening");
                startListeningRef.current?.();
                return false;
            }

            const formData = new FormData();
            formData.append("file", audioBlob, `speech.${ext}`);
            formData.append("language", selectedLanguageRef.current || "auto");
            if (detectedLanguageRef.current) {
                formData.append("lastLanguage", detectedLanguageRef.current);
            }
            const hint = buildSttContextHint();
            if (hint) formData.append("contextHint", hint);

            const res = await fetch("/api/stt", {
                method: "POST",
                body: formData,
                signal: AbortSignal.timeout(12000),
            });

            if (res.ok) {
                consecutiveSttErrorsRef.current = 0;
                const data = await res.json();
                if (data.success && data.text?.trim()) {
                    if (data.detectedLanguage) {
                        detectedLanguageRef.current = data.detectedLanguage;
                        setDetectedLangCode(data.detectedLanguage);
                    }
                    await processUserSpokenTurn(data.text.trim());
                    return true;
                }
            } else {
                consecutiveSttErrorsRef.current += 1;
                const errPayload = await res.json().catch(() => ({}));
                console.warn("Server STT failed:", res.status, errPayload?.diagnostics || errPayload?.message || "");
            }
        } catch (e) {
            consecutiveSttErrorsRef.current += 1;
            console.warn("Server STT notice:", e);
        }

        if (fallbackBrowserText && fallbackBrowserText.trim()) {
            await processUserSpokenTurn(fallbackBrowserText.trim());
            return true;
        }

        if (consecutiveSttErrorsRef.current >= 3) {
            // Back off cleanly when STT endpoint is unavailable instead of flooding retries
            consecutiveSttErrorsRef.current = 0;
            setState("listening");
            setTimeout(() => {
                if (!isMutedRef.current && !isProcessingTurnRef.current) {
                    startListeningRef.current?.();
                }
            }, 3500);
            return false;
        }

        setState("listening");
        startListeningRef.current?.();
        return false;
    }, [buildSttContextHint, processUserSpokenTurn]);

    // High-sensitivity amplified PCM WAV + MediaRecorder Adaptive Pre-Roll Voice Activity Detection
    const stopVadCapture = useCallback(() => {
        if (vadIntervalRef.current) {
            clearInterval(vadIntervalRef.current);
            vadIntervalRef.current = null;
        }
        if (pcmProcessorRef.current) {
            try {
                if ("port" in pcmProcessorRef.current && pcmProcessorRef.current.port) {
                    pcmProcessorRef.current.port.onmessage = null;
                }
                if ("onaudioprocess" in pcmProcessorRef.current) {
                    pcmProcessorRef.current.onaudioprocess = null;
                }
                pcmProcessorRef.current.disconnect();
            } catch {
                // ignore
            }
            pcmProcessorRef.current = null;
        }
        if (pcmMuteGainRef.current) {
            try {
                pcmMuteGainRef.current.disconnect();
            } catch {
                // ignore
            }
            pcmMuteGainRef.current = null;
        }
        if (mediaRecorderRef.current) {
            try {
                mediaRecorderRef.current.ondataavailable = null;
                if (mediaRecorderRef.current.state !== "inactive") {
                    mediaRecorderRef.current.stop();
                }
            } catch {
                // ignore
            }
            mediaRecorderRef.current = null;
        }
        if (shadowRecorderRef.current) {
            try {
                shadowRecorderRef.current.ondataavailable = null;
                if (shadowRecorderRef.current.state !== "inactive") {
                    shadowRecorderRef.current.stop();
                }
            } catch {
                // ignore
            }
            shadowRecorderRef.current = null;
        }
        setIsHearingAudio(false);
    }, []);

    const ensureMicStreamConnected = useCallback(async () => {
        if (!navigator.mediaDevices?.getUserMedia) return null;
        if (
            micStreamRef.current &&
            micStreamRef.current.getAudioTracks().every((t) => t.readyState !== "live")
        ) {
            micStreamRef.current.getTracks().forEach((t) => {
                try {
                    t.stop();
                } catch {
                    // ignore
                }
            });
            micStreamRef.current = null;
        }
        if (!micStreamRef.current) {
            micStreamRef.current = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 1,
                },
            });
        }
        return (await connectMicToAnalyser(micStreamRef.current)) || micStreamRef.current;
    }, [connectMicToAnalyser]);

    const startAmplifiedWhisperCapture = useCallback(async (token) => {
        stopVadCapture();
        if (!navigator.mediaDevices?.getUserMedia) {
            setState("idle");
            return;
        }
        try {
            const boostedStream = await ensureMicStreamConnected();
            if (!boostedStream) {
                setState("idle");
                return;
            }
            const analyserConnected = boostedStream !== micStreamRef.current;

            if (token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current) {
                return;
            }

            const analyser = analyserRef.current;
            const timeDomain = analyser ? new Uint8Array(analyser.fftSize) : null;
            const ctx = audioContextRef.current;
            const hasAudioWorklet = Boolean(ctx?.audioWorklet && typeof window !== "undefined" && typeof window.AudioWorkletNode === "function");
            const canUseDirectPcmWav = Boolean(
                analyserConnected &&
                ctx &&
                ctx.state === "running" &&
                micCompressorRef.current &&
                (hasAudioWorklet || typeof ctx.createScriptProcessor === "function")
            );

            let hasDetectedSpeech = false;
            audioChunksRef.current = [];
            pcmChunksRef.current = [];

            if (canUseDirectPcmWav) {
                // Primary desktop/unlocked-audio path: deterministic 16kHz PCM .wav ring-buffer via off-thread AudioWorkletNode.
                const preRollPcm = [];
                let noiseFloor = 0.0075;
                let speechFrameCount = 0;
                let firstSpeechTs = 0;
                let lastSpeechTs = Date.now();
                const captureStartTs = Date.now();
                let flushedTurn = false;

                const handlePcmFrame = (input) => {
                    if (flushedTurn || token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current) {
                        return;
                    }
                    const frame = new Float32Array(input.length);
                    let sumSq = 0;
                    for (let i = 0; i < input.length; i++) {
                        const v = input[i];
                        frame[i] = v;
                        sumSq += v * v;
                    }
                    const rms = Math.sqrt(sumSq / Math.max(1, input.length));

                    if (!hasDetectedSpeech) {
                        noiseFloor = noiseFloor * 0.92 + Math.min(rms, 0.028) * 0.08;
                    }
                    const threshold = Math.max(0.0115, noiseFloor * 1.9);

                    if (rms > threshold) {
                        speechFrameCount += 1;
                        if (!hasDetectedSpeech) {
                            preRollPcm.push(frame);
                            while (preRollPcm.length > 14) preRollPcm.shift();
                            if (speechFrameCount >= 2 || rms > threshold * 1.5) {
                                hasDetectedSpeech = true;
                                firstSpeechTs = Date.now();
                                userSpokeRef.current = true;
                                resetIdleTimer();
                                if (preRollPcm.length > 0) {
                                    pcmChunksRef.current.push(...preRollPcm);
                                    preRollPcm.length = 0;
                                }
                            }
                        } else {
                            pcmChunksRef.current.push(frame);
                        }
                        lastSpeechTs = Date.now();
                        setIsHearingAudio(true);
                    } else {
                        if (!hasDetectedSpeech) {
                            speechFrameCount = 0;
                            setIsHearingAudio(false);
                            preRollPcm.push(frame);
                            while (preRollPcm.length > 14) preRollPcm.shift();
                        } else {
                            setIsHearingAudio(false);
                            pcmChunksRef.current.push(frame);
                            const silentFor = Date.now() - lastSpeechTs;
                            const spokenSpan = firstSpeechTs ? (lastSpeechTs - firstSpeechTs) : 0;
                            const captureElapsed = Date.now() - captureStartTs;
                            const smartSilenceLimit = spokenSpan >= 1800 ? 1150 : 740;
                            if (silentFor > smartSilenceLimit || captureElapsed > 16000) {
                                flushedTurn = true;
                                const wavBlob = encodeMonoPcmWav(pcmChunksRef.current, ctx.sampleRate, 16000);
                                pcmChunksRef.current = [];
                                stopVadCapture();
                                if (wavBlob && token === sessionTokenRef.current) {
                                    void transcribeWithServerWhisper(wavBlob);
                                }
                            }
                        }
                    }
                };

                const muteGain = ctx.createGain();
                muteGain.gain.value = 0;

                let workletReady = false;
                if (hasAudioWorklet) {
                    workletReady = await ensurePcmWorkletLoaded(ctx);
                }

                if (token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current) {
                    return;
                }

                if (workletReady) {
                    const workletNode = new AudioWorkletNode(ctx, "indica-pcm-capture");
                    workletNode.port.onmessage = (ev) => {
                        if (ev.data && ev.data.length) handlePcmFrame(ev.data);
                    };
                    micCompressorRef.current.connect(workletNode);
                    workletNode.connect(muteGain);
                    muteGain.connect(ctx.destination);
                    pcmProcessorRef.current = workletNode;
                    pcmMuteGainRef.current = muteGain;
                } else if (typeof ctx.createScriptProcessor === "function") {
                    const processor = ctx.createScriptProcessor(4096, 1, 1);
                    processor.onaudioprocess = (ev) => handlePcmFrame(ev.inputBuffer.getChannelData(0));
                    micCompressorRef.current.connect(processor);
                    processor.connect(muteGain);
                    muteGain.connect(ctx.destination);
                    pcmProcessorRef.current = processor;
                    pcmMuteGainRef.current = muteGain;
                }
                setState("listening");
                return;
            }

            const attachWhisperRecorder = () => {
                if (typeof MediaRecorder === "undefined" || token !== sessionTokenRef.current || isMutedRef.current) return null;
                const preferredMime = pickSupportedLiveMimeType();
                let recorder = null;
                if (preferredMime) {
                    try {
                        recorder = new MediaRecorder(boostedStream, {
                            mimeType: preferredMime,
                            audioBitsPerSecond: 128000,
                        });
                    } catch {
                        recorder = null;
                    }
                }
                if (!recorder) {
                    recorder = new MediaRecorder(boostedStream);
                }
                activeMimeTypeRef.current = recorder.mimeType || preferredMime || "audio/webm";
                recorder.ondataavailable = (e) => {
                    if (!e.data || e.data.size === 0) return;
                    audioChunksRef.current.push(e.data);
                };
                recorder.start(220);
                mediaRecorderRef.current = recorder;
                return recorder;
            };

            attachWhisperRecorder();

            setState("listening");

            // Adaptive RMS Voice Activity Detection loop for suspended-AudioContext fallback
            if (vadIntervalRef.current) clearInterval(vadIntervalRef.current);
            let noiseFloor = 0.008;
            let lastSpeechTs = Date.now();
            const captureStartTs = Date.now();

            vadIntervalRef.current = setInterval(() => {
                if (token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current) {
                    stopVadCapture();
                    return;
                }
                if (!analyserConnected || !analyser || !timeDomain || !audioContextRef.current || audioContextRef.current.state !== "running") {
                    if (Date.now() - captureStartTs > 4200 && audioChunksRef.current.length > 0) {
                        stopVadCapture();
                        setTimeout(() => {
                            if (token === sessionTokenRef.current && audioChunksRef.current.length > 0) {
                                void transcribeWithServerWhisper();
                            }
                        }, 220);
                    }
                    return;
                }

                analyser.getByteTimeDomainData(timeDomain);
                let sumSquares = 0;
                for (let i = 0; i < timeDomain.length; i++) {
                    const centered = (timeDomain[i] - 128) / 128;
                    sumSquares += centered * centered;
                }
                const rms = Math.sqrt(sumSquares / timeDomain.length);
                if (!hasDetectedSpeech) {
                    noiseFloor = noiseFloor * 0.92 + Math.min(rms, 0.032) * 0.08;
                }
                const threshold = Math.max(0.015, noiseFloor * 2.05);

                if (rms > threshold) {
                    if (!hasDetectedSpeech) resetIdleTimer();
                    hasDetectedSpeech = true;
                    userSpokeRef.current = true;
                    lastSpeechTs = Date.now();
                    setIsHearingAudio(true);
                } else {
                    setIsHearingAudio(false);
                    const silentFor = Date.now() - lastSpeechTs;
                    const captureElapsed = Date.now() - captureStartTs;
                    if (!hasDetectedSpeech && audioChunksRef.current.length >= 24) {
                        const oldRec = mediaRecorderRef.current;
                        if (oldRec) {
                            oldRec.ondataavailable = null;
                            if (oldRec.state !== "inactive") {
                                try {
                                    oldRec.stop();
                                } catch {
                                    // ignore
                                }
                            }
                        }
                        audioChunksRef.current = [];
                        attachWhisperRecorder();
                    } else if (hasDetectedSpeech && (silentFor > 900 || captureElapsed > 11500)) {
                        stopVadCapture();
                        setTimeout(() => {
                            if (token === sessionTokenRef.current && audioChunksRef.current.length > 0) {
                                void transcribeWithServerWhisper();
                            }
                        }, 200);
                    }
                }
            }, 85);
        } catch (err) {
            console.warn("Amplified Whisper capture notice:", err);
            setState("idle");
        }
    }, [ensureMicStreamConnected, resetIdleTimer, stopVadCapture, transcribeWithServerWhisper]);

    // Start speech recognition listening with strict session token isolation + parallel boosted Whisper shadow capture
    const startListening = useCallback(async () => {
        if (typeof window === "undefined" || isMutedRef.current || isStartingRef.current || isProcessingTurnRef.current) return;
        isStartingRef.current = true;
        const token = ++sessionTokenRef.current;

        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
        stopVadCapture();

        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        liveTextRef.current = "";
        userSpokeRef.current = false;
        recognitionConfidenceRef.current = 1;
        shadowChunksRef.current = [];
        setIsHearingAudio(false);

        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        // Mobile browsers terminate Web Speech `continuous = true` prematurely and lock the mic;
        // route mobile directly through persistent getUserMedia + adaptive VAD + Whisper STT.
        if (!Recognition || isMobileLiveBrowser() || preferWhisperCaptureRef.current) {
            if (!Recognition || isMobileLiveBrowser()) {
                preferWhisperCaptureRef.current = true;
            }
            await startAmplifiedWhisperCapture(token);
            isStartingRef.current = false;
            return;
        }

        // Attach boosted mic stream on desktop too so the sphere animates cleanly with voice AND low-confidence speech upgrades seamlessly via Whisper
        try {
            const boostedStream = await ensureMicStreamConnected();
            if (boostedStream && token === sessionTokenRef.current && typeof MediaRecorder !== "undefined") {
                const preferredMime = pickSupportedLiveMimeType();
                const shadowRec = preferredMime
                    ? new MediaRecorder(boostedStream, { mimeType: preferredMime, audioBitsPerSecond: 96000 })
                    : new MediaRecorder(boostedStream);
                activeMimeTypeRef.current = shadowRec.mimeType || preferredMime || "audio/webm";
                shadowRec.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0 && shadowChunksRef.current.length < 60) {
                        shadowChunksRef.current.push(e.data);
                    }
                };
                shadowRec.start(250);
                shadowRecorderRef.current = shadowRec;
            }
        } catch {
            // Non-blocking: Web Speech API can still operate independently
        }

        if (token !== sessionTokenRef.current || isMutedRef.current || isProcessingTurnRef.current) {
            isStartingRef.current = false;
            return;
        }

        try {
            const recognition = new Recognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.maxAlternatives = 5;
            recognition.lang = getResolvedSpeechLocale(selectedLanguageRef.current);

            recognition.onstart = () => {
                if (token !== sessionTokenRef.current) return;
                setState("listening");
                isStartingRef.current = false;
                consecutiveErrorsRef.current = 0;
            };

            recognition.onsoundstart = () => {
                if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                setIsHearingAudio(true);
            };

            recognition.onspeechstart = () => {
                if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                setIsHearingAudio(true);
                if (conversationHistoryRef.current.length > 0) {
                    lastSideActivityAtRef.current = Date.now();
                }
                resetIdleTimer();
            };

            recognition.onspeechend = () => {
                if (token !== sessionTokenRef.current) return;
                setIsHearingAudio(false);
            };

            recognition.onsoundend = () => {
                if (token !== sessionTokenRef.current) return;
                setIsHearingAudio(false);
            };

            recognition.onresult = (event) => {
                if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                consecutiveErrorsRef.current = 0;

                let finalTranscript = "";
                let interimTranscript = "";
                let hasFinal = false;
                let finalConfSum = 0;
                let finalCount = 0;

                for (let i = 0; i < event.results.length; i++) {
                    const resItem = event.results[i];
                    let bestPiece = resItem[0]?.transcript || "";
                    const topConf = typeof resItem[0]?.confidence === "number" ? resItem[0].confidence : 1;

                    // Inspect alternatives for clearest Indic/clean transcript candidate when primary confidence isn't decisive
                    if (resItem.length > 1 && selectedLanguageRef.current === "auto") {
                        for (let altIdx = 1; altIdx < resItem.length; altIdx++) {
                            const altText = resItem[altIdx]?.transcript || "";
                            const altSig = analyzeLanguageSignals(altText, "auto", detectedLanguageRef.current || "en");
                            const curSig = analyzeLanguageSignals(bestPiece, "auto", detectedLanguageRef.current || "en");
                            if (altSig.language !== "en" && curSig.language === "en" && altSig.confidence >= 0.88) {
                                bestPiece = altText;
                                break;
                            }
                        }
                    }

                    if (resItem.isFinal) {
                        finalTranscript += bestPiece + " ";
                        hasFinal = true;
                        if (topConf > 0) {
                            finalConfSum += topConf;
                            finalCount += 1;
                        }
                    } else {
                        interimTranscript += bestPiece;
                    }
                }

                if (finalCount > 0) {
                    recognitionConfidenceRef.current = finalConfSum / finalCount;
                }

                const liveText = cleanVoiceTranscript((finalTranscript + interimTranscript).trim()) || (finalTranscript + interimTranscript).trim();
                if (liveText) {
                    resetIdleTimer();
                    idlePromptCountRef.current = 0;
                    liveTextRef.current = liveText;
                    userSpokeRef.current = true;
                    setIsHearingAudio(true);
                    setCurrentUserText(liveText);

                    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

                    // Smart human turn-taking time management:
                    // - Wait longer (~1600ms) if user ends mid-thought on a connector word ("and", "aur", "toh", "ki", "tarpor", etc.)
                    // - Fire quickly (~600ms) if utterance already ends cleanly with punctuation or is a short complete phrase
                    const endsWithConnector = /(?:,|\b(?:and|or|but|so|because|then|if|that|aur|lekin|toh|kyunki|ki|ya|phir|magar|tarpor|ar|kintu|tai|karon|mane|jodi)\s*)$/i.test(liveText);
                    const endsWithTerminalPunct = /[.?!।]$/.test(liveText);
                    const pauseThreshold = endsWithConnector
                        ? 1600
                        : hasFinal && endsWithTerminalPunct
                        ? 600
                        : hasFinal
                        ? 820
                        : 1250;

                    silenceTimerRef.current = setTimeout(() => {
                        if (token !== sessionTokenRef.current || isProcessingTurnRef.current) return;
                        const finalUtterance = liveTextRef.current.trim();
                        if (stateRef.current === "listening" && finalUtterance.length > 0) {
                            setIsHearingAudio(false);
                            const lowConfidenceAuto =
                                selectedLanguageRef.current === "auto" &&
                                recognitionConfidenceRef.current > 0 &&
                                recognitionConfidenceRef.current < 0.66 &&
                                shadowChunksRef.current.length >= 2;
                            if (lowConfidenceAuto) {
                                const backupAudio = [...shadowChunksRef.current];
                                stopVadCapture();
                                void transcribeWithServerWhisper(backupAudio, finalUtterance);
                            } else {
                                processUserSpokenTurn(finalUtterance);
                            }
                        }
                    }, pauseThreshold);
                }
            };

            recognition.onerror = (event) => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                setIsHearingAudio(false);
                if (event.error === "aborted" || event.error === "no-speech") return;
                console.warn("Speech recognition notice:", event.error);
                consecutiveErrorsRef.current += 1;

                if (event.error === "network" || event.error === "service-not-allowed" || event.error === "audio-capture") {
                    // Seamlessly fall back to 2.5x Pre-Amp + Groq Whisper if browser Speech API is unavailable
                    preferWhisperCaptureRef.current = true;
                    recognitionRef.current = null;
                    void startAmplifiedWhisperCapture(token);
                    return;
                }

                if (event.error === "not-allowed" || consecutiveErrorsRef.current > 3) {
                    setState("idle");
                }
            };

            recognition.onend = () => {
                if (token !== sessionTokenRef.current) return;
                isStartingRef.current = false;
                setIsHearingAudio(false);
                recognitionRef.current = null;

                // Do not let this recognition's onend restart Web Speech over an active Whisper fallback.
                if (preferWhisperCaptureRef.current) return;

                // CRITICAL: If browser ended utterance with pending speech text, flush it IMMEDIATELY!
                const pendingText = liveTextRef.current.trim();
                if (pendingText && stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                    if (silenceTimerRef.current) {
                        clearTimeout(silenceTimerRef.current);
                        silenceTimerRef.current = null;
                    }
                    processUserSpokenTurn(pendingText);
                    return;
                }

                if (userSpokeRef.current && !pendingText && (shadowChunksRef.current.length > 0 || audioChunksRef.current.length > 0)) {
                    const backupAudio = shadowChunksRef.current.length > 0 ? [...shadowChunksRef.current] : null;
                    void transcribeWithServerWhisper(backupAudio);
                    return;
                }

                if (stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                    if (
                        conversationHistoryRef.current.length > 0 &&
                        lastSideActivityAtRef.current > 0 &&
                        Date.now() - lastSideActivityAtRef.current < 15000
                    ) {
                        sideActivityObservedRef.current = true;
                    }
                    if (consecutiveErrorsRef.current >= 2) {
                        preferWhisperCaptureRef.current = true;
                        void startAmplifiedWhisperCapture(token);
                        return;
                    }
                    // Ultra-fast 150ms restart eliminates blind gaps between phrases!
                    setTimeout(() => {
                        if (token === sessionTokenRef.current && stateRef.current === "listening" && !isMutedRef.current && !isProcessingTurnRef.current) {
                            startListeningRef.current?.();
                        }
                    }, 150);
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            isStartingRef.current = false;
            recognitionRef.current = null;
            void startAmplifiedWhisperCapture(token);
        }
    }, [ensureMicStreamConnected, getResolvedSpeechLocale, processUserSpokenTurn, resetIdleTimer, startAmplifiedWhisperCapture, stopVadCapture, transcribeWithServerWhisper]);

    startListeningRef.current = startListening;
    useEffect(() => {
        startListeningRef.current = startListening;
    }, [startListening]);

    // Keep Live lifecycle callbacks current without making the mic/audio cleanup effect
    // rerun when memory or auth context updates during an ordinary conversation turn.
    const processUserSpokenTurnRef = useRef(processUserSpokenTurn);
    processUserSpokenTurnRef.current = processUserSpokenTurn;
    const playAiSpokenResponseRef = useRef(playAiSpokenResponse);
    playAiSpokenResponseRef.current = playAiSpokenResponse;
    const triggerProactiveSilenceCheckIn = useCallback(async (attempt = 1) => {
        if (
            isMutedRef.current ||
            isEndingCallRef.current ||
            isProcessingTurnRef.current ||
            !isAuthenticatedRef.current ||
            stateRef.current !== "listening"
        ) {
            return;
        }

        const tokenSnapshot = sessionTokenRef.current;
        isProcessingTurnRef.current = true;
        stopVadCapture();
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }

        try {
            const activeMem = userMemoryRef.current || userMemory;
            const cameraFrame = captureCameraFrame();
            const liveScreenShot = captureScreenFrame();
            const screenFrame = liveScreenShot || pastedScreenFrameRef.current?.dataUrl || "";
            const prevHistory = conversationHistoryRef.current || [];
            const cleanApiHistory = prevHistory.slice(-14).map((h) => ({
                role: h.role === "assistant" ? "assistant" : "user",
                content: String(h.content || ""),
            }));

            const clientTimezone = typeof Intl !== "undefined"
                ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
                : "Asia/Kolkata";
            const clientTime = new Date().toLocaleString("en-IN", {
                dateStyle: "full",
                timeStyle: "short",
            });

            const sideObserved = Boolean(
                sideActivityObservedRef.current &&
                lastSideActivityAtRef.current > 0 &&
                Date.now() - lastSideActivityAtRef.current < 120000
            );
            sideActivityObservedRef.current = false;

            const res = await fetch("/api/live-chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    proactiveSilenceCheckIn: true,
                    proactiveAttempt: attempt,
                    sideActivityObserved: sideObserved,
                    history: cleanApiHistory,
                    language: selectedLanguageRef.current,
                    lastDetectedLanguage: detectedLanguageRef.current || selectedLanguageRef.current,
                    memoryNotes: activeMem?.brainNotes || [],
                    clientTime,
                    clientTimezone,
                    cameraWellnessSignal: cameraWellnessRef.current,
                    heartState: indicaHeartRef.current,
                    localHour: new Date().getHours(),
                    ...(cameraFrame ? { cameraFrame, cameraFacingMode: cameraFacingRef.current } : {}),
                    ...(screenFrame ? { screenFrame } : {}),
                }),
                signal: AbortSignal.timeout(16000),
            });

            if (tokenSnapshot !== sessionTokenRef.current || isMutedRef.current || isEndingCallRef.current) {
                isProcessingTurnRef.current = false;
                return;
            }

            if (res.ok) {
                const data = await res.json().catch(() => null);
                const reply = data?.success && data?.reply ? String(data.reply).trim() : "";
                if (reply) {
                    const replyLang = data.language || detectedLanguageRef.current || selectedLanguageRef.current;
                    if (data.language) {
                        detectedLanguageRef.current = data.language;
                        setDetectedLangCode(data.language);
                    }
                    if (Array.isArray(data.memoryUpdates) && data.memoryUpdates.length > 0) {
                        saveBrainMemoryNotes?.(data.memoryUpdates);
                    }
                    const turnSelfLearned = typeof data.selfLearned === "string" ? data.selfLearned.trim() : "";
                    if (data.agent) {
                        setActiveAgent(data.agent);
                    }
                    const nextHeart = data.heartState ? normalizeHeartState(data.heartState) : null;
                    if (nextHeart) {
                        setIndicaHeart(nextHeart);
                        indicaHeartRef.current = nextHeart;
                        try {
                            localStorage.setItem("indica_heart_state_v1", JSON.stringify(nextHeart));
                        } catch {
                            // ignore
                        }
                    }
                    const turnEmotion = typeof data.detectedEmotion === "string" && data.detectedEmotion !== "neutral" ? data.detectedEmotion : "";
                    const turnEmotionCue = typeof data.emotionCue === "string" ? data.emotionCue : "";
                    if (turnEmotion) {
                        setDetectedMood(turnEmotion);
                        setDetectedMoodCue(turnEmotionCue);
                    }
                    setCurrentAiText(reply);
                    const nextHistory = [
                        ...prevHistory,
                        {
                            role: "assistant",
                            content: reply,
                            isProactive: true,
                            ...(data.usedVision ? { usedVision: true } : {}),
                            ...(data.usedScreenShare ? { usedScreenShare: true } : {}),
                            ...(turnSelfLearned ? { selfLearned: turnSelfLearned } : {}),
                            ...(turnEmotion ? { detectedEmotion: turnEmotion, emotionCue: turnEmotionCue } : {}),
                        },
                    ];
                    conversationHistoryRef.current = nextHistory;
                    setConversationHistory(nextHistory);
                    setState("speaking");
                    const voiceMood = mapHeartToVoiceMood(nextHeart || indicaHeartRef.current, turnEmotion);
                    await playAiSpokenResponseRef.current?.(reply, replyLang === "auto" ? "en" : replyLang, voiceMood);
                    return;
                }
            }
        } catch (err) {
            console.warn("Proactive check-in notice:", err?.message || err);
        }

        isProcessingTurnRef.current = false;
        if (youtubePausedForSpeechRef.current) {
            youtubePausedForSpeechRef.current = false;
            if (!mediaPausedRef.current) {
                sendYouTubeIframeCommand("playVideo");
            }
        }

        if (!isMutedRef.current && !isEndingCallRef.current) {
            setState("listening");
            startListeningRef.current?.();
        }
    }, [captureCameraFrame, captureScreenFrame, saveBrainMemoryNotes, stopVadCapture, userMemory]);

    const toggleAmbientCompanion = useCallback(() => {
        setAmbientCompanionEnabled((prev) => {
            const next = !prev;
            ambientEnabledRef.current = next;
            try {
                localStorage.setItem("indica_ambient_companion_v1", next ? "1" : "0");
            } catch {
                // ignore
            }
            return next;
        });
    }, []);

    const scheduleIdleHangup = useCallback(() => {
        resetIdleTimer();
        if (!isOpen || isClosing || isMutedRef.current || isEndingCallRef.current) return;

        // Wellness-Adaptive Proactive Silence Check-ins (runs silently in background — zero intrusive banner):
        // - Calm / normal: 45s on 1st quiet check-in, 55s on 2nd
        // - Strained (camera fatigue 52-71): 48s on 1st, 62s on 2nd
        // - Fatigued (camera fatigue >= 72): gentler 52s / 70s spacing
        const attemptNum = idlePromptCountRef.current;
        const hasFreshSideChatter = Boolean(
            sideActivityObservedRef.current &&
            lastSideActivityAtRef.current > 0 &&
            Date.now() - lastSideActivityAtRef.current < 90000 &&
            conversationHistoryRef.current.length > 0
        );
        const fatigueScore = Number(cameraWellnessRef.current?.fatigueScore) || 0;
        const wellnessLevel = cameraWellnessRef.current?.level || "calm";
        const isFatigued = wellnessLevel === "fatigued" || fatigueScore >= 72;
        const isStrained = !isFatigued && (wellnessLevel === "strained" || fatigueScore >= 52);
        const targetSecs = attemptNum === 0
            ? (hasFreshSideChatter ? 16 : isFatigued ? 52 : isStrained ? 48 : 45)
            : attemptNum === 1
            ? (isFatigued ? 70 : isStrained ? 62 : 55)
            : 60;
        const delayMs = targetSecs * 1000;

        idleFollowupTimerRef.current = setTimeout(() => {
            idleFollowupTimerRef.current = null;
            if (isMutedRef.current || isEndingCallRef.current || isProcessingTurnRef.current || stateRef.current !== "listening") return;

            if (ambientEnabledRef.current && attemptNum < 2 && isAuthenticatedRef.current) {
                idlePromptCountRef.current = attemptNum + 1;
                void triggerProactiveSilenceCheckIn(attemptNum + 1);
                return;
            }

            startListeningRef.current?.();
            idleHangupHandlerRef.current?.();
        }, delayMs);
    }, [isOpen, isClosing, resetIdleTimer, triggerProactiveSilenceCheckIn]);
    idleHangupHandlerRef.current = scheduleIdleHangup;

    const flushLiveSessionSnapshot = useCallback((reconnectReason = "active") => {
        if (!isOpen || isClosing || isEndingCallRef.current || pendingEndCallRef.current) return;
        saveLiveSessionSnapshot({
            isActive: true,
            sessionId: liveSessionIdRef.current,
            callStartedAt: callStartedAtRef.current,
            reconnectReason,
            selectedLanguage: selectedLanguageRef.current,
            detectedLangCode: detectedLanguageRef.current,
            showTranscript: showTranscriptRef.current,
            isMuted: isMutedRef.current,
            cameraEnabled: cameraEnabledRef.current,
            cameraFacingMode: cameraFacingRef.current,
            isSplitStageActive: isSplitStageRef.current,
            mainStageTopic: mainStageTopicRef.current,
            currentUserText: currentUserTextRef.current,
            currentAiText: currentAiTextRef.current,
            lastSearchQuery: lastSearchQueryRef.current,
            pendingDraftText: liveTextRef.current || currentUserTextRef.current || "",
            wasThinking: stateRef.current === "thinking" || isProcessingTurnRef.current,
            wasSpeaking: stateRef.current === "speaking",
            detectedMood: detectedMoodRef.current,
            detectedMoodCue: detectedMoodCueRef.current,
            mediaPaused: mediaPausedRef.current,
            mediaMuted: mediaMutedRef.current,
            activeMediaPlayer: activeMediaPlayerRef.current,
            conversationHistory: conversationHistoryRef.current,
        });
    }, [isOpen, isClosing]);

    const handleApplyUpdateWithoutCutting = useCallback(async () => {
        flushLiveSessionSnapshot("update");
        try {
            if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg?.waiting) {
                    reg.waiting.postMessage({ type: "SKIP_WAITING" });
                }
            }
        } catch {
            // ignore SW skipWaiting errors
        }
        if (typeof window !== "undefined") {
            window.location.reload();
        }
    }, [flushLiveSessionSnapshot]);

    // Continuous live snapshot save (never clears on unmount — only explicit call hangup clears it)
    useEffect(() => {
        if (!isOpen || isClosing) return;
        flushLiveSessionSnapshot("active");
    }, [
        isOpen,
        isClosing,
        flushLiveSessionSnapshot,
        conversationHistory,
        state,
        selectedLanguage,
        detectedLangCode,
        isMuted,
        cameraEnabled,
        cameraFacingMode,
        showTranscript,
        isSplitStageActive,
        mainStageTopic,
        currentUserText,
        currentAiText,
        lastSearchQuery,
        activeMediaPlayer,
        mediaPaused,
        mediaMuted,
        detectedMood,
    ]);

    // Flush snapshot synchronously right before browser refresh / tab hide / SW reload
    useEffect(() => {
        if (!isOpen || isClosing) return;
        const onFlushReload = () => flushLiveSessionSnapshot("reload");
        const onVisibilityChange = () => {
            if (document.visibilityState === "hidden") {
                flushLiveSessionSnapshot("background");
            }
        };
        window.addEventListener("beforeunload", onFlushReload);
        window.addEventListener("pagehide", onFlushReload);
        document.addEventListener("visibilitychange", onVisibilityChange);
        return () => {
            window.removeEventListener("beforeunload", onFlushReload);
            window.removeEventListener("pagehide", onFlushReload);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [isOpen, isClosing, flushLiveSessionSnapshot]);

    // Background deployment & PWA update detector so new pushes don't surprise-cut live talks
    useEffect(() => {
        if (!isOpen || isClosing) return;
        let cancelled = false;
        const checkHealthVersion = async () => {
            try {
                const res = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(3500) });
                if (!res.ok || cancelled) return;
                const data = await res.json().catch(() => null);
                const latestBuildId = data?.buildId ? String(data.buildId) : "";
                if (!latestBuildId || latestBuildId === "dev-local") return;
                if (!initialBuildIdRef.current) {
                    initialBuildIdRef.current = latestBuildId;
                } else if (latestBuildId !== initialBuildIdRef.current) {
                    setPendingAppUpdate(true);
                }
            } catch {
                // ignore offline check
            }
        };
        const onSwUpdate = () => setPendingAppUpdate(true);
        window.addEventListener("indica:app-update-available", onSwUpdate);
        void checkHealthVersion();
        const timer = setInterval(checkHealthVersion, 35000);
        return () => {
            cancelled = true;
            clearInterval(timer);
            window.removeEventListener("indica:app-update-available", onSwUpdate);
        };
    }, [isOpen, isClosing]);

    useEffect(() => {
        if (!resumedSessionNotice) return;
        const t = setTimeout(() => setResumedSessionNotice(false), 4000);
        return () => clearTimeout(t);
    }, [resumedSessionNotice]);

    // Mount Lifecycle (with optional trailing command OR seamless reconnect across reload/push)
    useEffect(() => {
        let timer = null;
        if (isOpen && !isClosing) {
            initialPromptHandledRef.current = false;
            idlePromptCountRef.current = 0;
            initAudioContext();
            if (cameraEnabledRef.current) {
                void startCameraStream(cameraFacingRef.current, false);
            }

            const activeSnap = isResumedSessionMountRef.current ? restoredSnapshotRef.current : null;
            if (activeSnap?.isActive && !initialPrompt?.trim()) {
                callStartedAtRef.current = Number(activeSnap.callStartedAt) || Date.now();
                const resumeLang = activeSnap.detectedLangCode || (selectedLanguageRef.current === "auto" ? getDominantVoiceLanguage(accountHistoryRef.current, "en") : selectedLanguageRef.current);
                if (resumeLang) {
                    detectedLanguageRef.current = resumeLang;
                    setDetectedLangCode(resumeLang);
                    setActiveAgent(getVoiceAgentForLanguage(resumeLang));
                }
                setResumedSessionNotice(true);

                const unfinishedDraft = String(activeSnap.pendingDraftText || "").trim();
                const shouldRetryThinking = Boolean(activeSnap.wasThinking && unfinishedDraft.length >= 2 && !resumedTurnTriggeredRef.current);

                timer = setTimeout(() => {
                    if (shouldRetryThinking) {
                        resumedTurnTriggeredRef.current = true;
                        liveTextRef.current = "";
                        processUserSpokenTurnRef.current?.(unfinishedDraft);
                    } else if (!isMutedRef.current) {
                        isProcessingTurnRef.current = false;
                        setState("listening");
                        startListeningRef.current?.();
                    } else {
                        setState("idle");
                    }
                }, 260);
            } else {
                callStartedAtRef.current = Date.now();
                isSplitStageRef.current = false;
                setIsSplitStageActive(false);
                mainStageTopicRef.current = "";
                setMainStageTopic("");
                setTopicPopups([]);
                setDetectedMood("");
                setDetectedMoodCue("");
                setActiveMediaPlayer(null);
                setMediaPlayerPos(null);
                setCameraPos(null);
                setScreenPos(null);
                setDraggingId(null);

                if (initialPrompt && initialPrompt.trim() && !initialPromptHandledRef.current) {
                    initialPromptHandledRef.current = true;
                    timer = setTimeout(() => {
                        processUserSpokenTurnRef.current?.(initialPrompt.trim());
                    }, 220);
                } else {
                    const bday = userMemoryRef.current?.birthdayContext;
                    const bdayKey = `indica_live_bday_wished_${new Date().getFullYear()}`;
                    let alreadyWishedToday = false;
                    try {
                        alreadyWishedToday = window.localStorage?.getItem(bdayKey) === "1";
                    } catch {
                        alreadyWishedToday = false;
                    }
                    if (bday?.isBirthdayToday && !alreadyWishedToday) {
                        try {
                            window.localStorage?.setItem(bdayKey, "1");
                        } catch {
                            // ignore
                        }
                        const first = userMemoryRef.current?.userFirstName;
                        const dominantLang = getDominantVoiceLanguage(accountHistoryRef.current, "en");
                        if (selectedLanguageRef.current === "auto") {
                            detectedLanguageRef.current = dominantLang;
                            setDetectedLangCode(dominantLang);
                            setActiveAgent(getVoiceAgentForLanguage(dominantLang));
                        }
                        const lang = selectedLanguageRef.current === "auto" ? dominantLang : selectedLanguageRef.current;
                        const wishLine = lang === "bn"
                            ? `শুভ জন্মদিন${first ? ` ${first}` : ""}! আজকের দিনটা আপনার খুব সুন্দর ও আনন্দময় কাটুক। বলুন, আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?`
                            : lang === "hi"
                            ? `जन्मदिन की ढेरों शुभकामनाएँ${first ? ` ${first}` : ""}! आशा है आपका आज का दिन बहुत खास रहे। बताइए, आज मैं आपकी क्या मदद कर सकती हूँ?`
                            : `Happy Birthday${first ? `, ${first}` : ""}! Wishing you a truly wonderful year ahead. Tell me, how can I help make your day special?`;
                        timer = setTimeout(() => {
                            isProcessingTurnRef.current = true;
                            setCurrentAiText(wishLine);
                            setState("speaking");
                            void playAiSpokenResponseRef.current?.(wishLine, lang);
                        }, 360);
                    } else {
                        const dominantLang = getDominantVoiceLanguage(accountHistoryRef.current, "en");
                        if (selectedLanguageRef.current === "auto") {
                            detectedLanguageRef.current = dominantLang;
                            setDetectedLangCode(dominantLang);
                            setActiveAgent(getVoiceAgentForLanguage(dominantLang));
                        }
                        const openingLang = selectedLanguageRef.current === "auto" ? dominantLang : selectedLanguageRef.current;
                        const openingLine = getTimeAwareOpening(openingLang, userMemoryRef.current?.userFirstName || "");
                        timer = setTimeout(() => {
                            isProcessingTurnRef.current = true;
                            setCurrentAiText(openingLine);
                            setState("speaking");
                            void playAiSpokenResponseRef.current?.(openingLine, openingLang);
                        }, 380);
                    }
                }
            }
        }

        return () => {
            if (timer) clearTimeout(timer);
            sessionTokenRef.current += 1;
            resetIdleTimer();
            stopAiSpeech();
            stopVadCapture();
            if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
            }
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.onend = null;
                    recognitionRef.current.onerror = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            if (micStreamRef.current) {
                micStreamRef.current.getTracks().forEach((track) => track.stop());
                micStreamRef.current = null;
            }
            stopCameraStream();
            stopScreenShare();
            closeMiniHud();
            clearAllPopupTimers();
        };
    }, [isOpen, isClosing, initialPrompt, initAudioContext, stopAiSpeech, stopVadCapture, resetIdleTimer, startCameraStream, stopCameraStream, stopScreenShare, closeMiniHud, clearAllPopupTimers]);

    const handleSelectLanguage = (code) => {
        setSelectedLanguage(code);
        const resolvedAuto = code === "auto" ? getDominantVoiceLanguage(accountHistoryRef.current, "hi") : code;
        if (code !== "auto") {
            recordVoiceLanguageUsage(code, 3);
        }
        detectedLanguageRef.current = resolvedAuto;
        setDetectedLangCode(resolvedAuto);
        setLangDropdownOpen(false);
        const agent = getVoiceAgentForLanguage(resolvedAuto);
        setActiveAgent(agent);
        stopAiSpeech();
        stopVadCapture();
        isProcessingTurnRef.current = false;
        sessionTokenRef.current += 1;
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.abort();
            } catch {
                // ignore
            }
            recognitionRef.current = null;
        }
        setTimeout(() => {
            if (!isMutedRef.current) {
                setState("listening");
                startListeningRef.current?.();
            }
        }, 160);
    };

    const handleSendPendingSpeechNow = () => {
        const pending = liveTextRef.current.trim();
        if (pending && !isProcessingTurnRef.current) {
            processUserSpokenTurn(pending);
        }
    };

    const handleOrbClick = () => {
        initAudioContext();
        if (audioContextRef.current?.state === "suspended") {
            void audioContextRef.current.resume().catch(() => {});
        }
        consecutiveErrorsRef.current = 0;
        if (state === "speaking") {
            stopAiSpeech();
            stopVadCapture();
            isProcessingTurnRef.current = false;
            setState("listening");
            setTimeout(() => startListeningRef.current?.(), 100);
        } else if (state === "listening") {
            if (liveTextRef.current.trim()) {
                processUserSpokenTurn(liveTextRef.current.trim());
            } else if (audioChunksRef.current.length > 0 || (userSpokeRef.current && shadowChunksRef.current.length > 0)) {
                const overrideAudio = audioChunksRef.current.length === 0 ? [...shadowChunksRef.current] : null;
                stopVadCapture();
                void transcribeWithServerWhisper(overrideAudio);
            } else {
                // Re-arm microphone smoothly if user taps orb while waiting
                sessionTokenRef.current += 1;
                startListeningRef.current?.();
            }
        } else if (state === "idle" || isMuted) {
            setIsMuted(false);
            isProcessingTurnRef.current = false;
            setState("listening");
            setTimeout(() => startListeningRef.current?.(), 100);
        }
    };

    const handleToggleMute = useCallback(() => {
        initAudioContext();
        if (audioContextRef.current?.state === "suspended") {
            void audioContextRef.current.resume().catch(() => {});
        }
        if (isMutedRef.current) {
            setIsMuted(false);
            isProcessingTurnRef.current = false;
            setState("listening");
            idleHangupHandlerRef.current?.();
            setTimeout(() => startListeningRef.current?.(), 100);
        } else {
            resetIdleTimer();
            setIsMuted(true);
            sessionTokenRef.current += 1;
            stopAiSpeech();
            stopVadCapture();
            isProcessingTurnRef.current = false;
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.onresult = null;
                    recognitionRef.current.onend = null;
                    recognitionRef.current.abort();
                } catch {
                    // ignore
                }
                recognitionRef.current = null;
            }
            setState("idle");
        }
    }, [initAudioContext, resetIdleTimer, stopAiSpeech, stopVadCapture]);

    const syncMiniHudDom = useCallback(() => {
        const pipWin = pipWindowRef.current;
        if (!pipWin || pipWin.closed) return;
        const doc = pipWin.document;
        const statusDot = doc.getElementById("indica-pip-dot");
        const statusLabel = doc.getElementById("indica-pip-status");
        const snippetEl = doc.getElementById("indica-pip-snippet");
        const micBtn = doc.getElementById("indica-pip-mic");
        const screenBtn = doc.getElementById("indica-pip-screen");

        if (statusDot) {
            statusDot.style.background = isMuted
                ? "#9ca3af"
                : state === "thinking"
                ? "#d9532f"
                : state === "speaking"
                ? "#0f766e"
                : "#16a34a";
        }
        if (statusLabel) {
            const parts = [
                isMuted ? "Paused" : state === "speaking" ? "Speaking" : state === "thinking" ? "Thinking" : "Listening",
            ];
            if (screenShareStatus === "active") parts.push("Screen Live");
            if (cameraStatus === "active") parts.push("Vision");
            if (detectedMood) parts.push(detectedMood);
            statusLabel.textContent = parts.join(" · ");
        }
        if (snippetEl) {
            const preview = currentUserText || currentAiText || "Speak anytime — Indica is right here.";
            snippetEl.textContent = preview.slice(0, 120);
        }
        if (micBtn) {
            micBtn.textContent = isMuted ? "Unmute Mic" : "Mute Mic";
            micBtn.style.background = isMuted ? "#d9532f" : "#0b252a";
        }
        if (screenBtn) {
            screenBtn.style.display = screenShareStatus === "active" ? "inline-flex" : "none";
        }
    }, [isMuted, state, screenShareStatus, cameraStatus, detectedMood, currentUserText, currentAiText]);

    useEffect(() => {
        syncMiniHudDom();
    }, [syncMiniHudDom]);

    const handleToggleMiniHud = useCallback(async () => {
        if (isPipOpen || pipWindowRef.current) {
            closeMiniHud();
            return;
        }
        if (typeof window === "undefined" || !("documentPictureInPicture" in window)) return;
        try {
            const pipWin = await window.documentPictureInPicture.requestWindow({
                width: 356,
                height: 152,
            });
            pipWindowRef.current = pipWin;
            setIsPipOpen(true);

            const doc = pipWin.document;
            doc.body.style.margin = "0";
            doc.body.style.padding = "10px";
            doc.body.style.background = "#faf9f5";
            doc.body.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
            doc.body.style.boxSizing = "border-box";

            const card = doc.createElement("div");
            card.style.cssText = "border:2px solid #0a0e12;border-radius:16px;background:#ffffff;padding:10px 12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 8px 24px rgba(10,14,18,0.12);";

            const topRow = doc.createElement("div");
            topRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;";

            const brandWrap = doc.createElement("div");
            brandWrap.style.cssText = "display:flex;align-items:center;gap:6px;font-weight:800;font-size:13px;color:#0b252a;";
            const dot = doc.createElement("span");
            dot.id = "indica-pip-dot";
            dot.style.cssText = "width:8px;height:8px;border-radius:50%;background:#16a34a;display:inline-block;";
            const brandTxt = doc.createElement("span");
            brandTxt.textContent = "Indica";
            const statusTxt = doc.createElement("span");
            statusTxt.id = "indica-pip-status";
            statusTxt.style.cssText = "font-size:11px;font-weight:600;color:#4b5563;";
            brandWrap.append(dot, brandTxt, statusTxt);

            const focusBtn = doc.createElement("button");
            focusBtn.type = "button";
            focusBtn.textContent = "Open App";
            focusBtn.style.cssText = "border:1.5px solid #0a0e12;background:#f6f4ef;color:#0a0e12;border-radius:999px;padding:3px 9px;font-size:10.5px;font-weight:700;cursor:pointer;";
            focusBtn.onclick = () => {
                try {
                    window.focus();
                } catch {
                    // ignore
                }
            };
            topRow.append(brandWrap, focusBtn);

            const snippet = doc.createElement("div");
            snippet.id = "indica-pip-snippet";
            snippet.style.cssText = "font-size:12px;line-height:1.4;color:#1f2937;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:32px;";

            const btnRow = doc.createElement("div");
            btnRow.style.cssText = "display:flex;align-items:center;gap:8px;";

            const micBtn = doc.createElement("button");
            micBtn.id = "indica-pip-mic";
            micBtn.type = "button";
            micBtn.style.cssText = "border:none;background:#0b252a;color:#ffffff;border-radius:999px;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;";
            micBtn.onclick = () => handleToggleMute();

            const screenBtn = doc.createElement("button");
            screenBtn.id = "indica-pip-screen";
            screenBtn.type = "button";
            screenBtn.textContent = "Stop Screen";
            screenBtn.style.cssText = "border:1px solid #fecaca;background:#fdf2f2;color:#dc2626;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;";
            screenBtn.onclick = () => stopScreenShare();

            btnRow.append(micBtn, screenBtn);
            card.append(topRow, snippet, btnRow);
            doc.body.appendChild(card);

            pipWin.addEventListener("pagehide", () => {
                pipWindowRef.current = null;
                setIsPipOpen(false);
            });

            syncMiniHudDom();
        } catch (err) {
            console.warn("Mini HUD PiP notice:", err);
        }
    }, [isPipOpen, closeMiniHud, handleToggleMute, stopScreenShare, syncMiniHudDom]);

    if (!isOpen && !isClosing) return null;

    const activeLangCode = detectedLangCode || (selectedLanguage === "auto" ? "hi" : selectedLanguage);
    const activeVoiceLabel = selectedLanguage === "auto" && detectedLangCode
        ? `${languageByCode(detectedLangCode).nativeLabel} Voice`
        : `${activeAgent.nativeLanguage} Voice`;
    const activeStateLabel = state === "speaking"
        ? "Speaking"
        : state === "thinking"
        ? "Reasoning"
        : isMuted || state === "idle"
        ? "Paused"
        : "Listening";

    let heroSubtitle = selectedLanguage === "auto"
        ? "Speak naturally in any Indian language (22+ languages supported) or English — I'm ready."
        : `Speak now in ${activeAgent.language} (${activeAgent.nativeLanguage}) — I'm ready.`;

    if (state === "thinking") {
        if (activeLangCode === "bn") {
            heroSubtitle = cameraStatus === "active"
                ? "দৃশ্য ও তথ্য বিশ্লেষণ করা হচ্ছে... একটু অপেক্ষা করুন।"
                : "তথ্য খোঁজা ও উত্তর তৈরি হচ্ছে... একটু অপেক্ষা করুন।";
        } else if (activeLangCode === "hi") {
            heroSubtitle = cameraStatus === "active"
                ? "कैमरा और जानकारी देखी जा रही है... बस एक पल।"
                : "ब्राउज़ करके सटीक जवाब तैयार हो रहा है... बस एक पल।";
        } else {
            heroSubtitle = cameraStatus === "active"
                ? "Inspecting live vision & browsing details for you..."
                : "Browsing live sources & formulating your response...";
        }
    } else if (state === "speaking") {
        if (activeLangCode === "bn") {
            heroSubtitle = "থামাতে চাইলে বৃত্তে আলতো চাপুন বা কথা বলুন।";
        } else if (activeLangCode === "hi") {
            heroSubtitle = "रोकने के लिए गोले पर टैप करें या बोलना शुरू करें।";
        } else {
            heroSubtitle = "Tap the glowing orb anytime to interrupt or ask a follow-up.";
        }
    } else if (isMuted || state === "idle") {
        heroSubtitle = "Microphone is paused. Tap the orb or mic icon below to resume.";
    }

    const hasDialogueContent = conversationHistory.length > 0 || Boolean(currentUserText);
    const latestAssistantTurnIndex = conversationHistory.reduce(
        (lastIndex, turn, index) => turn.role === "assistant" ? index : lastIndex,
        -1
    );

    return (
        <div className={`indica-live-aesthetic-wrapper ${isClosing ? "is-closing" : "is-entering"}`}>
            {/* Single Smooth Seamless Warm White + Light Mud-Yellow Backdrop */}
            <div className="indica-live-ambient-backdrop" />

            {/* Full-Viewport Unclipped 120 FPS Particle Sphere & Spreading Circular Ripples */}
            <IndicaFullStageOrbCanvas
                state={state}
                isMuted={isMuted}
                isUserSpeaking={state === "listening" && (isHearingAudio || Boolean(currentUserText && currentUserText.trim()))}
                analyserRef={analyserRef}
                ttsAnalyserRef={ttsAnalyserRef}
                ttsWordPulseRef={ttsWordPulseRef}
                anchorRef={orbAnchorRef}
            />

            {/* TOP BAR */}
            <header className="indica-live-aesthetic-header">
                {/* Designer Wordmark */}
                <div
                    className="designer-brand-wordmark live-brand-pill"
                    onClick={onClose}
                    style={{ cursor: "pointer" }}
                    role="button"
                    tabIndex={0}
                    aria-label="Return / Close Live Assistant"
                >
                    <span className="wordmark-main">
                        Indic<span className="wordmark-highlight">a</span>
                    </span>
                    <span className="wordmark-badge">LIVE AI</span>
                </div>

                {/* Desktop Status Pill (Hidden on Mobile so never duplicated) */}
                <div className="indica-live-agent-pill desktop-only-pill" title={`Indica - ${activeAgent.language} Voice Companion`}>
                    <span className={`indica-agent-dot ${isMuted || state === "idle" ? "paused" : state === "thinking" ? "thinking" : ""}`} />
                    <span className="indica-agent-name">{activeStateLabel}</span>
                    <span className="indica-agent-sep">•</span>
                    <span className="indica-agent-lang">{activeVoiceLabel}</span>
                    {cameraStatus === "active" && (
                        <>
                            <span className="indica-agent-sep">•</span>
                            <span className="indica-vision-pill-tag">
                                <Eye size={11} />
                                <span>{cameraFacingMode === "environment" ? "Back Cam" : "Vision ON"}</span>
                            </span>
                        </>
                    )}
                    {screenShareStatus === "active" && (
                        <>
                            <span className="indica-agent-sep">•</span>
                            <span className="indica-vision-pill-tag is-screen">
                                <MonitorUp size={11} />
                                <span>Screen Live</span>
                            </span>
                        </>
                    )}
                    {(detectedMood || indicaHeart?.feeling) && (
                        <>
                            <span className="indica-agent-sep">•</span>
                            <span
                                className="indica-vision-pill-tag is-mood"
                                title={
                                    cameraWellnessSignal?.cue
                                        ? `${indicaHeart?.feeling || detectedMood} · Camera wellness: ${cameraWellnessSignal.level} (${cameraWellnessSignal.cue})`
                                        : indicaHeart?.innerThought || detectedMoodCue || `Heart: ${indicaHeart?.feeling || detectedMood}`
                                }
                            >
                                <Heart size={10} className="indica-heart-beat-icon" />
                                <span>
                                    {cameraWellnessSignal?.level === "fatigued" || cameraWellnessSignal?.level === "strained"
                                        ? `${indicaHeart?.feeling || "caring"} · soft voice`
                                        : indicaHeart?.feeling || detectedMood}
                                </span>
                            </span>
                        </>
                    )}
                    <span className="indica-agent-sep">•</span>
                    <button
                        type="button"
                        className={`indica-ambient-mode-pill ${ambientCompanionEnabled ? "is-on" : ""}`}
                        onClick={toggleAmbientCompanion}
                        title={
                            ambientCompanionEnabled
                                ? "Ambient Companion ON — gently checks in when quiet >45s (click to pause)"
                                : "Ambient Companion OFF — click to enable proactive >45s check-ins"
                        }
                    >
                        <Activity size={11} />
                        <span>{ambientCompanionEnabled ? "Ambient ON" : "Ambient OFF"}</span>
                    </button>
                    {resumedSessionNotice && (
                        <>
                            <span className="indica-agent-sep">•</span>
                            <span className="indica-reconnected-pill" title="Your live conversation was seamlessly preserved across page refresh">
                                Reconnected · Live
                            </span>
                        </>
                    )}
                    {pendingAppUpdate && (
                        <>
                            <span className="indica-agent-sep">•</span>
                            <button
                                type="button"
                                className="indica-update-sync-pill"
                                onClick={() => void handleApplyUpdateWithoutCutting()}
                                title="A new Indica update is live — click to refresh and automatically resume this exact conversation"
                            >
                                <RefreshCw size={11} />
                                <span>Update Ready · Sync Call</span>
                            </button>
                        </>
                    )}
                    <span className="indica-agent-sep">•</span>
                    {pcCompanionConnected ? (
                        <span
                            className="indica-pc-companion-pill is-online"
                            title="Indica PC Companion active on 127.0.0.1:4765 — voice commands can open apps & sites directly on your PC"
                        >
                            <Laptop size={11} />
                            <span>PC Link ON</span>
                        </span>
                    ) : (
                        <a
                            href="/api/pc-companion"
                            download="Indica-PC-Companion.bat"
                            className="indica-pc-companion-pill"
                            onClick={() => {
                                companionWatchArmedRef.current = true;
                                try {
                                    localStorage.setItem("indica_pc_companion_armed", "1");
                                } catch {
                                    // ignore
                                }
                            }}
                            title="Download & run once on Windows so Indica can open Chrome, YouTube, Instagram & Spotify directly on your PC"
                        >
                            <Laptop size={11} />
                            <span>Connect PC (.bat)</span>
                        </a>
                    )}
                </div>

                {/* Top-Right Controls */}
                <div className="indica-live-top-actions">
                    <div className="indica-live-lang-dropdown-anchor">
                        <button
                            type="button"
                            className="indica-live-aesthetic-lang-btn"
                            onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                            title="Choose Spoken Language"
                        >
                            <span>{languageByCode(selectedLanguage).nativeLabel || "Auto Detect"}</span>
                            <ChevronDown size={14} className={langDropdownOpen ? "rotate-180 transition-transform" : "transition-transform"} />
                        </button>

                        {langDropdownOpen && (
                            <div className="indica-live-aesthetic-lang-popover">
                                <button
                                    type="button"
                                    className={`indica-live-aesthetic-lang-item ${selectedLanguage === "auto" ? "active" : ""}`}
                                    onClick={() => handleSelectLanguage("auto")}
                                >
                                    <span>Auto Detect (Adaptive Tuning)</span>
                                    {selectedLanguage === "auto" && <Check size={14} />}
                                </button>
                                {languages.filter((l) => l.code !== "auto").map((l) => (
                                    <button
                                        key={l.code}
                                        type="button"
                                        className={`indica-live-aesthetic-lang-item ${selectedLanguage === l.code ? "active" : ""}`}
                                        onClick={() => handleSelectLanguage(l.code)}
                                    >
                                        <div className="flex items-center justify-between w-full pr-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-semibold text-slate-800">{l.nativeLabel}</span>
                                                <span className="text-xs text-slate-500">({l.label})</span>
                                            </div>
                                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                                {l.script}
                                            </span>
                                        </div>
                                        {selectedLanguage === l.code && <Check size={14} className="text-emerald-600 shrink-0 ml-1.5" />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="indica-live-aesthetic-close-btn"
                        title="Close Live Assistant"
                        aria-label="Close"
                    >
                        <X size={18} strokeWidth={2.2} />
                    </button>
                </div>
            </header>

            {/* CENTER STAGE (Centered initially, slides to Left Orb + Right Half Chat Box on big details) */}
            <main className={`indica-live-aesthetic-center ${isSplitStageActive && showTranscript ? "is-split-stage" : ""}`}>
                {/* Unified Non-Overlapping Media Dock (Camera Vision + Screen Share side-by-side) */}
                {((cameraStatus === "active" || cameraStatus === "requesting" || cameraStatus === "denied") || screenShareStatus === "active") && (
                    <div className={`indica-live-media-dock ${isSplitStageActive && showTranscript ? "is-split-media" : ""}`}>
                        {/* Live Camera Vision PiP Viewport (Draggable anywhere) */}
                        {(cameraStatus === "active" || cameraStatus === "requesting" || cameraStatus === "denied") && (
                            <div
                                ref={cameraPipRef}
                                className={`indica-live-camera-pip ${cameraExpanded ? "is-expanded" : ""} ${cameraStatus === "denied" ? "is-denied" : ""} ${cameraPos ? "is-floating-free" : ""} ${draggingId === "camera" ? "is-dragging" : ""}`}
                                style={cameraPos ? { left: `${cameraPos.x}px`, top: `${cameraPos.y}px` } : undefined}
                                onPointerDown={(e) => beginFloatingDrag(e, "camera", cameraPipRef.current, setCameraPos)}
                                title="Drag to move camera window anywhere"
                            >
                                {cameraStatus === "active" ? (
                                    <>
                                        <video
                                            ref={cameraVideoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className={`indica-live-camera-video ${cameraFacingMode === "user" ? "is-mirrored" : ""}`}
                                        />
                                        <div className="indica-live-camera-overlay-top">
                                            <span className="indica-cam-badge">
                                                <span className="indica-cam-live-dot" />
                                                <span>{cameraFacingMode === "environment" ? "BACK" : "FRONT"}</span>
                                            </span>
                                            <div className="indica-cam-actions">
                                                <button
                                                    type="button"
                                                    className="indica-cam-mini-btn"
                                                    onClick={handleFlipCamera}
                                                    title={cameraFacingMode === "user" ? "Switch to Back Camera" : "Switch to Front Camera"}
                                                    aria-label="Switch Front or Back Camera"
                                                >
                                                    <SwitchCamera size={13} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="indica-cam-mini-btn"
                                                    onClick={() => setCameraExpanded((prev) => !prev)}
                                                    title={cameraExpanded ? "Shrink camera preview" : "Expand camera preview"}
                                                    aria-label={cameraExpanded ? "Shrink camera preview" : "Expand camera preview"}
                                                >
                                                    {cameraExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="indica-cam-mini-btn"
                                                    onClick={handleToggleCamera}
                                                    title="Turn off camera"
                                                    aria-label="Turn off camera"
                                                >
                                                    <X size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                ) : cameraStatus === "requesting" ? (
                                    <div className="indica-live-camera-placeholder">
                                        <Eye size={18} />
                                        <span>Starting Camera Vision...</span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="indica-live-camera-placeholder is-retry"
                                        onClick={handleToggleCamera}
                                        title="Allow camera permission in browser settings and click to retry"
                                    >
                                        <VideoOff size={16} />
                                        <span>Allow Camera Vision</span>
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Live Screen Share PiP Viewport (Code & UI Debugging, draggable anywhere) */}
                        {screenShareStatus === "active" && (
                            <div
                                ref={screenPipRef}
                                className={`indica-live-screen-pip ${screenExpanded ? "is-expanded" : ""} ${screenPos ? "is-floating-free" : ""} ${draggingId === "screen" ? "is-dragging" : ""}`}
                                style={screenPos ? { left: `${screenPos.x}px`, top: `${screenPos.y}px` } : undefined}
                                onPointerDown={(e) => beginFloatingDrag(e, "screen", screenPipRef.current, setScreenPos)}
                                title="Drag to move screen share window anywhere"
                            >
                                <video
                                    ref={screenVideoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className="indica-live-camera-video is-screen-fit"
                                />
                                <div className="indica-live-camera-overlay-top">
                                    <span className="indica-cam-badge is-screen">
                                        <span className="indica-cam-live-dot" />
                                        <span>SCREEN</span>
                                    </span>
                                    <div className="indica-cam-actions">
                                        <button
                                            type="button"
                                            className="indica-cam-mini-btn"
                                            onClick={() => setScreenExpanded((prev) => !prev)}
                                            title={screenExpanded ? "Shrink screen preview" : "Expand screen preview"}
                                            aria-label={screenExpanded ? "Shrink screen preview" : "Expand screen preview"}
                                        >
                                            {screenExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                                        </button>
                                        <button
                                            type="button"
                                            className="indica-cam-mini-btn"
                                            onClick={stopScreenShare}
                                            title="Stop screen sharing"
                                            aria-label="Stop screen sharing"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <div className="indica-live-orb-stage-col">
                    <IndicaAcousticVisualizer
                        state={state}
                        isMuted={isMuted}
                        onOrbClick={handleOrbClick}
                        orbAnchorRef={orbAnchorRef}
                    />

                    {/* Mobile-only Status Badge (Never duplicates the desktop header pill!) */}
                    <div className="indica-live-center-status-badge mobile-only-pill">
                        <span className={`indica-agent-dot ${isMuted || state === "idle" ? "paused" : state === "thinking" ? "thinking" : ""}`} />
                        <span className="status-badge-lang">{activeVoiceLabel}</span>
                        <span className="status-badge-sep">•</span>
                        <span className="status-badge-state">{activeStateLabel}</span>
                    </div>

                    {/* TYPOGRAPHY HEADINGS */}
                    <div className="indica-live-text-stack">
                        <h2 className="indica-live-hero-title">
                            {state === "speaking" ? (
                                <>Indica is <span className="editorial-serif-italic">Speaking</span></>
                            ) : state === "thinking" ? (
                                <>Indica is <span className="editorial-serif-italic">Reasoning...</span></>
                            ) : isMuted || state === "idle" ? (
                                <>Microphone <span className="editorial-serif-italic">Paused</span></>
                            ) : (
                                <>Indica is <span className="editorial-serif-italic">Listening...</span></>
                            )}
                        </h2>
                        <p className="indica-live-hero-subtitle">{heroSubtitle}</p>
                        <AudioWaveformVisualizer
                            analyserRef={analyserRef}
                            ttsAnalyserRef={ttsAnalyserRef}
                            ttsWordPulseRef={ttsWordPulseRef}
                            state={state}
                            isMuted={isMuted}
                            isUserSpeaking={state === "listening" && (isHearingAudio || Boolean(currentUserText && currentUserText.trim()))}
                        />
                    </div>
                </div>

                {/* LIVE CONVERSATION STREAM IN POLISHED EDITORIAL GLASS CARD */}
                {showTranscript && (
                    <div className={`indica-live-dialogue-wrapper ${isSplitStageActive ? "is-split-panel" : ""}`}>
                        <div className="indica-live-dialogue-card">
                            {isSplitStageActive && (
                                <div className="indica-split-panel-header">
                                    <div className="indica-split-panel-title">
                                        <Sparkles size={13} />
                                        <span>{mainStageTopic || "Live Research & Conversation"}</span>
                                    </div>
                                    <button
                                        type="button"
                                        className="indica-split-collapse-btn"
                                        onClick={() => {
                                            isSplitStageRef.current = false;
                                            setIsSplitStageActive(false);
                                        }}
                                        title="Return to centered view"
                                    >
                                        Center View
                                    </button>
                                </div>
                            )}
                            <div ref={chatScrollRef} className="indica-live-dialogue-stream">
                                {!hasDialogueContent && state !== "thinking" ? (
                                    <div className="indica-dialogue-empty-hint">
                                        <Sparkles size={15} className="hint-icon" />
                                        <span>
                                            {userMemory?.userFirstName
                                                ? `Hi ${userMemory.userFirstName}! Speak naturally in any Indian language — Indica remembers you and replies with warmth.`
                                                : "Speak naturally in any Indian language. Indica listens, reasons, and replies with human warmth."}
                                        </span>
                                    </div>
                                ) : (
                                    <>
                                        {conversationHistory.map((turn, idx) => {
                                            const turnSources = Array.isArray(turn.sources) && turn.sources.length > 0
                                                ? turn.sources
                                                : (idx === latestAssistantTurnIndex ? liveSearchSources : []);
                                            const turnTrace = Array.isArray(turn.browseTrace) ? turn.browseTrace : [];
                                            const isTraceExpanded = Boolean(expandedTraceTurns[idx]);
                                            return (
                                                <React.Fragment key={`hist-${idx}`}>
                                                    <div className={`indica-dialogue-turn ${turn.role === "user" ? "turn-user" : "turn-assistant"}`}>
                                                        <div className="turn-header">
                                                            <span className="turn-author">
                                                                {turn.role === "user" ? "You" : "Indica"}
                                                            </span>
                                                            {turn.role === "assistant" && turn.usedVision && (
                                                                <span className="indica-turn-meta-tag">
                                                                    <Eye size={10} />
                                                                    <span>Vision</span>
                                                                </span>
                                                            )}
                                                            {turn.role === "assistant" && turn.usedScreenShare && (
                                                                <span className="indica-turn-meta-tag is-screen">
                                                                    <MonitorUp size={10} />
                                                                    <span>Screen</span>
                                                                </span>
                                                            )}
                                                            {turn.role === "assistant" && turn.recalledSessionsCount > 0 && (
                                                                <span className="indica-turn-meta-tag is-memory" title={`Recalled ${turn.recalledSessionsCount} past conversation(s)`}>
                                                                    <Brain size={10} />
                                                                    <span>Memory</span>
                                                                </span>
                                                            )}
                                                            {turn.role === "assistant" && turn.syncedContextCount > 0 && (
                                                                <span className="indica-turn-meta-tag is-sync" title="Linked git commits & cross-session milestones">
                                                                    <Sparkles size={10} />
                                                                    <span>Context Sync</span>
                                                                </span>
                                                            )}
                                                            {turn.role === "assistant" && turn.selfLearned && (
                                                                <span className="indica-turn-meta-tag is-learned" title={turn.selfLearned}>
                                                                    <Activity size={10} />
                                                                    <span>Self-Learned</span>
                                                                </span>
                                                            )}
                                                            {turn.role === "assistant" && turn.detectedEmotion && (
                                                                <span className="indica-turn-meta-tag is-mood" title={turn.emotionCue || turn.detectedEmotion}>
                                                                    <Heart size={10} />
                                                                    <span>{turn.detectedEmotion}</span>
                                                                </span>
                                                            )}
                                                            {turn.role === "assistant" && turn.browsedQuery && (
                                                                <span className="indica-turn-meta-tag is-browse" title={`Browsed: ${turn.browsedQuery}`}>
                                                                    <Globe size={10} />
                                                                    <span>Browsed</span>
                                                                </span>
                                                            )}
                                                        </div>

                                                        {turn.role === "assistant" && turnTrace.length > 0 && (
                                                            <div className="indica-trace-accordion">
                                                                <button
                                                                    type="button"
                                                                    className="indica-trace-toggle-btn"
                                                                    onClick={() => setExpandedTraceTurns((prev) => ({
                                                                        ...prev,
                                                                        [idx]: !prev[idx],
                                                                    }))}
                                                                >
                                                                    <Search size={11} />
                                                                    <span>
                                                                        {turn.browsedQuery
                                                                            ? `Browsed "${turn.browsedQuery}"${turnSources.length ? ` · ${turnSources.length} sites` : ""}`
                                                                            : `Activity (${turnTrace.length} steps)`}
                                                                    </span>
                                                                    <ChevronDown size={12} className={isTraceExpanded ? "rotate-180 transition-transform" : "transition-transform"} />
                                                                </button>

                                                                {isTraceExpanded && (
                                                                    <div className="indica-trace-drawer">
                                                                        <div className="indica-activity-steps">
                                                                            {turnTrace.map((step) => (
                                                                                <div key={step.id} className={`indica-activity-step is-${step.status}`}>
                                                                                    <span className="indica-step-icon">
                                                                                        <Check size={11} />
                                                                                    </span>
                                                                                    <div className="indica-step-copy">
                                                                                        <span>{step.label}</span>
                                                                                        {step.detail && <small>{step.detail}</small>}
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                        <BrowseSiteChips sources={turnSources} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}

                                                        <div className="turn-bubble">{turn.content}</div>
                                                        {turn.role === "assistant" && turn.browserAction?.url && (
                                                            <div className="indica-turn-action-row">
                                                                <a
                                                                    href={turn.browserAction.url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="indica-turn-action-chip"
                                                                >
                                                                    <Play size={11} />
                                                                    <span>{turn.browserAction.title || `Open ${turn.browserAction.siteName || "Link"}`}</span>
                                                                    <ExternalLink size={11} />
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {turn.role === "assistant" && (
                                                        <LiveRichAttachments
                                                            turn={{
                                                                ...turn,
                                                                sources: turnSources,
                                                            }}
                                                            onOpenLightbox={setLightboxImage}
                                                        />
                                                    )}
                                                    {turn.role === "assistant" && idx === latestAssistantTurnIndex && isLinkRequest && turnSources.length === 0 && (
                                                        <div className="indica-live-related-links" aria-label="Related links">
                                                            <div className="indica-live-related-links-title">Related links</div>
                                                            <p className="indica-live-related-links-empty">I couldn’t verify a matching link right now.</p>
                                                        </div>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}

                                        {/* Live streaming speech capture with instant Send button */}
                                        {state === "listening" && currentUserText && (
                                            <div className="indica-dialogue-turn turn-user is-active-turn">
                                                <div className="turn-header">
                                                    <span className="turn-author">You</span>
                                                    <span className="live-streaming-indicator">
                                                        <span className="streaming-dot" /> Speaking...
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="live-instant-send-btn"
                                                        onClick={handleSendPendingSpeechNow}
                                                        title="Send now"
                                                    >
                                                        <Send size={11} />
                                                        <span>Send</span>
                                                    </button>
                                                </div>
                                                <div className="turn-bubble">{currentUserText}</div>
                                            </div>
                                        )}

                                        {/* Live Gemini-style Reasoning & Browsing Activity Card */}
                                        {state === "thinking" && (
                                            <div className="indica-dialogue-turn turn-assistant is-active-turn">
                                                <div className="turn-header">
                                                    <span className="turn-author">Indica</span>
                                                    <span className="live-streaming-indicator">
                                                        <span className="streaming-dot" />
                                                        {liveBrowseQueryLabel ? "Browsing Web..." : "Thinking..."}
                                                    </span>
                                                </div>
                                                {liveBrowseSteps.length > 0 || liveBrowseSourcesPreview.length > 0 ? (
                                                    <div className="indica-live-activity-card">
                                                        <div className="indica-live-activity-head">
                                                            <Globe size={13} className="indica-activity-spin-globe" />
                                                            <span>
                                                                {liveBrowseQueryLabel
                                                                    ? `Researching: ${liveBrowseQueryLabel}`
                                                                    : "Working in background..."}
                                                            </span>
                                                        </div>
                                                        {liveBrowseSteps.length > 0 && (
                                                            <div className="indica-activity-steps">
                                                                {liveBrowseSteps.map((step) => (
                                                                    <div key={step.id} className={`indica-activity-step is-${step.status}`}>
                                                                        <span className="indica-step-icon">
                                                                            {step.status === "running" ? (
                                                                                <Loader2 size={11} className="spin" />
                                                                            ) : (
                                                                                <Check size={11} />
                                                                            )}
                                                                        </span>
                                                                        <div className="indica-step-copy">
                                                                            <span>{step.label}</span>
                                                                            {step.detail && <small>{step.detail}</small>}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                        {liveBrowseSourcesPreview.length > 0 && (
                                                            <div className="indica-live-browsing-sites">
                                                                <div className="indica-browsing-sites-label">
                                                                    Reading {liveBrowseSourcesPreview.length} live websites
                                                                </div>
                                                                <BrowseSiteChips sources={liveBrowseSourcesPreview} />
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="turn-bubble thinking-dots-bubble">
                                                        <span className="thinking-dot" />
                                                        <span className="thinking-dot" />
                                                        <span className="thinking-dot" />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Live Search Engine Grounding & Chat Workspace Integration */}
                        {liveSearchSources.length > 0 && (
                            <div className="indica-live-grounding-row">
                                <div className="indica-live-source-pill">
                                    <Globe size={13} />
                                    <span>Grounded with {liveSearchSources.length} Live Web Sources</span>
                                </div>
                                <button
                                    type="button"
                                    className="indica-live-workspace-jump-btn"
                                    onClick={() => onOpenInWorkspace && onOpenInWorkspace(lastSearchQuery || currentUserText, selectedLanguage)}
                                    title="Explore comprehensive multi-source citations and visual evidence in chat workspace"
                                >
                                    <span>Open in Chat Workspace</span>
                                    <ArrowUpRight size={13} />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* BOTTOM FLOATING CONTROLS DOCK */}
            <footer className="indica-live-aesthetic-footer">
                {pastedScreenFrame && (
                    <div className="indica-pasted-shot-chip" role="status">
                        <img src={pastedScreenFrame.dataUrl} alt="Pasted screenshot" />
                        <div className="indica-pasted-shot-copy">
                            <strong>Screenshot attached</strong>
                            <small>Speak your question now</small>
                        </div>
                        <button
                            type="button"
                            className="indica-pasted-shot-close"
                            onClick={() => setPastedScreenFrame(null)}
                            aria-label="Remove screenshot"
                        >
                            <X size={13} />
                        </button>
                    </div>
                )}

                <div className="indica-live-floating-dock">
                    <button
                        type="button"
                        className={`indica-live-dock-btn ${showTranscript ? "active" : ""}`}
                        onClick={() => setShowTranscript(!showTranscript)}
                        title={showTranscript ? "Hide live conversation" : "Show live conversation"}
                    >
                        <IndicaDockIcon name="transcript" active={showTranscript} size={20} />
                    </button>

                    <button
                        type="button"
                        className={`indica-live-dock-btn mic-action ${isMuted || state === "idle" ? "muted" : "active"}`}
                        onClick={handleToggleMute}
                        title={isMuted || state === "idle" ? "Resume microphone" : "Pause microphone"}
                    >
                        <IndicaDockIcon name="mic" active={!isMuted && state !== "idle"} muted={isMuted || state === "idle"} size={22} />
                    </button>

                    <button
                        type="button"
                        className={`indica-live-dock-btn ${cameraStatus === "active" ? "active" : ""}`}
                        onClick={handleToggleCamera}
                        title={cameraStatus === "active" ? "Turn off camera vision" : "Turn on camera vision"}
                        aria-label={cameraStatus === "active" ? "Turn off camera vision" : "Turn on camera vision"}
                    >
                        <IndicaDockIcon name="camera" active={cameraStatus === "active"} size={20} />
                    </button>

                    {(cameraStatus === "active" || hasMultipleCameras || isMobileLiveBrowser()) && (
                        <button
                            type="button"
                            className="indica-live-dock-btn"
                            onClick={handleFlipCamera}
                            title={cameraFacingMode === "user" ? "Switch to Back Camera" : "Switch to Front Camera"}
                            aria-label="Flip Front or Back Camera"
                        >
                            <IndicaDockIcon name="switchCamera" size={20} />
                        </button>
                    )}

                    <button
                        type="button"
                        className={`indica-live-dock-btn ${screenShareStatus === "active" ? "active is-screen-active" : ""}`}
                        onClick={handleToggleScreenShare}
                        title={
                            screenShareStatus === "unsupported"
                                ? "Screen sharing is not supported on this browser"
                                : screenShareStatus === "active"
                                ? "Stop screen sharing"
                                : "Share PC screen for live code & error debugging"
                        }
                        aria-label={screenShareStatus === "active" ? "Stop screen sharing" : "Share PC screen"}
                        disabled={screenShareStatus === "unsupported"}
                    >
                        <IndicaDockIcon name="screenShare" active={screenShareStatus === "active"} size={20} />
                    </button>

                    <button
                        type="button"
                        className={`indica-live-dock-btn ${pastedScreenFrame ? "active is-screen-active" : ""}`}
                        onClick={handlePasteScreenshotClick}
                        title={pastedScreenFrame ? "Remove pasted screenshot" : "Paste screenshot (Ctrl+V) with zero browser bar"}
                        aria-label="Paste screenshot from clipboard"
                    >
                        <IndicaDockIcon name="clipboardPaste" active={Boolean(pastedScreenFrame)} size={19} />
                    </button>

                    {pipSupported && (
                        <button
                            type="button"
                            className={`indica-live-dock-btn ${isPipOpen ? "active is-screen-active" : ""}`}
                            onClick={handleToggleMiniHud}
                            title={isPipOpen ? "Close floating Indica Mini HUD" : "Pop out floating Indica Mini HUD above other apps"}
                            aria-label="Toggle floating Indica Mini HUD"
                        >
                            <IndicaDockIcon name="miniHud" active={isPipOpen} size={19} />
                        </button>
                    )}

                    <button
                        type="button"
                        className="indica-live-dock-btn end-call"
                        onClick={async () => {
                            if (isEndingCallRef.current) return;
                            isEndingCallRef.current = true;
                            pendingEndCallRef.current = false;
                            clearLiveSessionSnapshot();
                            sessionTokenRef.current += 1;
                            stopAiSpeech();
                            stopVadCapture();
                            stopCameraStream();
                            stopScreenShare();
                            closeMiniHud();
                            setState("idle");
                            await playCallHangupSound();
                            (onReturnToChat || onClose)?.(liveSessionIdRef.current);
                        }}
                        title="End Live Conversation"
                    >
                        <IndicaDockIcon name="endCall" size={20} />
                    </button>
                </div>
            </footer>

            {activeMediaPlayer && (
                <section
                    ref={mediaPlayerRef}
                    className={`indica-live-media-player-card ${activeMediaPlayer.isMinimized ? "is-minimized" : ""} ${mediaPlayerPos ? "is-floating-free" : ""} ${draggingId === "media-player" ? "is-dragging" : ""}`}
                    style={mediaPlayerPos ? { left: `${mediaPlayerPos.x}px`, top: `${mediaPlayerPos.y}px` } : undefined}
                    onPointerDown={(e) => beginFloatingDrag(e, "media-player", mediaPlayerRef.current, setMediaPlayerPos)}
                    aria-label={activeMediaPlayer.title || "Indica Media & Browser Action"}
                >
                    <header className="indica-media-player-header is-drag-handle" title="Drag to move anywhere">
                        <div className="indica-media-player-title-wrap">
                            <span className={`indica-media-badge is-${activeMediaPlayer.siteKey || "web"}`}>
                                <Play size={10} />
                                <span>{activeMediaPlayer.siteName || "Action"}</span>
                            </span>
                            <strong title={activeMediaPlayer.title}>{activeMediaPlayer.title}</strong>
                        </div>
                        <div className="indica-media-player-actions">
                            {activeMediaPlayer.embedUrl && (
                                <button
                                    type="button"
                                    className="indica-cam-mini-btn"
                                    onClick={() => setActiveMediaPlayer((prev) => (prev ? { ...prev, isMinimized: !prev.isMinimized } : prev))}
                                    title={activeMediaPlayer.isMinimized ? "Expand player" : "Minimize player"}
                                    aria-label={activeMediaPlayer.isMinimized ? "Expand player" : "Minimize player"}
                                >
                                    {activeMediaPlayer.isMinimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
                                </button>
                            )}
                            <button
                                type="button"
                                className="indica-cam-mini-btn"
                                onClick={() => setActiveMediaPlayer(null)}
                                title="Close player"
                                aria-label="Close player"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    </header>

                    {!activeMediaPlayer.isMinimized && (
                        <div className="indica-media-player-body">
                            {activeMediaPlayer.embedUrl && activeMediaPlayer.embedActive ? (
                                <div className="indica-media-player-frame-wrap">
                                    <iframe
                                        ref={mediaIframeRef}
                                        key={activeMediaPlayer.id}
                                        src={buildClientSafeYouTubeEmbedUrl(activeMediaPlayer.embedUrl)}
                                        title={activeMediaPlayer.title || "Media Player"}
                                        className="indica-media-player-frame"
                                        sandbox="allow-scripts allow-same-origin allow-presentation allow-forms allow-popups allow-popups-to-escape-sandbox"
                                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                                        referrerPolicy="strict-origin-when-cross-origin"
                                    />
                                </div>
                            ) : (
                                <div className="indica-media-launch-status">
                                    <div className="indica-media-launch-copy">
                                        {activeMediaPlayer.launchedVia === "pc-companion" ? (
                                            <span>Opened directly on your Windows PC while Indica chat stays active.</span>
                                        ) : activeMediaPlayer.launchedVia === "browser-tab" ? (
                                            <span>Opened in a new browser tab while Indica keeps talking with you.</span>
                                        ) : (
                                            <span>Ready to open {activeMediaPlayer.siteName} (browser blocked background auto-popup).</span>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="indica-media-player-footer">
                                <a
                                    href={activeMediaPlayer.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="indica-media-footer-btn is-primary"
                                >
                                    <span>Open {activeMediaPlayer.siteName}</span>
                                    <ExternalLink size={12} />
                                </a>

                                {activeMediaPlayer.deepLinkUrl && (
                                    <a
                                        href={activeMediaPlayer.deepLinkUrl}
                                        className="indica-media-footer-btn"
                                    >
                                        <span>Open App</span>
                                        <ArrowUpRight size={12} />
                                    </a>
                                )}

                                {activeMediaPlayer.embedUrl && !activeMediaPlayer.embedActive && (
                                    <button
                                        type="button"
                                        className="indica-media-footer-btn"
                                        onClick={() => setActiveMediaPlayer((prev) => (prev ? { ...prev, embedActive: true } : prev))}
                                    >
                                        <Play size={11} />
                                        <span>Play Here</span>
                                    </button>
                                )}

                                {activeMediaPlayer.embedActive && isYouTubeEmbedUrl(activeMediaPlayer.embedUrl) && (
                                    <>
                                        <button
                                            type="button"
                                            className="indica-media-footer-btn"
                                            onClick={handleMediaPlayPause}
                                            title={mediaPaused ? "Resume video" : "Pause video"}
                                        >
                                            {mediaPaused ? <Play size={11} /> : <Pause size={11} />}
                                            <span>{mediaPaused ? "Resume" : "Pause"}</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="indica-media-footer-btn"
                                            onClick={handleMediaMuteToggle}
                                            title={mediaMuted ? "Unmute video" : "Mute video"}
                                        >
                                            {mediaMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
                                            <span>{mediaMuted ? "Unmute" : "Mute"}</span>
                                        </button>
                                        {(activeMediaPlayer.queue?.length > 1 || activeMediaPlayer.query) && (
                                            <button
                                                type="button"
                                                className="indica-media-footer-btn"
                                                onClick={() => void handleMediaNextTrack()}
                                                title="Play next match"
                                            >
                                                <SkipForward size={11} />
                                                <span>Next</span>
                                            </button>
                                        )}
                                    </>
                                )}

                                {!pcCompanionConnected && (
                                    <a
                                        href="/api/pc-companion"
                                        download="Indica-PC-Companion.bat"
                                        className="indica-media-footer-btn is-companion"
                                        onClick={() => {
                                            companionWatchArmedRef.current = true;
                                            try {
                                                localStorage.setItem("indica_pc_companion_armed", "1");
                                            } catch {
                                                // ignore
                                            }
                                        }}
                                        title="Download & run once on Windows to auto-open sites & Spotify without popup blocks"
                                    >
                                        <Laptop size={12} />
                                        <span>Auto-Open (.bat)</span>
                                    </a>
                                )}
                            </div>
                        </div>
                    )}
                </section>
            )}

            {topicPopups.length > 0 && (
                <div className="indica-live-popup-layer" aria-label="Separate topic detail windows">
                    {topicPopups.map((popup) => (
                        <section
                            key={popup.id}
                            className={`indica-topic-popup-card ${popup.isClosing ? "is-closing" : ""} ${popup.pos ? "is-floating-free" : ""} ${draggingId === popup.id ? "is-dragging" : ""}`}
                            style={{
                                zIndex: 140 + (popup.zOrder || 1),
                                "--popup-offset": popup.offsetStep || 0,
                                ...(popup.pos ? { left: `${popup.pos.x}px`, top: `${popup.pos.y}px`, transform: "none" } : {}),
                            }}
                            onMouseDown={() => focusTopicPopup(popup.id)}
                            onMouseEnter={() => {
                                if (popup.status === "done") pausePopupAutoClose(popup.id);
                            }}
                            onMouseLeave={() => {
                                if (popup.status === "done" && !popup.isClosing && draggingId !== popup.id) {
                                    schedulePopupAutoClose(popup.id, 6500);
                                }
                            }}
                            aria-label={popup.title || "Topic Details"}
                        >
                            <header
                                className="indica-topic-popup-header is-drag-handle"
                                onPointerDown={(e) => {
                                    focusTopicPopup(popup.id);
                                    if (popup.status === "done") pausePopupAutoClose(popup.id);
                                    const cardEl = e.currentTarget.closest(".indica-topic-popup-card");
                                    beginFloatingDrag(
                                        e,
                                        popup.id,
                                        cardEl,
                                        (nextPos) => {
                                            setTopicPopups((prev) =>
                                                prev.map((p) => (p.id === popup.id ? { ...p, pos: nextPos } : p))
                                            );
                                        },
                                        () => {
                                            if (popup.status === "done") {
                                                schedulePopupAutoClose(popup.id, 9000);
                                            }
                                        }
                                    );
                                }}
                                title="Drag to move popup anywhere"
                            >
                                <div className="indica-topic-popup-title-wrap">
                                    <span className="indica-topic-popup-dot" />
                                    <h3>{popup.title || "Topic Details"}</h3>
                                </div>
                                <button
                                    type="button"
                                    className="indica-topic-popup-close"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        closeTopicPopup(popup.id);
                                    }}
                                    title="Close popup"
                                    aria-label="Close popup"
                                >
                                    <X size={15} />
                                </button>
                            </header>

                            <div className="indica-topic-popup-body">
                                <div className="indica-topic-popup-question">
                                    <strong>You asked:</strong> {popup.userText}
                                </div>

                                {popup.status === "thinking" ? (
                                    <div className="indica-live-activity-card is-in-popup">
                                        <div className="indica-live-activity-head">
                                            <Globe size={13} className="indica-activity-spin-globe" />
                                            <span>
                                                {popup.browsedQuery
                                                    ? `Researching: ${popup.browsedQuery}`
                                                    : "Working in background..."}
                                            </span>
                                        </div>
                                        {Array.isArray(popup.browseSteps) && popup.browseSteps.length > 0 && (
                                            <div className="indica-activity-steps">
                                                {popup.browseSteps.map((step) => (
                                                    <div key={step.id} className={`indica-activity-step is-${step.status}`}>
                                                        <span className="indica-step-icon">
                                                            {step.status === "running" ? (
                                                                <Loader2 size={11} className="spin" />
                                                            ) : (
                                                                <Check size={11} />
                                                            )}
                                                        </span>
                                                        <div className="indica-step-copy">
                                                            <span>{step.label}</span>
                                                            {step.detail && <small>{step.detail}</small>}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        <BrowseSiteChips sources={popup.browseSourcesPreview} />
                                    </div>
                                ) : (
                                    <>
                                        {popup.reply && (
                                            <div className="indica-topic-popup-reply">{popup.reply}</div>
                                        )}
                                        <LiveRichAttachments
                                            turn={popup}
                                            onOpenLightbox={setLightboxImage}
                                        />
                                    </>
                                )}
                            </div>
                            {popup.status === "done" && popup.autoCloseMs > 0 && !popup.isClosing && (
                                <div
                                    key={`timer-${popup.id}-${popup.autoCloseMs}`}
                                    className="indica-topic-popup-timer-bar"
                                    style={{ animationDuration: `${popup.autoCloseMs}ms` }}
                                />
                            )}
                        </section>
                    ))}
                </div>
            )}

            {lightboxImage && (
                <div className="indica-live-lightbox" onClick={() => setLightboxImage(null)}>
                    <div className="indica-live-lightbox-card" onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            className="indica-live-lightbox-close"
                            onClick={() => setLightboxImage(null)}
                            aria-label="Close image preview"
                        >
                            <X size={16} />
                        </button>
                        <div className="indica-live-lightbox-media">
                            <img src={lightboxImage.url} alt={lightboxImage.alt || "Visual preview"} />
                        </div>
                        <div className="indica-live-lightbox-meta">
                            <div>
                                <strong>{lightboxImage.alt || "Verified Visual"}</strong>
                                {lightboxImage.attribution && <small>{lightboxImage.attribution}</small>}
                            </div>
                            {lightboxImage.sourceUrl && (
                                <a
                                    href={lightboxImage.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="indica-live-lightbox-link"
                                >
                                    <span>Source</span>
                                    <ExternalLink size={13} />
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
