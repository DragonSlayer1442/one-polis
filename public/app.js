/* One Albania – Frontend (no build tools) */

const API_BASE = "";

const STORAGE = {
  session: "onepolis.session",
  settings: "onepolis.settings"
};

const DEFAULT_SETTINGS = {
  company: "One Albania",
  competitor: "Vodafone Albania",
  refreshMs: 30000
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE.settings);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(next) {
  localStorage.setItem(STORAGE.settings, JSON.stringify(next));
}

function isAuthed() {
  return localStorage.getItem(STORAGE.session) === "1";
}

function setAuthed(value) {
  localStorage.setItem(STORAGE.session, value ? "1" : "0");
}

let demoAlerts = [];
let demoAlertUnread = false;
let demoAlertScheduled = false;

let insightsMode = "default";

function setNotifUnread(next) {
  demoAlertUnread = Boolean(next);
  try {
    document.getElementById("notif")?.classList.toggle("unread", demoAlertUnread);
  } catch {}
}

function pushDemoAlert(item) {
  demoAlerts = [item, ...demoAlerts].slice(0, 10);
  setNotifUnread(true);
}

function showDemoAlertPopup(item) {
  try {
    const existing = document.getElementById("demo-alert-popup");
    existing?.remove?.();
  } catch {}

  const el = document.createElement("div");
  el.id = "demo-alert-popup";
  el.className = `alertpop ${escapeHtml(item.severity || "med")}`;
  el.innerHTML = `
    <div class="alertpop-head">
      <div class="alertpop-title">${escapeHtml(item.title || "Alert")}</div>
      <button class="alertpop-x" type="button" aria-label="Close">×</button>
    </div>
    <div class="alertpop-body">${escapeHtml(item.meta || "")}</div>
    <div class="alertpop-foot">
      <span class="pill2">${escapeHtml(item.time || "")}</span>
      <button class="btn" type="button">View</button>
    </div>
  `;

  document.body.appendChild(el);

  const close = () => {
    try {
      el.classList.add("hide");
      window.setTimeout(() => el.remove(), 220);
    } catch {}
  };

  el.querySelector(".alertpop-x")?.addEventListener("click", (e) => {
    e.preventDefault();
    close();
  });

  el.addEventListener("click", (e) => {
    const isClose = e.target?.closest?.(".alertpop-x");
    if (isClose) return;
    setNotifUnread(false);
    location.hash = "#/alerts";
    close();
  });

  window.setTimeout(close, 8500);
}

function scheduleDemoAlert(state) {
  if (demoAlertScheduled) return;
  demoAlertScheduled = true;

  const fire = (opts) => {
    try {
      if (!isAuthed()) return;
      const st = state || lastState;
      const s = st?.settings || loadSettings();
      const when = new Date().toLocaleString();
      const pct = Number(st?.alerts?.percent ?? 18);
      const item = {
        title: opts?.title || "New alert",
        severity: opts?.severity || (pct > 35 ? "high" : pct > 25 ? "med" : "low"),
        meta: opts?.meta || `${s.company} • negative ${formatPercent(pct, 0)} • Source: social`,
        time: when
      };
      pushDemoAlert(item);
      showDemoAlertPopup(item);
    } catch {}
  };

  // Demo timings: 30 seconds + 1 minute 30 seconds after load.
  window.setTimeout(
    () =>
      fire({
        title: "Live alert: rising negative sentiment",
        severity: "med"
      }),
    30000
  );

  window.setTimeout(
    () =>
      fire({
        title: "Live alert: possible service issue cluster",
        severity: "high"
      }),
    90000
  );
}

function $(sel) {
  return document.querySelector(sel);
}

async function apiPostJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    try {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ""));
      fr.onerror = () => reject(new Error("Could not read file"));
      fr.readAsDataURL(file);
    } catch (e) {
      reject(e);
    }
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hexToRgba(hex, alpha) {
  const raw = String(hex || "").trim();
  const m = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return raw; // allow already-valid css colors
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const a = Math.max(0, Math.min(1, Number(alpha)));
  return `rgba(${r},${g},${b},${a})`;
}

function themeVar(name, fallback = "") {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  } catch {
    return fallback;
  }
}

function formatPercent(v, digits = 0) {
  if (v == null || Number.isNaN(v)) return "0%";
  return Number(v).toFixed(digits) + "%";
}

function safeFetch(path) {
  const url = API_BASE + path;
  return fetch(url).then((res) => {
    if (!res.ok) throw new Error("Request failed: " + res.status);
    return res.json();
  });
}

function safeFetchWithSignal(path, signal) {
  const url = API_BASE + path;
  return fetch(url, signal ? { signal } : undefined).then((res) => {
    if (!res.ok) throw new Error("Request failed: " + res.status);
    return res.json();
  });
}

function platformLabel(key) {
  return (
    {
      web: "News & Web",
      facebook: "Facebook",
      instagram: "Instagram",
      tiktok: "TikTok",
      twitter: "Twitter"
    }[key] || key
  );
}

function platformIcon(key) {
  const map = { web: "📰", facebook: "f", instagram: "◎", tiktok: "♪", twitter: "𝕏" };
  return map[key] || "●";
}

function groupCounts(comments) {
  const counts = { positive: 0, neutral: 0, negative: 0 };
  comments.forEach((c) => {
    if (counts[c.sentiment] != null) counts[c.sentiment] += 1;
  });
  return counts;
}

function extractKeywords(comments, company, competitor) {
  const text = comments.map((c) => String(c.text || "")).join(" ").toLowerCase();
  const stopwords = new Set([
    "one",
    "albania",
    "vodafone",
    (company || "").toLowerCase(),
    (competitor || "").toLowerCase(),
    "the",
    "and",
    "or",
    "a",
    "is",
    "are",
    "very",
    "again",
    "this",
    "that",
    "with",
    "for",
    "not",
    "about",
    "today",
    "my",
    "your",
    "their",
    "service",
    "network",
    "operator",
    "provider",
    "connection",
    "internet",
    "signal",
    "data",
    "mobile",
    "plan",
    "plans",
    "offer",
    "offers",
    "customer",
    "support"
  ]);

  const words = text
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopwords.has(w));

  const freq = new Map();
  for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);

  const entries = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18);
  const max = entries[0]?.[1] || 1;
  return entries.map(([word, count]) => ({ word, count, ratio: count / max }));
}

function seriesByDay(comments) {
  const buckets = new Map();
  for (const c of comments) {
    const d = c.created_at ? new Date(c.created_at) : null;
    const key = d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : "unknown";
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  const keys = [...buckets.keys()].filter((k) => k !== "unknown").sort();

  // If we only have a single day of data (common with seeded datasets),
  // Chart.js can appear blank when pointRadius is 0. Expand into a window
  // so the timeline always "looks alive".
  if (keys.length === 1) {
    const day = new Date(keys[0] + "T00:00:00Z");
    const labels = [];
    const values = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(day);
      d.setUTCDate(d.getUTCDate() - i);
      const k = d.toISOString().slice(0, 10);
      labels.push(k);
      values.push(k === keys[0] ? buckets.get(keys[0]) || 0 : 0);
    }
    return { labels, values };
  }

  const labels = keys.slice(-14);
  const values = labels.map((k) => buckets.get(k) || 0);
  return { labels: labels.length ? labels : ["—"], values: values.length ? values : [0] };
}

function computeEngagementRate(comments) {
  // Backend does not provide engagement metrics yet; present a stable proxy for demo:
  // engagement = mentions with explicit keywords (share/like/comment proxy) / total.
  const total = comments.length || 1;
  const engaged = comments.filter((c) => /share|like|react|comment|reply|reshare|retweet/i.test(String(c.text || ""))).length;
  return (engaged / total) * 100;
}

function computeSentimentScore(comments) {
  const total = comments.length || 1;
  const counts = groupCounts(comments);
  const score = ((counts.positive - counts.negative) / total) * 100;
  return Math.max(-100, Math.min(100, score));
}

/* Routing */
const ROUTES = [
  { key: "dashboard", label: "Dashboard", icon: "⌁" },
  { key: "campaigns", label: "Campaigns", icon: "▦" },
  { key: "sentiment", label: "Sentiment", icon: "◔" },
  { key: "insights", label: "AI Insights", icon: "✦" },
  { key: "alerts", label: "Alerts", icon: "⚑" }
];

function currentRoute() {
  const hash = (location.hash || "#/dashboard").replace("#/", "");
  const key = hash.split("?")[0];
  if (key === "settings") return "settings";
  if (ROUTES.some((r) => r.key === key)) return key;
  return "dashboard";
}

function setActiveNav(key) {
  document.querySelectorAll("[data-route]").forEach((a) => {
    a.classList.toggle("active", a.getAttribute("data-route") === key);
  });
}

/* Rendering */
function renderSidebar() {
  const nav = $("#nav");
  nav.innerHTML = ROUTES.map((r) => {
    return `
      <a href="#/${r.key}" data-route="${r.key}">
        <span class="icon">${escapeHtml(r.icon)}</span>
        <span class="label">${escapeHtml(r.label)}</span>
      </a>
    `;
  }).join("");
}

function renderTopbar(routeKey, settings) {
  const title =
    ROUTES.find((r) => r.key === routeKey)?.label ||
    (routeKey === "settings" ? "Settings" : "Dashboard");
  const titleEl = $("#page-title");
  if (titleEl) titleEl.textContent = title;
  const subEl = $("#page-sub");
  if (subEl) subEl.textContent = `${settings.company} • live monitoring`;
  const companyPill = $("#company-pill");
  if (companyPill) companyPill.textContent = settings.company;

  const topSearch = $("#top-search");
  if (topSearch) topSearch.classList.toggle("hidden", routeKey !== "dashboard");

  const topPageTitle = $("#top-page-title");
  if (topPageTitle) {
    topPageTitle.textContent = title;
    topPageTitle.classList.toggle("hidden", routeKey === "dashboard");
  }

  const topbar = document.querySelector(".topbar");
  if (topbar) topbar.classList.toggle("minimal", routeKey !== "dashboard");
}

