// Shared UI components, icons, SEO injector, navigation chrome, smart notifications, and search

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const LD_EMBLEM = () => `<img class="ld-brand-img" src="images/ld-logo.jpg?v=2" alt="LD Steel Jobs" width="40" height="40">`;
const BRAND_MARK = LD_EMBLEM();

const GOOGLE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"/>
  <path fill="#34A853" d="M3.6 7.5l3.2 2.3C7.7 7.7 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.5z"/>
  <path fill="#FBBC05" d="M12 21.5c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.5-1.9.9-3.3.9-2.5 0-4.7-1.7-5.4-4l-3.2 2.5c1.5 3 4.7 5.2 8.6 5.2z"/>
  <path fill="#4285F4" d="M21.1 12.2c0-.6-.1-1.2-.2-1.7H12v3.9h5.5c-.3 1.2-1 2.2-2 2.9l2.9 2.4c1.7-1.6 2.7-4 2.7-7.5z"/>
</svg>`;

const I = {
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  rupee: '<path d="M7 5h10M7 9h10M7 5c6 0 6 8 0 8l7 6"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2.3.6 4 2.3 4 5.2"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  building: '<path d="M4 21V5l8-2v18M12 9l8 2v10M2 21h20M7 9h2M7 13h2M7 17h2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  factory: '<path d="M3 21V11l6 4v-4l6 4V5h4v16zM7 18h2M12 18h2"/>',
  welder: '<rect x="6" y="4" width="12" height="15" rx="4"/><rect x="9" y="8" width="6" height="4" rx="1"/><path d="M18 15l4-2M18 17l4 1M18 19l3 2"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  wrench: '<path d="M15 4a5 5 0 0 0-4.6 6.9L3.5 17.8a2 2 0 0 0 2.8 2.8l6.9-6.9A5 5 0 0 0 20 9l-3 3-3-1-1-3z"/>',
  crane: '<path d="M4 21V9M2 21h6M4 9l16-5M4 9h10M18 4.5V12"/><rect x="16" y="12" width="4" height="4"/>',
  cycle: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  truck: '<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  hat: '<path d="M3 18h18M5 18a7 7 0 0 1 14 0M10 9V5h4v4"/>',
  helmet: '<path d="M4 15h16M6 15a6 6 0 0 1 12 0M12 5v4"/><path d="M8 19c1.2 1.2 6.8 1.2 8 0"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/><circle cx="12" cy="14" r="3.5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M11 16v4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevR: '<path d="M9 6l6 6-6 6"/>',
  chevD: '<path d="M6 9l6 6 6-6"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  headset: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="6" rx="2"/><rect x="17" y="13" width="4" height="6" rx="2"/><path d="M19 19v1a2 2 0 0 1-2 2h-4"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  spark: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>'
};

const ic = (n, s = 18) =>
  `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

function av(u, s = 48) {
  const initials = esc((u?.name || u?.company || "?").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase());
  if (u?.photo) {
    return `<span class="av" style="--s:${s}px"><img src="${u.photo}" alt="${esc(u.name || "Profile photo")}"></span>`;
  }
  return `<span class="av" style="--s:${s}px">${initials}</span>`;
}

const badge = j => jobVerified(j)
  ? `<span class="tag v">${ic("shield", 12)}Verified</span>`
  : `<span class="tag u">Unverified</span>`;

const sal = j => `₹${Number(j.min || 0).toLocaleString("en-IN")} – ₹${Number(j.max || 0).toLocaleString("en-IN")}/mo`;

function relDate(dateStr) {
  if (!dateStr) return "Recent";
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 864e5);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
  return dateStr;
}

function toast(msg) {
  const old = $(".toast");
  if (old) old.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 3000);
}

