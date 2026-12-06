// Unit tests for Arsenic BD. Run: node tests/test.mjs
// Exits 0 only if all pass.
// data.js is a classic browser script (file:// cannot load ES modules),
// so load it in a vm context with a fake window.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(
  readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'data.js'), 'utf8'),
  ctx);
const { FACTS, classifyResult, DISTRICTS, districtBand, TIMELINE, GUIDE_FACTS,
  OPTIONS, QUIZ, retestDue, daysUntil, I18N, toBn } = ctx.window.ArsenicData;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

// FACTS (verified 2026-12-06, see README Sources)
check('FACTS: WHO 10, BD 50, first detected 1993',
  FACTS.whoGuideline === 10 && FACTS.bdStandard === 50 && FACTS.firstDetectedYear === 1993);
check('FACTS: BGS/DPHE 2001 — 27% shallow >50, 46% >10, ~1% deep >50',
  FACTS.shallowOverBd2001 === 27 && FACTS.shallowOverWho2001 === 46 && FACTS.deepOverBd2001 === 1);
check('FACTS: 2002-03 painting — 4.75M tested, 3.3M green, 1.4M red, of 8.6M wells',
  FACTS.wellsTested2002 === 4750000 && FACTS.wellsGreen === 3300000
  && FACTS.wellsRed === 1400000 && FACTS.wellsTotal2008 === 8600000);
check('FACTS: exposure 2009 — 20M >50, 45M >10; 2019 — 15.0M >50, 24.3M >10',
  FACTS.exposedOverBd2009 === 20000000 && FACTS.exposedOverWho2009 === 45000000
  && FACTS.exposedOverBd2019 === 15000000 && FACTS.exposedOverWho2019 === 24300000);
check('FACTS: ~43,000 deaths/yr, 61 of 64 districts, deep wells >150 m',
  FACTS.deathsPerYear === 43000 && FACTS.districtsAffected === 61 && FACTS.deepWellDepthM === 150);
check('FACTS: 2021-22 re-test — 5,430,880 wells, 13.91% over the limit',
  FACTS.tested2021 === 5430880 && FACTS.overLimit2021Pct === 13.91);
check('FACTS: retest guidance 12 months', FACTS.retestMonths === 12);

// classifyResult — band boundaries
check('classify: 0/5/10 -> safe', classifyResult(0) === 'safe' && classifyResult(5) === 'safe' && classifyResult(10) === 'safe');
check('classify: 10.1/25/50 -> caution', classifyResult(10.1) === 'caution' && classifyResult(25) === 'caution' && classifyResult(50) === 'caution');
check('classify: 50.1/120/200 -> unsafe', classifyResult(50.1) === 'unsafe' && classifyResult(120) === 'unsafe' && classifyResult(200) === 'unsafe');
check('classify: 200.1/1000 -> severe', classifyResult(200.1) === 'severe' && classifyResult(1000) === 'severe');
check('classify: invalid -> null (NaN, negative, >100000, string)',
  classifyResult(NaN) === null && classifyResult(-1) === null && classifyResult(100001) === null && classifyResult('42') === null);

// DISTRICTS
check('DISTRICTS: 20 rows, 12 high + 8 low, unique names',
  DISTRICTS.length === 20
  && DISTRICTS.filter((d) => d.band === 'high').length === 12
  && DISTRICTS.filter((d) => d.band === 'low').length === 8
  && new Set(DISTRICTS.map((d) => d.name)).size === 20);
check('DISTRICTS: high rows carry DPHE/BGS % (Chandpur 90 ... Lakshmipur 56)',
  DISTRICTS.find((d) => d.name === 'Chandpur').pct === 90
  && DISTRICTS.find((d) => d.name === 'Munshiganj').pct === 83
  && DISTRICTS.find((d) => d.name === 'Gopalganj').pct === 79
  && DISTRICTS.find((d) => d.name === 'Lakshmipur').pct === 56
  && DISTRICTS.every((d) => d.band === 'high' ? d.pct >= 56 : d.pct === 0));
check('DISTRICTS: every row has EN + BN name and a valid band',
  DISTRICTS.every((d) => d.name && d.bn && (d.band === 'high' || d.band === 'low')));
