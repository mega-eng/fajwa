{
// Fajwa v4 UI (dusk scene). Logic lives in core.js + pipeline.js (unchanged API); this file is views, routing and history.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------- copy
const T = {
  en: {
    dir: "ltr", navHome: "Home", navHist: "My analyses", h1: "Find your skill gap", h1p: "See how well a job fits you, and what's missing.", gapNow: "Current gap", fitT: "Your fit for this job", fitIdle: "Upload your resume to see how well you fit.",
    c1In: "Your resume", c2In: "Job posting", c3In: "Start your analysis", c3InP: "Fajwa reads both and builds the bridge between them, plank by plank.", c3Run: "Building your bridge", c1Res: "Gap details", c2Res: "Top required skills", haveL: "Skills you have", missL: "Skills missing",
    c3Res: "Start closing the gap", explore: "Explore your recommendations", again: "New analysis", detT: "Your analysis", histT: "My analyses", evalT: "Evaluation", howT: "How it works", fitV: { go: "Excellent! You have a strong base.", prep: "Good base, a few gaps to close.", stretch: "A stretch for now. Here's what's missing." },
    navDash: "Dashboard", navNew: "New analysis", navEval: "Evaluation", navHow: "How it works",
    helloT: "Welcome back", helloP: "See how a job's requirements line up with your resume, line by line, and what to do about the gaps.",
    newBtn: "New analysis", stA: "Analyses", stAvg: "Average match", stGap: "Most frequent gap", inN: (k, n) => `Missing in ${k} of ${n} ${n === 1 ? "analysis" : "analyses"}`, none: "None yet",
    recentT: "Recent analyses", freqT: "Skills you miss most often", freqP: "Across all your analyses.", noGaps: "No gaps recorded yet.",
    emptyT: "Your first analysis takes a minute", emptyP: "Upload your resume and paste a job posting. Fajwa shows what the job asks for, what your resume proves, and what is missing.", trySample: "Try it with a sample",
    newT: "New analysis", newP: "Your resume and the posting are read in your browser. Only the text is sent to the AI for the analysis.",
    cv: "Resume", jd: "Job posting", modeFile: "Upload", modeText: "Paste", dropB: "Drop your resume here or browse", dropS: "PDF, Word (.docx) or text", replace: "Replace", remove: "Remove",
    sampleEn: "English sample", sampleAr: "Arabic sample", sampleNote: "Sample data about a fictional person.", jdPh: "Paste the job description: responsibilities, requirements, nice-to-haves…", cvPh: "Paste your resume text…",
    run: "Analyze", scope: "Best for tech and AI roles. Skills outside the taxonomy still show up, marked as such.",
    needBoth: "Add both a resume and a job posting first.", reading: "Reading file…", fileErr: "This file couldn't be read. Try a text-based PDF, a .docx or a .txt.", scanned: "No text found in this PDF. It may be a scanned image.",
    lines: (n, w) => `${n} lines · ${w} words`,
    runT: "Analyzing", runP: "Every claim must quote a line from your documents. Anything without a quote is rejected.",
    stages: ["Retrieve candidate skills", "Extract requirements", "Verify quotes", "Match your resume", "Score"],
    st: { retrieve: (i) => `${i.n} candidates from the taxonomy`, extract: (i) => (i.skipped ? "Skipped (no AI)" : `${i.n} requirements found`), verify: (i) => (i.skipped ? "Skipped (no AI)" : `${i.kept} kept, ${i.rejected} rejected`), match: (i) => `${i.have} of ${i.n} proven`, score: (i) => `${i.pct}% match` },
    del: "Delete", delSure: "Delete for good?", notFound: "This analysis isn't in this browser's history.",
    have: "Proven", partial: "Partial", missing: "Missing", unverified: "No evidence", required: "Required", preferred: "Nice to have", outside: "Outside taxonomy",
    v: { go: "Strong match", prep: "Good match, a few gaps", stretch: "Stretch role" },
    vP: { go: "Your resume proves most of what this job asks for, including every requirement.", prep: "You cover the core of this role. Closing the gaps below would make you a stronger candidate.", stretch: "Several required skills are missing from your resume. Treat this as a target to work toward." },
    job: "The job", you: "Your skills",
    skT: "Skills match", skP: "Required skills weigh double. Partial means your resume suggests the skill without showing it clearly.", noneHere: "Nothing here",
    exT: "Experience", exP: "Years the posting asks for, against years your resume shows.",
    exReq: "Posting asks for", exYou: "Your resume shows", yrs: (n) => (n < 1 ? "Under a year" : `${n} ${n === 1 ? "year" : "years"}`), exNone: "Not stated", exJunior: "Entry level",
    exOk: "Your experience meets what the posting asks for.", exShort: (d) => `About ${d} ${d === 1 ? "year" : "years"} short of what the posting asks for. Projects, internships and freelance work with dates can make up part of it.`,
    exNoReq: "The posting doesn't state a number of years, so experience won't decide this one.", exNoCv: "No dated roles were found in your resume. Add start and end dates to each role or project.",
    exNote: "Years in your resume are estimated from date ranges and stated years. Education is excluded.", exFrom: "From the posting", exFromCv: "From your resume",
    msT: "Missing requirements", msP: "What the posting asks for that your resume doesn't show.", msNone: "Your resume covers every requirement in this posting.",
    whyReq: "Required. Screeners and filters often reject resumes that don't show it.", whyPref: "Nice to have. It won't rule you out, but it can set you apart.", whyUnv: "The AI thought it was there but couldn't quote a line that proves it.",
    sgT: "Suggestions", sgP: "Concrete changes, starting with what matters most.", plan: "Suggest projects for the gaps", planBusy: "Thinking…",
    sg: {
      req: (s) => [`Close the gap in ${s}`, "Required by the posting. If you've used it, add a line showing where and what you built. If not, a small project that uses it is the fastest proof."],
      part: (s, q) => [`Make ${s} explicit`, `Your resume only hints at it${q ? ` (“${q}”)` : ""}. Name the tool and what you did with it.`],
      unv: (s) => [`Back up ${s} with a concrete line`, "Nothing in your resume proves it yet. Add the project, task or result where you used it."],
      skillsLine: (list) => [`Prove what's only in your skills line`, `${list} appear only in a list of skills. Recruiters trust a project or role line that shows them in use.`],
      exp: () => ["Show the depth of your experience", "Give every role and project dates, and lead each one with a measurable result."],
      pref: (list) => [`Mention any exposure to the nice-to-haves`, `${list}. Even a course or a small project is worth a line.`],
      lead: (list) => [`Lead with your strongest matches`, `${list} match this job well. Put them in your summary and first bullets.`],
    },
    days: "days", fnT: "Final assessment", fnQ: "Should you apply?",
    fnA: { go: "Yes, apply.", prep: "Yes, after fixing a few things.", stretch: "Not yet, unless you can close the main gaps." },
    fnPts: "What to focus on", fnMissReq: (list) => `Required gaps: ${list}.`, fnExp: (d) => `Experience: about ${d} ${d === 1 ? "year" : "years"} short.`, fnStrong: (list) => `Your strongest evidence: ${list}.`, fnPart: (list) => `Make these explicit: ${list}.`, fnAll: "Tailor your summary to this posting's wording.",
    evT: "Evidence, line by line", textsL: "Click any skill to see where the posting asks for it and where your resume proves it.",
    skill: "Skill", need: "In the posting", status: "In your resume", proof: "Evidence from your resume", from: "From the posting",
    audit: (a) => `${a.retrieved} candidate skills retrieved · ${a.rejectedQuotes.length} claims rejected for quotes not in the posting · ${a.unmapped.length} outside the taxonomy.`,
    modeClaude: "AI: Claude", modeGemini: "AI: Gemini (your key)", modeProxy: "AI: Gemini", modeOff: "Offline matching",
    offNote: "Analyzed without AI (alias matching only).", limited: "The free AI demo is busy or reached its daily limit, so this result uses alias matching only. Try again later or add your own Gemini key.",
    keyL: "Gemini API key (stays in this browser)", modelL: "Model", save: "Save",
    evalIntro: "Labeled postings: 12 standard, 6 hard ones written with paraphrases the alias list doesn't contain, and real postings when available. Scores compare extracted skill ids with the labels.",
    runBase: "Run baseline (no AI)", runLLM: "Run with AI", set: "Set", n: "Postings", P: "Precision", R: "Recall", F: "F1", imp: "Importance acc.", rej: "Rejected quotes",
    std: "Standard", hard: "Hard", real: "Real postings", all: "All", needAI: "Connect an AI first (Claude or a Gemini key).",
    howP: "Fajwa combines retrieval over a curated skills taxonomy with an AI that has to quote its sources.",
    howSteps: [["Retrieve", "Arabic-aware normalization, then alias matching and BM25 pull candidate skills from the taxonomy for each line."], ["Extract", "The AI picks requirements only from the retrieved candidates and must copy the exact words from the posting."], ["Verify", "Every quote is checked against its line. A claim whose quote isn't there is dropped."], ["Match", "Your resume is searched the same way. The AI marks each skill proven, partial or missing and must quote the resume line."], ["Score", "Required skills weigh 2, nice-to-haves 1. Proven counts 1, partial 0.5, anything without a real quote 0."]],
    taxNote: (n) => `Taxonomy: ${n} curated technical skills with English and Arabic aliases. Files you upload are read in your browser; your history is stored only in this browser.`,
    foot: "Fajwa · skill-gap analysis with quoted evidence", ago: (d) => d,
  },
  ar: {
    dir: "rtl", navHome: "الرئيسية", navHist: "تحليلاتي", h1: "اكتشف فجوتك المهارية", h1p: "واعرف مدى مناسبة الوظيفة لك بذكاء", gapNow: "الفجوة الحالية", fitT: "مدى ملاءمتك للوظيفة", fitIdle: "ارفع سيرتك لتعرف مدى ملاءمتك.",
    c1In: "سيرتك الذاتية", c2In: "إعلان الوظيفة", c3In: "ابدأ التحليل", c3InP: "فجوة تقرأ الاثنين وتبني الجسر بينهما، لوحًا لوحًا.", c3Run: "نبني جسرك الآن", c1Res: "تفاصيل الفجوة", c2Res: "أهم المهارات المطلوبة", haveL: "مهارات متوفرة", missL: "مهارات مفقودة",
    c3Res: "ابدأ رحلتك لسد الفجوة", explore: "استكشف توصياتك", again: "تحليل جديد", detT: "تحليلك", histT: "تحليلاتي", evalT: "التقييم", howT: "كيف يعمل", fitV: { go: "ممتاز! لديك أساس قوي.", prep: "أساس جيد، وبقيت فجوات قليلة.", stretch: "الوظيفة أعلى من مستواك حاليًا، وهذا ما ينقصك." },
    navDash: "الرئيسية", navNew: "تحليل جديد", navEval: "التقييم", navHow: "كيف يعمل",
    helloT: "أهلًا بك", helloP: "اعرف كيف تتطابق متطلبات أي وظيفة مع سيرتك الذاتية، سطرًا بسطر، وما الذي تفعله لسد الفجوات.",
    newBtn: "تحليل جديد", stA: "التحليلات", stAvg: "متوسط التوافق", stGap: "الفجوة الأكثر تكرارًا", inN: (k, n) => `ناقصة في ${k} من ${n} تحليل`, none: "لا يوجد بعد",
    recentT: "آخر التحليلات", freqT: "المهارات الأكثر نقصًا لديك", freqP: "عبر كل تحليلاتك.", noGaps: "لا توجد فجوات مسجلة بعد.",
    emptyT: "تحليلك الأول يأخذ دقيقة", emptyP: "ارفع سيرتك الذاتية والصق إعلان الوظيفة. تعرض لك فجوة ما تطلبه الوظيفة، وما تثبته سيرتك، وما ينقصك.", trySample: "جرّبها بمثال",
    newT: "تحليل جديد", newP: "تُقرأ سيرتك والإعلان داخل متصفحك، ولا يُرسل إلى الذكاء الاصطناعي إلا النص اللازم للتحليل.",
    cv: "السيرة الذاتية", jd: "إعلان الوظيفة", modeFile: "رفع ملف", modeText: "لصق نص", dropB: "أفلت سيرتك هنا أو اختر ملفًا", dropS: "PDF أو Word (.docx) أو نص", replace: "استبدال", remove: "إزالة",
    sampleEn: "مثال إنجليزي", sampleAr: "مثال عربي", sampleNote: "بيانات تجريبية لشخص وهمي.", jdPh: "الصق وصف الوظيفة: المهام والمتطلبات والمهارات المفضلة…", cvPh: "الصق نص سيرتك الذاتية…",
    run: "حلّل", scope: "مناسبة أكثر للوظائف التقنية والذكاء الاصطناعي. المهارات خارج القاعدة تظهر مع علامة توضح ذلك.",
    needBoth: "أضف السيرة الذاتية وإعلان الوظيفة أولًا.", reading: "جارٍ قراءة الملف…", fileErr: "تعذّرت قراءة الملف. جرّب PDF نصيًا أو ملف .docx أو .txt.", scanned: "لا يوجد نص في هذا الـ PDF، قد يكون صورة ممسوحة.",
    lines: (n, w) => `${n} سطر · ${w} كلمة`,
    runT: "جارٍ التحليل", runP: "كل حكم يجب أن يقتبس سطرًا من مستنداتك، وما ليس له اقتباس يُرفض.",
    stages: ["استرجاع المهارات المرشحة", "استخراج المتطلبات", "التحقق من الاقتباسات", "مطابقة السيرة", "حساب النتيجة"],
    st: { retrieve: (i) => `${i.n} مهارة مرشحة من القاعدة`, extract: (i) => (i.skipped ? "تم تخطيها (بدون ذكاء)" : `${i.n} متطلبًا`), verify: (i) => (i.skipped ? "تم تخطيها (بدون ذكاء)" : `${i.kept} مقبول، ${i.rejected} مرفوض`), match: (i) => `${i.have} من ${i.n} مثبتة`, score: (i) => `توافق ${i.pct}%` },
    del: "حذف", delSure: "تأكيد الحذف؟", notFound: "هذا التحليل غير موجود في سجل هذا المتصفح.",
    have: "مثبتة", partial: "جزئية", missing: "ناقصة", unverified: "بدون دليل", required: "مطلوبة", preferred: "ميزة إضافية", outside: "خارج القاعدة",
    v: { go: "توافق قوي", prep: "توافق جيد مع فجوات قليلة", stretch: "وظيفة أعلى من مستواك الحالي" },
    vP: { go: "سيرتك تثبت معظم ما تطلبه الوظيفة، ومنها كل المتطلبات الأساسية.", prep: "تغطي أساسيات الدور، وسد الفجوات أدناه يجعلك مرشحًا أقوى.", stretch: "عدة مهارات مطلوبة غير موجودة في سيرتك. اعتبرها هدفًا تعمل للوصول إليه." },
    job: "الوظيفة", you: "مهاراتك",
    skT: "توافق المهارات", skP: "المهارات المطلوبة وزنها مضاعف. «جزئية» تعني أن سيرتك تلمّح للمهارة دون أن تثبتها بوضوح.", noneHere: "لا يوجد",
    exT: "الخبرة", exP: "سنوات الخبرة التي يطلبها الإعلان مقابل ما تُظهره سيرتك.",
    exReq: "يطلب الإعلان", exYou: "تُظهر سيرتك", yrs: (n) => (n < 1 ? "أقل من سنة" : n === 1 ? "سنة واحدة" : n === 2 ? "سنتان" : !Number.isInteger(n) || n > 10 ? `${n} سنة` : `${n} سنوات`), exNone: "غير محدد", exJunior: "مستوى مبتدئ",
    exOk: "خبرتك تلبي ما يطلبه الإعلان.", exShort: (d) => `ينقصك تقريبًا ${d === 1 ? "سنة واحدة" : d === 2 ? "سنتان" : d + " سنوات"} عمّا يطلبه الإعلان. المشاريع والتدريب والعمل الحر مع تواريخها تعوّض جزءًا منها.`,
    exNoReq: "الإعلان لا يحدد عدد سنوات، فالخبرة لن تكون العامل الحاسم هنا.", exNoCv: "لم نجد أدوارًا مؤرخة في سيرتك. أضف تاريخ البداية والنهاية لكل دور أو مشروع.",
    exNote: "سنوات سيرتك تقديرية من فترات التواريخ والسنوات المذكورة، ولا يُحتسب التعليم.", exFrom: "من الإعلان", exFromCv: "من سيرتك",
    msT: "المتطلبات الناقصة", msP: "ما يطلبه الإعلان ولا تُظهره سيرتك.", msNone: "سيرتك تغطي كل متطلبات هذا الإعلان.",
    whyReq: "مطلوبة. أنظمة الفرز والمراجعون كثيرًا ما يستبعدون السير التي لا تُظهرها.", whyPref: "ميزة إضافية. لن تستبعدك، لكنها قد تميزك عن غيرك.", whyUnv: "ظن الذكاء الاصطناعي أنها موجودة لكنه لم يجد سطرًا يثبتها.",
    sgT: "توصيات", sgP: "تعديلات عملية، تبدأ بالأهم.", plan: "اقترح مشاريع لسد الفجوات", planBusy: "جارٍ التفكير…",
    sg: {
      req: (s) => [`سدّ فجوة ${s}`, "مطلوبة في الإعلان. إن كنت استخدمتها فأضف سطرًا يوضح أين وماذا بنيت، وإن لم تستخدمها فمشروع صغير يستخدمها هو أسرع دليل."],
      part: (s, q) => [`اجعل ${s} واضحة`, `سيرتك تلمّح لها فقط${q ? ` («${q}»)` : ""}. اذكر الأداة باسمها وما أنجزته بها.`],
      unv: (s) => [`أثبت ${s} بسطر واضح`, "لا يوجد في سيرتك ما يثبتها بعد. أضف المشروع أو المهمة أو النتيجة التي استخدمتها فيها."],
      skillsLine: (list) => ["أثبت ما يظهر في قائمة المهارات فقط", `${list} تظهر في قائمة المهارات فقط. المراجع يثق أكثر بسطر مشروع أو دور يُظهرها وهي مستخدمة.`],
      exp: () => ["أظهر عمق خبرتك", "ضع تاريخًا لكل دور ومشروع، وابدأ كل واحد منها بنتيجة قابلة للقياس."],
      pref: (list) => ["اذكر أي احتكاك بالمهارات الإضافية", `${list}. حتى دورة أو مشروع صغير يستحق سطرًا.`],
      lead: (list) => ["ابدأ بأقوى نقاط التوافق", `${list} تتوافق جيدًا مع الوظيفة. ضعها في ملخصك وأول نقاطك.`],
    },
    days: "يوم", fnT: "التقييم النهائي", fnQ: "هل تتقدم للوظيفة؟",
    fnA: { go: "نعم، تقدّم.", prep: "نعم، بعد إصلاح بعض النقاط.", stretch: "ليس الآن، إلا إذا استطعت سد الفجوات الأساسية." },
    fnPts: "ركّز على", fnMissReq: (list) => `فجوات في المطلوب: ${list}.`, fnExp: (d) => `الخبرة: ينقصك تقريبًا ${d === 1 ? "سنة" : d === 2 ? "سنتان" : d + " سنوات"}.`, fnStrong: (list) => `أقوى ما تثبته سيرتك: ${list}.`, fnPart: (list) => `اجعل هذه أوضح: ${list}.`, fnAll: "عدّل ملخصك ليستخدم مصطلحات هذا الإعلان.",
    evT: "الأدلة سطرًا بسطر", textsL: "اضغط على أي مهارة لترى أين يطلبها الإعلان وأين تثبتها سيرتك.",
    skill: "المهارة", need: "في الإعلان", status: "في سيرتك", proof: "الدليل من سيرتك", from: "من الإعلان",
    audit: (a) => `${a.retrieved} مهارة مرشحة · ${a.rejectedQuotes.length} حكم مرفوض لأن اقتباسه غير موجود في الإعلان · ${a.unmapped.length} خارج القاعدة.`,
    modeClaude: "الذكاء: Claude", modeGemini: "الذكاء: Gemini (مفتاحك)", modeProxy: "الذكاء: Gemini", modeOff: "مطابقة بدون ذكاء",
    offNote: "حُلّل بدون ذكاء اصطناعي (مطابقة المرادفات فقط).", limited: "التجربة المجانية مشغولة أو وصلت حدها اليومي، فهذه النتيجة بمطابقة المرادفات فقط. جرّب لاحقًا أو أضف مفتاح Gemini الخاص بك.",
    keyL: "مفتاح Gemini API (يبقى في متصفحك)", modelL: "النموذج", save: "حفظ",
    evalIntro: "إعلانات مصنفة: 12 عادية، و6 صعبة بصياغات غير موجودة في المرادفات، وإعلانات حقيقية عند توفرها. تقارن النتائج المهارات المستخرجة بالتصنيف الصحيح.",
    runBase: "تشغيل الأساس (بدون ذكاء)", runLLM: "تشغيل مع الذكاء", set: "المجموعة", n: "الإعلانات", P: "الدقة", R: "الاستدعاء", F: "F1", imp: "دقة الأهمية", rej: "اقتباسات مرفوضة",
    std: "عادية", hard: "صعبة", real: "إعلانات حقيقية", all: "الكل", needAI: "اربط ذكاءً اصطناعيًا أولًا (Claude أو مفتاح Gemini).",
    howP: "تجمع فجوة بين الاسترجاع من قاعدة مهارات منتقاة وذكاء اصطناعي ملزم باقتباس مصادره.",
    howSteps: [["الاسترجاع", "توحيد الكتابة العربية، ثم مطابقة المرادفات و BM25 لجلب المهارات المرشحة من القاعدة لكل سطر."], ["الاستخراج", "يختار الذكاء المتطلبات من المرشحين فقط، ويجب أن ينسخ الكلمات نفسها من الإعلان."], ["التحقق", "يُطابق كل اقتباس مع سطره، وأي حكم اقتباسه غير موجود يُحذف."], ["المطابقة", "تُبحث سيرتك بالطريقة نفسها، ويحكم الذكاء: مثبتة أو جزئية أو ناقصة، مع اقتباس سطر السيرة."], ["الحساب", "المطلوبة وزنها 2 والإضافية 1. المثبتة تحسب 1، والجزئية 0.5، وما ليس له اقتباس صفر."]],
    taxNote: (n) => `القاعدة: ${n} مهارة تقنية منتقاة مع مرادفات عربية وإنجليزية. الملفات تُقرأ داخل متصفحك، وسجلك محفوظ في هذا المتصفح فقط.`,
    foot: "فجوة · تحليل فجوات المهارات بأدلة مقتبسة",
  },
};

const SAMPLES = {
  en: { jd: "Junior Machine Learning Engineer — Riyadh\nBuild and deploy ML models in Python and take them to production.\nStrong SQL and data cleaning skills.\nExperience with PyTorch and scikit-learn.\nBuild REST APIs with FastAPI.\nExperience with RAG and vector databases is a plus.\nDocker and cloud (AWS) are nice to have.\n1+ years of experience in a similar role.\nClear communication in English.",
    cv: "Hamoud Alyami — Junior Data Scientist\nB.Sc. Computer Science, King Saud University, 2021 - 2025\nSkills: Python, pandas, scikit-learn, SQL, Matplotlib\nData Science Intern, Elm — Jun 2024 - Sep 2024\nProject: churn prediction with XGBoost; cleaned 40k customer records and tuned with cross-validation\nProject: small Flask API serving a trained model\nCourse: Introduction to Deep Learning with PyTorch (online)\nPresented findings to the faculty panel in English" },
  ar: { jd: "مطلوب مهندس ذكاء اصطناعي حديث تخرج - جدة\nإجادة لغة بايثون والتعلم العميق\nخبرة في بناء تطبيقات تعتمد على النماذج اللغوية الكبيرة\nمعرفة بتقنية التوليد المعزز بالاسترجاع RAG\nيفضل خبرة في معالجة اللغة العربية\nالعمل ضمن فريق وإجادة اللغة الإنجليزية",
    cv: "حمود اليامي - خريج علوم حاسب\nبكالوريوس علوم الحاسب، جامعة الملك عبدالعزيز 2021 - 2025\nالمهارات: بايثون، باندا، تعلم الآلة\nمتدرب علم بيانات، شركة سدايا 2024 - 2024\nمشروع: نموذج يصنف تغريدات عربية حسب المشاعر باستخدام BERT\nدورة: مقدمة في النماذج اللغوية الكبيرة\nعملت مع فريق من أربعة طلاب في مشروع التخرج" },
};

let lang = store.get("fajwa.lang") || ((navigator.language || "").startsWith("ar") ? "ar" : "en");
let theme = store.get("fajwa.theme") || "light";
let EVAL = [], SKILLS = [], stageInfo = {}, cur = null, busy = false;
const t = () => T[lang];
const nameOf = (r) => r.name || (Fajwa.byId(r.skill_id) || {}).name || r.skill_id;
const listJoin = (arr) => { const a = arr.slice(0, 4); if (lang === "ar") return a.join("، "); return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
const fmtDate = (ts) => new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-nu-latn" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(ts);


// ---------------------------------------------------------------- history (this browser only)
const HKEY = "fajwa.history.v1";
const History = {
  all() { try { return JSON.parse(store.get(HKEY) || "[]"); } catch { return []; } },
  save(list) { while (list.length && !store.set(HKEY, JSON.stringify(list))) list.pop(); }, // drop oldest if storage is full
  add(rec) { const l = History.all(); l.unshift(rec); History.save(l.slice(0, 30)); },
  get(id) { return History.all().find((r) => r.id === id) || (cur && cur.id === id ? cur : null); },
  put(rec) { const l = History.all(); const i = l.findIndex((r) => r.id === rec.id); if (i >= 0) { l[i] = rec; History.save(l); } },
  del(id) { History.save(History.all().filter((r) => r.id !== id)); },
};


// ---------------------------------------------------------------- files
const loaded = {};
const loadScript = (src) => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("load " + src)); document.head.appendChild(s); }));
async function pdfText(buf) {
  await loadScript("vendor/pdf.min.js");
  const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  const doc = await lib.getDocument({ data: buf }).promise, out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const items = (await (await doc.getPage(p)).getTextContent()).items.filter((i) => i.str && i.str.trim()), rows = [];
    for (const it of items) { const y = it.transform[5], x = it.transform[4]; let row = rows.find((r) => Math.abs(r.y - y) < 3); if (!row) rows.push((row = { y, parts: [] })); row.parts.push({ x, s: it.str }); }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) { const ar = r.parts.filter((q) => /[؀-ۿ]/.test(q.s)).length > r.parts.length / 2; r.parts.sort((a, b) => (ar ? b.x - a.x : a.x - b.x)); out.push(r.parts.map((q) => q.s).join(" ").replace(/\s+/g, " ").trim()); }
  }
  return { text: out.filter(Boolean).join("\n"), pages: doc.numPages };
}
async function readFile(file) {
  const name = file.name.toLowerCase(), buf = await file.arrayBuffer();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return pdfText(buf);
  if (name.endsWith(".docx")) { await loadScript("vendor/mammoth.browser.min.js"); return { text: (await window.mammoth.extractRawText({ arrayBuffer: buf })).value }; }
  return { text: new TextDecoder().decode(buf) };
}

