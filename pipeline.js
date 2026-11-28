// Fajwa pipeline: retrieval -> LLM extraction -> grounding checks -> evidence -> score.
(function (root) {
  const C = root.FajwaCore;

  // ---------- LLM adapter: Claude (artifact "sample") or Gemini (user's own key) ----------
  const LLM = {
    sample: null,
    gemini: { key: "", model: "gemini-3.5-flash" },
    proxy: { url: "", down: false },
    mode() { return this.sample ? "claude" : this.proxy.url && !this.proxy.down ? "proxy" : this.gemini.key ? "gemini" : "offline"; },
    async json(prompt) {
      if (!this.sample && this.proxy.url && !this.proxy.down) {
        // a network failure (offline, worker unreachable) falls back the same way a full quota does
        const unreachable = () => { this.proxy.down = true; const e = new Error("proxy_unreachable"); e.code = "rate_limited"; return e; };
        const call = async () => { try { return await fetch(this.proxy.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) }); } catch { throw unreachable(); } };
        let res = await call();
        if (res.status === 502) { await new Promise((r) => setTimeout(r, 2500)); res = await call(); }
        if (res.status === 429) { this.proxy.down = true; const e = new Error("rate_limited"); e.code = "rate_limited"; throw e; }
        if (!res.ok) { this.proxy.down = true; const e = new Error("proxy_unavailable"); e.code = "rate_limited"; throw e; }
        const j = await res.json();
        return JSON.parse(String(j.text || "").replace(/^```json|```$/g, "").trim());
      }
      if (this.sample) {
        const v = await this.sample.json(prompt, { modelTier: "default" });
        return typeof v === "string" ? JSON.parse(v) : v;
      }
      if (this.gemini.key) {
        const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(this.gemini.model) + ":generateContent?key=" + encodeURIComponent(this.gemini.key);
        const res = await fetch(url, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: "application/json" } }),
        });
        if (!res.ok) throw new Error("Gemini " + res.status + ": " + (await res.text()).slice(0, 200));
        const j = await res.json();
        const t = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
        return JSON.parse(t.replace(/^```json|```$/g, "").trim());
      }
      throw new Error("offline");
    },
  };

  // Models sometimes drop the wrapper object and return the bare list; accept either shape.
  const listOf = (out, key) => (Array.isArray(out) ? out : Array.isArray(out?.[key]) ? out[key] : Object.values(out || {}).find(Array.isArray) || []);

  let SK = [], BYID = {}, M = [], IX = null;
  function init(skills) {
    SK = skills; BYID = Object.fromEntries(skills.map((s) => [s.id, s]));
    M = C.buildMatchers(skills); IX = C.bm25Index(skills.map(C.skillDoc));
  }
  const num = (lines) => lines.map((l, i) => i + 1 + ": " + l).join("\n");

  // ---------- Step 1: extract requirements from the posting ----------
  async function extract(jdText, useLLM = true, onStep = () => {}) {
    const lines = C.splitLines(jdText);
    const audit = { retrieved: 0, rejectedQuotes: [], unmapped: [] };
    if (!useLLM || LLM.mode() === "offline") {
      const reqs = C.baselineExtract(lines, M).map((r) => ({ ...r, quote: lines[r.line], how: "alias" }));
      onStep("retrieve", { n: reqs.length }); onStep("extract", { n: reqs.length, skipped: true }); onStep("verify", { kept: reqs.length, rejected: 0, skipped: true });
      return { lines, reqs, audit, mode: "offline" };
    }

    const cand = C.candidates(lines, SK, M, IX);
    audit.retrieved = cand.length;
    onStep("retrieve", { n: cand.length }); onStep("extract", { running: true });
    const prompt = [
      "You extract the skill requirements from a job posting. Posting lines are numbered.",
      "Return JSON only: {\"skills\":[{\"skill_id\":string|null,\"name\":string,\"mention\":string,\"line\":number,\"importance\":\"required\"|\"preferred\"}]}",
      "Rules:",
      "- mention: copy the exact words from that line that express the requirement (verbatim, same language).",
      "- skill_id: the best id from CANDIDATES, or null if none fits. Prefer specific ids over general ones; include a general id too only when the posting clearly asks for the field itself.",
      "- If a real skill has no fitting candidate, still return it with skill_id null and a short canonical name (any field, not only tech).",
      "- Infer implicit skills from paraphrases (e.g. 'keep product search fast across millions of items' -> elasticsearch, 'nightly jobs that move data between systems' -> etl).",
      "- importance is preferred when the line says plus / nice to have / preferred / advantage / desirable / يفضل / ميزة; otherwise required.",
      "- Ignore benefits, company culture, perks, degree names and words that only look like skills (e.g. 'Java coffee', 'R&D budget').",
      "CANDIDATES (id = name):",
      cand.map((id) => id + " = " + BYID[id].name).join("\n"),
      "POSTING:",
      num(lines),
    ].join("\n");
    const skills = listOf(await LLM.json(prompt), "skills");
    onStep("extract", { n: skills.length }); onStep("verify", { running: true });
    const reqs = [], seen = new Set();
    for (const s of skills) {
      const li = Number(s.line) - 1;
      if (!(li >= 0 && li < lines.length) || !C.grounded(s.mention, lines[li])) { audit.rejectedQuotes.push(s.mention || s.name); continue; }
      let id = s.skill_id && BYID[s.skill_id] ? s.skill_id : null, how = "llm";
      if (!id) { const l = C.linkMention(s.name || s.mention, SK, IX); id = l.id; how = l.how === "none" ? "unmapped" : "llm+" + l.how; }
      if (!id) { // open mode: keep grounded skills that are outside the taxonomy
        const nm = String(s.name || s.mention).trim().slice(0, 60);
        id = "x:" + C.norm(nm); how = "open"; audit.unmapped.push(nm);
        if (!BYID[id]) BYID[id] = { id, name: nm, cat: "", aliases: [s.mention], open: true };
      }
      if (seen.has(id)) continue; seen.add(id);
      reqs.push({ skill_id: id, mention: s.mention, line: li, quote: lines[li], importance: s.importance === "preferred" ? "preferred" : "required", how });
    }
    onStep("verify", { kept: reqs.length, rejected: audit.rejectedQuotes.length });
    return { lines, reqs, audit, mode: LLM.mode() };
  }

  // ---------- Step 2: find evidence in the resume ----------
  async function evidence(cvText, reqs, lang, useLLM = true, onStep = () => {}) {
    const lines = C.splitLines(cvText);
    const hits = C.aliasHits(lines, M);
    const cvIx = C.bm25Index(lines.map((t, i) => ({ key: i, text: t })));
    const pre = reqs.map((r) => {
      const s = BYID[r.skill_id];
      const al = s.open ? lines.map((l, i) => (C.norm(l).includes(C.norm(s.name)) ? i : -1)).filter((i) => i >= 0) : hits.filter((h) => h.id === r.skill_id).map((h) => h.line);
      const bm = C.bm25Search(cvIx, [s.name, ...s.aliases].join(" "), 3).map((x) => x.key);
      return { ...r, aliasLines: al, candLines: [...new Set([...al, ...bm])].slice(0, 5) };
    });
    const offline = () => pre.map((r) => r.aliasLines.length
      ? { ...r, status: "have", cvLine: r.aliasLines[0], cvQuote: lines[r.aliasLines[0]], why: "", how: "alias" }
      : { ...r, status: "missing", cvLine: null, cvQuote: "", why: "", how: "alias" });
    if (!useLLM || LLM.mode() === "offline") { const rows = offline(); onStep("match", { have: rows.filter((r) => r.status === "have").length, n: rows.length }); return { lines, rows }; }
    onStep("match", { running: true });

    const prompt = [
      "You check whether a resume shows evidence for each required skill. Resume lines are numbered.",
      "Return JSON only: {\"results\":[{\"skill_id\":string,\"status\":\"have\"|\"partial\"|\"missing\",\"line\":number|null,\"quote\":string,\"why\":string}]}",
      "Rules:",
      "- have: the resume clearly shows the person used this skill. partial: a related or weaker signal (e.g. coursework only, a sibling tool). missing: no evidence.",
      "- For have/partial, quote must be copied verbatim from the cited line. Never invent evidence; if unsure, choose missing.",
      "- why: at most 14 words, in " + (lang === "ar" ? "Arabic" : "English") + ".",
      "SKILLS (id = name; hint lines from retrieval):",
      pre.map((r) => r.skill_id + " = " + BYID[r.skill_id].name + " | hints: " + (r.candLines.map((i) => i + 1).join(",") || "none")).join("\n"),
      "RESUME:",
      num(lines),
    ].join("\n");
    const out = await LLM.json(prompt);
    const by = Object.fromEntries(listOf(out, "results").map((x) => [x.skill_id, x]));
    const rows = pre.map((r) => {
      const x = by[r.skill_id];
      if (!x) return { ...r, status: "missing", cvLine: null, cvQuote: "", why: "", how: "llm" };
      const li = Number(x.line) - 1;
      if (x.status === "have" || x.status === "partial") {
        if (li >= 0 && li < lines.length && C.grounded(x.quote, lines[li])) return { ...r, status: x.status, cvLine: li, cvQuote: x.quote, why: x.why || "", how: "llm" };
        return { ...r, status: "unverified", cvLine: null, cvQuote: x.quote || "", why: x.why || "", how: "llm" }; // claim without a matching quote
      }
      return { ...r, status: "missing", cvLine: null, cvQuote: "", why: x.why || "", how: "llm" };
    });
    onStep("match", { have: rows.filter((r) => r.status === "have").length, n: rows.length, unverified: rows.filter((r) => r.status === "unverified").length });
    return { lines, rows };
  }

  // ---------- Step 3: short learning plan for the gaps ----------
  async function plan(rows, lang) {
    const gaps = rows.filter((r) => r.status !== "have").sort((a, b) => (a.importance === b.importance ? 0 : a.importance === "required" ? -1 : 1)).slice(0, 6);
    if (!gaps.length) return [];
    const out = await LLM.json([
      "For each missing skill, suggest one small, concrete portfolio project that proves it, and a realistic number of days for a junior engineer.",
      "Return JSON only: {\"plan\":[{\"skill_id\":string,\"project\":string,\"days\":number}]}. project: at most 22 words, in " + (lang === "ar" ? "Arabic" : "English") + ".",
      "SKILLS:", gaps.map((g) => g.skill_id + " = " + BYID[g.skill_id].name).join("\n"),
    ].join("\n"));
    return listOf(out, "plan").filter((p) => BYID[p.skill_id]);
  }

  // ---------- Evaluation over the labeled set ----------
  async function evaluate(items, useLLM, onProgress) {
    const per = [];
    for (const [k, e] of items.entries()) {
      let r, err = null;
      try { r = await extract(e.text, useLLM); } catch (x) { err = String(x.message || x); r = { reqs: [], audit: { rejectedQuotes: [] } }; }
      const m = C.prf(r.reqs.filter((x) => !x.skill_id.startsWith("x:")).map((x) => x.skill_id), e.gold.map((g) => g.id)); // eval scores taxonomy skills only
      let impN = 0, impOk = 0;
      for (const x of r.reqs) { const g = e.gold.find((g) => g.id === x.skill_id); if (g) { impN++; if (g.imp === x.importance) impOk++; } }
      per.push({ id: e.id, set: e.set, title: e.title, ...m, impN, impOk, rejected: r.audit.rejectedQuotes.length, err });
      onProgress && onProgress(k + 1, items.length);
    }
    const agg = (rows) => {
      const tp = rows.reduce((a, x) => a + x.tp, 0), fp = rows.reduce((a, x) => a + x.fp, 0), fn = rows.reduce((a, x) => a + x.fn, 0);
      const p = tp + fp ? tp / (tp + fp) : 0, r = tp + fn ? tp / (tp + fn) : 0;
      const iN = rows.reduce((a, x) => a + x.impN, 0), iO = rows.reduce((a, x) => a + x.impOk, 0);
      return { p, r, f: p + r ? (2 * p * r) / (p + r) : 0, imp: iN ? iO / iN : 0, rejected: rows.reduce((a, x) => a + x.rejected, 0), n: rows.length };
    };
    return { per, all: agg(per), standard: agg(per.filter((x) => x.set === "standard")), hard: agg(per.filter((x) => x.set === "hard")), real: agg(per.filter((x) => x.set === "real")) };
  }

  root.Fajwa = { LLM, init, extract, evidence, plan, evaluate, score: C.score, byId: (id) => BYID[id] };
})(typeof window !== "undefined" ? window : globalThis);
