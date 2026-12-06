# TEST_RESULTS.md — arsenic-bd (run #552, 2026-12-06 15:00 slot)

## Unit tests — `node tests/test.mjs`
29 passed, 0 failed (run 2026-12-06 ~15:10 +06).
- FACTS verified against sources (WHO 10 / BD 50 / 1993 / BGS-DPHE 2001 27%/46%/1% /
  2002-03 painting 4.75M tested, 3.3M green, 1.4M red / exposure 2009 20M+45M, 2019 15.0M+24.3M /
  ~43,000 deaths/yr, 61/64 districts, deep wells >150 m / 2021-22 re-test 5,430,880 wells, 13.91%).
- classifyResult band boundaries at 10 / 50 / 200 plus invalid-input rejection (NaN, negative,
  >100,000, string).
- DISTRICTS: 20 rows (12 high + 8 low), unique names, DPHE/BGS % on high rows, least-affected
  set matches the published list.
- TIMELINE 7 events, GUIDE_FACTS 6, OPTIONS 6 (unique ids, bilingual), QUIZ 8 (4 options,
  valid answer index, answers match the verified facts).
- retestDue: 12 months on (2026-06-15 -> 2027-06-15; leap-day 2024-02-29 -> 2025-03-01);
  daysUntil tomorrow/today/yesterday = 1/0/-1. One real bug found and fixed during testing:
  local-midnight parsing shifted the retest date a day in UTC — switched to UTC math.
- I18N: every app-used key present in both en and bn; toBn digit conversion verified.

## Headless-Chrome smoke — `node tests/smoke.mjs 1280` and `390`
39 passed, 0 failed at both widths (run 2026-12-06 ~15:12 +06, raw CDP, headless_shell-1187, file://).
- Load: title/h1/tagline, stats (15,000,000 / 24,300,000 / 10 µg/L / 50 µg/L), 7 tabs labelled,
  7-event timeline (1993 Chapai Nawabganj), 6 facts incl. boiling myth, paint callout
  (4.75 million tested, red-well warning). 0 console errors, 0 failed requests, 0 network requests.
- Checker: 8 -> SAFE, 42 -> MEETS BD STANDARD ABOVE WHO, 120 -> UNSAFE + switch advice,
  negative value rejected with visible error.
- Wells: empty state; add Home well / Chandpur / 120 µg/L / 2026-06-01 -> Unsafe chip,
  retest due 2027-06-01; empty name rejected (still 1 well); persists across reload; delete removes it.
- Districts: 20 rows; Chandpur 90%; Thakurgaon in least-affected list; search "chand" -> 1 visible row.
- Options: 6 cards (deep tube well, rainwater harvesting present).
- Quiz: 4 options; correct answer -> Correct + why; advances to Q2; all 8 answered correctly ->
  8/8 score; best 8/8 persisted in localStorage.
- Data: export/import/erase labelled; erase via DELETE prompt clears stored data.
- Language: BN toggle shows Bengali tagline, button flips to English, stats show Bengali digits.
- Layout: no horizontal overflow at 1280 or 390.
- One test-harness fix: the BN-stats check ran while on the Data tab where .stats does not
  exist — moved the check after switching to the Guide tab (app code unchanged).

## Screenshots (viewed)
- /tmp/arsenic-1280.png and /tmp/arsenic-390.png — Guide tab renders cleanly at both widths:
  header, 7 tabs, 4 stat cards, timeline cards, no overflow, no clipped text.