function renderPageSkeleton(title, subtitle) {
  return `
    <div class="panel">
      <div class="row">
        <div>
          <h2>${escapeHtml(title)}</h2>
          <div class="sub">${escapeHtml(subtitle)}</div>
        </div>
        <span class="pill"><span class="live"></span> Real-time</span>
      </div>
    </div>
  `;
}

function parseInsights(text, state) {
  const raw = String(text || "").trim();

  const all = Object.values(state?.analyze || {}).flat();
  const counts = { positive: 0, neutral: 0, negative: 0 };
  for (const c of all) {
    const s = (c.sentiment || "neutral").toLowerCase();
    if (counts[s] !== undefined) counts[s]++;
  }
  const total = all.length || 0;
  const negPct = total ? Math.round((counts.negative / total) * 100) : 0;
  const posPct = total ? Math.round((counts.positive / total) * 100) : 0;
  const crisis = Boolean(state?.alerts?.crisis);
  const keywords = Array.isArray(state?.keywords) ? state.keywords : [];
  const topTopics = keywords
    .slice()
    .sort((a, b) => Number(b?.ratio || 0) - Number(a?.ratio || 0))
    .slice(0, 5)
    .map((k) => String(k?.word || "").trim())
    .filter(Boolean);

  const cleanLine = (s) => {
    let t = String(s || "");
    t = t.replace(/\r/g, "");
    t = t.replace(/^\s*(#{1,6})\s*/g, "");
    t = t.replace(/\*\*(.*?)\*\*/g, "$1");
    t = t.replace(/__(.*?)__/g, "$1");
    t = t.replace(/`([^`]*)`/g, "$1");
    t = t.replace(/[“”]/g, '"');
    t = t.replace(/[’]/g, "'");
    t = t.replace(/^\s*["']+/, "");
    t = t.replace(/["']+\s*$/, "");
    t = t.replace(/^\s*\d+[\.\)]\s*/, "");
    t = t.replace(/^\s*[-•]+\s*/, "");
    t = t.replace(/\s+/g, " ").trim();
    return t;
  };

  const inferTone = (s) => {
    const txt = String(s || "");
    const isBad = /risk|decline|drop|negative|crisis|warning|issue|problem|fix|concern|urgent|bad|poor|worse|complaint/i.test(txt);
    const isGood = /improve|increase|boost|strengthen|opportunity|recommend|should|try|positive|growth|success|good|strong|healthy/i.test(txt);
    return isBad ? "bad" : isGood ? "good" : "";
  };

  const summaryCards = [
    { title: "Mentions analyzed", text: total ? `${total} total mentions` : "No mentions yet", type: total ? "" : "" },
    { title: "Positive sentiment", text: total ? `${posPct}% positive` : "—", type: posPct >= 50 ? "good" : "" },
    { title: "Negative sentiment", text: total ? `${negPct}% negative` : "—", type: crisis || negPct >= 25 ? "bad" : negPct <= 15 && total ? "good" : "" },
    { title: "Top topics", text: topTopics.length ? topTopics.join(", ") : "—", type: "" }
  ];

  // If the backend provides a suggestion string, show it as cleaned recommendations.
  // Also always include the summary + full raw text so it never feels incomplete.
  const cleanedLines = raw
    ? raw
        .split(/\n+/)
        .map(cleanLine)
        .filter((l) => l && l.length >= 6)
    : [];

  // Merge super-short headline-like fragments with the next line when possible.
  const merged = [];
  for (let i = 0; i < cleanedLines.length; i++) {
    const cur = cleanedLines[i];
    const next = cleanedLines[i + 1];
    if (cur && cur.length <= 22 && next && next.length >= 24) {
      merged.push(`${cur}: ${next}`);
      i++;
      continue;
    }
    merged.push(cur);
  }

  const recommendations = merged.slice(0, 10).map((t, idx) => ({
    title: `Recommendation ${idx + 1}`,
    text: t,
    type: inferTone(t)
  }));

  const generatedNextSteps = [];
  if (crisis) {
    generatedNextSteps.push("Review the last 10 negative comments and tag the top 3 causes (coverage, pricing, support).");
    generatedNextSteps.push("Prepare a public response and a short FAQ; escalate issues to support.");
    generatedNextSteps.push("Pause or adjust the highest-spend creatives until sentiment stabilizes.");
  } else if (total) {
    generatedNextSteps.push("Reply to the newest comments within 2 hours to increase engagement.");
    generatedNextSteps.push("Publish 1 short-form video and 1 value post this week to test reach." );
    generatedNextSteps.push("Track trending topics and create 1 post addressing the top pain point." );
  } else {
    generatedNextSteps.push("Click refresh (↻) to fetch mentions.");
    generatedNextSteps.push("Set primary company + competitor in Settings.");
  }

  return {
    summaryCards,
    recommendations,
    nextSteps: generatedNextSteps,
    fullText: raw
  };
}

function renderDashboardPage(state) {
  const { settings, alerts, analyze, compare, keywords, suggestions, timeline } = state;

  const all = Object.values(analyze || {}).flat();
  const counts = groupCounts(all);
  const total = all.length || 0;

  const engagementRate = computeEngagementRate(all);
  const sentimentScore = computeSentimentScore(all);
  const activeCampaigns = 3; // placeholder; no campaign model in backend yet
  const reach = total ? Math.round(total * (8 + Math.random() * 6)) : 0; // proxy

  const compStats = compare || {};
  const primary = compStats[settings.company] || { total: 0, negative: 0 };
  const competitor = compStats[settings.competitor] || { total: 0, negative: 0 };
  const share = (primary.total + competitor.total) ? (primary.total / (primary.total + competitor.total)) * 100 : 0;

  const crisis = alerts?.crisis;
  const negPct = Number(alerts?.percent || 0);

  const kpi = (label, value, delta, deltaType) => `
    <div class="card">
      <div class="label2">${escapeHtml(label)}</div>
      <div class="value">${escapeHtml(value)}</div>
      <div class="meta"><span class="delta ${deltaType}">${escapeHtml(delta)}</span></div>
    </div>
  `;

  const feed = buildFeed(all, $("#global-search")?.value || "");

  return `
    <div class="panel">
      <div class="row">
        <div>
          <h2>Overview</h2>
          <div class="sub">Campaign performance and audience mood.</div>
        </div>
        <span class="pill"><span class="live"></span> Live AI monitoring</span>
      </div>
      <div class="kpis">
        ${kpi("Total Mentions", total.toLocaleString(), `${formatPercent(share)} share of voice`, "good")}
        ${kpi("Engagement Rate", formatPercent(engagementRate), "Realtime proxy", "warn")}
        ${kpi(
          "Sentiment Score",
          `${sentimentScore.toFixed(0)}`,
          counts.negative > counts.positive ? "Needs action" : "Healthy",
          counts.negative > counts.positive ? "bad" : "good"
        )}
        ${kpi("Active Campaigns", String(activeCampaigns), crisis ? "Crisis watch" : "Stable", crisis ? "bad" : "good")}
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="panel">
          <div class="row">
            <div>
              <h2>Sentiment Overview</h2>
              <div class="sub">Positive • neutral • negative</div>
            </div>
            <span class="pill">${crisis ? "⚠" : "✓"} ${crisis ? "Risk detected" : "Stable"}</span>
          </div>
          <div class="chart-wrap">
            <div class="chart-center">
              <div class="chart-canvas">
                <canvas id="chart-sentiment" height="140"></canvas>
              </div>
              <div class="chart-legend" role="list">
                <div class="legend-item" role="listitem"><span class="dot pos"></span>Positive <span class="pct">${formatPercent((counts.positive / (total || 1)) * 100)}</span></div>
                <div class="legend-item" role="listitem"><span class="dot neu"></span>Neutral <span class="pct">${formatPercent((counts.neutral / (total || 1)) * 100)}</span></div>
                <div class="legend-item" role="listitem"><span class="dot neg"></span>Negative <span class="pct">${formatPercent((counts.negative / (total || 1)) * 100)}</span></div>
              </div>
              <div class="sub" style="margin-top:10px;">Negative share: <span style="color:${crisis ? "var(--bad)" : "var(--muted)"}">${formatPercent(negPct)}</span></div>
            </div>
          </div>
        </div>

        <div class="panel" style="margin-top:14px;">
          <div class="row">
            <div>
              <h2>Trending Topics</h2>
              <div class="sub">Most discussed keywords</div>
            </div>
          </div>
          <div class="cloud">
            ${
              keywords.length
                ? keywords
                    .map((k) => `<span class="tag ${k.ratio > 0.75 ? "hot" : k.ratio > 0.45 ? "warm" : ""}">${escapeHtml(k.word)}</span>`)
                    .join("")
                : `<span class="sub">Keywords appear when comments are available.</span>`
            }
          </div>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="row">
            <div>
              <h2>Recent Audience Reactions</h2>
              <div class="sub">Latest mentions with sentiment</div>
            </div>
            <span class="pill">Neg ${formatPercent(negPct)}</span>
          </div>
          <div class="feed">${feed}</div>
        </div>

        <div class="panel" style="margin-top:14px;">
          <div class="row">
            <div>
              <h2>AI Insights</h2>
              <div class="sub">Clear, actionable suggestions</div>
            </div>
          </div>
          <div style="margin-top:12px;">
            <button id="open-ai-insights" class="btn" type="button">View AI Insights</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function buildFeed(allComments, query) {
  const q = (query || "").trim().toLowerCase();
  const list = (allComments || [])
    .slice()
    .sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0;
      const db = b.created_at ? new Date(b.created_at).getTime() : 0;
      return db - da;
    })
    .filter((c) => !q || String(c.text || "").toLowerCase().includes(q))
    .slice(0, 18);

  if (list.length === 0) {
    return `<div class="sub">No comments match your search yet.</div>`;
  }

  return list
    .map((c) => {
      const p = c.platform || "web";
      const sent = c.sentiment || "neutral";
      const when = c.created_at ? new Date(c.created_at).toLocaleString() : "—";
      return `
        <div class="feed-item">
          <div class="feed-left">
            <div class="picon" title="${escapeHtml(platformLabel(p))}">${escapeHtml(platformIcon(p))}</div>
            <div class="sent ${escapeHtml(sent)}">${escapeHtml(sent)}</div>
          </div>
          <div class="feed-body">
            <div class="feed-text">${escapeHtml(c.text || "")}</div>
            <div class="feed-meta">
              <span class="pill2">${escapeHtml(platformLabel(p))}</span>
              <span class="pill2">${escapeHtml(when)}</span>
              <span class="pill2">${escapeHtml(c.company || "")}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderSentimentPage(state) {
  // Deep analytics UI with graceful fallbacks (no emotion/topic model in backend yet).
  return `
    <div class="grid">
      <div class="panel">
        <div class="row">
          <div>
            <h2>Sentiment Timeline</h2>
            <div class="sub">How sentiment volume changes over time from stored timestamps.</div>
          </div>
        </div>
        <canvas id="chart-sentiment-timeline" height="190"></canvas>
      </div>
      <div>
        <div class="panel">
          <div class="row">
            <div>
              <h2>Emotion Detection</h2>
              <div class="sub">Ex: excitement, satisfaction, frustration, anger (demo panel).</div>
            </div>
          </div>
          <div style="margin-top:10px;">
            ${renderEmotionBars()}
          </div>
        </div>
        <div class="panel" style="margin-top:14px;">
          <div class="row">
            <div>
              <h2>Topic Sentiment Breakdown</h2>
              <div class="sub">Pricing, network, support, promotions (keyword heuristics).</div>
            </div>
          </div>
          <div style="margin-top:10px;">${renderTopicBreakdown(state)}</div>
        </div>
      </div>
    </div>
  `;
}

function renderEmotionBars() {
  const emotions = [
    { k: "excitement", v: 48, c: "var(--accent2)" },
    { k: "satisfaction", v: 62, c: "var(--good)" },
    { k: "frustration", v: 34, c: "var(--warn)" },
    { k: "anger", v: 18, c: "var(--bad)" }
  ];
  return emotions
    .map((e) => {
      return `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
        <div style="width:110px;font-size:11px;color:var(--muted);text-transform:capitalize;">${escapeHtml(e.k)}</div>
        <div style="flex:1;height:10px;border-radius:999px;background:rgba(111,44,255,.10);position:relative;overflow:hidden;border:1px solid rgba(255,210,0,.12);">
          <div style="position:absolute;inset:0;width:${e.v}%;background:linear-gradient(90deg, ${e.c}, rgba(255,210,0,.22));border-radius:inherit;"></div>
        </div>
        <div style="width:44px;text-align:right;font-size:11px;color:var(--muted);">${e.v}%</div>
      </div>
    `;
    })
    .join("");
}

function renderTopicBreakdown(state) {
  const all = Object.values(state.analyze || {}).flat();
  const topics = [
    { key: "pricing", re: /price|prices|expensive|cost|charge|tariff/i },
    { key: "network", re: /network|signal|coverage|speed|slow|disconnect/i },
    { key: "support", re: /support|customer|respond|response|help/i },
    { key: "promotions", re: /offer|offers|package|promo|promotion|deal/i }
  ];

  const rows = topics.map((t) => {
    const subset = all.filter((c) => t.re.test(String(c.text || "")));
    const total = subset.length || 1;
    const counts = groupCounts(subset);
    const neg = (counts.negative / total) * 100;
    const pos = (counts.positive / total) * 100;
    const risk = neg > 40 ? "high" : neg > 25 ? "med" : "low";
    const color = risk === "high" ? "var(--bad)" : risk === "med" ? "var(--warn)" : "var(--good)";
    return `
      <div style="border:1px solid rgba(111,44,255,.12);background:linear-gradient(90deg, rgba(111,44,255,.08), rgba(3,4,12,.55));border-radius:14px;padding:10px 10px;margin-bottom:10px;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">
          <div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);">${escapeHtml(t.key)}</div>
          <div style="font-size:10px;color:${color};font-weight:800;">${risk.toUpperCase()} RISK</div>
        </div>
        <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;color:var(--muted);font-size:10px;">
          <span class="pill2">Mentions ${subset.length}</span>
          <span class="pill2">Positive ${formatPercent(pos)}</span>
          <span class="pill2">Negative ${formatPercent(neg)}</span>
        </div>
      </div>
    `;
  });
  return rows.join("");
}

function renderCampaignsPage() {
  // UI-first page: backend currently has no campaigns; show a strong table with demo data.
  const items = [
    { name: "5G Launch Teaser", status: "Active", engagement: "High", sentiment: "+22", duration: "7d" },
    { name: "Unlimited Data Weekend", status: "Active", engagement: "Medium", sentiment: "+8", duration: "3d" },
    { name: "Student Pack Promo", status: "Paused", engagement: "Medium", sentiment: "-12", duration: "14d" }
  ];
  const rows = items
    .map((c) => {
      const bad = Number(c.sentiment) < 0;
      return `
        <div class="feed-item" style="align-items:center;">
          <div class="feed-left"><div class="picon">▦</div></div>
          <div class="feed-body">
            <div class="feed-text" style="font-weight:700;">${escapeHtml(c.name)}</div>
            <div class="feed-meta">
              <span class="pill2">Status ${escapeHtml(c.status)}</span>
              <span class="pill2">Engagement ${escapeHtml(c.engagement)}</span>
              <span class="pill2">Duration ${escapeHtml(c.duration)}</span>
            </div>
          </div>
          <div class="sent ${bad ? "negative" : "positive"}" style="min-width:72px;text-align:center;">${escapeHtml(c.sentiment)}</div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="panel" style="margin-top:14px;">
      <div class="row">
        <div>
          <h2>Campaigns</h2>
          <div class="sub">Click-to-drill will be enabled once campaigns are sourced from APIs.</div>
        </div>
      </div>
      <div class="feed" style="max-height:none;">${rows}</div>
    </div>
  `;
}

function renderCompetitorsPage(state) {
  const s = state.settings;
  const stats = state.compare || {};
  const a = stats[s.company] || { total: 0, negative: 0 };
  const b = stats[s.competitor] || { total: 0, negative: 0 };
  const aNeg = a.total ? (a.negative / a.total) * 100 : 0;
  const bNeg = b.total ? (b.negative / b.total) * 100 : 0;
  const total = a.total + b.total || 1;
  const shareA = (a.total / total) * 100;
  const shareB = (b.total / total) * 100;

  return `
    ${renderPageSkeleton("Competitor Comparison", "Benchmark ONE vs competitors: share of voice, sentiment, and risk indicators.")}
    <div class="grid">
      <div class="panel">
        <div class="row">
          <div>
            <h2>Share of Voice</h2>
            <div class="sub">Based on total mentions tracked for both brands.</div>
          </div>
        </div>
        <canvas id="chart-sov" height="190"></canvas>
        <div class="sub" style="margin-top:8px;">${escapeHtml(s.company)} ${formatPercent(shareA)} • ${escapeHtml(s.competitor)} ${formatPercent(shareB)}</div>
      </div>
      <div class="panel">
        <div class="row">
          <div>
            <h2>Negative Sentiment</h2>
            <div class="sub">Compare negative share across the two brands.</div>
          </div>
        </div>
        <canvas id="chart-negcompare" height="190"></canvas>
        <div class="sub" style="margin-top:8px;">${escapeHtml(s.company)} ${formatPercent(aNeg)} • ${escapeHtml(s.competitor)} ${formatPercent(bNeg)}</div>
      </div>
    </div>
  `;
}

const CHAT_STORAGE_KEY = "onepolis.chat";
let chatSessionMessages = [];
let insightsBusy = false;

function loadChat() {
  return Array.isArray(chatSessionMessages) ? chatSessionMessages.slice(-50) : [];
}

function saveChat(messages) {
  chatSessionMessages = Array.isArray(messages) ? messages.slice(-50) : [];
}

function insightsGreetingMsg() {
  return makeAiMsg({
    title: "Hello there",
    paragraph: "I’m the AI assistant — ask a question and I’ll answer using your live monitoring data."
  });
}

function renderInsightsThread(state) {
  const messagesEl = document.getElementById("chat-messages");
  if (!messagesEl) return;
  const thread = [insightsGreetingMsg(), ...loadChat()];
  messagesEl.innerHTML = thread.map(renderChatMessage).join("");
  try {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  } catch {}
  mountChatCompareCharts(state);
}

function makeUserMsg(text) {
  return { role: "user", text: String(text || "").trim(), ts: Date.now() };
}

function makeAiMsg(payload) {
  return { role: "ai", payload, ts: Date.now() };
}

function makeAiThinkingMsg(qid) {
  return { role: "ai", payload: { thinking: true, qid: String(qid || "") }, ts: Date.now() };
}

function computeBestPostingTime(comments) {
  const hours = new Array(24).fill(0);
  for (const c of comments || []) {
    const d = c.created_at ? new Date(c.created_at) : null;
    if (!d || Number.isNaN(d.getTime())) continue;
    hours[d.getHours()] += 1;
  }
  let best = 0;
  for (let h = 1; h < 24; h++) if (hours[h] > hours[best]) best = h;
  return { hour: best, count: hours[best] };
}

function negativePricingComments(comments) {
  return (comments || [])
    .filter((c) => (c.sentiment || "neutral") === "negative")
    .filter((c) => /price|pricing|expensive|cost|charge|tariff/i.test(String(c.text || "")))
    .slice(0, 6);
}

function negativeNetworkSpeedComments(comments) {
  return (comments || [])
    .filter((c) => (c.sentiment || "neutral") === "negative")
    .filter((c) => /speed|slow|slower|lag|buffer|throttl|4g|5g|lte|network|coverage|signal|internet|connection|disconnect|dropped/i.test(String(c.text || "")))
    .slice(0, 6);
}

function negativeTopicComments(comments, topicRegex) {
  const re = topicRegex instanceof RegExp ? topicRegex : null;
  if (!re) return [];
  return (comments || [])
    .filter((c) => (c.sentiment || "neutral") === "negative")
    .filter((c) => re.test(String(c.text || "")))
    .slice(0, 6);
}

function inferComplaintTopic(ql) {
  // Keep this small and grounded: only infer topics we can validate with keyword matches in the dataset.
  if (/packet|packets|bundle|bundles|plan|plans|package|packages|addon|add-on|data pack|datapack/i.test(ql)) {
    return {
      label: "packets / bundles",
      regex: /packet|packets|bundle|bundles|plan|plans|package|packages|addon|add-on|data pack|datapack/i
    };
  }
  if (/coverage|signal|network|internet|4g|5g|lte|speed|slow|lag|buffer|disconnect|dropped/i.test(ql)) {
    return {
      label: "coverage / network quality",
      regex: /coverage|signal|network|internet|4g|5g|lte|speed|slow|lag|buffer|disconnect|dropped/i
    };
  }
  if (/support|customer service|call center|agent|representative|helpdesk|reply|respond/i.test(ql)) {
    return {
      label: "customer support",
      regex: /support|customer service|call center|agent|representative|helpdesk|reply|respond/i
    };
  }
  if (/price|pricing|cost|charge|tariff|bill|billing|invoice/i.test(ql)) {
    return {
      label: "pricing / billing",
      regex: /price|pricing|cost|charge|tariff|bill|billing|invoice/i
    };
  }
  return null;
}

function buildHybridAnswer(question, state) {
  const q = String(question || "").trim();
  const ql = q.toLowerCase();
  const all = Object.values(state.analyze || {}).flat();

  const alerts = state.alerts || {};
  const negPct = Number(alerts.percent || 0);
  const engagement = computeEngagementRate(all);
  const sentimentScore = computeSentimentScore(all);
  const keywords = (state.keywords || []).slice(0, 6).map((k) => k.word);

  const company = state.settings?.company || "";
  const competitor = state.settings?.competitor || "";
  const compare = state.compare || {};
  const a = compare[company] || { total: 0, negative: 0 };
  const b = compare[competitor] || { total: 0, negative: 0 };
  const aNeg = a.total ? (a.negative / a.total) * 100 : 0;
  const bNeg = b.total ? (b.negative / b.total) * 100 : 0;

  const bestTime = computeBestPostingTime(all);
  const pricingNeg = negativePricingComments(all);
  const networkNeg = negativeNetworkSpeedComments(all);

  const wantsCompare = /compare|competitor|vodafone|benchmark|vs\b/.test(ql);
  const wantsPricingNeg =
    (/pricing|price|expensive|tariff|cost/.test(ql) && /negative|complain|complaint|bad|angry|frustrat/.test(ql)) ||
    /negative comments.*pricing|pricing.*negative comments/.test(ql);
  const wantsNetworkSpeed =
    (/speed|internet|network|coverage|signal|4g|5g|lte|connection|disconnect|dropped|slow|lag|buffer/.test(ql) &&
      /dissat|negative|complain|complaint|bad|issue|problem|angry|frustrat/.test(ql)) ||
    /dissat.*speed|speed.*dissat|slow.*internet|internet.*slow|coverage.*problem|problem.*coverage/.test(ql);
  const wantsComplaint = /dissat|negative|complain|complaint|bad|issue|problem|angry|frustrat|hate|terrible/i.test(ql);
  const topic = wantsComplaint ? inferComplaintTopic(ql) : null;
  const wantsTrends = /trend|trending|topics|keywords|hashtags/.test(ql);
  const wantsBestTime = /best.*time|posting.*time|when.*post|optimal.*hour|peak/.test(ql);
  const wantsWhyDrop = /why.*drop|dropping|decrease|down|fall/.test(ql) && (/sentiment|engagement/.test(ql) || ql.includes("why"));
  const wantsImprove = /improve|what should we do|recommend|suggest|action|next step|optimi/.test(ql);

  if (wantsCompare) {
    const chartId = `cmp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const shareTotal = (a.total + b.total) || 1;
    const shareA = (a.total / shareTotal) * 100;
    const shareB = (b.total / shareTotal) * 100;
    return {
      title: "Competitor comparison",
      paragraph: `Here’s a quick competitor snapshot using the mentions we’re currently tracking for ${company} and ${competitor}. I’m looking at share of voice (how often each brand is mentioned) and the negative share (how much of that volume is negative). If your negative share is higher, the market is reacting more critically to your campaign messaging or customer experience. The fastest win is to identify the single repeated complaint pattern and address it publicly, then measure if negative share drops over the next hours.`,
      cards: [
        { k: company, v: `${a.total} mentions`, meta: `Negative ${formatPercent(aNeg, 0)}` },
        { k: competitor, v: `${b.total} mentions`, meta: `Negative ${formatPercent(bNeg, 0)}` },
        { k: "Share of voice", v: `${formatPercent(shareA, 0)} vs ${formatPercent(shareB, 0)}`, meta: "Mentions-based" }
      ],
      charts: {
        type: "compare",
        id: chartId,
        company,
        competitor
      },
      suggestion:
        aNeg > bNeg
          ? `Competitor sentiment looks healthier. Clarify your offer and address the top complaint topic within 24h.`
          : `You are holding stronger sentiment than ${competitor}. Double down on what’s working and increase investment in the best-performing format.`,
      actions: [
        { label: "View Alerts", route: "#/alerts" }
      ]
    };
  }

  if (wantsPricingNeg) {
    const items = pricingNeg.map((c) => ({ text: String(c.text || "").slice(0, 140), platform: platformLabel(c.platform || "") }));
    return {
      title: "Negative comments about pricing",
      paragraph: `I’m seeing a cluster of negative comments that reference pricing language (price, expensive, cost, tariff). That usually means people either don’t understand the offer terms or they feel the value doesn’t match the price point. The best immediate move is a short, clear clarification post that explains the price in one sentence, lists what’s included, and links to a simple FAQ. After you publish, watch whether the negative share stabilizes as replies shift from frustration to questions.`,
      cards: [
        { k: "Negative share", v: formatPercent(negPct, 0), meta: alerts.crisis ? "Crisis watch" : "Baseline" },
        { k: "Pricing negatives", v: String(pricingNeg.length), meta: "Latest sample" }
      ],
      list: items,
      suggestion: "Clarify pricing in a short follow-up post. Pin it and reply to top threads to reduce confusion.",
      actions: [
        { label: "View Alerts", route: "#/alerts" },
        { label: "Open Sentiment", route: "#/sentiment" }
      ]
    };
  }

  if (wantsNetworkSpeed) {
    const items = networkNeg.map((c) => ({ text: String(c.text || "").slice(0, 140), platform: platformLabel(c.platform || "") }));
    return {
      title: "Internet speed dissatisfaction",
      paragraph: networkNeg.length
        ? "Yes — there are negative mentions referencing speed/coverage/network quality in the data currently loaded. Here’s a small sample."
        : "I don’t see clear negative mentions about speed/coverage in the data currently loaded (keyword match). Try Refresh if you expect recent issues.",
      cards: [
        { k: "Speed/network negatives", v: String(networkNeg.length), meta: "Latest sample" },
        { k: "Negative share", v: formatPercent(negPct, 0), meta: alerts.crisis ? "Crisis watch" : "Baseline" },
        { k: "Top keyword", v: keywords[0] || "—", meta: "Overall" }
      ],
      list: items,
      suggestion: "Reply asking for location + device, and publish a short status update if this topic is rising.",
      actions: [
        { label: "View Alerts", route: "#/alerts" },
        { label: "Open Sentiment", route: "#/sentiment" }
      ]
    };
  }

  // Generic complaint handler: "Are people complaining about X?" (packets/bundles/coverage/support/billing)
  // where X is a keyword-matchable topic in the loaded dataset.
  if (topic) {
    const matches = negativeTopicComments(all, topic.regex);
    const items = matches.map((c) => ({ text: String(c.text || "").slice(0, 140), platform: platformLabel(c.platform || "") }));
    return {
      title: `Complaints about ${topic.label}`,
      paragraph: matches.length
        ? `Yes — there are negative mentions matching ${topic.label} in the data currently loaded. Here’s a small sample.`
        : `I don’t see clear negative mentions about ${topic.label} in the data currently loaded (keyword match). Try Refresh if you expect recent issues.`,
      cards: [
        { k: "Topic negatives", v: String(matches.length), meta: topic.label },
        { k: "Negative share", v: formatPercent(negPct, 0), meta: alerts.crisis ? "Crisis watch" : "Baseline" },
        { k: "Mentions", v: String(all.length), meta: company }
      ],
      list: items,
      suggestion: "Confirm scope (platform + timeframe), then reply to top threads with one clear clarification.",
      actions: [
        { label: "Open Sentiment", route: "#/sentiment" },
        { label: "View Alerts", route: "#/alerts" }
      ]
    };
  }

  if (wantsTrends) {
    return {
      title: "Trending topics",
      paragraph: `These are the topics that appear most often in your recent mentions right now. Think of them as the “conversation anchors” your audience is using. When a keyword rises in frequency, it’s often tied to one of three things: a new offer detail people are trying to understand, a service experience issue, or a competitor narrative pulling attention away. Use the top keywords in your next post headline and answer the single most repeated question to turn passive chatter into engagement.`,
      cards: [
        { k: "Top keywords", v: keywords.length ? keywords.join(", ") : "—", meta: "Most frequent" },
        { k: "Mentions", v: String(all.length), meta: company }
      ],
      suggestion: "Use the top 1–2 keywords in your next post and address the most repeated question in replies.",
      actions: [
        { label: "Dashboard", route: "#/dashboard" },
        { label: "View Alerts", route: "#/alerts" }
      ]
    };
  }

  if (wantsBestTime) {
    const hh = String(bestTime.hour).padStart(2, "0") + ":00";
    return {
      title: "Best posting time",
      paragraph: `Based on the timestamps we have for your mentions, this is the hour where conversation activity peaks. Posting close to that window increases the probability that your content is seen while people are already talking and scrolling. The practical approach is to publish the main post 15–30 minutes before the peak, then keep a community manager ready to reply for the next hour. If you can, A/B test two post styles (informative vs emotional) at the same time window and compare engagement.`,
      cards: [
        { k: "Peak hour", v: hh, meta: `${bestTime.count} mentions` },
        { k: "Engagement", v: formatPercent(engagement, 0), meta: "Proxy" }
      ],
      suggestion: `Schedule key posts around ${hh}. Test 2 variants (informative vs emotional) to improve engagement.`,
      actions: [
        { label: "Campaigns", route: "#/campaigns" },
        { label: "Dashboard", route: "#/dashboard" }
      ]
    };
  }

  if (wantsWhyDrop) {
    const reason = pricingNeg.length
      ? "Negative sentiment clusters around pricing language (price/expensive/tariff)."
      : alerts.crisis
      ? "Negative sentiment is elevated across recent mentions."
      : "Signals are mixed; the strongest pattern is in recurring topics and replies.";
    return {
      title: "Why performance is dropping",
      paragraph: `Here’s what the data suggests about the drop. ${reason} When negative share rises while engagement stalls, it usually means one of your campaign claims is being questioned publicly, or a service experience issue is leaking into the comments. The fastest diagnostic is: identify the most repeated negative topic, check whether it’s spiking on a specific platform, and then respond with a clarifying post plus direct replies to the top threads. After that, the best success metric is whether negative share declines over the next 6 hours.`,
      cards: [
        { k: "Engagement", v: formatPercent(engagement, 0), meta: "Proxy" },
        { k: "Sentiment score", v: sentimentScore.toFixed(0), meta: `Negative ${formatPercent(negPct, 0)}` },
        { k: "Top keywords", v: keywords.length ? keywords.slice(0, 3).join(", ") : "—", meta: "Most frequent" }
      ],
      suggestion: "Respond fast to the top negative thread, clarify the offer, and post an explanatory update within 2–4 hours.",
      actions: [
        { label: "View Alerts", route: "#/alerts" },
        { label: "Open Sentiment", route: "#/sentiment" }
      ]
    };
  }

  if (wantsImprove) {
    const hh = String(bestTime.hour).padStart(2, "0") + ":00";
    return {
      title: "What to improve",
      paragraph: `If you want a fast lift, focus on one improvement at a time and measure it. The current patterns suggest you’ll get the biggest impact by clarifying the offer (especially around pricing/terms), publishing at the peak activity window, and using a format that tends to create replies. Don’t try to fix everything in one post—pick a single message, make it extremely clear, then engage in the comments for 30–60 minutes. That usually reduces negativity and increases meaningful engagement quickly.`,
      cards: [
        { k: "Action", v: "Clarify pricing", meta: pricingNeg.length ? "Pricing concern detected" : "Common friction" },
        { k: "Timing", v: `Post around ${hh}`, meta: "Peak activity" },
        { k: "Format", v: "Short video", meta: "Often higher engagement" }
      ],
      suggestion: "Pick 1 action today: clarify pricing + pin the post. Re-check negative share after 6 hours.",
      actions: [
        { label: "Dashboard", route: "#/dashboard" },
        { label: "View Alerts", route: "#/alerts" }
      ]
    };
  }

  const fallback = String(state.suggestions || "").trim();
  const compareHint = company && competitor && (compare?.[company]?.total || compare?.[competitor]?.total);

  // If the question doesn't match a supported intent, avoid hallucinating.
  // Keep the response short and anchored to what we actually have loaded.
  const supported = wantsCompare || wantsPricingNeg || wantsNetworkSpeed || Boolean(topic) || wantsTrends || wantsBestTime || wantsWhyDrop || wantsImprove;
  const shortFallback = fallback ? fallback.replace(/\s+/g, " ").slice(0, 160) : "";

  return {
    title: "AI insight",
    paragraph: supported
      ? `Here’s what the current data supports for your question.`
      : `I can’t answer that precisely from the data currently loaded in this dashboard. Ask about sentiment, competitor comparison, trending topics, pricing complaints, or best posting time.`,
    cards: [
      { k: "Mentions", v: String(all.length), meta: company },
      { k: "Negative share", v: formatPercent(negPct, 0), meta: alerts.crisis ? "Crisis watch" : "Baseline" },
      { k: "Top keyword", v: keywords[0] || "—", meta: compareHint ? `vs ${competitor}` : "" }
    ],
    text: supported
      ? (shortFallback || "")
      : "Which one do you want to investigate: sentiment drop, competitor comparison, pricing complaints, trending topics, or best time to post?",
    suggestion: supported
      ? "Ask one specific question for the fastest insight."
      : "Example: “Compare our campaign with competitors”.",
    actions: [
      { label: "View Alerts", route: "#/alerts" }
    ]
  };
}

const chatCompareCharts = new Map();

function mountChatCompareCharts(state) {
  if (!ensureChartJs()) return;
  const nodes = Array.from(document.querySelectorAll("[data-compare-charts]"));
  if (!nodes.length) return;

  const accent = themeVar("--accent", "#6f2cff");
  const accent2 = themeVar("--accent2", "#ffd200");
  const mutedTick = "rgba(139,143,170,.85)";
  const grid = "rgba(255,255,255,.04)";

  for (const el of nodes) {
    const id = el.getAttribute("data-compare-charts") || "";
    if (!id) continue;

    const s = state.settings;
    const stats = state.compare || {};
    const a = stats[s.company] || { total: 0, negative: 0 };
    const b = stats[s.competitor] || { total: 0, negative: 0 };
    const total = a.total + b.total || 1;
    const shareA = (a.total / total) * 100;
    const shareB = (b.total / total) * 100;
    const aNeg = a.total ? (a.negative / a.total) * 100 : 0;
    const bNeg = b.total ? (b.negative / b.total) * 100 : 0;

    const c1 = document.getElementById(`chat-sov-${id}`)?.getContext?.("2d");
    const c2 = document.getElementById(`chat-neg-${id}`)?.getContext?.("2d");
    if (!c1 || !c2) continue;

    const prev = chatCompareCharts.get(id);
    destroy(prev?.sov);
    destroy(prev?.neg);

    const sov = new Chart(c1, {
      type: "bar",
      data: {
        labels: [s.company, s.competitor],
        datasets: [
          {
            data: [shareA, shareB],
            backgroundColor: [hexToRgba(accent, 0.55), hexToRgba(accent2, 0.55)],
            borderColor: "rgba(255,255,255,.10)",
            borderWidth: 1,
            borderRadius: 12
          }
        ]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: mutedTick }, grid: { color: grid } },
          y: { ticks: { callback: (v) => v + "%", color: mutedTick }, grid: { color: grid }, max: 100 }
        }
      }
    });

    const neg = new Chart(c2, {
      type: "bar",
      data: {
        labels: [s.company, s.competitor],
        datasets: [
          {
            data: [aNeg, bNeg],
            backgroundColor: [hexToRgba(accent, 0.55), "rgba(255,75,92,.55)"],
            borderColor: "rgba(255,255,255,.10)",
            borderWidth: 1,
            borderRadius: 12
          }
        ]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: mutedTick }, grid: { color: grid } },
          y: { ticks: { callback: (v) => v + "%", color: mutedTick }, grid: { color: grid }, max: 100 }
        }
      }
    });

    chatCompareCharts.set(id, { sov, neg });
  }
}

