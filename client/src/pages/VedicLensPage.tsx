import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useUserAuth } from "@/lib/user-auth";
import { useLanguage } from "@/lib/language-context";
import { Home } from "lucide-react";


// ── Palette ──────────────────────────────────────────────────────────────────
const C = {
  bg: "var(--arya-bg)", surface: "var(--arya-surface)", surface2: "var(--arya-surface-raised)",
  border: "var(--arya-border)", border2: "var(--arya-border)",
  indigo: "var(--arya-secondary)",
  saffron: "var(--arya-warning)",
  teal: "var(--arya-primary)", rose: "var(--arya-danger)",
  text: "var(--arya-text)", textDim: "var(--arya-text-muted)", textMuted: "var(--arya-text-subtle)",
};
const serif = "var(--arya-font-sans)";
const sans  = "var(--arya-font-sans)";

// Path accent system
const ACCENT = {
  western: { main: "var(--arya-warning)", dim: "color-mix(in srgb, var(--arya-warning) 10%, transparent)", border: "color-mix(in srgb, var(--arya-warning) 24%, transparent)", badge: "⭐ Star Signs" },
  vedic:   { main: "var(--arya-secondary)", dim: "color-mix(in srgb, var(--arya-secondary) 10%, transparent)", border: "color-mix(in srgb, var(--arya-secondary) 24%, transparent)", badge: "🪔 KAAL" },
  neutral: { main: "var(--arya-primary)", dim: "color-mix(in srgb, var(--arya-primary) 10%, transparent)", border: "color-mix(in srgb, var(--arya-primary) 24%, transparent)", badge: "🌐 Patterns" },
};

// ── Types ────────────────────────────────────────────────────────────────────
type VedicPath   = "western" | "vedic" | "neutral";
type VedicScreen = "path" | "sign" | "birth" | "ready" | "briefing";

interface VedicBriefing {
  userName: string;
  planetaryPills: Array<{ emoji: string; text: string; tone: "good" | "caution" | "watch" }>;
  aryaInsight: string;
  muhurat: { startTime: string; endTime: string; purpose: string };
  cosmicCards: Array<{ tone: "good" | "caution" | "watch"; label: string; text: string; source?: string }>;
  guidance: { money: string; relationships: string; body: string };
  dasha: { lord: string; yearsLeft: number; chapterText: string };
  weekDays: Array<{
    date: string; dayName: string; dayFullName: string; dayDate: number; isToday: boolean;
    energy: "Peak" | "High" | "Mid" | "Rest"; theme: string; bestWindow: string; quality: string; avoid: string;
  }>;
  venusPhase: string;
}
interface LensProfile { rashi: string; nakshatra: string; dashaLord: string; dashaYearsLeft: string }

// ── Static data ───────────────────────────────────────────────────────────────
const RASHIS = [
  { symbol: "♈", name: "Mesh",      english: "Aries" },
  { symbol: "♉", name: "Vrishabh",  english: "Taurus" },
  { symbol: "♊", name: "Mithun",    english: "Gemini" },
  { symbol: "♋", name: "Kark",      english: "Cancer" },
  { symbol: "♌", name: "Simha",     english: "Leo" },
  { symbol: "♍", name: "Kanya",     english: "Virgo" },
  { symbol: "♎", name: "Tula",      english: "Libra" },
  { symbol: "♏", name: "Vrishchik", english: "Scorpio" },
  { symbol: "♐", name: "Dhanu",     english: "Sagittarius" },
  { symbol: "♑", name: "Makar",     english: "Capricorn" },
  { symbol: "♒", name: "Kumbh",     english: "Aquarius" },
  { symbol: "♓", name: "Meen",      english: "Pisces" },
];
const WESTERN_SIGNS = [
  { symbol: "♈", name: "Aries",       dates: "Mar 21 – Apr 19" },
  { symbol: "♉", name: "Taurus",      dates: "Apr 20 – May 20" },
  { symbol: "♊", name: "Gemini",      dates: "May 21 – Jun 20" },
  { symbol: "♋", name: "Cancer",      dates: "Jun 21 – Jul 22" },
  { symbol: "♌", name: "Leo",         dates: "Jul 23 – Aug 22" },
  { symbol: "♍", name: "Virgo",       dates: "Aug 23 – Sep 22" },
  { symbol: "♎", name: "Libra",       dates: "Sep 23 – Oct 22" },
  { symbol: "♏", name: "Scorpio",     dates: "Oct 23 – Nov 21" },
  { symbol: "♐", name: "Sagittarius", dates: "Nov 22 – Dec 21" },
  { symbol: "♑", name: "Capricorn",   dates: "Dec 22 – Jan 19" },
  { symbol: "♒", name: "Aquarius",    dates: "Jan 20 – Feb 18" },
  { symbol: "♓", name: "Pisces",      dates: "Feb 19 – Mar 20" },
];
const WESTERN_TO_VEDIC: Record<string, string> = {
  Aries: "Mesh", Taurus: "Vrishabh", Gemini: "Mithun", Cancer: "Kark",
  Leo: "Simha", Virgo: "Kanya", Libra: "Tula", Scorpio: "Vrishchik",
  Sagittarius: "Dhanu", Capricorn: "Makar", Aquarius: "Kumbh", Pisces: "Meen",
};
const TIME_WINDOWS = [
  { key: "late-night", emoji: "🌃", label: "Late night", range: "12am – 3am" },
  { key: "dawn",       emoji: "🌄", label: "Dawn",       range: "3am – 6am" },
  { key: "morning",    emoji: "🌅", label: "Morning",    range: "6am – 10am" },
  { key: "afternoon",  emoji: "☀️",  label: "Afternoon",  range: "10am – 2pm" },
  { key: "evening",    emoji: "🌆", label: "Evening",    range: "2pm – 6pm" },
  { key: "night",      emoji: "🌙", label: "Night",      range: "6pm – 12am" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function todayStr() {
  return new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
}
function greetingTime(lang: string) {
  const h = new Date().getHours();
  const hi = lang === "hi";
  if (h < 12) return hi ? "सुप्रभात" : "Good morning";
  if (h < 17) return hi ? "शुभ दोपहर" : "Good afternoon";
  if (h < 21) return hi ? "शुभ संध्या" : "Good evening";
  return hi ? "शुभ रात्रि" : "Good night";
}

// ── Shared tiny components ────────────────────────────────────────────────────
function ProgDots({ step, total, color }: { step: number; total: number; color: string }) {
  return (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", padding: "0 0 24px" }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{ height: 6, width: i === step ? 20 : 6, borderRadius: 3, background: i < step ? `color-mix(in srgb, ${color} 33%, transparent)` : i === step ? color : C.border2, transition: "all 0.3s" }} />
      ))}
    </div>
  );
}

