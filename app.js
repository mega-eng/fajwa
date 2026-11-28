{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

const T = {
  en: { dir: "ltr", tagline: "Paste or upload a job posting and a resume. Fajwa finds what the job asks for, what the resume proves, and what is missing, quoting the line behind every claim.",
    tabA: "Analyze", tabE: "Evaluate", tabH: "How it works", jd: "Job posting", cv: "Resume", sampleEn: "English sample", sampleAr: "Arabic sample", upload: "Upload PDF / Word", run: "Analyze", running: "Analyzing…",
    reading: "Reading file…", fileErr: "Could not read this file. Try a text-based PDF, a .docx or a .txt.", scanned: "No text found in this PDF. It may be a scanned image.",
    match: "of the bridge is built", hint: "Your bridge appears here: one plank per skill, a taped-off gap for each one missing.", scope: "Built for tech and AI jobs. Skills outside its taxonomy still appear, marked as outside the taxonomy, with less precise matching.", ledgerT: "Skill by skill", textsL: "Click a skill to see where the posting asks for it and where the resume proves it.", outside: "Outside taxonomy", have: "Proven", partial: "Partial", missing: "Missing", unverified: "No evidence", required: "Required", preferred: "Preferred",
    skill: "Skill", need: "Asked as", status: "Resume", proof: "Evidence from the resume", from: "From the posting", textsT: "In the texts",
    job: "Job", you: "Resume",
    stages: ["Retrieve", "Extract", "Verify", "Match", "Score"],
    st: { retrieve: (i) => `${i.n} candidate skills`, extract: (i) => (i.skipped ? "no AI" : `${i.n} requirements`), verify: (i) => (i.skipped ? "no AI" : `${i.kept} kept, ${i.rejected} rejected`), match: (i) => `${i.have} of ${i.n} proven`, score: (i) => `${i.pct}% match` },
    audit: (a) => `${a.retrieved} candidate skills retrieved. ${a.rejectedQuotes.length} claims rejected because their quote is not in the posting. ${a.unmapped.length} outside the taxonomy.`,
    plan: "Suggest a plan for the gaps", planT: "Plan to close the gaps", days: "days", empty: "Results appear here after you run an analysis.",
    modeClaude: "AI: Claude", modeGemini: "AI: Gemini (your key)", modeProxy: "AI: Gemini (free demo)", modeOff: "Offline: alias matching only",
    limited: "The free AI demo is busy or reached its daily limit, so this result uses alias matching only. Try again later or add your own Gemini key.",
    keyL: "Gemini API key (stays in this browser)", modelL: "Model", save: "Save",
    evalIntro: "Labeled postings: 12 standard, 6 hard ones written with paraphrases the alias list does not contain, and real postings from Saudi job boards when available. Scores compare extracted skill ids with the labels.",
    runBase: "Run baseline (no AI)", runLLM: "Run with AI", set: "Set", n: "Postings", P: "Precision", R: "Recall", F: "F1", imp: "Importance acc.", rej: "Rejected quotes",
    std: "Standard", hard: "Hard", real: "Real postings", all: "All", sampleNote: "Sample data, fictional person.", needAI: "Connect an AI first (Claude or a Gemini key).",
    howSteps: [["Retrieve", "Arabic-aware normalization, then alias matching and BM25 pull candidate skills from the taxonomy for each line."],["Extract", "The AI picks requirements only from the retrieved candidates and must copy the exact words from the posting."],["Verify", "Every quote is checked against its line. A claim whose quote is not there is dropped."],["Match", "The resume is searched the same way; the AI marks each skill proven, partial or missing and must quote the resume line."],["Score", "Required skills weigh 2, preferred 1. Proven counts 1, partial 0.5, anything without a real quote 0."]],
    taxNote: (n) => `Taxonomy: ${n} curated technical skills with English and Arabic aliases (not ESCO). Files you upload are read in your browser and are not sent anywhere.` },
  ar: { dir: "rtl", tagline: "الصق أو ارفع إعلان وظيفة وسيرة ذاتية. فجوة تطلع لك وش تطلب الوظيفة، ووش تثبته السيرة، ووش الناقص، مع السطر اللي يثبت كل حكم.",
    tabA: "التحليل", tabE: "التقييم", tabH: "كيف يشتغل", jd: "إعلان الوظيفة", cv: "السيرة الذاتية", sampleEn: "مثال إنجليزي", sampleAr: "مثال عربي", upload: "ارفع PDF / Word", run: "حلّل", running: "جاري التحليل…",
    reading: "جاري قراءة الملف…", fileErr: "ما قدرت أقرأ الملف. جرّب PDF نصي أو ملف docx أو txt.", scanned: "ما لقيت نص في هذا الـ PDF، يمكن يكون صورة ممسوحة.",
    match: "من الجسر مبني", hint: "جسرك ينرسم هنا: لوح لكل مهارة، وفجوة مسوّرة لكل مهارة ناقصة.", scope: "مصمم للوظايف التقنية والذكاء الاصطناعي. المهارات اللي برا القاعدة تظهر مع علامة «خارج القاعدة»، ومطابقتها أقل دقة.", ledgerT: "مهارة مهارة", textsL: "اضغط على أي مهارة وتشوف وين يطلبها الإعلان ووين تثبتها السيرة.", outside: "خارج القاعدة", have: "مثبتة", partial: "جزئية", missing: "ناقصة", unverified: "بدون دليل", required: "مطلوبة", preferred: "ميزة",
    skill: "المهارة", need: "في الإعلان", status: "في السيرة", proof: "الدليل من السيرة", from: "من الإعلان", textsT: "في النصوص",
    job: "الوظيفة", you: "السيرة",
    stages: ["الاسترجاع", "الاستخراج", "التحقق", "المطابقة", "الحساب"],
    st: { retrieve: (i) => `${i.n} مهارة مرشحة`, extract: (i) => (i.skipped ? "بدون ذكاء" : `${i.n} متطلب`), verify: (i) => (i.skipped ? "بدون ذكاء" : `${i.kept} مقبول، ${i.rejected} مرفوض`), match: (i) => `${i.have} من ${i.n} مثبتة`, score: (i) => `تطابق ${i.pct}%` },
    audit: (a) => `${a.retrieved} مهارة مرشحة مسترجعة. ${a.rejectedQuotes.length} ادعاء مرفوض لأن اقتباسه مو موجود في الإعلان. ${a.unmapped.length} خارج القاعدة.`,
    plan: "اقترح خطة للنواقص", planT: "خطة سد الفجوة", days: "يوم", empty: "النتائج تطلع هنا بعد التحليل.",
    modeClaude: "الذكاء: Claude", modeGemini: "الذكاء: Gemini (مفتاحك)", modeProxy: "الذكاء: Gemini (تجربة مجانية)", modeOff: "بدون ذكاء: مطابقة المرادفات فقط",
    limited: "التجربة المجانية مشغولة أو وصلت حدها اليومي، فهذي النتيجة بمطابقة المرادفات فقط. جرّب بعدين أو حط مفتاح Gemini حقك.",
    keyL: "مفتاح Gemini API (يبقى في متصفحك)", modelL: "النموذج", save: "حفظ",
    evalIntro: "إعلانات مصنّفة: 12 عادي، و6 صعبة بصياغات ما توجد في المرادفات، وإعلانات حقيقية من مواقع التوظيف السعودية إذا توفرت. النتائج تقارن المهارات المستخرجة بالتصنيف الصحيح.",
    runBase: "شغّل الأساس (بدون ذكاء)", runLLM: "شغّل مع الذكاء", set: "المجموعة", n: "الإعلانات", P: "الدقة", R: "الاستدعاء", F: "F1", imp: "دقة الأهمية", rej: "اقتباسات مرفوضة",
    std: "عادية", hard: "صعبة", real: "إعلانات حقيقية", all: "الكل", sampleNote: "بيانات تجريبية لشخص وهمي.", needAI: "اربط ذكاء أول (Claude أو مفتاح Gemini).",
    howSteps: [["الاسترجاع", "توحيد الكتابة العربية، ثم مطابقة المرادفات و BM25 تجيب المهارات المرشحة من القاعدة لكل سطر."],["الاستخراج", "الذكاء يختار المتطلبات من المرشحين فقط، ولازم ينسخ الكلمات نفسها من الإعلان."],["التحقق", "كل اقتباس يتطابق مع سطره. أي ادعاء اقتباسه مو موجود ينحذف."],["المطابقة", "السيرة تنبحث بنفس الطريقة، والذكاء يحكم: مثبتة أو جزئية أو ناقصة، ولازم يقتبس سطر السيرة."],["الحساب", "المطلوبة وزنها 2 والميزة 1. المثبتة 1، الجزئية 0.5، وأي شي بدون اقتباس حقيقي صفر."]],
    taxNote: (n) => `القاعدة: ${n} مهارة تقنية مختارة مع مرادفات عربية وإنجليزية (مو ESCO). الملفات اللي ترفعها تنقرأ داخل متصفحك وما تنرسل لأي مكان.` },
};

const SAMPLES = {
  en: { jd: "Junior Machine Learning Engineer — Riyadh\nBuild and deploy ML models in Python and take them to production.\nStrong SQL and data cleaning skills.\nExperience with PyTorch and scikit-learn.\nBuild REST APIs with FastAPI.\nExperience with RAG and vector databases is a plus.\nDocker and cloud (AWS) are nice to have.\nClear communication in English.",
        cv: "Sara Alharbi — Junior Data Scientist\nB.Sc. Computer Science, 2025\nSkills: Python, pandas, scikit-learn, SQL, Matplotlib\nProject: churn prediction with XGBoost; cleaned 40k customer records and tuned with cross-validation\nProject: small Flask API serving a trained model\nCourse: Introduction to Deep Learning with PyTorch (online)\nPresented findings to the faculty panel in English" },
  ar: { jd: "مطلوب مهندس ذكاء اصطناعي حديث تخرج - جدة\nإجادة لغة بايثون والتعلم العميق\nخبرة في بناء تطبيقات تعتمد على النماذج اللغوية الكبيرة\nمعرفة بتقنية التوليد المعزز بالاسترجاع RAG\nيفضل خبرة في معالجة اللغة العربية\nالعمل ضمن فريق وإجادة اللغة الإنجليزية",
        cv: "سارة الحربي - خريجة علوم حاسب 2025\nالمهارات: بايثون، باندا، تعلم الآلة\nمشروع: نموذج يصنف تغريدات عربية حسب المشاعر باستخدام BERT\nدورة: مقدمة في النماذج اللغوية الكبيرة\nعملت مع فريق من أربعة طلاب في مشروع التخرج" },
};

let lang = store.get("fajwa.lang") || ((navigator.language || "").startsWith("ar") ? "ar" : "en");
let last = null, EVAL = [], SKILLS = [], stageInfo = {};
const t = () => T[lang];

// ---------- file reading (PDF via pdf.js, DOCX via mammoth, TXT) ----------
const loaded = {};
function loadScript(src) {
  return loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("load " + src)); document.head.appendChild(s); }));
}
async function pdfText(buf) {
  await loadScript("vendor/pdf.min.js");
  const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  const doc = await lib.getDocument({ data: buf }).promise;
  const out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const items = (await (await doc.getPage(p)).getTextContent()).items.filter((i) => i.str && i.str.trim());
    const rows = [];
    for (const it of items) {
      const y = it.transform[5], x = it.transform[4];
      let row = rows.find((r) => Math.abs(r.y - y) < 3);
      if (!row) rows.push((row = { y, parts: [] }));
      row.parts.push({ x, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      const ar = r.parts.filter((q) => /[؀-ۿ]/.test(q.s)).length > r.parts.length / 2;
      r.parts.sort((a, b) => (ar ? b.x - a.x : a.x - b.x));
      out.push(r.parts.map((q) => q.s).join(" ").replace(/\s+/g, " ").trim());
    }
  }
  return out.filter(Boolean).join("\n");
}
async function readFile(file) {
  const name = file.name.toLowerCase(), buf = await file.arrayBuffer();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return pdfText(buf);
  if (name.endsWith(".docx")) { await loadScript("vendor/mammoth.browser.min.js"); return (await window.mammoth.extractRawText({ arrayBuffer: buf })).value; }
  return new TextDecoder().decode(buf);
}
function bindUpload(inputId, areaId, nameId) {
  const inp = $(inputId), area = $(areaId), nm = $(nameId);
  const take = async (file) => {
    if (!file) return;
    nm.textContent = t().reading;
    try {
      const txt = (await readFile(file)).split(/\n/).map((s) => s.trim()).filter(Boolean).join("\n");
      if (!txt) { nm.textContent = t().scanned; return; }
      area.value = txt; nm.textContent = file.name; $("#sampleNote").hidden = true;
    } catch { nm.textContent = t().fileErr; }
    inp.value = "";
  };
  inp.onchange = () => take(inp.files[0]);
  area.addEventListener("dragover", (e) => { e.preventDefault(); area.classList.add("drop"); });
  area.addEventListener("dragleave", () => area.classList.remove("drop"));
  area.addEventListener("drop", (e) => { e.preventDefault(); area.classList.remove("drop"); take(e.dataTransfer.files[0]); });
}

// ---------- stages ----------
const ORDER = ["retrieve", "extract", "verify", "match", "score"];
function renderStages() {
  $("#stages").innerHTML = ORDER.map((k, i) => {
    const s = stageInfo[k];
    const state = !s ? "wait" : s.running ? "run" : s.skipped ? "skip" : "done";
    const txt = s && !s.running ? t().st[k](s) : "";
    return `<li data-s="${state}"><b>${esc(t().stages[i])}</b><span>${esc(txt)}</span></li>`;
  }).join("");
}
const onStep = (k, info) => { stageInfo[k] = info; renderStages(); };

// ---------- bridge ----------
let B3 = false;
function updateBridge() { if (B3) window.Bridge3D.setRows(last ? last.order.map((r) => ({ ...r, label: Fajwa.byId(r.skill_id).name })) : null, lang === "ar"); else drawBridge(); }
function placeLabels() {
  const B = window.Bridge3D; if (!B3) return;
  const j = B.project(-10.5, -1.6, 0), y = B.project(10.5, -1.6, 0);
  const sj = $("#lblJob").style, sy = $("#lblYou").style; sj.left = j.x + "px"; sj.top = j.y + "px"; sy.left = y.x + "px"; sy.top = y.y + "px";
}
function tip(i, e) {
  const el = $("#tip"); if (i == null || !last || !e) { el.hidden = true; return; }
  const r = last.order[i], b = $(".hero").getBoundingClientRect();
  el.textContent = Fajwa.byId(r.skill_id).name + ": " + t()[r.status]; el.style.left = e.clientX - b.left + "px"; el.style.top = e.clientY - b.top + "px"; el.hidden = false;
}
function drawBridge() {
  if (B3) return;
  const svg = $("#bridge");
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
  const rtl = lang === "ar";
  const rows = last ? last.order : Array.from({ length: 10 }, (_, i) => ({ importance: i % 3 ? "required" : "preferred", status: "ghost" }));
  const pw = Math.max(18, Math.min(34, W * 0.04)), top = 14, deckY = H * 0.6, deckH = Math.max(18, H * 0.1), base = H - 20;
  const x0 = pw + 6, x1 = W - pw - 6, span = x1 - x0, gap = 4;
  const totalW = rows.reduce((s, r) => s + (r.importance === "required" ? 2 : 1), 0) || 1;
  const unit = (span - gap * (rows.length - 1)) / totalW;
  const X = (x) => (rtl ? W - x : x);
  let x = x0, planks = "", hangers = "";
  rows.forEach((r, i) => {
    const w = unit * (r.importance === "required" ? 2 : 1), tt = (x + w / 2 - x0) / span;
    const cy = top + 3.2 * tt * (1 - tt) * (deckY - top - 10);
    hangers += `<line x1="${X(x + w / 2)}" y1="${cy}" x2="${X(x + w / 2)}" y2="${deckY}" stroke="var(--onTm)" stroke-opacity=".45" stroke-width="1"/>`;
    const rx = rtl ? W - x - w : x;
    if (r.status === "ghost") planks += `<rect x="${rx}" y="${deckY}" width="${w}" height="${deckH}" rx="3" fill="none" stroke="var(--onTm)" stroke-opacity=".55" stroke-dasharray="5 4"/>`;
    else {
      const nm = esc(Fajwa.byId(r.skill_id).name + ": " + t()[r.status]);
      const pa = `class="plank" data-i="${i}" tabindex="0" role="button" aria-label="${nm}"`;
      if (r.status === "have") planks += `<rect ${pa} x="${rx}" y="${deckY}" width="${w}" height="${deckH}" rx="3" fill="var(--onT)"><title>${nm}</title></rect>`;
      else if (r.status === "partial") planks += `<rect ${pa} x="${rx}" y="${deckY}" width="${w}" height="${deckH}" rx="3" fill="url(#hatch)" stroke="var(--onT)"><title>${nm}</title></rect>`;
      else planks += `<g ${pa}><title>${nm}</title><rect x="${rx}" y="${deckY}" width="${w}" height="${deckH}" rx="3" fill="url(#tape)" fill-opacity="${r.status === "missing" ? 1 : 0.45}"/></g>`;
    }
    x += w + gap;
  });
  const cable = `M ${X(x0 - 6)} ${top} Q ${W / 2} ${top + 1.6 * (deckY - top - 10)} ${X(x1 + 6)} ${top}`;
  const tower = (cx) => `<rect x="${cx - pw / 2}" y="${top - 6}" width="${pw}" height="${base - top + 6}" rx="3" fill="var(--onT)"/>`;
  const label = (xx, txt, anchor) => `<text x="${xx}" y="${H - 3}" text-anchor="${anchor}" font-size="13" fill="var(--onTm)">${esc(txt)}</text>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("aria-label", last ? rows.map((r) => Fajwa.byId(r.skill_id).name + ": " + t()[r.status]).join(", ") : t().hint);
  svg.innerHTML = `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--teal2)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--onT)" stroke-width="2"/></pattern>
    <pattern id="tape" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="var(--hz)"/><rect width="5" height="14" fill="var(--hzink)" fill-opacity=".85"/></pattern></defs>
    <line x1="0" y1="${deckY + deckH + 2}" x2="${W}" y2="${deckY + deckH + 2}" stroke="var(--onTm)" stroke-opacity=".3"/>
    <path d="${cable}" fill="none" stroke="var(--onT)" stroke-width="2.5"/>${hangers}${planks}
    ${tower(X(pw / 2))}${tower(X(W - pw / 2))}${label(rtl ? W : 0, t().job, rtl ? "end" : "start")}${label(rtl ? 0 : W, t().you, rtl ? "start" : "end")}`;
  $$(".plank", svg).forEach((p) => { p.onclick = () => focusRow(+p.dataset.i); p.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); focusRow(+p.dataset.i); } }; });
}
const ro = new ResizeObserver(() => drawBridge());

// ---------- highlights ----------
function markLine(text, spans) {
  const lo = text.toLowerCase(); const found = [];
  for (const s of spans) {
    if (!s.q) continue; const i = lo.indexOf(s.q.toLowerCase());
    if (i >= 0 && !found.some((f) => i < f.b && i + s.q.length > f.a)) found.push({ a: i, b: i + s.q.length, cls: s.cls, idx: s.idx });
  }
  found.sort((a, b) => a.a - b.a);
  let out = "", p = 0;
  for (const f of found) { out += esc(text.slice(p, f.a)) + `<mark class="${f.cls}" data-i="${f.idx}">${esc(text.slice(f.a, f.b))}</mark>`; p = f.b; }
  return out + esc(text.slice(p));
}
function renderDocs() {
  const jd = new Map(), cv = new Map();
  last.order.forEach((r, i) => {
    const q = r.how === "alias" ? Fajwa.byId(r.skill_id).aliases.concat(Fajwa.byId(r.skill_id).name).find((a) => last.jdLines[r.line]?.toLowerCase().includes(a.toLowerCase())) || "" : r.mention;
    (jd.get(r.line) || jd.set(r.line, []).get(r.line)).push({ q, cls: r.status, idx: i });
    if (r.cvLine != null) (cv.get(r.cvLine) || cv.set(r.cvLine, []).get(r.cvLine)).push({ q: r.cvQuote, cls: "ev", idx: i });
  });
  $("#docJd").innerHTML = last.jdLines.map((l, n) => `<p id="jd-${n}">${markLine(l, jd.get(n) || [])}</p>`).join("");
  $("#docCv").innerHTML = last.cvLines.map((l, n) => `<p id="cv-${n}">${markLine(l, cv.get(n) || [])}</p>`).join("");
  $$("mark").forEach((m) => (m.onclick = () => focusRow(+m.dataset.i)));
}
function flash(el) { if (!el) return; el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1800); }
function focusRow(i) {
  const r = last.order[i]; if (!r) return;
  const tr = $(`#rows tr[data-i="${i}"]`); flash(tr);
  const pj = $("#jd-" + r.line), pc = r.cvLine != null ? $("#cv-" + r.cvLine) : null;
  for (const [box, p] of [[$("#docJd"), pj], [$("#docCv"), pc]]) if (p) { box.scrollTop = p.offsetTop - box.offsetTop - 20; flash(p); }
  tr && tr.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

