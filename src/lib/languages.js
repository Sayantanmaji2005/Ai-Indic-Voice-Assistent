export const languages = [
    { code: "auto", speechCode: "auto", label: "Auto Detect", nativeLabel: "✨ Auto Detect", region: "all", script: "Universal AI Detection", speakers: "All 1.4B+ Voices" },
    { code: "hi", speechCode: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी", region: "popular", script: "Devanagari", speakers: "600M+ Speakers" },
    { code: "bn", speechCode: "bn-IN", label: "Bengali", nativeLabel: "বাংলা", region: "popular", script: "Bengali", speakers: "300M+ Speakers" },
    { code: "te", speechCode: "te-IN", label: "Telugu", nativeLabel: "తెలుగు", region: "popular", script: "Telugu", speakers: "95M+ Speakers" },
    { code: "mr", speechCode: "mr-IN", label: "Marathi", nativeLabel: "मराठी", region: "popular", script: "Devanagari", speakers: "90M+ Speakers" },
    { code: "ta", speechCode: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்", region: "popular", script: "Tamil", speakers: "85M+ Speakers" },
    { code: "gu", speechCode: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી", region: "popular", script: "Gujarati", speakers: "60M+ Speakers" },
    { code: "kn", speechCode: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ", region: "popular", script: "Kannada", speakers: "50M+ Speakers" },
    { code: "ml", speechCode: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം", region: "popular", script: "Malayalam", speakers: "38M+ Speakers" },
    { code: "pa", speechCode: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ", region: "popular", script: "Gurmukhi", speakers: "35M+ Speakers" },
    { code: "or", speechCode: "or-IN", label: "Odia", nativeLabel: "ଓଡ଼ିଆ", region: "east", script: "Odia", speakers: "40M+ Speakers" },
    { code: "as", speechCode: "as-IN", label: "Assamese", nativeLabel: "অসমীয়া", region: "east", script: "Bengali-Assamese", speakers: "25M+ Speakers" },
    { code: "ur", speechCode: "ur-IN", label: "Urdu", nativeLabel: "اردو", region: "north", script: "Perso-Arabic", speakers: "70M+ Speakers", direction: "rtl" },
    { code: "sa", speechCode: "sa-IN", label: "Sanskrit", nativeLabel: "संस्कृतम्", region: "north", script: "Devanagari", speakers: "Classical" },
    { code: "bho", speechCode: "hi-IN", label: "Bhojpuri", nativeLabel: "भोजपुरी", region: "north", script: "Devanagari", speakers: "55M+ Speakers" },
    { code: "mai", speechCode: "hi-IN", label: "Maithili", nativeLabel: "मैथिली", region: "north", script: "Devanagari", speakers: "35M+ Speakers" },
    { code: "ks", speechCode: "ks-IN", label: "Kashmiri", nativeLabel: "कॉशुर / کٲشُر", region: "north", script: "Perso-Arabic", speakers: "7M+ Speakers", direction: "rtl" },
    { code: "ne", speechCode: "ne-NP", label: "Nepali", nativeLabel: "नेपाली", region: "north", script: "Devanagari", speakers: "16M+ Speakers" },
    { code: "kok", speechCode: "kok-IN", label: "Konkani", nativeLabel: "कोंकणी", region: "west", script: "Devanagari", speakers: "8M+ Speakers" },
    { code: "sd", speechCode: "sd-IN", label: "Sindhi", nativeLabel: "سنڌي / सिंधी", region: "west", script: "Perso-Arabic", speakers: "3M+ Speakers", direction: "rtl" },
    { code: "doi", speechCode: "hi-IN", label: "Dogri", nativeLabel: "डोगरी", region: "north", script: "Devanagari", speakers: "4M+ Speakers" },
    { code: "sat", speechCode: "hi-IN", label: "Santali", nativeLabel: "ᱥᱟᱱᱛᱟᱲᱤ", region: "east", script: "Ol Chiki", speakers: "7M+ Speakers" },
    { code: "mni", speechCode: "bn-IN", label: "Manipuri (Meitei)", nativeLabel: "মৈতৈলোন্", region: "east", script: "Meetei Mayek", speakers: "2M+ Speakers" },
    { code: "brx", speechCode: "hi-IN", label: "Bodo", nativeLabel: "बड़ो", region: "east", script: "Devanagari", speakers: "1.5M+ Speakers" },
    { code: "en", speechCode: "en-IN", label: "English", nativeLabel: "English", region: "popular", script: "Latin (Indian Accents)", speakers: "Global / Pan-India" },
];
const scriptMatchers = [
    { pattern: /\p{Script=Devanagari}/u, defaultLang: "hi", compatible: ["hi", "mr", "sa", "bho", "mai", "ne", "kok", "doi", "brx"] },
    { pattern: /\p{Script=Bengali}/u, defaultLang: "bn", compatible: ["bn", "as", "mni"] },
    { pattern: /\p{Script=Telugu}/u, defaultLang: "te", compatible: ["te"] },
    { pattern: /\p{Script=Tamil}/u, defaultLang: "ta", compatible: ["ta"] },
    { pattern: /\p{Script=Gujarati}/u, defaultLang: "gu", compatible: ["gu"] },
    { pattern: /\p{Script=Kannada}/u, defaultLang: "kn", compatible: ["kn"] },
    { pattern: /\p{Script=Malayalam}/u, defaultLang: "ml", compatible: ["ml"] },
    { pattern: /\p{Script=Gurmukhi}/u, defaultLang: "pa", compatible: ["pa"] },
    { pattern: /\p{Script=Oriya}/u, defaultLang: "or", compatible: ["or"] },
    { pattern: /\p{Script=Arabic}/u, defaultLang: "ur", compatible: ["ur", "ks", "sd"] },
    { pattern: /\p{Script=Ol_Chiki}/u, defaultLang: "sat", compatible: ["sat"] },
    { pattern: /\p{Script=Meetei_Mayek}/u, defaultLang: "mni", compatible: ["mni"] },
];
export const SUPPORTED_LIVE_LANGUAGE_CODES = [
    "hi", "bn", "te", "mr", "ta", "gu", "kn", "ml", "pa", "or", "as", "ur", "en",
    "sa", "bho", "mai", "ks", "ne", "kok", "sd", "doi", "sat", "mni", "brx",
];

// Helper to detect Bengali speech phonetics transcribed into Devanagari script by Whisper
export function isBengaliPhoneticsInDevanagari(text) {
    const bengaliDevanagariMarkers = [
        "भारतर", "परधामंत्रीर", "प्रधानमंत्रीर", "कोलकातार", "देशर", "आमार", "तोमार", "तार", "सबार", "बांगलार", "राज्यर",
        "नाम की", "की नाम", "की आछे", "की हवे", "की होबे", "की कोरे", "की भावे", "कीभावे", "की कोर्छो", "की कोरछो", "की कोरते",
        "कतो", "कोतो", "केमोन", "कोथाय", "कोनटा", "केनो", "बर्तमान", "खबोर", "खोबोर", "आबहावा", "आबाहावा", "किछु", "एखन",
        "आछे", "आछेन", "होबे", "हवे", "कोरेछे", "कोरेछेन", "कोरछे", "कोरते", "कोरबो", "आमाके", "तोमाके", "काछे", "थाके",
        "बोलो", "बोलुन", "बोलछे", "बोलते", "जानी", "जानते", "जाबो", "नेई", "नाई", "भाबछी", "पाब", "पारबो",
        "गॉल्पो", "गोल्पो", "भालो", "एकटा", "दूटो", "कोतो गुली", "कतो गुली", "स्टेट आछे", "राज्य आछे", "टाका", "टका", "दाम कतो", "दाम कोतो",
        "केमन आछो", "केमोन आछेन", "खूब भालो", "आमि", "तुमि", "आपनि", "अपनि", "शोना", "बोलछी",
    ];
    return bengaliDevanagariMarkers.some((w) => text.includes(w));
}

// Helper to detect Marathi words in Devanagari
export function isMarathiPhoneticsInDevanagari(text) {
    const marathiMarkers = [
        "आहे", "आहेत", "नाही", "काय", "झाला", "केला", "होता", "कसा", "कशी", "कुठे", "कधी",
        "सांगा", "माहिती", "तुम्ही", "आम्ही", "मला", "तुला", "आपण", "म्हणजे", "बरोबर", "नक्कीच",
        "कसं", "होतं", "केलं", "येतो", "जातो", "मदत",
    ];
    return marathiMarkers.some((w) => text.includes(w));
}

// Helper to detect Bhojpuri markers in Devanagari
export function isBhojpuriPhoneticsInDevanagari(text) {
    const bhojpuriMarkers = ["बाटे", "बाड़न", "रउआ", "का हाल बा", "कइसन बानी", "हमरा", "तोहरा", "काहें", "बोलल", "जाएब"];
    return bhojpuriMarkers.some((w) => text.includes(w));
}

// Weighted Romanized Indic vocabulary scorer:
// High weight (3-4) = strongly unique to one Indic language
// Medium weight (2)  = clear conversational signal
// Shared tokens across languages only nudge when reinforced by siblings
const ROMANIZED_LANGUAGE_RULES = {
    bn: [
        { weight: 4, regex: /\b(?:kemon|achhen|achho|achis|dhonnobad|nomoshkar|namaskar|shunun|shuncho|shunchen|shunte|pachho|paccho|pachhen|bhalobashi|korchi|bolchi|jachhi|kothay|kokhon|keno|bortoman|prodhan\s*montri|abishkar|kolkatai|kolkatate|golpo|bujhlen|bujhecho|parbo|kichu|ebong|kintu|shotti|bhalo\s+achi|ki\s+obostha|tomake|amake|apnake)\b/gi },
        { weight: 3, regex: /\b(?:amader|tomar|amar|apnar|apni|tumi|amra|korun|korte|koro|hobe|holo|kore|koreche|bhalo|khobor|songe|chai|dekho|shobai|sobai|ekta|duto|ekhon|ney|nei|jante|ashun|shubho|shuvo|baje|shundor|ajke|ajker|somoy|dada|didi|bhaia|ki\s+naam|naam\s+ki)\b/gi },
        { weight: 1, regex: /\b(?:ache|achen|eta|sheta|eto|noy|bolo|bolun|bhai|jani|thake|koto|ami|aami)\b/gi },
    ],
    hi: [
        { weight: 4, regex: /\b(?:kaise\s+ho|kaise\s+hain|kya\s+haal|sun\s+rahe|sun\s+rahi|bataiye|batao\s+na|samjhao|samjha\s+do|yaad\s+rakhna|yaad\s+dilana|kijiye|dhanyawad|namaste|namashkar|shukriya|chahiye|mausam|taaza\s+khabar|aaj\s+ka|kal\s+ka|tumhara\s+naam|aapka\s+naam|aap\s+kaun|tum\s+kaun)\b/gi },
        { weight: 3, regex: /\b(?:kya|kaise|kaun|kab|kahan|kyu|kyun|batao|hain|hota|hoti|hoga|hogi|aap|aapka|aapko|mera|meri|mere|hamara|humko|karna|karo|karke|kardo|kar\s+do|sunao|khabar|sakta|sakti|sakte|nahi|nahin|raha|rahi|rahe|kahani|batayein|theek|badhiya|accha|achha|bilkul|zaroor|bhaiya|hindi\s+mein|samajh)\b/gi },
        { weight: 1, regex: /\b(?:hai|hum|mein|me|se|ko|ka|ki|ke|yeh|woh|bhai|yaar|aur|abhi|phir|thik)\b/gi },
    ],
    mr: [
        { weight: 4, regex: /\b(?:kasa\s+aahes|kashi\s+aahes|kase\s+aahat|kuthe|kadhi|saanga|sangaa|aahe|ahet|nako|jhala|mahiti|aamhi|tumhi|mala|tula|nakki|marathi\s+madhe)\b/gi },
        { weight: 2, regex: /\b(?:kasa|kashi|kela|hota|hoti|kara|dhanyavad|kiti|aaj|pan|mhanje|barobar)\b/gi },
    ],
    ta: [
        { weight: 4, regex: /\b(?:eppadi|epdi|sollunga|pannunga|irukku|irukkanga|vanakkam|nandri|neenga|theriyuma|parunga|inniku|nalaiki|venum|illai|pesunga|tamil\s+la)\b/gi },
        { weight: 2, regex: /\b(?:enga|eppo|yen|naan|enna|yaar|chennai|sollu|solla|seri|romba)\b/gi },
    ],
    te: [
        { weight: 4, regex: /\b(?:bavunnara|cheppandi|cheyandi|dhanyavadalu|namaskaram|ekkada|eppudu|enduku|unnaru|unnara|chudandi|telugu\s+lo|cheppu)\b/gi },
        { weight: 2, regex: /\b(?:ela|undi|enti|evaru|meeru|nenu|ippudu|roju|epudu|ledu|avunu|hyderabad)\b/gi },
    ],
    gu: [
        { weight: 4, regex: /\b(?:kem\s+cho|majama|chhe|nathi|aabhar|tame|kyare|ketla|kevu|gujarati\s+ma)\b/gi },
        { weight: 2, regex: /\b(?:kem|kaho|shu|kon|ame|karo|aaje|mane|su|gujarat)\b/gi },
    ],
    kn: [
        { weight: 4, regex: /\b(?:hegidira|yaavaga|neevu|naanu|dhanyavada|namaskara|maadi|idare|bengaluru|kannada\s+dalli)\b/gi },
        { weight: 2, regex: /\b(?:hege|yelli|yaake|heli|ide|illa|enu|yaaru|nodi|ivattu|gotta|howdu)\b/gi },
    ],
    ml: [
        { weight: 4, regex: /\b(?:engane|enthukondu|parayoo|cheyyoo|undallo|ningal|njan|nanni|ariyaamo|malayalathil)\b/gi },
        { weight: 2, regex: /\b(?:evide|eppol|undu|illa|entha|aara|namaskaram|innu|nale|engotta|sheri)\b/gi },
    ],
    pa: [
        { weight: 4, regex: /\b(?:kivein|kiddan|kidaan|sat\s*sri\s*akal|tussi|tuhanu|dhanwad|punjabi\s+vich)\b/gi },
        { weight: 2, regex: /\b(?:kithe|kadon|dasso|punjab|haal|changga|paaji|veer)\b/gi },
    ],
    or: [
        { weight: 4, regex: /\b(?:kemiti|kouthi|ketebele|kahinki|kuhantu|karantu|achhi|achhanti|apana|dhanyabad)\b/gi },
        { weight: 2, regex: /\b(?:kana|kie|odisha|bhala|odia)\b/gi },
    ],
    ur: [
        { weight: 4, regex: /\b(?:adaab|assalam|walekum|janab|farmayiye|shukriya|maloom|urdu\s+mein)\b/gi },
        { weight: 2, regex: /\b(?:kahiye|bataiye|kijiye|huzoor|mohabbat|baat)\b/gi },
    ],
    as: [
        { weight: 4, regex: /\b(?:kene|ketiya|apuni|moi|dhonyobad|nohoy|asomiya|assamese)\b/gi },
        { weight: 2, regex: /\b(?:kot|kio|kora|ase|hobo|asom|bhal)\b/gi },
    ],
    bho: [
        { weight: 4, regex: /\b(?:kaisan\s+bani|ka\s+haal\s+ba|raua|hamra|tohra|kahe|bhojpuri\s+mein)\b/gi },
        { weight: 2, regex: /\b(?:bani|baate|jaaeb|hamni)\b/gi },
    ],
    ne: [
        { weight: 4, regex: /\b(?:kasto\s+chha|tapai|tapaiko|sanchai|dhanyabad|nepali\s+ma|chhaina)\b/gi },
        { weight: 2, regex: /\b(?:kasto|chha|chhu|hoina|tapai|mero|timro)\b/gi },
    ],
    mai: [
        { weight: 4, regex: /\b(?:maithili\s+mein|aahan|kahan\s+chhi|kehen\s+chhi|hamar|tohar)\b/gi },
        { weight: 2, regex: /\b(?:chhi|achhi|kahlak)\b/gi },
    ],
    kok: [
        { weight: 4, regex: /\b(?:konkani|koso\s+asa|mhaka|tuka|dev\s+borem\s+korum)\b/gi },
        { weight: 2, regex: /\b(?:asa|kitem|mhaka)\b/gi },
    ],
    sa: [
        { weight: 4, regex: /\b(?:sanskrit|katham\s+asti|bhavatah|namaskarah|dhanyavadah|shubham)\b/gi },
        { weight: 2, regex: /\b(?:asti|bhavati|tvam|aham|katham)\b/gi },
    ],
};

const ENGLISH_STRONG_INDICATORS = /\b(?:what|where|when|why|how|which|who|whose|whom|please|could|would|should|can\s+you|tell\s+me|show\s+me|explain|describe|calculate|summarize|rewrite|remember|earlier|mistake|weather|temperature|forecast|morning|evening|tonight|tomorrow|yesterday|because|between|through|without|about|something|anything|everything|question|answer|english|assistant|conversation|understand|thanks|thank\s+you|hello|actually|sorry|correct|update|improve)\b/gi;

// Direct voice command language-switch detection (e.g. "Hindi mein baat karo", "speak in Bengali", "talk to me in Marathi")
export function detectExplicitLanguageSwitch(query) {
    if (!query || typeof query !== "string") return null;
    const text = query.trim();
    const switchVerb = /(?:speak|talk|reply|answer|write|switch|change|convert|translate|bol|bolo|bolun|boliye|baat\s*karo|baat\s*kijiye|kotha\s*bolo|kotha\s*bolun|likho|likhun|samjhao|pesunga|cheppandi|saanga|बात\s*करो|बात\s*कीजिए|बोलो|बोलिए|লিখুন|বলুন|বোলো|কথা\s*বল|কথা\s*বলুন|सांगा|बोला)/i;
    if (!switchVerb.test(text)) return null;

    const languageMentions = [
        { code: "bn", regex: /\b(?:bengali|bangla)\b|বাংলা/i },
        { code: "hi", regex: /\b(?:hindi|hinglish)\b|हिन्दी|हिंदी/i },
        { code: "mr", regex: /\b(?:marathi)\b|मराठी/i },
        { code: "ta", regex: /\b(?:tamil)\b|தமிழ்/i },
        { code: "te", regex: /\b(?:telugu)\b|తెలుగు/i },
        { code: "gu", regex: /\b(?:gujarati)\b|ગુજરાતી/i },
        { code: "kn", regex: /\b(?:kannada)\b|ಕನ್ನಡ/i },
        { code: "ml", regex: /\b(?:malayalam)\b|മലയാളം/i },
        { code: "pa", regex: /\b(?:punjabi)\b|ਪੰਜਾਬੀ/i },
        { code: "or", regex: /\b(?:odia|oriya)\b|ଓଡ଼ିଆ/i },
        { code: "ur", regex: /\b(?:urdu)\b|اردو/i },
        { code: "as", regex: /\b(?:assamese)\b|অসমীয়া/i },
        { code: "bho", regex: /\b(?:bhojpuri)\b|भोजपुरी/i },
        { code: "mai", regex: /\b(?:maithili)\b|मैथिली/i },
        { code: "ne", regex: /\b(?:nepali)\b|नेपाली/i },
        { code: "sa", regex: /\b(?:sanskrit|sanskritam)\b|संस्कृत/i },
        { code: "kok", regex: /\b(?:konkani)\b|कोंकणी/i },
        { code: "ks", regex: /\b(?:kashmiri|koshur)\b|कॉशुर|کٲشُر/i },
        { code: "sd", regex: /\b(?:sindhi)\b|सिंधी|سنڌي/i },
        { code: "doi", regex: /\b(?:dogri)\b|डोगरी/i },
        { code: "sat", regex: /\b(?:santali|santhali)\b|ᱥᱟᱱᱛᱟᱲᱤ|संताली/i },
        { code: "mni", regex: /\b(?:manipuri|meitei|meetei)\b|মৈতৈলোন্|ꯃꯩꯇꯩꯂꯣꯟ/i },
        { code: "brx", regex: /\b(?:bodo)\b|बड़ो|बोड़ो/i },
        { code: "en", regex: /\b(?:english|angrezi|ingreji)\b|अंग्रेजी|ইংরেজি/i },
    ];
    for (const entry of languageMentions) {
        if (entry.regex.test(text)) {
            return entry.code;
        }
    }
    return null;
}

// Normalizes raw ASR transcripts: repairs common wake-word/assistant name mishearings,
// mic echo stutters, and spacing glitches without altering the user's meaning.
export function cleanVoiceTranscript(raw) {
    if (!raw || typeof raw !== "string") return "";
    let text = raw.replace(/\s+/g, " ").trim();
    if (!text) return "";

    // Fix common Indian/English ASR mishearings of "Indica" when greeting or addressing
    text = text
        .replace(/\b(hey|hi|hello|hay|ok|okay|dear|sun|suno|shuno|arey|good\s+(?:morning|afternoon|evening|night))\s+(?:in\s*dika|indika|indiga|endika|endiga|handika|in\s+the\s+car|indigo|indica\s+ai)\b/gi, (_, greet) => `${greet} Indica`)
        .replace(/\b(?:indika|indiga|endika|endiga|handika|in\s*deca)\b/gi, "Indica")
        .replace(/\bइंडिका\s+को\b/g, "इंडिका को");

    // Collapse unintentional immediate word echo stutters from choppy mics ("hello hello", "kya kya")
    // while keeping intentional reduplications like "jaldi jaldi", "dheere dheere", "aaste aaste"
    const INTENTIONAL_REPEAT = /^(?:jaldi|dheere|dhire|aaste|aste|chup|thoda|bhalo|bada|chhota|alag|baar|bar|very|so|really|haan|ha)$/i;
    text = text.replace(/\b([a-zA-Z]{2,})\s+\1\b/gi, (full, word) => (INTENTIONAL_REPEAT.test(word) ? full : word));

    return text.replace(/\s+/g, " ").trim();
}

export function analyzeLanguageSignals(query, preferred = "auto", fallbackLang = "en") {
    if (!query || typeof query !== "string") {
        const resolved = preferred === "auto" ? (fallbackLang || "en") : preferred;
        return { language: resolved, confidence: 0.5, method: "empty-fallback" };
    }

    const text = cleanVoiceTranscript(query);
    if (!text) {
        const resolved = preferred === "auto" ? (fallbackLang || "en") : preferred;
        return { language: resolved, confidence: 0.5, method: "empty-fallback" };
    }

    // 0. If user explicitly asks to switch conversation language, respect that immediately
    if (preferred === "auto") {
        const explicitSwitch = detectExplicitLanguageSwitch(text);
        if (explicitSwitch) {
            return { language: explicitSwitch, confidence: 0.98, method: "explicit-command" };
        }
    }

    // 1. Script-based Unicode detection (Bengali/Assamese, Devanagari, Telugu, Tamil, Gujarati, Ol Chiki, Meetei Mayek, etc.)
    if (/[\u0980-\u09FF]/.test(text)) {
        if (preferred === "as" || (preferred === "auto" && (/[ৰৱ]/.test(text) || /(?:অসম|মই|আপুনি|কেনে|ধন্যবাদ|প্ৰধানমন্ত্ৰী)/.test(text)))) {
            return { language: "as", confidence: 0.96, method: "script-assamese" };
        }
        if (preferred === "mni" || (preferred === "auto" && /(?:মৈতৈ|ইম্ফাল|মণিপুরী)/.test(text))) {
            return { language: "mni", confidence: 0.92, method: "script-manipuri-bengali" };
        }
        return { language: "bn", confidence: 0.98, method: "script-bengali" };
    }

    if (/[\u0900-\u097F]/.test(text)) {
        if (isBengaliPhoneticsInDevanagari(text)) {
            return { language: "bn", confidence: 0.93, method: "phonetic-bn-in-devanagari" };
        }
        if (isMarathiPhoneticsInDevanagari(text)) {
            return { language: "mr", confidence: 0.95, method: "phonetic-mr-in-devanagari" };
        }
        if (isBhojpuriPhoneticsInDevanagari(text)) {
            return { language: "bho", confidence: 0.9, method: "phonetic-bho-in-devanagari" };
        }
        if (preferred === "ne" || /(?:तपाईं|कस्तो|छैन|होइन|गर्नुहुन्छ|नेपाली)/.test(text)) {
            return { language: "ne", confidence: 0.93, method: "phonetic-ne-in-devanagari" };
        }
        if (preferred === "kok" || /(?:म्हाका|तुका|आसा|कोंकणी)/.test(text)) {
            return { language: "kok", confidence: 0.92, method: "phonetic-kok-in-devanagari" };
        }
        if (preferred === "mai" || /(?:अछि|हमर|तोहर|मैथिली|अहाँ)/.test(text)) {
            return { language: "mai", confidence: 0.92, method: "phonetic-mai-in-devanagari" };
        }
        if (preferred === "sa" || /(?:भवति|कथम्|नमः|संस्कृतम्|धन्यवादः)/.test(text)) {
            return { language: "sa", confidence: 0.93, method: "phonetic-sa-in-devanagari" };
        }
        if (preferred && preferred !== "auto" && ["hi", "mr", "sa", "bho", "mai", "ne", "kok", "doi", "brx"].includes(preferred)) {
            return { language: preferred, confidence: 0.95, method: "script-devanagari-preferred" };
        }
        return { language: "hi", confidence: 0.96, method: "script-devanagari" };
    }

    for (const matcher of scriptMatchers) {
        if (matcher.pattern.test(text)) {
            if (preferred && preferred !== "auto" && matcher.compatible.includes(preferred)) {
                return { language: preferred, confidence: 0.97, method: "script-preferred" };
            }
            return { language: matcher.defaultLang, confidence: 0.97, method: "script-native" };
        }
    }

    // Respect explicit user dropdown selection before Latin heuristics if non-auto
    if (preferred && preferred !== "auto") {
        // Still allow obvious English sentences if dropdown wasn't English? No: respect explicit choice for TTS/reply fidelity,
        // except let weighted Latin analysis inform metadata.
        return { language: preferred, confidence: 0.92, method: "user-selected" };
    }

    // 2. Weighted Romanized Indic vs English multi-signal classification
    const scores = {};
    for (const [langCode, rules] of Object.entries(ROMANIZED_LANGUAGE_RULES)) {
        let total = 0;
        for (const rule of rules) {
            const matches = text.match(rule.regex);
            if (matches && matches.length > 0) {
                total += matches.length * rule.weight;
            }
        }
        if (total > 0) {
            scores[langCode] = total;
        }
    }

    const englishMatches = text.match(ENGLISH_STRONG_INDICATORS);
    const englishScore = englishMatches ? englishMatches.length * 2 : 0;

    // Sort Indic scores descending
    const sortedIndic = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    if (sortedIndic.length > 0) {
        const [topIndicLang, topIndicScore] = sortedIndic[0];
        // Even in mixed Hinglish/Banglish ("tomorrow mera exam hai"), a strong Indic grammar signal (>=3 or >= englishScore * 0.75) means Indic
        if (topIndicScore >= 3 || topIndicScore >= englishScore * 0.85) {
            const totalWeight = topIndicScore + englishScore;
            return {
                language: topIndicLang,
                confidence: Number(Math.min(0.95, 0.62 + (topIndicScore / Math.max(1, totalWeight)) * 0.33).toFixed(2)),
                method: "weighted-romanized-indic",
            };
        }
    }

    // 3. Clear English signal
    if (englishScore > 0) {
        return {
            language: "en",
            confidence: Number(Math.min(0.96, 0.7 + Math.min(englishScore, 8) * 0.03).toFixed(2)),
            method: "english-indicators",
        };
    }

    // 4. Short ambiguous acknowledgements ("ok", "haan", "achha", "yes", "hmm") keep previous active language smoothly
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    if (wordCount <= 2 && fallbackLang && fallbackLang !== "auto") {
        return { language: fallbackLang, confidence: 0.65, method: "context-continuity" };
    }

    return { language: fallbackLang && fallbackLang !== "auto" ? fallbackLang : "en", confidence: 0.6, method: "default-latin" };
}

export function detectLanguage(query, preferred = "auto", fallbackLang = "en") {
    return analyzeLanguageSignals(query, preferred, fallbackLang).language;
}

export function languageByCode(code) {
    if (!code || code === "auto") {
        return languages[0]; // Auto Detect
    }
    return languages.find((language) => language.code === code) ?? languages.find((l) => l.code === "en") ?? languages[0];
}
