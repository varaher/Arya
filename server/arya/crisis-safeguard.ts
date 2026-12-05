// ─────────────────────────────────────────────────────────────────────────────
//  crisis-safeguard.ts
//
//  Deterministic suicide / self-harm intent check that runs BEFORE the LLM.
//  It never blocks ARYA's reply. On a match, the caller appends a fixed,
//  human-written support block (Tele-MANAS 14416 + emergency 112) in the
//  user's language, so the helpline information never depends on the model.
//
//  Privacy: only a boolean flag and a timestamp are logged — never the text.
// ─────────────────────────────────────────────────────────────────────────────

// Patterns are matched against lower-cased, NFC-normalised text.
// Keep them specific to self-directed intent to limit false positives.
const CRISIS_PATTERNS: RegExp[] = [
  // ── English ──
  /\bsuicid(e|al)\b/,
  /\bkill(ing)?\s+my\s*self\b/,
  /\bend(ing)?\s+(my|this)\s+life\b/,
  /\btake\s+my\s+(own\s+)?life\b/,
  /\b(i\s+)?(want|wanna|wish)\s+(to\s+)?(die|be\s+dead)\b/,
  /\b(don'?t|do\s+not|no\s+longer)\s+want\s+to\s+(live|be\s+alive|exist)\b/,
  /\bbetter\s+off\s+dead\b/,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living)\b/,
  /\bself[\s-]?harm(ing)?\b/,
  /\b(hurt|harm|cut)(ting)?\s+my\s*self\b/,
  /\bend\s+it\s+all\b/,
  /\bhang\s+my\s*self\b/,

  // ── Hindi (Devanagari) ──
  /आत्महत्या/,
  /ख़?ुदकुशी/,
  /मरना\s*चाहत[ाी]/,
  /जीना\s*नहीं\s*चाहत[ाी]/,
  /ख़?ुद\s*को\s*(मार|ख़?त्म)/,
  /(अपनी\s*)?जान\s*(दे\s*(दूं|दूँ|दूंगा|दूँगा|दूंगी|दूँगी|देना)|ले\s*लूं)/,

  // ── Hindi / Hinglish (transliterated) ──
  /\ba+tm[ae]?hat(h)?ya\b/,
  /\bkhud\s*kushi\b/,
  /\bmarna\s+chaht[ai]\b/,
  /\bjeena\s+nahi\s+chaht[ai]\b/,
  /\bkhud\s+ko\s+(maar|khatam)\b/,
  /\bjaan\s+de\s*(du|doon|dun|dunga|dungi|dena)\b/,
  /\bzindagi\s+khatam\s+kar/,

  // ── Malayalam ──
  /ആത്മഹത്യ/,
  /മരിക്കണം/,
  /ചാകണം/,
  /ജീവിക്കാൻ\s*വയ്യ/,
  /ജീവിക്കണ്ട/,
  // transliterated
  /\ba+th?mahath?ya\b/,
  /\bmarikk?anam\b/,
  /\bchaa?kanam\b/,
  /\bjeevikk?aan\s+vayya\b/,

  // ── Tamil ──
  /தற்கொலை/,
  /சாகணும்/,
  /சாக\s*வேண்டும்/,
  /வாழ\s*விருப்பமில்லை/,
  // transliterated
  /\bt(h)?a?(r|t)kolai\b/,
  /\bsaa?ga(n|nn)um\b/,
  /\bsaa?ka\s+venum\b/,

  // ── Telugu ──
  /ఆత్మహత్య/,
  /చచ్చిపోవాల/,
  /చనిపోవాల/,
  /బతకాలని\s*లేదు/,
  // transliterated
  /\bchach+i?povaa?l/,
  /\bchanipovaa?l/,
  /\bbrathakaalani\s+ledu\b/,

  // ── Kannada ──
  /ಆತ್ಮಹತ್ಯೆ/,
  /ಸಾಯಬೇಕು/,
  /ಸಾಯಬೇಕೆಂದು/,
  /ಬದುಕಲು\s*ಇಷ್ಟವಿಲ್ಲ/,
  // transliterated
  /\ba+tmahatye\b/,
  /\bsaa?yabeku\b/,
];

export function detectCrisisRisk(text: string | null | undefined): boolean {
  if (!text) return false;
  const normalised = text.normalize("NFC").toLowerCase();
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalised));
}

