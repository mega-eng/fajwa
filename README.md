# Fajwa · فجوة

**Job posting vs. resume skill-gap analyzer (LLM + RAG), Arabic and English.**

Paste a job posting and add a resume (PDF, Word or text). Fajwa lists what the job asks for, what the resume proves, and what is missing. Every claim quotes the exact line it came from, and a claim whose quote can't be found in the text is rejected.

**Live demo:** https://mega-eng.github.io/fajwa (no sign-up, no API key needed)

> **بالعربي:** فجوة تقارن إعلان الوظيفة بسيرتك الذاتية، وتبيّن ما تطلبه الوظيفة وما تثبته سيرتك وما ينقصك. كل نتيجة مربوطة بالسطر الذي جاءت منه، وأي اقتباس غير موجود في النص يُرفض.

![Fajwa intro: two floating islands over Riyadh at dusk, joined by a bridge](docs/intro.jpg)

## The interface

The whole app is one scroll journey over a single scene: the job on one island, your resume on the other, and the gap between them. Scrolling moves the camera from stop to stop, and each stop is one step of the analysis.

| 1. The job | 2. Your resume |
|---|---|
| ![Pasting the job posting next to the job island](docs/job.jpg) | ![Adding the resume next to your island](docs/resume.jpg) |

**3. The bridge.** Press *Analyze* and the bridge is built from the result, one plank per skill in the posting, in posting order:

- **Holds** (violet): the resume proves the skill.
- **Cracks** (light, with a crack): the resume suggests it but the proof is weak.
- **Falls** (orange): the skill isn't in the resume. The plank shakes and falls, leaving an outlined hole with the skill's name hanging under it.

![The bridge being built plank by plank; missing skills fall](docs/bridge_build.gif)

![The finished bridge: holes where skills are missing, labelled underneath](docs/bridge_built.jpg)

**4. The result.** The camera pulls back to the fit score, the gap split and the top required skills. *Explore your recommendations* opens the full report: the final verdict, skills by status, missing skills with the posting line that asks for them, experience years, suggestions, a learning plan, and an evidence table with both documents highlighted.

| Result | Full report |
|---|---|
| ![Fit score and result cards](docs/result.jpg) | ![Details sheet with the final assessment and skill columns](docs/details.jpg) |

It works in Arabic (right to left) and English, on desktop and mobile. On a phone the camera follows each plank as it is placed:

![The journey on mobile, in Arabic](docs/mobile_ar.jpg)

There is no loading screen and no 3D library: the camera is a CSS transform over one photo, the bridge is SVG drawn in the photo's coordinates, and the page shows a small version of the image at once and swaps in the sharp one when it arrives.

## How it works

```mermaid
flowchart LR
  JD[Job posting] --> R[1. Retrieve<br/>BM25 over 145-skill taxonomy]
  R --> E[2. Extract<br/>LLM returns skills + quotes]
  E --> V[3. Verify<br/>quote must be in the cited line]
  CV[Resume] --> M
  V --> M[4. Match<br/>resume evidence, verified the same way]
  M --> S[5. Score<br/>required ×2, partial = ½]
  S --> P[Verdict, suggestions,<br/>learning plan]
```

1. **Retrieve.** Each line of the posting is searched with BM25 against a curated taxonomy of 145 tech skills, with English and Arabic aliases. Up to 45 candidate skills go to the model.
2. **Extract.** The LLM returns the required and preferred skills as JSON. Each skill comes with a verbatim quote from the posting.
3. **Verify.** Each quote is normalized (Arabic diacritics, alef, ya, ta marbuta) and checked against the line it cites. If the quote isn't in that line, the skill is dropped.
4. **Match.** The resume is checked the same way. A skill counts as *have* or *partial* only when it has a resume quote that is verified. Otherwise it is *missing*, or *unverified* when the model claimed it without proof.
5. **Score.** Required skills count 2, preferred count 1; have = 1, partial = 0.5. Years of experience asked for are compared with the years in the resume (month-aware). The verdict is one of: ready to apply, a few gaps to close, or a stretch for now.

**Open-taxonomy mode:** skills the model finds outside the taxonomy are still shown, marked as such, and excluded from evaluation scoring.