check('DISTRICTS: low list matches the published least-affected set',
  ['Thakurgaon', 'Dinajpur', 'Panchagarh', 'Nilphamari', 'Natore', 'Lalmonirhat', 'Patuakhali', 'Barguna']
    .every((n) => DISTRICTS.some((d) => d.name === n && d.band === 'low')));
check('districtBand: >=60 high, 30-59 medium, <30 low',
  districtBand(90) === 'high' && districtBand(60) === 'high'
  && districtBand(59) === 'medium' && districtBand(30) === 'medium'
  && districtBand(29) === 'low' && districtBand(0) === 'low');

// TIMELINE + GUIDE_FACTS
check('TIMELINE: 7 events, 1970s -> 2019-22, all bilingual',
  TIMELINE.length === 7 && TIMELINE[0].year === '1970s' && TIMELINE[6].year === '2019–22'
  && TIMELINE.every((e) => e.year && e.en && e.bn));
check('GUIDE_FACTS: 6 facts, all bilingual, boiling myth included',
  GUIDE_FACTS.length === 6 && GUIDE_FACTS.every((f) => f.en && f.bn)
  && GUIDE_FACTS.some((f) => f.en.includes('Boiling does NOT remove arsenic')));

// OPTIONS
check('OPTIONS: 6 options, unique ids, bilingual how/pro/con',
  OPTIONS.length === 6 && new Set(OPTIONS.map((o) => o.id)).size === 6
  && OPTIONS.every((o) => o.en && o.bn && o.howEn && o.howBn && o.proEn && o.proBn && o.conEn && o.conBn));

// QUIZ
check('QUIZ: 8 questions, 4 options each, valid answer index, bilingual',
  QUIZ.length === 8
  && QUIZ.every((q) => q.optsEn.length === 4 && q.optsBn.length === 4
    && Number.isInteger(q.a) && q.a >= 0 && q.a < 4 && q.qEn && q.qBn && q.whyEn && q.whyBn));
check('QUIZ: answers match the verified facts (WHO 10, BD 50, 1993, red=unsafe, Chandpur)',
  QUIZ[0].a === 0 && QUIZ[1].a === 2 && QUIZ[2].a === 2 && QUIZ[3].a === 2
  && QUIZ[4].a === 1 && QUIZ[5].a === 1 && QUIZ[6].a === 2 && QUIZ[7].a === 2);

// retestDue / daysUntil
check('retestDue: 12 months after test date (2026-06-15 -> 2027-06-15)',
  retestDue('2026-06-15') === '2027-06-15');
check('retestDue: leap-day rolls to 2025-03-01 (2024-02-29 + 1 year)',
  retestDue('2024-02-29') === '2025-03-01');
check('retestDue: invalid date -> null', retestDue('not-a-date') === null);
check('daysUntil: tomorrow -> 1, today -> 0, yesterday -> -1',
  (() => {
    const iso = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
    return daysUntil(iso(1)) === 1 && daysUntil(iso(0)) === 0 && daysUntil(iso(-1)) === -1;
  })());
check('daysUntil: invalid -> null', daysUntil('garbage') === null);

// I18N + digits
check('I18N: en + bn both have every key the app uses',
  (() => {
    const keys = ['tagline', 'tabGuide', 'tabChecker', 'tabWells', 'tabDistricts', 'tabOptions', 'tabQuiz', 'tabData',
      'guideTitle', 'checkerTitle', 'checkerBtn', 'bandSafe', 'bandCaution', 'bandUnsafe', 'bandSevere',
      'wellsTitle', 'addWell', 'distTitle', 'optTitle', 'quizTitle', 'startQuiz', 'dataTitle', 'exportBtn',
      'eraseBtn', 'eraseConfirm', 'langBtn', 'footer', 'required', 'invalidNumber', 'invalidDate'];
    return keys.every((k) => typeof I18N.en[k] === 'string' && I18N.en[k].length > 0
      && typeof I18N.bn[k] === 'string' && I18N.bn[k].length > 0);
  })());
check('toBn: 0123456789 -> ০১২৩৪৫৬৭৮৯', toBn('0123456789') === '০১২৩৪৫৬৭৮৯' && toBn(50) === '৫০');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
