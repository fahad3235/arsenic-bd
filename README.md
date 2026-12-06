# Arsenic BD 💧

Offline bilingual (English / বাংলা) guide to **arsenic in Bangladesh's drinking water** — what arsenic is, how to read a test result, how to log and retest your own tube wells, which districts are worst affected, and how to get safe water. No account, no network, no server: everything runs in the browser and all personal data stays in `localStorage`.

> Factory run **#552** — 2026-12-06, 15:00 slot. Status: **BUILT_NOT_PUBLISHED** (build + tests complete and verified locally; repo creation + push pending — see Status).

- **Live site:** (pending — Pages not yet enabled)
- **Repo:** https://github.com/fahad3235/arsenic-bd

## Arsenic, in brief

- Arsenic occurs naturally in the delta's groundwater and dissolves out of the sediments. It has **no taste, no smell and no colour** — only a test can tell whether water is safe.
- The **WHO guideline is 10 µg/L**; **Bangladesh's national standard is 50 µg/L** — five times looser. A well can pass the Bangladesh standard and still be above the WHO guideline.
- Arsenic was **first confirmed in 1993** at Chamagram village, Baroghoria Union, Chapai Nawabganj. The BGS/DPHE national survey (2001) found **27% of shallow wells above 50 µg/L** and **46% above 10 µg/L**; only **~1% of deep wells** (over 150 m) exceeded the standard.
- In **2002–03, 4.75 million wells were tested and painted**: **3.3 million green** (safe) and **1.4 million red** (unsafe — do not drink). About 45% of wells were never tested.
- Exposure has fallen but stays large: **about 20 million people** drank water above the national standard in 2009 (about 45 million above the WHO guideline); **15.0 million above the standard and 24.3 million above the WHO guideline in 2019** (Pakkos et al., 2026). Arsenic is found in **61 of 64 districts**.
- **Boiling does NOT remove arsenic** — it kills germs but leaves the arsenic behind, and evaporation concentrates it. Long-term drinking causes skin darkening and rough spots on the palms and soles (arsenicosis), and raises the risk of skin, lung and bladder cancer, heart disease and diabetes.
- A **2021–22 DPHE re-test of 5.43 million wells found 13.91% above the limit**; the worst districts were Gopalganj (52.57%), Chandpur (51.35%), Cumilla (44.91%), Satkhira (40.85%) and Lakshmipur (34.22%).

## Features

1. **Guide** — what arsenic is, a 7-event timeline (1970s tube-well drive → 1993 discovery → 1998 BGS/DPHE survey → 2000 WHO emergency → 2002–03 red/green painting → 2009 MICS → 2019–22 update), 6 verified facts, the red/green paint explainer, and a health-effects note (labelled general information, not a diagnosis).
2. **Test checker** — enter a lab or field-kit result in µg/L → verdict **SAFE (≤10) / MEETS BD STANDARD, ABOVE WHO (10–50) / UNSAFE (>50) / VERY HIGH (>200)** with the right action for each band. Invalid input (negative, non-numeric, over 100,000) is rejected with a clear error.
3. **My wells** — log household tube wells (name, district, depth, latest test level, test date). Each well gets a safe/unsafe chip and a **retest date 12 months after the test date** (with an overdue flag). Summary counts, per-well delete, persisted across reloads.
4. **District risk** — the 12 worst-affected districts with their DPHE/BGS share of shallow wells above 50 µg/L (Chandpur 90%, Munshiganj 83%, Gopalganj 79%, Madaripur 69%, Noakhali 69%, Satkhira 67%, Cumilla 65%, Faridpur 65%, Shariatpur 65%, Bagerhat 60%, Meherpur 60%, Lakshmipur 56%) plus the 8 least-affected districts, with live search.
5. **Safe-water options** — 6 ways to get arsenic-safe water (switch to a tested safe well, deep tube well, arsenic removal filter, rainwater harvesting, pond sand filter, piped supply), each with how it works, its good points and what to watch out for. No prices are invented — costs are flagged as varying by place and supplier.
6. **Quiz** — 8 questions drawn only from the verified facts (WHO 10, BD 50, boiling, 1993, red paint, Chandpur, no taste/smell, 120 µg/L action), shuffled order and options, per-answer explanations, persisted best score.
7. **My data** — JSON export / strict import (malformed or wrong-shape JSON is rejected with a clear error) / typed-`DELETE` erase-all.
8. **EN / বাংলা toggle** — persisted, with Bengali digits throughout.