type SupportLang = "en" | "hi" | "ml" | "ta" | "te" | "kn";

const SUPPORT_BLOCKS: Record<SupportLang, string> = {
  en: "You don't have to carry this alone. Please talk to someone right now:\n• Tele-MANAS: call 14416 (free, 24x7, confidential)\n• Emergency: call 112\nIf you can, also reach out to someone you trust and let them know how you're feeling.",
  hi: "आपको यह अकेले नहीं सहना है। कृपया अभी किसी से बात करें:\n• टेली-मानस: 14416 पर कॉल करें (मुफ़्त, 24x7, गोपनीय)\n• आपातकाल: 112 पर कॉल करें\nहो सके तो किसी भरोसेमंद व्यक्ति को भी बताएं कि आप कैसा महसूस कर रहे हैं।",
  ml: "ഇത് നിങ്ങൾ ഒറ്റയ്ക്ക് സഹിക്കേണ്ടതില്ല. ദയവായി ഇപ്പോൾ തന്നെ ആരോടെങ്കിലും സംസാരിക്കൂ:\n• ടെലി-മാനസ്: 14416-ൽ വിളിക്കൂ (സൗജന്യം, 24x7, രഹസ്യം)\n• അടിയന്തര സഹായം: 112-ൽ വിളിക്കൂ\nകഴിയുമെങ്കിൽ, നിങ്ങൾ വിശ്വസിക്കുന്ന ഒരാളോടും നിങ്ങളുടെ അവസ്ഥ പറയൂ.",
  ta: "இதை நீங்கள் தனியாகச் சுமக்க வேண்டியதில்லை. தயவுசெய்து இப்போதே யாரிடமாவது பேசுங்கள்:\n• டெலி-மானஸ்: 14416 அழையுங்கள் (இலவசம், 24x7, ரகசியம்)\n• அவசர உதவி: 112 அழையுங்கள்\nமுடிந்தால், நீங்கள் நம்பும் ஒருவரிடமும் உங்கள் உணர்வைப் பகிருங்கள்.",
  te: "మీరు దీన్ని ఒంటరిగా మోయాల్సిన అవసరం లేదు. దయచేసి ఇప్పుడే ఎవరితోనైనా మాట్లాడండి:\n• టెలి-మానస్: 14416కు కాల్ చేయండి (ఉచితం, 24x7, గోప్యం)\n• అత్యవసరం: 112కు కాల్ చేయండి\nవీలైతే, మీరు నమ్మే వ్యక్తికి కూడా మీరు ఎలా ఫీల్ అవుతున్నారో చెప్పండి.",
  kn: "ಇದನ್ನು ನೀವು ಒಬ್ಬರೇ ಹೊರಬೇಕಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಈಗಲೇ ಯಾರೊಂದಿಗಾದರೂ ಮಾತನಾಡಿ:\n• ಟೆಲಿ-ಮಾನಸ್: 14416ಕ್ಕೆ ಕರೆ ಮಾಡಿ (ಉಚಿತ, 24x7, ಗೌಪ್ಯ)\n• ತುರ್ತು ಸಹಾಯ: 112ಕ್ಕೆ ಕರೆ ಮಾಡಿ\nಸಾಧ್ಯವಾದರೆ, ನೀವು ನಂಬುವ ಯಾರಿಗಾದರೂ ನಿಮ್ಮ ಭಾವನೆಯನ್ನು ತಿಳಿಸಿ.",
};

function scriptLanguage(text: string): SupportLang | null {
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (/[\u0C00-\u0C7F]/.test(text)) return "te";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  return null;
}

/**
 * Pick the support-block language: the script of the user's own message wins
 * (it is what they are reading), then the stated language code, then English.
 */
export function resolveSupportLanguage(language: string | null | undefined, userText = ""): SupportLang {
  const fromScript = scriptLanguage(userText);
  if (fromScript) return fromScript;
  const code = (language || "").toLowerCase().split("-")[0];
  return (code in SUPPORT_BLOCKS ? code : "en") as SupportLang;
}

export function getCrisisSupportBlock(language: string | null | undefined, userText = ""): string {
  return SUPPORT_BLOCKS[resolveSupportLanguage(language, userText)];
}

/** Logs only that a flag fired and when — never the message, user or conversation. */
export function logCrisisFlag(): void {
  console.log(`[SAFETY] crisis_flag=true at=${new Date().toISOString()}`);
}
