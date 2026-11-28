# Fajwa · فجوة

**Job posting vs. resume skill-gap analyzer (LLM + RAG), Arabic and English.**

Paste or upload a job posting and a resume (PDF, Word or text). Fajwa lists what the job asks for, what the resume proves, and what is missing. Every claim quotes the exact line it came from, and claims whose quote can't be found in the text are rejected.

**Live demo:** https://mega-eng.github.io/fajwa (no sign-up, no API key needed)

## How it works

1. **Retrieve.** Each line of the posting is searched with BM25 against a curated taxonomy of 145 tech skills, with English and Arabic aliases. Up to 45 candidate skills go to the model.
2. **Extract.** The LLM (Gemini 3.5 Flash) returns the required and preferred skills as JSON. Each skill comes with a verbatim quote from the posting.
3. **Verify.** Each quote is normalized (Arabic diacritics, alef, ya, ta marbuta) and checked against the line it cites. If the quote isn't in that line, the skill is dropped.
4. **Match.** The resume is checked the same way. A skill counts as *have* or *partial* only when it has a resume quote that is verified. Otherwise it is *missing*, or *unverified* when the model claimed it without proof.
5. **Score.** Required skills count 2, preferred count 1; have = 1, partial = 0.5. Fajwa also produces a learning plan for the gaps.

**Open-taxonomy mode:** skills the model finds outside the taxonomy are still shown, marked as such, and excluded from evaluation scoring.

**Fallbacks:** if the model is unavailable or the daily limit is reached, Fajwa runs offline with alias matching only.

## Evaluation

Fajwa is scored on skill-id precision, recall and F1 against hand-labelled gold sets:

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

## Run it

It's a static site, so no build step is needed:

```
python3 -m http.server 8000
```

To use your own Gemini key locally, paste it into the key box in the page. It stays in your browser.

### Proxy (optional)

`worker/` holds a Cloudflare Worker that keeps the Gemini key server-side:
- It only accepts requests from the site's origin.
- It caps usage per IP and per day.
- It limits prompt size.

To deploy it:

```
cd worker && npx wrangler kv namespace create FAJWA_KV   # put the id in wrangler.toml
npx wrangler secret put GEMINI_KEY
npx wrangler deploy
```

Then set the Worker URL in `config.js`.

## Stack

Vanilla JS, three.js (3D bridge), pdf.js, mammoth.js, Cloudflare Workers, Gemini API. No framework and no backend besides the proxy.