function PathBadge({ path }: { path: VedicPath }) {
  const a = ACCENT[path];
  return (
    <div style={{ fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase" as const, color: a.main, background: a.dim, border: `1px solid ${a.border}`, padding: "4px 12px", borderRadius: 20, whiteSpace: "nowrap" as const }}>
      {a.badge}
    </div>
  );
}

function TopBar({ path, onBack }: { path: VedicPath | null; onBack: () => void }) {
  const { t } = useLanguage();
  return (
    <div style={{ padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <button onClick={onBack} style={{ color: C.textDim, fontSize: 13, background: "none", border: "none", cursor: "pointer", fontFamily: sans }}>{t("kaal_back")}</button>
      {path ? <PathBadge path={path} /> : <div style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase" as const, color: C.textDim }}>KAAL</div>}
      <div style={{ width: 60 }} />
    </div>
  );
}

function Btn({ children, onClick, color, ghost, disabled, style: s }: {
  children: React.ReactNode; onClick?: () => void; color?: string; ghost?: boolean; disabled?: boolean; style?: React.CSSProperties;
}) {
  const c = color || C.indigo;
  if (ghost) return (
    <button onClick={onClick} disabled={disabled}
      style={{ width: "100%", padding: "14px", borderRadius: 14, border: `1px solid ${C.border}`, background: "transparent", fontFamily: sans, fontSize: 14, color: C.textDim, cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.2s", opacity: disabled ? 0.5 : 1, ...s }}>
      {children}
    </button>
  );
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ width: "100%", padding: "16px", borderRadius: 14, border: "none", fontFamily: sans, fontSize: 15, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.2s", opacity: disabled ? 0.5 : 1, background: c, color: "var(--arya-primary-foreground)", boxShadow: `0 4px 20px color-mix(in srgb, ${c} 27%, transparent)`, ...s }}>
      {children}
    </button>
  );
}

// ── Screen 1: Path selection ──────────────────────────────────────────────────
function PathSelectionScreen({ onSelect }: { onSelect: (p: VedicPath) => void }) {
  const [chosen, setChosen] = useState<VedicPath | null>(null);
  const { t } = useLanguage();
  const paths: Array<{ key: VedicPath; emoji: string; title: string; desc: string }> = [
    { key: "western", emoji: "⭐", title: t("kaal_path_w_title"), desc: t("kaal_path_w_desc") },
    { key: "vedic",   emoji: "🪔", title: t("kaal_path_v_title"), desc: t("kaal_path_v_desc") },
    { key: "neutral", emoji: "🌐", title: t("kaal_path_n_title"), desc: t("kaal_path_n_desc") },
  ];
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "32px 24px 0", display: "flex", justifyContent: "center" }}>
        <div style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase" as const, color: C.textDim }}>{t("kaal_cosmic")}</div>
      </div>
      <div style={{ padding: "28px 24px 90px", maxWidth: 460, margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <h1 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, lineHeight: 1.3, color: C.text, marginBottom: 10 }}>
            {t("kaal_path_heading")}
          </h1>
          <p style={{ fontSize: 14, color: C.textDim, lineHeight: 1.7 }}>
            {t("kaal_path_sub")}
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {paths.map(p => {
            const a = ACCENT[p.key];
            const active = chosen === p.key;
            return (
              <button key={p.key} onClick={() => setChosen(p.key)} data-testid={`path-${p.key}`}
                style={{ textAlign: "left" as const, padding: "18px 20px", borderRadius: 16, border: `2px solid ${active ? a.main : C.border}`, background: active ? a.dim : C.surface, cursor: "pointer", transition: "all 0.2s", display: "flex", gap: 14, alignItems: "flex-start" }}>
                <div style={{ fontSize: 28, lineHeight: 1, flexShrink: 0, marginTop: 2 }}>{p.emoji}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: active ? a.main : C.text, marginBottom: 4 }}>{p.title}</div>
                  <div style={{ fontSize: 12, color: C.textDim, lineHeight: 1.6 }}>{p.desc}</div>
                </div>
                {active && <div style={{ width: 20, height: 20, borderRadius: "50%", background: a.main, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "var(--arya-primary-foreground)", fontWeight: 700, marginTop: 4 }}>✓</div>}
              </button>
            );
          })}
        </div>
        <Btn color={chosen ? ACCENT[chosen].main : C.indigo} disabled={!chosen} onClick={() => chosen && onSelect(chosen)}>
          {t("kaal_continue")}
        </Btn>
        <p style={{ fontSize: 11, color: C.textDim, textAlign: "center" as const, lineHeight: 1.6 }}>{t("kaal_change_later")}</p>
      </div>
    </div>
  );
}

// ── Screen 2a: Western sign picker ────────────────────────────────────────────
function WesternSignScreen({ selected, onSelect, selectedRashi, onSelectRashi, onBack, onContinue }: {
  selected: string; onSelect: (s: string) => void;
  selectedRashi: string; onSelectRashi: (r: string) => void;
  onBack: () => void; onContinue: () => void;
}) {
  const { t } = useLanguage();
  const [showRashi, setShowRashi] = useState(false);
  const a = ACCENT.western;
  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar path="western" onBack={onBack} />
      <ProgDots step={1} total={4} color={a.main} />
      <div style={{ padding: "0 24px 90px", maxWidth: 460, margin: "0 auto", width: "100%" }}>
        <p style={{ fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: a.main, opacity: 0.7, marginBottom: 10 }}>{t("kaal_step_1_3")}</p>
        <h1 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, lineHeight: 1.25, color: C.text, marginBottom: 8 }}>
          {t("kaal_star_sign_q")}
        </h1>
        <p style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7, marginBottom: 20 }}>{t("kaal_star_sign_sub")}</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 20 }}>
          {WESTERN_SIGNS.map(s => {
            const active = selected === s.name;
            return (
              <div key={s.name} onClick={() => onSelect(s.name)} data-testid={`sign-${s.name.toLowerCase()}`}
                style={{ background: active ? a.dim : C.surface, border: `1.5px solid ${active ? a.main : C.border}`, borderRadius: 12, padding: "12px 6px", textAlign: "center" as const, cursor: "pointer", transition: "all 0.2s", position: "relative" as const }}>
                {active && <span style={{ position: "absolute" as const, top: 4, right: 7, fontSize: 9, color: a.main }}>✓</span>}
                <div style={{ fontSize: 22, marginBottom: 4 }}>{s.symbol}</div>
                <div style={{ fontSize: 11, color: active ? a.main : C.text, fontWeight: active ? 600 : 400 }}>{s.name}</div>
                <div style={{ fontSize: 9, color: C.textDim, marginTop: 2, lineHeight: 1.3 }}>{s.dates}</div>
              </div>
            );
          })}
        </div>

        {/* Optional Rashi add-on */}
        <div style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", marginBottom: 20 }}>
          <div onClick={() => setShowRashi(v => !v)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
            <div>
              <div style={{ fontSize: 13, color: C.text, fontWeight: 500 }}>{t("kaal_also_rashi")}</div>
              <div style={{ fontSize: 11, color: C.textDim, marginTop: 2 }}>{t("kaal_rashi_optional")}</div>
            </div>
            <div style={{ width: 36, height: 20, borderRadius: 10, background: showRashi ? ACCENT.vedic.main : C.border, transition: "all 0.2s", flexShrink: 0, position: "relative" as const }}>
              <div style={{ position: "absolute" as const, top: 3, left: showRashi ? 18 : 3, width: 14, height: 14, borderRadius: "50%", background: "white", transition: "all 0.2s" }} />
            </div>
          </div>
          <AnimatePresence>
            {showRashi && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ overflow: "hidden" }}>
                <div style={{ marginTop: 14 }}>
                  <p style={{ fontSize: 11, color: C.textDim, marginBottom: 10 }}>{t("kaal_moon_sub")}</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                    {RASHIS.map(r => {
                      const active = selectedRashi === r.name;
                      return (
                        <div key={r.name} onClick={() => onSelectRashi(r.name)}
                          style={{ background: active ? ACCENT.vedic.dim : C.surface, border: `1px solid ${active ? ACCENT.vedic.main : C.border}`, borderRadius: 10, padding: "8px 4px", textAlign: "center" as const, cursor: "pointer", transition: "all 0.2s" }}>
                          <div style={{ fontSize: 16, marginBottom: 2 }}>{r.symbol}</div>
                          <div style={{ fontSize: 9, color: active ? ACCENT.vedic.main : C.textDim, fontWeight: active ? 600 : 400 }}>{r.name}</div>
                          <div style={{ fontSize: 8, color: C.textMuted }}>{r.english}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Btn color={a.main} disabled={!selected} onClick={onContinue}>{t("kaal_continue")}</Btn>
        <div style={{ height: 8 }} />
        <Btn ghost onClick={onContinue}>{t("kaal_skip")}</Btn>
      </div>
    </div>
  );
}

// ── Screen 2b: Vedic Rashi picker ─────────────────────────────────────────────
function VedicRashiScreen({ selected, onSelect, onBack, onContinue }: {
  selected: string; onSelect: (r: string) => void; onBack: () => void; onContinue: () => void;
}) {
  const { t } = useLanguage();
  const a = ACCENT.vedic;
  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar path="vedic" onBack={onBack} />
      <ProgDots step={1} total={4} color={a.main} />
      <div style={{ padding: "0 24px 90px", maxWidth: 460, margin: "0 auto", width: "100%" }}>
        <p style={{ fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: a.main, opacity: 0.7, marginBottom: 10 }}>{t("kaal_step_1_3")}</p>
        <h1 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, lineHeight: 1.25, color: C.text, marginBottom: 8 }}>
          {t("kaal_moon_sign_q")}
        </h1>
        <p style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7, marginBottom: 20 }}>
          {t("kaal_moon_sign_sub")}
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 20 }}>
          {RASHIS.map(r => {
            const active = selected === r.name;
            return (
              <div key={r.name} onClick={() => onSelect(r.name)} data-testid={`rashi-${r.name.toLowerCase()}`}
                style={{ background: active ? a.dim : C.surface, border: `1.5px solid ${active ? a.main : C.border}`, borderRadius: 12, padding: "12px 6px", textAlign: "center" as const, cursor: "pointer", transition: "all 0.2s", position: "relative" as const }}>
                {active && <span style={{ position: "absolute" as const, top: 4, right: 7, fontSize: 9, color: a.main }}>✓</span>}
                <div style={{ fontSize: 22, marginBottom: 4 }}>{r.symbol}</div>
                <div style={{ fontSize: 12, color: active ? a.main : C.text, fontWeight: 600 }}>{r.name}</div>
                <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>{r.english}</div>
              </div>
            );
          })}
        </div>
        <Btn color={a.main} onClick={onContinue}>{t("kaal_continue")}</Btn>
        <div style={{ height: 8 }} />
        <Btn ghost onClick={onContinue}>{t("kaal_skip")}</Btn>
      </div>
    </div>
  );
}

