// ─────────────────────────────────────────────────────────────────────────────
//  Server-rendered HTML for the public pages.
//
//  The server places this markup inside <div id="root"> on the first response
//  so visitors without JavaScript and search engines can read the page. When
//  the app loads, React replaces it with the interactive page.
//
//  Privacy and Terms render the real page components. Home and Pricing render
//  a simplified version built from the same text the app uses.
// ─────────────────────────────────────────────────────────────────────────────
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsAndConditions from "@/pages/TermsAndConditions";
import { PRICES, PLAN_CONTENT, FEATURES, FAQS } from "@shared/pricing-content";
import { PUBLIC_PAGES } from "@shared/seo-pages";

function PublicNav() {
  return (
    <nav aria-label="ARYA" className="flex flex-wrap gap-4 text-sm text-emerald-700 mt-10">
      <a href="/">Home</a>
      <a href="/pricing">Pricing</a>
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
    </nav>
  );
}

function HomeStatic() {
  return (
    <main className="min-h-screen bg-[#f8f7f2] text-gray-900">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <p className="text-xs font-semibold tracking-widest text-emerald-700 uppercase">ARYA · VARAH Group</p>
        <h1 className="text-3xl font-bold mt-2">ARYA — Your Personal Thinking &amp; Growth Assistant</h1>
        <p className="text-base text-gray-700 mt-4">{PUBLIC_PAGES["/"].description}</p>

        <h2 className="text-xl font-semibold mt-10">What&apos;s on your mind?</h2>
        <p className="text-gray-700 mt-2">Your day, a thought, or something you just need to talk through.</p>

        <h2 className="text-xl font-semibold mt-10">What ARYA helps you do</h2>
        <ul className="list-disc pl-6 mt-3 space-y-2 text-gray-700">
          <li><strong>Think clearly</strong> — reason through decisions, weigh options and see a problem from more than one angle.</li>
          <li><strong>Set goals</strong> — turn an intention into a goal with steps, check-ins and reminders.</li>
          <li><strong>Stay disciplined</strong> — keep track of streaks and commitments, with gentle check-ins.</li>
          <li><strong>Reflect daily</strong> — mood check-ins, a quiet minute, and a weekly review of how things went.</li>
          <li><strong>Practise hard conversations</strong> — rehearse a difficult talk before you have it.</li>
          <li><strong>Talk by voice</strong> — speak to ARYA in English and Indian languages (voice minutes on paid plans).</li>
        </ul>

        <h2 className="text-xl font-semibold mt-10">Plans</h2>
        <p className="text-gray-700 mt-2">
          Start free. Paid plans add voice, longer memory and more tools.{" "}
          <a className="text-emerald-700 underline" href="/pricing">See pricing</a>.
        </p>

        <h2 className="text-xl font-semibold mt-10">Your data</h2>
        <p className="text-gray-700 mt-2">
          Your conversations are private to your account and you can delete your data at any time.{" "}
          <a className="text-emerald-700 underline" href="/privacy">Read the privacy policy</a>.
        </p>

        <PublicNav />
      </div>
    </main>
  );
}

function formatInr(amount: number): string {
  return amount === 0 ? "₹0" : `₹${amount.toLocaleString("en-IN")}`;
}

function PricingStatic() {
  const india = PRICES.india;
  return (
    <main className="min-h-screen bg-white text-gray-900">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold">ARYA plans and pricing</h1>
        <p className="text-gray-700 mt-3">
          Prices for India, in INR, paid through Razorpay. Annual billing includes 2 months free.
        </p>

        <div className="grid gap-6 mt-8 sm:grid-cols-2">
          {PLAN_CONTENT.map((plan) => {
            const price = india[plan.id];
            return (
              <section key={plan.id} className="rounded-2xl border border-gray-200 p-5">
                <h2 className="text-xl font-semibold">{plan.name}</h2>
                <p className="text-sm text-gray-600">{plan.tagline}</p>
                <p className="mt-3 text-lg font-bold">
                  {price.monthly === 0
                    ? "Free"
                    : `${formatInr(price.monthly)}/month · ${formatInr(price.annual)}/year`}
                </p>
                <ul className="list-disc pl-5 mt-3 space-y-1 text-sm text-gray-700">
                  {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
                </ul>
              </section>
            );
          })}
        </div>

        <h2 className="text-xl font-semibold mt-12">Compare plans</h2>
        <table className="w-full mt-4 text-sm border-collapse">
          <thead>
            <tr>
              <th className="text-left p-2 border-b">Feature</th>
              {PLAN_CONTENT.map((plan) => <th key={plan.id} className="p-2 border-b">{plan.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((row) => (
              <tr key={row.label}>
                <td className="p-2 border-b">{row.label}</td>
                {(["free", "core", "pro", "elite"] as const).map((id) => {
                  const value = row[id];
                  return (
                    <td key={id} className="p-2 border-b text-center">
                      {value === true ? "Included" : value === false ? "—" : value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="text-xl font-semibold mt-12">Frequently asked questions</h2>
        <dl className="mt-4 space-y-4">
          {FAQS.map((faq) => (
            <div key={faq.q}>
              <dt className="font-semibold">{faq.q}</dt>
              <dd className="text-gray-700 mt-1">{faq.a}</dd>
            </div>
          ))}
        </dl>

        <PublicNav />
      </div>
    </main>
  );
}

const STATIC_PAGES: Record<string, () => ReactElement> = {
  "/": () => <HomeStatic />,
  "/pricing": () => <PricingStatic />,
  "/privacy": () => <PrivacyPolicy />,
  "/terms": () => <TermsAndConditions />,
};

export const STATIC_PAGE_PATHS = Object.keys(STATIC_PAGES);

/** Returns the static HTML for a public page, or null for any other path. */
export function renderStaticPage(path: string): string | null {
  const render = STATIC_PAGES[path];
  if (!render) return null;
  return renderToStaticMarkup(<Router ssrPath={path}>{render()}</Router>);
}

/** Pre-renders every public page; used by the production build. */
export function renderAllStaticPages(): Record<string, string> {
  return Object.fromEntries(STATIC_PAGE_PATHS.map((path) => [path, renderStaticPage(path) as string]));
}