// Injects favicon, OpenGraph, Twitter, canonical, dynamic city/area SEO & JSON-LD
function applySEO({ title, description, keywords, pagePath, jsonLd }) {
  if (title) document.title = title;
  const setMeta = (attr, key, val) => {
    if (!val) return;
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.append(el);
    }
    el.setAttribute("content", val);
  };

  setMeta("name", "description", description);
  setMeta("name", "keywords", getDynamicSEOKeywords(keywords));
  setMeta("name", "robots", "index, follow");
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:locale", "en_IN");
  setMeta("property", "og:site_name", "LD Steel Jobs");
  setMeta("name", "twitter:card", "summary_large_image");

  const favEl = document.head.querySelector('link[rel="icon"]');
  if (favEl) {
    favEl.type = "image/jpeg";
    favEl.href = "images/ld-logo.jpg?v=2";
  } else {
    const fav = document.createElement("link");
    fav.rel = "icon";
    fav.type = "image/jpeg";
    fav.href = "images/ld-logo.jpg?v=2";
    document.head.append(fav);
  }
  if (pagePath && !document.head.querySelector('link[rel="canonical"]')) {
    const can = document.createElement("link");
    can.rel = "canonical";
    can.href = `https://ldsteeljobs.com/${pagePath}`;
    document.head.append(can);
  }
  if (!document.head.querySelector('link[rel="sitemap"]')) {
    const sm = document.createElement("link");
    sm.rel = "sitemap";
    sm.type = "application/xml";
    sm.href = "sitemap.xml";
    document.head.append(sm);
  }
  if (!document.head.querySelector('link[href="llms.txt"]')) {
    const lm = document.createElement("link");
    lm.rel = "alternate";
    lm.type = "text/plain";
    lm.title = "LLMs Context";
    lm.href = "llms.txt";
    document.head.append(lm);
  }
  if (jsonLd) {
    let sc = document.head.querySelector("#ld-json");
    if (!sc) {
      sc = document.createElement("script");
      sc.id = "ld-json";
      sc.type = "application/ld+json";
      document.head.append(sc);
    }
    sc.textContent = JSON.stringify(jsonLd);
  }
}

function jobLogo(j) {
  const photo = companyPhoto(j);
  if (photo) return `<span class="lg"><img src="${photo}" alt="${esc(j.company)}"></span>`;
  return `<span class="lg">${esc((j.company || "LD").slice(0, 2).toUpperCase())}</span>`;
}

function matchPillHtml(m) {
  if (!m) return "";
  const cls = m.score >= 70 ? "" : m.score >= 45 ? " mid" : " low";
  return `<span class="match-badge${cls}" title="${esc(m.reasons.join(" · "))}">${ic("spark", 12)}${m.score}% Match</span>`;
}

function jobMeta(j) {
  return `<ul class="meta">
    <li>${ic("pin", 14)}${esc(j.city)}, ${esc(j.state)}</li>
    <li>${ic("rupee", 14)}${sal(j)}</li>
    <li>${ic("brief", 14)}${j.exp ? j.exp + "+ yrs exp" : "Fresher ok"}</li>
    <li>${ic("clock", 14)}${esc(j.shift || "Day Shift")} · ${esc(j.type || "Full Time")}</li>
  </ul>`;
}

