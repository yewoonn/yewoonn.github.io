import { addDoc, collection, serverTimestamp } from "firebase/firestore/lite";
import { db, firebaseEnabled, FIREBASE_API_KEY, FIREBASE_PROJECT_ID } from "./firebase";

// A stable per-browser id so the admin page can distinguish unique visitors.
function getVisitorId(): string {
  try {
    let id = localStorage.getItem("visitorId");
    if (!id) {
      id = (crypto.randomUUID?.() ?? String(Math.random()).slice(2)) as string;
      localStorage.setItem("visitorId", id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

// The site owner marks their own browser (by visiting the admin page) so their
// visits are never counted. Stored in localStorage, so it persists per browser.
const OWNER_KEY = "isOwner";

export function markOwner(): void {
  try {
    localStorage.setItem(OWNER_KEY, "1");
  } catch {
    /* ignore — private mode / storage disabled */
  }
}

function isOwner(): boolean {
  try {
    return localStorage.getItem(OWNER_KEY) === "1";
  } catch {
    return false;
  }
}

// "YYYY-MM-DD" in Korea Standard Time, so daily buckets match your local day.
function todayKST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

type Geo = { country?: string; countryCode?: string; city?: string };

async function lookupGeo(): Promise<Geo> {
  try {
    // ipwho.is: free, HTTPS, no API key, ~10k requests/month.
    const res = await fetch("https://ipwho.is/");
    const d = await res.json();
    if (d && d.success) {
      return { country: d.country, countryCode: d.country_code, city: d.city };
    }
  } catch {
    /* ignore — geo is best-effort */
  }
  return {};
}

// Guard so React StrictMode's double-mount (and SPA hash changes) log at most one visit per page load.
let logged = false;

export async function logVisit(section: string): Promise<void> {
  if (!firebaseEnabled || !db) return;
  if (isOwner()) return; // Don't count the owner's own visits.
  if (logged) return;
  logged = true;

  try {
    const geo = await lookupGeo();
    await addDoc(collection(db, "visits"), {
      ts: serverTimestamp(),
      date: todayKST(),
      visitorId: getVisitorId(),
      section: section || "about",
      country: geo.country ?? "Unknown",
      countryCode: geo.countryCode ?? "",
      city: geo.city ?? "",
    });
  } catch {
    // Never let analytics break the page.
    logged = false;
  }
}

// ── Time on each section ─────────────────────────────────────────────────────
// Counts the seconds each section is on screen (tab visible) and, whenever the tab is hidden
// (switching tabs, closing, navigating away), sends them as one document in `sessions`:
// { ts, date, visitorId, page: "site", durations: { about: 42, … }, total }. It writes through the
// Firestore REST API with `keepalive`, so the request still goes out while the page is closing.
// The site also counts link clicks in `clicks` (CV, PDFs, DOI, GitHub, … — see linkKey).
// The office page (public/office/js/dwell.js) writes the same shape with page: "office" (no clicks).
// Like logVisit: the owner's browser and a missing Firebase config are skipped, and errors are swallowed.
let dwell: Record<string, number> = {};
let clicks: Record<string, number> = {};
let dwellSection = "";
let dwellStarted = false;

const dwellKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40);

export function trackSection(section: string): void {
  dwellSection = dwellKey(section);
}

// A short name for a clicked link, or null for links not worth counting (in-page tabs).
function linkKey(a: HTMLAnchorElement): string | null {
  let url: URL;
  try { url = new URL(a.href, location.href); } catch { return null; }
  if (url.protocol === "mailto:") return "email";
  const host = url.hostname.replace(/^www\./, "");
  if (url.origin === location.origin) {
    if (url.pathname.endsWith(".pdf")) return dwellKey("pdf-" + url.pathname.split("/").pop()!.replace(/\.pdf$/, ""));
    if (url.pathname.startsWith("/office")) return "office";
    return null;
  }
  if (host === "drive.google.com") return "cv";
  if (host === "doi.org") return "doi";
  if (host === "github.com") return "github";
  if (host.endsWith("linkedin.com")) return "linkedin";
  if (host === "arxiv.org") return "arxiv";
  return dwellKey("link-" + host.replace(/\./g, "-"));
}

export function startDwell(): void {
  if (dwellStarted || !firebaseEnabled || isOwner()) return;
  dwellStarted = true;
  setInterval(() => {
    if (document.visibilityState === "visible" && dwellSection) dwell[dwellSection] = (dwell[dwellSection] ?? 0) + 1;
  }, 1000);
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    const k = a && linkKey(a);
    if (k) clicks[k] = (clicks[k] ?? 0) + 1;
  }, true);
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushDwell(); });
  addEventListener("pagehide", flushDwell);
}

function flushDwell(): void {
  const entries = Object.entries(dwell).filter(([, s]) => s > 0).slice(0, 40);
  const clicked = Object.entries(clicks).slice(0, 40);
  dwell = {};
  clicks = {};
  if ((!entries.length && !clicked.length) || isOwner()) return;
  const total = Math.min(86400, entries.reduce((sum, [, s]) => sum + s, 0));
  const int = (n: number) => ({ integerValue: String(Math.min(86400, Math.round(n))) });
  const body = {
    fields: {
      ts: { timestampValue: new Date().toISOString() },
      date: { stringValue: todayKST() },
      visitorId: { stringValue: getVisitorId() },
      page: { stringValue: "site" },
      total: int(total),
      durations: { mapValue: { fields: Object.fromEntries(entries.map(([k, s]) => [k, int(s)])) } },
      ...(clicked.length ? { clicks: { mapValue: { fields: Object.fromEntries(clicked.map(([k, n]) => [k, int(n)])) } } } : {}),
    },
  };
  try {
    fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/sessions?key=${FIREBASE_API_KEY}`,
      { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    ).catch(() => {});
  } catch {
    /* never let analytics break the page */
  }
}
