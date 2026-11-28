// Fajwa proxy — Cloudflare Worker (free tier).
// Holds the Gemini key as a secret so visitors never need one.
// Limits: per-IP and global daily caps stored in KV. Only the allowed origin may call it.
//
// Bindings (wrangler.toml / dashboard):
//   secret  GEMINI_KEY      — your Gemini API key (set with `wrangler secret put GEMINI_KEY`)
//   var     ALLOWED_ORIGIN  — e.g. https://mega-eng.github.io
//   var     GEMINI_MODEL    — one model or a comma-separated fallback list
//   var     DAILY_LIMIT     — total LLM calls per day, e.g. 150
//   var     PER_IP_LIMIT    — LLM calls per visitor per day, e.g. 12
//   kv      FAJWA_KV        — KV namespace for counters

const MAX_PROMPT = 24000;

function cors(origin, allowed) {
  const ok = origin === allowed;
  return {
    "Access-Control-Allow-Origin": ok ? allowed : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}
const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...headers } });

async function bump(kv, key, limit) {
  const n = parseInt((await kv.get(key)) || "0", 10);
  if (n >= limit) return false;
  await kv.put(key, String(n + 1), { expirationTtl: 60 * 60 * 26 });
  return true;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const h = cors(origin, env.ALLOWED_ORIGIN);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (req.method !== "POST") return json({ error: "method" }, 405, h);
    if (origin !== env.ALLOWED_ORIGIN) return json({ error: "origin" }, 403, h);

    let body;
    try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400, h); }
    const prompt = typeof body?.prompt === "string" ? body.prompt : "";
    if (!prompt || prompt.length > MAX_PROMPT) return json({ error: "prompt_size" }, 413, h);

    const day = new Date().toISOString().slice(0, 10);
    const ip = req.headers.get("CF-Connecting-IP") || "unknown";
    if (!(await bump(env.FAJWA_KV, `ip:${day}:${ip}`, parseInt(env.PER_IP_LIMIT || "12", 10)))) return json({ error: "rate_limited", scope: "visitor" }, 429, h);
    if (!(await bump(env.FAJWA_KV, `all:${day}`, parseInt(env.DAILY_LIMIT || "150", 10)))) return json({ error: "rate_limited", scope: "daily" }, 429, h);

    // GEMINI_MODEL may list several models, comma-separated: the first one that answers wins.
    const models = (env.GEMINI_MODEL || "gemini-3.5-flash").split(",").map((m) => m.trim()).filter(Boolean);
    const tried = [];
    for (const model of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: "application/json" } }),
      });
      if (!r.ok) { tried.push(`${model}:${r.status}`); if ([404, 429, 500, 503].includes(r.status)) continue; break; }
      const j = await r.json();
      const text = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      return json({ text, model }, 200, h);
    }
    return json({ error: "upstream", tried }, 502, h);
  },
};