// ---------------------------------------------------------------- experience (heuristic, labelled as an estimate)
const digits = (s) => s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const AR_NUM = { "سنة": 1, "سنه": 1, "سنتين": 2, "سنتان": 2, "عامين": 2 };
const WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, ten: 10, "ثلاث": 3, "أربع": 4, "اربع": 4, "خمس": 5, "ست": 6, "سبع": 7, "ثمان": 8, "عشر": 10 };
function reqYears(lines) {
  let best = null;
  lines.forEach((raw, i) => {
    const l = digits(raw);
    const m = l.match(/(\d{1,2})\s*\+?\s*(?:[-–—]|to|إلى|الى)?\s*(\d{1,2})?\s*\+?\s*(?:years?|yrs?)\b/i) || l.match(/(\d{1,2})\s*\+?\s*(?:[-–—]|إلى|الى)?\s*(\d{1,2})?\s*(?:سنوات|سنة|سنين|أعوام|اعوام|عام)/)
      || l.match(new RegExp("\\b(" + Object.keys(WORD_NUM).join("|") + ")\\s*\\+?\\s*(?:years?|سنوات|أعوام)", "i"));
    let n = m ? (Number(m[1]) || WORD_NUM[String(m[1]).toLowerCase()] || 0) : 0;
    if (!m) for (const [w, v] of Object.entries(AR_NUM)) if (new RegExp("خبرة[^.\\n]{0,20}" + w + "(?![؀-ۿ])").test(l)) n = v;
    if (n && n < 25 && (!best || n > best.n)) best = { n, line: i };
  });
  const junior = lines.some((l) => /\b(junior|entry[- ]level|fresh|graduate|intern)\b|حديث(?:ي)? (?:ال)?تخرج|مبتدئ|متدرب/i.test(l));
  return best ? { ...best, junior } : { n: null, junior };
}
function cvYears(lines) {
  const now = new Date().getFullYear(), spans = [], used = [];
  let stated = 0;
  lines.forEach((raw, i) => {
    const l = digits(raw);
    const st = l.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i) || l.match(/(\d{1,2})\s*\+?\s*(?:سنوات|سنة|أعوام)\s*(?:من\s*)?(?:ال)?خبرة/) || l.match(/خبرة\s*(\d{1,2})\s*(?:سنوات|سنة|أعوام)/);
    if (st) { stated = Math.max(stated, Number(st[1])); used.push(i); }
    if (/\b(b\.?sc|bachelor|master|m\.?sc|ph\.?d|university|college|degree|diploma|gpa|course|certificat)/i.test(l) || /بكالوريوس|ماجستير|دكتوراه|جامعة|كلية|دبلوم|المعدل|دورة|شهادة/.test(l)) return;
    const MON = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec", END = "present|current|now|today|حاليا|حاليًا|حالياً|الآن|الان|حتى الآن";
    const re = new RegExp(`(?:(${MON})[a-z]*\\.?\\s+)?((?:19|20)\\d{2})\\s*(?:[-–—]|to|until|إلى|الى|حتى)\\s*(?:(${MON})[a-z]*\\.?\\s+)?((?:19|20)\\d{2}|${END})`, "gi");
    const mi = (s) => (s ? MON.split("|").indexOf(s.slice(0, 3).toLowerCase()) : -1);
    let m, hit = false;
    while ((m = re.exec(l))) {
      const m1 = mi(m[1]), m2 = mi(m[3]), open = !/^\d/.test(m[4]);
      const a = +m[2] + (m1 >= 0 ? m1 / 12 : 0);
      const b = open ? now + new Date().getMonth() / 12 : +m[4] + (m2 >= 0 ? (m2 + 1) / 12 : +m[4] === +m[2] && m1 < 0 ? 0.5 : 0);
      if (b > a && b - a < 40) { spans.push([a, b]); hit = true; }
    }
    if (hit) used.push(i);
  });
  spans.sort((x, y) => x[0] - y[0]);
  let total = 0, end = -Infinity;
  for (const [a, b] of spans) { const s = Math.max(a, end); if (b > s) total += b - s; end = Math.max(end, b); }
  const years = Math.max(stated, total >= 1 ? Math.round(total * 2) / 2 : Math.round(total * 10) / 10);
  return { years: years || 0, found: !!(stated || spans.length), lines: [...new Set(used)] };
}

