// Arsenic BD — UI. Classic scripts (file:// cannot load ES modules).
(function () {
  'use strict';
  var D = window.ArsenicData;
  var LS_KEY = 'arsenic-bd-v1';
  var TABS = ['guide', 'checker', 'wells', 'districts', 'options', 'quiz', 'data'];

  var state = load();
  var lang = state.lang || 'en';
  var tab = 'guide';
  var quiz = null; // {order:[], idx:0, score:0, answered:false, picked:null}

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return { lang: 'en', wells: [], best: null };
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return { lang: 'en', wells: [], best: null };
      return { lang: s.lang === 'bn' ? 'bn' : 'en', wells: Array.isArray(s.wells) ? s.wells : [], best: typeof s.best === 'number' ? s.best : null };
    } catch (e) { return { lang: 'en', wells: [], best: null }; }
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function t(k) { return D.I18N[lang][k] || D.I18N.en[k] || k; }
  function num(n) { return lang === 'bn' ? D.toBn(n) : String(n); }
  function fmt(n) {
    var s = Number(n).toLocaleString('en-US');
    return lang === 'bn' ? D.toBn(s) : s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function bandLabel(band) {
    return { safe: t('statusSafe'), caution: t('statusCaution'), unsafe: t('statusUnsafe'), severe: t('statusSevere') }[band] || band;
  }

  function renderTabs() {
    var nav = $('tabs');
    nav.innerHTML = TABS.map(function (id) {
      return '<button type="button" role="tab" data-tab="' + id + '" class="tab' + (tab === id ? ' active' : '') + '" aria-selected="' + (tab === id) + '">' + esc(t('tab' + id.charAt(0).toUpperCase() + id.slice(1))) + '</button>';
    }).join('');
    nav.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); render(); });
    });
    $('tagline').textContent = t('tagline');
    $('langBtn').textContent = t('langBtn');
    $('footer').textContent = t('footer');
  }

  function statCard(value, label) {
    return '<div class="stat"><div class="stat-v">' + value + '</div><div class="stat-l">' + esc(label) + '</div></div>';
  }

  function renderGuide() {
    var f = D.FACTS;
    var html = '<section><h2>' + esc(t('guideTitle')) + '</h2><p class="lead">' + esc(t('guideIntro')) + '</p>';
    html += '<div class="stats">'
      + statCard(fmt(f.exposedOverBd2019), lang === 'bn' ? 'জন (২০১৯) জাতীয় মানের ওপরে পানি পান করে' : 'people (2019) drink water above the national standard')
      + statCard(fmt(f.exposedOverWho2019), lang === 'bn' ? 'জন (২০১৯) WHO নির্দেশনার ওপরে' : 'people (2019) above the WHO guideline')
      + statCard(num(f.whoGuideline) + ' µg/L', lang === 'bn' ? 'WHO নির্দেশনা' : 'WHO guideline')
      + statCard(num(f.bdStandard) + ' µg/L', lang === 'bn' ? 'বাংলাদেশের জাতীয় মান' : 'Bangladesh national standard')
      + '</div>';
    html += '<h3>' + esc(t('timelineTitle')) + '</h3><ol class="timeline">'
      + D.TIMELINE.map(function (e) {
          return '<li><strong>' + esc(lang === 'bn' ? D.toBn(e.year) : e.year) + '</strong> — ' + esc(lang === 'bn' ? e.bn : e.en) + '</li>';
        }).join('') + '</ol>';
    html += '<h3>' + esc(t('factsTitle')) + '</h3><ul class="facts">'
      + D.GUIDE_FACTS.map(function (x) { return '<li>' + esc(lang === 'bn' ? x.bn : x.en) + '</li>'; }).join('') + '</ul>';
    html += '<div class="callout paint"><h3>' + esc(t('paintTitle')) + '</h3><p>' + esc(t('paintBody')) + '</p></div>';
    html += '<div class="callout health"><h3>' + esc(t('healthTitle')) + '</h3><p>' + esc(t('healthBody')) + '</p></div></section>';
    return html;
  }

  function renderChecker() {
    return '<section><h2>' + esc(t('checkerTitle')) + '</h2><p class="lead">' + esc(t('checkerIntro')) + '</p>'
      + '<form id="checkerForm" class="card" novalidate>'
      + '<label for="levelInput">' + esc(t('checkerLabel')) + '</label>'
      + '<input id="levelInput" type="number" inputmode="decimal" min="0" max="100000" step="any" placeholder="e.g. 42">'
      + '<p class="hint">' + esc(t('checkerHint')) + '</p>'
      + '<p class="error" id="checkerErr" role="alert" hidden></p>'
      + '<button type="submit" class="btn">' + esc(t('checkerBtn')) + '</button></form>'
      + '<div id="checkerOut" aria-live="polite"></div></section>';
  }

  function bandCard(band, ugl) {
    var title = { safe: t('bandSafe'), caution: t('bandCaution'), unsafe: t('bandUnsafe'), severe: t('bandSevere') }[band];
    var advice = { safe: t('safeAdvice'), caution: t('cautionAdvice'), unsafe: t('unsafeAdvice'), severe: t('severeAdvice') }[band];
    return '<div class="result band-' + band + '"><div class="result-v">' + num(ugl) + ' µg/L</div>'
      + '<div class="result-t">' + esc(title) + '</div><p>' + esc(advice) + '</p></div>';
  }

  function renderWells() {
    var safe = state.wells.filter(function (w) { return D.classifyResult(w.level) === 'safe'; }).length;
    var bad = state.wells.filter(function (w) { var b = D.classifyResult(w.level); return b === 'unsafe' || b === 'severe'; }).length;
    var html = '<section><h2>' + esc(t('wellsTitle')) + '</h2><p class="lead">' + esc(t('wellsIntro')) + '</p>';
    html += '<p class="summary">' + num(state.wells.length) + ' ' + esc(t('wellsSummary')) + ' · ' + num(safe) + ' ' + esc(t('safeCount')) + ' · ' + num(bad) + ' ' + esc(t('unsafeCount')) + '</p>';
    html += '<form id="wellForm" class="card" novalidate>'
      + '<div class="grid2">'
      + '<div><label for="wName">' + esc(t('wellName')) + '</label><input id="wName" type="text" maxlength="60" required></div>'
      + '<div><label for="wDistrict">' + esc(t('wellDistrict')) + '</label><select id="wDistrict">'
      + D.DISTRICTS.map(function (d) { return '<option value="' + esc(d.name) + '">' + esc(lang === 'bn' ? d.bn : d.name) + '</option>'; }).join('')
      + '<option value="Other">' + (lang === 'bn' ? 'অন্যান্য' : 'Other') + '</option></select></div>'
      + '<div><label for="wDepth">' + esc(t('wellDepth')) + '</label><input id="wDepth" type="number" min="1" max="1000" step="any" placeholder="120"></div>'
      + '<div><label for="wLevel">' + esc(t('wellLevel')) + '</label><input id="wLevel" type="number" min="0" max="100000" step="any" required placeholder="42"></div>'
      + '<div><label for="wDate">' + esc(t('wellDate')) + '</label><input id="wDate" type="date" required></div>'
      + '</div><p class="error" id="wellErr" role="alert" hidden></p>'
      + '<button type="submit" class="btn">' + esc(t('addWell')) + '</button></form>';
    if (!state.wells.length) {
      html += '<p class="empty">' + esc(t('noWells')) + '</p>';
    } else {
      html += '<ul class="well-list">' + state.wells.map(function (w, i) {
        var band = D.classifyResult(w.level);
        var due = D.retestDue(w.date);
        var days = due ? D.daysUntil(due) : null;
        var retest = '';
        if (due) {
          retest = days < 0
            ? '<span class="overdue">' + esc(t('retestOverdue')) + ' (' + num(-days) + ' ' + esc(t('days')) + ')</span>'
            : '<span>' + esc(t('retestIn')) + ' ' + num(days) + ' ' + esc(t('days')) + '</span>';
        }
        return '<li class="well band-' + band + '"><div class="well-top"><strong>' + esc(w.name) + '</strong>'
          + '<span class="chip">' + esc(bandLabel(band)) + '</span></div>'
          + '<div class="well-meta">' + esc(lang === 'bn' ? districtBn(w.district) : w.district)
          + (w.depth ? ' · ' + num(w.depth) + ' m' : '') + ' · ' + num(w.level) + ' µg/L · ' + esc(w.date) + '</div>'
          + '<div class="well-meta">' + esc(t('retestDue')) + ': ' + esc(due || '—') + ' ' + retest + '</div>'
          + '<button type="button" class="btn small danger" data-del="' + i + '">' + esc(t('delete')) + '</button></li>';
      }).join('') + '</ul>';
    }
    return html + '</section>';
  }
  function districtBn(name) {
    var d = D.DISTRICTS.find(function (x) { return x.name === name; });
    return d ? d.bn : name;
  }

  function renderDistricts() {
    var html = '<section><h2>' + esc(t('distTitle')) + '</h2><p class="lead">' + esc(t('distIntro')) + '</p>'
      + '<input id="distSearch" type="search" placeholder="' + esc(t('distSearch')) + '" aria-label="' + esc(t('distSearch')) + '">'
      + '<h3>' + esc(t('distHigh')) + '</h3><ul class="dist-list" id="distHigh">'
      + D.DISTRICTS.filter(function (d) { return d.band === 'high'; }).map(distRow).join('') + '</ul>'
      + '<h3>' + esc(t('distLow')) + '</h3><ul class="dist-list" id="distLow">'
      + D.DISTRICTS.filter(function (d) { return d.band === 'low'; }).map(distRow).join('') + '</ul></section>';
    return html;
  }
  function distRow(d) {
    var name = lang === 'bn' ? d.bn : d.name;
    var pct = d.pct > 0 ? '<span class="pct">' + num(d.pct) + '%</span><span class="pct-l">' + esc(t('distPct')) + '</span>' : '';
    return '<li data-name="' + esc(d.name.toLowerCase() + ' ' + d.bn) + '"><strong>' + esc(name) + '</strong> ' + pct + '</li>';
  }

  function renderOptions() {
    return '<section><h2>' + esc(t('optTitle')) + '</h2><p class="lead">' + esc(t('optIntro')) + '</p>'
      + '<div class="opt-grid">' + D.OPTIONS.map(function (o) {
          return '<article class="card opt"><h3>' + esc(lang === 'bn' ? o.bn : o.en) + '</h3>'
            + '<p><strong>' + esc(t('how')) + ':</strong> ' + esc(lang === 'bn' ? o.howBn : o.howEn) + '</p>'
            + '<p><strong>' + esc(t('pros')) + ':</strong> ' + esc(lang === 'bn' ? o.proBn : o.proEn) + '</p>'
            + '<p><strong>' + esc(t('cons')) + ':</strong> ' + esc(lang === 'bn' ? o.conBn : o.conEn) + '</p></article>';
        }).join('') + '</div></section>';
  }

  function renderQuiz() {
    var html = '<section><h2>' + esc(t('quizTitle')) + '</h2><p class="lead">' + esc(t('quizIntro')) + '</p>';
    if (state.best !== null) html += '<p class="summary">' + esc(t('best')) + ': ' + num(state.best) + '/' + num(D.QUIZ.length) + '</p>';
    if (!quiz) {
      html += '<button type="button" class="btn" id="quizStart">' + esc(t('startQuiz')) + '</button>';
    } else if (quiz.idx >= quiz.order.length) {
      html += '<div class="card"><h3>' + esc(t('score')) + ': ' + num(quiz.score) + '/' + num(D.QUIZ.length) + '</h3>'
        + '<p>' + esc(t('best')) + ': ' + num(state.best) + '/' + num(D.QUIZ.length) + '</p>'
        + '<button type="button" class="btn" id="quizAgain">' + esc(t('playAgain')) + '</button></div>';
    } else {
      var q = D.QUIZ[quiz.order[quiz.idx]];
      html += '<div class="card"><p class="q-count">' + (lang === 'bn' ? 'প্রশ্ন ' : 'Question ') + num(quiz.idx + 1) + '/' + num(D.QUIZ.length) + '</p>'
        + '<h3>' + esc(lang === 'bn' ? q.qBn : q.qEn) + '</h3><div class="opts">'
        + (lang === 'bn' ? q.optsBn : q.optsEn).map(function (o, i) {
            var cls = 'opt-btn';
            if (quiz.answered) {
              if (i === q.a) cls += ' right';
              else if (i === quiz.picked) cls += ' wrong';
            }
            return '<button type="button" class="' + cls + '" data-opt="' + i + '"' + (quiz.answered ? ' disabled' : '') + '>' + esc(o) + '</button>';
          }).join('') + '</div>';
      if (quiz.answered) {
        html += '<p class="feedback ' + (quiz.picked === q.a ? 'good' : 'bad') + '">' + esc(quiz.picked === q.a ? t('correct') : t('wrong')) + ' — ' + esc(t('whyLabel')) + ': ' + esc(lang === 'bn' ? q.whyBn : q.whyEn) + '</p>'
          + '<button type="button" class="btn" id="quizNext">' + esc(quiz.idx + 1 === D.QUIZ.length ? t('finishQ') : t('nextQ')) + '</button>';
      }
      html += '</div>';
    }
    return html + '</section>';
  }

  function renderData() {
    return '<section><h2>' + esc(t('dataTitle')) + '</h2><p class="lead">' + esc(t('dataIntro')) + '</p>'
      + '<div class="card"><button type="button" class="btn" id="exportBtn">' + esc(t('exportBtn')) + '</button> '
      + '<button type="button" class="btn" id="importBtn">' + esc(t('importBtn')) + '</button> '
      + '<button type="button" class="btn danger" id="eraseBtn">' + esc(t('eraseBtn')) + '</button>'
      + '<p class="hint" id="dataMsg" aria-live="polite"></p></div></section>';
  }

  function render() {
    renderTabs();
    var main = $('main');
    var html = { guide: renderGuide, checker: renderChecker, wells: renderWells, districts: renderDistricts, options: renderOptions, quiz: renderQuiz, data: renderData }[tab]();
    main.innerHTML = html;
    wire();
  }

  function showErr(id, msg) {
    var el = $(id);
    if (!el) return;
    el.textContent = msg; el.hidden = !msg;
  }

  function wire() {
    if (tab === 'checker') {
      $('checkerForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = parseFloat($('levelInput').value);
        if (isNaN(v) || v < 0 || v > 100000) { showErr('checkerErr', t('invalidNumber')); return; }
        showErr('checkerErr', '');
        var band = D.classifyResult(v);
        $('checkerOut').innerHTML = bandCard(band, v);
      });
    }
    if (tab === 'wells') {
      $('wellForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var name = $('wName').value.trim();
        var level = parseFloat($('wLevel').value);
        var date = $('wDate').value;
        if (!name) { showErr('wellErr', t('required')); return; }
        if (isNaN(level) || level < 0 || level > 100000) { showErr('wellErr', t('invalidNumber')); return; }
        if (!date || isNaN(new Date(date + 'T00:00:00').getTime())) { showErr('wellErr', t('invalidDate')); return; }
        showErr('wellErr', '');
        var depth = parseFloat($('wDepth').value);
        state.wells.push({ name: name, district: $('wDistrict').value, depth: isNaN(depth) ? null : depth, level: level, date: date });
        save(); render();
      });
      document.querySelectorAll('[data-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.wells.splice(parseInt(b.getAttribute('data-del'), 10), 1);
          save(); render();
        });
      });
    }
    if (tab === 'districts') {
      $('distSearch').addEventListener('input', function () {
        var q = $('distSearch').value.trim().toLowerCase();
        document.querySelectorAll('.dist-list li').forEach(function (li) {
          li.style.display = !q || li.getAttribute('data-name').indexOf(q) !== -1 ? '' : 'none';
        });
      });
    }
    if (tab === 'quiz') {
      var start = $('quizStart');
      if (start) start.addEventListener('click', function () {
        var order = D.QUIZ.map(function (_, i) { return i; });
        for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
        quiz = { order: order, idx: 0, score: 0, answered: false, picked: null };
        render();
      });
      var again = $('quizAgain');
      if (again) again.addEventListener('click', function () { quiz = null; render(); });
      document.querySelectorAll('.opt-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          if (quiz.answered) return;
          quiz.picked = parseInt(b.getAttribute('data-opt'), 10);
          quiz.answered = true;
          if (quiz.picked === D.QUIZ[quiz.order[quiz.idx]].a) quiz.score++;
          render();
        });
      });
      var next = $('quizNext');
      if (next) next.addEventListener('click', function () {
        quiz.idx++; quiz.answered = false; quiz.picked = null;
        if (quiz.idx >= quiz.order.length) {
          if (state.best === null || quiz.score > state.best) { state.best = quiz.score; save(); }
        }
        render();
      });
    }
    if (tab === 'data') {
      $('exportBtn').addEventListener('click', function () {
        var blob = new Blob([JSON.stringify({ app: 'arsenic-bd', version: 1, exported: new Date().toISOString(), data: state }, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'arsenic-bd-backup.json'; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        $('dataMsg').textContent = t('exportDone');
      });
      $('importBtn').addEventListener('click', function () { $('importFile').click(); });
      $('eraseBtn').addEventListener('click', function () {
        var ans = window.prompt(t('eraseConfirm'));
        if (ans === null) return;
        if (ans.trim() === 'DELETE') {
          state = { lang: lang, wells: [], best: null };
          try { localStorage.removeItem(LS_KEY); } catch (e) {}
          quiz = null;
          $('dataMsg').textContent = t('erased');
          render();
        }
      });
    }
  }

  $('importFile').addEventListener('change', function () {
    var file = $('importFile').files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        if (!parsed || parsed.app !== 'arsenic-bd' || !parsed.data || !Array.isArray(parsed.data.wells)) throw new Error('bad shape');
        var d = parsed.data;
        state = { lang: d.lang === 'bn' ? 'bn' : 'en', wells: d.wells.filter(function (w) { return w && typeof w.name === 'string' && typeof w.level === 'number'; }), best: typeof d.best === 'number' ? d.best : null };
        lang = state.lang;
        save(); quiz = null;
        if (tab === 'data') { render(); $('dataMsg').textContent = t('importDone'); }
        else render();
      } catch (e) {
        if (tab === 'data') $('dataMsg').textContent = t('importBad');
      }
      $('importFile').value = '';
    };
    reader.readAsText(file);
  });

  $('langBtn').addEventListener('click', function () {
    lang = lang === 'en' ? 'bn' : 'en';
    state.lang = lang;
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    save(); render();
  });

  document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  render();
})();