function renderChatMessage(m) {
  if (m.role === "user") {
    return `
      <div class="chat-row user">
        <div class="bubble user"><div class="chat-label">You</div>${escapeHtml(m.text)}</div>
      </div>
    `;
  }

  const p = m.payload || {};

  if (p.thinking) {
    return `
      <div class="chat-row ai">
        <div class="bubble ai">
          <div class="chat-label">AI Marketing Assistant</div>
          <div class="chat-thinking">
            <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            <span class="chat-thinking-text">Thinking…</span>
          </div>
        </div>
      </div>
    `;
  }

  const cards = Array.isArray(p.cards)
    ? `<div class="chat-cards">${p.cards
        .map(
          (c) => `
          <div class="chat-card${c?.tone === "good" ? " good" : c?.tone === "bad" ? " bad" : ""}">
            <div class="k">${escapeHtml(c.k)}</div>
            <div class="v">${escapeHtml(c.v)}</div>
            <div class="m">${escapeHtml(c.meta || "")}</div>
          </div>
        `
        )
        .join("")}</div>`
    : "";

  const list = Array.isArray(p.list)
    ? `<div class="chat-list">${p.list
        .map(
          (it) => `
          <div class="chat-list-item">
            <div class="t">${escapeHtml(it.text)}</div>
            <div class="m">${escapeHtml(it.platform || "")}</div>
          </div>
        `
        )
        .join("")}</div>`
    : "";

  const actions = Array.isArray(p.actions)
    ? `<div class="chat-actions">${p.actions
        .map((a) => {
          const ra = a?.action ? `data-action="${escapeHtml(a.action)}"` : `data-route="${escapeHtml(a.route || "")}"`;
          const topicAttr = a?.topic ? `data-topic="${escapeHtml(a.topic)}"` : "";
          return `<button class="chipbtn" type="button" ${ra} ${topicAttr}>${escapeHtml(a.label)}</button>`;
        })
        .join("")}</div>`
    : "";

  const charts = p.charts?.type === "compare" && p.charts?.id
    ? `
      <div class="chat-charts" data-compare-charts="${escapeHtml(p.charts.id)}">
        <div class="chat-chart">
          <div class="sub" style="margin:0 0 8px 0;">Share of Voice</div>
          <canvas id="chat-sov-${escapeHtml(p.charts.id)}" height="170"></canvas>
        </div>
        <div class="chat-chart">
          <div class="sub" style="margin:0 0 8px 0;">Negative Sentiment</div>
          <canvas id="chat-neg-${escapeHtml(p.charts.id)}" height="170"></canvas>
        </div>
      </div>
    `
    : "";

  return `
    <div class="chat-row ai">
      <div class="bubble ai">
        <div class="chat-label">AI Marketing Assistant</div>
        <div class="chat-title">${escapeHtml(p.title || "Insight")}</div>
        ${p.paragraph ? `<div class="chat-paragraph">${escapeHtml(p.paragraph)}</div>` : ""}
        ${cards}
        ${charts}
        ${p.text ? `<div class="chat-text">${escapeHtml(p.text)}</div>` : ""}
        ${list}
        ${p.suggestion ? `<div class="chat-suggestion"><span class="chat-badge">Suggestion</span> ${escapeHtml(p.suggestion)}</div>` : ""}
        ${actions}
      </div>
    </div>
  `;
}