// ---------------------------------------------------------------- assessment
function assess(rec) {
  const rows = rec.order, pct = rec.pct;
  const by = (s) => rows.filter((r) => r.status === s);
  const gapRows = rows.filter((r) => r.status === "missing" || r.status === "unverified");
  const reqGaps = gapRows.filter((r) => r.importance === "required");
  const ex = rec.exp || { req: { n: null }, cv: { years: 0, found: false } };
  const expShort = ex.req.n != null ? Math.max(0, Math.ceil(ex.req.n - ex.cv.years)) : 0;
  let v = pct >= 75 && reqGaps.length === 0 && expShort <= 1 ? "go" : pct >= 50 || reqGaps.length <= 2 ? "prep" : "stretch";
  if (v === "go" && expShort > 1) v = "prep";
  return { v, have: by("have"), partial: by("partial"), gapRows, reqGaps, expShort };
}


function renderSuggestions(rec, A) {
  const L = t(), out = [], plan = rec.plan || [];
  const planFor = (id) => plan.find((p) => p.skill_id === id);
  A.reqGaps.slice(0, 3).forEach((r) => { const [h, b] = L.sg.req(nameOf(r)); const p = planFor(r.skill_id); out.push([h, b, p]); });
  A.partial.slice(0, 2).forEach((r) => { const [h, b] = L.sg.part(nameOf(r), r.cvQuote && r.cvQuote.length < 60 ? r.cvQuote : ""); out.push([h, b, planFor(r.skill_id)]); });
  const unv = A.gapRows.filter((r) => r.status === "unverified" && r.importance !== "required");
  unv.slice(0, 1).forEach((r) => out.push(L.sg.unv(nameOf(r))));
  const onlySkills = A.have.filter((r) => r.cvLine != null && /^\s*(skills|technical skills|المهارات|مهارات)\s*[:：]/i.test(rec.cvLines[r.cvLine] || "")).map(nameOf);
  if (onlySkills.length) out.push(L.sg.skillsLine(listJoin(onlySkills)));
  if (A.expShort > 0 || (rec.exp.req.n != null && !rec.exp.cv.found)) out.push(L.sg.exp());
  const prefMiss = A.gapRows.filter((r) => r.importance === "preferred" && r.status === "missing").map(nameOf);
  if (prefMiss.length) out.push(L.sg.pref(listJoin(prefMiss)));
  const lead = A.have.filter((r) => r.importance === "required").map(nameOf);
  if (lead.length && out.length < 6) out.push(L.sg.lead(listJoin(lead.slice(0, 3))));
  $("#suggList").innerHTML = out.slice(0, 7).map(([h, b, p]) => `<li><b>${esc(h)}</b><span>${esc(b)}${p ? `<br><b style="color:var(--ink2);font-weight:500">→ ${esc(p.project)}</b> <span class="days num">· ${esc(Math.round(Number(p.days) || 0))} ${esc(L.days)}</span>` : ""}</span></li>`).join("");
}
function markLine(text, spans) {
  const lo = text.toLowerCase(), found = [];
  for (const s of spans) { if (!s.q) continue; const i = lo.indexOf(String(s.q).toLowerCase()); if (i >= 0 && !found.some((f) => i < f.b && i + s.q.length > f.a)) found.push({ a: i, b: i + s.q.length, cls: s.cls, idx: s.idx }); }
  found.sort((a, b) => a.a - b.a);
  let out = "", p = 0;
  for (const f of found) { out += esc(text.slice(p, f.a)) + `<mark class="${f.cls}" data-i="${f.idx}">${esc(text.slice(f.a, f.b))}</mark>`; p = f.b; }
  return out + esc(text.slice(p));
}
function renderDocs(rec) {
  const jd = new Map(), cv = new Map();
  rec.order.forEach((r, i) => {
    const q = r.how === "alias" ? r.aliasQ : r.mention;
    (jd.get(r.line) || jd.set(r.line, []).get(r.line)).push({ q, cls: r.status, idx: i });
    if (r.cvLine != null) (cv.get(r.cvLine) || cv.set(r.cvLine, []).get(r.cvLine)).push({ q: r.cvQuote, cls: "ev", idx: i });
  });
  $("#docJd").innerHTML = rec.jdLines.map((l, n) => `<p id="jd-${n}">${markLine(l, jd.get(n) || [])}</p>`).join("");
  $("#docCv").innerHTML = rec.cvLines.map((l, n) => `<p id="cv-${n}">${markLine(l, cv.get(n) || [])}</p>`).join("");
  $$("#evBox mark").forEach((m) => (m.onclick = () => focusRow(+m.dataset.i)));
}

