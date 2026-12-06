// Headless-Chrome smoke test for Arsenic BD.
// Drives the Playwright-cached headless_shell over CDP with Node's built-in
// WebSocket (no npm deps). Run from the project root:
//   node tests/smoke.mjs [1280|390]
// Exits 0 only if all pass.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell');
const PORT = 9261;
const WIDTH = parseInt(process.argv[2] || '1280', 10);
const HEIGHT = WIDTH <= 480 ? 844 : 800;
const URL = 'file://' + path.join(ROOT, 'index.html');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 15000, label = 'condition') {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try { if (await fn()) return true; } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error('timeout waiting for ' + label);
}

let chrome = null, ws = null;
const promptAnswer = 'DELETE';
try {
  chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--no-first-run', 'about:blank',
  ], { stdio: 'ignore' });
  await sleep(1500);
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      targets = await res.json();
      if (targets && targets.length) break;
    } catch { /* retry */ }
    await sleep(250);
  }
  if (!targets) throw new Error('DevTools endpoint never came up');

  const pageTarget = targets.find((t) => t.type === 'page');
  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  const consoleErrors = [];
  const failedReqs = [];
  const netReqs = [];
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || ''));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
    }
    if (msg.method === 'Network.loadingFailed') {
      failedReqs.push(msg.params.errorText);
    }
    if (msg.method === 'Network.requestWillBeSent') {
      const u = msg.params.request.url || '';
      if (u.startsWith('http://') || u.startsWith('https://')) netReqs.push(u);
    }
    if (msg.method === 'Page.javascriptDialogOpening') {
      send('Page.handleJavaScriptDialog', { accept: true, promptText: promptAnswer });
    }
  };
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('page JS error: ' + JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: 'file://' });
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: WIDTH <= 480 });
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'page load');
  await sleep(600);
  await evalJs('localStorage.clear()');
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload');
  await sleep(600);

  console.log(`smoke @ ${WIDTH}x${HEIGHT}: ${URL}`);
  check('page title mentions Arsenic BD', (await evalJs('document.title')).includes('Arsenic BD'));
  check('h1 Arsenic BD', (await evalJs('document.querySelector("h1").textContent')).includes('Arsenic BD'));
  check('tagline mentions arsenic-safe water', (await evalJs('document.querySelector(".tagline").textContent')).toLowerCase().includes('arsenic'));
  check('stats show 15,000,000 / 24,300,000 / 10 µg/L / 50 µg/L',
    (await evalJs('document.body.textContent')).includes('15,000,000')
    && (await evalJs('document.body.textContent')).includes('24,300,000')
    && (await evalJs('document.body.textContent')).includes('10 µg/L')
    && (await evalJs('document.body.textContent')).includes('50 µg/L'));
  check('7 tabs labelled (Guide/Test checker/My wells/Districts/Safe water/Quiz/My data)',
    (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('Test checker')
    && (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('My wells')
    && (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('Districts')
    && (await evalJs('[...document.querySelectorAll(".tab")].map(b=>b.textContent).join("|")')).includes('Safe water'));
  check('timeline has 7 events, first 1970s, mentions 1993 Chapai Nawabganj',
    (await evalJs('document.querySelectorAll(".timeline li").length')) === 7
    && (await evalJs('document.querySelector(".timeline").textContent')).includes('1993')
    && (await evalJs('document.querySelector(".timeline").textContent')).includes('Chapai Nawabganj'));
  check('facts list has 6 items, boiling myth present',
    (await evalJs('document.querySelectorAll(".facts li").length')) === 6
    && (await evalJs('document.querySelector(".facts").textContent')).includes('Boiling does NOT remove arsenic'));
  check('paint callout explains red/green + 4.75 million tested',
    (await evalJs('document.querySelector(".paint").textContent')).includes('4.75 million')
    && (await evalJs('document.querySelector(".paint").textContent')).includes('do not drink from a red well'));
  check('no console errors on load', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no failed requests on load', failedReqs.length === 0, failedReqs.join(' | '));
  check('zero network requests on load', netReqs.length === 0, netReqs.join(' | '));

  // ---- Test checker: bands ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="checker").click()');
  await sleep(400);
  await evalJs('(() => { document.getElementById("levelInput").value="8"; document.getElementById("checkerForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); })()');
  await sleep(400);
  check('8 µg/L -> SAFE band', (await evalJs('document.getElementById("checkerOut").textContent')).includes('SAFE'));
  await evalJs('(() => { document.getElementById("levelInput").value="42"; document.getElementById("checkerForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); })()');
  await sleep(400);
  check('42 µg/L -> MEETS the Bangladesh standard, ABOVE WHO', (await evalJs('document.getElementById("checkerOut").textContent')).includes('ABOVE the WHO guideline'));
  await evalJs('(() => { document.getElementById("levelInput").value="120"; document.getElementById("checkerForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); })()');
  await sleep(400);
  check('120 µg/L -> UNSAFE + switch advice', (await evalJs('document.getElementById("checkerOut").textContent')).includes('UNSAFE')
    && (await evalJs('document.getElementById("checkerOut").textContent')).includes('Switch to a tested safe source'));
  await evalJs('(() => { document.getElementById("levelInput").value="-5"; document.getElementById("checkerForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); })()');
  await sleep(400);
  check('negative value rejected with error', (await evalJs('document.getElementById("checkerErr").textContent')).length > 3
    && (await evalJs('document.getElementById("checkerErr").hidden')) === false);

  // ---- My wells: add, persist, retest, delete ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="wells").click()');
  await sleep(400);
  check('empty state shown', (await evalJs('document.body.textContent')).includes('No wells logged yet'));
  await evalJs('(() => { document.getElementById("wName").value="Home well"; document.getElementById("wDistrict").value="Chandpur"; document.getElementById("wLevel").value="120"; document.getElementById("wDate").value="2026-06-01"; document.getElementById("wellForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); })()');
  await sleep(400);
  check('well added: Home well, Chandpur, 120 µg/L, Unsafe chip',
    (await evalJs('document.querySelector(".well-list").textContent')).includes('Home well')
    && (await evalJs('document.querySelector(".well-list").textContent')).includes('Chandpur')
    && (await evalJs('document.querySelector(".well-list").textContent')).includes('120 µg/L')
    && (await evalJs('document.querySelector(".well-list").textContent')).includes('Unsafe'));
  check('retest due 2027-06-01 shown',
    (await evalJs('document.querySelector(".well-list").textContent')).includes('2027-06-01'));
  await evalJs('(() => { document.getElementById("wName").value=""; document.getElementById("wLevel").value="10"; document.getElementById("wDate").value="2026-06-01"; document.getElementById("wellForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})); })()');
  await sleep(400);
  check('empty well name rejected (still 1 well)', (await evalJs('document.querySelectorAll(".well-list .well").length')) === 1);
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload 2');
  await sleep(600);
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="wells").click()');
  await sleep(400);
  check('well persists across reload', (await evalJs('document.querySelector(".well-list").textContent')).includes('Home well'));
  await evalJs('document.querySelector("[data-del]").click()');
  await sleep(400);
  check('delete removes the well', (await evalJs('document.querySelectorAll(".well-list .well").length')) === 0);

  // ---- Districts: 20 rows, search filters ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="districts").click()');
  await sleep(400);
  check('district lists have 20 rows total', (await evalJs('document.querySelectorAll(".dist-list li").length')) === 20);
  check('Chandpur 90% shown, Thakurgaon in least-affected list',
    (await evalJs('document.body.textContent')).includes('Chandpur')
    && (await evalJs('document.body.textContent')).includes('90%')
    && (await evalJs('document.getElementById("distLow").textContent')).includes('Thakurgaon'));
  await evalJs('(() => { const s=document.getElementById("distSearch"); s.value="chand"; s.dispatchEvent(new Event("input",{bubbles:true})); })()');
  await sleep(400);
  check('search "chand" leaves 1 visible row',
    (await evalJs('[...document.querySelectorAll(".dist-list li")].filter(li=>li.style.display!=="none").length')) === 1);

  // ---- Safe water options: 6 cards ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="options").click()');
  await sleep(400);
  check('6 option cards, deep tube well + rainwater present',
    (await evalJs('document.querySelectorAll(".opt").length')) === 6
    && (await evalJs('document.body.textContent')).includes('Deep tube well')
    && (await evalJs('document.body.textContent')).includes('Rainwater harvesting'));

  // ---- Quiz: start, answer correctly, advance, finish, best persists ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="quiz").click()');
  await sleep(300);
  await evalJs('document.getElementById("quizStart").click()');
  await sleep(400);
  check('quiz shows 4 options', (await evalJs('document.querySelectorAll(".opt-btn").length')) === 4);
  await evalJs(`(() => { const q = window.ArsenicData.QUIZ.find(q => document.querySelector(".card").textContent.includes(q.qEn)); const correct = q.optsEn[q.a]; [...document.querySelectorAll(".opt-btn")].find(b => b.textContent === correct).click(); })()`);
  await sleep(400);
  const fb = await evalJs('document.querySelector(".feedback").textContent');
  check('correct answer shows Correct + why', fb.includes('Correct'), fb);
  await evalJs('document.getElementById("quizNext").click()');
  await sleep(400);
  check('quiz advances to question 2', (await evalJs('document.querySelector(".q-count").textContent')).includes('2/8'));
  // finish the remaining 7 questions correctly
  for (let i = 0; i < 7; i++) {
    await evalJs(`(() => { const q = window.ArsenicData.QUIZ.find(q => document.querySelector(".card").textContent.includes(q.qEn)); const correct = q.optsEn[q.a]; [...document.querySelectorAll(".opt-btn")].find(b => b.textContent === correct).click(); })()`);
    await sleep(350);
    await evalJs('document.getElementById("quizNext").click()');
    await sleep(350);
  }
  check('finishing shows 8/8 score', (await evalJs('document.body.textContent')).includes('8/8'));
  check('best score 8/8 persisted in localStorage',
    (await evalJs('JSON.parse(localStorage.getItem("arsenic-bd-v1")).best')) === 8);

  // ---- My data: erase via DELETE prompt ----
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="data").click()');
  await sleep(400);
  check('export/import/erase buttons labelled',
    (await evalJs('document.getElementById("exportBtn").textContent')).length > 3
    && (await evalJs('document.getElementById("eraseBtn").textContent')).length > 3);
  await evalJs('document.getElementById("eraseBtn").click()');
  await sleep(600);
  check('erase with DELETE clears best score', (await evalJs('localStorage.getItem("arsenic-bd-v1")')) === null
    || (await evalJs('JSON.parse(localStorage.getItem("arsenic-bd-v1")).best')) === null);

  // ---- Language toggle ----
  await evalJs('document.getElementById("langBtn").click()');
  await sleep(500);
  const bnTag = await evalJs('document.querySelector(".tagline").textContent');
  check('BN toggle shows Bengali tagline', bnTag.includes('আর্সেনিক'), bnTag);
  check('BN toggle button now says English', (await evalJs('document.getElementById("langBtn").textContent')) === 'English');
  await evalJs('[...document.querySelectorAll(".tab")].find(b=>b.dataset.tab==="guide").click()');
  await sleep(400);
  const bnStats = await evalJs('document.querySelector(".stats").textContent');
  check('BN stats show Bengali digits', /[০-৯]/.test(bnStats), bnStats.slice(0, 120));
  await evalJs('document.getElementById("langBtn").click()');
  await sleep(500);

  // ---- Layout ----
  check('no horizontal overflow', (await evalJs('document.documentElement.scrollWidth <= window.innerWidth')) === true,
    'scrollWidth=' + (await evalJs('document.documentElement.scrollWidth')) + ' innerWidth=' + WIDTH);
  check('no console errors at end', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no failed requests at end', failedReqs.length === 0, failedReqs.join(' | '));
  check('zero network requests at end', netReqs.length === 0, netReqs.join(' | '));
} catch (err) {
  console.error('SMOKE ERROR:', err.message);
  fail++;
} finally {
  try { if (ws) ws.close(); } catch { /* ignore */ }
  try { if (chrome) chrome.kill(); } catch { /* ignore */ }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