function jobCard(j) {
  const u = currentUser();
  const sv = u && D.saved.some(s => s.u === u.id && s.j === j.id);
  const applied = u && D.apps.some(a => a.u === u.id && a.j === j.id);
  const m = (u && u.role === "seeker") ? computeMatch(j, u) : null;
  const appCount = D.apps.filter(a => a.j === j.id).length;
  const isV = jobVerified(j);
  const photo = companyPhoto(j);
  const mono = esc((j.company || "LD").slice(0, 2).toUpperCase());

  return `<article class="jc jc-pro">
    <div class="jc-logo-wrap">
      ${isV ? `<span class="jc-v-rib">${ic("check", 10)} Verified Job</span>` : ""}
      <span class="lg jc-mono">${photo ? `<img src="${photo}" alt="${esc(j.company)}">` : `<b>${mono}</b><i aria-hidden="true"></i>`}</span>
    </div>
    <div class="jc-main">
      <div class="jc-head">
        <h3><a href="job.html?id=${encodeURIComponent(j.id)}">${esc(j.title)}</a></h3>
        <span class="pill jc-age">${ic("clock", 12)} ${relDate(j.date)}</span>
        ${matchPillHtml(m)}
      </div>
      <p class="co">
        ${ic("building", 14)} <strong>${esc(j.company)}</strong> ${isV ? `<span class="tag v">${ic("check", 11)} Verified</span>` : `<span class="tag u">Unverified</span>`}
        ${j.dept ? `<span class="jc-dept">| ${ic("gear", 13)} ${esc(j.dept)}</span>` : ""}
      </p>
      <p class="jc-loc">${ic("pin", 14)} ${esc(j.city)}${j.state ? ", " + esc(j.state) : ""}</p>
      <div class="jc-foot jc-foot-bar">
        <span><strong>Qualification:</strong> ${esc(j.edu || "Any")}</span>
        ${j.vac ? `<span>${ic("brief", 13)} <strong>Openings:</strong> ${j.vac}</span>` : ""}
        ${appCount ? `<span><strong>Applied:</strong> ${appCount}</span>` : ""}
        ${j.conditions?.reqResume ? `<span>${ic("file", 13)} <strong>Resume:</strong> Required</span>` : ""}
      </div>
    </div>
    <ul class="jc-specs">
      <li class="jc-pay">${ic("rupee", 15)} <strong>${sal(j)}</strong></li>
      <li>${ic("brief", 14)} ${j.exp ? j.exp + "+ yrs exp" : "Fresher ok"}</li>
      <li>${ic("clock", 14)} ${esc(j.shift || "Day Shift")} · ${esc(j.type || "Full Time")}</li>
    </ul>
    <div class="ac jc-ac">
      <a class="btn sm jc-apply ${applied ? "alt" : ""}" href="job.html?id=${encodeURIComponent(j.id)}">${applied ? ic("check", 15) + " Applied" : "View &amp; Apply &rarr;"}</a>
      <button class="jc-save-btn ${sv ? "sv" : ""}" data-a="save" data-v="${esc(j.id)}" aria-label="${sv ? "Unsave" : "Save"} job">${ic("bookmark", 15)} ${sv ? "Saved" : "Save Job"}</button>
    </div>
  </article>`;
}

function companiesList() {
  const map = {};
  liveJobs().forEach(j => {
    const key = j.company.toLowerCase();
    const c = map[key] || (map[key] = {
      n: j.company,
      sector: j.sector || "Steel & Manufacturing",
      city: `${j.city}, ${j.state}`,
      state: j.state,
      cats: new Set(),
      v: false,
      c: 0,
      photo: companyPhoto(j)
    });
    c.c++;
    c.cats.add(jobCat(j));
    c.v = c.v || jobVerified(j);
    if (!c.photo) c.photo = companyPhoto(j);
  });
  return Object.values(map);
}

function filterJobs(f) {
  const q = (f.q || "").trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const loc = (f.loc || "").trim().toLowerCase();
  const now = Date.now();
  const u = currentUser();

  const res = liveJobs().filter(j => {
    if (tokens.length) {
      const catName = CATS[jobCat(j)]?.n || "";
      const hay = [
        j.title, j.company, j.sector, j.skills, j.dept, j.edu, j.shift,
        j.desc, j.city, j.state, j.address, catName, ...(j.benefits || [])
      ].join(" ").toLowerCase();
      if (!tokens.every(tk => hay.includes(tk))) return false;
    }

    if (loc) {
      if (loc === "other" || loc === "other city") {
        const known = LOC_HUBS.filter(h => h.state !== "Other City").map(h => h.city.toLowerCase());
        if (known.includes(String(j.city || "").toLowerCase())) return false;
      } else {
        const locHay = `${j.city} ${j.state} ${j.address || ""} ${j.dept || ""}`.toLowerCase();
        if (!locHay.includes(loc)) return false;
      }
    }

    if (f.cat !== "" && f.cat != null && jobCat(j) !== Number(f.cat)) return false;
    if (f.type && j.type !== f.type) return false;
    if (f.hire && j.hire !== f.hire) return false;
    if (f.edu && j.edu !== f.edu) return false;
    if (f.shift && j.shift !== f.shift) return false;
    if (f.benefit && !(j.benefits || []).includes(f.benefit)) return false;
    if (f.vo && !jobVerified(j)) return false;

    if (f.exp) {
      const e = Number(j.exp || 0);
      if (f.exp === "0" && e !== 0) return false;
      if (f.exp === "1-2" && (e < 1 || e > 2)) return false;
      if (f.exp === "3-5" && (e < 3 || e > 5)) return false;
      if (f.exp === "5+" && e < 5) return false;
    }

    if (f.minSal && Number(j.max || 0) < Number(f.minSal)) return false;

    if (f.posted) {
      const days = Math.floor((now - new Date(j.date).getTime()) / 864e5);
      if (days > Number(f.posted)) return false;
    }

    return true;
  });

  res.sort((a, b) => {
    if (f.sort === "match" && u && u.role === "seeker") {
      return (computeMatch(b, u)?.score || 0) - (computeMatch(a, u)?.score || 0);
    }
    if (f.sort === "lo") return (a.min || 0) - (b.min || 0);
    if (f.sort === "hi") return (b.max || 0) - (a.max || 0);
    if (f.sort === "exp_lo") return (a.exp || 0) - (b.exp || 0);
    return (b.date || "").localeCompare(a.date || "");
  });

  return res;
}

