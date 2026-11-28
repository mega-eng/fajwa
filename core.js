// Fajwa core: normalization, alias matching, BM25 retrieval, grounding checks, scoring.
// Pure functions (no DOM) so they run in the browser and in Node tests.
(function (root) {
  const AR_DIAC = /[ً-ْٰـ]/g;
  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(AR_DIAC, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^\p{L}\p{N}+#./ -]+/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  const WORD = "a-z0-9؀-ۿ";
  const AR_PREFIX = "(?:و|ب|ف|ل|ال|وال|بال|فال|لل)?";
  const isArabic = (t) => /[؀-ۿ]/.test(t);
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Short Latin terms (C, R, Go, ML...) only match case-sensitively on the raw text.
  function buildMatchers(skills) {
    const list = [];
    for (const s of skills) {
      const terms = new Set([s.name, ...s.aliases]);
      for (const t of terms) {
        const n = norm(t);
        if (!n) continue;
        if (n.length <= 3 && !isArabic(n)) {
          const shown = t.length <= 3 ? (t === s.name ? t : t.toUpperCase()) : t;
          if (/^[a-z]{1,3}$/.test(shown)) continue; // lowercase short aliases are too ambiguous
          const re = new RegExp("(^|[^A-Za-z0-9+#&])" + esc(shown) + "(?![A-Za-z0-9+#&])", "g");
          list.push({ id: s.id, term: t, raw: true, re });
        } else {
          const pre = isArabic(n) ? AR_PREFIX : "";
          const re = new RegExp("(^|[^" + WORD + "])" + pre + esc(n) + "(?=$|[^" + WORD + "+#])", "g");
          list.push({ id: s.id, term: t, raw: false, re });
        }
      }
    }
    return list;
  }

  // Returns [{id, term, line}] for every skill mentioned in the given lines.
  function aliasHits(lines, matchers) {
    const hits = [];
    lines.forEach((line, i) => {
      const n = norm(line);
      const spans = [];
      for (const m of matchers) {
        const src = m.raw ? line : n;
        m.re.lastIndex = 0;
        let x;
        while ((x = m.re.exec(src))) {
          const start = x.index + x[1].length;
          spans.push({ id: m.id, term: m.term, a: start, b: x.index + x[0].length, raw: m.raw });
          if (x[0].length === 0) m.re.lastIndex++;
        }
      }
      // Longest match wins: drop a span contained in a longer span of another skill (same text space).
      const keep = spans.filter((s) => !spans.some((o) => o !== s && o.id !== s.id && o.raw === s.raw && o.a <= s.a && o.b >= s.b && o.b - o.a > s.b - s.a));
      const seen = new Set();
      for (const s of keep) if (!seen.has(s.id)) { seen.add(s.id); hits.push({ id: s.id, term: s.term, line: i }); }
    });
    return hits;
  }

  // ---- BM25 ----
  const tok = (s) => norm(s).split(/[\s/]+/).filter((w) => w.length > 1);
  function bm25Index(docs) { // docs: [{key, text}]
    const toks = docs.map((d) => tok(d.text));
    const df = new Map();
    toks.forEach((ts) => new Set(ts).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
    const avg = toks.reduce((a, t) => a + t.length, 0) / Math.max(1, toks.length);
    return { docs, toks, df, avg, N: docs.length };
  }
  function bm25Search(ix, query, k = 5, k1 = 1.2, b = 0.75) {
    const q = [...new Set(tok(query))];
    const scores = ix.toks.map((ts, i) => {
      let s = 0;
      const tf = new Map();
      ts.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
      for (const t of q) {
        const f = tf.get(t); if (!f) continue;
        const idf = Math.log(1 + (ix.N - ix.df.get(t) + 0.5) / (ix.df.get(t) + 0.5));
        s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * ts.length / ix.avg));
      }
      return { key: ix.docs[i].key, score: s, i };
    });
    return scores.filter((x) => x.score > 0).sort((a, b2) => b2.score - a.score).slice(0, k);
  }
  const skillDoc = (s) => ({ key: s.id, text: [s.name, s.name, ...s.aliases, s.cat].join(" ") });

  // Candidate skills for a posting: alias hits + BM25 per line (this is the retrieval step).
  function candidates(lines, skills, matchers, ix, cap = 45) {
    const score = new Map();
    for (const h of aliasHits(lines, matchers)) score.set(h.id, (score.get(h.id) || 0) + 10);
    for (const line of lines) for (const r of bm25Search(ix, line, 4)) if (r.score > 2.5) score.set(r.key, (score.get(r.key) || 0) + r.score / 5);
    return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, cap).map(([id]) => id);
  }

  // Map a free-text mention to a skill id: exact alias first, then BM25 with a threshold.
  function linkMention(mention, skills, ix) {
    const n = norm(mention);
    for (const s of skills) if (norm(s.name) === n || s.aliases.some((a) => norm(a) === n)) return { id: s.id, how: "alias" };
    const r = bm25Search(ix, mention, 1)[0];
    return r && r.score > 4 ? { id: r.key, how: "bm25" } : { id: null, how: "none" };
  }

  // Grounding: a quote counts only if it appears (normalized) in the cited line.
  function grounded(quote, lineText) {
    const q = norm(quote), l = norm(lineText);
    return q.length >= 2 && l.includes(q);
  }

  const PREF_RE = /(preferred|nice to have|nice-to-have|is a plus|a plus|bonus|desirable|advantage|optional|يفضل|ميزه|ميزة|مفضل|يعتبر ميزه|اضافه|إضافة)/i;
  const importanceOf = (line) => (PREF_RE.test(norm(line)) || PREF_RE.test(line) ? "preferred" : "required");

  // Baseline (no LLM): alias matching only.
  function baselineExtract(lines, matchers) {
    const out = new Map();
    for (const h of aliasHits(lines, matchers)) {
      if (!out.has(h.id)) out.set(h.id, { skill_id: h.id, mention: h.term, line: h.line, importance: importanceOf(lines[h.line]) });
      else if (importanceOf(lines[h.line]) === "required") out.get(h.id).importance = "required";
    }
    return [...out.values()];
  }

  function score(rows) {
    const w = { required: 2, preferred: 1 }, v = { have: 1, partial: 0.5 };
    let tot = 0, got = 0;
    for (const r of rows) { const wi = w[r.importance] || 1; tot += wi; got += wi * (v[r.status] || 0); }
    return tot ? Math.round((100 * got) / tot) : 0;
  }

  function prf(pred, gold) {
    const P = new Set(pred), G = new Set(gold);
    const tp = [...P].filter((x) => G.has(x)).length;
    const p = P.size ? tp / P.size : 0, r = G.size ? tp / G.size : 0;
    return { p, r, f: p + r ? (2 * p * r) / (p + r) : 0, tp, fp: P.size - tp, fn: G.size - tp };
  }

  const splitLines = (t) => String(t || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

  root.FajwaCore = { norm, buildMatchers, aliasHits, bm25Index, bm25Search, skillDoc, candidates, linkMention, grounded, importanceOf, baselineExtract, score, prf, splitLines };
})(typeof window !== "undefined" ? window : globalThis);
