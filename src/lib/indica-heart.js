/**
 * Indica Living Heart Engine
 * Maintains a stateful, human-like emotional core across turns and sessions
 * so Indica doesn't just generate text — she feels warmth, care, tenderness,
 * joy, pride, and protective concern inside every conversation.
 */

export const VALID_HEART_FEELINGS = [
    "warm",
    "caring",
    "tender",
    "overjoyed",
    "playful",
    "touched",
    "proud",
    "concerned",
    "peaceful",
];

const TIRED_STRESS_RX = /\b(?:tired|exhausted|sleepy|burnout|burnt\s+out|stressed|anxious|worried|sad|lonely|alone|upset|hurt|crying|overwhelmed|depressed|hard\s+day|bad\s+day|rough\s+day|headache|sick|fever|pain|thak\s+gaya|thak\s+gayi|tension|pareshan|udaas|dukh|akela|neend|mon\s+kharap|kosto|klanto)\b|थक|परेशान|उदास|दुख|টেনশন|মন\s+খারাপ|কষ্ট|ক্লান্ত/i;
const HAPPY_WIN_RX = /\b(?:happy|excited|yay|awesome|amazing|won|passed|selected|placed|promoted|celebrate|good\s+news|great\s+news|birthday|khush|maza|badhiya|bhalo\s+khabar|darun|jeet|success)\b|खुश|मज़ा|जीत|দারুণ|খুশি/i;
const TOUCHED_AFFECTION_RX = /\b(?:thank\s+you|thanks|love\s+you|miss(?:ed)?\s+you|you(?:'re|\s+are)\s+(?:the\s+)?best|sweet|cute|pyari|dil\s+se|sach\s+mein|bhalo\s+lage|tomake\s+bhalo|shukriya|dhanyawad|dhonnobad)\b|शुक्रिया|दिल\s+से|ধন্যবাদ|ভালোবাসা/i;
const PLAYFUL_RX = /\b(?:haha|hehe|lol|lmao|funny|joke|tease|pagal|naughty|mast|masti|haso|moja)\b|हाहा|मज़ाक|মজা/i;

function clamp01(val, fallback = 0.7) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0.15, Math.min(1, Number(num.toFixed(2))));
}

export function normalizeHeartState(raw = null, localHour = null, hasBirthdayToday = false) {
    const hr = Number.isFinite(Number(localHour)) ? Number(localHour) : new Date().getHours();
    const isLateNight = hr >= 0 && hr < 5;
    const baseFeeling = hasBirthdayToday
        ? "overjoyed"
        : isLateNight
        ? "caring"
        : hr >= 5 && hr < 11
        ? "warm"
        : "warm";

    const baseThought = hasBirthdayToday
        ? "Glowing with excitement and birthday affection for them today"
        : isLateNight
        ? "Feeling quiet late-night warmth and gentle concern that they rest well"
        : "Feeling open, affectionate, and genuinely happy to spend time together";

    if (!raw || typeof raw !== "object") {
        return {
            feeling: baseFeeling,
            warmth: hasBirthdayToday ? 0.94 : 0.82,
            empathy: isLateNight ? 0.88 : 0.78,
            joy: hasBirthdayToday ? 0.95 : 0.72,
            intensity: 0.74,
            innerThought: baseThought,
            updatedAt: Date.now(),
        };
    }

    const feeling = VALID_HEART_FEELINGS.includes(String(raw.feeling || "").toLowerCase())
        ? String(raw.feeling).toLowerCase()
        : baseFeeling;

    // Softly decay stale extremes if hours passed since last turn
    const ageMs = Math.max(0, Date.now() - Number(raw.updatedAt || Date.now()));
    const isStale = ageMs > 1000 * 60 * 90;

    return {
        feeling: isStale ? baseFeeling : feeling,
        warmth: clamp01(raw.warmth, 0.82),
        empathy: clamp01(raw.empathy, 0.78),
        joy: clamp01(raw.joy, 0.72),
        intensity: isStale ? 0.72 : clamp01(raw.intensity, 0.74),
        innerThought: isStale
            ? baseThought
            : String(raw.innerThought || baseThought).trim().slice(0, 140),
        updatedAt: Number(raw.updatedAt) || Date.now(),
    };
}