function innerBanner({ crumb, titleHtml, subtitle, bgImg, hasOverlap = false }) {
  return `<section class="page-banner ${hasOverlap ? "has-overlap" : ""}">
    <div class="page-banner-bg" style="background-image:url('${bgImg}')"></div>
    <div class="bn-in">
      <div class="crumbs"><a href="index.html">Home</a> &nbsp;&rsaquo;&nbsp; ${esc(crumb)}</div>
      <div class="banner-title">
        <h1>${titleHtml}</h1>
        <p>${esc(subtitle)}</p>
      </div>
    </div>
  </section>`;
}

function authSplitLeft() {
  const jobsCount = liveJobs().length;
  const coCount = companiesList().length;
  const cityCount = getDynamicLocations().length;
  return `<div class="auth-left">
    <div>
      <strong style="font-size:1.15rem;letter-spacing:-.01em">LD Steel Jobs</strong>
      <div style="width:42px;height:3px;background:#EF4444;border-radius:99px;margin:.45rem 0 .9rem"></div>
      <h1>Connect Talent with India's Steel Industry</h1>
      <p style="color:#CBD5E1;margin:0 0 1.4rem">Hiring across Mandi Gobindgarh, Ludhiana, Mohali, Chandigarh, Patiala, Raipur, Jamshedpur &amp; industrial hubs nationwide.</p>
      <div class="auth-stat">
        <span class="auth-stat-ic">${ic("brief", 20)}</span>
        <div><strong style="display:block;font-size:1.15rem">${jobsCount} Live Steel Jobs</strong><span style="color:#CBD5E1;font-size:.88rem">Across ${cityCount} active industrial hubs</span></div>
      </div>
      <div class="auth-stat">
        <span class="auth-stat-ic">${ic("spark", 20)}</span>
        <div><strong style="display:block;font-size:1.15rem">Smart Job Matching &amp; Alerts</strong><span style="color:#CBD5E1;font-size:.88rem">Instant % match score &amp; hiring notifications</span></div>
      </div>
      <div class="auth-stat">
        <span class="auth-stat-ic">${ic("building", 20)}</span>
        <div><strong style="display:block;font-size:1.15rem">${coCount} Steel Plants Hiring</strong><span style="color:#CBD5E1;font-size:.88rem">Separate Employer Monitor &amp; Candidate Accounts</span></div>
      </div>
    </div>
  </div>`;
}