// ── Screen 3: Birth details (universal) ──────────────────────────────────────
function BirthScreen({ path, birthDate, setBirthDate, birthPlace, setBirthPlace, birthTimeApprox, setBirthTimeApprox, birthTimeExact, setBirthTimeExact, onBack, onContinue, onSkip, saving }: {
  path: VedicPath;
  birthDate: string; setBirthDate: (v: string) => void;
  birthPlace: string; setBirthPlace: (v: string) => void;
  birthTimeApprox: string; setBirthTimeApprox: (v: string) => void;
  birthTimeExact: string; setBirthTimeExact: (v: string) => void;
  onBack: () => void; onContinue: () => void; onSkip: () => void; saving: boolean;
}) {
  const { t } = useLanguage();
  const a = ACCENT[path];
  const isNeutral = path === "neutral";
  const step = isNeutral ? 1 : 2;
  const total = isNeutral ? 3 : 4;
  const inputStyle: React.CSSProperties = {
    background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12,
    padding: "14px 16px", color: C.text, fontFamily: sans, fontSize: 14,
    outline: "none", width: "100%",
  };
  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar path={path} onBack={onBack} />
      <ProgDots step={step} total={total} color={a.main} />
      <div style={{ padding: "0 24px 90px", maxWidth: 460, margin: "0 auto", width: "100%" }}>
        <p style={{ fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: a.main, opacity: 0.7, marginBottom: 10 }}>
          {t("kaal_step_prefix")} {step} {t("kaal_step_of")} {total - 1}
        </p>
        <h1 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, lineHeight: 1.25, color: C.text, marginBottom: 8 }}>
          {t("kaal_birth_h1")}
        </h1>
        <p style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7, marginBottom: 20 }}>
          {isNeutral ? t("kaal_birth_neutral") : t("kaal_birth_vedic")}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase" as const, color: C.textDim, marginBottom: 6 }}>{t("kaal_dob")}</div>
            <input data-testid="input-birth-date" type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase" as const, color: C.textDim, marginBottom: 6 }}>{t("kaal_birth_city")}</div>
            <input data-testid="input-birth-place" type="text" value={birthPlace} onChange={e => setBirthPlace(e.target.value)} placeholder="e.g. Mumbai, Chennai, Delhi…" style={inputStyle} />
          </div>
        </div>

        {/* 6 time windows */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase" as const, color: C.textDim, marginBottom: 10 }}>{t("kaal_birth_time")}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 10 }}>
            {TIME_WINDOWS.map(tw => {
              const active = birthTimeApprox === tw.key;
              return (
                <button key={tw.key} onClick={() => setBirthTimeApprox(active ? "" : tw.key)} data-testid={`time-${tw.key}`}
                  style={{ padding: "12px 6px", borderRadius: 12, border: `1.5px solid ${active ? a.main : C.border}`, background: active ? a.dim : C.surface, cursor: "pointer", transition: "all 0.2s", textAlign: "center" as const }}>
                  <div style={{ fontSize: 20, marginBottom: 4 }}>{tw.emoji}</div>
                  <div style={{ fontSize: 11, color: active ? a.main : C.text, fontWeight: active ? 600 : 400 }}>{t(("kaal_tw_" + tw.key.replace(/-/g, "_")) as any)}</div>
                  <div style={{ fontSize: 9, color: C.textDim, marginTop: 2 }}>{tw.range}</div>
                </button>
              );
            })}
          </div>

          {/* I don't know — first-class option */}
          <button onClick={() => { setBirthTimeApprox("unknown"); setBirthTimeExact(""); }}
            data-testid="time-dont-know"
            style={{ width: "100%", padding: "13px 16px", borderRadius: 12, border: `1.5px solid ${birthTimeApprox === "unknown" ? a.main : C.border2}`, background: birthTimeApprox === "unknown" ? a.dim : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", transition: "all 0.2s", textAlign: "left" as const }}>
            <div>
              <div style={{ fontSize: 13, color: birthTimeApprox === "unknown" ? a.main : C.textDim, fontWeight: birthTimeApprox === "unknown" ? 600 : 400 }}>{t("kaal_no_birth_time")}</div>
              <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>{t("kaal_no_time_sub")}</div>
            </div>
            {birthTimeApprox === "unknown" && <span style={{ color: a.main, fontSize: 14, marginLeft: 8 }}>✓</span>}
          </button>

          {/* Exact time — only if not "unknown" */}
          {birthTimeApprox && birthTimeApprox !== "unknown" && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 12 }}>
              <div style={{ fontSize: 11, color: C.textDim, marginBottom: 6 }}>{t("kaal_exact_time")}</div>
              <input data-testid="input-birth-time" type="time" value={birthTimeExact} onChange={e => setBirthTimeExact(e.target.value)}
                style={{ ...inputStyle, width: "auto", minWidth: 150 }} />
            </motion.div>
          )}
        </div>

        <div style={{ background: "color-mix(in srgb, var(--arya-secondary) 4%, transparent)", border: `1px solid color-mix(in srgb, var(--arya-secondary) 12%, transparent)`, borderRadius: 12, padding: "13px 16px", fontSize: 12, color: C.textDim, lineHeight: 1.7, display: "flex", gap: 10, marginBottom: 20 }}>
          <span style={{ fontSize: 16, flexShrink: 0 }}>🔒</span>
          <span>{t("kaal_privacy_note")}</span>
        </div>

        <Btn color={a.main} onClick={onContinue} disabled={saving}>
          {saving ? t("kaal_building") : t("kaal_build_profile")}
        </Btn>
        <div style={{ height: 8 }} />
        <Btn ghost onClick={onSkip} disabled={saving}>{t("kaal_skip_use")}</Btn>
      </div>
    </div>
  );
}