// ---------- results ----------
function chip(kind, txt) { return `<span class="chip ${kind}">${esc(txt)}</span>`; }
function renderResult() {
  const rows = last.order, pct = Fajwa.score(rows);
  const cnt = (s) => rows.filter((x) => x.status === s).length;
  $("#meterNum").textContent = pct + "%"; $("#scoreBox").hidden = false; $("#heroHint").hidden = true;
  $("#counts").innerHTML = ["have", "partial", "missing", "unverified"].filter((s) => cnt(s) || s !== "unverified").map((s) => `<span>${chip(s, t()[s])} ${cnt(s)}</span>`).join("");
  $("#audit").textContent = last.audit ? t().audit(last.audit) : "";
  $("#rows").innerHTML = rows.map((x, i) => {
    const s = Fajwa.byId(x.skill_id);
    return `<tr data-i="${i}"><td><b>${esc(s.name)}</b>${s.open ? `<small>${chip("open", t().outside)}</small>` : `<small>${esc(s.cat)}</small>`}</td><td>${chip(x.importance === "required" ? "req" : "pref", t()[x.importance])}</td><td>${chip(x.status, t()[x.status])}</td>
      <td>${x.cvQuote ? `<q>${esc(x.cvQuote)}</q>` : "—"}${x.why ? `<small>${esc(x.why)}</small>` : ""}</td><td><q class="jd">${esc(x.how === "alias" ? x.quote : x.mention)}</q></td></tr>`;
  }).join("");
  $$("#rows tr").forEach((tr) => (tr.onclick = () => focusRow(+tr.dataset.i)));
  $("#result").hidden = false;
  $("#planBtn").hidden = Fajwa.LLM.mode() === "offline" || !rows.some((x) => x.status !== "have");
  renderDocs(); updateBridge();
}
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = t().dir;
  $$("[data-t]").forEach((el) => (el.textContent = t()[el.dataset.t]));
  $("#langBtn").textContent = lang === "ar" ? "English" : "العربية";
  $("#taxNote").textContent = t().taxNote(SKILLS.length);
  $("#how").innerHTML = t().howSteps.map((s, i) => `<li><b>${i + 1}. ${esc(s[0])}</b><span>${esc(s[1])}</span></li>`).join("");
  renderMode(); if (Object.keys(stageInfo).length) renderStages(); if (last) renderResult(); else updateBridge();
}
function renderMode() {
  const m = Fajwa.LLM.mode();
  $("#mode").textContent = m === "claude" ? t().modeClaude : m === "proxy" ? t().modeProxy : m === "gemini" ? t().modeGemini : t().modeOff;
  $("#mode").dataset.m = m; $("#keyBox").hidden = m === "claude" || m === "proxy";
}

