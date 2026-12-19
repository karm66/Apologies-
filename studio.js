/* A Small Interruption — Studio (sender-side panel).
   Drafts are kept in this browser's localStorage only. Nothing is uploaded anywhere. */
(function () {
  'use strict';
  var SI = window.SI;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var cfg = SI.loadDraft() || SI.defaults();
  var stage = 'intro', uid = 0;
  var saveT = 0, pvT = 0, toastT = 0;
  var chipBoxes = [];
  var sections = [];

  /* ---------- tiny DOM helper ---------- */
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function toast(msg) {
    var t = $('.toast');
    if (!t) { t = h('div', { class: 'toast', role: 'status' }); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }

  /* ---------- saving + preview ---------- */
  function setSaved(state) {
    var s = $('#saved');
    s.className = 'saved' + (state === 'ok' ? ' ok' : state === 'warn' ? ' warn' : '');
    s.textContent = state === 'ok' ? 'Saved on this device' : state === 'warn' ? "Can't save here — use Export" : 'Saving…';
  }
  function doSave() { setSaved(SI.saveDraft(cfg) ? 'ok' : 'warn'); }
  function changed() {
    setSaved('saving');
    clearTimeout(saveT); saveT = setTimeout(doSave, 350);
    clearTimeout(pvT); pvT = setTimeout(refreshPreview, 800);
  }
  window.addEventListener('pagehide', doSave);
  document.addEventListener('visibilitychange', function () { if (document.hidden) doSave(); });

  /* ---------- field builders ---------- */
  function field(label, o) {
    var id = 'f' + (++uid);
    var inp = o.area
      ? h('textarea', { id: id, rows: o.rows || 3, placeholder: o.ph || '', maxlength: o.max, spellcheck: 'true' })
      : h('input', { id: id, type: 'text', placeholder: o.ph || '', maxlength: o.max, autocomplete: 'off', autocapitalize: 'sentences' });
    inp.value = o.get() || '';
    inp.addEventListener('input', function () { o.set(inp.value); if (o.area) grow(inp); changed(); });
    if (o.change) inp.addEventListener('change', function () { o.change(inp); });
    var wrap = h('div', { class: 'field' }, [h('label', { for: id, text: label }), inp]);
    if (o.hint) wrap.appendChild(h('p', { class: 'hint', text: o.hint }));
    return wrap;
  }
  function section(num, title, sub, stg, open, build) {
    var body = h('div', { class: 'sec-body' });
    build(body);
    var d = h('details', { class: 'sec', 'data-stage': stg || '' }, [
      h('summary', {}, [h('span', { class: 'num', text: num }), h('span', { class: 'ttl' }, [h('b', { text: title }), h('small', { text: sub })])]),
      body
    ]);
    if (open) d.open = true;
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      [].forEach.call(d.querySelectorAll('textarea'), grow);
      if (stg) setStage(stg);
    });
    sections.push(d);
    return d;
  }

  /* ---------- sections ---------- */
  function buildBasics(b) {
    b.appendChild(h('div', { class: 'row2' }, [
      field("Recipient's name or nickname", { get: function () { return cfg.recipient; }, set: function (v) { cfg.recipient = v; }, ph: 'e.g. Aanya', max: 60, hint: "Used for the greeting at the top of the letter. Leave empty for no greeting." }),
      field('Your name or signature', { get: function () { return cfg.sender; }, set: function (v) { cfg.sender = v; }, ph: 'e.g. Rohan', max: 60, hint: 'Shown under the closing line. Leave empty to end with just the closing line.' })
    ]));
    b.appendChild(field('Website title', { get: function () { return cfg.siteTitle; }, set: function (v) { cfg.siteTitle = v; }, max: 80, hint: "The text on the browser tab. Link previews in chat apps stay deliberately generic (“A small interruption”) so nothing is spoiled before it's opened." }));

    var sw = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Visual theme' });
    function paintSw() { [].forEach.call(sw.children, function (b) { b.setAttribute('aria-pressed', b.dataset.k === cfg.theme ? 'true' : 'false'); }); }
    Object.keys(SI.THEMES).forEach(function (k) {
      var t = SI.THEMES[k];
      var btn = h('button', { type: 'button', class: 'sw', 'data-k': k, onclick: function () { cfg.theme = k; paintSw(); syncColor(); changed(); } }, [
        h('i', { style: 'background:linear-gradient(135deg,' + t.accent + ',rgb(' + t.glow + '))' }), t.label
      ]);
      sw.appendChild(btn);
    });
    var color = h('input', { type: 'color', 'aria-label': 'Custom accent colour' });
    function syncColor() { color.value = cfg.accent || SI.THEMES[cfg.theme].accent; }
    color.addEventListener('input', function () { cfg.accent = color.value; changed(); });
    syncColor(); paintSw();
    b.appendChild(h('div', { class: 'field' }, [
      h('span', { class: 'lbl', text: 'Visual theme' }), sw,
      h('div', { class: 'accent-row' }, [color, h('span', { class: 'hint', text: 'Optional: pick your own accent colour' }),
        h('button', { type: 'button', class: 'btn small', text: 'Use theme colour', onclick: function () { cfg.accent = ''; syncColor(); changed(); } })])
    ]));
  }

  function buildIntro(b) {
    b.appendChild(field('Small label above the headline', { get: function () { return cfg.intro.kicker; }, set: function (v) { cfg.intro.kicker = v; }, max: 80, hint: 'Leave empty to hide it.' }));
    b.appendChild(field('Opening headline', { area: true, rows: 2, get: function () { return cfg.intro.headline; }, set: function (v) { cfg.intro.headline = v; }, max: 200 }));
    b.appendChild(field('Supporting text', { area: true, rows: 4, get: function () { return cfg.intro.text; }, set: function (v) { cfg.intro.text = v; }, max: 1200, hint: 'Create curiosity without giving the purpose away. A blank line starts a new paragraph.' }));
    b.appendChild(field('Button label', { get: function () { return cfg.intro.button; }, set: function (v) { cfg.intro.button = v; }, max: 40 }));
  }

  function buildQuestions(b) {
    var list = h('div', { style: 'display:grid;gap:16px' });
    b.appendChild(h('p', { class: 'hint', text: 'Five to seven questions feels best. Each answer can have a short “whisper” — a quiet reply shown for a moment after it’s chosen.' }));
    b.appendChild(list);
    var add = h('button', { type: 'button', class: 'btn', text: '+ Add a question', onclick: function () {
      cfg.questions.push({ q: '', options: [{ t: '', r: '' }, { t: '', r: '' }] }); render(); changed();
    } });
    b.appendChild(add);

    function render() {
      list.textContent = '';
      var n = cfg.questions.length;
      add.disabled = n >= 10;
      cfg.questions.forEach(function (q, qi) {
        var card = h('div', { class: 'qcard' });
        card.appendChild(h('div', { class: 'qhead' }, [
          h('b', { text: 'QUESTION ' + (qi + 1) }),
          h('button', { type: 'button', class: 'tool', 'aria-label': 'Move question up', text: '↑', disabled: qi === 0, onclick: function () { swap(qi, qi - 1); } }),
          h('button', { type: 'button', class: 'tool', 'aria-label': 'Move question down', text: '↓', disabled: qi === n - 1, onclick: function () { swap(qi, qi + 1); } }),
          h('button', { type: 'button', class: 'tool del', 'aria-label': 'Delete question', text: '✕', disabled: n <= 1, onclick: function () { cfg.questions.splice(qi, 1); render(); changed(); } })
        ]));
        card.appendChild(field('Question', { area: true, rows: 2, ph: 'Write your question…', get: function () { return q.q; }, set: function (v) { q.q = v; }, max: 300 }));
        q.options.forEach(function (o, oi) {
          var box = h('div', { class: 'opt-edit' }, [
            h('div', { class: 'oh' }, [h('b', { text: String.fromCharCode(65 + oi) }), h('span', { text: 'Answer option' }),
              h('button', { type: 'button', class: 'tool del', 'aria-label': 'Delete answer option', text: '✕', disabled: q.options.length <= 2, onclick: function () { q.options.splice(oi, 1); render(); changed(); } })])
          ]);
          box.appendChild(h('input', { type: 'text', class: 'small-input', placeholder: 'Answer', maxlength: 200, 'aria-label': 'Answer text', autocomplete: 'off', value: o.t, oninput: function (e) { o.t = e.target.value; changed(); } }));
          box.appendChild(h('input', { type: 'text', class: 'small-input', placeholder: 'Whisper shown after choosing this (optional)', maxlength: 300, 'aria-label': 'Whisper reply', autocomplete: 'off', value: o.r, oninput: function (e) { o.r = e.target.value; changed(); } }));
          card.appendChild(box);
        });
        card.appendChild(h('button', { type: 'button', class: 'btn small', text: '+ Add answer option', disabled: q.options.length >= 6, onclick: function () { q.options.push({ t: '', r: '' }); render(); changed(); } }));
        list.appendChild(card);
      });
      [].forEach.call(list.querySelectorAll('textarea'), grow);
      refreshChips();
    }
    function swap(a, c) { var t = cfg.questions[a]; cfg.questions[a] = cfg.questions[c]; cfg.questions[c] = t; render(); changed(); }
    render();
  }

  function refreshChips() {
    chipBoxes.forEach(function (box) {
      box.textContent = '';
      cfg.questions.forEach(function (q, i) {
        box.appendChild(h('button', { type: 'button', class: 'chip', text: '{a' + (i + 1) + '}', title: 'Answer to question ' + (i + 1), onclick: function () {
          var ta = box._ta;
          if (!ta) return;
          var s = ta.selectionStart == null ? ta.value.length : ta.selectionStart, e = ta.selectionEnd == null ? s : ta.selectionEnd;
          ta.value = ta.value.slice(0, s) + '{a' + (i + 1) + '}' + ta.value.slice(e);
          ta.selectionStart = ta.selectionEnd = s + ('{a' + (i + 1) + '}').length;
          cfg.analysis.lines = ta.value; grow(ta); changed();
          try { ta.focus({ preventScroll: true }); } catch (x) {}
        } }));
      });
    });
  }

  function buildTwist(b) {
    b.appendChild(field('Title above the “analysis”', { get: function () { return cfg.analysis.title; }, set: function (v) { cfg.analysis.title = v; }, max: 80, hint: 'Leave empty to hide it.' }));
    var f = field('The “analysis” — one line per row', { area: true, rows: 8, get: function () { return cfg.analysis.lines; }, set: function (v) { cfg.analysis.lines = v; }, max: 2500,
      hint: 'These type out as if the site were studying the recipient. The last line should be the moment it starts to unravel. Leave empty to skip this step.' });
    b.appendChild(f);
    var chips = h('div', { class: 'chips' });
    chips._ta = f.querySelector('textarea');
    chipBoxes.push(chips);
    b.appendChild(h('div', { class: 'field' }, [h('span', { class: 'lbl', text: 'Echo their answers back' }), h('p', { class: 'chip-help', text: 'Tap to insert what they chose for a question, e.g. “You said: “{a2}””.' }), chips]));
    refreshChips();
    b.appendChild(field('The plot twist', { area: true, rows: 7, get: function () { return cfg.twist; }, set: function (v) { cfg.twist = v; }, max: 1500,
      hint: 'A blank line starts a new scene (the screen clears between scenes). Lines inside a scene appear one after another. The very last line is shown large.' }));
    b.appendChild(field('Button after the twist', { get: function () { return cfg.twistButton; }, set: function (v) { cfg.twistButton = v; }, max: 40 }));
  }

  function normaliseLink(v) {
    v = (v || '').trim();
    if (!v) return '';
    if (/^\+?[\d\s()-]{7,}$/.test(v)) return 'https://wa.me/' + v.replace(/\D/g, '');
    if (/^[^\s@:]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'mailto:' + v;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v) && /\./.test(v)) return 'https://' + v;
    return v;
  }

  function buildLetter(b) {
    b.appendChild(field('Greeting', { get: function () { return cfg.letter.greeting; }, set: function (v) { cfg.letter.greeting = v; }, max: 120, hint: 'Use {name} for the recipient’s name. It’s hidden automatically if you left the name empty.' }));
    b.appendChild(field('The apology', { area: true, rows: 12, get: function () { return cfg.letter.body; }, set: function (v) { cfg.letter.body = v; }, max: 6000,
      hint: 'Every word is yours to change. A blank line starts a new paragraph. If the first paragraph is short, it’s shown large — like an opening line.' }));
    b.appendChild(field('Closing line', { area: true, rows: 2, get: function () { return cfg.letter.closing; }, set: function (v) { cfg.letter.closing = v; }, max: 300 }));
    b.appendChild(field('Closing message', { area: true, rows: 3, get: function () { return cfg.closingMessage; }, set: function (v) { cfg.closingMessage = v; }, max: 600, hint: 'Shown beneath the letter. Leave empty to hide it.' }));
    b.appendChild(h('div', { class: 'sep' }));
    b.appendChild(h('div', { class: 'row2' }, [
      field('Reply link (optional)', { get: function () { return cfg.replyLink; }, set: function (v) { cfg.replyLink = v; }, ph: 'Your WhatsApp number, email or a link',
        hint: 'Adds a button so they can answer whenever they’re ready. Their reply happens in their own app — this site never sees it.',
        change: function (inp) { cfg.replyLink = normaliseLink(inp.value); inp.value = cfg.replyLink; changed(); } }),
      field('Reply button label', { get: function () { return cfg.replyLabel; }, set: function (v) { cfg.replyLabel = v; }, max: 40 })
    ]));
  }

  function buildSound(b) {
    var sel = h('select', { id: 'snd', 'aria-label': 'Sound' });
    [['off', 'Off'], ['effects', 'Soft sound effects only'], ['ambient', 'Ambient music + soft effects']].forEach(function (o) { sel.appendChild(h('option', { value: o[0], text: o[1] })); });
    sel.value = cfg.sound;
    sel.addEventListener('change', function () { cfg.sound = sel.value; changed(); });
    b.appendChild(h('div', { class: 'field' }, [h('label', { for: 'snd', text: 'Sound' }), sel,
      h('p', { class: 'hint', text: 'Sound only starts after the recipient’s first tap, and they get a mute button. The ambient pad is generated on the device — no files to load. In the preview, tap once inside it to hear it.' })]));
    b.appendChild(field('Your own music link (optional)', { get: function () { return cfg.musicUrl; }, set: function (v) { cfg.musicUrl = v; }, ph: 'https://…/song.mp3', hint: 'A direct link to an audio file, used instead of the generated pad when “Ambient” is chosen. Only use music you’re allowed to share.' }));
  }

  /* ---------- sharing, backup, privacy ---------- */
  function linkBase() {
    var u = new URL(location.href);
    u.hash = ''; u.search = '';
    u.pathname = u.pathname.replace(/studio(\.html)?$/, '');
    if (location.protocol === 'file:') u.pathname += 'experience.html';
    return u.href;
  }
  function makeLink() { return linkBase() + '#c=' + SI.encode(cfg); }

  function copy(text, ta) {
    function fallback() {
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); var ok = document.execCommand('copy'); toast(ok ? 'Link copied' : 'Press and hold the link to copy'); }
      catch (e) { toast('Press and hold the link to copy'); }
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast('Link copied'); }, fallback);
    else fallback();
  }

  function download(name, text) {
    var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function buildShare(b) {
    var warn = h('div', { class: 'note warn', hidden: true });
    var linkTa = h('textarea', { readonly: true, rows: 3, 'aria-label': 'Your share link' });
    var len = h('p', { class: 'hint' });
    var msg = h('input', { type: 'text', value: 'Hey — I made something for you. Open it when you have a couple of quiet minutes:', 'aria-label': 'Message to send with the link', autocomplete: 'off' });
    var out = h('div', { class: 'out-box', hidden: true }, [linkTa, len]);
    var btns = h('div', { class: 'btn-row' });
    out.appendChild(btns);
    out.appendChild(h('div', { class: 'field' }, [h('label', { text: 'Message that goes with the link' }), msg]));

    function gen() {
      var link = makeLink();
      linkTa.value = link; out.hidden = false;
      len.textContent = 'Link length: ' + link.length.toLocaleString() + ' characters' + (link.length > 3500 ? ' — long, but fine for WhatsApp and most apps. For a short clean link, use “Bake it into your site” below.' : '.');
      var w = '';
      if (location.protocol === 'file:') w = 'You opened Studio from a file on this device, so this link won’t work for anyone else yet. Publish the site first (see the README, takes about two minutes), then open Studio from your live address and create the link there.';
      else if (/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)) w = 'This link points to your own computer / local network, so it only works for you. Publish the site first, then create the link from your live address.';
      warn.hidden = !w; warn.textContent = w;
      btns.textContent = '';
      btns.appendChild(h('button', { type: 'button', class: 'btn primary', text: 'Copy link', onclick: function () { copy(link, linkTa); } }));
      btns.appendChild(h('a', { class: 'btn', text: 'Send on WhatsApp', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(msg.value + '\n' + link) }));
      if (navigator.share) btns.appendChild(h('button', { type: 'button', class: 'btn', text: 'Share…', onclick: function () { navigator.share({ text: msg.value, url: link }).catch(function () {}); } }));
      btns.appendChild(h('a', { class: 'btn', text: 'Open to test', target: '_blank', rel: 'noopener', href: link }));
    }
    msg.addEventListener('input', function () { if (!out.hidden) gen(); });
    b.appendChild(h('p', { class: 'hint', text: 'This makes a private link that carries your customised experience inside it. Anyone who has the link can open it — so send it only to them.' }));
    b.appendChild(h('button', { type: 'button', class: 'btn primary', id: 'gen', text: 'Create my share link', onclick: gen }));
    b.appendChild(warn);
    b.appendChild(out);

    b.appendChild(h('div', { class: 'sep' }));
    b.appendChild(h('div', { class: 'note' }, [
      h('b', { text: 'Bake it into your site (optional, gives a short clean link)' }),
      h('p', { class: 'hint', style: 'margin-top:6px', text: 'Download your settings as config.json, put it in the project folder (replace the existing one) and publish again. Then the plain website address shows your version — no long link needed.' })
    ]));
    var fileIn = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { try { cfg = SI.build(JSON.parse(r.result)); rebuild(); changed(); toast('Settings imported'); } catch (e) { toast('That file couldn’t be read'); } };
      r.readAsText(f); fileIn.value = '';
    });
    var paste = h('input', { type: 'text', placeholder: 'Paste a link you made earlier…', 'aria-label': 'Paste an earlier link', autocomplete: 'off' });
    b.appendChild(h('div', { class: 'btn-row' }, [
      h('button', { type: 'button', class: 'btn', text: 'Download config.json', onclick: function () { download('config.json', JSON.stringify(SI.patchOf(cfg), null, 2)); } }),
      h('button', { type: 'button', class: 'btn', text: 'Import settings file', onclick: function () { fileIn.click(); } }), fileIn
    ]));
    b.appendChild(h('div', { class: 'field' }, [paste, h('button', { type: 'button', class: 'btn small', style: 'justify-self:start', text: 'Load from link', onclick: function () {
      var m = /[#&?]c=([A-Za-z0-9_-]+)/.exec(paste.value);
      var c = m && SI.decode(m[1]);
      if (!c) { toast('No settings found in that link'); return; }
      cfg = c; rebuild(); changed(); paste.value = ''; toast('Loaded from link');
    } })]));
    b.appendChild(h('button', { type: 'button', class: 'btn danger', style: 'justify-self:start', text: 'Reset everything to the starting text', onclick: function () {
      if (!window.confirm('Reset all your edits to the original text? This can’t be undone.')) return;
      cfg = SI.defaults(); SI.clearDraft(); rebuild(); changed(); toast('Reset');
    } }));

    b.appendChild(h('div', { class: 'sep' }));
    b.appendChild(h('div', { class: 'note' }, [
      h('b', { text: 'Privacy — what is and isn’t saved' }),
      h('ul', {}, [
        h('li', { text: 'Your drafts are saved only in this browser, on this device. Nothing is uploaded and there is no account.' }),
        h('li', { text: 'The share link contains your customised text after the “#”. Browsers never send that part to the web server, so the host never receives it.' }),
        h('li', { text: 'The recipient’s answers are held in memory while they’re on the page and vanish when they close it. They are never saved, tracked or sent.' }),
        h('li', { text: 'This Studio page holds no recipient data. It isn’t linked from the experience and is marked “do not index” for search engines.' })
      ])
    ]));
  }

  /* ---------- preview ---------- */
  var STAGES = [['intro', 'Intro'], ['q', 'Questions'], ['analysis', 'Reveal'], ['letter', 'Letter'], ['replay', '↻ Replay']];
  var wide = window.matchMedia('(min-width: 1100px)');
  var overlay = $('#overlay'), frameA = $('#pv-frame-a'), frameO = $('#pv-frame-o');

  function buildTabs(box) {
    STAGES.forEach(function (s) {
      box.appendChild(h('button', { type: 'button', class: 'pv-tab', 'data-s': s[0], 'aria-pressed': 'false', text: s[1], onclick: function () {
        if (s[0] === 'replay') refreshPreview(); else setStage(s[0], true);
      } }));
    });
  }
  function paintTabs() {
    [].forEach.call(document.querySelectorAll('.pv-tab'), function (t) { t.setAttribute('aria-pressed', t.dataset.s === stage ? 'true' : 'false'); });
  }
  function setStage(s, force) {
    var moved = s !== stage;
    stage = s; paintTabs();
    if (moved || force) { clearTimeout(pvT); refreshPreview(); }
  }
  function previewURL() {
    var u = new URL('experience.html', location.href);
    u.search = ''; u.hash = '';
    return u.href + '#c=' + SI.encode(cfg) + '&s=' + stage + '&pv=1&t=' + Date.now();
  }
  function refreshPreview() {
    var f = wide.matches ? frameA : (overlay.hidden ? null : frameO);
    if (f) f.src = previewURL();
  }
  function fitDevice() {
    var s = Math.max(0.5, Math.min(1, (window.innerHeight - 190) / 800));
    $('#pv-aside').style.setProperty('--s', s.toFixed(3));
  }
  function openOverlay() { overlay.hidden = false; document.body.style.overflow = 'hidden'; paintTabs(); frameO.src = previewURL(); }
  function closeOverlay() { overlay.hidden = true; document.body.style.overflow = ''; frameO.removeAttribute('src'); }

  /* ---------- assembly ---------- */
  function rebuild() {
    var open = sections.map(function (s) { return s.open; });
    sections = []; chipBoxes = [];
    var host = $('#sections');
    host.textContent = '';
    var defs = [
      ['1', 'The basics', 'Names, title and look', 'intro', buildBasics],
      ['2', 'Opening screen', 'The first thing they see', 'intro', buildIntro],
      ['3', 'Questions', 'Answers, and the quiet replies', 'q', buildQuestions],
      ['4', 'The plot twist', 'The “analysis” and the reveal', 'analysis', buildTwist],
      ['5', 'The letter', 'Your apology, word for word', 'letter', buildLetter],
      ['6', 'Sound', 'Optional', '', buildSound],
      ['7', 'Share it', 'Get your private link', '', buildShare]
    ];
    defs.forEach(function (d, i) {
      var el = section(d[0], d[1], d[2], d[3], open[i] != null ? open[i] : i === 0, d[4]);
      el.id = 'sec-' + d[0];
      host.appendChild(el);
    });
    sections.forEach(function (s) { if (s.open) [].forEach.call(s.querySelectorAll('textarea'), grow); });
    refreshChips();
  }

  buildTabs($('#pv-tabs-a')); buildTabs($('#pv-tabs-o'));
  rebuild(); paintTabs(); fitDevice();
  if (wide.matches) refreshPreview();

  $('#btn-preview').addEventListener('click', openOverlay);
  $('#ov-close').addEventListener('click', closeOverlay);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !overlay.hidden) closeOverlay(); });
  $('#btn-share').addEventListener('click', function () {
    var s = $('#sec-7'); s.open = true;
    s.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(function () { var g = $('#gen'); if (g) g.click(); }, 350);
  });
  $('#editor').addEventListener('focusin', function (e) {
    var s = e.target.closest && e.target.closest('[data-stage]');
    if (s && s.dataset.stage) setStage(s.dataset.stage);
  });
  window.addEventListener('resize', function () {
    fitDevice();
    if (wide.matches && !overlay.hidden) closeOverlay();
    if (wide.matches && !frameA.getAttribute('src')) refreshPreview();
  });
  if (wide.addEventListener) wide.addEventListener('change', function () { if (wide.matches) refreshPreview(); });

  setSaved('ok');
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
