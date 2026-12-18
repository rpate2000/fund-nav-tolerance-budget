# Budget the NAV Break

**Decision:** Which fund-days need review before NAV release when positive and negative security mark differences can cancel out? On the 216 fund-day synthetic evaluation sample, **94 require review** at the baseline. Tightening the caps from 2 net bps, 9 gross bps and 2 stale marks to 1 net bps, 7 gross bps and zero stale marks raises review volume to **174**, an increase of 80 fund-days. This is a workload comparison, not an error-prevention or investment-performance claim.

**Start here:** [Excel model](Fund-NAV-Tolerance.xlsx) · [Interactive demo](https://rydham-ops-dec18.vercel.app/fund-nav-tolerance-budget/) · [Audit results](audit-output.json)

![Baseline heat map of absolute net versus gross pricing disagreement, with current caps and 94 of 216 fund-days held](docs/baseline.svg)

## Mechanism

For each fund/session/security snapshot, compare primary and challenge marks with fixed holdings. The reference mark times quantity supplies the denominator and the mark difference times quantity supplies signed valuation impact. Aggregate to fund/session and use:

- Net gap (bps) = sum of signed mark impacts / reference marked value × 10,000.
- Gross gap (bps) = sum of absolute impacts / same denominator × 10,000.
- Hold if any of absolute net gap, gross gap or stale marks exceeds the respective cap. Equality is permitted. Display reason priority: stale, gross, then net.

The Excel model opens at **Decision**. Update **Policy!C5:C7** to change the three limits; **Build** evaluates each fund-day, **Marks** contains the included synthetic sample and **Checks** reconciles counts. The demo additionally lets users change sleeve and last session, inspect the binned gap map and export the entire scoped evidence as CSV.

## Data, scale and reproduction

Run `python audit.py` with Python 3 and NumPy. Generator seed 9031 (NumPy default RNG). The full run generates **240 sessions × 250 funds × 100 security marks = 6,000,000 meaningful synthetic observations**, streamed in daily blocks; ordinal positions give the unique day/fund/security keys. Each observation includes integer quantity, reference and primary unit marks, and a simulated stale indicator. Sleeve is derived from fund ID modulo three; each sleeve has different mark-gap dispersion and stale propensity. A 20-session calendar pattern adds a shared stress shift. The generated corpus had 77,693 stale observations and signed change checksum 15,255,553,707 cents. Reference values and price signs were validated for each observation; absolute net cannot exceed gross for any fund-day. No employer, broker or client records are used.

The regenerated demo/workbook input is a deliberate **216 fund-day aggregate sample** from funds 1–18 and sessions 229–240, not six million browser rows. Fields: session, fund, sleeve, net bps, gross bps, stale count, reference marked value in USD cents. Six decimal places are retained for basis-point inputs.

Regenerate the workbook from `sample.json` with `node build-workbook.mjs <absolute-project-directory>` from a workspace where `@oai/artifact-tool` is resolvable. Run the demo locally via `python -m http.server -d docs 8000` and open `http://localhost:8000`. Run `node verify.cjs` for browser model parity and edge tests.

## Tested evidence and limits

- Recalculated the workbook with its spreadsheet authoring engine for baseline, combined tighter policy and reset. Observed 216/94/122, then 216/174/42, then the baseline again. Checks recomputed to zero; exported formula caches inspected. Microsoft Excel Desktop was not executed.
- Data scope and policies are synthetic; no cash, fees, accruals, shares-outstanding, FX, fair-value committee override or valuation hierarchy is modeled. It is a mark-quality triage model, not generally accepted NAV or fair-value reporting.
- The baseline image is an analytical browser companion graphic, not an Excel screenshot.

| Skill | Working evidence |
|---|---|
| Excel scenario and control modeling | [Workbook](Fund-NAV-Tolerance.xlsx), Policy → Build → Decision |
| Fund accounting analytics and valuation controls | [Audit](audit.py), signed/net versus gross deterioration |
| Synthetic data engineering | [Generator](audit.py), seeded mark and stale-event model |
| Dashboard design | [Browser companion](docs/index.html), binned net-to-gross map and scenario differences |
| UAT / reconciliation | [Workbook builder tests](build-workbook.mjs), [JS parity tests](verify.cjs) |

## Dashboard redesign

The release terminal leads with signed-versus-gross exposure, has a separate scenario rail, and lets readers show held or clear evidence without changing the scope of the CSV.

[Open the redesigned dashboard](https://rydham-ops-dec18.vercel.app/fund-nav-tolerance-budget/) · [Design notes](docs/design-notes.md)