// ── Screen 4: Ready (path-specific completion) ────────────────────────────────
function ReadyScreen({ path, profile, westernSign, selectedRashi, onBack, onContinue }: {
  path: VedicPath; profile: LensProfile | null; westernSign: string; selectedRashi: string;
  onBack: () => void; onContinue: () => void;
}) {
  const { t } = useLanguage();
  const a = ACCENT[path];
  const rashi = profile?.rashi || selectedRashi || "";
  const rashiData = RASHIS.find(r => r.name === rashi);
  const westernData = WESTERN_SIGNS.find(s => s.name === westernSign);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <TopBar path={path} onBack={onBack} />
      <div style={{ padding: "0 24px 90px", maxWidth: 460, margin: "0 auto", width: "100%", textAlign: "center" as const, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 180, delay: 0.1 }}
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 90, height: 90, borderRadius: "50%", background: `radial-gradient(circle, ${a.dim} 0%, transparent 70%)`, border: `1px solid ${a.border}`, fontSize: 44, marginBottom: 24 }}>
          {path === "western" ? "⭐" : path === "vedic" ? "🪔" : "🌐"}
        </motion.div>

        <p style={{ fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: a.main, opacity: 0.7, marginBottom: 8 }}>{t("kaal_profile_ready")}</p>
        <h1 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, lineHeight: 1.25, color: C.text, marginBottom: 20 }}>
          KAAL<br /><em style={{ color: a.main }}>{t("kaal_is_active")}</em>
        </h1>

        {/* Western completion */}
        {path === "western" && (
          <>
            {westernData && <div style={{ fontSize: 40, marginBottom: 6 }}>{westernData.symbol}</div>}
            <div style={{ fontSize: 20, color: a.main, fontWeight: 700, marginBottom: 4 }}>
              {westernSign || t("kaal_your_sign")}
            </div>
            {westernData && <div style={{ fontSize: 12, color: C.textDim, marginBottom: 20 }}>{westernData.dates}</div>}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 18, width: "100%", maxWidth: 320, textAlign: "left" as const, marginBottom: 20 }}>
              <div style={{ fontSize: 11, color: C.textDim, letterSpacing: "0.1em", textTransform: "uppercase" as const, marginBottom: 10 }}>{t("kaal_arya_brings")}</div>
              <div style={{ fontSize: 13, color: C.textDim, lineHeight: 1.75, fontStyle: "italic", borderLeft: `2px solid color-mix(in srgb, ${a.main} 27%, transparent)`, paddingLeft: 10 }}>
                "{t("kaal_for")} {westernSign || "…"} — {t("kaal_west_preview")}"
              </div>
            </div>
          </>
        )}

        {/* Vedic completion */}
        {path === "vedic" && (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 18, width: "100%", maxWidth: 320, textAlign: "left" as const, marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: C.textDim, letterSpacing: "0.1em", textTransform: "uppercase" as const, marginBottom: 12 }}>{t("kaal_your_profile")}</div>
            {[
              rashi ? [t("kaal_moon_sign_lbl"), `${rashiData?.symbol || ""} ${rashi} · ${rashiData?.english || ""}`, a.main] : null,
              profile?.nakshatra ? [t("kaal_birth_star"), profile.nakshatra, C.text] : null,
              profile?.dashaLord ? [t("kaal_current_cycle"), `${profile.dashaLord} · ${profile.dashaYearsLeft} ${t("kaal_yrs_left")}`, C.text] : null,
            ].filter(Boolean).map(row => (
              <div key={row![0] as string} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13, marginBottom: 9, gap: 8, flexWrap: "wrap" as const }}>
                <span style={{ color: C.textDim, flexShrink: 0 }}>{row![0] as string}</span>
                <span style={{ color: row![2] as string, fontWeight: 500 }}>{row![1] as string}</span>
              </div>
            ))}
            {!rashi && !profile && (
              <div style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7 }}>{t("kaal_profile_built")}</div>
            )}
          </div>
        )}

        {/* Neutral completion */}
        {path === "neutral" && (
          <div style={{ background: C.surface, border: `1px solid ${a.border}`, borderRadius: 14, padding: 18, width: "100%", maxWidth: 320, textAlign: "left" as const, marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: C.textDim, letterSpacing: "0.1em", textTransform: "uppercase" as const, marginBottom: 10 }}>{t("kaal_personal_rhythm")}</div>
            <div style={{ fontSize: 13, color: C.textDim, lineHeight: 1.75, fontStyle: "italic", borderLeft: `2px solid color-mix(in srgb, ${a.main} 33%, transparent)`, paddingLeft: 10 }}>
              "{t("kaal_neutral_q1")} <strong style={{ color: a.main, fontStyle: "normal" }}>{t("kaal_neutral_q_time")}</strong> {t("kaal_neutral_q2")}"
            </div>
            <div style={{ marginTop: 12, fontSize: 11, color: C.textDim }}>{t("kaal_no_zodiac")}</div>
          </div>
        )}

        <p style={{ fontSize: 13, color: C.textDim, lineHeight: 1.75, maxWidth: 300, marginBottom: 24 }}>
          {t("kaal_briefing_inc")}
        </p>
        <Btn color={a.main} onClick={onContinue}>{t("kaal_see_briefing")}</Btn>
      </div>
    </div>
  );
}

