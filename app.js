{
// Fajwa v3 UI. Logic lives in core.js + pipeline.js (unchanged API); this file is views, routing and history.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------- copy
const T = {
  en: {
    dir: "ltr", navDash: "Dashboard", navNew: "New analysis", navEval: "Evaluation", navHow: "How it works",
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
    job: "Job", you: "Resume",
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
    dir: "rtl", navDash: "الرئيسية", navNew: "تحليل جديد", navEval: "التقييم", navHow: "كيف يعمل",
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
    job: "الوظيفة", you: "السيرة",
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
    cv: "Sara Alharbi — Junior Data Scientist\nB.Sc. Computer Science, King Saud University, 2021 - 2025\nSkills: Python, pandas, scikit-learn, SQL, Matplotlib\nData Science Intern, Elm — Jun 2024 - Sep 2024\nProject: churn prediction with XGBoost; cleaned 40k customer records and tuned with cross-validation\nProject: small Flask API serving a trained model\nCourse: Introduction to Deep Learning with PyTorch (online)\nPresented findings to the faculty panel in English" },
  ar: { jd: "مطلوب مهندس ذكاء اصطناعي حديث تخرج - جدة\nإجادة لغة بايثون والتعلم العميق\nخبرة في بناء تطبيقات تعتمد على النماذج اللغوية الكبيرة\nمعرفة بتقنية التوليد المعزز بالاسترجاع RAG\nيفضل خبرة في معالجة اللغة العربية\nالعمل ضمن فريق وإجادة اللغة الإنجليزية",
    cv: "سارة الحربي - خريجة علوم حاسب\nبكالوريوس علوم الحاسب، جامعة الملك عبدالعزيز 2021 - 2025\nالمهارات: بايثون، باندا، تعلم الآلة\nمتدربة علم بيانات، شركة سدايا 2024 - 2024\nمشروع: نموذج يصنف تغريدات عربية حسب المشاعر باستخدام BERT\nدورة: مقدمة في النماذج اللغوية الكبيرة\nعملت مع فريق من أربعة طلاب في مشروع التخرج" },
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
const cvState = { name: "", ext: "", size: 0, pages: 0, mode: "file" };
function cvSync() {
  const txt = $("#cv").value.trim(), has = !!txt, fileMode = cvState.mode === "file";
  $("#cvModeFile").setAttribute("aria-pressed", fileMode); $("#cvModeText").setAttribute("aria-pressed", !fileMode);
  $("#cv").hidden = fileMode; $("#cvDrop").hidden = !fileMode || has; $("#cvCard").hidden = !fileMode || !has;
  if (has && fileMode) {
    const n = txt.split("\n").length, w = txt.split(/\s+/).filter(Boolean).length;
    $("#cvName").textContent = cvState.name || (lang === "ar" ? "نص ملصق" : "Pasted text");
    $("#cvExt").textContent = (cvState.ext || "TXT").toUpperCase();
    $("#cvMeta").textContent = [cvState.size ? Math.max(1, Math.round(cvState.size / 1024)) + " KB" : "", cvState.pages ? cvState.pages + (lang === "ar" ? " صفحة" : cvState.pages === 1 ? " page" : " pages") : "", t().lines(n, w)].filter(Boolean).join(" · ");
    $("#cvPreview").textContent = txt;
  }
}
async function takeCv(file) {
  if (!file) return;
  $("#cvErr").textContent = t().reading;
  try {
    const r = await readFile(file), txt = r.text.split(/\n/).map((s) => s.trim()).filter(Boolean).join("\n");
    if (!txt) { $("#cvErr").textContent = t().scanned; return; }
    Object.assign(cvState, { name: file.name, ext: file.name.split(".").pop(), size: file.size, pages: r.pages || 0, mode: "file" });
    $("#cv").value = txt; $("#cvErr").textContent = ""; $("#sampleNote").hidden = true; cvSync();
  } catch { $("#cvErr").textContent = t().fileErr; }
  $("#cvFile").value = "";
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

// ---------------------------------------------------------------- views
const VIEWS = { dash: "#vDash", new: "#vNew", run: "#vRun", res: "#vRes", eval: "#vEval", how: "#vHow" };
function show(v) {
  for (const [k, sel] of Object.entries(VIEWS)) $(sel).hidden = k !== v;
  const navKey = v === "res" || v === "run" ? "new" : v;
  $$("nav.main a").forEach((a) => { if (a.dataset.r === navKey) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  window.scrollTo({ top: 0, behavior: "auto" });
}
function route() {
  const h = location.hash.replace(/^#\/?/, "");
  if (busy) return show("run");
  if (h.startsWith("r/")) { const rec = History.get(h.slice(2)); if (rec) { cur = rec; show("res"); renderResult(rec); } else { show("dash"); renderDash(t().notFound); } return; }
  if (h === "new") { show("new"); cvSync(); return; }
  if (h === "eval") return show("eval");
  if (h === "how") return show("how");
  show("dash"); renderDash();
}

function mixBar(rows) {
  const w = (s) => rows.filter((r) => r.status === s).reduce((a, r) => a + (r.importance === "required" ? 2 : 1), 0);
  const tot = rows.reduce((a, r) => a + (r.importance === "required" ? 2 : 1), 0) || 1;
  return `<i class="o" style="width:${(w("have") / tot) * 100}%"></i><i class="p" style="width:${(w("partial") / tot) * 100}%"></i><i class="g" style="width:${((w("missing") + w("unverified")) / tot) * 100}%"></i>`;
}
const logoMark = (cls = "") => `<svg class="${cls}" viewBox="0 0 120 40" aria-hidden="true"><circle cx="12" cy="20" r="9" fill="var(--ink)"/><line x1="22" y1="20" x2="48" y2="20" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><line x1="56" y1="20" x2="66" y2="20" stroke="var(--gapMark)" stroke-width="5" stroke-dasharray="3 6" stroke-linecap="round"/><line x1="73" y1="20" x2="98" y2="20" stroke="var(--line2)" stroke-width="5" stroke-linecap="round"/><circle cx="108" cy="20" r="8" fill="none" stroke="var(--line2)" stroke-width="4"/></svg>`;

function renderDash(msg) {
  const H = History.all(), L = t();
  $('#vDash [data-t="helloT"]').textContent = L.helloT;
  if (!H.length) {
    $("#dashBody").innerHTML = `${msg ? `<p class="err">${esc(msg)}</p>` : ""}<div class="empty">${logoMark()}<h2>${esc(L.emptyT)}</h2><p class="lead">${esc(L.emptyP)}</p><div class="acts"><a class="btn primary" href="#/new">${esc(L.newBtn)}</a><button class="btn" id="dashSample">${esc(L.trySample)}</button></div></div>`;
    $("#dashSample").onclick = () => { loadSample(lang); location.hash = "#/new"; };
    return;
  }
  const avg = Math.round(H.reduce((a, r) => a + r.pct, 0) / H.length);
  const freq = new Map();
  H.forEach((r) => r.order.filter((x) => x.status === "missing" || x.status === "unverified").forEach((x) => { const k = nameOf(x); freq.set(k, (freq.get(k) || 0) + 1); }));
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7), max = top[0] ? top[0][1] : 1;
  $("#dashBody").innerHTML = `${msg ? `<p class="err">${esc(msg)}</p>` : ""}
    <div class="stats"><div class="stat"><span>${esc(L.stA)}</span><b class="num">${H.length}</b></div><div class="stat"><span>${esc(L.stAvg)}</span><b class="num">${avg}%</b></div><div class="stat gapStat"><span>${esc(L.stGap)}</span><b class="nm">${esc(top[0] ? top[0][0] : L.none)}</b><span class="sub num">${top[0] ? esc(L.inN(top[0][1], H.length)) : ""}</span></div></div>
    <div class="dashGrid">
      <div><div class="secHead"><h2>${esc(L.recentT)}</h2></div><ul class="list">${H.slice(0, 10).map((r) => `<li><a class="row" href="#/r/${esc(r.id)}"><span class="t">${esc(r.title)}<span class="d num">${esc(fmtDate(r.ts))}</span></span><span class="bar">${mixBar(r.order)}</span><span class="pct num">${r.pct}%</span></a></li>`).join("")}</ul></div>
      <div><div class="secHead"><div><h2>${esc(L.freqT)}</h2><p>${esc(L.freqP)}</p></div></div>${top.length ? `<ul class="freq">${top.map(([k, n]) => `<li><span>${esc(k)}</span><span class="num small">${n}</span><span class="fb"><i style="width:${(n / max) * 100}%"></i></span></li>`).join("")}</ul>` : `<p class="small">${esc(L.noGaps)}</p>`}</div>
    </div>`;
}

// ---- progress
const ORDER = ["retrieve", "extract", "verify", "match", "score"];
function renderSteps() {
  $("#steps").innerHTML = ORDER.map((k, i) => {
    const s = stageInfo[k], state = !s ? "wait" : s.running ? "run" : s.skipped ? "skip" : "done";
    const prev = i === 0 || (stageInfo[ORDER[i - 1]] && !stageInfo[ORDER[i - 1]].running);
    const st = state === "wait" && prev && busy ? "run" : state;
    return `<li data-s="${st}"><span class="dot num">${st === "done" ? "✓" : i + 1}</span><b>${esc(t().stages[i])}</b><span>${esc(s && !s.running ? t().st[k](s) : "")}</span></li>`;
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
  const jd = $("#jd").value.trim(), cv = $("#cv").value.trim();
  if (!jd || !cv) { $("#err").textContent = t().needBoth; return; }
  $("#err").textContent = ""; busy = true; stageInfo = {}; show("run"); renderSteps();
  let rec = null;
  try { rec = await analyze(jd, cv, true); }
  catch (e) {
    if (e.code === "rate_limited") { stageInfo = {}; renderSteps(); try { rec = await analyze(jd, cv, false); rec.note = "limited"; } catch (e2) { $("#err").textContent = String(e2.message || e2); } renderMode(); }
    else $("#err").textContent = String(e.message || e);
  }
  busy = false;
  if (!rec) { location.hash = "#/new"; show("new"); return; }
  History.add(rec); cur = rec; location.hash = "#/r/" + rec.id;
}

// ---- results
let B3 = null;
function ensureBridge() {
  if (B3 !== null) return B3;
  B3 = !!(window.Bridge3D && window.Bridge3D.init($("#glHost"), { labelHost: $("#glLabels"), onPick: (i) => focusRow(i), onHover: tip }));
  if (!B3) $("#bridgeFallback").hidden = false;
  return B3;
}
function tip(i, e) {
  const el = $("#tip"); if (i == null || !cur || !e) { el.hidden = true; return; }
  const r = cur.order[i], b = $("#stage").getBoundingClientRect();
  el.textContent = nameOf(r) + " · " + t()[r.status]; el.style.left = e.clientX - b.left + "px"; el.style.top = e.clientY - b.top + "px"; el.hidden = false;
}
function drawFallback(rec) {
  const svg = $("#bridge"), W = svg.clientWidth || 600, H = svg.clientHeight || 280, rtl = lang === "ar", rows = rec.order;
  const tot = rows.reduce((s, r) => s + (r.importance === "required" ? 2 : 1), 0) || 1, gap = 4, x0 = 24, span = W - 48, unit = (span - gap * (rows.length - 1)) / tot, deckY = H * 0.62;
  let x = x0, out = "";
  rows.forEach((r, i) => {
    const w = unit * (r.importance === "required" ? 2 : 1), rx = rtl ? W - x - w : x;
    const fill = r.status === "have" ? "#73f0ff" : r.status === "partial" ? "#a98bff" : "none", stroke = r.status === "have" || r.status === "partial" ? "none" : "#ffaa1f";
    out += `<rect class="plank" data-i="${i}" x="${rx}" y="${deckY}" width="${w}" height="16" rx="3" fill="${fill}" stroke="${stroke}" stroke-dasharray="4 3" style="cursor:pointer"><title>${esc(nameOf(r) + ": " + t()[r.status])}</title></rect>`;
    x += w + gap;
  });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = `<path d="M 10 20 Q ${W / 2} ${deckY + 40} ${W - 10} 20" fill="none" stroke="#8d95c4" stroke-width="2"/>${out}`;
  $$(".plank", svg).forEach((p) => (p.onclick = () => focusRow(+p.dataset.i)));
}
function countUp(el, to) {
  if (reduceMotion) { el.firstChild.nodeValue = to; return; }
  const t0 = performance.now(), d = 900;
  const f = (now) => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.firstChild.nodeValue = Math.round(to * e); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function pill(kind, txt) { return `<span class="pill ${kind}">${esc(txt)}</span>`; }

function renderResult(rec) {
  const L = t(), A = assess(rec), rows = rec.order;
  $("#resTitle").textContent = rec.title;
  const modeTxt = rec.mode === "claude" ? L.modeClaude : rec.mode === "proxy" ? L.modeProxy : rec.mode === "gemini" ? L.modeGemini : L.modeOff;
  $("#resMeta").textContent = [fmtDate(rec.ts), rec.cvName, modeTxt].filter(Boolean).join(" · ");
  $("#resErr").textContent = rec.note === "limited" ? L.limited : rec.mode === "offline" ? L.offNote : "";
  // score
  $("#bigNum").innerHTML = `0<small>%</small>`; countUp($("#bigNum"), rec.pct);
  const vd = $("#verdict"); vd.textContent = L.v[A.v]; vd.dataset.v = A.v; $("#verdictP").textContent = L.vP[A.v];
  $("#mixBar").innerHTML = mixBar(rows);
  $("#cHave").textContent = A.have.length; $("#cPart").textContent = A.partial.length; $("#cMiss").textContent = A.gapRows.length;
  // bridge
  requestAnimationFrame(() => {
    if (ensureBridge()) window.Bridge3D.setRows(rows.map((r) => ({ ...r, label: nameOf(r) })), lang === "ar");
    else drawFallback(rec);
  });
  // skills columns
  const col = (k, list) => `<div class="col" data-k="${k}"><h3>${esc(L[k])}<span class="num">${list.length}</span></h3><ul class="sk">${list.length ? list.map((r) => `<li data-i="${rows.indexOf(r)}" tabindex="0"><b>${esc(nameOf(r))}</b>${pill(r.importance === "required" ? "req" : "pref", L[r.importance])}${r.status === "unverified" ? pill("unverified", L.unverified) : ""}${r.open ? pill("open", L.outside) : ""}</li>`).join("") : `<li class="none">${esc(L.noneHere)}</li>`}</ul></div>`;
  $("#skillCols").innerHTML = col("have", A.have) + col("partial", A.partial) + col("missing", A.gapRows);
  $$("#skillCols li[data-i]").forEach((li) => { li.onclick = () => focusRow(+li.dataset.i); li.onkeydown = (e) => { if (e.key === "Enter") focusRow(+li.dataset.i); }; });
  // experience
  const ex = rec.exp, req = ex.req, cvY = ex.cv, maxY = Math.max(req.n || 0, cvY.years || 0, 1);
  const reqTxt = req.n != null ? L.yrs(req.n) + (req.n ? "+" : "") : req.junior ? L.exJunior : L.exNone;
  const short = req.n != null && cvY.years < req.n;
  const verdictTxt = req.n == null ? L.exNoReq : !cvY.found ? L.exNoCv : short ? L.exShort(Math.ceil(req.n - cvY.years)) : L.exOk;
  const quotes = [...(req.n != null ? [[L.exFrom, rec.jdLines[req.line]]] : []), ...cvY.lines.slice(0, 3).map((i) => [L.exFromCv, rec.cvLines[i]])];
  $("#expBox").innerHTML = `<div><div class="expBars">
      <div><div class="lbl"><span>${esc(L.exReq)}</span><b class="num">${esc(reqTxt)}</b></div><div class="track"><i style="width:${req.n != null ? (req.n / maxY) * 100 : 0}%"></i></div></div>
      <div><div class="lbl"><span>${esc(L.exYou)}</span><b class="num">${esc(cvY.found ? L.yrs(cvY.years) : L.exNone)}</b></div><div class="track you ${short ? "short" : ""}"><i style="width:${(cvY.years / maxY) * 100}%"></i></div></div>
    </div><p class="note">${esc(verdictTxt)}</p></div>
    <div>${quotes.length ? `<ul class="quoteList">${quotes.map(([s, q]) => `<li><span class="small">${esc(s)}</span><br>${esc(q)}</li>`).join("")}</ul>` : ""}<p class="note">${esc(L.exNote)}</p></div>`;
  // missing requirements
  const gaps = A.gapRows.slice().sort((a, b) => (a.importance === b.importance ? 0 : a.importance === "required" ? -1 : 1));
  $("#missList").innerHTML = gaps.length ? gaps.map((r) => `<li data-i="${rows.indexOf(r)}"><div><b>${esc(nameOf(r))}</b>&nbsp; ${pill(r.importance === "required" ? "req" : "pref", L[r.importance])}</div><q>${esc(r.how === "alias" ? r.quote : r.mention)}</q><span class="why">${esc(r.status === "unverified" ? L.whyUnv : r.importance === "required" ? L.whyReq : L.whyPref)}</span></li>`).join("") : `<li><span class="small">${esc(L.msNone)}</span></li>`;
  renderSuggestions(rec, A);
  // final
  const pts = [];
  if (A.reqGaps.length) pts.push(L.fnMissReq(listJoin(A.reqGaps.map(nameOf))));
  if (A.expShort > 0 && rec.exp.req.n != null) pts.push(L.fnExp(A.expShort));
  if (A.partial.length) pts.push(L.fnPart(listJoin(A.partial.map(nameOf))));
  const strong = A.have.filter((r) => r.importance === "required").map(nameOf);
  if (strong.length) pts.push(L.fnStrong(listJoin(strong)));
  if (pts.length < 3) pts.push(L.fnAll);
  $("#finalBox").innerHTML = `<div><span class="small">${esc(L.fnQ)}</span><div class="ans" data-v="${A.v}">${esc(L.fnA[A.v])}</div><p class="small" style="margin-top:8px">${esc(L.vP[A.v])}</p></div><div><span class="small">${esc(L.fnPts)}</span><ol style="margin-top:8px">${pts.slice(0, 4).map((p) => `<li>${esc(p)}</li>`).join("")}</ol></div>`;
  // evidence
  $("#rows").innerHTML = rows.map((x, i) => `<tr data-i="${i}"><td><b>${esc(nameOf(x))}</b><small>${x.open ? esc(L.outside) : esc(x.cat)}</small></td><td>${pill(x.importance === "required" ? "req" : "pref", L[x.importance])}</td><td>${pill(x.status, L[x.status])}</td><td class="q">${x.cvQuote ? `<q>${esc(x.cvQuote)}</q>` : "—"}${x.why ? `<small>${esc(x.why)}</small>` : ""}</td><td class="q"><q>${esc(x.how === "alias" ? x.quote : x.mention)}</q></td></tr>`).join("");
  $$("#rows tr").forEach((tr) => (tr.onclick = () => focusRow(+tr.dataset.i)));
  renderDocs(rec);
  $("#audit").textContent = rec.audit ? L.audit(rec.audit) : "";
  $("#planBtn").hidden = Fajwa.LLM.mode() === "offline" || !A.gapRows.length || !!rec.plan;
  $("#planBtn").textContent = L.plan; $("#planBtn").disabled = false;
  $("#delBtn").textContent = L.del; $("#delBtn").dataset.sure = "";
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
function focusRow(i) {
  if (!cur) return; const r = cur.order[i]; if (!r) return;
  $("#evBox").open = true;
  const tr = $(`#rows tr[data-i="${i}"]`); flash(tr);
  const pj = $("#jd-" + r.line), pc = r.cvLine != null ? $("#cv-" + r.cvLine) : null;
  for (const [box, p] of [[$("#docJd"), pj], [$("#docCv"), pc]]) if (p) { box.scrollTop = p.offsetTop - box.offsetTop - 20; flash(p); }
  tr && tr.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
}
async function runPlan() {
  const b = $("#planBtn"); b.disabled = true; b.textContent = t().planBusy;
  try { cur.plan = await Fajwa.plan(cur.order.filter((r) => Fajwa.byId(r.skill_id)).map((r) => ({ ...r })), lang); History.put(cur); renderSuggestions(cur, assess(cur)); b.hidden = true; }
  catch (e) { $("#resErr").textContent = String(e.message || e); b.disabled = false; b.textContent = t().plan; }
}

// ---- evaluation
async function runEval(useLLM) {
  if (useLLM && Fajwa.LLM.mode() === "offline") { $("#evalOut").innerHTML = `<p class="err">${esc(t().needAI)}</p>`; return; }
  $$("#vEval .btn").forEach((b) => (b.disabled = true));
  const prog = $("#evalProg"), L = t();
  const res = await Fajwa.evaluate(EVAL, useLLM, (k, n) => (prog.textContent = k + " / " + n));
  prog.textContent = "";
  const f = (x) => (x * 100).toFixed(0) + "%";
  const line = (name, a) => `<tr><td>${esc(name)}</td><td class="r num">${a.n}</td><td class="r num">${f(a.p)}</td><td class="r num">${f(a.r)}</td><td class="r num"><b>${f(a.f)}</b></td><td class="r num">${f(a.imp)}</td><td class="r num">${a.rejected}</td></tr>`;
  $("#evalOut").insertAdjacentHTML("afterbegin", `<div class="evalRes"><h2>${esc(useLLM ? L.runLLM : L.runBase)}</h2><div class="scroll"><table class="ev-table"><thead><tr><th>${L.set}</th><th class="r">${L.n}</th><th class="r">${L.P}</th><th class="r">${L.R}</th><th class="r">${L.F}</th><th class="r">${L.imp}</th><th class="r">${L.rej}</th></tr></thead><tbody>${line(L.std, res.standard)}${line(L.hard, res.hard)}${res.real.n ? line(L.real, res.real) : ""}${line(L.all, res.all)}</tbody></table></div></div>`);
  $$("#vEval .btn").forEach((b) => (b.disabled = false));
}

// ---------------------------------------------------------------- chrome
function applyLang() {
  const L = t();
  document.documentElement.lang = lang; document.documentElement.dir = L.dir;
  $$("[data-t]").forEach((el) => { const v = L[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
  $("#langBtn").textContent = lang === "ar" ? "EN" : "ع"; $("#langBtn").setAttribute("aria-label", lang === "ar" ? "English" : "العربية");
  $("#jd").placeholder = L.jdPh; $("#cv").placeholder = L.cvPh;
  $("#taxNote").textContent = L.taxNote(SKILLS.length);
  $("#how").innerHTML = L.howSteps.map((s, i) => `<li><span class="n num">${i + 1}</span><b>${esc(s[0])}</b><span>${esc(s[1])}</span></li>`).join("");
  renderMode(); renderSteps(); route();
}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  $("#themeIco").setAttribute("d", theme === "dark" ? "M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7 1.4-1.4M4.9 19.1l1.4-1.4m0-11.4L4.9 4.9m14.2 14.2-1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" : "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z");
  $("#themeBtn").setAttribute("aria-label", theme === "dark" ? "Light mode" : "Dark mode");
}
function renderMode() {
  const m = Fajwa.LLM.mode(), L = t();
  $("#mode").textContent = m === "claude" ? L.modeClaude : m === "proxy" ? L.modeProxy : m === "gemini" ? L.modeGemini : L.modeOff;
  $("#mode").dataset.m = m; $("#keyBox").hidden = m === "claude" || m === "proxy";
}
function loadSample(k) { $("#jd").value = SAMPLES[k].jd; $("#cv").value = SAMPLES[k].cv; Object.assign(cvState, { name: k === "ar" ? "sara-alharbi-cv.pdf" : "sara-alharbi-cv.pdf", ext: "pdf", size: 0, pages: 1, mode: "file" }); $("#sampleNote").hidden = false; cvSync(); }

async function boot() {
  applyTheme();
  const [sk, ev, real] = await Promise.all([fetch("skills.json").then((r) => r.json()), fetch("eval.json").then((r) => r.json()), fetch("real_eval.json").then((r) => (r.ok ? r.json() : [])).catch(() => [])]);
  SKILLS = sk; EVAL = ev.concat(real); Fajwa.init(sk);
  Fajwa.LLM.proxy.url = (window.FAJWA_CONFIG && window.FAJWA_CONFIG.proxy) || "";
  Fajwa.LLM.gemini.key = store.get("fajwa.key") || ""; Fajwa.LLM.gemini.model = store.get("fajwa.model") || "gemini-3.5-flash";
  $("#key").value = Fajwa.LLM.gemini.key; $("#model").value = Fajwa.LLM.gemini.model;
  $("#langBtn").onclick = () => { lang = lang === "ar" ? "en" : "ar"; store.set("fajwa.lang", lang); applyLang(); };
  $("#themeBtn").onclick = () => { theme = theme === "dark" ? "light" : "dark"; store.set("fajwa.theme", theme); applyTheme(); };
  $("#runBtn").onclick = run; $("#planBtn").onclick = runPlan;
  $("#sEn").onclick = () => loadSample("en"); $("#sAr").onclick = () => loadSample("ar");
  $("#cvFile").onchange = () => takeCv($("#cvFile").files[0]);
  const drop = $("#cvDrop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); takeCv(e.dataTransfer.files[0]); });
  $("#cvReplace").onclick = () => $("#cvFile").click();
  $("#cvRemove").onclick = () => { $("#cv").value = ""; Object.assign(cvState, { name: "", ext: "", size: 0, pages: 0 }); cvSync(); };
  $("#cvModeFile").onclick = () => { cvState.mode = "file"; cvSync(); };
  $("#cvModeText").onclick = () => { cvState.mode = "text"; cvSync(); $("#cv").focus(); };
  $("#cv").addEventListener("input", () => { if (!cvState.name) cvState.name = ""; });
  $("#saveKey").onclick = () => { Fajwa.LLM.gemini.key = $("#key").value.trim(); Fajwa.LLM.gemini.model = $("#model").value.trim() || "gemini-3.5-flash"; store.set("fajwa.key", Fajwa.LLM.gemini.key); store.set("fajwa.model", Fajwa.LLM.gemini.model); renderMode(); };
  $("#evBase").onclick = () => runEval(false); $("#evLLM").onclick = () => runEval(true);
  $("#delBtn").onclick = () => { const b = $("#delBtn"); if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = t().delSure; return; } History.del(cur.id); cur = null; location.hash = "#/"; };
  addEventListener("hashchange", route);
  if (!window.Bridge3D) await new Promise((r) => { addEventListener("bridge3d", r, { once: true }); setTimeout(r, 4000); });
  applyLang();
  if (window.claude && typeof window.claude.use === "function") {
    try { const s = await window.claude.use("sample"); if (s) { Fajwa.LLM.sample = s; renderMode(); } } catch {}
  }
}
boot().catch((e) => { $("#err").textContent = String(e.message || e); });
}