function flash(el) { if (!el) return; el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1600); }

// ---- evaluation
async function runEval(useLLM) {
  if (useLLM && Fajwa.LLM.mode() === "offline") { $("#evalOut").innerHTML = `<p class="err">${esc(t().needAI)}</p>`; return; }
  $$("#sEval .softBtn").forEach((b) => (b.disabled = true));
  const prog = $("#evalProg"), L = t();
  const res = await Fajwa.evaluate(EVAL, useLLM, (k, n) => (prog.textContent = k + " / " + n));
  prog.textContent = "";
  const f = (x) => (x * 100).toFixed(0) + "%";
  const line = (name, a) => `<tr><td>${esc(name)}</td><td class="r num">${a.n}</td><td class="r num">${f(a.p)}</td><td class="r num">${f(a.r)}</td><td class="r num"><b>${f(a.f)}</b></td><td class="r num">${f(a.imp)}</td><td class="r num">${a.rejected}</td></tr>`;
  $("#evalOut").insertAdjacentHTML("afterbegin", `<div class="evalRes"><h2>${esc(useLLM ? L.runLLM : L.runBase)}</h2><div class="scroll"><table class="ev-table"><thead><tr><th>${L.set}</th><th class="r">${L.n}</th><th class="r">${L.P}</th><th class="r">${L.R}</th><th class="r">${L.F}</th><th class="r">${L.imp}</th><th class="r">${L.rej}</th></tr></thead><tbody>${line(L.std, res.standard)}${line(L.hard, res.hard)}${res.real.n ? line(L.real, res.real) : ""}${line(L.all, res.all)}</tbody></table></div></div>`);
  $$("#sEval .softBtn").forEach((b) => (b.disabled = false));
}


// ---------------------------------------------------------------- journey copy (added on top of the shared dictionary)
Object.assign(T.en, {
  h1: "Cross the gap to your next job", h1p: "Paste a job posting, add your resume, and watch the bridge between them build itself, plank by plank.", startBtn: "Start the journey",
  nJob: "The job", nCv: "Your resume", nBridge: "The bridge", nRes: "Your result",
  jdT: "Paste the job posting", jdP: "Responsibilities, requirements and nice-to-haves. Fajwa reads every line.",
  cvT: "Add your resume", cvP: "It stays in your browser. Only the text is read.",
  nextBtn: "Next", jdNo: "Nothing pasted yet", jdYes: (n) => `${n} lines read`, cvNo: "No resume yet", cvYes: "Resume ready",
  runT: "Build the bridge", runP: "Fajwa matches each requirement to proof in your resume. Every plank is one skill.", reqJd: "Job posting", reqCv: "Resume",
  runningT: "Building your bridge", doneT: "Your bridge is built", doneP: (h, m) => `${h} planks hold, ${m} are missing.`, seeRes: "See your result",
  resT: "Here is your result", buildT: "Placing the planks", buildP: "Each plank is one skill from the posting.", rerun: "Analyze again", changedNote: "You changed the inputs. Analyze again to rebuild the bridge.", pkHave: "In your resume: plank holds", pkPart: "Weak proof: plank cracks", pkMiss: "Not in your resume: plank falls", lgHave: "Holds", lgPart: "Cracked", lgMiss: "Fell", replay: "Watch again", emptyT: "No result yet", emptyP2: "Start from the job island and cross the bridge.", goJob: "Go to the job",
});
Object.assign(T.ar, {
  h1: "اعبر الفجوة إلى وظيفتك القادمة", h1p: "الصق إعلان الوظيفة وأضف سيرتك، وشاهد الجسر بينهما يُبنى لوحًا لوحًا.", startBtn: "ابدأ الرحلة",
  nJob: "الوظيفة", nCv: "سيرتك", nBridge: "الجسر", nRes: "النتيجة",
  jdT: "الصق إعلان الوظيفة", jdP: "المهام والمتطلبات والمهارات المفضلة. فجوة تقرأ كل سطر.",
  cvT: "أضف سيرتك الذاتية", cvP: "تبقى في متصفحك، ويُقرأ النص فقط.",
  nextBtn: "التالي", jdNo: "لم تلصق شيئًا بعد", jdYes: (n) => `قُرئ ${n} سطرًا`, cvNo: "لا توجد سيرة بعد", cvYes: "السيرة جاهزة",
  runT: "ابنِ الجسر", runP: "تطابق فجوة كل متطلب مع دليل من سيرتك. كل لوح في الجسر مهارة واحدة.", reqJd: "الإعلان", reqCv: "السيرة",
  runningT: "نبني جسرك", doneT: "اكتمل جسرك", doneP: (h, m) => `${h} ألواح ثابتة، و${m} ناقصة.`, seeRes: "اعرض نتيجتك",
  resT: "إليك نتيجتك", buildT: "نركّب الألواح", buildP: "كل لوح مهارة واحدة من الإعلان.", rerun: "حلّل من جديد", changedNote: "غيّرت المدخلات. حلّل من جديد عشان يتبنى الجسر من الأول.", pkHave: "موجودة في سيرتك: اللوح ثابت", pkPart: "دليلها ضعيف: اللوح متشقق", pkMiss: "غير موجودة في سيرتك: اللوح سقط", lgHave: "ثابتة", lgPart: "متشققة", lgMiss: "سقطت", replay: "شاهد البناء مرة ثانية", emptyT: "لا توجد نتيجة بعد", emptyP2: "ابدأ من جزيرة الوظيفة واعبر الجسر.", goJob: "اذهب إلى الوظيفة",
});

// ---------------------------------------------------------------- resume state
// any edit after a finished analysis means the bridge no longer matches the inputs: offer a fresh run
let changed = false;
function inputsChanged() { if (runState === "done" || runState === "building") { if (runState === "building") { stopBuild(); if (cur) drawBridge(cur); } runState = "idle"; changed = true; } if (runState === "idle") renderRun(); }
let cvText = "", sampleUsed = false, runState = "idle";
const cvState = { name: "", ext: "", size: 0, pages: 0 };
const cvErr = (m) => { $("#cvErr").textContent = m || ""; };
async function takeCv(file) {
  if (!file) return;
  cvErr(t().reading);
  try {
    const r = await readFile(file), txt = r.text.split(/\n/).map((s) => s.trim()).filter(Boolean).join("\n");
    if (!txt) { cvErr(t().scanned); return; }
    Object.assign(cvState, { name: file.name, ext: file.name.split(".").pop(), size: file.size, pages: r.pages || 0 });
    cvText = txt; sampleUsed = false; cvErr(""); renderCv(); inputsChanged();
  } catch { cvErr(t().fileErr); }
  $("#cvFile").value = "";
}