// ── CosmicTicker — seamless infinite scroll ────────────────────────────────────
function CosmicTicker({ pills, path }: { pills: Array<{ emoji: string; text: string; tone: "good" | "caution" | "watch" }>; path: VedicPath }) {
  const [paused, setPaused] = useState(false);
  if (!pills?.length) return null;
  // Doubled content + -50% translateX = seamless infinite loop
  const items = [...pills, ...pills];
  return (
    <div
      style={{ position: "relative", overflow: "hidden", height: 34, margin: "12px -24px 0" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 56, background: `linear-gradient(90deg, ${C.bg}, transparent)`, zIndex: 2, pointerEvents: "none" }} />
      <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 56, background: `linear-gradient(270deg, ${C.bg}, transparent)`, zIndex: 2, pointerEvents: "none" }} />
      <div style={{
        display: "inline-flex", gap: 44, whiteSpace: "nowrap" as const,
        position: "absolute", top: "50%", left: 0,
        animation: paused ? "none" : "ticker-scroll 26s linear infinite",
      }}>
        {items.map((p, i) => (
          <span key={i} style={{
            fontFamily: serif, fontStyle: "italic", fontSize: 13, flexShrink: 0,
            color: p.tone === "good" ? C.teal : p.tone === "caution" ? C.saffron : C.rose,
          }}>
            {p.emoji} {p.text}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── WeekView — 7-day energy cards ─────────────────────────────────────────────
function WeekView({ weekDays, path }: { weekDays: VedicBriefing["weekDays"]; path: VedicPath }) {
  const [selected, setSelected] = useState<number | null>(null);
  const a = ACCENT[path];
  const { t } = useLanguage();

  if (!weekDays?.length) return (
    <div style={{ padding: "40px 24px", textAlign: "center" as const, color: C.textDim, fontSize: 14 }}>
      Weekly forecast not available yet.
    </div>
  );

  const ENERGY_COLORS: Record<string, string> = {
    Peak: C.teal, High: C.saffron, Mid: C.indigo, Rest: C.textMuted,
  };
  const ENERGY_HEIGHTS: Record<string, string> = {
    Peak: "100%", High: "70%", Mid: "42%", Rest: "16%",
  };

  const sel = selected !== null ? weekDays[selected] : null;

  return (
    <div>
      {/* Horizontal day scroll */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -24px", padding: "0 24px 8px", scrollbarWidth: "none" as any }}>
        {weekDays.map((day, i) => {
          const color = ENERGY_COLORS[day.energy] || C.textDim;
          const isSel = selected === i;
          return (
            <div key={i} onClick={() => setSelected(isSel ? null : i)} data-testid={`week-day-${i}`}
              style={{
                flexShrink: 0, width: 74, padding: "14px 8px 12px", borderRadius: 14,
                cursor: "pointer", transition: "all 0.22s", textAlign: "center" as const,
                background: isSel ? a.dim : C.surface,
                border: `1.5px solid ${isSel ? a.main : day.isToday ? `color-mix(in srgb, ${a.main} 53%, transparent)` : C.border}`,
              }}>
              <div style={{ fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase" as const, marginBottom: 4, fontWeight: day.isToday ? 700 : 400, color: day.isToday ? a.main : C.textDim }}>
                {day.isToday ? t("kaal_today_lbl") : day.dayName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: isSel ? a.main : C.text, marginBottom: 10 }}>{day.dayDate}</div>
              <div style={{ width: 20, height: 40, background: C.surface2, borderRadius: 4, overflow: "hidden" as const, display: "flex", flexDirection: "column", justifyContent: "flex-end", margin: "0 auto 8px" }}>
                <div style={{ width: "100%", height: ENERGY_HEIGHTS[day.energy], background: color, borderRadius: 4, transition: "height 0.5s ease", opacity: isSel ? 1 : 0.7 }} />
              </div>
              <div style={{ fontSize: 8, color, letterSpacing: "0.06em", textTransform: "uppercase" as const }}>{day.energy}</div>
            </div>
          );
        })}
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {sel && (
          <motion.div key={String(selected)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.22 }}
            style={{ background: C.surface, border: `1px solid ${a.border}`, borderRadius: 14, padding: 18, marginTop: 10 }}>
            <div style={{ fontSize: 13, color: a.main, fontWeight: 600, marginBottom: 14, letterSpacing: "0.04em" }}>
              {sel.dayFullName} · {sel.theme}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { icon: "⏰", label: t("kaal_best_window"), text: sel.bestWindow, color: C.text },
                { icon: "✦",  label: t("kaal_quality"),     text: sel.quality,    color: C.text },
                { icon: "◈",  label: t("kaal_handle_care_lbl"), text: sel.avoid,  color: C.textDim },
              ].map(row => (
                <div key={row.label} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 16, flexShrink: 0, marginTop: 2 }}>{row.icon}</span>
                  <div>
                    <div style={{ fontSize: 10, color: C.textDim, textTransform: "uppercase" as const, letterSpacing: "0.1em", marginBottom: 3 }}>{row.label}</div>
                    <div style={{ fontSize: 13, color: row.color, lineHeight: 1.65 }}>{row.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!sel && (
        <p style={{ fontSize: 12, color: C.textMuted, textAlign: "center" as const, marginTop: 14 }}>{t("kaal_tap_day")}</p>
      )}
    </div>
  );
}

// ── ChapterView — Venus cycle + dasha + profile strip ─────────────────────────
function ChapterView({ briefing, profile, path }: { briefing: VedicBriefing; profile: LensProfile | null; path: VedicPath }) {
  const a = ACCENT[path];
  const { t } = useLanguage();
  const b = briefing;
  const venusParts = (b.venusPhase || "").split(" — ");
  const venusLabel = venusParts[0] || "";
  const venusDesc  = venusParts[1] || "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Current life chapter */}
      {b.dasha?.chapterText && (
        <div style={{ background: `linear-gradient(135deg, rgba(120,84,155,0.08), rgba(227,176,75,0.05))`, border: `1px solid rgba(120,84,155,0.2)`, borderRadius: 14, padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 18 }}>🌊</span>
            <div style={{ fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" as const, color: C.textDim, fontWeight: 600 }}>Your Current Chapter</div>
          </div>
          <div style={{ fontSize: 14, color: C.text, lineHeight: 1.85, fontFamily: serif, fontStyle: "italic" }}>
            "{b.dasha.chapterText}"
          </div>
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" as const }}>
            <div style={{ padding: "5px 12px", borderRadius: 20, background: "rgba(120,84,155,0.1)", border: `1px solid rgba(120,84,155,0.22)`, fontSize: 11, color: C.indigo }}>
              {b.dasha.lord} cycle
            </div>
            <div style={{ padding: "5px 12px", borderRadius: 20, background: C.surface2, border: `1px solid ${C.border}`, fontSize: 11, color: C.textDim }}>
              {b.dasha.yearsLeft} yrs remaining
            </div>
          </div>
        </div>
      )}

      {/* Venus phase */}
      {b.venusPhase && (
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 20 }}>♀</span>
            <div style={{ fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" as const, color: C.textDim, fontWeight: 600 }}>{t("kaal_venus_cycle")}</div>
          </div>
          <div style={{ fontSize: 14, color: a.main, fontWeight: 500, marginBottom: venusDesc ? 6 : 0 }}>{venusLabel}</div>
          {venusDesc && <div style={{ fontSize: 12, color: C.textDim, lineHeight: 1.7 }}>{venusDesc}</div>}
        </div>
      )}

      {/* Profile strip — Moon · Star · Cycle */}
      {(profile?.rashi || profile?.nakshatra || b.dasha?.lord) && (
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, color: C.textDim, letterSpacing: "0.15em", textTransform: "uppercase" as const, marginBottom: 14 }}>Your Cosmic Profile</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {profile?.rashi && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: C.textDim }}>🌕 Moon sign</span>
                <span style={{ fontSize: 13, color: C.text, fontWeight: 500 }}>{profile.rashi}</span>
              </div>
            )}
            {profile?.nakshatra && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: C.textDim }}>⭐ Birth star</span>
                <span style={{ fontSize: 13, color: C.text, fontWeight: 500 }}>{profile.nakshatra}</span>
              </div>
            )}
            {b.dasha?.lord && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: C.textDim }}>🌊 Current cycle</span>
                <span style={{ fontSize: 13, color: a.main, fontWeight: 500 }}>{b.dasha.lord} · {b.dasha.yearsLeft} yrs left</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Screen 5: Briefing — 3-tab dashboard ─────────────────────────────────────
function BriefingScreen({ briefing, loading, error, onHome, onRetry, path, profile }: {
  briefing: VedicBriefing | null; loading: boolean; error: "login" | "error" | null;
  onHome: () => void; onRetry: () => void; path: VedicPath; profile: LensProfile | null;
}) {
  const { t, language } = useLanguage();
  const { token } = useUserAuth();
  const { data: goalsData } = useQuery<any[]>({
    queryKey: ["/api/arya/goals", token],
    enabled: !!token,
    queryFn: async () => {
      if (!token) return [];
      const r = await fetch("/api/arya/goals", { headers: { "x-user-token": token } });
      return r.ok ? r.json() : [];
    },
  });
  const [doneGoals, setDoneGoals] = useState<Set<number>>(new Set());
  const [tab, setTab] = useState<"today" | "week" | "chapter">("today");
  const a = ACCENT[path];

  const toneColors = {
    good:    { bg: "rgba(25,99,79,0.06)",  border: "rgba(25,99,79,0.15)",  bar: C.teal,    label: C.teal },
    caution: { bg: "rgba(227,176,75,0.06)",  border: "rgba(227,176,75,0.15)",  bar: C.saffron, label: C.saffron },
    watch:   { bg: "rgba(181,86,47,0.06)", border: "rgba(181,86,47,0.15)", bar: C.rose,    label: C.rose },
  };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
      <div style={{ fontSize: 36, animation: "vl-pulse 2s ease-in-out infinite" }}>
        {path === "western" ? "⭐" : path === "vedic" ? "🪐" : "🌐"}
      </div>
      <p style={{ color: C.textDim, fontSize: 14 }}>
        {path === "neutral" ? t("kaal_loading_neutral") : t("kaal_loading_signals")}
      </p>
    </div>
  );

  if (!briefing) {
    const isLogin = error === "login";
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, background: C.bg }}>
        <div style={{ fontSize: 44 }}>{isLogin ? "🔐" : "🌙"}</div>
        <div style={{ fontFamily: serif, fontSize: 20, color: C.text, textAlign: "center" as const }}>
          {isLogin ? t("kaal_login_title") : t("kaal_error_title")}
        </div>
        <div style={{ fontSize: 13, color: C.textDim, textAlign: "center" as const, maxWidth: 280, lineHeight: 1.7 }}>
          {isLogin ? t("kaal_login_desc") : t("kaal_error_desc")}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          {!isLogin && (
            <button onClick={onRetry} style={{ padding: "11px 24px", borderRadius: 24, border: "none", background: C.teal, color: "var(--arya-primary-foreground)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: sans }}>
              {t("kaal_try_again")}
            </button>
          )}
          <button onClick={onHome} style={{ padding: "11px 24px", borderRadius: 24, border: `1px solid ${C.border2}`, background: "transparent", color: C.textDim, fontSize: 13, cursor: "pointer", fontFamily: sans }}>
            {t("kaal_back_arya")}
          </button>
        </div>
      </div>
    );
  }

  const b = briefing;
  const goalsArr = Array.isArray(goalsData) ? goalsData : (goalsData as any)?.goals || [];
  const activeGoals = goalsArr.filter((g: any) => g.isActive).slice(0, 4);

  const TABS: Array<{ key: "today" | "week" | "chapter"; label: string; icon: string }> = [
    { key: "today",   label: t("kaal_tab_today"),   icon: "☀️" },
    { key: "week",    label: t("kaal_tab_week"),    icon: "📅" },
    { key: "chapter", label: t("kaal_tab_chapter"), icon: "🌊" },
  ];

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ background: `linear-gradient(180deg, ${a.dim} 0%, transparent 100%)`, borderBottom: `1px solid ${C.border}`, padding: "24px 24px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: C.textDim, letterSpacing: "0.06em" }}>{todayStr()}</div>
          <PathBadge path={path} />
        </div>
          <div style={{ fontFamily: serif, fontSize: 32, fontWeight: 500, letterSpacing: "-0.04em", lineHeight: 1.1, color: C.text, marginBottom: 8 }}>
          {greetingTime(language)},<br /><span style={{ color: a.main }}>{b.userName}.</span>
        </div>
        <div style={{ fontSize: 13, color: C.textDim }}>{t("kaal_today_looks")}</div>

        {/* Ticker — all paths */}
        {(b.planetaryPills || []).length > 0 && path !== "neutral" && (
          <CosmicTicker pills={b.planetaryPills} path={path} />
        )}
        {path === "neutral" && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" as const, marginTop: 12 }}>
            <div style={{ padding: "6px 12px", borderRadius: 20, border: `1px solid ${a.border}`, color: a.main, background: a.dim, fontSize: 12 }}>{t("kaal_best_window_chip")}</div>
            <div style={{ padding: "6px 12px", borderRadius: 20, border: `1px solid ${C.border}`, color: C.textDim, background: C.surface2, fontSize: 12 }}>{t("kaal_energy_rising")}</div>
          </div>
        )}
      </div>

      {/* ── Tab bar ────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, background: C.surface, position: "sticky" as const, top: 0, zIndex: 10 }}>
        {TABS.map(tp => (
          <button key={tp.key} onClick={() => setTab(tp.key)} data-testid={`tab-${tp.key}`}
            style={{
              flex: 1, padding: "12px 4px", border: "none", background: "transparent", cursor: "pointer",
              fontFamily: sans, fontSize: 12, fontWeight: tab === tp.key ? 700 : 400,
              color: tab === tp.key ? a.main : C.textDim,
              borderBottom: `2px solid ${tab === tp.key ? a.main : "transparent"}`,
              transition: "all 0.2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            }}>
            <span style={{ fontSize: 15 }}>{tp.icon}</span>
            <span>{tp.label}</span>
          </button>
        ))}
      </div>

      {/* ── Tab content ────────────────────────────────────────────────────── */}
      <div style={{ padding: "20px 24px 90px", maxWidth: 460, margin: "0 auto", width: "100%" }}>

        {/* TODAY TAB */}
        {tab === "today" && (
          <>
            {/* ARYA insight */}
            <div style={{ background: a.dim, border: `1px solid ${a.border}`, borderRadius: 14, padding: 16, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: `linear-gradient(135deg, ${a.main}, color-mix(in srgb, ${a.main} 53%, transparent))`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "var(--arya-primary-foreground)", fontWeight: 700 }}>A</div>
                <div style={{ fontSize: 11, color: a.main, letterSpacing: "0.08em" }}>ARYA · {path === "neutral" ? t("kaal_personal_insight") : t("kaal_blended_insight")}</div>
              </div>
              <div style={{ fontSize: 14, color: C.text, lineHeight: 1.75 }}
                dangerouslySetInnerHTML={{ __html: (b.aryaInsight || "").replace(/\*\*(.*?)\*\*/g, `<strong style="color:${a.main}">$1</strong>`) }} />
            </div>

            {/* Timing window */}
            <div style={{ background: `linear-gradient(135deg, ${a.dim}, rgba(120,84,155,0.06))`, border: `1px solid ${a.border}`, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 22 }}>⏰</span>
                <div>
                  <div style={{ fontSize: 11, color: C.textDim, marginBottom: 2 }}>{t("kaal_best_window")}</div>
                  <div style={{ fontSize: 16, color: a.main, fontWeight: 600, letterSpacing: "0.05em" }}>{b.muhurat?.startTime ?? "—"} – {b.muhurat?.endTime ?? "—"}</div>
                </div>
              </div>
              <div style={{ fontSize: 11, color: C.textDim, textAlign: "right" as const, maxWidth: 110 }}>{t("kaal_window_for")} {b.muhurat?.purpose ?? "important tasks"}</div>
            </div>

            {/* Cosmic cards — Western + Vedic */}
            {path !== "neutral" && (
              <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 18 }}>{path === "western" ? "⭐" : "🪐"}</span>
                  <div style={{ fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" as const, color: C.textDim, fontWeight: 600 }}>
                    {path === "western" ? t("kaal_week_energy") : t("kaal_todays_guidance")}
                  </div>
                  <div style={{ marginLeft: "auto", fontSize: 9, padding: "3px 8px", borderRadius: 10, color: a.main, background: a.dim, border: `1px solid ${a.border}`, letterSpacing: "0.08em", textTransform: "uppercase" as const }}>{t("kaal_arya_lens")}</div>
                </div>
                <div style={{ padding: 16 }}>
                  {(b.cosmicCards || []).map((card, i) => {
                    const tc = toneColors[card.tone] || toneColors.caution;
                    return (
                      <div key={i} style={{ borderRadius: 12, padding: 14, marginBottom: 10, position: "relative" as const, overflow: "hidden", background: tc.bg, border: `1px solid ${tc.border}` }}>
                        <div style={{ position: "absolute" as const, left: 0, top: 0, bottom: 0, width: 3, background: tc.bar }} />
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                          <span style={{ fontSize: 13 }}>{card.tone === "good" ? "✦" : "◈"}</span>
                          <div style={{ fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" as const, color: tc.label }}>{card.label}</div>
                        </div>
                        <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, fontStyle: "italic", fontFamily: serif }}>{card.text}</div>
                      </div>
                    );
                  })}
                  {[
                    { emoji: "💰", label: t("kaal_money"),         text: b.guidance?.money ?? "" },
                    { emoji: "❤️", label: t("kaal_relationships"), text: b.guidance?.relationships ?? "" },
                    { emoji: "🏃", label: t("kaal_body_energy"),   text: b.guidance?.body ?? "" },
                  ].map((row, i, arr) => (
                    <div key={row.label} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                      <span style={{ fontSize: 20, flexShrink: 0, marginTop: 2 }}>{row.emoji}</span>
                      <div>
                        <div style={{ fontSize: 11, color: C.textDim, marginBottom: 3 }}>{row.label}</div>
                        <div style={{ fontSize: 13, color: C.text, lineHeight: 1.6 }}>{row.text}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Neutral: pattern card */}
            {path === "neutral" && (
              <div style={{ background: C.surface, border: `1px solid ${a.border}`, borderRadius: 16, overflow: "hidden", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 18 }}>📊</span>
                  <div style={{ fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" as const, color: C.textDim, fontWeight: 600 }}>{t("kaal_pattern_today")}</div>
                  <div style={{ marginLeft: "auto", fontSize: 9, padding: "3px 8px", borderRadius: 10, color: a.main, background: a.dim, border: `1px solid ${a.border}`, letterSpacing: "0.08em", textTransform: "uppercase" as const }}>{t("kaal_data_backed")}</div>
                </div>
                <div style={{ padding: 16 }}>
                  {[
                    { emoji: "💰", label: t("kaal_money"),         text: b.guidance?.money ?? "" },
                    { emoji: "❤️", label: t("kaal_relationships"), text: b.guidance?.relationships ?? "" },
                    { emoji: "🏃", label: t("kaal_energy_focus"),  text: b.guidance?.body ?? "" },
                  ].map((row, i, arr) => (
                    <div key={row.label} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                      <span style={{ fontSize: 20, flexShrink: 0, marginTop: 2 }}>{row.emoji}</span>
                      <div>
                        <div style={{ fontSize: 11, color: C.textDim, marginBottom: 3 }}>{row.label}</div>
                        <div style={{ fontSize: 13, color: C.text, lineHeight: 1.6 }}>{row.text}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Goals */}
            {activeGoals.length > 0 && (
              <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 18 }}>🎯</span>
                  <div style={{ fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" as const, color: C.textDim, fontWeight: 600 }}>{t("kaal_focus_today")}</div>
                </div>
                <div style={{ padding: "0 16px" }}>
                  {activeGoals.map((g: any) => {
                    const done = doneGoals.has(g.id);
                    return (
                      <div key={g.id} onClick={() => setDoneGoals(prev => { const s = new Set(prev); done ? s.delete(g.id) : s.add(g.id); return s; })}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: `1px solid ${C.border}`, cursor: "pointer" }}>
                        <div style={{ width: 20, height: 20, borderRadius: 6, border: `1.5px solid ${done ? C.teal : C.border2}`, flexShrink: 0, background: done ? C.teal : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", fontSize: 11, color: "white" }}>
                          {done ? "✓" : ""}
                        </div>
                        <div style={{ fontSize: 13, color: done ? C.textDim : C.text, flex: 1, textDecoration: done ? "line-through" : "none" }}>{g.title}</div>
                        {g.streak > 0 && <div style={{ fontSize: 11, color: C.saffron }}>🔥 {g.streak}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ask ARYA about today */}
            <div style={{ padding: "8px 0 4px" }}>
              <button
                data-testid="button-kaal-ask-arya"
                onClick={() => {
                  const hour = new Date().getHours();
                  const win = b.muhurat ? `${b.muhurat.startTime} – ${b.muhurat.endTime}` : "your peak window";
                  const theme = b.aryaInsight?.slice(0, 40) || "clarity";
                  let q: string;
                  if (hour >= 5 && hour < 9) q = `My KAAL peak today is ${win}. How should I use it — what's the most important thing to put in that window?`;
                  else if (hour >= 9 && hour < 12) q = `I'm in my KAAL peak window right now (${win}). What should I be doing?`;
                  else if (hour >= 12 && hour < 16) q = `My KAAL peak has passed. Based on my timing today — what's the best use of my afternoon?`;
                  else if (hour >= 16 && hour < 20) q = `Looking at my KAAL for today — what should I close out before the day ends?`;
                  else q = `Based on my KAAL — today's energy has passed. What should I carry into tomorrow?`;
                  localStorage.setItem("arya_prefill", q);
                  onHome();
                }}
                style={{
                  width: "100%", padding: "16px 20px", borderRadius: 16, cursor: "pointer",
                  background: "var(--arya-primary)",
                  border: `1px solid rgba(25,99,79,0.25)`, display: "flex", alignItems: "center",
                  gap: 12, fontFamily: sans, boxShadow: "0 4px 20px rgba(25,99,79,0.2)",
                  transition: "all 0.25s ease",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(25,99,79,0.45)"; (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(25,99,79,0.25)"; (e.currentTarget as HTMLButtonElement).style.transform = "none"; }}
              >
                <span style={{ fontSize: 20, flexShrink: 0 }}>💬</span>
                <span style={{ fontSize: 15, fontWeight: 600, color: "var(--arya-primary-foreground)", flex: 1, textAlign: "left" as const }}>Ask ARYA about today</span>
                <span style={{ fontSize: 18, color: "var(--arya-primary-foreground)" }}>→</span>
              </button>
              <p style={{ fontSize: 11, color: "var(--arya-text-subtle)", textAlign: "center" as const, marginTop: 8, fontStyle: "italic" }}>
                ARYA already knows your timing for today
              </p>
            </div>

            <div style={{ height: 8 }} />
            <button onClick={onHome} style={{ width: "100%", padding: "14px 16px", borderRadius: 14, background: "transparent", border: `1px solid ${C.border}`, color: C.textDim, fontFamily: sans, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Home size={16} /> {t("kaal_back_home")}
            </button>
          </>
        )}

        {/* THIS WEEK TAB */}
        {tab === "week" && (
          <>
            <WeekView weekDays={b.weekDays || []} path={path} />
            <div style={{ height: 20 }} />
            <button onClick={onHome} style={{ width: "100%", padding: "14px 16px", borderRadius: 14, background: "transparent", border: `1px solid ${C.border}`, color: C.textDim, fontFamily: sans, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Home size={16} /> {t("kaal_back_home")}
            </button>
          </>
        )}

        {/* YOUR CHAPTER TAB */}
        {tab === "chapter" && (
          <>
            <ChapterView briefing={b} profile={profile} path={path} />
            <div style={{ height: 20 }} />
            <button onClick={onHome} style={{ width: "100%", padding: "14px 16px", borderRadius: 14, background: "transparent", border: `1px solid ${C.border}`, color: C.textDim, fontFamily: sans, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Home size={16} /> {t("kaal_back_home")}
            </button>
          </>
        )}

      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function VedicLensPage() {
  const [, setLocation] = useLocation();
  const { token, isLoggedIn } = useUserAuth();
  const { t } = useLanguage();

  const [screen,            setScreen]            = useState<VedicScreen>("path");
  const [path,              setPath]              = useState<VedicPath>("vedic");
  const [selectedWestern,   setSelectedWestern]   = useState("");
  const [selectedRashi,     setSelectedRashi]     = useState("");
  const [birthDate,         setBirthDate]         = useState("");
  const [birthPlace,        setBirthPlace]        = useState("");
  const [birthTimeApprox,   setBirthTimeApprox]   = useState("");
  const [birthTimeExact,    setBirthTimeExact]    = useState("");
  const [saving,            setSaving]            = useState(false);
  const [profile,           setProfile]           = useState<LensProfile | null>(null);
  const [briefing,          setBriefing]          = useState<VedicBriefing | null>(null);
  const [briefingLoading,   setBriefingLoading]   = useState(false);
  const [briefingError,     setBriefingError]     = useState<"login" | "error" | null>(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Nunito:wght@300;400;500;600&display=swap";
    document.head.appendChild(link);
    const style = document.createElement("style");
    style.textContent = `@keyframes vl-pulse{0%,100%{opacity:0.7}50%{opacity:1}}@keyframes vl-twinkle{0%,100%{opacity:var(--min-op,0.1)}50%{opacity:var(--max-op,0.5)}}@keyframes ticker-scroll{0%{transform:translateY(-50%) translateX(0)}100%{transform:translateY(-50%) translateX(-50%)}}`;
    document.head.appendChild(style);
    return () => { try { document.head.removeChild(link); document.head.removeChild(style); } catch {} };
  }, []);

  // Load saved profile on mount — skip setup if already completed
  useEffect(() => {
    if (!token || !isLoggedIn) return;
    fetch("/api/user/vedic-lens", { headers: { "x-user-token": token } })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.vedicLensEnabled) {
          if (data.birthDate) setBirthDate(data.birthDate);
          if (data.birthPlace) setBirthPlace(data.birthPlace);
          if (data.birthTimeApprox) setBirthTimeApprox(data.birthTimeApprox);
          if (data.rashi) setSelectedRashi(data.rashi);
          setBriefingLoading(true);
          setScreen("briefing");
          fetchBriefing();
        }
      })
      .catch(() => {});
  }, [token, isLoggedIn]);

  const stars = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
    id: i, left: `${(i * 17 + 7) % 100}%`, top: `${(i * 23 + 11) % 100}%`,
    size: i % 3 === 0 ? 1.5 : 1, dur: `${2 + (i % 4)}s`, delay: `${-(i % 5) * 0.8}s`,
    minOp: 0.04, maxOp: 0.14 + (i % 3) * 0.10,
  })), []);

  const saveProfile = useCallback(async () => {
    if (!token || !isLoggedIn) return;
    setSaving(true);
    try {
      const res = await fetch("/api/user/vedic-lens", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-token": token },
        body: JSON.stringify({
          path,
          westernSign: selectedWestern,
          rashi: selectedRashi || (selectedWestern ? WESTERN_TO_VEDIC[selectedWestern] : ""),
          birthDate, birthPlace, birthTimeApprox, birthTimeExact,
        }),
      });
      const data = await res.json();
      if (res.ok && data.profile) setProfile(data.profile);
    } catch {}
    setSaving(false);
  }, [token, isLoggedIn, path, selectedWestern, selectedRashi, birthDate, birthPlace, birthTimeApprox, birthTimeExact]);

  const fetchBriefing = useCallback(async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    setBriefing(null);
    try {
      const headers: Record<string, string> = {};
      if (token) headers["x-user-token"] = token;
      const res = await fetch("/api/user/vedic-briefing", { headers });
      if (res.ok) {
        const data = await res.json();
        setBriefing(data);
      } else if (res.status === 401) {
        setBriefingError("login");
      } else {
        setBriefingError("error");
      }
    } catch {
      setBriefingError("error");
    }
    setBriefingLoading(false);
  }, [token]);

  const goTo = async (next: VedicScreen) => {
    if (next === "ready") await saveProfile();
    if (next === "briefing") {
      setBriefingLoading(true);
      setScreen("briefing");
      fetchBriefing();
      return;
    }
    setScreen(next);
  };

  const handlePathSelect = (p: VedicPath) => {
    setPath(p);
    setScreen(p === "neutral" ? "birth" : "sign");
  };

  const backFromSign  = () => setScreen("path");
  const backFromBirth = () => setScreen(path === "neutral" ? "path" : "sign");

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: sans, position: "relative" }}>
      {/* Star field */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
        {stars.map(s => (
          <div key={s.id} style={{ position: "absolute", borderRadius: "50%", background: "white", left: s.left, top: s.top, width: s.size, height: s.size, animation: `vl-twinkle ${s.dur} ease-in-out infinite`, animationDelay: s.delay, "--min-op": s.minOp, "--max-op": s.maxOp } as any} />
        ))}
      </div>
      <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(120,84,155,0.05) 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />

      <div style={{ position: "relative", zIndex: 1 }}>

        {/* Setup screens — animated slide transitions */}
        {(screen === "path" || screen === "sign" || screen === "birth") && (
          <AnimatePresence mode="wait">
            <motion.div key={screen} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}>
              {screen === "path" && <PathSelectionScreen onSelect={handlePathSelect} />}
              {screen === "sign" && path === "western" && (
                <WesternSignScreen
                  selected={selectedWestern} onSelect={setSelectedWestern}
                  selectedRashi={selectedRashi} onSelectRashi={setSelectedRashi}
                  onBack={backFromSign} onContinue={() => setScreen("birth")} />
              )}
              {screen === "sign" && path === "vedic" && (
                <VedicRashiScreen
                  selected={selectedRashi} onSelect={setSelectedRashi}
                  onBack={backFromSign} onContinue={() => setScreen("birth")} />
              )}
              {screen === "birth" && (
                <BirthScreen
                  path={path}
                  birthDate={birthDate}       setBirthDate={setBirthDate}
                  birthPlace={birthPlace}     setBirthPlace={setBirthPlace}
                  birthTimeApprox={birthTimeApprox} setBirthTimeApprox={setBirthTimeApprox}
                  birthTimeExact={birthTimeExact}   setBirthTimeExact={setBirthTimeExact}
                  onBack={backFromBirth}
                  onContinue={() => goTo("ready")}
                  onSkip={() => goTo("ready")}
                  saving={saving} />
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Result screens — free scroll, no animation wrapper constraining height */}
        {screen === "ready" && (
          <ReadyScreen
            path={path} profile={profile}
            westernSign={selectedWestern} selectedRashi={selectedRashi}
            onBack={() => setScreen("birth")} onContinue={() => goTo("briefing")} />
        )}
        {screen === "briefing" && (
          <BriefingScreen
            briefing={briefing} loading={briefingLoading} error={briefingError}
            onHome={() => setLocation("/")} onRetry={fetchBriefing} path={path} profile={profile} />
        )}

      </div>
    </div>
  );
}
