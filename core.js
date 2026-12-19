/* A Small Interruption — shared core: defaults, themes, sanitising, share-link encoding.
   Plain ES5-style JS on purpose: runs in every phone browser and in-app browser (WhatsApp, Instagram…). */
(function () {
  'use strict';
  var SI = (window.SI = window.SI || {});

  /* ---------- Themes ---------- */
  SI.THEMES = {
    violet:   { label: 'Violet night',  accent: '#b49cff', glow: '124,92,255',  bg: '#07060b', bg2: '#150f26', warm: '#f3e8ff' },
    midnight: { label: 'Midnight blue', accent: '#8fb4ff', glow: '70,130,240',  bg: '#05070d', bg2: '#0c1527', warm: '#e6f0ff' },
    ember:    { label: 'Ember',         accent: '#f0a982', glow: '214,116,70',  bg: '#0a0706', bg2: '#1f130d', warm: '#ffeede' },
    forest:   { label: 'Deep forest',   accent: '#8fd9b0', glow: '56,170,122',  bg: '#050a08', bg2: '#0d1c15', warm: '#e6fff1' },
    mono:     { label: 'Graphite',      accent: '#e4e4ea', glow: '190,190,205', bg: '#08080a', bg2: '#18181c', warm: '#ffffff' }
  };

  /* ---------- Default content (everything here is editable in the Studio) ---------- */
  var DEFAULTS = {
    v: 1,
    siteTitle: 'A Small Interruption',
    theme: 'violet',
    accent: '',
    recipient: '',
    sender: '',
    sound: 'off',
    musicUrl: '',
    replyLink: '',
    replyLabel: 'Reply to me',
    intro: {
      kicker: 'A small interruption',
      headline: 'Before you decide what this is...',
      text: "This isn't a quiz. It isn't a survey either.\n\nIt's a few questions, a couple of minutes, and no right answers. Answer honestly — it will make sense by the end.",
      button: "I'm listening →"
    },
    questions: [
      {
        q: 'When something feels wrong between two people, what matters most?',
        options: [
          { t: 'Saying it out loud, even if it is uncomfortable', r: 'Honesty is harder than silence. Most people only manage one of them.' },
          { t: 'Giving each other room to cool down', r: "Distance isn't always avoidance. Sometimes it's just breathing." },
          { t: 'Knowing the other person still cares', r: 'Noted. That tends to be the question underneath all the others.' },
          { t: 'Understanding what actually happened', r: 'Facts help. They rarely feel like enough on their own.' }
        ]
      },
      {
        q: 'What hurts more: being misunderstood or being forgotten?',
        options: [
          { t: 'Being misunderstood', r: 'Because someone was there, and still got it wrong.' },
          { t: 'Being forgotten', r: 'Absence is quieter than a mistake, and it lasts longer.' },
          { t: 'Both, in different ways', r: "Fair. That's the honest answer." },
          { t: 'Neither — it depends who it comes from', r: "Interesting. So it's never only about the event." }
        ]
      },
      {
        q: 'What makes an apology feel genuine?',
        options: [
          { t: 'No excuses attached', r: "The word “but” has ended a lot of apologies." },
          { t: 'It is specific about what went wrong', r: 'A vague sorry is just a sound.' },
          { t: "It doesn't ask for anything back", r: 'Right. An apology that expects forgiveness is really a request.' },
          { t: 'What happens after it', r: 'Words are the easy half.' }
        ]
      },
      {
        q: 'Can an apology change how you remember something?',
        options: [
          { t: 'Yes — it can soften the memory', r: 'Not erase it. Just change what it is standing next to.' },
          { t: 'No — what happened, happened', r: 'True. But memory keeps rearranging itself anyway.' },
          { t: "Only if it's followed by change", r: 'Hold on to that thought. It comes back.' },
          { t: "It depends who's apologising", r: 'Trust is a long ledger.' }
        ]
      },
      {
        q: 'What matters more: explanations or actions?',
        options: [
          { t: 'Explanations — I need to understand', r: 'Understanding is a form of respect.' },
          { t: 'Actions — anyone can explain', r: "Behaviour is the one language that can't be faked for long." },
          { t: 'Actions first, then explanations', r: 'Order matters. Good instinct.' },
          { t: 'Neither works without the other', r: 'Yes. One without the other is half a sentence.' }
        ]
      },
      {
        q: 'If someone genuinely regrets hurting you, what should they do next?',
        options: [
          { t: 'Give me space and let me decide when', r: 'Letting someone choose the timing is its own kind of apology.' },
          { t: 'Listen without defending themselves', r: "That's rarer than it sounds." },
          { t: 'Show me, over time, that it is different', r: "Time is the one thing that can't be rushed." },
          { t: "Honestly, I'm not sure yet", r: "That's allowed. You don't have to be sure." }
        ]
      }
    ],
    analysis: {
      title: 'Reading between your answers…',
      lines: [
        'Reading your answers…',
        'When something feels wrong, you said what matters most is: “{a1}”.',
        'On what hurts more: “{a2}”.',
        'You said a genuine apology is one where: “{a3}”.',
        'And when someone regrets hurting you: “{a6}”.',
        'Building a profile…',
        'Pattern found.',
        "Something doesn't add up."
      ].join('\n')
    },
    twist: 'This was never really about understanding your answers.\n\nThe person who needed to stop, think, and look at things differently...\nwas me.',
    twistButton: 'Read what I wrote →',
    letter: {
      greeting: '{name},',
      body: [
        "I'm genuinely sorry.",
        "I'm sorry for hurting you and for my part in what happened.",
        "You matter to me, and our friendship matters to me. I'm not saying this to make you feel obligated to forgive me or to act like everything is instantly okay.",
        "I've thought about it, and I recognise that I could have handled things better. I genuinely regret the way I made you feel.",
        "You don't owe me an immediate reply. If and when you're ready, I'd like the chance to listen, understand, and make things right through my actions — not just words."
      ].join('\n\n'),
      closing: "Someone who doesn't want to take your friendship for granted."
    },
    closingMessage: "I'm not asking you to forgive me. I'm trying to show you that I understand why I should have done better."
  };
  SI.DEFAULTS = DEFAULTS;

  /* ---------- Small utilities ---------- */
  function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  SI.clone = clone;

  function merge(base, patch) {
    if (isObj(base) && isObj(patch)) {
      var out = clone(base);
      Object.keys(patch).forEach(function (k) {
        out[k] = Object.prototype.hasOwnProperty.call(base, k) ? merge(base[k], patch[k]) : patch[k];
      });
      return out;
    }
    return patch === undefined ? base : patch;
  }
  SI.merge = merge;

  function diff(cur, base) {
    if (isObj(cur) && isObj(base)) {
      var out = {}, any = false;
      Object.keys(cur).forEach(function (k) {
        var d = diff(cur[k], base[k]);
        if (d !== undefined) { out[k] = d; any = true; }
      });
      return any ? out : undefined;
    }
    return JSON.stringify(cur) === JSON.stringify(base) ? undefined : cur;
  }

  function str(v, max, fallback) { return typeof v === 'string' ? v.slice(0, max) : fallback; }
  function req(v, max, fallback) { var s = str(v, max, fallback); return s && s.trim() ? s : fallback; }

  function safeUrl(v, protocols) {
    if (typeof v !== 'string' || !v.trim()) return '';
    try {
      var u = new URL(v.trim());
      return protocols.indexOf(u.protocol) >= 0 ? u.href : '';
    } catch (e) { return ''; }
  }

  function cleanQuestions(arr) {
    if (!Array.isArray(arr) || !arr.length) return clone(DEFAULTS.questions);
    var out = [];
    arr.slice(0, 10).forEach(function (q) {
      if (!isObj(q) || typeof q.q !== 'string' || !q.q.trim()) return;
      var opts = [];
      (Array.isArray(q.options) ? q.options : []).slice(0, 6).forEach(function (o) {
        if (isObj(o) && typeof o.t === 'string' && o.t.trim()) opts.push({ t: o.t.slice(0, 200), r: str(o.r, 300, '') });
      });
      if (opts.length >= 2) out.push({ q: q.q.slice(0, 300), options: opts });
    });
    return out.length ? out : clone(DEFAULTS.questions);
  }

  /* Turns ANY object (a saved draft, a decoded link, an imported file) into a safe, complete config. */
  function sanitize(raw) {
    var d = DEFAULTS, c = isObj(raw) ? raw : {};
    var i = isObj(c.intro) ? c.intro : {}, a = isObj(c.analysis) ? c.analysis : {}, l = isObj(c.letter) ? c.letter : {};
    return {
      v: 1,
      siteTitle: req(c.siteTitle, 80, d.siteTitle),
      theme: SI.THEMES[c.theme] ? c.theme : d.theme,
      accent: typeof c.accent === 'string' && /^#[0-9a-f]{6}$/i.test(c.accent) ? c.accent.toLowerCase() : '',
      recipient: str(c.recipient, 60, ''),
      sender: str(c.sender, 60, ''),
      sound: ['off', 'effects', 'ambient'].indexOf(c.sound) >= 0 ? c.sound : 'off',
      musicUrl: safeUrl(c.musicUrl, ['http:', 'https:']),
      replyLink: safeUrl(c.replyLink, ['http:', 'https:', 'mailto:', 'sms:', 'tel:']),
      replyLabel: req(c.replyLabel, 40, d.replyLabel),
      intro: {
        kicker: str(i.kicker, 80, d.intro.kicker),
        headline: req(i.headline, 200, d.intro.headline),
        text: str(i.text, 1200, d.intro.text),
        button: req(i.button, 40, d.intro.button)
      },
      questions: cleanQuestions(c.questions),
      analysis: {
        title: str(a.title, 80, d.analysis.title),
        lines: str(a.lines, 2500, d.analysis.lines)
      },
      twist: str(c.twist, 1500, d.twist),
      twistButton: req(c.twistButton, 40, d.twistButton),
      letter: {
        greeting: str(l.greeting, 120, d.letter.greeting),
        body: req(l.body, 6000, d.letter.body),
        closing: str(l.closing, 300, d.letter.closing)
      },
      closingMessage: str(c.closingMessage, 600, d.closingMessage)
    };
  }
  SI.sanitize = sanitize;
  SI.defaults = function () { return clone(DEFAULTS); };
  SI.build = function (patch) { return sanitize(merge(clone(DEFAULTS), isObj(patch) ? patch : {})); };
  SI.patchOf = function (cfg) { return diff(sanitize(cfg), clone(DEFAULTS)) || {}; };

  /* ---------- Share-link encoding (UTF-8 JSON diff -> base64url; no compression so it works everywhere) ---------- */
  function toB64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  SI.encode = function (cfg) { return toB64(new TextEncoder().encode(JSON.stringify(SI.patchOf(cfg)))); };
  SI.decode = function (s) {
    try {
      var patch = JSON.parse(new TextDecoder().decode(fromB64(s)));
      return isObj(patch) ? SI.build(patch) : null;
    } catch (e) { return null; }
  };
  SI.parseHash = function () {
    var o = {};
    (location.hash || '').replace(/^#/, '').split('&').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) o[p.slice(0, i)] = p.slice(i + 1);
    });
    return o;
  };

  /* ---------- Local draft storage (sender's own device only) ---------- */
  var KEY = 'si.draft.v1';
  SI.loadDraft = function () {
    try { var raw = localStorage.getItem(KEY); if (raw) return SI.build(JSON.parse(raw)); } catch (e) {}
    return null;
  };
  SI.saveDraft = function (cfg) {
    try { localStorage.setItem(KEY, JSON.stringify(SI.patchOf(cfg))); return true; } catch (e) { return false; }
  };
  SI.clearDraft = function () { try { localStorage.removeItem(KEY); } catch (e) {} };

  /* ---------- Colour helpers + theme application ---------- */
  function hexToRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function lum(rgb) {
    var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function mix(rgb, to, t) { return rgb.map(function (v, i) { return Math.round(v + (to[i] - v) * t); }); }
  function toHex(rgb) { return '#' + rgb.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }

  SI.applyTheme = function (cfg, root) {
    var t = SI.THEMES[cfg.theme] || SI.THEMES.violet;
    var accent = cfg.accent || t.accent, rgb = hexToRgb(accent);
    var text = rgb;
    for (var n = 0; n < 10 && lum(text) < 0.3; n++) text = mix(text, [255, 255, 255], 0.12);
    var onAccent = lum(rgb) < 0.18 ? '#ffffff' : '#0b0a10';
    var s = root.style;
    s.setProperty('--bg', t.bg);
    s.setProperty('--bg2', t.bg2);
    s.setProperty('--accent', accent);
    s.setProperty('--accent-text', toHex(text));
    s.setProperty('--glow', cfg.accent ? rgb.join(',') : t.glow);
    s.setProperty('--warm', cfg.accent ? toHex(mix(rgb, [255, 255, 255], 0.85)) : t.warm);
    s.setProperty('--on-accent', onAccent);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t.bg);
  };
})();
