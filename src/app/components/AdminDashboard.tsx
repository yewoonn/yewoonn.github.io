import { useEffect, useMemo, useState, type ReactNode } from "react";
import { collection, deleteDoc, doc, getDocs, limit, orderBy, query } from "firebase/firestore/lite";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { ADMIN_EMAIL, app, db, firebaseEnabled } from "@/lib/firebase";

// Initialized here (in the lazy admin chunk) so firebase/auth stays out of the main bundle.
const auth = app ? getAuth(app) : null;

type Visit = {
  id: string;
  ts?: { toDate: () => Date } | null; // Firestore Timestamp (null for a moment right after a write)
  date: string;
  visitorId: string;
  section: string;
  country: string;
  city: string;
};

// One "time on section" record: seconds per section, sent when a visitor's tab was hidden.
type Session = {
  id: string;
  date: string;
  visitorId: string;
  page: "site" | "office";
  total: number;
  durations: Record<string, number>;
  clicks?: Record<string, number>; // classic site only: link clicks (CV, PDFs, DOI, …)
};

// Friendly names for the section keys the trackers send.
const SECTION_LABEL: Record<string, string> = {
  about: "About",
  publications: "Publications",
  news: "News",
  vitae: "Vitae",
  contact: "Contact",
  "publication-detail": "Publication page",
  "presentation-detail": "Presentation page",
  lobby: "Lobby",
  room: "Room (3D)",
  desktop: "MacBook desktop",
  experiences: "People & Experiences",
  cats: "Cats folder",
  moments: "Moments (Photos)",
  terminal: "Terminal",
  messages: "Guestbook",
  cv: "CV",
  music: "Now Playing",
  "cat-nori": "Nori (cat panel)",
  "cat-way": "Way (cat panel)",
};

// "pres-ismb-2026" → "Talk · ISMB 2026", "pub-dispa" → "Paper · DISPA", "pdf-kogo2026-poster" → "PDF · kogo2026-poster".
function sectionLabel(key: string): string {
  if (SECTION_LABEL[key]) return SECTION_LABEL[key];
  const rest = (p: string) => key.slice(p.length).replace(/-/g, " ");
  if (key.startsWith("pres-")) return `Talk · ${rest("pres-").toUpperCase()}`;
  if (key.startsWith("pub-")) return `Paper · ${rest("pub-").replace(/^\w/, (c) => c.toUpperCase())}`;
  return key;
}

const CLICK_LABEL: Record<string, string> = {
  cv: "CV (Google Drive)",
  email: "Email",
  doi: "Paper DOI",
  arxiv: "arXiv preprint",
  github: "GitHub",
  linkedin: "LinkedIn",
  office: "3D corner",
};
function clickLabel(key: string): string {
  if (CLICK_LABEL[key]) return CLICK_LABEL[key];
  if (key.startsWith("pdf-")) return `PDF · ${key.slice(4)}`;
  if (key.startsWith("link-")) return key.slice(5).replace(/-/g, ".");
  return key;
}

// "YYYY-MM-DD" today in Korea time — the same day buckets the tracker writes.
function todayKST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