function renderInsightsChatPage(state) {
  const messages = loadChat();
  const suggested = [
    "Why is sentiment dropping today?",
    "Compare our campaign with competitors",
    "What should we do to improve engagement?",
    "Show me negative comments about pricing",
    "Show trending topics",
    "Best posting time"
  ];

  const thread = [insightsGreetingMsg(), ...messages];

  return `
    <div class="panel" style="margin-top:14px;">
      <div class="row">
        <div>
          <h2>AI Marketing Assistant</h2>
          <div class="sub">Context-aware answers based on your live data.</div>
        </div>
      </div>

      <div class="chat-shell">
        <div id="chat-messages" class="chat-messages">
          ${thread.map(renderChatMessage).join("")}
        </div>

        <div class="chat-composer">
          <div class="modebar" id="insights-modebar">
            <button class="modepill" type="button" data-mode="default">Default</button>
            <button class="modepill" type="button" data-mode="ad">Ad Analyzer</button>
          </div>

          <div class="modepanel" id="mode-default">
          <div class="chat-chips" id="chat-chips">
            ${suggested.map((s) => `<button class="chipbtn" type="button" data-prompt="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join("")}
          </div>

          <div class="chat-input">
            <input id="chat-input" class="field" placeholder="Ask anything…" />
            <button id="chat-send" class="btn" type="button">Send</button>
          </div>
          </div>

          <div class="modepanel hidden" id="mode-ad">
            <div class="sub" style="margin:0 0 6px 0;">Upload image or video</div>
            <div class="ad-row">
              <input id="ad-file" class="field" type="file" accept="image/*,video/*" />
              <select id="ad-platform" class="field">
                <option value="">Platform…</option>
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="TikTok">TikTok</option>
              </select>
              <button id="ad-send" class="btn" type="button">Analyze</button>
            </div>
            <div style="margin-top:10px;">
              <input id="ad-caption" class="field" placeholder="Caption (optional)" />
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAlertsPage(state) {
  const a = state.alerts || {};
  const sev = a.crisis ? "high" : a.percent > 25 ? "med" : "low";
  const when = new Date().toLocaleString();
  const rows = [
    {
      title: a.crisis ? "Negative sentiment spike" : "Sentiment within baseline",
      severity: sev,
      meta: `${state.settings.company} • negative ${formatPercent(a.percent || 0)} • total ${a.total || 0}`,
      time: when
    },
    ...demoAlerts
  ];

  return `
    <div class="panel" style="margin-top:14px;">
      <div class="row">
        <div>
          <h2>Live Alerts</h2>
          <div class="sub">Color-coded by severity with recommended response.</div>
        </div>
      </div>
      <div class="feed" style="max-height:none;">
        ${rows
          .map((r) => {
            const cls = r.severity === "high" ? "negative" : r.severity === "med" ? "neutral" : "positive";
            return `
              <div class="feed-item" style="align-items:center;">
                <div class="feed-left"><div class="picon">⚑</div></div>
                <div class="feed-body">
                  <div class="feed-text" style="font-weight:800;">${escapeHtml(r.title)}</div>
                  <div class="feed-meta">
                    <span class="pill2">${escapeHtml(r.time)}</span>
                    <span class="pill2">${escapeHtml(r.meta)}</span>
                    <span class="pill2">Source: multi-platform</span>
                  </div>
                </div>
                <div class="sent ${cls}" style="min-width:86px;text-align:center;">${escapeHtml(r.severity)}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderSettingsPage(state) {
  const s = state.settings;
  return `
    ${renderPageSkeleton("Settings", "Choose company and competitor. Data updates only when you click Refresh.")}
    <div class="grid">
      <div class="panel">
        <div class="row">
          <div>
            <h2>Monitoring</h2>
            <div class="sub">These settings control what the dashboard tracks.</div>
          </div>
        </div>
        <div style="margin-top:12px;display:grid;gap:10px;">
          <label class="sub">Primary company</label>
          <input id="set-company" class="field" value="${escapeHtml(s.company)}" />
          <label class="sub">Competitor</label>
          <input id="set-competitor" class="field" value="${escapeHtml(s.competitor)}" />
          <button id="set-save" class="btn" type="button">Save settings</button>
        </div>
      </div>
      <div class="panel">
        <div class="row">
          <div>
            <h2>Account</h2>
            <div class="sub">Demo authentication (local). Replace with Supabase Auth when ready.</div>
          </div>
        </div>
        <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
          <button id="logout" class="btn secondary" type="button">Log out</button>
        </div>
      </div>
    </div>
  `;
}

function renderRoute(routeKey, state) {
  if (routeKey === "dashboard") return renderDashboardPage(state);
  if (routeKey === "sentiment") return renderSentimentPage(state);
  if (routeKey === "campaigns") return renderCampaignsPage();
  if (routeKey === "insights") return renderInsightsChatPage(state);
  if (routeKey === "alerts") return renderAlertsPage(state);
  if (routeKey === "settings") return renderSettingsPage(state);
  return renderPageSkeleton("Dashboard", "Loading…");
}

/* Charts (Chart.js via CDN) */
let chartSentiment = null;
let chartTimeline = null;
let chartSov = null;
let chartNeg = null;
let chartSentTimeline = null;

function ensureChartJs() {
  return typeof window.Chart !== "undefined";
}

function destroy(chart) {
  try {
    chart?.destroy?.();
  } catch {}
}

function mountCharts(routeKey, state) {
  if (!ensureChartJs()) return;

  // Defer chart creation to the next frame to ensure the canvas
  // is present and laid out after fast route renders.
  window.requestAnimationFrame(() => {
  const accent = themeVar("--accent", "#6f2cff");
  const accent2 = themeVar("--accent2", "#ffd200");
  const warn = themeVar("--warn", "#ffd200");
  const mutedTick = "rgba(139,143,170,.85)";
  const grid = "rgba(255,255,255,.04)";

  if (routeKey === "dashboard") {
    const all = Object.values(state.analyze || {}).flat();
    const counts = groupCounts(all);
    const ctx1 = $("#chart-sentiment")?.getContext?.("2d");

    destroy(chartSentiment);
    destroy(chartTimeline);

    if (ctx1) {
      chartSentiment = new Chart(ctx1, {
        type: "doughnut",
        data: {
          labels: ["Positive", "Neutral", "Negative"],
          datasets: [
            {
              data: [counts.positive, counts.neutral, counts.negative],
              backgroundColor: ["rgba(53,224,161,.90)", hexToRgba(warn, 0.90), "rgba(255,75,92,.90)"],
              borderWidth: 0,
              spacing: 2,
              hoverOffset: 6
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              callbacks: {
                label: (ctx) => {
                  const v = Number(ctx.parsed || 0);
                  const total = (counts.positive + counts.neutral + counts.negative) || 1;
                  const pct = (v / total) * 100;
                  return `${ctx.label}: ${v} (${pct.toFixed(0)}%)`;
                }
              }
            }
          },
          cutout: "72%"
        }
      });
    }
  }

  if (routeKey === "competitors") {
    const s = state.settings;
    const stats = state.compare || {};
    const a = stats[s.company] || { total: 0, negative: 0 };
    const b = stats[s.competitor] || { total: 0, negative: 0 };
    const total = a.total + b.total || 1;
    const shareA = (a.total / total) * 100;
    const shareB = (b.total / total) * 100;
    const aNeg = a.total ? (a.negative / a.total) * 100 : 0;
    const bNeg = b.total ? (b.negative / b.total) * 100 : 0;

    const c1 = $("#chart-sov")?.getContext?.("2d");
    const c2 = $("#chart-negcompare")?.getContext?.("2d");
    destroy(chartSov);
    destroy(chartNeg);

    if (c1) {
      chartSov = new Chart(c1, {
        type: "bar",
        data: {
          labels: [s.company, s.competitor],
          datasets: [
            {
              data: [shareA, shareB],
              backgroundColor: [hexToRgba(accent, 0.55), hexToRgba(accent2, 0.55)],
              borderColor: "rgba(255,255,255,.10)",
              borderWidth: 1,
              borderRadius: 12
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: mutedTick }, grid: { color: grid } },
            y: { ticks: { callback: (v) => v + "%", color: mutedTick }, grid: { color: grid }, max: 100 }
          }
        }
      });
    }

    if (c2) {
      chartNeg = new Chart(c2, {
        type: "bar",
        data: {
          labels: [s.company, s.competitor],
          datasets: [
            {
              data: [aNeg, bNeg],
              backgroundColor: ["rgba(255,75,92,.55)", hexToRgba(warn, 0.42)],
              borderColor: "rgba(255,255,255,.10)",
              borderWidth: 1,
              borderRadius: 12
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: mutedTick }, grid: { color: grid } },
            y: { ticks: { callback: (v) => v + "%", color: mutedTick }, grid: { color: grid }, max: 100 }
          }
        }
      });
    }
  }

  if (routeKey === "sentiment") {
    const all = Object.values(state.analyze || {}).flat();
    const by = seriesByDay(all);
    const c = $("#chart-sentiment-timeline")?.getContext?.("2d");
    destroy(chartSentTimeline);
    if (c) {
      chartSentTimeline = new Chart(c, {
        type: "line",
        data: {
          labels: by.labels.length ? by.labels : ["—"],
          datasets: [
            {
              label: "Mentions",
              data: by.values.length ? by.values : [0],
              borderColor: hexToRgba(accent, 0.95),
              backgroundColor: hexToRgba(accent, 0.14),
              fill: true,
              tension: 0.35,
              pointRadius: by.values.length < 2 ? 4 : 0,
              pointHoverRadius: 6
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: mutedTick }, grid: { color: grid } },
            y: { ticks: { color: mutedTick }, grid: { color: grid } }
          }
        }
      });
    }
  }

  });
}