## Stack

- Plain HTML + CSS + JavaScript, no build step, no dependencies, no network requests.
- Data and pure logic in `js/data.js` (`window.ArsenicData`); UI in `js/app.js` (classic scripts — `file://` cannot load ES modules).
- Tests: `node tests/test.mjs` (unit, loads `data.js` in a `vm` context) and `node tests/smoke.mjs [1280|390]` (headless-Chrome smoke via raw CDP, no npm deps; auto-answers the erase `DELETE` prompt).

## Run it

```sh
# open in a browser (double-click index.html, or serve it)
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Test it

```sh
node tests/test.mjs        # unit tests
node tests/smoke.mjs 1280  # headless-Chrome smoke @ desktop
node tests/smoke.mjs 390   # headless-Chrome smoke @ mobile
```

## Sources

- WHO, *Arsenic* fact sheet — guideline value 10 µg/L; arsenic one of WHO's top 10 chemicals of concern.
- Flanagan et al., "Arsenic in tube well water in Bangladesh", *Bulletin of the World Health Organization* 2012 — 2009 MICS exposure (~20M above 50 µg/L, ~45M above 10 µg/L); BGS/DPHE 2001 survey shares.
- Pakkos, Alcamo & Shamsudduha, "An updated assessment of arsenic exposure and mitigation effectiveness in Bangladesh's household water supplies", *Water International* 2026 — 2019 exposure (15.0M above 50 µg/L, 24.3M above 10 µg/L).
- DPHE/BGS National Hydrochemical Survey 2001, via *Financial Express* / IWA Publishing — district percentages (Chandpur 90% … Lakshmipur 56%); least-affected districts; 61 of 64 districts affected.
- UNICEF Bangladesh, *Arsenic Mitigation in Bangladesh* — 2002–03 screening (4.75M tested, 3.3M green, 1.4M red; ~8.6M wells total).
- Human Rights Watch, "Bangladesh: 20 Million Drink Arsenic-Laced Water" (2016) — ~43,000 arsenic-related deaths a year (cited study); red/green painting; 5% of reviewed new government wells themselves contaminated.
- Prothom Alo (2022) — DPHE 2021–22 re-test: 5,430,880 wells, 13.91% above the limit; Gopalganj 52.57%, Chandpur 51.35%, Cumilla 44.91%, Satkhira 40.85%, Lakshmipur 34.22%.
- Wikibangla, "Arsenic Contamination in Bangladesh" — 1993 discovery at Chamagram, Baroghoria Union, Chapai Nawabganj; 8 arsenicosis patients in 1994.

## Limitations

- Test-result bands use the published WHO guideline (10 µg/L) and Bangladesh standard (50 µg/L); a field-kit result is approximate — confirm a borderline result with a lab test.
- District percentages are from the DPHE/BGS 2000 survey (the most complete published per-district table); the 2021–22 DPHE re-test shows the picture has improved, so treat the percentages as historical risk, not today's level.
- Retest guidance (once a year, and after floods) is standard practice, not a regulation.
- The app gives general information only. Skin signs or suspected arsenicosis need a doctor; suspected contamination should be reported to DPHE or the union office.

## Status

- **BUILT_NOT_PUBLISHED** — build + tests complete and verified locally (29/29 unit, 39/39 smoke @1280, 39/39 smoke @390, 0 console/page errors, 0 failed requests, 0 network requests; screenshots viewed at both widths). Repo creation + push pending (GitHub push approval card).