async function analyze(jd, cv, useLLM) {
  const ex = await Fajwa.extract(jd, useLLM, onStep);
  const ev = await Fajwa.evidence(cv, ex.reqs, lang, useLLM, onStep);
  const order = ev.rows.slice().sort((a, b) => a.line - b.line);
  const pct = Fajwa.score(order); onStep("score", { pct });
  last = { order, audit: ex.mode === "offline" ? null : ex.audit, jdLines: ex.lines, cvLines: ev.lines };
  renderResult();
}
async function run() {
  const jd = $("#jd").value.trim(), cv = $("#cv").value.trim();
  if (!jd || !cv) return;
  const b = $("#runBtn"); b.disabled = true; b.textContent = t().running; $("#err").textContent = ""; $("#plan").innerHTML = "";
  stageInfo = {}; $("#stages").hidden = false; renderStages();
  try { await analyze(jd, cv, true); }
  catch (e) {
    if (e.code === "rate_limited") { stageInfo = {}; await analyze(jd, cv, false); renderMode(); $("#err").textContent = t().limited; }
    else $("#err").textContent = String(e.message || e);
  }
  b.disabled = false; b.textContent = t().run;
}
async function runPlan() {
  const b = $("#planBtn"); b.disabled = true;
  try {
    const p = await Fajwa.plan(last.order, lang);
    $("#plan").innerHTML = p.length ? `<h3>${esc(t().planT)}</h3><ol>${p.map((x) => `<li><b>${esc(Fajwa.byId(x.skill_id).name)}</b> — ${esc(x.project)} <span class="days">${esc(Math.round(Number(x.days) || 0))} ${esc(t().days)}</span></li>`).join("")}</ol>` : "";
  } catch (e) { $("#err").textContent = String(e.message || e); }
  b.disabled = false;
}
async function runEval(useLLM) {
  if (useLLM && Fajwa.LLM.mode() === "offline") { $("#evalOut").textContent = t().needAI; return; }
  $$(".evalBtn").forEach((b) => (b.disabled = true));
  const prog = $("#evalProg");
  const res = await Fajwa.evaluate(EVAL, useLLM, (k, n) => (prog.textContent = k + " / " + n));
  prog.textContent = "";
  const f = (x) => (x * 100).toFixed(0) + "%";
  const line = (name, a) => `<tr><td>${esc(name)}</td><td class="r">${a.n}</td><td class="r">${f(a.p)}</td><td class="r">${f(a.r)}</td><td class="r"><b>${f(a.f)}</b></td><td class="r">${f(a.imp)}</td><td class="r">${a.rejected}</td></tr>`;
  const title = useLLM ? t().runLLM : t().runBase;
  $("#evalOut").insertAdjacentHTML("afterbegin", `<div class="evalRes"><h3>${esc(title)}</h3><div class="scroll"><table><thead><tr><th>${t().set}</th><th class="r">${t().n}</th><th class="r">${t().P}</th><th class="r">${t().R}</th><th class="r">${t().F}</th><th class="r">${t().imp}</th><th class="r">${t().rej}</th></tr></thead><tbody>${line(t().std, res.standard)}${line(t().hard, res.hard)}${res.real.n ? line(t().real, res.real) : ""}${line(t().all, res.all)}</tbody></table></div>
    <details><summary>${esc(t().n)}</summary><div class="scroll"><table><tbody>${res.per.map((x) => `<tr><td>${esc(x.id)}</td><td>${esc(x.title)}</td><td class="r">${f(x.f)}</td><td>${x.err ? esc(x.err) : `+${x.tp} / FP ${x.fp} / FN ${x.fn}`}</td></tr>`).join("")}</tbody></table></div></details></div>`);
  $$(".evalBtn").forEach((b) => (b.disabled = false));
}
function load(k) { $("#jd").value = SAMPLES[k].jd; $("#cv").value = SAMPLES[k].cv; $("#sampleNote").hidden = false; $("#fJdName").textContent = ""; $("#fCvName").textContent = ""; }
function showTab(id) { $$(".tab").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === id)); $$(".panel").forEach((p) => (p.hidden = p.id !== id)); if (id === "pA") drawBridge(); }

