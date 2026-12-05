// Pricing content shared by the pricing page (client) and the server-rendered
// pricing summary, so search engines and visitors see the same plans.

export type Region  = "india" | "intl";
export type PlanId  = "free" | "core" | "pro" | "elite";

export interface PlanPrice {
  monthly: number;
  annual: number;
  annualMonthly: number;
  currency: string;
  symbol: string;
}

export const PRICES: Record<Region, Record<PlanId, PlanPrice>> = {
  india: {
    free:  { monthly: 0,   annual: 0,      annualMonthly: 0,    currency: "INR", symbol: "₹" },
    core:  { monthly: 249, annual: 2490,   annualMonthly: 207,  currency: "INR", symbol: "₹" },
    pro:   { monthly: 499, annual: 4990,   annualMonthly: 416,  currency: "INR", symbol: "₹" },
    elite: { monthly: 999, annual: 9990,   annualMonthly: 833,  currency: "INR", symbol: "₹" },
  },
  intl: {
    free:  { monthly: 0,    annual: 0,     annualMonthly: 0,    currency: "USD", symbol: "$" },
    core:  { monthly: 4.99, annual: 39.99, annualMonthly: 3.33, currency: "USD", symbol: "$" },
    pro:   { monthly: 7.99, annual: 64,    annualMonthly: 5.33, currency: "USD", symbol: "$" },
    elite: { monthly: 14.99,annual: 119,   annualMonthly: 9.92, currency: "USD", symbol: "$" },
  },
};

export const PLAN_CONTENT = [
  {
    id: "free" as PlanId,
    name: "Free",
    tagline: "Try ARYA. No pressure.",
    badge: null,
    highlight: false,
    features: [
      "20 conversations per day",
      "Up to 3 goals",
      "2 thinking modes",
      "Hard conversation rehearsal",
      "Mood check-ins",
      "All 11 Indian languages",
      "KAAL & Prana",
      "Document scan — read & explain",
    ],
  },
  {
    id: "core" as PlanId,
    name: "Core",
    tagline: "ARYA that knows you.",
    badge: "Most Popular",
    highlight: false,
    features: [
      "Unlimited conversations",
      "Voice in 11 Indian languages — 150 min/month",
      "10 goals with smart check-ins",
      "All 7 thinking modes",
      "Voice Notes — speak, ARYA summarises",
      "30-day memory",
      "Weekly Review letter",
      "Morning briefing",
      "Health tracking (Prana)",
      "Document Intelligence — 10 docs/day · 15MB",
    ],
  },
  {
    id: "pro" as PlanId,
    name: "Pro",
    tagline: "ARYA that thinks with you.",
    badge: "Best Value",
    highlight: true,
    features: [
      "Everything in Core",
      "500 min voice / month",
      "Unlimited goals",
      "1-year memory",
      "Niti — Business thinking + Decision Records",
      "Market Lens",
      "KAAL full 3-tab dashboard",
      "Document Intelligence — Unlimited · 25MB",
      "PPT generation (.pptx download)",
      "Multi-file upload (up to 10 at once)",
      "Early access to new features",
    ],
  },
  {
    id: "elite" as PlanId,
    name: "Elite",
    tagline: "All of ARYA. Unrestricted.",
    badge: "Full Access",
    highlight: false,
    features: [
      "Everything in Pro",
      "Unlimited voice",
      "Lifetime memory",
      "Drishya — personal stories",
      "Priority response speed",
      "KAAL Full Vedic experience",
      "Monthly life review session",
      "Document Intelligence — Unlimited · 50MB",
      "Document history across sessions",
    ],
  },
];