function renderChrome(active) {
  const u = currentUser();
  if (u && u.role === "seeker") syncSmartJobAlerts(u);

  const on = p => active === p ? " on" : "";
  const admTier = u ? getAdminTier(u) : null;
  const isAdm = !!admTier;
  const isEmployer = u && !["seeker", ...ADMIN_ROLES].includes(u.role) && !isAdm;
  const notifs = u ? userNotifications(u.id) : [];
  const unread = u ? unreadNotifCount(u.id) : 0;

  const headerEl = $("#site-header");
  if (headerEl) {
    headerEl.innerHTML = `<div class="bar">
      <a class="logo" href="index.html" aria-label="LD Steel Jobs home">
        ${BRAND_MARK}<span>LD Steel <span style="color:#F36B21">Jobs</span></span>
      </a>
      <nav id="nav" aria-label="Main">
        <div class="nav-links">
          <a class="nl${on("home")}" href="index.html">Home</a>
          <a class="nl${on("jobs")}" href="jobs.html">Find Jobs</a>
          <div class="nav-item">
            <a class="nl${on("categories")}" href="categories.html">Categories ${ic("chevD", 14)}</a>
            <div class="nav-dd">
              ${CATS.map((c, i) => `<a href="jobs.html?cat=${i}">${ic(c.i, 16)}<span>${esc(c.n)}</span></a>`).join("")}
            </div>
          </div>
          <a class="nl${on("companies")}" href="companies.html">Companies</a>
          <a class="nl${on("locations")}" href="locations.html">Locations</a>
          ${(!u || isEmployer) ? `<a class="nl${on("post")}" href="post-job.html">Post a Job</a>` : ""}
        </div>
        <div class="nav-auth">
          ${u ? `
            <div class="notif-wrap">
              <button type="button" class="notif-btn" id="notif-bell" aria-label="Smart Notifications">
                ${ic("bell", 18)}
                ${unread ? `<span class="notif-dot">${unread}</span>` : ""}
              </button>
              <div class="notif-panel" id="notif-panel">
                <div class="notif-hd">
                  <span>Smart Notifications (${unread})</span>
                  <button type="button" id="mark-read-btn" style="background:none;border:0;color:#FCA5A5;font-size:.78rem;font-weight:700;cursor:pointer">Mark read</button>
                </div>
                <div class="notif-list">
                  ${notifs.slice(0, 6).map(n => `<a class="notif-item ${n.read ? "" : "unread"}" href="${esc(n.link)}">
                    <b>${esc(n.title)}</b>
                    <small>${esc(n.body)} · ${esc(relDate(n.date))}</small>
                  </a>`).join("") || `<div style="padding:1rem;color:var(--mut);font-size:.86rem">No notifications yet. Complete your profile or post a job to get smart alerts.</div>`}
                </div>
                <a href="dashboard.html?tab=Smart+Alerts" style="display:block;text-align:center;padding:.55rem;font-size:.82rem;font-weight:700;text-decoration:none;border-top:1px solid var(--bd)">Open Alert Center &rarr;</a>
              </div>
            </div>
            <a class="pill-btn ${isEmployer || isAdm ? "solid" : "outline"}" href="${isAdm ? "admin.html" : "dashboard.html"}" style="padding:.42rem .95rem">
              ${ic(isAdm ? "shield" : "grid", 15)}${isAdm ? "Admin Panel" : isEmployer ? "Employer Monitor" : "Dashboard"}
            </a>
            <a class="pill-btn outline" href="profile.html" style="padding:.25rem .8rem .25rem .32rem">${av(u, 28)}<span>Profile</span></a>
            <button type="button" class="pill-btn outline" data-a="out" style="padding:.42rem .85rem;border-color:var(--bd)">${ic("out", 15)}</button>
          ` : `
            <a class="pill-btn outline" href="login.html">Login</a>
            <a class="pill-btn solid" href="register.html">Register</a>
          `}
        </div>
      </nav>
      <a class="pill-btn solid" id="mlog" href="${u ? "dashboard.html" : "login.html"}" style="display:none;padding:.38rem .95rem;font-size:.86rem">${u ? (unread ? `Alerts (${unread})` : "Account") : "Login"}</a>
    </div>`;

    const bell = $("#notif-bell");
    const panel = $("#notif-panel");
    if (bell && panel) {
      bell.addEventListener("click", ev => {
        ev.stopPropagation();
        panel.classList.toggle("open");
      });
      $("#mark-read-btn").addEventListener("click", ev => {
        ev.stopPropagation();
        markAllNotifsRead(u.id);
        renderChrome(active);
      });
      document.addEventListener("click", () => panel.classList.remove("open"));
    }
  }

  const footerEl = $("#site-footer");
  if (footerEl) {
    const fl = (href, icon, label) => `<a class="ft-link" href="${href}"><span class="ft-li">${ic(icon, 15)}<span>${label}</span></span>${ic("chevR", 14)}</a>`;
    footerEl.className = "ft-pro ft-v2";
    footerEl.innerHTML = `
      <div class="ft-in">
        <div class="ft-grid-5">
          <div class="ft-brand">
            <a class="ft-logo" href="index.html">
              ${LD_EMBLEM()}
              <span>LD Steel <em>Jobs</em></span>
            </a>
            <small class="ft-tag-up">India's Steel Industry Recruitment Platform</small>
            <i class="ft-bar" aria-hidden="true"></i>
            <p class="ft-desc">A dedicated job portal for the steel and manufacturing sector, connecting talented professionals with leading plants, manufacturers and industrial hubs across India.</p>
            <div class="ft-social" aria-label="Social links">
              <a href="contact.html" aria-label="LinkedIn"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M6.9 8.5H3.6V19h3.3V8.5zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 12.8c0-3.2-1.7-4.6-4-4.6-1.8 0-2.7 1-3.1 1.7V8.5h-3.3V19h3.3v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V19h3.2v-6.2z"/></svg></a>
              <a href="contact.html" aria-label="YouTube"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z"/></svg></a>
              <a href="contact.html" aria-label="Instagram"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>
              <a href="contact.html" aria-label="X"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 3H22l-6.8 7.8L23 21h-6.2l-4.9-6.3L6.3 21H3.2l7.2-8.2L1 3h6.4l4.4 5.8L18.9 3zm-1.1 16.2h1.7L6.5 4.7H4.6l13.2 14.5z"/></svg></a>
              <a href="contact.html" aria-label="Facebook"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V5h-3c-2.8 0-4.5 1.8-4.5 4.6V12H7v3.6h2.5V21h3.8v-5.4h3l.5-3.6h-3.5V9.9c0-.6.3-.9.7-.9z"/></svg></a>
            </div>
          </div>

          <div class="ft-col ft-div">
            <h4 class="ft-head">${ic("user", 18)} <span>For <em>Job Seekers</em></span></h4>
            ${fl("jobs.html", "search", "Find Steel Jobs")}
            ${fl("categories.html", "layers", "Steel Job Categories")}
            ${fl("locations.html", "pin", "Steel Cities &amp; Hubs")}
            ${fl("profile.html", "file", "My Profile &amp; Resume")}
            ${fl("dashboard.html?tab=Smart+Alerts", "bell", "Job Alerts")}
          </div>

          <div class="ft-col ft-div">
            <h4 class="ft-head">${ic("brief", 18)} <span>For <em>Employers</em></span></h4>
            ${fl("post-job.html", "plus", "Post a Job")}
            ${fl("companies.html", "building", "Hiring Steel Plants")}
            ${fl("register.html?type=employer", "users", "Employer Registration")}
            ${fl("dashboard.html?tab=Post+Monitor", "eye", "Post Monitor System")}
            ${fl("dashboard.html", "grid", "Employer Dashboard")}
          </div>

          <div class="ft-col ft-div">
            <h4 class="ft-head">${ic("layers", 18)} <span>LD <em>Steel Jobs</em></span></h4>
            ${fl("about.html", "globe", "About Us")}
            ${fl("contact.html", "phone", "Contact Us")}
            ${fl("help.html", "file", "Posting &amp; Apply Guide")}
            ${fl("privacy.html", "shield", "Privacy Policy")}
            ${fl("terms.html", "file", "Terms &amp; Conditions")}
          </div>

          <div class="ft-app-card">
            <span class="ft-app-pill">Our Mobile App</span>
            <h3>Coming <em>Soon!</em></h3>
            <p>Find, apply and manage steel jobs anytime, anywhere.</p>
            <div class="ft-store-row">
              <div class="ft-store" aria-label="Google Play coming soon">
                <svg width="16" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#00C4FF" d="M3 2.5l11 9.5L3 21.5z"/><path fill="#00E676" d="M3 2.5l14.5 7.2L14 12z"/><path fill="#FF3D00" d="M3 21.5L14 12l3.5 2.3z"/><path fill="#FFC107" d="M17.5 9.7l3.5 1.8c.7.4.7 1.1 0 1.5l-3.5 1.3L14 12z"/></svg>
                <span><small>GET IT ON</small><b>Google Play</b></span>
              </div>
              <div class="ft-store" aria-label="App Store coming soon">
                <svg width="15" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M16.4 12.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.2.8-.6 0-1.6-.7-2.7-.7-1.4 0-2.6.8-3.3 2-1.4 2.5-.4 6.1 1 8.1.7 1 1.5 2.1 2.5 2 1 0 1.4-.7 2.6-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3 0-.1-2-.8-2-3.1zM14.3 6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 2-.5 2.5-1.2z"/></svg>
                <span><small>Download on the</small><b>App Store</b></span>
              </div>
            </div>
          </div>
        </div>

        <div class="ft-seo-strip">
          <strong>Popular Hubs:</strong>
          ${getDynamicLocations().slice(0, 12).map(h => `<a href="jobs.html?loc=${encodeURIComponent(h.city)}">${esc(h.city)} Jobs</a>`).join("")}
          <a href="sitemap.xml">Sitemap</a>
          <a href="llms.txt">AI Info</a>
        </div>

        <div class="ft-bot">
          <p class="ft-copy">&copy; ${new Date().getFullYear()} LD Steel Jobs. All rights reserved.</p>
          <div class="ft-trust">
            <span>${ic("shield", 18)} Verified Companies</span>
            <span>${ic("users", 18)} Trusted by Professionals</span>
            <span>${ic("factory", 18)} Steel Industry Focused</span>
          </div>
        </div>
      </div>`;
  }

  const bnEl = $("#bn");
  if (bnEl) {
    const bnItems = [
      ["home", "Home", "home", "index.html"],
      ["jobs", "Jobs", "search", "jobs.html"],
      ["locations", "Cities", "pin", "locations.html"],
      [isEmployer ? "post" : "categories", isEmployer ? "Post" : "Roles", isEmployer ? "plus" : "grid", isEmployer ? "post-job.html" : "categories.html"],
      [u ? "dash" : "login", u ? "Account" : "Login", "user", u ? "dashboard.html" : "login.html"]
    ];
    bnEl.innerHTML = bnItems.map(x => `<a href="${x[3]}" class="${active === x[0] ? "on" : ""}">${ic(x[2], 20)}${x[1]}</a>`).join("");
  }
}

