// Client-side Query Cache (TTL + Stale-While-Revalidate) & Cloudflare R2 / Worker Edge Adapter

const EDGE_API_CONFIG = {
  WORKER_URL: "",    // e.g. "https://api.ldsteeljobs.in" (Cloudflare Worker + Upstash + R2)
  R2_PUBLIC_URL: ""  // e.g. "https://media.ldsteeljobs.in"
};

const JobQueryCache = (() => {
  const mem = new Map();
  const PREFIX = "ld_qcache_";
  const VER_KEY = "ld_qcache_ver";
  const TTL_MS = 60 * 1000; // 60 seconds fresh window

  const getVer = () => {
    try { return sessionStorage.getItem(VER_KEY) || "1"; } catch (e) { return "1"; }
  };

  const keyOf = params => {
    const clean = Object.keys(params).sort().reduce((o, k) => {
      if (params[k] !== "" && params[k] != null && params[k] !== false) o[k] = params[k];
      return o;
    }, {});
    return `v${getVer()}:${JSON.stringify(clean)}`;
  };

  function get(params) {
    const k = keyOf(params);
    const now = Date.now();
    let entry = mem.get(k);
    if (!entry) {
      try {
        const raw = sessionStorage.getItem(PREFIX + k);
        if (raw) { entry = JSON.parse(raw); mem.set(k, entry); }
      } catch (e) {}
    }
    if (!entry) return null;
    if (now - entry.ts > TTL_MS * 5) return null; // expired beyond SWR window
    return { data: entry.data, stale: now - entry.ts > TTL_MS };
  }

  function set(params, data) {
    const k = keyOf(params);
    const entry = { ts: Date.now(), data };
    mem.set(k, entry);
    try { sessionStorage.setItem(PREFIX + k, JSON.stringify(entry)); } catch (e) {}
  }

  function invalidate() {
    mem.clear();
    try { sessionStorage.setItem(VER_KEY, String(Number(getVer()) + 1)); } catch (e) {}
  }

  return { get, set, invalidate };
})();

const EdgeClient = {
  async queryJobs(filters) {
    const cached = JobQueryCache.get(filters);
    if (cached && !cached.stale) return { list: cached.data, source: "cache-hit" };

    if (EDGE_API_CONFIG.WORKER_URL) {
      const qs = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v !== "" && v != null && v !== false) qs.set(k, v); });
      const res = await fetch(`${EDGE_API_CONFIG.WORKER_URL}/api/jobs?${qs.toString()}`);
      if (res.ok) {
        const payload = await res.json();
        const list = payload.jobs || [];
        JobQueryCache.set(filters, list);
        return { list, source: res.headers.get("X-Cache") || "edge" };
      }
    }

    const list = filterJobs(filters);
    JobQueryCache.set(filters, list);
    return { list, source: cached ? "swr-refresh" : "local-computed" };
  },

  async uploadMedia(file, folder = "photos") {
    if (!EDGE_API_CONFIG.WORKER_URL) {
      return folder === "photos" ? compressPhoto(file, 240, 0.82) : (await readResumeSmall(file))?.data || "";
    }
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    const res = await fetch(`${EDGE_API_CONFIG.WORKER_URL}/api/media/upload`, { method: "POST", body: fd });
    if (!res.ok) throw new Error("Media upload failed on edge server.");
    const data = await res.json();
    return data.url;
  },

  async publishJob(job) {
    JobQueryCache.invalidate();
    if (!EDGE_API_CONFIG.WORKER_URL) return { ok: true, local: true };
    const res = await fetch(`${EDGE_API_CONFIG.WORKER_URL}/api/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(job)
    });
    return res.ok ? res.json() : { ok: false };
  }
};