export const FEATURES: Array<{ label: string; free: string | boolean; core: string | boolean; pro: string | boolean; elite: string | boolean; note?: string }> = [
  { label: "Daily conversations",              free: "20/day",      core: "Unlimited",      pro: "Unlimited",         elite: "Unlimited"         },
  { label: "Memory",                           free: "Resets daily",core: "30 days",        pro: "1 year",            elite: "Lifetime"          },
  { label: "Goals",                            free: "3",           core: "10 + check-ins", pro: "Unlimited",         elite: "Unlimited"         },
  { label: "Hard conversation rehearsal",      free: true,          core: true,             pro: true,                elite: true                },
  { label: "Thinking modes",                   free: "2 modes",     core: "All 7",          pro: "All 7",             elite: "All 7"             },
  { label: "KAAL & Prana",                     free: true,          core: true,             pro: true,                elite: true                },
  { label: "Voice input",                      free: false,         core: "150 min/month",  pro: "500 min/month",     elite: "Unlimited",        note: "Above 500 min on Pro: ₹2/min (India). Capped at ₹200/month extra." },
  { label: "Voice Notes",                      free: false,         core: true,             pro: true,                elite: true                },
  { label: "Weekly Review",                    free: false,         core: true,             pro: true,                elite: true                },
  { label: "Morning Briefing",                 free: false,         core: true,             pro: true,                elite: true                },
  { label: "25 languages",                     free: true,          core: true,             pro: true,                elite: true                },
  { label: "Document scan (read + explain)",   free: true,          core: true,             pro: true,                elite: true                },
  { label: "Document Intelligence",            free: false,         core: "10/day · 15MB",  pro: "Unlimited · 25MB",  elite: "Unlimited · 50MB", note: "Extract tasks → Goals · Dates → Reminders · Exam questions · Key terms" },
  { label: "PPT generation (.pptx)",           free: false,         core: false,            pro: true,                elite: true                },
  { label: "Multi-file upload",                free: false,         core: false,            pro: "Up to 10",          elite: "Unlimited"         },
  { label: "Document history",                 free: false,         core: false,            pro: false,               elite: true                },
  { label: "Niti — Business Mind",             free: false,         core: false,            pro: true,                elite: true                },
  { label: "Market Lens",                      free: false,         core: false,            pro: true,                elite: true                },
  { label: "Drishya stories",                  free: false,         core: false,            pro: false,               elite: true                },
  { label: "Priority response",                free: false,         core: false,            pro: false,               elite: true                },
  { label: "Monthly life review",              free: false,         core: false,            pro: false,               elite: true                },
  { label: "Early access",                     free: false,         core: false,            pro: true,                elite: true                },
];

export const FAQS = [
  { q: "What is Document Intelligence?",
    a: "Document Intelligence is ARYA's ability to read any document you upload — PDF, image, handwritten notes, printed text in any Indian language — and turn it into action. ARYA extracts tasks (save as goals in one tap), finds dates (set reminders in one tap), generates exam questions from study material, and pulls out key terms. Free plan gets read + explain only. Core and above get the full extraction and saving features." },
  { q: "What is voice metering on Pro?",
    a: "Pro includes 500 voice minutes per month — enough for most users. If you go over, you're charged ₹2/minute (India) only for the extra minutes, capped at ₹200/month. Core includes 150 minutes. Most users never exceed either limit." },
  { q: "Can I switch between India and international billing?",
    a: "India billing is in INR via Razorpay. International billing is in USD via Paddle. If you move countries, contact support and we'll migrate your subscription." },
  { q: "What's the difference between monthly and annual?",
    a: "Annual billing saves you 33% compared to paying monthly (India plans get 2 months free — same saving). You're charged once upfront. Annual subscribers also have significantly lower churn — it's our way of rewarding long-term commitment." },
  { q: "What is the Elite monthly life review?",
    a: "Once a month, ARYA generates a deep personal report — goals, mood patterns, key decisions, wins and misses — all woven into a narrative you can read and reflect on. It's the kind of review a personal coach would prepare." },
  { q: "Can I cancel anytime?",
    a: "Yes. Cancel from your account settings with one tap. Monthly plans end at the billing period. Annual plans are non-refundable but we'll always honour a genuine hardship request." },
];