async function boot() {
  const [sk, ev, real] = await Promise.all([fetch("skills.json").then((r) => r.json()), fetch("eval.json").then((r) => r.json()), fetch("real_eval.json").then((r) => (r.ok ? r.json() : [])).catch(() => [])]);
  SKILLS = sk; EVAL = ev.concat(real); Fajwa.init(sk);
  Fajwa.LLM.proxy.url = (window.FAJWA_CONFIG && window.FAJWA_CONFIG.proxy) || "";
  Fajwa.LLM.gemini.key = store.get("fajwa.key") || ""; Fajwa.LLM.gemini.model = store.get("fajwa.model") || "gemini-3.5-flash";
  $("#key").value = Fajwa.LLM.gemini.key; $("#model").value = Fajwa.LLM.gemini.model;
  if (!window.Bridge3D) await new Promise((r) => { addEventListener("bridge3d", r, { once: true }); setTimeout(r, 5000); });
  B3 = !!(window.Bridge3D && window.Bridge3D.init($("#glHost"), { labelHost: $("#glLabels"), onPick: (i) => focusRow(i), onHover: tip, onFrame: placeLabels }));
  if (!B3) { $("#bridgeFallback").style.display = "block"; $("#lblJob").hidden = $("#lblYou").hidden = true; }
  applyLang(); ro.observe($("#bridge")); updateBridge();
  $("#langBtn").onclick = () => { lang = lang === "ar" ? "en" : "ar"; store.set("fajwa.lang", lang); applyLang(); };
  $("#runBtn").onclick = run; $("#planBtn").onclick = runPlan;
  $("#sEn").onclick = () => load("en"); $("#sAr").onclick = () => load("ar");
  bindUpload("#fJd", "#jd", "#fJdName"); bindUpload("#fCv", "#cv", "#fCvName");
  $("#saveKey").onclick = () => { Fajwa.LLM.gemini.key = $("#key").value.trim(); Fajwa.LLM.gemini.model = $("#model").value.trim() || "gemini-3.5-flash"; store.set("fajwa.key", Fajwa.LLM.gemini.key); store.set("fajwa.model", Fajwa.LLM.gemini.model); renderMode(); };
  $("#evBase").onclick = () => runEval(false); $("#evLLM").onclick = () => runEval(true);
  $$(".tab").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  load(lang === "ar" ? "ar" : "en");
  if (window.claude && typeof window.claude.use === "function") {
    try { const s = await window.claude.use("sample"); if (s) { Fajwa.LLM.sample = s; renderMode(); } } catch {}
  }
}
boot().catch((e) => { $("#err").textContent = String(e.message || e); });
}
