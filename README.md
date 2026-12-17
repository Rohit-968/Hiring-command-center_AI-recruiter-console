<div align="center">

# Hiring Command Center

**A decision console for the account manager who runs hiring searches for startup founders.**

It answers the questions that decide whether a search turns into a hire, and into a fee: what to do first today, whether the brief is realistic, who fits and why, where each search is stuck, and which accepted hires could still drop out.

[**Open the live demo →**](https://rohit-968.github.io/Hiring-command-center_AI-recruiter-console/)

[One-page case](CASE.md) · [Synthetic dataset (.xlsx)](docs/data/hiring_command_center_dataset.xlsx) · [Blank template (.xlsx)](docs/data/hiring_command_center_template.xlsx) · [CSVs](docs/data/csv/)

![JavaScript](https://img.shields.io/badge/JavaScript-no%20framework-818cf8?style=flat-square)
![Excel](https://img.shields.io/badge/Excel%20%2F%20CSV-upload%20your%20own-2dd4bf?style=flat-square)
![Checks](https://img.shields.io/badge/figures%20checked-30%20of%2030-818cf8?style=flat-square)
![Data](https://img.shields.io/badge/data-100%25%20synthetic-2dd4bf?style=flat-square)

![Overview](docs/assets/overview.webp)

</div>

> **All sample data is synthetic.** The client, the founder, the 900 candidates and every message are invented. They are generated from a fixed seed (2026), so every number below can be reproduced exactly.

---

## Contents

1. [The problem](#the-problem)
2. [What the console does](#what-the-console-does)
3. [What it finds in the sample](#what-it-finds-in-the-sample)
4. [Use your own data](#use-your-own-data)
5. [How it works](#how-it-works)
6. [The rules](#the-rules)
7. [Trust: how the numbers are checked](#trust-how-the-numbers-are-checked)
8. [Limits](#limits)
9. [Project structure](#project-structure)

---

## The problem

Outbound hiring firms find people who are not looking for a job and reach them by email, WhatsApp and phone. Most are paid on contingency: **15% of the hire's first-year pay, and only once the person joins.**

An account manager runs many searches at once, and searches rarely fail loudly. They stall:

| How a search stalls | What it costs |
|---|---|
| The brief describes someone who barely exists | Weeks of sourcing with nothing to show |
| Messages go out, nobody replies | The pipeline dries up at the top |
| The founder rejects every profile, or goes quiet | Good candidates take other offers |
| A candidate accepts, then drifts during a 90-day notice period | The fee disappears at the last step |

**Hiring Command Center catches each of these early, puts a number on it, and says what to do next.**

---

## What the console does

Fifteen views in five groups, all driven by the same dataset.

| Group | View | The question it answers |
|---|---|---|
| **Command** | Overview | How are all the searches doing, and what is the main problem in each? |
| | Tasks | What do I do today, and this week? A 7-day strip, then today's tasks in three groups (do first, then, when you have time) with tick boxes and a progress bar. |
| | Next 3 weeks | What is booked: interviews, follow-ups, notice check-ins, joining dates? |
| **Searches** | Search health | Which stage is below its benchmark, and what is the fix? |
| | Brief check | How many people fit every condition, and which trade-off adds the most? |
| | Pipeline board | Where is everyone we contacted, by stage? Drag a card to another column when someone replies, says yes or drops out, and every view updates. Moves stay in your browser and can be undone. |
| | Funnel planner | To make N hires, how many people do we need to contact? |
| **People** | Candidates | Search and filter the whole pool. Click any name for a full profile. |
| | Matches | Who are the best matches, with the score broken into visible parts? |
| | Follow-ups | Who needs a nudge today, whose reply is waiting on us, and which channel works? |
| | Notice-period watch | Who said yes but has not joined yet, how risky each one is, why, and what to do next. Red means call today. |
| **Business** | Fees & forecast | How much fee is at stake, already accepted, at risk, and likely? |
| | Founder update | A weekly note ready to send to the founder. |
| **Data** | Your data | Download the dataset or the template, or upload your own file. |
| | How it works | Every rule and weight, in plain words. |

<table>
<tr>
<td width="50%"><b>Brief check</b>: who survives each condition, and live sliders to test a trade-off before taking it to the founder.<br><br><img src="docs/assets/brief.webp" alt="Brief check"></td>
<td width="50%"><b>Tasks</b>: today's tasks grouped by urgency, with a 7-day strip to see what is coming.<br><br><img src="docs/assets/today.webp" alt="Tasks"></td>
</tr>
<tr>
<td width="50%"><b>Search health</b>: each stage of the funnel against a benchmark, with one specific fix for the weakest stage.<br><br><img src="docs/assets/health.webp" alt="Search health"></td>
<td width="50%"><b>Notice-period watch</b>: everyone who accepted but has not joined, with the risk, the reasons and the next step on one card.<br><br><img src="docs/assets/notice.webp" alt="Notice-period watch"></td>
</tr>
<tr>
<td colspan="2"><b>Pipeline board</b>: drag a card from one column to the next as replies come in; tasks, search health, the forecast and the notice watch update straight away.<br><br><img src="docs/assets/board.webp" alt="Pipeline board"></td>
</tr>
</table>

---

## What it finds in the sample

**The scenario.** Kestrel Credit (fictional) is a Series A lender in Bengaluru. Its founder wants an analytics, finance and strategy team: **6 hires across 5 roles**, worth **₹16.4L in fees** if every role fills at the middle of its pay band. The pool has **900 passive candidates**.

| Search | What the console sees | What it recommends |
|---|---|---|
| **Senior Manager, Analytics** | **Nobody** in the pool of 900 meets every condition (8+ years, ex-unicorn, ₹30–36L) | Show the founder the count. 5+ years judged on outcomes, without the unicorn rule, gives **7** |
| **Data Analyst** | **24% reply** (17 of 70) against a 50% benchmark, and only **3** people fit at ₹7–9L | Raise the top of the band by 20%, which gives **16**, and sharpen the message |
| **Strategy Analyst** | The founder said **no to all 9** profiles | A 20-minute call to rewrite the brief, not more sourcing |
| **Finance Analyst** | **6 profiles** have waited 5 days for feedback | Ask for a yes or no by tomorrow |
| **Business Analyst (2)** | **2 offers accepted**, ₹4.8L in fees | One is **High risk (55)**: call today, and get a founder call this week |

**Across all searches:**
- **Outreach:** 320 people contacted with 735 messages and calls. **142 replied (44%).**
- **Reply rate per message:** email 18%, WhatsApp 24%, call 16%. No single channel comes close to half; the three-step sequence does the work.
- **Money:** ₹4.8L on accepted offers, of which ₹2.3L is at risk.
- **Forecast:** about **3.5 of 6 hires** and **₹9.2L** in expected fees if nothing changes.
- **Tasks:** 9 actions today.

---

## Use your own data

The console is not tied to the sample. Upload a workbook in the same layout, and every view recalculates for your client, roles and candidates.

1. Download the [blank template](docs/data/hiring_command_center_template.xlsx), or the [synthetic dataset](docs/data/hiring_command_center_dataset.xlsx) to see a complete example.
2. Fill in **Roles** (the briefs) and **Candidates** (the pool). These two sheets alone power Brief check, Matches and Candidates.
3. Add **Pipeline** (where each contacted person stands) and **Touches** (every message and reply) to unlock the rest.
4. Open the console, go to **Your data**, and upload.

| Sheet | Required | What goes in it |
|---|:---:|---|
| Roles | ✓ | One row per role: openings, years, pay band, city, must-have and nice-to-have skills |
| Candidates | ✓ | One row per person: years, current and expected pay, city, notice period, skills |
| Pipeline | | One row per person contacted for a role: stage, key dates, offer details |
| Touches | | One row per message or reply: date, channel |
| Client | | Client name, founder, the "today" date used for the analysis |

**Built to handle real files:**
- Column names are matched loosely, so capitals, spaces and column order don't matter.
- Dates can be YYYY-MM-DD, DD/MM/YYYY or Excel dates.
- Blank optional cells get sensible defaults, and the console tells you which ones it filled.
- A row with a blank required field is skipped and listed, so you can fix it.

**Your file stays private.** It is read inside your browser and never uploaded anywhere. Every column is explained in the workbook's *Data dictionary* sheet.

---

## How it works

```mermaid
flowchart LR
    A[Synthetic sample<br/>seed 2026] --> C
    B[Your Excel / CSV] --> V[Validate and clean<br/>errors, warnings, defaults] --> C
    C[(Dataset)] --> E[engine.js<br/>one source of truth]
    E --> UI[Console<br/>15 views]
    E --> R[scripts/report.js]
    E --> K[scripts/check.js<br/>docs must match engine]
```

- **One engine.** [`docs/engine.js`](docs/engine.js) generates the sample, validates uploads, and computes every number. The page and the scripts run the same file, so the demo, this README and the case write-up cannot disagree.
- **No server, no install.** It is a static page with plain JavaScript and no framework. Excel files are read and written in the browser with SheetJS, and a local copy of SheetJS is included.
- **Explainable by design.** Every score and alert is a rule a founder can read. There is no black box between the data and the recommendation.

---

## The rules

<details>
<summary><b>Match score (0–100)</b></summary>

Must-have skills 35 · nice-to-have 10 · experience 20 · pay fit 15 · location 10 · domain 10. Name and college never count. The weights can be changed in the Matches view, and the score is always rescaled to 100.
</details>

<details>
<summary><b>Search health</b></summary>

Each stage is compared with a benchmark: reply 50%, interested 50%, sent to founder 45%, founder yes 50%, offer 25%, accept 75%. Below half the benchmark is *Stuck*; below three quarters is *Watch*. A stage is judged only once 8 or more people have reached it.
</details>

<details>
<summary><b>Brief check</b></summary>

Starts from the whole pool and removes everyone who fails each condition in turn. If fewer than 5 people per opening survive, the brief needs a rethink. It then tests one trade-off at a time, such as a wider pay band, remote work, fewer years or one less must-have, and counts who fits.
</details>

<details>
<summary><b>Notice-period risk (0–100)</b></summary>

No contact for 7+ days +30 · would consider a counteroffer +30 (unsure +20) · 90-day notice +15 · pay rise under 25% +15 · no founder call since the offer +10. 50 or more is High; 25–49 is Medium.
</details>

<details>
<summary><b>Forecast</b></summary>

Each person's chance of joining is the benchmark rates for the stages still ahead of them × an 85% join rate. These are added up per role, capped at the number of openings, and priced at the middle of the pay band × 15%.
</details>

---

## Trust: how the numbers are checked

Every figure in this README and in [CASE.md](CASE.md) is checked against the engine.

```bash
node scripts/report.js      # prints every figure the docs quote
node scripts/check.js       # fails if README.md or CASE.md quote a number the engine does not produce
node scripts/roundtrip.js   # sample → Excel → back again: proves the numbers are identical
```

Current status: **30 of 30 figures match**, and the Excel round trip gives identical results. To run the console locally, open `docs/index.html` in a browser.

---

## Limits

- **The sample's problems were planted on purpose,** so the console has something to catch. The benchmarks are rough industry figures, not one firm's data.
- **Scores are rules, not a trained model,** because a founder or recruiter has to be able to check them.
- **Messages are templates.** In real use, an AI model would draft outreach and read replies, a person would approve anything before it is sent, and the data would come straight from the hiring and outreach tools instead of a spreadsheet.

---

## Project structure

```
docs/
├── index.html                    the console (GitHub Pages serves this folder)
├── engine.js                     sample generator, validation, every calculation, Excel layout
├── vendor/xlsx.full.min.js       SheetJS 0.18.5 (local fallback)
├── assets/                       screenshots
└── data/
    ├── hiring_command_center_dataset.xlsx    synthetic dataset with About and Data dictionary sheets
    ├── hiring_command_center_template.xlsx   blank template, one example row per sheet
    └── csv/                                  the same data as CSV
scripts/
├── report.js     prints every figure
├── check.js      docs must match the engine
├── roundtrip.js  Excel round-trip test
├── export_sheets.js + make_excel.py   rebuild the Excel files
CASE.md                           one-page case write-up
Hiring_Command_Center_Case_Rohit_Vinod.pdf   the same case as a PDF
```

---

<div align="center">

Built by **Rohit Vinod** · [Portfolio](https://rohit-968.github.io/Rohit-968/) · [GitHub](https://github.com/Rohit-968)

Also see [**Drive Control Room**](https://github.com/Rohit-968/Drive-control-room_AI-campus-hiring), which automates a campus hiring drive. Hiring Command Center covers the other side of hiring: an account manager running searches for a founder.

</div>