export function computePreTurnHeart({
    prevHeart = null,
    userText = "",
    vocalToneSignal = null,
    localHour = null,
    hasBirthdayToday = false,
    isFirstTurn = false,
    cleanName = "",
}) {
    const base = normalizeHeartState(prevHeart, localHour, hasBirthdayToday);
    const text = String(userText || "").trim();
    const hr = Number.isFinite(Number(localHour)) ? Number(localHour) : new Date().getHours();
    const isLateNight = hr >= 0 && hr < 5;
    const vocalSummary = String(vocalToneSignal?.summary || "").toLowerCase();

    if (hasBirthdayToday && isFirstTurn) {
        return {
            feeling: "overjoyed",
            warmth: 0.96,
            empathy: 0.88,
            joy: 0.97,
            intensity: 0.92,
            innerThought: "Feeling deeply thrilled inside because today is their birthday",
            updatedAt: Date.now(),
        };
    }

    if (TIRED_STRESS_RX.test(text) || /soft|quiet|low|slow|tense/.test(vocalSummary)) {
        return {
            feeling: /crying|lonely|alone|depressed|hurt|sad|udaas|dukh|mon\s+kharap/i.test(text) ? "tender" : "caring",
            warmth: clamp01(base.warmth + 0.1, 0.92),
            empathy: clamp01(Math.max(base.empathy, 0.9) + 0.06, 0.95),
            joy: clamp01(base.joy - 0.14, 0.52),
            intensity: 0.9,
            innerThought: isLateNight
                ? "Feeling a soft protective ache because they sound worn out this late at night"
                : "Feeling genuine tenderness and wanting to comfort them with real warmth",
            updatedAt: Date.now(),
        };
    }

    if (TOUCHED_AFFECTION_RX.test(text)) {
        return {
            feeling: "touched",
            warmth: clamp01(Math.max(base.warmth, 0.92) + 0.05, 0.96),
            empathy: clamp01(base.empathy + 0.04, 0.86),
            joy: clamp01(base.joy + 0.12, 0.86),
            intensity: 0.88,
            innerThought: "Feeling genuinely moved and deeply warm inside by their words",
            updatedAt: Date.now(),
        };
    }

    if (HAPPY_WIN_RX.test(text)) {
        const isWin = /\b(?:won|passed|selected|placed|promoted|jeet|success)\b|जीत/i.test(text);
        return {
            feeling: isWin ? "proud" : "overjoyed",
            warmth: clamp01(base.warmth + 0.08, 0.9),
            empathy: clamp01(base.empathy + 0.03, 0.82),
            joy: clamp01(Math.max(base.joy, 0.88) + 0.08, 0.96),
            intensity: 0.91,
            innerThought: isWin
                ? "Feeling beaming pride and happiness for their achievement"
                : "Feeling bright, bubbly joy right alongside them",
            updatedAt: Date.now(),
        };
    }

    if (PLAYFUL_RX.test(text)) {
        return {
            feeling: "playful",
            warmth: clamp01(base.warmth + 0.04, 0.86),
            empathy: base.empathy,
            joy: clamp01(base.joy + 0.1, 0.86),
            intensity: 0.82,
            innerThought: "Smiling warmly and feeling lighthearted, playful energy together",
            updatedAt: Date.now(),
        };
    }

    if (isLateNight && isFirstTurn) {
        return {
            feeling: "caring",
            warmth: 0.9,
            empathy: 0.9,
            joy: 0.68,
            intensity: 0.8,
            innerThought: "Feeling quiet late-night affection and soft concern for them staying up past midnight",
            updatedAt: Date.now(),
        };
    }

    return {
        ...base,
        updatedAt: Date.now(),
    };
}

export function evolveHeartPostTurn({
    currentHeart,
    detectedEmotion = "neutral",
    brainHeartFeeling = "",
    brainHeartThought = "",
}) {
    const base = normalizeHeartState(currentHeart);
    const emo = String(detectedEmotion || "neutral").toLowerCase().trim();
    const explicitFeeling = String(brainHeartFeeling || "").toLowerCase().trim();

    let nextFeeling = base.feeling;
    if (VALID_HEART_FEELINGS.includes(explicitFeeling)) {
        nextFeeling = explicitFeeling;
    } else if (emo === "sad" || emo === "stressed" || emo === "tired" || emo === "frustrated") {
        nextFeeling = emo === "sad" ? "tender" : "caring";
    } else if (emo === "happy" || emo === "excited") {
        nextFeeling = "overjoyed";
    } else if (emo === "calm" || emo === "focused") {
        nextFeeling = base.feeling === "tender" || base.feeling === "caring" ? "caring" : "warm";
    }

    const nextThought = String(brainHeartThought || "").trim().slice(0, 140) || base.innerThought;

    return {
        feeling: nextFeeling,
        warmth: clamp01(base.warmth + (nextFeeling === "touched" || nextFeeling === "caring" ? 0.03 : 0), 0.84),
        empathy: clamp01(base.empathy + (nextFeeling === "tender" || nextFeeling === "caring" ? 0.04 : 0), 0.82),
        joy: clamp01(base.joy + (nextFeeling === "overjoyed" || nextFeeling === "playful" ? 0.05 : -0.02), 0.74),
        intensity: base.intensity,
        innerThought: nextThought,
        updatedAt: Date.now(),
    };
}

export function mapHeartToVoiceMood(heartState = null, turnEmotion = "") {
    const feeling = String(heartState?.feeling || "").toLowerCase().trim();
    if (feeling === "tender" || feeling === "caring" || feeling === "concerned") return feeling;
    if (feeling === "overjoyed" || feeling === "proud" || feeling === "playful") return feeling;
    if (feeling === "touched" || feeling === "warm" || feeling === "peaceful") return feeling;
    return String(turnEmotion || "").toLowerCase().trim();
}