// ---------------------------------------------------------------- the camera (pure CSS transform over the photo)
const IMG = { w: 1672, h: 941 };
// each stop: which image point (fractions) is placed where on screen (fractions), and how close the camera is
const STOPS = {
  wide: [
    { p: [0.5, 0.47], at: [0.5, 0.5], z: 1 },      // intro
    { p: [0.2, 0.37], at: [0.3, 0.46], z: 1.55 },  // job island, card on the right
    { p: [0.84, 0.44], at: [0.7, 0.46], z: 1.55 }, // your island, card on the left
    { p: [0.52, 0.5], at: [0.5, 0.4], z: 1.38 },   // the bridge
    { p: [0.52, 0.46], at: [0.5, 0.3], z: 1.05 },  // pull back for the result
  ],
  tall: [
    { p: [0.52, 0.47], at: [0.5, 0.42], z: 1 },
    { p: [0.2, 0.37], at: [0.5, 0.3], z: 1.15 },
    { p: [0.84, 0.44], at: [0.5, 0.3], z: 1.15 },
    { p: [0.52, 0.5], at: [0.5, 0.3], z: 1.05 },
    { p: [0.52, 0.47], at: [0.5, 0.22], z: 1 },
  ],
};
const cam = { x: 0, y: 0, z: 1, ready: false };
let follow = null;
let VW = innerWidth, VH = innerHeight, BW = 0, BH = 0;
function sizeBox() {
  VW = innerWidth; VH = innerHeight;
  const s = Math.max(VW / IMG.w, VH / IMG.h); BW = IMG.w * s; BH = IMG.h * s;
  const b = $("#box"); b.style.width = BW + "px"; b.style.height = BH + "px";
  const c = $("#motes"); c.width = VW * Math.min(devicePixelRatio, 2); c.height = VH * Math.min(devicePixelRatio, 2);
}
const ease = (k) => k * k * (3 - 2 * k);
function target() {
  const list = VW / VH < 0.9 ? STOPS.tall : STOPS.wide;
  const f = Math.max(0, Math.min(list.length - 1, scrollY / VH)), i = Math.min(list.length - 2, Math.floor(f)), k = ease(f - i);
  const A = list[i], B = list[i + 1], mix = (a, b) => a + (b - a) * k;
  let z = mix(A.z, B.z), px = mix(A.p[0], B.p[0]), py = mix(A.p[1], B.p[1]);
  if (follow && list === STOPS.tall && Math.abs(f - 3) < 0.5) { px = follow[0]; py = follow[1]; }
  const ax = mix(A.at[0], B.at[0]), ay = mix(A.at[1], B.at[1]);
  let x = ax * VW - px * BW * z, y = ay * VH - py * BH * z;
  x = Math.min(0, Math.max(VW - BW * z, x)); y = Math.min(0, Math.max(VH - BH * z, y)); // never show an edge
  return { x, y, z, f };
}
let lastF = -1;
function frame() {
  const g = target(), k = reduceMotion || !cam.ready ? 1 : 0.09;
  cam.x += (g.x - cam.x) * k; cam.y += (g.y - cam.y) * k; cam.z += (g.z - cam.z) * k; cam.ready = true;
  const b = $("#box");
  cam.x = Math.min(0, Math.max(VW - BW * cam.z, cam.x)); cam.y = Math.min(0, Math.max(VH - BH * cam.z, cam.y));
  b.style.transform = `translate3d(${cam.x.toFixed(2)}px,${cam.y.toFixed(2)}px,0) scale(${cam.z.toFixed(4)})`;
  b.style.setProperty("--inv", (1 / cam.z).toFixed(4));
  if (Math.abs(g.f - lastF) > 0.002) { lastF = g.f; progress(g.f); }
  motes();
  requestAnimationFrame(frame);
}
function progress(f) {
  const i = Math.round(f);
  $$("#prog a").forEach((a, n) => { a.firstChild.style.transform = `scaleY(${Math.max(0, Math.min(1, f - n + 0.5))})`; });
  $$("nav.steps a").forEach((a) => a.classList.toggle("on", +a.dataset.go === i));
  document.body.classList.toggle("atRes", f > 3.45);
  $$(".gl .dot").forEach((d, n) => (d.style.top = ((f / 4) * 100 + n * 7) % 100 + "%"));
}
const goTo = (i) => scrollTo({ top: i * VH, behavior: reduceMotion ? "auto" : "smooth" });

// light dust over the dusk; a few dozen points on a 2D canvas, nothing to load
const M = [];
function motes() {
  if (reduceMotion) return;
  const c = $("#motes"), x = c.getContext("2d"), w = c.width, h = c.height;
  if (!M.length) for (let i = 0; i < 46; i++) M.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.00008 + Math.random() * 0.00025, a: Math.random() * 6.28 });
  x.clearRect(0, 0, w, h);
  for (const m of M) {
    m.y -= m.v; m.a += 0.01; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
    const px = (m.x + Math.sin(m.a) * 0.004) * w, py = (m.y - (scrollY / VH) * 0.03 * m.r) * h % h;
    x.globalAlpha = 0.25 + 0.35 * Math.sin(m.a * 0.7) ** 2; x.fillStyle = m.r > 1.8 ? "#ffd7a1" : "#ffffff";
    x.beginPath(); x.arc(px, py < 0 ? py + h : py, m.r * (w / VW), 0, 6.283); x.fill();
  }
}