async function loadState(settings, signal) {
  const company = settings.company;
  const competitor = settings.competitor;

  const [alerts, compare, analyze, suggestions] = await Promise.all([
    safeFetchWithSignal(`/api/alerts?company=${encodeURIComponent(company)}`, signal),
    safeFetchWithSignal(`/api/compare?company1=${encodeURIComponent(company)}&company2=${encodeURIComponent(competitor)}`, signal),
    safeFetchWithSignal(`/api/analyzecomments?company=${encodeURIComponent(company)}`, signal),
    safeFetchWithSignal(`/api/suggestions?company1=${encodeURIComponent(company)}&company2=${encodeURIComponent(competitor)}`, signal).catch(() => ({ suggestion: "" }))
  ]);

  const all = Object.values(analyze || {}).flat();
  const keywords = extractKeywords(all, company, competitor);
  const timeline = seriesByDay(all);

  return {
    settings,
    alerts,
    compare,
    analyze,
    keywords,
    timeline,
    suggestions: suggestions?.suggestion || ""
  };
}

let lastState = null;
let renderToken = 0;
let inFlight = null;

async function renderApp() {
  const token = ++renderToken;

  // Abort any in-flight load so it can't update the UI after a fast nav.
  try {
    inFlight?.abort?.();
  } catch {}
  inFlight = typeof AbortController !== "undefined" ? new AbortController() : null;

  if (!isAuthed()) {
    document.body.classList.remove("route-insights");
    $("#login").classList.remove("hidden");
    $("#app").classList.add("hidden");
    return;
  }

  $("#login").classList.add("hidden");
  $("#app").classList.remove("hidden");

  const routeKey = currentRoute();
  const settings = loadSettings();

  document.body.classList.toggle("route-insights", routeKey === "insights");

  setActiveNav(routeKey);
  renderTopbar(routeKey, settings);

  scheduleDemoAlert(lastState);

  const main = $("#main");

  try {
    // Instant render using last known state (if settings match)
    const canUseLast =
      lastState &&
      lastState.settings &&
      lastState.settings.company === settings.company &&
      lastState.settings.competitor === settings.competitor;

    if (canUseLast) {
      main.innerHTML = renderRoute(routeKey, lastState);
      mountCharts(routeKey, lastState);
    } else {
      main.innerHTML = renderPageSkeleton("Loading", "Fetching latest signals…");
    }

    const state = await loadState(settings, inFlight?.signal);

    // Only the latest navigation is allowed to paint.
    if (token !== renderToken) return;

    lastState = state;
    main.innerHTML = renderRoute(routeKey, state);
    mountCharts(routeKey, state);

    scheduleDemoAlert(state);

    if (routeKey === "insights") {
      const input = $("#chat-input");
      const send = $("#chat-send");
      const chips = $("#chat-chips");
      const messagesEl = $("#chat-messages");
      const modebar = $("#insights-modebar");
      const modeDefault = $("#mode-default");
      const modeAd = $("#mode-ad");
      const modeCaptions = $("#mode-captions");
      const modeStrategy = $("#mode-strategy");
      const adFile = $("#ad-file");
      const adCaption = $("#ad-caption");
      const adPlatform = $("#ad-platform");
      const adSend = $("#ad-send");
      const capTopic = $("#cap-topic");
      const capSend = $("#cap-send");
      const strTopic = $("#str-topic");
      const strSend = $("#str-send");

      const scrollToBottom = () => {
        try {
          if (!messagesEl) return;
          messagesEl.scrollTop = messagesEl.scrollHeight;
        } catch {}
      };

      const scrollToTop = () => {
        try {
          if (!messagesEl) return;
          messagesEl.scrollTop = 0;
        } catch {}
      };

      window.requestAnimationFrame(() => {
        scrollToBottom();
        mountChatCompareCharts(state);
      });

      const setMode = (next) => {
        insightsMode = next || "default";
        try {
          const panels = [modeDefault, modeAd, modeCaptions, modeStrategy];
          for (const p of panels) p?.classList.add("hidden");
          if (insightsMode === "default") modeDefault?.classList.remove("hidden");
          if (insightsMode === "ad") modeAd?.classList.remove("hidden");
          if (insightsMode === "captions") modeCaptions?.classList.remove("hidden");
          if (insightsMode === "strategy") modeStrategy?.classList.remove("hidden");
          const pills = Array.from(modebar?.querySelectorAll?.("button[data-mode]") || []);
          for (const b of pills) b.classList.toggle("active", b.getAttribute("data-mode") === insightsMode);
        } catch {}
      };

      setMode(insightsMode);

      if (modebar) {
        modebar.onclick = (e) => {
          const b = e.target?.closest?.("button[data-mode]");
          const m = b?.getAttribute?.("data-mode");
          if (m) setMode(m);
        };
      }

      const doSend = (text) => {
        const t = String(text || "").trim();
        if (!t) return;
        if (insightsBusy) return;
        insightsBusy = true;

        const qid = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const msgs = loadChat();
        msgs.push(makeUserMsg(t));
        msgs.push(makeAiThinkingMsg(qid));
        saveChat(msgs);

        if (input) input.value = "";
        renderInsightsThread(state);

        window.setTimeout(() => {
          try {
            const next = loadChat();
            const idx = next.findIndex((m) => m?.role === "ai" && m?.payload?.thinking && m?.payload?.qid === qid);
            const answer = makeAiMsg(buildHybridAnswer(t, state));
            if (idx >= 0) next[idx] = answer;
            else next.push(answer);
            saveChat(next);
          } finally {
            insightsBusy = false;
            renderInsightsThread(state);
          }
        }, 2000);
      };

      const doModeThinking = (label) => {
        const qid = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const msgs = loadChat();
        msgs.push(makeUserMsg(label));
        msgs.push(makeAiThinkingMsg(qid));
        saveChat(msgs);
        renderInsightsThread(state);
        return qid;
      };

      const replaceThinkingWith = (qid, payload) => {
        const next = loadChat();
        const idx = next.findIndex((m) => m?.role === "ai" && m?.payload?.thinking && m?.payload?.qid === qid);
        const answer = makeAiMsg(payload);
        if (idx >= 0) next[idx] = answer;
        else next.push(answer);
        saveChat(next);
      };

      const doCaptions = async () => {
        const topic = String(capTopic?.value || "").trim();
        if (!topic) return;
        if (insightsBusy) return;
        insightsBusy = true;
        const qid = doModeThinking(`Caption Generator: ${topic}`);
        try {
          const out = await apiPostJson("/api/ai/captions", { topic });
          const data = out?.data || null;
          const hashtags = Array.isArray(data?.hashtags) ? data.hashtags : [];
          const list = [
            { platform: "Instagram", text: data?.instagram_caption || "" },
            { platform: "Facebook", text: data?.facebook_caption || "" },
            { platform: "TikTok", text: data?.tiktok_caption || "" }
          ].filter((x) => String(x.text || "").trim());

          const payload = {
            title: "Caption Generator",
            paragraph: "Here are platform-tailored captions you can use right away. Adjust the first line to match your offer details and keep the CTA consistent.",
            cards: [
              { k: "Hashtags", v: hashtags.length ? String(hashtags.length) : "—", meta: "Suggested" },
              { k: "CTA", v: String(data?.call_to_action || "—").slice(0, 28), meta: "Short" }
            ],
            list,
            suggestion: hashtags.length ? hashtags.join(" ").slice(0, 160) : "Add 5–10 niche hashtags + 1–2 brand tags.",
            actions: [
              { label: "Open Insights", route: "#/insights" }
            ]
          };

          replaceThinkingWith(qid, payload);
        } catch (e) {
          replaceThinkingWith(qid, {
            title: "Caption Generator",
            paragraph: `Could not generate captions. ${String(e?.message || e)}`
          });
        } finally {
          insightsBusy = false;
          renderInsightsThread(state);
        }
      };

      const doStrategy = async () => {
        const topic = String(strTopic?.value || "").trim();
        if (!topic) return;
        if (insightsBusy) return;
        insightsBusy = true;
        const qid = doModeThinking(`Campaign Strategy: ${topic}`);
        try {
          const out = await apiPostJson("/api/ai/strategy", { topic });
          const d = out?.data || {};
          const pick = (arr, label) =>
            (Array.isArray(arr) ? arr : []).slice(0, 6).map((t) => ({ platform: label, text: String(t || "").trim() })).filter((x) => x.text);

          const list = [
            ...pick(d.campaign_ideas, "Campaign ideas"),
            ...pick(d.promotion_strategies, "Promotion"),
            ...pick(d.engagement_strategies, "Engagement"),
            ...pick(d.posting_strategies, "Posting"),
            ...pick(d.audience_targeting, "Targeting"),
            ...pick(d.budget_allocation_ideas, "Budget")
          ].slice(0, 18);

          replaceThinkingWith(qid, {
            title: "Campaign Strategy Suggestions",
            paragraph: "Here are practical, creative strategy ideas you can apply immediately. Start with 1 core offer narrative, then build a weekly content cadence around it.",
            cards: [
              { k: "Ideas", v: String((Array.isArray(d.campaign_ideas) ? d.campaign_ideas.length : 0) || list.length), meta: "Generated" },
              { k: "Focus", v: "Reach + Conversion", meta: "Default" }
            ],
            list,
            suggestion: "Pick 1 idea, define KPI + audience, then A/B test creatives weekly.",
            actions: [
              { label: "Open Dashboard", route: "#/dashboard" },
              { label: "View Alerts", route: "#/alerts" }
            ]
          });
        } catch (e) {
          replaceThinkingWith(qid, {
            title: "Campaign Strategy Suggestions",
            paragraph: `Could not generate strategy. ${String(e?.message || e)}`
          });
        } finally {
          insightsBusy = false;
          renderInsightsThread(state);
        }
      };

      const doAdAnalyze = async () => {
        const f = adFile?.files?.[0];
        if (!f) return;
        if (insightsBusy) return;
        insightsBusy = true;
        const qid = doModeThinking(`Ad Analyzer: ${f.name}`);
        try {
          const dataUrl = await readFileAsDataUrl(f);
          const caption = String(adCaption?.value || "").trim();
          const platform = String(adPlatform?.value || "").trim();
          const out = await apiPostJson("/api/ai/ad-analyze", { dataUrl, mediaType: f.type || "", caption, platform });
          const d = out?.data || {};
          const score = Number(d.ad_score || 0);
          const list = [];
          const ww = Array.isArray(d.what_works_well) ? d.what_works_well : [];
          const wi = Array.isArray(d.what_to_improve) ? d.what_to_improve : [];
          for (const t of ww.slice(0, 6)) list.push({ platform: "What works", text: String(t || "") });
          for (const t of wi.slice(0, 6)) list.push({ platform: "Improve", text: String(t || "") });

          const goodCards = ww.slice(0, 3).map((t) => ({ k: "What works", v: String(t || "").slice(0, 60), meta: "Strength", tone: "good" }));
          const badCards = wi.slice(0, 3).map((t) => ({ k: "Improve", v: String(t || "").slice(0, 60), meta: "Opportunity", tone: "bad" }));

          replaceThinkingWith(qid, {
            title: "Ad Analyzer",
            paragraph: "Here's a structured evaluation of your ad creative with specific improvements to increase reach and engagement.",
            cards: [
              { k: "Ad score", v: String(isFinite(score) && score ? score : "—"), meta: "1–100" },
              { k: "Visual quality", v: String(d.attention_visual_quality || "—"), meta: "Attention" },
              { k: "Message clarity", v: String(d.message_clarity || "—"), meta: "Comprehension" },
              ...goodCards,
              ...badCards
            ].slice(0, 7),
            suggestion: String(d.suggested_caption || "").slice(0, 220) || "Add a clear benefit + a single CTA.",
            actions: [
              { label: "Generate captions", action: "generate-captions", topic: String(d.suggested_caption || platform || "ad campaign") }
            ]
          });
        } catch (e) {
          replaceThinkingWith(qid, {
            title: "Ad Analyzer",
            paragraph: `Could not analyze ad. ${String(e?.message || e)}`
          });
        } finally {
          insightsBusy = false;
          renderInsightsThread(state);
        }
      };

      if (send) send.onclick = () => doSend(input?.value);
      if (input) {
        input.onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            doSend(input.value);
          }
        };
      }
      if (chips) {
        chips.onclick = (e) => {
          const btn = e.target?.closest?.("button[data-prompt]");
          const prompt = btn?.getAttribute?.("data-prompt");
          if (prompt) doSend(prompt);
        };
      }

      if (adSend) adSend.onclick = () => doAdAnalyze();
      if (capSend) capSend.onclick = () => doCaptions();
      if (strSend) strSend.onclick = () => doStrategy();

      // action buttons in answers
      $("#chat-messages")?.addEventListener?.("click", async (e) => {
        const routeBtn = e.target?.closest?.("button[data-route]");
        const route = routeBtn?.getAttribute?.("data-route");
        if (route) { location.hash = route; return; }

        const actionBtn = e.target?.closest?.("button[data-action]");
        const action = actionBtn?.getAttribute?.("data-action");
        if (action === "generate-captions") {
          const topic = actionBtn?.getAttribute?.("data-topic") || "ad campaign";
          if (insightsBusy) return;
          insightsBusy = true;
          const qid = doModeThinking(`Generate captions for: ${topic}`);
          try {
            const out = await apiPostJson("/api/ai/captions", { topic });
            const data = out?.data || {};
            const hashtags = Array.isArray(data?.hashtags) ? data.hashtags : [];
            const list = [
              { platform: "Instagram", text: data?.instagram_caption || "" },
              { platform: "Facebook", text: data?.facebook_caption || "" },
              { platform: "TikTok", text: data?.tiktok_caption || "" }
            ].filter((x) => String(x.text || "").trim());

            replaceThinkingWith(qid, {
              title: "Generated Captions",
              paragraph: "Platform-tailored captions based on your ad analysis. Adjust the first line to match your offer details.",
              cards: [
                { k: "Hashtags", v: hashtags.length ? String(hashtags.length) : "—", meta: "Suggested", tone: "good" },
                { k: "CTA", v: String(data?.call_to_action || "—").slice(0, 28), meta: "Short" }
              ],
              list,
              suggestion: hashtags.length ? hashtags.join(" ").slice(0, 160) : "Add 5–10 niche hashtags + 1–2 brand tags."
            });
          } catch (err) {
            replaceThinkingWith(qid, {
              title: "Generated Captions",
              paragraph: `Could not generate captions. ${String(err?.message || err)}`
            });
          } finally {
            insightsBusy = false;
            renderInsightsThread(state);
          }
        }
      });
    }
  } catch (err) {
    if (token !== renderToken) return;
    // Ignore abort errors during fast navigation.
    if (String(err?.name || "").toLowerCase().includes("abort")) return;
    main.innerHTML = `
      <div class="panel">
        <h2>Could not load data</h2>
        <div class="sub">Check that your server is running and Supabase credentials are correct.</div>
        <div class="sub" style="margin-top:10px;">${escapeHtml(String(err?.message || err))}</div>
      </div>
    `;
  }

  // Settings wiring
  if (routeKey === "settings") {
    $("#set-save")?.addEventListener("click", () => {
      const next = {
        company: String($("#set-company")?.value || DEFAULT_SETTINGS.company).trim() || DEFAULT_SETTINGS.company,
        competitor: String($("#set-competitor")?.value || DEFAULT_SETTINGS.competitor).trim() || DEFAULT_SETTINGS.competitor,
        refreshMs: DEFAULT_SETTINGS.refreshMs
      };
      saveSettings(next);
      renderApp();
    });

    $("#logout")?.addEventListener("click", () => {
      setAuthed(false);
      renderApp();
    });
  }

  // AI Insights overlay for dashboard
  if (routeKey === "dashboard") {
    const openBtn = $("#open-ai-insights");
    const overlay = $("#ai-insights-overlay");
    const closeBtn = $("#close-ai-insights");
    const content = $("#ai-insights-content");

    if (openBtn && overlay && content) {
      openBtn.addEventListener("click", () => {
        overlay.classList.remove("hidden");
        // Show loading screen
        content.innerHTML = `
          <div class="ai-loading">
            <div class="ai-loading-spinner"></div>
            <div class="ai-loading-text">Loading AI Insights...</div>
            <div class="ai-loading-dots">
              <span></span><span></span><span></span>
            </div>
          </div>
        `;
        // After 2 seconds, show the actual content
        setTimeout(() => {
          const suggestions = lastState?.suggestions || "";
          const model = parseInsights(suggestions, lastState);
          content.innerHTML = `
            <div class="ai-insights-section">
              <div class="ai-insights-section-head">
                <div>
                  <div class="ai-insights-h">Dashboard Summary</div>
                  <div class="ai-insights-sub">Snapshot based on the current dashboard data.</div>
                </div>
              </div>
              <div class="ai-insights-grid">
                ${(model?.summaryCards || []).map((i) => `
                  <div class="ai-insight-card ${escapeHtml(i.type || "")}">
                    <h3>${escapeHtml(i.title || "")}</h3>
                    <p>${escapeHtml(i.text || "")}</p>
                  </div>
                `).join("")}
              </div>
            </div>

            <div class="ai-insights-section">
              <div class="ai-insights-section-head">
                <div>
                  <div class="ai-insights-h">Recommendations</div>
                  <div class="ai-insights-sub">Cleaned and grouped from the AI output (no markdown artifacts).</div>
                </div>
              </div>
              <div class="ai-insights-grid">
                ${(model?.recommendations || []).map((i) => `
                  <div class="ai-insight-card ${escapeHtml(i.type || "")}">
                    <h3>${escapeHtml(i.title || "")}</h3>
                    <p>${escapeHtml(i.text || "")}</p>
                  </div>
                `).join("")}
              </div>
            </div>

            <div class="ai-insights-section">
              <div class="ai-insights-section-head">
                <div>
                  <div class="ai-insights-h">Next actions (practical)</div>
                  <div class="ai-insights-sub">Concrete steps you can take today based on the current risk level.</div>
                </div>
              </div>
              <div class="ai-next">
                ${(model?.nextSteps || []).map((t) => `<div class="ai-next-item">${escapeHtml(t)}</div>`).join("")}
              </div>
            </div>

            <div class="ai-insights-section">
              <div class="ai-insights-section-head">
                <div>
                  <div class="ai-insights-h">Full AI output</div>
                  <div class="ai-insights-sub">For completeness (everything returned by the AI).</div>
                </div>
              </div>
              <div class="ai-fulltext">${escapeHtml(String(model?.fullText || "") || "No AI output available yet.")}</div>
            </div>
          `;
        }, 2000);
      });
    }

    if (closeBtn && overlay) {
      closeBtn.addEventListener("click", () => {
        overlay.classList.add("hidden");
      });
    }
  }
}

function wireGlobalEvents() {
  // login
  $("#login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    setAuthed(true);
    // First load after login: fetch once to populate cache.
    renderApp();
    scheduleDemoAlert(lastState);
  });

  // profile -> settings
  $("#profile")?.addEventListener("click", () => {
    location.hash = "#/settings";
  });

  // nav
  window.addEventListener("hashchange", () => renderApp());

  // notifications -> alerts
  $("#notif")?.addEventListener("click", () => {
    setNotifUnread(false);
    location.hash = "#/alerts";
  });

  // search
  $("#global-search")?.addEventListener("input", () => {
    // only the dashboard feed uses it for now
    if (currentRoute() === "dashboard") renderApp();
  });

  // quick refresh
  $("#refresh")?.addEventListener("click", () => {
    renderApp();
  });
}

function init() {
  renderSidebar();
  wireGlobalEvents();
  try {
    localStorage.removeItem(CHAT_STORAGE_KEY);
  } catch {}
  // Always start fresh on reload.
  try {
    demoAlerts = [];
    demoAlertScheduled = false;
    setNotifUnread(false);
  } catch {}
  location.hash = "#/dashboard";
  renderApp();
}

window.addEventListener("DOMContentLoaded", init);