// "Nov 4, 15:42" in Korea time.
function fmtWhen(v: Visit): string {
  const d = v.ts?.toDate?.();
  if (!d) return v.date;
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

function fmtDuration(sec: number): string {
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

// Per page: how many sessions, average session length, and per section the average time spent
// by the sessions that visited it (and how many did).
function dwellStats(sessions: Session[], page: Session["page"]) {
  const list = sessions.filter((s) => s.page === page);
  const by = new Map<string, { total: number; n: number }>();
  for (const s of list) {
    for (const [k, v] of Object.entries(s.durations ?? {})) {
      const cur = by.get(k) ?? { total: 0, n: 0 };
      cur.total += Number(v) || 0;
      cur.n += 1;
      by.set(k, cur);
    }
  }
  const sections = [...by.entries()]
    .map(([key, { total, n }]) => ({ key, label: sectionLabel(key), total, n, avg: n ? total / n : 0 }))
    .sort((a, b) => b.total - a.total);
  const timed = list.filter((s) => Number(s.total) > 0);
  const totalTime = timed.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  // Link clicks: total count and how many different visitors clicked.
  const clickMap = new Map<string, { n: number; visitors: Set<string> }>();
  for (const s of list) {
    for (const [k, v] of Object.entries(s.clicks ?? {})) {
      const cur = clickMap.get(k) ?? { n: 0, visitors: new Set<string>() };
      cur.n += Number(v) || 0;
      cur.visitors.add(s.visitorId);
      clickMap.set(k, cur);
    }
  }
  const clicks = [...clickMap.entries()]
    .map(([key, { n, visitors }]) => ({ key, label: clickLabel(key), n, visitors: visitors.size }))
    .sort((a, b) => b.n - a.n);
  return { count: timed.length, avgSession: timed.length ? totalTime / timed.length : 0, sections, clicks };
}

function DwellRow({ label, avg, max, n, total }: { label: string; avg: number; max: number; n: number; total: number }) {
  const pct = max > 0 ? Math.round((avg / max) * 100) : 0;
  return (
    <div className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3 py-1.5" title={`${n} sessions · ${fmtDuration(total)} in total`}>
      <span className="font-sans text-sm text-foreground truncate">
        {label}
        <span className="text-muted-foreground"> · {n}×</span>
      </span>
      <div className="h-2.5 rounded bg-muted overflow-hidden">
        <div className="h-full bg-primary rounded" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs text-muted-foreground text-right tabular-nums">{fmtDuration(avg)}</span>
    </div>
  );
}

// The visitorId stored in this browser's localStorage — i.e. "this device".
function thisBrowserVisitorId(): string | null {
  try {
    return localStorage.getItem("visitorId");
  } catch {
    return null;
  }
}

function BarRow({ label, value, max, sub }: { label: string; value: number; max: number; sub?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="grid grid-cols-[10rem_1fr_3rem] items-center gap-3 py-1.5">
      <span className="font-sans text-sm text-foreground truncate" title={label}>
        {label}
        {sub && <span className="text-muted-foreground"> · {sub}</span>}
      </span>
      <div className="h-2.5 rounded bg-muted overflow-hidden">
        <div className="h-full bg-primary rounded" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs text-muted-foreground text-right tabular-nums">{value}</span>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border border-border rounded-lg p-5 bg-card">
      <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest mb-1">{label}</p>
      <p className="font-garamond text-3xl text-foreground">{value}</p>
    </div>
  );
}

function countBy<T>(items: T[], key: (t: T) => string): { label: string; value: number }[] {
  const map = new Map<string, number>();
  for (const it of items) {
    const k = key(it) || "—";
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        .font-garamond { font-family: 'EB Garamond', Georgia, serif; }
        .font-mono { font-family: 'DM Mono', 'Courier New', monospace; }
        .font-sans { font-family: 'DM Sans', system-ui, sans-serif; }
      `}</style>
      <div className="max-w-4xl mx-auto px-6 md:px-10 py-12">{children}</div>
    </div>
  );
}

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const authorized = Boolean(user && user.email === ADMIN_EMAIL);

  // Watch auth state.
  useEffect(() => {
    if (!firebaseEnabled || !auth) {
      setAuthReady(true);
      return;
    }
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  // Load data once the admin is signed in.
  useEffect(() => {
    if (!authorized || !db) return;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, "visits"), orderBy("ts", "desc"), limit(10000)));
        setVisits(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Visit, "id">) })));
      } catch (e) {
        setError(String(e));
      }
    })();
    // Time-on-section records load separately, so the visit stats still show if this fails
    // (e.g. the `sessions` rule hasn't been published in the Firebase console yet).
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, "sessions"), orderBy("ts", "desc"), limit(10000)));
        setSessions(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Session, "id">) })));
      } catch (e) {
        setSessionsError(String(e));
      }
    })();
  }, [authorized]);

  const dwell = useMemo(
    () => (sessions ? { site: dwellStats(sessions, "site"), office: dwellStats(sessions, "office") } : null),
    [sessions],
  );

  const stats = useMemo(() => {
    if (!visits) return null;
    const byDate = countBy(visits, (v) => v.date).sort((a, b) => a.label.localeCompare(b.label));
    const uniqueVisitors = new Set(visits.map((v) => v.visitorId)).size;
    const uniqueByDate = new Map<string, Set<string>>();
    for (const v of visits) {
      if (!uniqueByDate.has(v.date)) uniqueByDate.set(v.date, new Set());
      uniqueByDate.get(v.date)!.add(v.visitorId);
    }
    const byCountry = countBy(visits, (v) => v.country);
    const byCity = countBy(visits, (v) => (v.city ? `${v.city}, ${v.country}` : ""));
    const bySection = countBy(visits, (v) => v.section);
    const byVisitor = countBy(visits, (v) => v.visitorId);
    const today = visits.filter((v) => v.date === todayKST());
    const todayPlaces = countBy(today, (v) => (v.city ? `${v.city}, ${v.country}` : v.country));
    // Visits arrive newest first (query orderBy ts desc); first visit ever per visitor marks "new".
    const firstSeen = new Map<string, string>();
    for (const v of [...visits].reverse()) if (!firstSeen.has(v.visitorId)) firstSeen.set(v.visitorId, v.id);
    // Visits grouped by day, newest day first (visits are already newest first within a day).
    const days = new Map<string, Visit[]>();
    for (const v of visits) {
      if (!days.has(v.date)) days.set(v.date, []);
      days.get(v.date)!.push(v);
    }
    const byDay = [...days.entries()].sort((a, b) => b[0].localeCompare(a[0]));
    return { byDate, uniqueVisitors, uniqueByDate, byCountry, byCity, bySection, byVisitor, today, todayPlaces, firstSeen, byDay };
  }, [visits]);

  const signIn = async () => {
    if (!auth) return;
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      setError(String(e));
    }
  };

  // Delete every visit logged under a given visitorId (used to prune the owner's
  // own visits). Removes the docs from Firestore, then drops them from local state.
  const deleteVisitor = async (visitorId: string) => {
    if (!db || !visits) return;
    const targets = visits.filter((v) => v.visitorId === visitorId);
    const sessionTargets = (sessions ?? []).filter((s) => s.visitorId === visitorId);
    if (targets.length === 0) return;
    if (!window.confirm(`이 방문자(${visitorId.slice(0, 8)}…)의 방문 기록 ${targets.length}건을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    setDeleting(visitorId);
    try {
      await Promise.all([
        ...targets.map((v) => deleteDoc(doc(db, "visits", v.id))),
        ...sessionTargets.map((s) => deleteDoc(doc(db, "sessions", s.id))),
      ]);
      setVisits((prev) => (prev ? prev.filter((v) => v.visitorId !== visitorId) : prev));
      setSessions((prev) => (prev ? prev.filter((s) => s.visitorId !== visitorId) : prev));
    } catch (e) {
      setError(String(e));
    } finally {
      setDeleting(null);
    }
  };

  // ── Gates ──────────────────────────────────────────────────────────────────
  if (!firebaseEnabled) {
    return (
      <Shell>
        <h1 className="font-garamond text-3xl text-foreground mb-3">Analytics</h1>
        <p className="font-sans text-sm text-muted-foreground">
          Firebase가 아직 설정되지 않았습니다. <span className="font-mono">.env.local</span> 에 설정값을 채우고
          개발 서버를 재시작하세요. (<span className="font-mono">FIREBASE_SETUP.md</span>)
        </p>
      </Shell>
    );
  }

  if (!authReady) {
    return <Shell><p className="font-sans text-sm text-muted-foreground">확인 중…</p></Shell>;
  }

  if (!user) {
    return (
      <Shell>
        <div className="max-w-sm space-y-5">
          <h1 className="font-garamond text-3xl text-foreground">Analytics</h1>
          <p className="font-sans text-sm text-muted-foreground">관리자 전용 페이지입니다. Google 계정으로 로그인하세요.</p>
          <button
            onClick={signIn}
            className="px-4 py-2 border border-border rounded font-sans text-sm text-foreground hover:bg-accent hover:text-white transition-colors"
          >
            Sign in with Google
          </button>
          {error && <p className="text-xs font-mono text-red-500 break-words">{error}</p>}
        </div>
      </Shell>
    );
  }

  if (!authorized) {
    return (
      <Shell>
        <div className="max-w-md space-y-4">
          <h1 className="font-garamond text-3xl text-foreground">Access denied</h1>
          <p className="font-sans text-sm text-muted-foreground">
            <span className="font-mono">{user.email}</span> 계정은 접근 권한이 없습니다.
            관리자 계정(<span className="font-mono">{ADMIN_EMAIL}</span>)으로 로그인하세요.
          </p>
          <button
            onClick={() => auth && signOut(auth)}
            className="px-4 py-2 border border-border rounded font-sans text-sm text-foreground hover:bg-accent hover:text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell>
        <h1 className="font-garamond text-3xl text-foreground mb-3">Analytics</h1>
        <p className="font-sans text-sm text-red-500">데이터를 불러오지 못했습니다.</p>
        <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap mt-2">{error}</pre>
      </Shell>
    );
  }

  if (!visits || !stats) {
    return <Shell><p className="font-sans text-sm text-muted-foreground">불러오는 중…</p></Shell>;
  }

  const maxDate = Math.max(1, ...stats.byDate.map((d) => d.value));

  return (
    <Shell>
      <div className="space-y-10">
        <div className="flex items-baseline justify-between border-b border-border pb-4">
          <h1 className="font-garamond text-3xl md:text-4xl text-foreground">Analytics</h1>
          <button
            onClick={() => auth && signOut(auth)}
            className="font-mono text-xs text-muted-foreground hover:text-primary transition-colors underline underline-offset-2"
          >
            sign out
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Today" value={stats.today.length} />
          <StatCard label="Total Visits" value={visits.length} />
          <StatCard label="Unique Visitors" value={stats.uniqueVisitors} />
          <StatCard label="Countries" value={stats.byCountry.filter((c) => c.label !== "Unknown" && c.label !== "—").length} />
        </div>

        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-1">Today</h2>
          <p className="font-mono text-xs text-muted-foreground mb-4">
            {todayKST()} (KST) · {stats.today.length} visits · {new Set(stats.today.map((v) => v.visitorId)).size} visitors
          </p>
          {stats.todayPlaces.length === 0 && <p className="text-sm text-muted-foreground">오늘은 아직 방문이 없습니다.</p>}
          <div className="space-y-1">
            {stats.todayPlaces.map((p) => (
              <BarRow key={p.label} label={p.label} value={p.value} max={stats.todayPlaces[0]?.value ?? 1} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-1">Visits by Day</h2>
          <p className="font-sans text-sm text-muted-foreground mb-4">날짜를 누르면 그날 방문이 시간순으로 펼쳐집니다. (한국 시간)</p>
          <div className="border-b border-border">
            {stats.byDay.map(([day, list], i) => {
              const places = countBy(list, (v) => v.city || v.country).slice(0, 3).map((p) => p.label).join(", ");
              return (
                <details key={day} open={i === 0} className="group border-t border-border">
                  <summary className="flex items-baseline gap-3 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="font-mono text-xs text-muted-foreground transition-transform group-open:rotate-90">▸</span>
                    <span className="font-mono text-sm text-foreground">{day}</span>
                    <span className="font-sans text-sm text-muted-foreground">
                      {list.length} visits · {new Set(list.map((v) => v.visitorId)).size} visitors
                    </span>
                    <span className="ml-auto font-sans text-xs text-muted-foreground truncate max-w-[45%]" title={places}>{places}</span>
                  </summary>
                  <div className="overflow-x-auto pb-3 pl-6">
                    <table className="w-full text-sm font-sans">
                      <thead>
                        <tr className="text-left font-mono text-xs text-muted-foreground uppercase tracking-widest">
                          <th className="py-1.5 pr-4 font-normal">Time</th>
                          <th className="py-1.5 pr-4 font-normal">Where</th>
                          <th className="py-1.5 pr-4 font-normal">Entry</th>
                          <th className="py-1.5 font-normal">Visitor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((v) => (
                          <tr key={v.id} className="border-t border-border/60">
                            <td className="py-1.5 pr-4 font-mono text-xs text-muted-foreground whitespace-nowrap">{fmtWhen(v).split(", ").pop()}</td>
                            <td className="py-1.5 pr-4 text-foreground">{v.city ? `${v.city}, ${v.country}` : v.country}</td>
                            <td className="py-1.5 pr-4 text-muted-foreground">{v.section}</td>
                            <td className="py-1.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
                              {v.visitorId.slice(0, 8)}
                              {stats.firstSeen.get(v.visitorId) === v.id && <span className="ml-2 text-primary">new</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-4">Daily Visits</h2>
          <div className="space-y-1">
            {stats.byDate.length === 0 && <p className="text-sm text-muted-foreground">아직 방문 기록이 없습니다.</p>}
            {stats.byDate.map((d) => (
              <BarRow
                key={d.label}
                label={d.label}
                value={d.value}
                max={maxDate}
                sub={`${stats.uniqueByDate.get(d.label)?.size ?? 0} uniq`}
              />
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <section>
            <h2 className="font-garamond text-2xl text-foreground mb-4">By Country</h2>
            <div className="space-y-1">
              {stats.byCountry.map((c) => (
                <BarRow key={c.label} label={c.label} value={c.value} max={stats.byCountry[0]?.value ?? 1} />
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-garamond text-2xl text-foreground mb-4">By City</h2>
            <div className="space-y-1">
              {stats.byCity.filter((c) => c.label !== "—").map((c) => (
                <BarRow key={c.label} label={c.label} value={c.value} max={stats.byCity[0]?.value ?? 1} />
              ))}
              {stats.byCity.filter((c) => c.label !== "—").length === 0 && (
                <p className="text-sm text-muted-foreground">도시 정보 없음.</p>
              )}
            </div>
          </section>
        </div>

        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-4">By Entry Section</h2>
          <div className="space-y-1">
            {stats.bySection.map((s) => (
              <BarRow key={s.label} label={s.label} value={s.value} max={stats.bySection[0]?.value ?? 1} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-1">Time Spent</h2>
          <p className="font-sans text-sm text-muted-foreground mb-5">
            섹션별로 머문 평균 시간입니다. 막대와 시간은 그 섹션을 본 방문 1회당 평균이고, 「N×」는 그 섹션을 본 횟수입니다.
            탭이 화면에 보일 때만 세며, 방문자가 탭을 떠날 때 저장됩니다.
          </p>
          {sessionsError && (
            <p className="font-sans text-sm text-muted-foreground">
              머문 시간 기록을 불러오지 못했습니다. <span className="font-mono">firestore.rules</span>의{" "}
              <span className="font-mono">sessions</span> 규칙을 Firebase 콘솔에 게시했는지 확인하세요.
            </p>
          )}
          {!sessionsError && !dwell && <p className="font-sans text-sm text-muted-foreground">불러오는 중…</p>}
          {dwell && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {([["site", "Classic site", dwell.site], ["office", "Corner (3D)", dwell.office]] as const).map(([key, title, d]) => (
                <div key={key}>
                  <h3 className="font-garamond text-xl text-foreground">{title}</h3>
                  <p className="font-mono text-xs text-muted-foreground mb-3">
                    {d.count} sessions · avg {fmtDuration(d.avgSession)} per session
                  </p>
                  {d.sections.length === 0 && <p className="text-sm text-muted-foreground">아직 기록이 없습니다.</p>}
                  {d.sections.map((s) => (
                    <DwellRow
                      key={s.key}
                      label={s.label}
                      avg={s.avg}
                      max={Math.max(...d.sections.map((x) => x.avg))}
                      n={s.n}
                      total={s.total}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
          {dwell && (
            <div className="mt-10">
              <h3 className="font-garamond text-xl text-foreground">Clicks (classic site)</h3>
              <p className="font-mono text-xs text-muted-foreground mb-3">CV, PDFs and outside links · count · different visitors</p>
              {dwell.site.clicks.length === 0 && <p className="text-sm text-muted-foreground">아직 기록이 없습니다.</p>}
              {dwell.site.clicks.map((c) => (
                <BarRow key={c.key} label={c.label} value={c.n} max={dwell.site.clicks[0]?.n ?? 1} sub={`${c.visitors} visitors`} />
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-4">Visitors</h2>
          <p className="font-sans text-sm text-muted-foreground mb-4">
            방문자(브라우저)별 방문 수입니다. 본인 기기의 기록을 삭제하면 위 통계에서 즉시 제외됩니다. 삭제는 되돌릴 수 없습니다.
          </p>
          <div className="space-y-1">
            {stats.byVisitor.map((v) => {
              const isThisDevice = v.label === thisBrowserVisitorId();
              return (
                <div key={v.label} className="grid grid-cols-[1fr_3rem_5rem] items-center gap-3 py-1.5 border-t border-border">
                  <span className="font-mono text-xs text-foreground truncate" title={v.label}>
                    {v.label}
                    {isThisDevice && <span className="ml-2 text-primary">· this device</span>}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground text-right tabular-nums">{v.value}</span>
                  <button
                    onClick={() => deleteVisitor(v.label)}
                    disabled={deleting !== null}
                    className="font-mono text-xs text-red-500 hover:text-red-600 disabled:opacity-40 transition-colors text-right"
                  >
                    {deleting === v.label ? "삭제 중…" : "delete"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </Shell>
  );
}
