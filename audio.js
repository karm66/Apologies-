/* Optional sound: a generated ambient pad + soft effects (no audio files needed, works offline),
   or the sender's own music link. Off unless the sender enables it. Only starts after a tap. */
(function () {
  'use strict';
  var SI = (window.SI = window.SI || {});
  var A = (SI.audio = {});
  var mode = 'off', url = '', ctx = null, master = null, filt = null, musicEl = null;
  var started = false, muted = false;

  A.configure = function (m, u) { mode = m || 'off'; url = u || ''; };
  A.enabled = function () { return mode !== 'off'; };
  A.isMuted = function () { return muted; };

  A.start = function () {
    if (mode === 'off' || started) return;
    started = true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(ctx.destination);
        if (ctx.state === 'suspended') ctx.resume();
      }
      if (mode === 'ambient') { if (url) startMusicFile(); else if (ctx) startPad(); }
    } catch (e) {}
  };

  function startMusicFile() {
    musicEl = new Audio(url);
    musicEl.loop = true;
    musicEl.volume = 0;
    musicEl.muted = muted;
    var p = musicEl.play();
    if (p && p.catch) p.catch(function () {});
    var v = 0, iv = setInterval(function () {
      v += 0.02;
      if (!musicEl || v >= 0.4) { if (musicEl) musicEl.volume = 0.4; clearInterval(iv); return; }
      musicEl.volume = v;
    }, 150);
  }

  function startPad() {
    var bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(master);
    filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 520;
    filt.Q.value = 0.7;
    filt.connect(bus);
    [73.42, 110, 146.83, 174.61, 220].forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i % 2 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (i - 2) * 5;
      g.gain.value = 0.2 / (1 + i * 0.35);
      o.connect(g); g.connect(filt); o.start();
    });
    var lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 180;
    lfo.connect(lg); lg.connect(filt.frequency); lfo.start();
    bus.gain.setTargetAtTime(0.2, ctx.currentTime, 2.5);
  }

  /* Darker for the reveal, warmer and more open for the letter. */
  A.mood = function (m) {
    if (!ctx || !filt) return;
    var f = m === 'twist' ? 260 : m === 'letter' ? 900 : 520;
    filt.frequency.setTargetAtTime(f, ctx.currentTime, 2);
  };

  A.toggle = function () {
    if (!started) A.start();
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.1);
    if (musicEl) musicEl.muted = muted;
    return muted;
  };

  function tone(freq, dur, type, vol, delay, slideTo) {
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  A.sfx = function (name) {
    if (!ctx || muted || mode === 'off') return;
    try {
      if (name === 'select') tone(540, 0.14, 'sine', 0.07, 0, 380);
      else if (name === 'line') tone(392, 0.9, 'sine', 0.035);
      else if (name === 'thud') tone(96, 1.1, 'sine', 0.35, 0, 38);
      else if (name === 'chime') { [523.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 3, 'sine', 0.05, i * 0.14); }); }
      else if (name === 'glitch') {
        var len = Math.floor(ctx.sampleRate * 0.14), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        var src = ctx.createBufferSource(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 2500; g.gain.value = 0.05;
        src.buffer = buf; src.connect(hp); hp.connect(g); g.connect(master); src.start();
      }
    } catch (e) {}
  };

  document.addEventListener('visibilitychange', function () {
    try {
      if (document.hidden) { if (ctx && ctx.state === 'running') ctx.suspend(); if (musicEl) musicEl.pause(); }
      else if (started) { if (ctx && ctx.state === 'suspended') ctx.resume(); if (musicEl) { var p = musicEl.play(); if (p && p.catch) p.catch(function () {}); } }
    } catch (e) {}
  });
})();
