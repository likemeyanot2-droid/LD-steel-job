// Cloudflare Worker Edge API: Upstash Query Cache + Dynamic Auto-SEO Sitemap + Cloudflare R2 Storage

const JSON_HDR = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" };
const ALLOWED_IMG = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_DOC = new Set(["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
const BASE_CITIES = [
  "Mandi Gobindgarh", "Ludhiana", "Mohali", "Chandigarh", "Zirakpur", "Patiala",
  "Jalandhar", "Amritsar", "Khanna", "Rajpura", "Dera Bassi", "Batala",
  "Bathinda", "Phagwara", "Karnal", "Raipur", "Jamshedpur", "Pune"
];

async function upstash(env, cmd) {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return null;
  const res = await fetch(env.UPSTASH_REDIS_REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(cmd)
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.result;
}

async function rateLimit(env, ip, limit = 30, windowSec = 60) {
  const key = `rl:${ip}`;
  const count = await upstash(env, ["INCR", key]);
  if (count === 1) await upstash(env, ["EXPIRE", key, windowSec]);
  return count == null || count <= limit;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type,Authorization"
        }
      });
    }

    // 1. Load Balancer Health Check
    if (url.pathname === "/api/health") {
      return new Response(JSON.stringify({ ok: true, region: request.cf?.colo || "edge", r2: !!env.MEDIA_BUCKET, redis: !!env.UPSTASH_REDIS_REST_URL }), { headers: JSON_HDR });
    }

    // 2. Dynamic Auto-Updating XML Sitemap (includes all static routes + auto-discovered cities + active jobs)
    if (url.pathname === "/sitemap.xml" && request.method === "GET") {
      const edgeCache = caches.default;
      const hit = await edgeCache.match(request);
      if (hit) return hit;

      const base = env.SITE_URL || url.origin;
      const today = new Date().toISOString().slice(0, 10);
      const staticRoutes = ["index.html", "jobs.html", "locations.html", "categories.html", "companies.html", "post-job.html", "about.html", "contact.html", "help.html"];
      const entries = staticRoutes.map(r => `  <url><loc>${base}/${r}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${r === "index.html" ? "1.0" : "0.8"}</priority></url>`);

      const citySet = new Set(BASE_CITIES);
      const redisCities = await upstash(env, ["SMEMBERS", "seo:cities"]);
      if (Array.isArray(redisCities)) redisCities.forEach(c => citySet.add(c));

      if (env.DB) {
        const { results } = await env.DB.prepare("SELECT id, city, date FROM jobs WHERE open = 1 ORDER BY date DESC LIMIT 1000").all();
        (results || []).forEach(j => {
          if (j.city) citySet.add(j.city);
          entries.push(`  <url><loc>${base}/job.html?id=${encodeURIComponent(j.id)}</loc><lastmod>${j.date || today}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>`);
        });
      }

      citySet.forEach(city => {
        entries.push(`  <url><loc>${base}/jobs.html?loc=${encodeURIComponent(city)}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>`);
      });

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`;
      const resp = new Response(xml, {
        headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" }
      });
      ctx.waitUntil(edgeCache.put(request, resp.clone()));
      return resp;
    }

    // 3. Cached Job Search Query (Cloudflare Cache API + Upstash Redis + D1)
    if (url.pathname === "/api/jobs" && request.method === "GET") {
      const edgeCache = caches.default;
      const hitEdge = await edgeCache.match(request);
      if (hitEdge) return hitEdge;

      const ver = (await upstash(env, ["GET", "jobs:ver"])) || "1";
      const qKey = `jobs:v${ver}:${url.search}`;
      const hitRedis = await upstash(env, ["GET", qKey]);
      if (hitRedis) {
        const resp = new Response(hitRedis, {
          headers: { ...JSON_HDR, "Cache-Control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300", "X-Cache": "UPSTASH-HIT" }
        });
        ctx.waitUntil(edgeCache.put(request, resp.clone()));
        return resp;
      }

      let jobs = [];
      if (env.DB) {
        const q = `%${(url.searchParams.get("q") || "").trim()}%`;
        const loc = `%${(url.searchParams.get("loc") || "").trim()}%`;
        const { results } = await env.DB.prepare(
          `SELECT * FROM jobs WHERE open = 1 AND (? = '%%' OR title LIKE ? OR skills LIKE ? OR company LIKE ? OR dept LIKE ?) AND (? = '%%' OR city LIKE ? OR state LIKE ? OR address LIKE ?) ORDER BY date DESC LIMIT 100`
        ).bind(q, q, q, q, q, loc, loc, loc, loc).all();
        jobs = results || [];
      }

      const body = JSON.stringify({ jobs, cachedAt: Date.now() });
      ctx.waitUntil(upstash(env, ["SETEX", qKey, 60, body]));
      const resp = new Response(body, {
        headers: { ...JSON_HDR, "Cache-Control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300", "X-Cache": "MISS" }
      });
      ctx.waitUntil(edgeCache.put(request, resp.clone()));
      return resp;
    }

    // 4. Publish Job + Auto-Index City/Area in SEO + Invalidate Query & Sitemap Caches
    if (url.pathname === "/api/jobs" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "anon";
      if (!(await rateLimit(env, ip, 15, 60))) return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: JSON_HDR });

      const job = await request.json();
      if (!job.title || !job.city) return new Response(JSON.stringify({ error: "Job title and city required" }), { status: 400, headers: JSON_HDR });

      if (job.city) ctx.waitUntil(upstash(env, ["SADD", "seo:cities", String(job.city).trim()]));
      if (job.dept) ctx.waitUntil(upstash(env, ["SADD", "seo:areas", String(job.dept).trim()]));

      if (env.DB) {
        await env.DB.prepare(
          `INSERT INTO jobs (id, title, company, city, state, dept, address, skills, min_sal, max_sal, date, open) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        ).bind(job.id || crypto.randomUUID(), job.title, job.company || "", job.city, job.state || "", job.dept || "", job.address || "", job.skills || "", job.min || 0, job.max || 0, job.date || new Date().toISOString().slice(0, 10)).run();
      }

      const newVer = await upstash(env, ["INCR", "jobs:ver"]);
      ctx.waitUntil(caches.default.delete(new Request(`${url.origin}/sitemap.xml`)));
      return new Response(JSON.stringify({ ok: true, cacheVersion: newVer, seoIndexedCity: job.city }), { headers: JSON_HDR });
    }

    // 5. Invalidate Cache Explicitly
    if (url.pathname === "/api/jobs/invalidate" && request.method === "POST") {
      const newVer = await upstash(env, ["INCR", "jobs:ver"]);
      ctx.waitUntil(caches.default.delete(new Request(`${url.origin}/sitemap.xml`)));
      return new Response(JSON.stringify({ ok: true, cacheVersion: newVer }), { headers: JSON_HDR });
    }

    // 6. Cloudflare R2 Media Upload (Profile Photos & Resumes)
    if (url.pathname === "/api/media/upload" && request.method === "POST") {
      if (!env.MEDIA_BUCKET) return new Response(JSON.stringify({ error: "R2 bucket not bound" }), { status: 500, headers: JSON_HDR });
      const ip = request.headers.get("CF-Connecting-IP") || "anon";
      if (!(await rateLimit(env, ip, 15, 60))) return new Response(JSON.stringify({ error: "Too many uploads" }), { status: 429, headers: JSON_HDR });

      const form = await request.formData();
      const file = form.get("file");
      const folder = String(form.get("folder") || "photos").replace(/[^a-z]/g, "") || "photos";
      if (!file || typeof file === "string") return new Response(JSON.stringify({ error: "File required" }), { status: 400, headers: JSON_HDR });

      const isImg = folder === "photos";
      const maxBytes = isImg ? 5 * 1024 * 1024 : 2 * 1024 * 1024;
      const allowed = isImg ? ALLOWED_IMG : ALLOWED_DOC;
      if (!allowed.has(file.type) || file.size > maxBytes) {
        return new Response(JSON.stringify({ error: "Invalid file type or size" }), { status: 400, headers: JSON_HDR });
      }

      const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
      const key = `${folder}/${crypto.randomUUID()}.${ext}`;
      await env.MEDIA_BUCKET.put(key, await file.arrayBuffer(), {
        httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" }
      });

      const publicUrl = env.R2_PUBLIC_BASE ? `${env.R2_PUBLIC_BASE}/${key}` : `${url.origin}/api/media/${key}`;
      return new Response(JSON.stringify({ ok: true, key, url: publicUrl }), { headers: JSON_HDR });
    }

    // 7. Serve Media from Cloudflare R2 with Edge Caching
    if (url.pathname.startsWith("/api/media/") && request.method === "GET") {
      if (!env.MEDIA_BUCKET) return new Response("Not configured", { status: 500 });
      const key = url.pathname.replace("/api/media/", "");
      const obj = await env.MEDIA_BUCKET.get(key);
      if (!obj) return new Response("Not found", { status: 404 });
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set("etag", obj.httpEtag);
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      return new Response(obj.body, { headers });
    }

    return new Response(JSON.stringify({ error: "Route not found" }), { status: 404, headers: JSON_HDR });
  }
};