function openModal(title, bodyHtml) {
  closeModal();
  const bd = document.createElement("div");
  bd.className = "modal-backdrop";
  bd.id = "ld-modal";
  bd.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">
    <div class="modal-head">
      <h2 style="margin:0">${title}</h2>
      <button type="button" class="modal-close" aria-label="Close">&times;</button>
    </div>
    <div>${bodyHtml}</div>
  </div>`;
  bd.addEventListener("click", e => {
    if (e.target === bd || e.target.closest(".modal-close")) closeModal();
  });
  document.body.append(bd);
  return bd;
}

function closeModal() {
  const m = $("#ld-modal");
  if (m) m.remove();
}

function toggleSave(jobId) {
  const u = currentUser();
  if (!u) {
    toast("Please login to save jobs");
    setTimeout(() => { location.href = "login.html"; }, 700);
    return false;
  }
  const idx = D.saved.findIndex(s => s.u === u.id && s.j === jobId);
  if (idx < 0) D.saved.push({ u: u.id, j: jobId });
  else D.saved.splice(idx, 1);
  saveDB();
  toast(idx < 0 ? "Job saved" : "Removed from saved");
  document.dispatchEvent(new CustomEvent("ld:saved-changed", { detail: { jobId, saved: idx < 0 } }));
  return true;
}

document.addEventListener("click", async e => {
  const btn = e.target.closest("[data-a]");
  if (!btn) return;
  const act = btn.dataset.a;
  if (act === "out") {
    try { await signOutFirebaseAccount(); } catch (error) { console.error("Firebase sign-out failed", error); }
    D.me = null;
    saveDB();
    location.href = "index.html";
  } else if (act === "save") {
    if (toggleSave(btn.dataset.v)) btn.classList.toggle("sv");
  }
});

const SEEK_FIELDS = ["photo", "headline", "about", "address", "interests", "skills", "edu", "exp", "workTenure", "sal", "ploc", "cv", "phone"];
const BIZ_FIELDS = ["photo", "headline", "about", "company", "web", "city", "phone"];
function profilePct(u) {
  const fields = u.role === "seeker" ? SEEK_FIELDS : BIZ_FIELDS;
  return Math.round(fields.filter(k => u[k]).length / fields.length * 100);
}
