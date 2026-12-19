/* A Small Interruption — the recipient experience.
   Answers live only in memory for the length of the visit. Nothing is stored or sent. */
(function () {
  'use strict';
  var SI = window.SI, A = SI.audio;
  var $ = function (s) { return document.querySelector(s); };
  var body = document.body;

  var cfg = null, answers = [], qi = 0;
  var runId = 0, pending = [], locked = false, fastType = false;
  var stageName = 'intro', hintTimer = null, isPreview = false;

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* Fill {name} / {sender}. Always uses textContent afterwards, so link content can never inject markup. */
  function fill(t) {
    return String(t == null ? '' : t)
      .replace(/\{name\}/gi, function () { return cfg.recipient || 'you'; })
      .replace(/\{sender\}/gi, function () { return cfg.sender || 'me'; });
  }
  function paragraphs(container, text) {
    container.textContent = '';
    String(text || '').split(/\n\s*\n/).forEach(function (block) {
      if (!block.trim()) return;
      var p = el('p');
      block.split('\n').forEach(function (line, i) {
        if (i) p.appendChild(document.createElement('br'));
        p.appendChild(document.createTextNode(line));
      });
      container.appendChild(p);
    });
  }

  /* Cancellable timing: every wait can be skipped (tap) or abandoned (Back / Start over). */
  function flush() { var p = pending.slice(); pending.length = 0; p.forEach(function (f) { f(); }); }
  function cancelRun() { runId++; flush(); return runId; }
  function sleep(ms) {
    return new Promise(function (res) {
      var t = setTimeout(done, ms);
      function done() {
        clearTimeout(t);
        var i = pending.indexOf(done);
        if (i >= 0) pending.splice(i, 1);
        res();
      }
      pending.push(done);
    });
  }

  /* ---------- screens ---------- */
  function show(name) {
    stageName = name;
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
      var on = screens[i].id === 's-' + name;
      screens[i].classList.toggle('active', on);
      screens[i].setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) screens[i].scrollTop = 0;
    }
    body.setAttribute('data-stage', name);
    $('#bar').classList.toggle('show', name === 'q');
    var focusEl = { intro: '#i-headline', q: '#q-text' }[name];
    if (focusEl) setTimeout(function () { try { $(focusEl).focus({ preventScroll: true }); } catch (e) {} }, 60);
    clearTimeout(hintTimer);
    $('#i-hint').classList.remove('show');
    if (name === 'intro') hintTimer = setTimeout(function () { $('#i-hint').classList.add('show'); }, 7000);
  }

  function apply(c) {
    cfg = c;
    document.title = c.siteTitle;
    SI.applyTheme(c, document.documentElement);
    A.configure(c.sound, c.musicUrl);
    $('#sound').hidden = !A.enabled();

    $('#i-kicker').textContent = fill(c.intro.kicker);
    $('#i-kicker').hidden = !c.intro.kicker.trim();
    $('#i-headline').textContent = fill(c.intro.headline);
    paragraphs($('#i-text'), fill(c.intro.text));
    $('#i-text').hidden = !c.intro.text.trim();
    $('#i-go').textContent = c.intro.button;
    $('#t-go').textContent = c.twistButton;

    var prog = $('#progress');
    prog.textContent = '';
    c.questions.forEach(function () { prog.appendChild(el('i')); });
    prog.setAttribute('aria-valuemax', c.questions.length);
  }

  /* ---------- 1 · intro ---------- */
  function goIntro() {
    cancelRun();
    locked = false;
    answers = []; qi = 0;
    body.classList.remove('twisting', 'dawn');
    $('#s-q .wrap').classList.remove('leaving');
    A.mood('intro');
    show('intro');
  }

  /* ---------- 2 · questions ---------- */
  function startQuestions() { answers = []; qi = 0; renderQuestion(); show('q'); }

  function renderQuestion() {
    var q = cfg.questions[qi], total = cfg.questions.length;
    locked = false;
    var wrap = $('#s-q .wrap');
    wrap.classList.remove('leaving', 'enter');

    $('#q-num').textContent = pad2(qi + 1) + ' / ' + pad2(total);
    $('#q-text').textContent = fill(q.q);

    var box = $('#q-options');
    box.textContent = '';
    q.options.forEach(function (o, i) {
      var b = el('button', 'opt');
      b.type = 'button';
      b.style.setProperty('--i', i);
      b.appendChild(el('span', 'opt-n', String.fromCharCode(65 + i)));
      b.appendChild(el('span', 'opt-t', fill(o.t)));
      b.addEventListener('click', function (e) { pick(i, e, b); });
      box.appendChild(b);
    });

    var wh = $('#q-whisper');
    wh.classList.remove('in');
    wh.textContent = '';
    var nx = $('#q-next');
    nx.hidden = true;
    nx.textContent = qi === total - 1 ? 'Continue →' : 'Next →';

    var prev = answers[qi];
    if (prev != null && q.options[prev]) {          /* arrived here via Back */
      mark(prev);
      wh.textContent = fill(q.options[prev].r);
      wh.classList.toggle('in', !!wh.textContent);
      nx.hidden = false;
    }

    var segs = $('#progress').children;
    for (var i = 0; i < segs.length; i++) segs[i].className = i < qi ? 'done' : i === qi ? 'cur' : '';
    $('#progress').setAttribute('aria-valuenow', qi + 1);

    void wrap.offsetWidth;
    wrap.classList.add('enter');
  }

  function mark(i) {
    var opts = $('#q-options').children;
    for (var k = 0; k < opts.length; k++) {
      opts[k].classList.toggle('chosen', k === i);
      opts[k].classList.toggle('dim', k !== i);
      opts[k].setAttribute('aria-pressed', k === i ? 'true' : 'false');
    }
  }

  function ripple(btn, e) {
    var r = btn.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2;
    var x = (e && e.clientX ? e.clientX : r.left + r.width / 2) - r.left - s / 2;
    var y = (e && e.clientY ? e.clientY : r.top + r.height / 2) - r.top - s / 2;
    var d = el('span', 'ripple');
    d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + x + 'px;top:' + y + 'px';
    btn.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 900);
  }

  function pick(i, e, btn) {
    if (locked) return;
    locked = true;
    answers[qi] = i;
    mark(i);
    ripple(btn, e);
    A.sfx('select');
    var r = fill(cfg.questions[qi].options[i].r).trim();
    var wh = $('#q-whisper');
    wh.textContent = r;
    void wh.offsetWidth;
    wh.classList.toggle('in', !!r);
    $('#q-next').hidden = false;
    var id = runId;
    sleep(r ? Math.min(3400, 1500 + r.length * 28) : 450).then(function () { if (id === runId) advance(); });
  }

  function advance() {
    var wrap = $('#s-q .wrap');
    wrap.classList.add('leaving');
    var id = cancelRun();
    sleep(320).then(function () {
      if (id !== runId) return;
      if (qi < cfg.questions.length - 1) { qi++; renderQuestion(); }
      else startAnalysis();
    });
  }

  /* ---------- 3 · the "analysis" and the twist ---------- */
  function analysisLines() {
    return cfg.analysis.lines.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      return fill(l).replace(/\{a(\d+)\}/gi, function (m, n) {
        var q = cfg.questions[n - 1], a = answers[n - 1];
        return q && q.options[a] ? q.options[a].t : '…';
      });
    });
  }
  function twistScenes() {
    return cfg.twist.split(/\n\s*\n/).map(function (s) {
      return s.split('\n').map(function (l) { return fill(l).trim(); }).filter(Boolean);
    }).filter(function (s) { return s.length; });
  }

  async function typeInto(p, text, id) {
    fastType = false;
    p.classList.add('typing');
    for (var i = 1; i <= text.length; i++) {
      if (fastType) break;
      p.textContent = text.slice(0, i);
      await sleep(text.length > 70 ? 12 : 20);
      if (id !== runId) return;
    }
    p.textContent = text;
    p.classList.remove('typing');
  }

  async function startAnalysis() {
    var id = cancelRun();
    var lines = analysisLines();
    if (!lines.length) { runTwist(id); return; }
    var box = $('#a-lines'), meter = $('#a-meter');
    box.textContent = '';
    box.classList.remove('out');
    meter.style.width = '0%';
    $('#a-title').textContent = fill(cfg.analysis.title);
    $('#a-title').hidden = !cfg.analysis.title.trim();
    show('analysis');
    await sleep(700); if (id !== runId) return;
    for (var i = 0; i < lines.length; i++) {
      var p = el('p', 'cl'), last = i === lines.length - 1;
      box.appendChild(p);
      await typeInto(p, lines[i], id); if (id !== runId) return;
      meter.style.width = Math.round(((i + 1) / lines.length) * 100) + '%';
      if (last && lines.length > 1) { p.classList.add('glitch'); A.sfx('glitch'); }
      await sleep(last ? 1700 : 620); if (id !== runId) return;
      p.classList.add('done');
    }
    box.classList.add('out');
    await sleep(900); if (id !== runId) return;
    runTwist(id);
  }

  async function runTwist(id) {
    var scenes = twistScenes();
    if (!scenes.length) { startLetter(); return; }
    var box = $('#t-scene'), go = $('#t-go');
    go.hidden = true; go.classList.remove('in');
    $('#t-skip').hidden = false;
    box.className = 'scene'; box.textContent = '';
    body.classList.add('twisting');
    show('twist');
    A.mood('twist'); A.sfx('thud');
    await sleep(1500); if (id !== runId) return;

    for (var s = 0; s < scenes.length; s++) {
      var lines = scenes[s], lastScene = s === scenes.length - 1;
      box.className = 'scene'; box.textContent = '';
      var els = lines.map(function (t, i) {
        var p = el('p', 'tl' + (lastScene && i === lines.length - 1 ? ' final' : ''), t);
        box.appendChild(p);
        return p;
      });
      for (var i = 0; i < els.length; i++) {
        await sleep(i === 0 ? 120 : 1600); if (id !== runId) return;
        void els[i].offsetWidth;
        els[i].classList.add('in');
        A.sfx('line');
      }
      if (lastScene) break;
      await sleep(Math.min(5200, 1800 + lines.join('').length * 42)); if (id !== runId) return;
      box.classList.add('out');
      await sleep(950); if (id !== runId) return;
    }
    await sleep(1900); if (id !== runId) return;
    $('#t-skip').hidden = true;
    go.hidden = false;
    void go.offsetWidth;
    go.classList.add('in');
  }

  /* ---------- 4 · the letter ---------- */
  function startLetter() {
    cancelRun();
    body.classList.remove('twisting');
    body.classList.add('dawn');
    A.mood('letter');

    var greet = cfg.letter.greeting;
    if (!cfg.recipient && /\{name\}/i.test(greet)) greet = '';
    greet = fill(greet).trim();
    var g = $('#l-greet');
    g.textContent = greet; g.hidden = !greet;

    var bodyEl = $('#l-body');
    paragraphs(bodyEl, fill(cfg.letter.body));
    for (var i = 0; i < bodyEl.children.length; i++) bodyEl.children[i].classList.add('rv');
    if (bodyEl.children[0] && bodyEl.children[0].textContent.length <= 48) bodyEl.children[0].classList.add('lead');

    var cl = $('#l-closing'); cl.textContent = fill(cfg.letter.closing).trim(); cl.hidden = !cl.textContent;
    var sg = $('#l-sig'); sg.textContent = cfg.sender ? '— ' + cfg.sender : ''; sg.hidden = !cfg.sender;
    var fn = $('#l-final'); fn.textContent = fill(cfg.closingMessage).trim(); fn.hidden = !fn.textContent;

    var reply = $('#l-reply');
    if (cfg.replyLink) {
      reply.href = cfg.replyLink;
      reply.textContent = cfg.replyLabel;
      if (/^https?:/i.test(cfg.replyLink)) reply.target = '_blank'; else reply.removeAttribute('target');
      reply.hidden = false;
    } else reply.hidden = true;

    var rv = document.querySelectorAll('#s-letter .rv');
    var delay = 0.55;
    for (var k = 0; k < rv.length; k++) {
      rv[k].classList.remove('in');
      if (rv[k].hidden) continue;
      rv[k].style.transitionDelay = delay.toFixed(2) + 's';
      delay += k < 7 ? 0.65 : 0.5;
    }
    show('letter');
    A.sfx('chime');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { for (var k = 0; k < rv.length; k++) rv[k].classList.add('in'); });
    });
  }

  /* ---------- wiring ---------- */
  $('#i-go').addEventListener('click', function () { A.start(); startQuestions(); });
  $('#q-next').addEventListener('click', function () { if (stageName === 'q') advance(); });
  $('#t-go').addEventListener('click', startLetter);
  $('#l-again').addEventListener('click', goIntro);
  $('#back').addEventListener('click', function () {
    if (stageName !== 'q') return;
    cancelRun();
    if (qi === 0) goIntro(); else { qi--; renderQuestion(); }
  });
  $('#sound').addEventListener('click', function () {
    var m = A.toggle();
    $('#sound').classList.toggle('muted', m);
  });
  /* tap anywhere during the reveal to move faster */
  $('#s-analysis').addEventListener('click', function () { fastType = true; flush(); });
  $('#s-twist').addEventListener('click', function (e) { if (e.target.id !== 't-go') flush(); });
  /* number keys pick answers on desktop */
  document.addEventListener('keydown', function (e) {
    if (stageName !== 'q' || locked || e.metaKey || e.ctrlKey || e.altKey) return;
    var n = parseInt(e.key, 10);
    var opts = $('#q-options').children;
    if (n >= 1 && n <= opts.length) opts[n - 1].click();
  });
  /* first tap anywhere unlocks audio (mobile browsers require a gesture) */
  ['pointerdown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { A.start(); }, { once: true, passive: true });
  });

  /* soft light that follows the finger / pointer */
  (function () {
    var g = $('#glow'), mx = 0.5, my = 0.38, tx = 0.5, ty = 0.38, on = false;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function step() {
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
      g.style.setProperty('--mx', mx.toFixed(4)); g.style.setProperty('--my', my.toFixed(4));
      if (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) requestAnimationFrame(step); else on = false;
    }
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX / window.innerWidth; ty = e.clientY / window.innerHeight;
      if (!on) { on = true; requestAnimationFrame(step); }
    }, { passive: true });
  })();

  /* ---------- boot ---------- */
  function prefill() { answers = cfg.questions.map(function () { return 0; }); }

  function start(c, stage) {
    apply(c);
    answers = []; qi = 0;
    body.classList.remove('twisting', 'dawn');
    if (stage && stage !== 'intro' && stage !== 'q') prefill();
    if (stage === 'q') startQuestions();
    else if (stage === 'analysis') startAnalysis();
    else if (stage === 'twist') runTwist(cancelRun());
    else if (stage === 'letter') startLetter();
    else goIntro();
  }

  function boot() {
    cancelRun();
    var h = SI.parseHash();
    isPreview = h.pv === '1';
    var c = h.c ? SI.decode(h.c) : null;
    if (c) { start(c, h.s); return; }
    /* No link data: use the sender's own Studio draft saved in this browser (recipients have none). */
    var draft = SI.loadDraft();
    if (draft && Object.keys(SI.patchOf(draft)).length) { start(draft, h.s); return; }
    /* No draft either: use config.json if the sender deployed one, else the built-in defaults. */
    var done = false;
    function finish(patch) { if (done) return; done = true; start(SI.build(patch || {}), h.s); }
    var timer = setTimeout(function () { finish(null); }, 4000);
    try {
      fetch('config.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { clearTimeout(timer); finish(j); })
        .catch(function () { clearTimeout(timer); finish(null); });
    } catch (e) { clearTimeout(timer); finish(null); }
  }

  window.addEventListener('hashchange', boot);
  boot();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !isPreview && window.top === window.self) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