// ---------------------------------------------------------------- the bridge overlay (image space)
const DECK = { p0: [548, 428], c: [872, 560], p2: [1198, 452] };
const bez = (u) => { const v = 1 - u, a = DECK.p0, c = DECK.c, b = DECK.p2; return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]; };
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
const deckPath = (a, b, dy) => { const pts = []; for (let k = 0; k <= 8; k++) { const [x, y] = bez(a + ((b - a) * k) / 8); pts.push(`${x.toFixed(1)},${(y + dy).toFixed(1)}`); } return "M" + pts.join(" L"); };
function ghostBridge(running) {
  const g = $("#ovBridge"), hg = $("#ovHang"); g.textContent = ""; hg.textContent = ""; $("#ov").classList.remove("planksIn");
  const n = 12;
  for (let k = 0; k < n; k++) {
    const a = 0.035 + (k / n) * 0.93 + 0.006, b = 0.035 + ((k + 1) / n) * 0.93 - 0.006;
    const p = svgEl("path", { d: deckPath(a, b, -6), stroke: "rgba(255,255,255,.55)", "stroke-width": 3, fill: "none", "stroke-linecap": "round", "stroke-dasharray": "2 7" }, g);
    if (running && !reduceMotion) p.innerHTML = `<animate attributeName="stroke" values="rgba(255,255,255,.35);#e4dbff;rgba(255,255,255,.35)" dur="1.4s" begin="${(k * 0.11).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="stroke-width" values="3;7;3" dur="1.4s" begin="${(k * 0.11).toFixed(2)}s" repeatCount="indefinite"/>`;
  }
  $("#gapPill").hidden = true;
}
// Each skill is one plank. Planks are placed one after another in posting order:
// have → lands solid and glows; partial → lands with a crack; missing → lands, shakes, falls, leaves an outlined hole.
const STEP = 0.34; // seconds between planks
let buildTimers = [], building = null;
const plankPoly = (a, b, dy, th) => { const top = [], bot = []; for (let k = 0; k <= 6; k++) { const [x, y] = bez(a + ((b - a) * k) / 6); top.push([x, y + dy - th / 2]); bot.push([x, y + dy + th / 2]); } return top.concat(bot.reverse()).map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" "); };
function bridgeSegs(rec) {
  const rows = rec.order, tot = rows.reduce((a, r) => a + (r.importance === "required" ? 1.25 : 1), 0) || 1, gapT = 0.007;
  let u = 0.035;
  return rows.map((r, i) => { const w = (0.93 * (r.importance === "required" ? 1.25 : 1)) / tot; const s = { r, i, a: u + gapT, b: u + w - gapT }; u += w; return s; });
}
const isMiss = (st) => st === "missing" || st === "unverified";
function stopBuild() { buildTimers.forEach(clearTimeout); buildTimers = []; building = null; follow = null; }
function drawBridge(rec, animate) {
  stopBuild();
  if (!rec) { ghostBridge(runState === "running"); return; }
  const g = $("#ovBridge"), hg = $("#ovHang"); g.textContent = ""; hg.textContent = "";
  const segs = bridgeSegs(rec), anim = animate && !reduceMotion, L = t();
  // empty slots first: a faint outline shows where every plank will go
  segs.forEach((s) => { s.slot = svgEl("polygon", { points: plankPoly(s.a, s.b, -6, 13), fill: "rgba(255,255,255,.06)", stroke: "rgba(255,255,255,.4)", "stroke-width": 1.2, "stroke-dasharray": "3 4", "stroke-linejoin": "round" }, g); });
  segs.forEach((s) => {
    const st = s.r.status, nm = nameOf(s.r);
    const wrap = svgEl("g", { class: "pk", "data-i": s.i, style: "transform-box:fill-box;transform-origin:50% 50%" }, g);
    svgEl("title", {}, wrap).textContent = nm + " · " + L[st];
    const pts = plankPoly(s.a, s.b, -6, 13);
    if (st === "have") svgEl("polygon", { points: pts, fill: "url(#pkHave)", stroke: "#f1ecff", "stroke-width": 1.6, "stroke-linejoin": "round", filter: "url(#glow)" }, wrap);
    else if (st === "partial") {
      svgEl("polygon", { points: pts, fill: "url(#pkPart)", stroke: "#ffffff", "stroke-width": 1.4, "stroke-linejoin": "round", opacity: 0.95 }, wrap);
      const [cx, cy] = bez((s.a + s.b) / 2); svgEl("polyline", { points: `${cx - 4},${cy - 12.5} ${cx + 2},${cy - 7} ${cx - 2},${cy - 4} ${cx + 3},${cy + 0.5}`, fill: "none", stroke: "#4b35a8", "stroke-width": 1.6, "stroke-linecap": "round" }, wrap);
    } else svgEl("polygon", { points: pts, fill: "#ffb04d", stroke: "#fff3e0", "stroke-width": 1.4, "stroke-linejoin": "round" }, wrap);
    s.el = wrap; wrap.onclick = () => openDetails(s.i);
    if (isMiss(st)) { s.slot.setAttribute("stroke", "#ffb04d"); s.slot.setAttribute("stroke-width", 2.8); s.slot.setAttribute("fill", "rgba(255,176,77,.32)"); s.slot.setAttribute("stroke-dasharray", "5 3"); s.slot.setAttribute("filter", "url(#glow)"); s.slot.style.opacity = anim ? 0 : 1; s.slot.style.transition = "opacity .4s"; s.slot.style.cursor = "pointer"; s.slot.onclick = () => openDetails(s.i); }
    if (anim) wrap.style.opacity = 0;
    if (!anim && isMiss(st)) wrap.style.display = "none"; // already fallen
  });
  // labels for the most important missing skills hang under their holes
  const hang = segs.filter((s) => isMiss(s.r.status)).sort((a, b) => (a.r.importance === b.r.importance ? 0 : a.r.importance === "required" ? -1 : 1)).slice(0, 5).sort((a, b) => a.a - b.a);
  const lanes = [];
  hang.forEach((s) => {
    const nm = nameOf(s.r), [x, y] = bez((s.a + s.b) / 2), w = Math.min(138, 32 + nm.length * 7.6), h = 42;
    let lane = 0; while (lanes[lane] != null && lanes[lane] > x - w / 2 - 10) lane++; if (lane > 1) return; lanes[lane] = x + w / 2;
    const drop = 54 + lane * 52;
    const gr = svgEl("g", { class: "hang", tabindex: 0, role: "button", "aria-label": nm }, hg);
    svgEl("line", { x1: x, y1: y + 1, x2: x, y2: y + drop, stroke: "rgba(255,255,255,.8)", "stroke-width": 1.4, "stroke-dasharray": "3 3" }, gr);
    svgEl("rect", { x: x - w / 2, y: y + drop, width: w, height: h, rx: 12, fill: "rgba(255,255,255,.92)", filter: "url(#soft)" }, gr);
    svgEl("circle", { cx: x - w / 2 + 14, cy: y + drop + h / 2, r: 4, fill: s.r.importance === "required" ? "#f08a12" : "#f6b35f" }, gr);
    const tx = svgEl("text", { x: x + 9, y: y + drop + h / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 600, fill: "#241a52", direction: /[؀-ۿ]/.test(nm) ? "rtl" : "ltr" }, gr);
    tx.textContent = nm.length > 15 ? nm.slice(0, 14) + "…" : nm;
    gr.onclick = () => openDetails(s.i); gr.onkeydown = (e) => { if (e.key === "Enter") openDetails(s.i); };
    s.hang = gr; if (anim) gr.style.opacity = 0;
  });
  $("#gapNum").textContent = Math.max(0, 100 - rec.pct) + "%";
  if (!anim) { $("#gapPill").hidden = false; return; }
  $("#gapPill").hidden = true;
  // the build: one plank every STEP seconds, the card narrates it
  building = { n: segs.length, k: 0, have: 0, part: 0, miss: 0, last: null };
  const later = (ms, f) => buildTimers.push(setTimeout(f, ms));
  segs.forEach((s, k) => {
    const t0 = k * STEP * 1000;
    later(t0, () => {
      const [cx, cy] = bez((s.a + s.b) / 2); follow = [cx / IMG.w, cy / IMG.h];
      s.el.style.opacity = 1;
      s.el.animate([{ transform: "translateY(-80px)", opacity: 0 }, { transform: "translateY(5px)", opacity: 1, offset: 0.72 }, { transform: "translateY(0)", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.3,.8,.4,1)" });
    });
    later(t0 + 480, () => {
      const st = s.r.status;
      building.k = k + 1; building.last = s.r;
      if (st === "have") { building.have++; s.el.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.8)" }, { filter: "brightness(1)" }], { duration: 420 }); }
      else if (st === "partial") { building.part++; s.el.animate([{ transform: "rotate(0)" }, { transform: "rotate(-3deg)" }, { transform: "rotate(0)" }], { duration: 300 }); }
      else {
        building.miss++;
        s.el.animate([{ transform: "rotate(0)" }, { transform: "rotate(-6deg)" }, { transform: "rotate(5deg)" }, { transform: "rotate(-3deg)" }, { transform: "rotate(0)" }], { duration: 320 });
        later(320, () => {
          const f = s.el.animate([{ transform: "translateY(0) rotate(0)", opacity: 1 }, { transform: "translateY(260px) rotate(34deg)", opacity: 0 }], { duration: 850, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
          s.slot.style.opacity = 1;
          f.onfinish = () => { s.el.style.display = "none"; if (s.hang) { s.hang.style.transition = "opacity .5s"; s.hang.style.opacity = 1; } };
        });
      }
      renderTick();
    });
  });
  const end = segs.length * STEP * 1000 + 1500;
  later(end, () => { building = null; follow = null; $("#gapPill").hidden = false; runState = "done"; renderRun(); renderResult(); later(1800, () => { if (cur === rec && Math.round(scrollY / VH) === 3) goTo(4); }); });
}
function renderTick() {
  const el = $("#tick"), L = t(); if (!el || !building) return;
  const r = building.last, st = r ? r.status : null;
  el.innerHTML = r ? `<span class="tk ${isMiss(st) ? "miss" : st}"></span><b>${esc(nameOf(r))}</b><em>${esc(st === "have" ? L.pkHave : st === "partial" ? L.pkPart : L.pkMiss)}</em><small class="num">${building.k} / ${building.n}</small>` : "";
  $("#lgHave").textContent = building.have; $("#lgPart").textContent = building.part; $("#lgMiss").textContent = building.miss;
  const bar = $("#tickBar"); if (bar) bar.style.width = (building.k / building.n) * 100 + "%";
}
function legendHtml(h, p, m) {
  const L = t();
  return `<div class="lg"><span><i class="tk have"></i>${esc(L.lgHave)} <b class="num" id="lgHave">${h}</b></span><span><i class="tk partial"></i>${esc(L.lgPart)} <b class="num" id="lgPart">${p}</b></span><span><i class="tk miss"></i>${esc(L.lgMiss)} <b class="num" id="lgMiss">${m}</b></span></div>`;
}

// ---------------------------------------------------------------- stop 1 and 2: inputs
const ICON = {
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  up: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
  arr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m0 0 6-6m-6 6 6 6"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1c.9 6.4 4.6 10.1 11 11-6.4.9-10.1 4.6-11 11-.9-6.4-4.6-10.1-11-11C7.4 11.1 11.1 7.4 12 1z"/></svg>',
};
function renderJdOk() {
  const v = $("#jd").value.trim(), n = v ? v.split(/\n/).filter((s) => s.trim()).length : 0, el = $("#jdOk");
  el.textContent = n ? t().jdYes(n) : t().jdNo; el.classList.toggle("no", !n);
  $("#sampleNote").hidden = !sampleUsed;
}
function renderCv() {
  const L = t(), slot = $("#cvSlot");
  if (cvText) {
    slot.innerHTML = `<div class="file"><div class="fileTop"><span class="doc">${esc((cvState.ext || "txt").toUpperCase())}</span><div class="meta"><b>${esc(cvState.name || "—")}</b><span class="num">${esc(L.lines(cvText.split("\n").length, cvText.split(/\s+/).filter(Boolean).length))}</span></div><button class="mini" id="cvReplace">${esc(L.replace)}</button><button class="mini" id="cvRemove">${esc(L.remove)}</button></div><div class="preview">${esc(cvText)}</div></div>`;
    $("#cvReplace").onclick = () => $("#cvFile").click();
    $("#cvRemove").onclick = () => { cvText = ""; sampleUsed = false; Object.assign(cvState, { name: "", ext: "", size: 0, pages: 0 }); renderCv(); renderJdOk(); inputsChanged(); };
  } else {
    slot.innerHTML = `<label class="drop" id="cvDrop"><div><div class="ic">${ICON.up}</div><b>${esc(L.dropB)}</b><span>${esc(L.dropS)}</span></div></label>`;
    const d = $("#cvDrop"); d.onclick = (e) => { e.preventDefault(); $("#cvFile").click(); };
    d.addEventListener("dragover", (e) => { e.preventDefault(); d.classList.add("over"); });
    d.addEventListener("dragleave", () => d.classList.remove("over"));
    d.addEventListener("drop", (e) => { e.preventDefault(); d.classList.remove("over"); takeCv(e.dataTransfer.files[0]); });
  }
  const ok = $("#cvOk"); ok.textContent = cvText ? L.cvYes : L.cvNo; ok.classList.toggle("no", !cvText);
}
function loadSample(k) {
  $("#jd").value = SAMPLES[k].jd; cvText = SAMPLES[k].cv;
  Object.assign(cvState, { name: "hamoud-alyami-cv.pdf", ext: "pdf", size: 0, pages: 1 }); sampleUsed = true;
  renderJdOk(); renderCv(); inputsChanged();
}

// ---------------------------------------------------------------- stop 3: the bridge
const ORDER = ["retrieve", "extract", "verify", "match", "score"];
function renderRun() {
  const L = t(), c = $("#runCard"), hasJ = !!$("#jd").value.trim(), hasC = !!cvText;
  if (runState === "running") { c.innerHTML = `<h2>${esc(L.runningT)}</h2><ol class="stepsL" id="stepsL"></ol>`; renderSteps(); return; }
  if (runState === "building" && cur) {
    c.innerHTML = `<h2>${esc(L.buildT)}</h2><p>${esc(L.buildP)}</p><div class="tick" id="tick"></div><div class="tickTrack"><i id="tickBar"></i></div>${legendHtml(0, 0, 0)}`;
    renderTick(); return;
  }
  if (runState === "done" && cur) {
    const A = assess(cur);
    c.innerHTML = `<h2>${esc(L.doneT)}</h2>${legendHtml(A.have.length, A.partial.length, A.gapRows.length)}<div class="doneBtns"><button class="go" id="seeRes"><span>${esc(L.seeRes)}</span>${ICON.arr.replace("<svg", '<svg style="transform:rotate(-90deg)"')}</button><button class="replay" id="replay">${esc(L.replay)}</button></div><p class="err">${esc(cur.note === "limited" ? L.limited : "")}</p>`;
    $("#seeRes").onclick = () => goTo(4);
    $("#replay").onclick = () => { runState = "building"; renderRun(); drawBridge(cur, true); };
    return;
  }
  c.innerHTML = `<h2>${esc(L.runT)}</h2><p>${esc(L.runP)}</p><div class="req"><span class="${hasJ ? "y" : ""}">${esc(L.reqJd)}</span><span class="${hasC ? "y" : ""}">${esc(L.reqCv)}</span></div><button class="go" id="runBtn">${ICON.bolt}<span>${esc(changed ? L.rerun : L.run)}</span></button><p class="err" id="err">${esc(changed && cur ? L.changedNote : "")}</p>`;
  $("#runBtn").onclick = run;
}
function renderSteps() {
  const el = $("#stepsL"); if (!el) return;
  el.innerHTML = ORDER.map((k, i) => {
    const s = stageInfo[k], state = !s ? "wait" : s.running ? "run" : s.skipped ? "skip" : "done";
    const prev = i === 0 || (stageInfo[ORDER[i - 1]] && !stageInfo[ORDER[i - 1]].running);
    const st = state === "wait" && prev && busy ? "run" : state;
    return `<li data-s="${st}"><span class="d num">${st === "done" ? "✓" : ""}</span>${esc(t().stages[i])}<small>${esc(s && !s.running ? t().st[k](s) : "")}</small></li>`;
  }).join("");
}
const onStep = (k, info) => { stageInfo[k] = info; renderSteps(); };
async function analyze(jd, cv, useLLM) {
  const ex = await Fajwa.extract(jd, useLLM, onStep);
  const ev = await Fajwa.evidence(cv, ex.reqs, lang, useLLM, onStep);
  const order = ev.rows.slice().sort((a, b) => a.line - b.line).map((r) => ({ skill_id: r.skill_id, name: nameOf(r), open: !!(Fajwa.byId(r.skill_id) || {}).open, cat: (Fajwa.byId(r.skill_id) || {}).cat || "", status: r.status, importance: r.importance, line: r.line, quote: r.quote, mention: r.mention, how: r.how, cvLine: r.cvLine, cvQuote: r.cvQuote, why: r.why, aliasQ: r.how === "alias" ? ((Fajwa.byId(r.skill_id) || { aliases: [] }).aliases.concat(nameOf(r)).find((a) => (ex.lines[r.line] || "").toLowerCase().includes(String(a).toLowerCase())) || "") : "" }));
  const pct = Fajwa.score(order); onStep("score", { pct });
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), lang, mode: ex.mode === "offline" ? "offline" : Fajwa.LLM.mode(), title: (ex.lines.find(Boolean) || "—").slice(0, 90), cvName: cvState.name, pct, order, audit: ex.mode === "offline" ? null : ex.audit, jdLines: ex.lines, cvLines: ev.lines, exp: { req: reqYears(ex.lines), cv: cvYears(ev.lines) }, plan: null, note: "" };
}
async function run() {
  const jd = $("#jd").value.trim(), cv = cvText.trim();
  if (!jd || !cv) { $("#err").textContent = t().needBoth; if (!jd) setTimeout(() => goTo(1), 900); else if (!cv) setTimeout(() => goTo(2), 900); return; }
  changed = false; busy = true; stageInfo = {}; runState = "running"; cur = null; renderRun(); drawBridge(null); renderResult();
  let rec = null, errMsg = "";
  try { rec = await analyze(jd, cv, true); }
  catch (e) {
    if (e.code === "rate_limited") { stageInfo = {}; renderSteps(); try { rec = await analyze(jd, cv, false); rec.note = "limited"; } catch (e2) { errMsg = String(e2.message || e2); } renderMode(); }
    else errMsg = String(e.message || e);
  }
  busy = false;
  if (!rec) { runState = "idle"; renderRun(); drawBridge(null); $("#err").textContent = errMsg; return; }
  History.add(rec); cur = rec; runState = reduceMotion ? "done" : "building";
  history.replaceState(null, "", "#/r/" + rec.id);
  renderRun(); drawBridge(rec, true); renderResult();
  if (reduceMotion) setTimeout(() => { if (cur === rec && Math.round(scrollY / VH) === 3) goTo(4); }, 2400);
}

// ---------------------------------------------------------------- stop 4: the result
function weights(rows) { const w = (pred) => rows.filter(pred).reduce((a, r) => a + (r.importance === "required" ? 2 : 1), 0); const tot = w(() => true) || 1; return { have: w((r) => r.status === "have") / tot, part: w((r) => r.status === "partial") / tot, miss: w((r) => r.status === "missing" || r.status === "unverified") / tot }; }
const mono = (n) => { const w = String(n).replace(/[^\p{L}\p{N} +#.]/gu, " ").split(/\s+/).filter(Boolean); return w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : (w[0] || "?").slice(0, 2).replace(/^./, (c) => c.toUpperCase()); };
const monoBg = { have: "linear-gradient(135deg,#8e74ff,#5a38d6)", partial: "linear-gradient(135deg,#c9bbff,#9b84ff)", missing: "linear-gradient(135deg,#ffbf6b,#f08a12)", unverified: "linear-gradient(135deg,#ffd29a,#f6a540)" };
function countUp(el, to) {
  if (reduceMotion) { el.textContent = to; return; }
  const t0 = performance.now(); const f = (now) => { const k = Math.min(1, (now - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
let shownId = null;
function renderResult() {
  const L = t(), slot = $("#resSlot");
  if (!cur) {
    slot.innerHTML = `<div class="emptyRes">${runState === "running" ? `<h2>${esc(L.runningT)}</h2>` : `<h2>${esc(L.emptyT)}</h2><p>${esc(L.emptyP2)}</p><button class="down" id="goJob"><span>${esc(L.goJob)}</span></button>`}</div>`;
    const g = $("#goJob"); if (g) g.onclick = () => goTo(1); shownId = null; return;
  }
  const A = assess(cur), W = weights(cur.order), haveP = Math.round((W.have + W.part / 2) * 100), missP = 100 - haveP, C = 2 * Math.PI * 46, RC = 2 * Math.PI * 40;
  const req = cur.order.filter((r) => r.importance === "required"), pool = (req.length >= 4 ? req : cur.order).slice(), rank = { missing: 0, unverified: 1, partial: 2, have: 3 };
  const top = pool.sort((a, b) => rank[a.status] - rank[b.status]).slice(0, 4);
  slot.innerHTML = `<div class="resTop"><div class="resTitle"><h2>${esc(L.resT)}</h2><p>${esc(cur.title)}</p></div>
    <div class="scoreCard glass"><div class="ring"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="40"/><circle class="fg" id="ringFg" cx="50" cy="50" r="40" stroke-dasharray="${RC}" stroke-dashoffset="${RC}"/></svg><b><span id="ringNum">0</span><small>%</small></b></div><div><h3>${esc(L.fitT)}</h3><p>${esc(L.fitV[A.v])}</p></div></div></div>
    <div class="dock">
      <div class="card glass"><h3>${ICON.info}${esc(L.c1Res)}</h3><div class="gapBody"><div class="donut"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="46" stroke="rgba(107,76,230,.13)"/><circle cx="55" cy="55" r="46" stroke="url(#rg)" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - missP / 100)}"/></svg><b class="num">${missP}%</b></div>
        <div class="legend"><div><i style="background:var(--vio)"></i>${esc(L.haveL)}<b class="num">${haveP}%</b></div><div><i style="background:var(--amb)"></i>${esc(L.missL)}<b class="num">${missP}%</b></div></div></div></div>
      <div class="card glass"><h3>${ICON.star}${esc(L.c2Res)}<span class="x num">${cur.order.length}</span></h3><div class="tiles">${top.map((r) => `<button class="tile" data-i="${cur.order.indexOf(r)}" title="${esc(nameOf(r) + " · " + L[r.status])}"><i class="st" style="background:${r.status === "have" ? "var(--vio)" : r.status === "partial" ? "var(--lil)" : "var(--amb)"}"></i><span class="mono" style="background:${monoBg[r.status]}">${esc(mono(nameOf(r)))}</span><span>${esc(nameOf(r))}</span></button>`).join("")}</div></div>
      <div class="card cta"><h3>${esc(L.c3Res)}</h3><p>${esc(L.vP[A.v])}</p><button class="btnW" id="exploreBtn">${ICON.arr}${esc(L.explore)}</button><button class="linkW" id="againBtn">${esc(L.again)}</button></div>
    </div>`;
  $$(".tile", slot).forEach((b) => (b.onclick = () => openDetails(+b.dataset.i)));
  $("#exploreBtn").onclick = () => (location.hash = "#/r/" + cur.id + "/more");
  $("#againBtn").onclick = newAnalysis;
  const fill = () => { $("#ringFg").style.strokeDashoffset = RC * (1 - cur.pct / 100); countUp($("#ringNum"), cur.pct); };
  if (shownId === cur.id) { $("#ringFg").style.transition = "none"; $("#ringFg").style.strokeDashoffset = RC * (1 - cur.pct / 100); $("#ringNum").textContent = cur.pct; }
  else { shownId = null; ringWait = fill; checkRing(); }
}
let ringWait = null;
function checkRing() { if (ringWait && scrollY / VH > 3.5) { const f = ringWait; ringWait = null; shownId = cur && cur.id; requestAnimationFrame(f); } }
function newAnalysis() {
  stopBuild(); changed = false; cur = null; runState = "idle"; $("#jd").value = ""; cvText = ""; sampleUsed = false; Object.assign(cvState, { name: "", ext: "", size: 0, pages: 0 });
  history.replaceState(null, "", "#/new"); renderJdOk(); renderCv(); renderRun(); drawBridge(null); renderResult(); goTo(1);
}

// ---------------------------------------------------------------- details sheet
function pill(kind, txt) { return `<span class="pl ${kind}">${esc(txt)}</span>`; }
function renderDetails(rec) {
  const L = t(), A = assess(rec), rows = rec.order;
  const modeTxt = rec.mode === "claude" ? L.modeClaude : rec.mode === "proxy" ? L.modeProxy : rec.mode === "gemini" ? L.modeGemini : L.modeOff;
  $("#resMeta").textContent = [fmtDate(rec.ts), rec.cvName, modeTxt, rec.pct + "%"].filter(Boolean).join(" · ");
  $("#resErr").textContent = rec.note === "limited" ? L.limited : rec.mode === "offline" ? L.offNote : "";
  const col = (k, list) => `<div class="col" data-k="${k}"><h4>${esc(L[k])}<span class="num">${list.length}</span></h4><ul class="sk">${list.length ? list.map((r) => `<li data-i="${rows.indexOf(r)}" tabindex="0"><b>${esc(nameOf(r))}</b>${pill(r.importance === "required" ? "req" : "pref", L[r.importance])}</li>`).join("") : `<li class="none">${esc(L.noneHere)}</li>`}</ul></div>`;
  $("#skillCols").innerHTML = col("have", A.have) + col("partial", A.partial) + col("missing", A.gapRows);
  $$("#skillCols li[data-i]").forEach((li) => { li.onclick = () => focusRow(+li.dataset.i); li.onkeydown = (e) => { if (e.key === "Enter") focusRow(+li.dataset.i); }; });
  const ex = rec.exp, req = ex.req, cvY = ex.cv, maxY = Math.max(req.n || 0, cvY.years || 0, 1), short = req.n != null && cvY.years < req.n;
  const reqTxt = req.n != null ? L.yrs(req.n) + (req.n ? "+" : "") : req.junior ? L.exJunior : L.exNone;
  const verdictTxt = req.n == null ? L.exNoReq : !cvY.found ? L.exNoCv : short ? L.exShort(Math.ceil(req.n - cvY.years)) : L.exOk;
  const quotes = [...(req.n != null ? [[L.exFrom, rec.jdLines[req.line]]] : []), ...cvY.lines.slice(0, 3).map((i) => [L.exFromCv, rec.cvLines[i]])];
  $("#expBox").innerHTML = `<div class="expBars"><div><div class="lbl"><span>${esc(L.exReq)}</span><b class="num">${esc(reqTxt)}</b></div><div class="track"><i style="width:${req.n != null ? (req.n / maxY) * 100 : 0}%"></i></div></div><div><div class="lbl"><span>${esc(L.exYou)}</span><b class="num">${esc(cvY.found ? L.yrs(cvY.years) : L.exNone)}</b></div><div class="track you ${short ? "short" : ""}"><i style="width:${(cvY.years / maxY) * 100}%"></i></div></div></div><p class="small" style="margin-top:10px">${esc(verdictTxt)}</p>${quotes.length ? `<ul class="quoteList">${quotes.map(([s, q]) => `<li><span class="small">${esc(s)}</span><br>${esc(q)}</li>`).join("")}</ul>` : ""}<p class="small" style="margin-top:8px">${esc(L.exNote)}</p>`;
  const gaps = A.gapRows.slice().sort((a, b) => (a.importance === b.importance ? 0 : a.importance === "required" ? -1 : 1));
  $("#missList").innerHTML = gaps.length ? gaps.map((r) => `<li><div><b>${esc(nameOf(r))}</b>&nbsp; ${pill(r.importance === "required" ? "req" : "pref", L[r.importance])}</div><q>${esc(r.how === "alias" ? r.quote : r.mention)}</q><span class="why">${esc(r.status === "unverified" ? L.whyUnv : r.importance === "required" ? L.whyReq : L.whyPref)}</span></li>`).join("") : `<li><span class="small">${esc(L.msNone)}</span></li>`;
  renderSuggestions(rec, A);
  const pts = [];
  if (A.reqGaps.length) pts.push(L.fnMissReq(listJoin(A.reqGaps.map(nameOf))));
  if (A.expShort > 0 && rec.exp.req.n != null) pts.push(L.fnExp(A.expShort));
  if (A.partial.length) pts.push(L.fnPart(listJoin(A.partial.map(nameOf))));
  const strong = A.have.filter((r) => r.importance === "required").map(nameOf); if (strong.length) pts.push(L.fnStrong(listJoin(strong)));
  if (pts.length < 3) pts.push(L.fnAll);
  $("#finalBox").innerHTML = `<div><span class="small">${esc(L.fnQ)}</span><div class="ans">${esc(L.fnA[A.v])}</div></div><div><span class="small">${esc(L.fnPts)}</span><ol>${pts.slice(0, 4).map((p) => `<li>${esc(p)}</li>`).join("")}</ol></div>`;
  $("#rows").innerHTML = rows.map((x, i) => `<tr data-i="${i}"><td><b>${esc(nameOf(x))}</b><small>${x.open ? esc(L.outside) : esc(x.cat)}</small></td><td>${pill(x.importance === "required" ? "req" : "pref", L[x.importance])}</td><td>${pill(x.status, L[x.status])}</td><td>${x.cvQuote ? `<q>${esc(x.cvQuote)}</q>` : "—"}${x.why ? `<small>${esc(x.why)}</small>` : ""}</td><td><q>${esc(x.how === "alias" ? x.quote : x.mention)}</q></td></tr>`).join("");
  $$("#rows tr").forEach((tr) => (tr.onclick = () => focusRow(+tr.dataset.i)));
  renderDocs(rec);
  $$("#evBox mark").forEach((m) => (m.onclick = () => focusRow(+m.dataset.i)));
  $("#audit").textContent = rec.audit ? L.audit(rec.audit) : "";
  $("#planBtn").hidden = Fajwa.LLM.mode() === "offline" || !A.gapRows.length || !!rec.plan; $("#planBtn").textContent = L.plan; $("#planBtn").disabled = false;
  $("#delBtn").textContent = L.del; $("#delBtn").dataset.sure = "";
}
function focusRow(i) {
  if (!cur) return; const r = cur.order[i]; if (!r) return;
  $("#evBox").open = true;
  const tr = $(`#rows tr[data-i="${i}"]`); flash(tr);
  const pj = $("#jd-" + r.line), pc = r.cvLine != null ? $("#cv-" + r.cvLine) : null;
  for (const [box, p] of [[$("#docJd"), pj], [$("#docCv"), pc]]) if (p) { box.scrollTop = p.offsetTop - box.offsetTop - 20; flash(p); }
  tr && tr.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
}
let pendingFocus = null;
function openDetails(i) { if (!cur) return; pendingFocus = i; location.hash = "#/r/" + cur.id + "/more"; }
async function runPlan() {
  const b = $("#planBtn"); b.disabled = true; b.textContent = t().planBusy;
  try { cur.plan = await Fajwa.plan(cur.order.filter((r) => Fajwa.byId(r.skill_id)).map((r) => ({ ...r })), lang); History.put(cur); renderSuggestions(cur, assess(cur)); b.hidden = true; }
  catch (e) { $("#resErr").textContent = String(e.message || e); b.disabled = false; b.textContent = t().plan; }
}
function renderHistory() {
  const H = History.all(), L = t(), box = $("#sHistory");
  if (!H.length) { box.innerHTML = `<p class="sub">${esc(L.emptyP)}</p><button class="softBtn" id="hNew">${esc(L.newBtn)}</button>`; $("#hNew").onclick = () => { location.hash = "#/new"; }; return; }
  const avg = Math.round(H.reduce((a, r) => a + r.pct, 0) / H.length), freq = new Map();
  H.forEach((r) => r.order.filter((x) => x.status === "missing" || x.status === "unverified").forEach((x) => { const k = nameOf(x); freq.set(k, (freq.get(k) || 0) + 1); }));
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7), max = top[0] ? top[0][1] : 1;
  const mix = (rows) => { const W = weights(rows); return `<i style="width:${W.have * 100}%;background:var(--vio)"></i><i style="width:${W.part * 100}%;background:var(--lil)"></i><i style="width:${W.miss * 100}%;background:var(--amb)"></i>`; };
  box.innerHTML = `<div class="statRow"><div><span>${esc(L.stA)}</span><b>${H.length}</b></div><div><span>${esc(L.stAvg)}</span><b>${avg}%</b></div><div><span>${esc(L.stGap)}</span><b style="font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(top[0] ? top[0][0] : L.none)}</b></div></div>
    <div class="sec"><h3>${esc(L.recentT)}</h3><ul class="hist" style="margin-top:10px">${H.map((r) => `<li><a href="#/r/${esc(r.id)}"><span class="t">${esc(r.title)}<span class="d num">${esc(fmtDate(r.ts))}</span></span><span class="mix">${mix(r.order)}</span><b class="num" style="text-align:end">${r.pct}%</b></a></li>`).join("")}</ul></div>
    <div class="sec"><h3>${esc(L.freqT)}</h3><p class="sub">${esc(L.freqP)}</p>${top.length ? `<ul class="freq">${top.map(([k, n]) => `<li><span>${esc(k)}</span><span class="num small">${n}</span><span class="fb"><i style="width:${(n / max) * 100}%"></i></span></li>`).join("")}</ul>` : `<p class="small">${esc(L.noGaps)}</p>`}</div>`;
}

// ---------------------------------------------------------------- routing: sheets sit over the journey
function openSheet(which, title) {
  for (const id of ["sDetails", "sHistory", "sEval", "sHow"]) $("#" + id).hidden = id !== which;
  $("#sheetTitle").textContent = title || ""; $("#sheet").hidden = false; document.documentElement.style.overflow = "hidden"; $(".sp").scrollTop = 0;
}
function closeSheet() { $("#sheet").hidden = true; document.documentElement.style.overflow = ""; }
let firstRoute = true;
function route() {
  if (busy) return;
  const h = location.hash.replace(/^#\/?/, ""), L = t(), parts = h.split("/");
  let sheet = null, jump = null;
  if (parts[0] === "r") {
    const rec = History.get(parts[1]);
    if (rec) { if (!cur || cur.id !== rec.id) { stopBuild(); cur = rec; runState = "done"; drawBridge(cur); renderRun(); renderResult(); if (parts[2] !== "more") jump = 4; } if (parts[2] === "more") sheet = "sDetails"; else if (firstRoute) jump = 4; }
  } else if (h === "new") { if (cur) { newAnalysis(); } else jump = firstRoute ? null : 1; }
  else if (h === "history") sheet = "sHistory";
  else if (h === "eval") sheet = "sEval";
  else if (h === "how") sheet = "sHow";
  firstRoute = false;
  if (sheet === "sDetails") { renderDetails(cur); openSheet("sDetails", cur.title); if (pendingFocus != null) { const i = pendingFocus; pendingFocus = null; setTimeout(() => focusRow(i), 250); } }
  else if (sheet === "sHistory") { renderHistory(); openSheet("sHistory", L.histT); }
  else if (sheet === "sEval") openSheet("sEval", L.evalT);
  else if (sheet === "sHow") openSheet("sHow", L.howT);
  else closeSheet();
  if (jump != null) setTimeout(() => goTo(jump), 60);
}
function leaveSheet() { history.replaceState(null, "", cur ? "#/r/" + cur.id : "#/"); closeSheet(); }

// ---------------------------------------------------------------- chrome
function applyLang() {
  const L = t();
  document.documentElement.lang = lang; document.documentElement.dir = L.dir;
  $$("[data-t]").forEach((el) => { const v = L[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
  $("#langBtn").textContent = lang === "ar" ? "EN" : "عربي";
  $("#jd").placeholder = L.jdPh;
  $("#taxNote").textContent = L.taxNote(SKILLS.length);
  $("#how").innerHTML = L.howSteps.map((s, i) => `<li><span class="n">${i + 1}</span><b>${esc(s[0])}</b><span>${esc(s[1])}</span></li>`).join("");
  $("#prog").innerHTML = [L.h1, L.nJob, L.nCv, L.nBridge, L.nRes].map((s, i) => `<a href="#s${i}" data-go="${i}"><i></i><span>${esc(i ? s : L.navHome)}</span></a>`).join("");
  $$("#prog a").forEach((a) => (a.onclick = (e) => { e.preventDefault(); goTo(+a.dataset.go); }));
  renderMode(); renderJdOk(); renderCv(); renderRun(); renderResult(); lastF = -1;
  if (!$("#sheet").hidden && cur && !$("#sDetails").hidden) renderDetails(cur);
}
function renderMode() { const m = Fajwa.LLM.mode(); $("#keyBox").hidden = m === "claude" || m === "proxy"; }
function cursor() {
  if (!matchMedia("(pointer:fine)").matches) return;
  const ci = $("#ci"), co = $("#co"); let mx = -99, my = -99, ox = -99, oy = -99;
  addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; ci.style.transform = `translate(${mx - 3}px,${my - 3}px)`; co.classList.toggle("hot", !!e.target.closest("a,button,label,textarea,input,.tile,.pk,.hang,summary,li[data-i],tr[data-i]")); });
  const loop = () => { ox += (mx - ox) * 0.18; oy += (my - oy) * 0.18; co.style.transform = `translate(${ox}px,${oy}px) translate(-50%,-50%)`; requestAnimationFrame(loop); }; loop();
  ci.style.marginLeft = ci.style.marginTop = "0"; ci.style.transform = "translate(-99px,-99px)";
}

async function boot() {
  sizeBox(); requestAnimationFrame(frame);
  const hq = $("#hq"); hq.onload = () => hq.classList.add("on"); hq.src = VW > 1100 || devicePixelRatio > 1.5 ? "assets/hero-q.jpg" : "assets/hero.jpg";
  addEventListener("resize", () => { sizeBox(); lastF = -1; });
  addEventListener("scroll", checkRing, { passive: true });
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-go]"); if (a) { e.preventDefault(); goTo(+a.dataset.go); } });
  $("#jd").addEventListener("input", () => { sampleUsed = false; renderJdOk(); if (runState !== "running") inputsChanged(); });
  $("#sAr").onclick = () => loadSample("ar"); $("#sEn").onclick = () => loadSample("en");
  $("#langBtn").onclick = () => { lang = lang === "ar" ? "en" : "ar"; store.set("fajwa.lang", lang); applyLang(); };
  $("#cvFile").onchange = () => takeCv($("#cvFile").files[0]);
  $("#planBtn").onclick = runPlan;
  $("#closeSheet").onclick = leaveSheet;
  $("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") leaveSheet(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#sheet").hidden) leaveSheet(); });
  $("#saveKey").onclick = () => { Fajwa.LLM.gemini.key = $("#key").value.trim(); Fajwa.LLM.gemini.model = $("#model").value.trim() || "gemini-3.5-flash"; store.set("fajwa.key", Fajwa.LLM.gemini.key); store.set("fajwa.model", Fajwa.LLM.gemini.model); renderMode(); };
  $("#evBase").onclick = () => runEval(false); $("#evLLM").onclick = () => runEval(true);
  $("#delBtn").onclick = () => { const b = $("#delBtn"); if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = t().delSure; return; } History.del(cur.id); closeSheet(); newAnalysis(); };
  addEventListener("hashchange", route);
  cursor(); ghostBridge(false);
  // the page is usable right away; skills and evaluation sets load behind it
  const [sk, ev, real] = await Promise.all([fetch("skills.json").then((r) => r.json()), fetch("eval.json").then((r) => r.json()), fetch("real_eval.json").then((r) => (r.ok ? r.json() : [])).catch(() => [])]);
  SKILLS = sk; EVAL = ev.concat(real); Fajwa.init(sk);
  Fajwa.LLM.proxy.url = (window.FAJWA_CONFIG && window.FAJWA_CONFIG.proxy) || "";
  Fajwa.LLM.gemini.key = store.get("fajwa.key") || ""; Fajwa.LLM.gemini.model = store.get("fajwa.model") || "gemini-3.5-flash";
  $("#key").value = Fajwa.LLM.gemini.key; $("#model").value = Fajwa.LLM.gemini.model;
  applyLang(); route();
  if (window.claude && typeof window.claude.use === "function") { try { const s = await window.claude.use("sample"); if (s) { Fajwa.LLM.sample = s; renderMode(); } } catch {} }
}
boot().catch((e) => { console.error(e); const el = $("#err"); if (el) el.textContent = String(e.message || e); });
}