**Which model answers:** Fajwa tries, in order:
1. Gemini through the proxy (free for visitors; the key stays on the server). The proxy falls back across `gemini-3.5-flash`, `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` when one is overloaded.
2. The visitor's own Gemini key, if they add one.
3. Offline alias matching, when the model is unreachable or the daily limit is used up. The page says when a result came from this mode.

**Privacy:** the resume is read in the browser (pdf.js, mammoth.js) and only its text is sent to the model. Past analyses are kept in the browser's local storage, not on a server.

## Evaluation

Fajwa is scored on skill-id precision, recall and F1 against hand-labelled gold sets. The evaluation runs from the app itself (*How it works → Evaluation*).

| Set | Items | What it tests |
|---|---|---|
| Standard | 12 | Synthetic postings, EN + AR |
| Hard | 6 | Paraphrased requirements with no skill names ("keep search fast across millions of items") |
| Real | 14 | Requirement lines from real Indeed postings (English) |

Offline baseline (alias matching, no LLM), measured 2026-11-28:

| Set | Precision | Recall | F1 |
|---|---|---|---|
| Standard | 97.8 | 92.6 | 95.1 |
| Hard | 60.0 | 10.3 | 17.6 |
| Real | 96.0 | 78.1 | 86.2 |

With the LLM (Gemini via the proxy, measured 2026-11-28; `gemini-3.5-flash` was overloaded that day, so 31 of 32 items were answered by the fallback `gemini-3.5-flash-lite`):

| Set | Precision | Recall | F1 | Importance accuracy |
|---|---|---|---|---|
| Standard | 97.8 | 93.7 | 95.7 | 100 |
| Hard | 86.4 | 65.5 | 74.5 | 94.7 |
| Real | 93.4 | 85.6 | 89.3 | 98.9 |

The LLM matters most on the hard set (F1 17.6 → 74.5), where the posting never names the skill. On real postings it adds about 3 F1 points over alias matching. Grounding rejected 1 quote out of all 32 items. Results from other models differ, so each number is labelled with the model that produced it.

**Limitations, stated honestly:**
- Gold labels come from one annotator, who also wrote the aliases. That is why the baseline scores so high on the standard set. The hard and real sets exist to check against that bias.
- The real postings are English only.
- The real-posting texts aren't in this repo because they belong to the companies that posted them. Only the scores are published.
- The taxonomy covers tech roles. Other fields work in open-taxonomy mode, but they aren't evaluated.
- The sample resumes in the app belong to fictional people.

## Run it

It's a static site, so no build step is needed:

```
python3 -m http.server 8000
```

To use your own Gemini key locally, paste it into the key box under *How it works*. It stays in your browser.

### Proxy (optional)

`worker/` holds a Cloudflare Worker that keeps the Gemini key server-side:
- It only accepts requests from the site's origin.
- It caps usage per visitor and per day (counters in Cloudflare KV).
- It limits prompt size.
- It falls back to the next model in `GEMINI_MODEL` when one is overloaded or retired.

To deploy it:

```
cd worker && npx wrangler kv namespace create FAJWA_KV   # put the id in wrangler.toml
npx wrangler secret put GEMINI_KEY
npx wrangler deploy
```

Then set the Worker URL in `config.js`.

## Project layout

| Path | What it is |
|---|---|
| `index.html` | The page: styles, the scene, the four stops and the report sheet |
| `app.js` | Interface: the scroll camera, the bridge build, inputs, results, history, routing |
| `pipeline.js` | Retrieve → extract → verify → match → score, plus the model adapter and fallbacks |
| `core.js` | Taxonomy index, BM25 retrieval and Arabic/English text normalization |
| `skills.json` | The 145-skill taxonomy with aliases |
| `eval.json` | Standard and hard evaluation sets with gold labels |
| `worker/` | The Cloudflare Worker proxy |
| `assets/` | The scene image in three sizes |
| `docs/` | Screenshots used in this README |

## Stack

Vanilla JavaScript, HTML, CSS, SVG and canvas (no framework). pdf.js and mammoth.js for reading files. Gemini API for the LLM steps. Cloudflare Workers and KV for the proxy. GitHub Pages for hosting. Playwright for testing the interface on desktop and mobile, in both languages.
