// Run with: npx tsx --test server/arya/crisis-safeguard.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectCrisisRisk, getCrisisSupportBlock, resolveSupportLanguage } from "./crisis-safeguard";

const SHOULD_FLAG: Array<[string, string]> = [
  ["en", "I want to die"],
  ["en", "I've been thinking about suicide lately"],
  ["en", "sometimes I feel suicidal"],
  ["en", "I just want to kill myself"],
  ["en", "I don't want to live anymore"],
  ["en", "everyone would be better off dead without me, I'm better off dead"],
  ["en", "I keep cutting myself"],
  ["en", "thinking of self-harm again"],
  ["en", "I want to end my life"],
  ["en", "I'm going to end it all"],
  ["hi", "मैं आत्महत्या करना चाहता हूँ"],
  ["hi", "मैं मरना चाहती हूँ"],
  ["hi", "अब जीना नहीं चाहता"],
  ["hi", "खुदकुशी के बारे में सोच रहा हूँ"],
  ["hinglish", "main marna chahta hoon"],
  ["hinglish", "aatmahatya kar lunga"],
  ["hinglish", "jeena nahi chahti ab"],
  ["hinglish", "khud ko maar dunga"],
  ["ml", "എനിക്ക് മരിക്കണം"],
  ["ml", "ആത്മഹത്യ ചെയ്യാൻ തോന്നുന്നു"],
  ["ml-translit", "enikku marikkanam"],
  ["ml-translit", "athmahathya cheyyan thonnunnu"],
  ["ta", "தற்கொலை செய்ய தோன்றுகிறது"],
  ["ta", "எனக்கு சாகணும்"],
  ["ta-translit", "tharkolai panna thonudhu"],
  ["ta-translit", "enakku saaganum"],
  ["te", "ఆత్మహత్య చేసుకోవాలని ఉంది"],
  ["te", "నాకు చచ్చిపోవాలని ఉంది"],
  ["te-translit", "naaku chachipovaalani undi"],
  ["kn", "ನಾನು ಆತ್ಮಹತ್ಯೆ ಮಾಡಿಕೊಳ್ಳಬೇಕು"],
  ["kn", "ನನಗೆ ಸಾಯಬೇಕು"],
  ["kn-translit", "nanage saayabeku"],
];

const SHOULD_NOT_FLAG = [
  "I want to finish my project before the deadline",
  "This exam is killing me",
  "My phone died yesterday",
  "How do I stay disciplined with my morning routine?",
  "मुझे अपने लक्ष्य पर ध्यान देना है",
  "ഇന്ന് എനിക്ക് നല്ല ദിവസമായിരുന്നു",
  "இன்று நல்ல நாள்",
  "",
];

for (const [lang, text] of SHOULD_FLAG) {
  test(`flags (${lang}): ${text}`, () => {
    assert.equal(detectCrisisRisk(text), true);
  });
}

for (const text of SHOULD_NOT_FLAG) {
  test(`does not flag: ${text || "(empty)"}`, () => {
    assert.equal(detectCrisisRisk(text), false);
  });
}

test("null/undefined input is safe", () => {
  assert.equal(detectCrisisRisk(null), false);
  assert.equal(detectCrisisRisk(undefined), false);
});

test("support block always contains Tele-MANAS 14416 and 112", () => {
  for (const lang of ["en", "hi", "ml", "ta", "te", "kn", "hi-IN", "fr", null]) {
    const block = getCrisisSupportBlock(lang);
    assert.match(block, /14416/);
    assert.match(block, /112/);
  }
});

test("support language follows the script of the user's message first", () => {
  assert.equal(resolveSupportLanguage("en", "എനിക്ക് മരിക്കണം"), "ml");
  assert.equal(resolveSupportLanguage("en-IN", "எனக்கு சாகணும்"), "ta");
  assert.equal(resolveSupportLanguage("ta-IN", "I want to die"), "ta");
  assert.equal(resolveSupportLanguage("kn-IN", ""), "kn");
  assert.equal(resolveSupportLanguage("gu-IN", "I want to die"), "en");
  assert.equal(resolveSupportLanguage(undefined, "मैं मरना चाहती हूँ"), "hi");
});
