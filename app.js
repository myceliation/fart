/* Brown Trombone: wiring. Sound, specimen, cloud, diagram and conversation.
   Viral Public License. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var Engine = window.FlatusEngine, SD = Engine.DEFAULTS, BD = window.Butt.DEFAULTS;
  function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ---------- tables ---------- */
  var SYNTH_ROWS = [
    ['Gas', [['push', 'Push', 'How hard the abdomen presses. Louder, and a little higher.'], ['gas', 'Tank size', 'How much gas there is to spend before it runs out. The Microbiome tab sets this.'], ['refill', 'Refill rate', 'How fast the tank recovers between pushes. The Microbiome tab sets this.']]],
    ['Sphincter', [['tension', 'Tension', 'Muscle tone. This is the pitch.'], ['grip', 'Grip', 'How hard it is held shut. A tight grip needs more push to open.'], ['aperture', 'Opening', 'How far it can open.'],
      ['flop', 'Looseness', 'Loose tissue wanders in pitch and stumbles.'], ['wet', 'Moisture', 'Bubbles and sticking.'], ['air', 'Hiss', 'Turbulence in the gap.']]],
    ['Rectum', [['rwidth', 'Width', 'The ampulla, the chamber just above the valve. A bigger chamber booms lower.'], ['rlen', 'Length', 'How far the rectum runs before the colon proper begins. Longer holds more and booms lower.'],
      ['rstretch', 'Stretch', 'Stiff walls snap straight into a buzz. Baggy walls take a moment to fill and wobble as they empty.'], ['rfold', 'Folds', 'The three shelves across the rectum, the valves of Houston. Deep folds catch the gas and rattle.']]],
    ['Colon', [['length', 'Gas reach', 'How far up the colon the gas column reaches. The rest is full. A longer column rings lower.'], ['haustra', 'Pouches', 'Depth of the haustra, the pouches along the wall.'], ['reson', 'Resonance', 'How much the colon rings.']]],
    ['Cheeks', [['cheek', 'Mass', 'Heavy cheeks flap slowly and muffle the sound. Linked to cheek size on the Body tab.'], ['spread', 'Clenched to parted', 'Left: pressed together. Right: held apart.', -1, 1]]],
    ['Output', [['volume', 'Volume', '']]]
  ];
  var BODY_ROWS = [['size', 'Cheek size', 'Also sets the mass of the cheeks in the sound.'], ['width', 'Cheek width', ''], ['perk', 'Lift', ''], ['proj', 'Projection', ''], ['hips', 'Hips', ''], ['waist', 'Waist', ''],
    ['thigh', 'Thighs', ''], ['firm', 'Firmness', 'Low firmness jiggles longer.'], ['gloss', 'Shine', '']];
  var CLOUD_ROWS = [['density', 'Density', ''], ['linger', 'Linger', 'How long the cloud hangs about.']];
  var MODULES = {
    sphincter: {
      'Standard issue': { tension: 0.42, grip: 0.3, aperture: 0.5, flop: 0.35, wet: 0.15, air: 0.3 },
      'Piccolo': { tension: 0.9, grip: 0.45, aperture: 0.22, flop: 0.1, wet: 0.05, air: 0.35 },
      'Tuba': { tension: 0.08, grip: 0.2, aperture: 0.9, flop: 0.5, wet: 0.2, air: 0.15 },
      'Flutter valve': { tension: 0.28, grip: 0.15, aperture: 0.6, flop: 1, wet: 0.3, air: 0.2 },
      'Wet gasket': { tension: 0.35, grip: 0.3, aperture: 0.55, flop: 0.6, wet: 0.95, air: 0.25 },
      'Slow leak': { tension: 0.8, grip: 0.03, aperture: 0.08, flop: 0.2, wet: 0.05, air: 1 }
    },
    colon: {
      'Standard issue': { length: 0.45, haustra: 0.4, reson: 0.5, d: [0.75, 0.8, 0.55, 0.6, 0.5, 0.6, 0.55, 0.6] },
      'Short pipe': { length: 0.05, haustra: 0.1, reson: 0.7, d: [0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6] },
      'Long haul': { length: 1, haustra: 0.5, reson: 0.8, d: [0.7, 0.75, 0.6, 0.65, 0.6, 0.65, 0.6, 0.65] },
      'Accordion': { length: 0.6, haustra: 1, reson: 0.9, d: [0.8, 0.5, 0.85, 0.45, 0.85, 0.45, 0.8, 0.5] },
      'Megacolon': { length: 0.7, haustra: 0.3, reson: 0.6, d: [1, 1, 0.95, 1, 0.95, 1, 0.9, 0.95] },
      'Drinking straw': { length: 0.5, haustra: 0.05, reson: 0.4, d: [0.45, 0.3, 0.14, 0.1, 0.1, 0.12, 0.15, 0.2] }
    },
    rectum: {
      'Standard issue': { rwidth: 0.78, rlen: 0.4, rstretch: 0.5, rfold: 0.3 },
      'Balloon': { rwidth: 1, rlen: 0.75, rstretch: 0.95, rfold: 0.15 },
      'Tight and short': { rwidth: 0.25, rlen: 0.05, rstretch: 0.1, rfold: 0.15 },
      'Pleated': { rwidth: 0.7, rlen: 0.6, rstretch: 0.45, rfold: 1 },
      'Long chamber': { rwidth: 0.85, rlen: 1, rstretch: 0.6, rfold: 0.4 },
      'Trampoline': { rwidth: 0.6, rlen: 0.4, rstretch: 1, rfold: 0 }
    },
    cheeks: {
      'Standard issue': { cheek: 0.5, spread: 0.1, butt: { size: 0.5, proj: 0.5 } },
      'Flat': { cheek: 0.08, spread: 0.4, butt: { size: 0.08, proj: 0.1 } },
      'Dump truck': { cheek: 1, spread: -0.1, butt: { size: 1, proj: 0.95, hips: 0.85 } },
      'Clenched': { cheek: 0.7, spread: -0.9, butt: { firm: 0.9 } },
      'Held apart': { cheek: 0.4, spread: 1, butt: {} }
    }
  };
  var RECIPES = {
    /* sphincter, colon, cheeks, push, seconds to play, rectum */
    'Classic': ['Standard issue', 'Standard issue', 'Standard issue', 0.6, 0.9, 'Standard issue'],
    'Squeaker': ['Piccolo', 'Short pipe', 'Flat', 0.75, 0.7, 'Tight and short'],
    'Motorboat': ['Tuba', 'Long haul', 'Dump truck', 0.5, 1.6, 'Trampoline'],
    'Wet one': ['Wet gasket', 'Standard issue', 'Standard issue', 0.65, 1.1, 'Pleated'],
    'Silent but deadly': ['Slow leak', 'Drinking straw', 'Held apart', 0.2, 1.8, 'Tight and short'],
    'Machine gun': ['Flutter valve', 'Accordion', 'Standard issue', 0.85, 1.2, 'Pleated'],
    'Foghorn': ['Tuba', 'Megacolon', 'Held apart', 1, 1.8, 'Balloon']
  };
  var SKINS = ['#f3c9b4', '#e2a48a', '#c58a66', '#9a6240', '#6b4226', '#3f2a1e', '#8fd3a8', '#b9a7ff', '#c9ccd1', '#f4a3b4'];

  /* ---------- state ---------- */
  var KEY = 'browntrombone.v1';
  var S = { synth: copy(SD), butt: copy(BD), cloud: { mode: 'brown', color: '#c8a2ff', glitter: false, density: 0.6, linger: 0.5, auto: true },
    bio: { fibre: 0.45, sulfur: 0.3, air: 0.35, ferm: 0.55, meth: 0.25, srb: 0.3, acet: 0.35, prot: 0.3 }, bg: 'studio', room: 'dry', trans: false, reshape: true, turn: true, v: 2 };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) ['synth', 'butt', 'cloud', 'bio'].forEach(function (g) { for (var k in saved[g] || {}) if (k in S[g] && typeof saved[g][k] === typeof S[g][k]) S[g][k] = saved[g][k]; });
    if (saved) ['bg', 'room', 'trans', 'reshape', 'turn'].forEach(function (k) { if (typeof saved[k] === typeof S[k]) S[k] = saved[k]; });
    if (saved && saved.v !== 2) S.trans = false;      /* the translation used to start switched on */
    if (S.cloud.mode === 'image') S.cloud.mode = 'brown';
  } catch (e) { /* private mode or bad data: start fresh */ }
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }, 400); }

  var butt = new window.Butt($('butt')), cloud = new window.Cloud($('cloud')), brain = new window.Brain(window.ORACLE_CORPUS);
  var meter = { flow: 0, level: 0, open: 0, cheek: 0, press: 0, reserve: 1, pulses: 0, busy: false }, flowSm = 0, meterAt = 0;
  var rows = {};

  /* ---------- sliders ---------- */
  function addRow(box, key, label, title, min, max, get, set) {
    var d = document.createElement('div'); d.className = 'row'; if (title) d.title = title;
    var l = document.createElement('label'), i = document.createElement('input'), o = document.createElement('output');
    l.textContent = label; i.type = 'range'; i.min = min; i.max = max; i.step = 0.01; i.id = 'r_' + key; l.htmlFor = i.id; i.value = get();
    o.textContent = Math.round(get() * 100);
    i.addEventListener('input', function () { set(+i.value); o.textContent = Math.round(+i.value * 100); });
    d.appendChild(l); d.appendChild(i); d.appendChild(o); box.appendChild(d);
    rows[key] = { input: i, out: o };
  }
  function showRow(key, v) { var r = rows[key]; if (r && document.activeElement !== r.input) { r.input.value = v; r.out.textContent = Math.round(v * 100); } }

  SYNTH_ROWS.forEach(function (g) {
    var box = document.createElement('details'), h = document.createElement('summary');
    box.className = 'grp'; box.open = true; h.textContent = g[0]; box.appendChild(h); $('synthRows').appendChild(box);
    g[1].forEach(function (r) {
      addRow(box, r[0], r[1], r[2], r[3] === undefined ? 0 : r[3], r[4] === undefined ? 1 : r[4], function () { return S.synth[r[0]]; }, function (v) { var o = {}; o[r[0]] = v; setSynth(o, true); });
    });
  });
  BODY_ROWS.forEach(function (r) { addRow($('bodyRows'), 'b_' + r[0], r[1], r[2], 0, 1, function () { return S.butt[r[0]]; }, function (v) { var o = {}; o[r[0]] = v; setButt(o, true); }); });
  CLOUD_ROWS.forEach(function (r) { addRow($('cloudRows'), 'c_' + r[0], r[1], r[2], 0, 1, function () { return S.cloud[r[0]]; }, function (v) { S.cloud[r[0]] = v; cloud[r[0]] = v; save(); }); });

  /* ---------- setters ---------- */
  function setSynth(o, fromUser, noLink) {
    var send = {};
    for (var k in o) if (k in S.synth) { S.synth[k] = k === 'spread' ? clamp(o[k], -1, 1) : clamp(o[k], 0, 1); send[k] = S.synth[k]; showRow(k, S.synth[k]); }
    post({ type: 'set', p: send });
    butt.spread = S.synth.spread;
    if ('cheek' in o && !noLink) setButt({ size: S.synth.cheek }, false, true);
    if (fromUser && !('refill' in o) && !('gas' in o) && !('push' in o) && !('volume' in o)) { $('modSphincter').value = $('modRectum').value = $('modColon').value = $('modCheeks').value = ''; markRecipe(null); }
    save();
  }
  function setButt(o, fromUser, noLink) {
    for (var k in o) if (k in S.butt) { S.butt[k] = o[k]; if (typeof o[k] === 'number') showRow('b_' + k, o[k]); }
    butt.set(S.butt);
    if ('skin' in o) $('skin').value = S.butt.skin;
    if ('size' in o && !noLink) setSynth({ cheek: S.butt.size }, false, true);
    save();
  }
  function setCloudMode(m) {
    S.cloud.mode = m; cloud.mode = m;
    Array.prototype.forEach.call($('modes').children, function (b) { b.className = b.getAttribute('data-mode') === m ? 'on' : ''; });
    save();
  }
  function setBg(b) {
    S.bg = b; $('stage').className = 'bg-' + b; $('stage').style.backgroundImage = '';
    Array.prototype.forEach.call($('bgs').children, function (x) { x.className = x.getAttribute('data-bg') === b ? 'on' : ''; });
    save();
  }
  function markRecipe(name) { Array.prototype.forEach.call($('recipes').children, function (b) { b.className = b.textContent === name ? 'on' : ''; }); }

  function applyModule(part, name) {
    var m = MODULES[part][name]; if (!m) return;
    var o = {}; for (var k in m) if (k !== 'd' && k !== 'butt') o[k] = m[k];
    if (m.d) m.d.forEach(function (v, i) { o['d' + i] = v; });
    setSynth(o, false, true);
    if (part === 'cheeks') { var b = { size: m.cheek }; for (var j in m.butt) b[j] = m.butt[j]; setButt(b, false, true); }
  }

  /* ---------- audio ---------- */
  var A = { ctx: null, ready: null, post: null, room: {} };
  function post(m) { if (A.post) A.post(m); }
  function impulse(ctx, secs, bright) {
    var n = Math.round(ctx.sampleRate * secs), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), lp = 0;
      for (var i = 0; i < n; i++) { var t = i / n, w = (Math.random() * 2 - 1) * Math.pow(1 - t, bright ? 3.2 : 2.2); lp += (w - lp) * (bright ? 0.7 : 0.25 + 0.3 * (1 - t)); d[i] = lp; }
    }
    return buf;
  }
  function setRoom(r) {
    S.room = r;
    Array.prototype.forEach.call($('rooms').children, function (b) { b.className = b.getAttribute('data-room') === r ? 'on' : ''; });
    if (A.ctx && A.wet) {
      if (r !== 'dry') { A.room[r] = A.room[r] || impulse(A.ctx, r === 'bath' ? 0.55 : 3.2, r === 'bath'); A.conv.buffer = A.room[r]; }
      A.wet.gain.setTargetAtTime(r === 'dry' ? 0 : r === 'bath' ? 0.5 : 0.42, A.ctx.currentTime, 0.05);
    }
    save();
  }
  function onMsg(m) {
    if (m.type === 'meter') { meter = m; meterAt = performance.now(); butt.meter(m); }
    else if (m.type === 'ev') onSpoken(m.id);
  }
  function ensureAudio() {
    if (A.ready) { if (A.ctx.state !== 'running') A.ctx.resume(); return A.ready; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { $('soundgate').textContent = 'This browser has no Web Audio.'; A.ready = Promise.reject(new Error('no audio')); A.ready.catch(function () {}); return A.ready; }
    var ctx = A.ctx = new AC({ latencyHint: 'interactive' }), src;
    /* iPhones only start sound inside the tap itself, so resume now and play one silent sample */
    try { ctx.resume(); var bs = ctx.createBufferSource(); bs.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); bs.connect(ctx.destination); bs.start(0); } catch (e) {}
    var viaWorklet = ctx.audioWorklet ? ctx.audioWorklet.addModule('dsp.js').then(function () {
      var node = new AudioWorkletNode(ctx, 'flatus', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1] });
      node.port.onmessage = function (e) { onMsg(e.data); };
      A.post = function (m) { node.port.postMessage(m); };
      src = node;
    }) : Promise.reject(new Error('no worklet'));
    A.ready = viaWorklet.catch(function () {
      /* older browsers, or the page opened straight from disk: run the model on the main thread */
      var player = new Engine.Player(ctx.sampleRate, function (m) { setTimeout(function () { onMsg(m); }, 0); });
      var sp = ctx.createScriptProcessor(1024, 0, 1);
      sp.onaudioprocess = function (e) { player.render(e.outputBuffer.getChannelData(0)); };
      A.post = function (m) { player.handle(m); };
      src = sp;
    }).then(function () {
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.12;
      A.conv = ctx.createConvolver(); A.wet = ctx.createGain(); A.wet.gain.value = 0;
      src.connect(comp); src.connect(A.conv); A.conv.connect(A.wet); A.wet.connect(comp); comp.connect(ctx.destination);
      post({ type: 'set', p: S.synth });
      setRoom(S.room);
      $('soundgate').className = 'off';
      if (ctx.state === 'suspended') return ctx.resume();
    });
    return A.ready;
  }

  /* ---------- pushing by hand ---------- */
  var pushing = 0;
  function pushDown() { if (pushing++) return; $('push').className = 'down'; ensureAudio().then(function () { if (pushing) post({ type: 'gate', on: true }); }, function () {}); }
  function pushUp() { if (!pushing) return; pushing = 0; $('push').className = ''; post({ type: 'gate', on: false }); }
  $('push').addEventListener('pointerdown', function (e) { e.preventDefault(); $('push').setPointerCapture(e.pointerId); pushDown(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { $('push').addEventListener(n, pushUp); });
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space') return;
    var el = e.target, tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(range|checkbox|color|file)$/.test(el.type))) return;   /* typing */
    e.preventDefault(); if (!e.repeat) pushDown();
  });
  document.addEventListener('keyup', function (e) { if (e.code === 'Space') pushUp(); });
  window.addEventListener('blur', pushUp);
  /* the first tap or click turns sound on; later taps wake it if the phone paused it */
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (n) {
    document.addEventListener(n, function () { ensureAudio().catch(function () {}); }, { passive: true });
  });
  butt.onpoke = function () {
    /* a poke lets a little out */
    ensureAudio().then(function () {
      if (speak.active || pushing) return;
      post({ type: 'score', events: [{ t: 0, gate: true, p: { push: clamp(S.synth.push * 0.8, 0.3, 1), tension: clamp(S.synth.tension + 0.15, 0, 1) } }, { t: 0.09 + Math.random() * 0.1, gate: false, p: { push: S.synth.push, tension: S.synth.tension } }] });
    }, function () {});
  };

  /* ---------- speaking ---------- */
  var speak = { active: false, end: 0, i: 0, n: 0, base: null, byId: {}, nextId: 1, entry: null, useModel: false, token: 0 };
  var ARTIC = ['tension', 'push', 'wet', 'air', 'aperture', 'grip'];

  function startReply(userText, reply) {
    post({ type: 'stop' });
    if (S.reshape) {
      var m = window.Brain.mood(userText, reply || userText);
      if (Object.keys(m.butt).length) setButt(m.butt);
      if (Object.keys(m.synth).length) setSynth(m.synth);
      if (Object.keys(m.bio).length) setBio(m.bio);
      if (m.cloud && S.cloud.auto && /^(brown|green|rainbow)$/.test(S.cloud.mode)) setCloudMode(m.cloud);
      if (m.shake) butt.shake(m.shake * 4);
    }
    speak.active = true; speak.end = 0; speak.i = 0; speak.n = reply ? reply.split(/\s+/).length : 0; speak.byId = {}; speak.base = copy(S.synth);
    $('ono').textContent = ''; $('trans').textContent = '';
    var p = document.createElement('p'); p.className = 'or'; p.innerHTML = '<b></b><small></small>'; $('log').appendChild(p); speak.entry = p;
    $('log').scrollTop = 1e6;
  }
  function sayWord(token) {
    if (!speak.active || !A.ctx) return;
    var now = A.ctx.currentTime, start = Math.max(now + 0.07, speak.end);
    var sc = window.Brain.scoreWord(token, speak.base, { i: speak.i++, n: speak.n }), id = speak.nextId++, off = start - now;
    var evs = sc.events.map(function (e) { return { t: e.t + off, p: e.p, gate: e.gate }; });
    evs[0].id = id;
    post({ type: 'score', events: evs });
    speak.end = start + sc.dur;
    var first = null; for (var i = 0; i < sc.events.length && !first; i++) if (sc.events[i].gate && sc.events[i].p) first = sc.events[i].p;
    var a = document.createElement('span'), b = document.createElement('span');
    a.textContent = sc.ono + ' '; b.textContent = token + ' ';
    $('ono').appendChild(a); $('trans').appendChild(b);
    speak.byId[id] = { a: a, b: b, p: first };
    speak.entry.firstChild.textContent += sc.ono + ' '; speak.entry.lastChild.textContent += token + ' ';
    /* keep the stage caption to the last couple of lines */
    while ($('ono').children.length > 7) { $('ono').removeChild($('ono').firstChild); $('trans').removeChild($('trans').firstChild); }
    $('log').scrollTop = 1e6;
  }
  function finishReply() {
    if (!A.ctx) return;
    var restore = {}; ARTIC.forEach(function (k) { restore[k] = S.synth[k]; });
    post({ type: 'score', events: [{ t: Math.max(0.05, speak.end - A.ctx.currentTime), gate: false, p: restore, id: 'end' }] });
  }
  function onSpoken(id) {
    if (id === 'end') {
      speak.active = false;
      ARTIC.forEach(function (k) { showRow(k, S.synth[k]); });
      Array.prototype.forEach.call(document.querySelectorAll('#ono .now'), function (s) { s.className = 'on'; });
      return;
    }
    var w = speak.byId[id]; if (!w) return;
    Array.prototype.forEach.call(document.querySelectorAll('#ono .now'), function (s) { s.className = 'on'; });
    w.a.className = 'on now'; w.b.className = 'on';
    /* the sliders follow the valve while it talks */
    if (w.p) ARTIC.forEach(function (k) { if (k in w.p) showRow(k, w.p[k]); });
  }

  function logYou(text) { var p = document.createElement('p'); p.className = 'you'; p.textContent = text; $('log').appendChild(p); $('log').scrollTop = 1e6; }
  function note(text) { var p = document.createElement('p'); p.className = 'note'; p.textContent = text; $('log').appendChild(p); $('log').scrollTop = 1e6; }

  function ask(text) {
    text = (text || '').trim(); if (!text) return;
    logYou(text);
    var mine = ++speak.token;
    ensureAudio().then(function () {
      if (speak.useModel && brain.gen) {
        startReply(text, null);
        $('ono').textContent = '(gathering)';
        var firstWord = true;
        brain.replyModel(text, function (w) {
          if (mine !== speak.token) return;
          if (firstWord) { $('ono').textContent = ''; firstWord = false; }
          sayWord(w);
        }).then(function () { if (mine === speak.token) finishReply(); }, function (err) {
          if (mine !== speak.token) return;
          note('The larger brain failed (' + (err && err.message || err) + '). The small brain is answering.');
          speak.useModel = false; brainNote();
          var r = brain.reply(text); startReply(text, r); r.split(/\s+/).forEach(sayWord); finishReply();
        });
      } else {
        var r = brain.reply(text);
        startReply(text, r); r.split(/\s+/).forEach(sayWord); finishReply();
      }
    }, function () { note('No sound is available in this browser, so the Oracle cannot answer.'); });
  }
  $('say').addEventListener('submit', function (e) { e.preventDefault(); var v = $('msg').value; $('msg').value = ''; ask(v); });

  /* microphone */
  var SRec = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
  if (!SRec) $('mic').hidden = true;
  $('mic').addEventListener('click', function () {
    if (rec) { rec.stop(); return; }
    ensureAudio().catch(function () {});
    rec = new SRec(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1;
    var finalText = '';
    rec.onresult = function (e) {
      var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      $('msg').value = t; if (e.results[e.results.length - 1].isFinal) finalText = t;
    };
    rec.onerror = function (e) { if (e.error !== 'no-speech' && e.error !== 'aborted') note('The microphone did not work: ' + e.error + '.'); };
    rec.onend = function () { rec = null; $('mic').className = ''; if (finalText) { $('msg').value = ''; ask(finalText); } };
    $('mic').className = 'on';
    try { rec.start(); } catch (err) { rec = null; $('mic').className = ''; }
  });

  /* brain controls */
  function brainNote() {
    var st = brain.stats;
    $('brainNote').textContent = speak.useModel ? 'Answering with SmolLM2-135M-Instruct, running in this tab.'
      : 'Answering with the small brain: ' + st.lines + ' reply lines and a Markov chain of ' + st.states + ' states, all inside this page.';
    $('useSmall').hidden = !speak.useModel; $('loadModel').hidden = speak.useModel;
  }
  $('brainStats').textContent = 'It holds ' + brain.stats.lines + ' lines, ' + brain.stats.vocab + ' different words and ' + brain.stats.links + ' links between them.';
  $('loadModel').addEventListener('click', function () {
    var btn = $('loadModel'); btn.disabled = true; $('modelProg').hidden = false; $('modelNote').textContent = 'Fetching the model. The first time takes a while; after that the browser keeps a copy.';
    brain.loadModel(function (f, a, b) { $('modelProg').value = f; if (b) $('modelNote').textContent = 'Fetching the model: ' + (a / 1048576).toFixed(0) + ' of ' + (b / 1048576).toFixed(0) + ' MB.'; }).then(function () {
      speak.useModel = true; $('modelProg').hidden = true; btn.disabled = false; brainNote();
      $('modelNote').textContent = 'The larger brain is loaded. Its answers are slower to start and less reliable, but they are its own.';
    }, function (err) {
      $('modelProg').hidden = true; btn.disabled = false;
      $('modelNote').textContent = 'The larger brain could not be loaded (' + (err && err.message || err) + '). The small brain still works.';
    });
  });
  $('useSmall').addEventListener('click', function () { speak.useModel = false; brainNote(); });
  brainNote();

  /* ---------- controls ---------- */
  /* On a narrow screen the drawing lives inside the Anatomy or Microbiome tab, whichever is open,
     so the stage can stay pinned at the top. On a wide screen it sits under the stage. */
  var narrow = window.matchMedia('(max-width: 900px)'), tab = 'talk';
  function placeFigure() {
    var fig = $('fig'), home = narrow.matches && (tab === 'anatomy' || tab === 'bio') ? $('pane-' + tab) : null;
    if (home) { if (fig.parentNode !== home) home.insertBefore(fig, home.firstChild); }
    else if (fig.parentNode !== $('side').parentNode) $('side').parentNode.insertBefore(fig, $('side'));
  }
  if (narrow.addEventListener) narrow.addEventListener('change', placeFigure); else if (narrow.addListener) narrow.addListener(placeFigure);
  Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) {
    b.addEventListener('click', function () {
      tab = b.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      Array.prototype.forEach.call(document.querySelectorAll('.pane'), function (p) { p.className = 'pane' + (p.id === 'pane-' + tab ? ' on' : ''); });
      placeFigure();
    });
  });
  placeFigure();
  /* a long press should push or poke, not open a menu or select text */
  ['stage', 'push', 'diagram'].forEach(function (id) { $(id).addEventListener('contextmenu', function (e) { e.preventDefault(); }); });
  $('stage').addEventListener('pointerdown', function () { setTimeout(function () { $('hint').className = 'gone'; }, 2500); }, { once: true });
  [['modSphincter', 'sphincter'], ['modRectum', 'rectum'], ['modColon', 'colon'], ['modCheeks', 'cheeks']].forEach(function (pair) {
    var sel = $(pair[0]); sel.innerHTML = '<option value="">(your own)</option>';
    Object.keys(MODULES[pair[1]]).forEach(function (n) { var o = document.createElement('option'); o.textContent = n; o.value = n; sel.appendChild(o); });
    sel.addEventListener('change', function () { var v = sel.value; if (v) { applyModule(pair[1], v); sel.value = v; markRecipe(null); } });
  });
  function demo(secs) {
    ensureAudio().then(function () {
      if (speak.active) return;
      post({ type: 'score', clear: true, events: [{ t: 0.02, gate: true, p: { reserve: 1 } }, { t: 0.02 + secs, gate: false }] });
    }, function () {});
  }
  Object.keys(RECIPES).forEach(function (name) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = name;
    b.addEventListener('click', function () {
      var r = RECIPES[name];
      applyModule('sphincter', r[0]); applyModule('rectum', r[5]); applyModule('colon', r[1]); applyModule('cheeks', r[2]); setSynth({ push: r[3] }, false, true);
      $('modSphincter').value = r[0]; $('modRectum').value = r[5]; $('modColon').value = r[1]; $('modCheeks').value = r[2]; markRecipe(name);
      demo(r[4]);
    });
    $('recipes').appendChild(b);
  });
  $('rooms').addEventListener('click', function (e) { var r = e.target.getAttribute('data-room'); if (r) { ensureAudio().then(function () { setRoom(r); }, function () {}); } });
  $('resetSynth').addEventListener('click', function () { setSynth(copy(SD), true); setBio({}, true); });
  $('resetBody').addEventListener('click', function () { setButt(copy(BD)); butt.shake(6); });
  $('jiggle').addEventListener('click', function () { butt.shake(14); });
  $('skin').addEventListener('input', function () { setButt({ skin: $('skin').value }); });
  SKINS.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.title = c; b.style.cssText = 'background:' + c + ';width:26px;height:26px;padding:0';
    b.addEventListener('click', function () { setButt({ skin: c }); }); $('skins').appendChild(b);
  });
  $('optRing').addEventListener('change', function () { setButt({ ring: $('optRing').checked ? 1 : 0 }); });
  $('optTurn').addEventListener('change', function () { S.turn = butt.turntable = $('optTurn').checked; save(); });
  $('optTrans').addEventListener('change', function () { S.trans = $('optTrans').checked; applyOpts(); save(); });
  $('optReshape').addEventListener('change', function () { S.reshape = $('optReshape').checked; save(); });
  $('optGlitter').addEventListener('change', function () { S.cloud.glitter = cloud.glitter = $('optGlitter').checked; save(); });
  $('optAuto').addEventListener('change', function () { S.cloud.auto = $('optAuto').checked; save(); });
  $('modes').addEventListener('click', function (e) { var m = e.target.getAttribute('data-mode'); if (m) setCloudMode(m); });
  $('cloudColor').addEventListener('input', function () { S.cloud.color = cloud.color = $('cloudColor').value; setCloudMode('custom'); });
  $('bgs').addEventListener('click', function (e) { var b = e.target.getAttribute('data-bg'); if (b) setBg(b); });
  $('clearCloud').addEventListener('click', function () { cloud.clear(); });
  function readImage(input, cb) {
    var f = input.files && input.files[0]; if (!f) return;
    var img = new Image(); img.onload = function () { cb(img); }; img.src = URL.createObjectURL(f);
  }
  $('cloudImage').addEventListener('change', function () { readImage($('cloudImage'), function (img) { cloud.image = img; setCloudMode('image'); }); });
  $('bgImage').addEventListener('change', function () {
    readImage($('bgImage'), function (img) {
      $('stage').className = 'bg-custom'; $('stage').style.backgroundImage = 'url("' + img.src + '")';
      Array.prototype.forEach.call($('bgs').children, function (x) { x.className = ''; });
    });
  });
  function applyOpts() { $('trans').style.display = S.trans ? '' : 'none'; $('log').className = S.trans ? '' : 'hide-trans'; }

  /* ---------- microbiome ---------- */
  /* A plain model of where the gas comes from. Fermenters turn fibre into hydrogen and
     carbon dioxide. Three kinds of resident compete for that hydrogen: methanogens make
     methane from it (four volumes in, one out), sulphate reducers make hydrogen sulphide,
     acetogens make acetate, which is not a gas. Swallowed air adds nitrogen and oxygen.
     The numbers are illustrative; the directions are the textbook ones. */
  var BIO_ROWS = [
    ['Diet', [['fibre', 'Fibre and beans', 'Fermentable carbohydrate: the raw material for hydrogen and carbon dioxide.'],
      ['sulfur', 'Eggs, meat, cabbage', 'Sulphur and protein: the raw material for the smell.'],
      ['air', 'Swallowed air', 'Nitrogen and oxygen that came in at the top. Fizzy drinks and eating fast.']]],
    ['Residents', [['ferm', 'Fermenters', 'Bacteroides and company. They break down fibre and give off hydrogen and carbon dioxide.', '#3a9a5c'],
      ['meth', 'Methanogens', 'Methanobrevibacter. Four volumes of hydrogen and one of carbon dioxide become one of methane, so they shrink the total.', '#e08a1e'],
      ['srb', 'Sulphate reducers', 'Desulfovibrio. They turn hydrogen into hydrogen sulphide, the rotten-egg gas.', '#5b3fa0'],
      ['acet', 'Acetogens', 'Blautia and others. They turn hydrogen into acetate, which is not a gas.', '#2d7fc0'],
      ['prot', 'Protein fermenters', 'Some Clostridia. They make skatole, indole and thiols: little volume, much smell.', '#b8324a']]]
  ];
  var BIO_COL = { ferm: '#3a9a5c', meth: '#e08a1e', srb: '#5b3fa0', acet: '#2d7fc0', prot: '#b8324a' };
  var BIO_PRESETS = {
    'Balanced': { fibre: 0.45, sulfur: 0.3, air: 0.35, ferm: 0.55, meth: 0.25, srb: 0.3, acet: 0.35, prot: 0.3 },
    'Bean feast': { fibre: 1, sulfur: 0.2, air: 0.3, ferm: 0.95, meth: 0.15, srb: 0.2, acet: 0.15, prot: 0.2 },
    'Egg salad': { fibre: 0.3, sulfur: 1, air: 0.3, ferm: 0.5, meth: 0.1, srb: 1, acet: 0.2, prot: 0.95 },
    'Methane maker': { fibre: 0.75, sulfur: 0.25, air: 0.2, ferm: 0.8, meth: 1, srb: 0.1, acet: 0.1, prot: 0.25 },
    'Air swallower': { fibre: 0.2, sulfur: 0.15, air: 1, ferm: 0.3, meth: 0.15, srb: 0.15, acet: 0.4, prot: 0.15 },
    'After antibiotics': { fibre: 0.5, sulfur: 0.3, air: 0.35, ferm: 0.08, meth: 0.02, srb: 0.05, acet: 0.05, prot: 0.1 }
  };
  var GASES = [['n2', 'nitrogen', '#aebcc6'], ['o2', 'oxygen', '#dbe7ee'], ['h2', 'hydrogen', '#f2c14e'], ['co2', 'carbon dioxide', '#7f8b98'], ['ch4', 'methane', '#e07a3f']];

  function gasMix(b) {
    var sub = 0.2 + b.fibre;
    var h2 = 2.4 * b.ferm * sub, co2 = 0.25 + 1.3 * b.ferm * sub;
    var dm = 1.8 * b.meth, ds = 1.1 * b.srb * (0.3 + b.sulfur), da = b.acet, D = dm + ds + da;
    var used = h2 * D / (D + 0.7), um = D ? used * dm / D : 0, us = D ? used * ds / D : 0, ua = D ? used * da / D : 0;
    var ch4 = um / 4; co2 = Math.max(0.05, co2 - um / 4 - ua / 2); h2 -= used;
    var n2 = 0.45 + 1.7 * b.air, o2 = 0.02 + 0.12 * b.air, total = n2 + o2 + h2 + co2 + ch4;
    var ppm = 1 + 900 * (us / 4) * (0.3 + b.sulfur) / total, thiols = b.prot * (0.2 + b.sulfur);
    var M = (n2 * 28 + o2 * 32 + h2 * 2 + co2 * 44 + ch4 * 16) / total, gam = (n2 * 1.4 + o2 * 1.4 + h2 * 1.41 + co2 * 1.29 + ch4 * 1.31) / total;
    var ratio = Math.sqrt((gam / M) / (1.4 / 28.97));
    return { n2: n2 / total, o2: o2 / total, h2: h2 / total, co2: co2 / total, ch4: ch4 / total, total: total, ppm: ppm,
      smell: clamp(ppm / 60 + thiols * 0.5, 0, 1), ratio: ratio, speed: 353 * ratio, litres: total * 0.45 };
  }
  var mix = null;
  function setBio(o, keepPreset) {
    for (var k in o) if (k in S.bio) { S.bio[k] = clamp(+o[k], 0, 1); showRow('m_' + k, S.bio[k]); }
    mix = gasMix(S.bio);
    setSynth({ refill: clamp(0.12 + 0.19 * mix.total, 0, 1), gas: clamp(0.3 + 0.14 * mix.total, 0, 1), csound: clamp(mix.ratio - 0.7, 0, 1) }, false, true);
    cloud.stink = mix.smell;
    var bar = $('gasBar'), leg = [], i;
    bar.textContent = '';
    for (i = 0; i < GASES.length; i++) {
      var g = GASES[i], v = mix[g[0]], d = document.createElement('i');
      d.style.cssText = 'flex:' + Math.max(0.001, v).toFixed(4) + ';background:' + g[2]; d.title = g[1] + ' ' + (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%'; bar.appendChild(d);
      leg.push('<span><b style="background:' + g[2] + '"></b>' + g[1] + ' ' + (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%</span>');
    }
    $('gasLegend').innerHTML = leg.join(' ');
    var s = mix.smell, word = s < 0.1 ? 'barely any' : s < 0.3 ? 'ordinary' : s < 0.55 ? 'eggs' : s < 0.8 ? 'clears the room' : 'evacuate the building';
    $('bioRead').innerHTML = '<span>Volume: about <b>' + mix.litres.toFixed(1) + ' litres</b> a day</span><span>Hydrogen sulphide: <b>' + Math.round(mix.ppm) + ' ppm</b></span><span>Smell: <b>' + word + '</b></span>' +
      '<span>Speed of sound in the gas: <b>' + Math.round(mix.speed) + ' m/s</b> (air: 353)</span><span>Will it burn: <b>' + (mix.h2 > 0.04 || mix.ch4 > 0.05 ? 'yes' : 'no') + '</b></span>';
    if (!keepPreset) Array.prototype.forEach.call($('bioPresets').children, function (b) { b.className = ''; });
    save();
  }
  BIO_ROWS.forEach(function (g) {
    var h = document.createElement('h2'); h.textContent = g[0]; $('bioRows').appendChild(h);
    g[1].forEach(function (r) {
      addRow($('bioRows'), 'm_' + r[0], r[1], r[2], 0, 1, function () { return S.bio[r[0]]; }, function (v) { var o = {}; o[r[0]] = v; setBio(o); });
      if (r[3]) { var dot = document.createElement('b'); dot.style.cssText = 'display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;background:' + r[3]; var lab = rows['m_' + r[0]].input.parentNode.firstChild; lab.insertBefore(dot, lab.firstChild); }
    });
  });
  Object.keys(BIO_PRESETS).forEach(function (name) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = name;
    b.addEventListener('click', function () { setBio(BIO_PRESETS[name], true); Array.prototype.forEach.call($('bioPresets').children, function (x) { x.className = x === b ? 'on' : ''; }); });
    $('bioPresets').appendChild(b);
  });

  /* ---------- the anatomical drawing ---------- */
  /* Left: the large intestine from the front, so the viewer's left is the body's right.
     The path runs from the anus (0) to the caecum (1). Right: the anal canal, enlarged, cut
     from side to side. Coordinates are in units of the drawing's height. */
  var CP = [[0.50, 0.99], [0.50, 0.90], [0.505, 0.80], [0.54, 0.725], [0.62, 0.70], [0.70, 0.755], [0.79, 0.74], [0.835, 0.64], [0.845, 0.45], [0.84, 0.27],
    [0.80, 0.165], [0.72, 0.16], [0.62, 0.26], [0.50, 0.335], [0.38, 0.30], [0.28, 0.215], [0.20, 0.20], [0.155, 0.28], [0.15, 0.45], [0.155, 0.62], [0.16, 0.74], [0.17, 0.83]];
  var ASPECT = 1.2;
  var PATH = (function () {
    var pts = CP.map(function (p) { return [p[0] * ASPECT, p[1]]; }), raw = [], i, j, c;
    function cr(a, b, c2, d, t) { var t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3); }
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (j = 0; j < 14; j++) raw.push([cr(p0[0], p1[0], p2[0], p3[0], j / 14), cr(p0[1], p1[1], p2[1], p3[1], j / 14)]);
    }
    raw.push(pts[pts.length - 1]);
    var cum = [0]; for (i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    var M = 201, X = [], Y = [], NX = [], NY = [], total = cum[cum.length - 1]; c = 0;
    for (i = 0; i < M; i++) {
      var want = total * i / (M - 1);
      while (c < cum.length - 2 && cum[c + 1] < want) c++;
      var t = (want - cum[c]) / ((cum[c + 1] - cum[c]) || 1);
      X.push(raw[c][0] + (raw[c + 1][0] - raw[c][0]) * t); Y.push(raw[c][1] + (raw[c + 1][1] - raw[c][1]) * t);
    }
    for (i = 0; i < M; i++) {
      var a = Math.max(0, i - 1), b = Math.min(M - 1, i + 1), tx = X[b] - X[a], ty = Y[b] - Y[a], l = Math.hypot(tx, ty) || 1;
      NX.push(-ty / l); NY.push(tx / l);
    }
    return { M: M, X: X, Y: Y, NX: NX, NY: NY };
  })();
  var LABELS = [   /* text, text x, text y, alignment, path position it points at */
    ['rectum', 0.565, 0.955, 'left', 0.045], ['sigmoid colon', 0.78, 0.875, 'center', 0.2], ['descending colon', 0.765, 0.52, 'right', 0.4],
    ['splenic flexure', 0.9, 0.045, 'right', 0.53], ['transverse colon', 0.5, 0.165, 'center', 0.67], ['hepatic flexure', 0.3, 0.085, 'left', 0.83],
    ['ascending colon', 0.235, 0.42, 'left', 0.89], ['caecum', 0.29, 0.79, 'left', 0.985]
  ];
  var dg = { c: $('diagram'), drag: null, geo: null, gas: [], out: [], bugs: {} };
  (function () {
    var i, k;
    for (i = 0; i < 44; i++) dg.gas.push({ f: Math.random(), o: Math.random() * 2 - 1 });
    for (i = 0; i < 16; i++) dg.out.push({ y: Math.random(), o: Math.random() * 2 - 1 });
    for (k in BIO_COL) { dg.bugs[k] = []; for (i = 0; i < 44; i++) dg.bugs[k].push({ f: 0.07 + 0.93 * Math.pow(Math.random(), 0.62), o: (Math.random() < 0.5 ? -1 : 1) * Math.sqrt(Math.random()), ph: Math.random() * 6.28 }); }
  })();
  var COARSE = window.matchMedia && matchMedia('(pointer: coarse)').matches, HANDLE_R = COARSE ? 7.5 : 5, HIT = COARSE ? 26 : 15;
  function rectF() { return Engine.rectFrac(S.synth); }
  function knotF(i) { var rf = rectF(); return rf + (1 - rf) * i / 7; }     /* where width handle i sits */
  function rectHandleF() { return rectF() * 0.3; }
  function hwFromD(d, f) { return (0.3 + 0.7 * d) * 0.058 * (f < 0.02 ? 0.5 + 0.5 * f / 0.02 : 1); }
  function tubeHW(f) { f = clamp(f, 0, 1); return hwFromD(Engine.profile(S.synth, f), f); }   /* half-width of the lumen, in units of the drawing's height: the same shape the sound uses */
  /* the setting for key that makes the lumen at f this half-width (the shape is linear in each key there) */
  function solveWidth(key, f, hw) {
    var taper = f < 0.02 ? 0.5 + 0.5 * f / 0.02 : 1, want = (hw / (0.058 * taper) - 0.3) / 0.7;
    var trial = copy(S.synth); trial[key] = 1; var unit = Engine.profile(trial, f) || 1;
    return clamp(want / unit, 0, 1);
  }
  function geometry() {
    var c = dg.c, W = c.clientWidth, H = c.clientHeight, p = S.synth;
    var bh = Math.min(H - 14, (W * 0.66) / ASPECT), ox = 4, oy = (H - bh) / 2;
    var px0 = ox + bh * ASPECT + 8, cx = (px0 + W) / 2, y0 = 26, y1 = H * 0.40, y2 = H * 0.70, rC = 34 + 46 * p.cheek;
    var G = { W: W, H: H, bh: bh, ox: ox, oy: oy, reach: (10 + p.length * 170) / 180, px0: px0, cx: cx, y0: y0, y1: y1, y2: y2, rC: rC,
      gapMax: 3 + 22 * p.aperture, th: 9 + 15 * p.grip,
      rwMax: Math.max(24, Math.min((W - px0) / 2 - 4, 84) - 8), rw: 0, yTop: (y1 - 26) - ((y1 - 26) - (y0 - 6)) * (0.35 + 0.65 * p.rlen),
      pt: function (f, off) { var k = clamp(Math.round(f * (PATH.M - 1)), 0, PATH.M - 1); off = off || 0; return [ox + (PATH.X[k] + PATH.NX[k] * off) * bh, oy + (PATH.Y[k] + PATH.NY[k] * off) * bh]; } };
    G.rw = 12 + (G.rwMax - 12) * p.rwidth;     /* the rectum's half-width in the enlarged view uses all the room there is */
    return G;
  }
  function tubePoly(x, g, f0, f1, extra) {
    var M = PATH.M, a = Math.round(f0 * (M - 1)), b = Math.round(f1 * (M - 1)), k, q;
    x.beginPath();
    for (k = a; k <= b; k++) { q = g.pt(k / (M - 1), tubeHW(k / (M - 1)) + extra); x.lineTo(q[0], q[1]); }
    for (k = b; k >= a; k--) { q = g.pt(k / (M - 1), -tubeHW(k / (M - 1)) - extra); x.lineTo(q[0], q[1]); }
    x.closePath();
  }
  function drawDiagram(dt) {
    if (dg.c.clientWidth < 20) return;     /* in a closed tab */
    var c = dg.c, dpr = Math.min(window.devicePixelRatio || 1, 2), g = dg.geo = geometry(), p = S.synth, i, f, q, k, now = performance.now() / 1000;
    if (c.width !== Math.round(g.W * dpr) || c.height !== Math.round(g.H * dpr)) { c.width = Math.round(g.W * dpr); c.height = Math.round(g.H * dpr); }
    var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, g.W, g.H);
    var press = clamp(meter.press / 1.6, 0, 1), flow = clamp(meter.flow * 2.5, 0, 1), wall = 3.2 / g.bh;
    var stink = mix ? mix.smell : 0, gasCol = cloud.mode === 'green' ? '127,174,60' : cloud.mode === 'rainbow' ? '200,120,220' : Math.round(150 + 6 * stink) + ',' + Math.round(112 + 50 * stink) + ',' + Math.round(60 - 10 * stink);
    x.lineJoin = 'round'; x.lineCap = 'round';

    /* small intestine joining at the ileocaecal valve, and the appendix */
    var il = g.pt(0.925, -tubeHW(0.925)), ap0 = g.pt(0.985, -tubeHW(0.985) * 0.6);
    x.strokeStyle = '#a8504f'; x.lineWidth = 11; x.beginPath(); x.moveTo(il[0], il[1]); x.quadraticCurveTo(il[0] + g.bh * 0.07, il[1] + g.bh * 0.01, il[0] + g.bh * 0.13, il[1] - g.bh * 0.035); x.stroke();
    x.strokeStyle = '#f6c3b6'; x.lineWidth = 9; x.stroke();
    x.strokeStyle = '#a8504f'; x.lineWidth = 6; x.beginPath(); x.moveTo(ap0[0], ap0[1]); x.quadraticCurveTo(ap0[0] + g.bh * 0.05, ap0[1] + g.bh * 0.03, ap0[0] + g.bh * 0.035, ap0[1] + g.bh * 0.1); x.stroke();
    x.strokeStyle = '#f0a9a0'; x.lineWidth = 4; x.stroke();

    /* wall, with a rounded blind end at the caecum */
    var endP = g.pt(1), endR = tubeHW(1) * g.bh;
    x.fillStyle = '#f0a9a0'; x.strokeStyle = '#a8504f'; x.lineWidth = 1.2;
    x.beginPath(); x.arc(endP[0], endP[1], endR + 3.2, 0, 7); x.fill(); x.stroke();
    tubePoly(x, g, 0, 1, wall); x.fill(); x.stroke();
    x.beginPath(); x.arc(endP[0], endP[1], endR + 2.4, 0, 7); x.fill();
    /* contents above the gas, gas below it */
    x.fillStyle = '#8a623c'; tubePoly(x, g, Math.min(g.reach, 1), 1, 0); x.fill();
    if (g.reach < 1) { x.beginPath(); x.arc(endP[0], endP[1], endR, 0, 7); x.fill(); }
    x.fillStyle = '#fff6f1'; tubePoly(x, g, 0, Math.min(g.reach, 1), 0); x.fill();
    x.fillStyle = 'rgba(' + gasCol + ',' + (0.12 + 0.5 * press) + ')'; x.fill();
    /* semilunar folds between the pouches, and one of the three taeniae */
    x.strokeStyle = '#d98b84'; x.lineWidth = 1.4;
    for (i = 3; i <= 23; i++) {
      f = i / 23; if (f < rectF() + 0.01) continue;
      var hw = tubeHW(f), dep = hw * (0.25 + 0.5 * p.haustra);
      [-1, 1].forEach(function (s) { var a = g.pt(f, s * hw), b = g.pt(f, s * (hw - dep)); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); });
    }
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 2; x.beginPath();
    for (k = Math.round((rectF() + 0.01) * (PATH.M - 1)); k < PATH.M; k++) { q = g.pt(k / (PATH.M - 1)); x.lineTo(q[0], q[1]); } x.stroke();
    /* the rectum: its three folds, alternately from each side, and where it ends */
    var rf = rectF();
    x.strokeStyle = '#c9706c'; x.lineWidth = 2;
    Engine.FOLDS.forEach(function (fr, n) {
      var ff = fr * rf, side = n === 1 ? 1 : -1, hw2 = tubeHW(ff), a = g.pt(ff, side * hw2), b = g.pt(ff, side * hw2 * (1 - 0.15 - 0.75 * p.rfold));
      if (p.rfold > 0.03) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    });
    x.setLineDash([3, 3]); x.strokeStyle = 'rgba(43,27,23,.45)'; x.lineWidth = 1;
    var j1 = g.pt(rf, tubeHW(rf) + wall), j2 = g.pt(rf, -tubeHW(rf) - wall); x.beginPath(); x.moveTo(j1[0], j1[1]); x.lineTo(j2[0], j2[1]); x.stroke(); x.setLineDash([]);
    /* residents */
    for (k in BIO_COL) {
      var n = Math.round(44 * S.bio[k]); x.fillStyle = BIO_COL[k];
      for (i = 0; i < n; i++) { var bug = dg.bugs[k][i]; q = g.pt(bug.f, bug.o * (tubeHW(bug.f) - 2 / g.bh)); x.beginPath(); x.arc(q[0] + Math.sin(now * 2 + bug.ph) * 1.2, q[1] + Math.cos(now * 1.7 + bug.ph) * 1.2, 1.7, 0, 7); x.fill(); }
    }
    /* gas on the move */
    var ap = 0.25 + 1.6 * p.aperture, openN = clamp(meter.open / (ap * 0.7), 0, 1);
    x.fillStyle = 'rgba(' + gasCol + ',0.85)';
    for (i = 0; i < dg.gas.length; i++) {
      var d = dg.gas[i];
      d.f -= dt * flow * (0.35 + 0.8 * (1 - d.f)) / (0.25 + 0.75 * g.reach);
      d.o = clamp(d.o + (Math.random() - 0.5) * (0.05 + 0.35 * press), -1, 1);
      if (d.f <= 0.02) d.f = openN > 0.05 ? 0.75 + 0.25 * Math.random() : 0.02 + Math.random() * 0.05;
      f = d.f * Math.min(1, g.reach); q = g.pt(f, d.o * (tubeHW(f) - 2.5 / g.bh)); x.beginPath(); x.arc(q[0], q[1], 2, 0, 7); x.fill();
    }
    /* how far the gas reaches */
    var ra = g.pt(Math.min(1, g.reach), tubeHW(g.reach) + wall * 2), rb = g.pt(Math.min(1, g.reach), -tubeHW(g.reach) - wall * 2);
    x.strokeStyle = '#2b1b17'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ra[0], ra[1]); x.lineTo(rb[0], rb[1]); x.stroke();
    x.fillStyle = '#2b1b17'; x.beginPath(); x.arc(ra[0], ra[1], 4.5, 0, 7); x.fill();
    /* width handles: white where they shape the sound, grey where the colon is full */
    x.lineWidth = 1.5;
    for (i = 0; i < 8; i++) {
      f = knotF(i); q = g.pt(f, -(tubeHW(f) + wall + 3 / g.bh));
      x.fillStyle = f <= g.reach + 0.07 ? '#fff' : '#cfc4be'; x.strokeStyle = '#2b1b17'; x.beginPath(); x.arc(q[0], q[1], HANDLE_R, 0, 7); x.fill(); x.stroke();
    }
    f = rectHandleF(); q = g.pt(f, tubeHW(f) + wall + 3 / g.bh);      /* the rectum's own width handle, pink */
    x.fillStyle = '#f4a3b4'; x.beginPath(); x.arc(q[0], q[1], HANDLE_R, 0, 7); x.fill(); x.stroke();
    /* names */
    x.font = '10px Verdana, sans-serif'; x.fillStyle = '#4a3a35'; x.strokeStyle = 'rgba(74,58,53,.5)'; x.lineWidth = 0.8;
    LABELS.forEach(function (L) {
      var at = L[0] === 'rectum' ? rectF() * 0.5 : L[4], tx = g.ox + L[1] * ASPECT * g.bh, ty = g.oy + L[2] * g.bh, to = g.pt(at);
      x.textAlign = L[3]; x.fillText(L[0], tx, ty);
      var w = x.measureText(L[0]).width, ax = L[3] === 'left' ? tx - 3 : L[3] === 'right' ? tx + 3 : tx, sx = L[3] === 'center' ? tx : ax, sy = ty - 3;
      if (L[3] === 'center') sy = to[1] < ty ? ty - 11 : ty + 3;
      var dx = to[0] - sx, dy = to[1] - sy, dl = Math.hypot(dx, dy) || 1, stop = Math.max(0, dl - tubeHW(at) * g.bh - 5);
      if (stop > 4) { x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + dx / dl * stop, sy + dy / dl * stop); x.stroke(); }
      void w;
    });
    x.textAlign = 'left'; x.fillText('ileum', il[0] + g.bh * 0.14, il[1] - g.bh * 0.03); x.fillText('appendix', ap0[0] + g.bh * 0.055, ap0[1] + g.bh * 0.1);
    x.fillStyle = '#9a827a'; x.fillText('front view', g.ox + 2, g.H - 4);

    /* ---- the anal canal, enlarged ---- */
    var cx = g.cx, gap = openN * g.gapMax, t = p.tension, half = Math.min((g.W - g.px0) / 2 - 4, 84);
    x.strokeStyle = '#e3cfc6'; x.lineWidth = 1; x.beginPath(); x.moveTo(g.px0 - 4, 6); x.lineTo(g.px0 - 4, g.H - 6); x.stroke();
    x.fillStyle = '#9a827a'; x.textAlign = 'center'; x.fillText('anal canal, enlarged', cx, 12);
    /* surrounding tissue */
    x.fillStyle = '#fbe6d8'; x.beginPath(); x.moveTo(cx - half, g.y0 - 6); x.lineTo(cx + half, g.y0 - 6); x.lineTo(cx + half, g.y2 + 4); x.lineTo(cx - half, g.y2 + 4); x.closePath(); x.fill();
    /* rectum: wide above, funnelling into the canal */
    var rw = g.rw, cw = Math.max(1.2, gap / 2), sw = Math.min(rw, 7 + 22 * p.d0), yT = g.yTop;
    /* sigmoid colon above, the rectum swelling below it, funnelling into the canal */
    x.beginPath(); x.moveTo(cx - sw, g.y0 - 6); x.lineTo(cx - sw, yT - 12); x.quadraticCurveTo(cx - rw, yT - 6, cx - rw, yT + 10); x.lineTo(cx - rw, g.y1 - 26);
    x.quadraticCurveTo(cx - rw, g.y1, cx - cw, g.y1 + 6); x.lineTo(cx - cw, g.y2 + 4);
    x.lineTo(cx + cw, g.y2 + 4); x.lineTo(cx + cw, g.y1 + 6); x.quadraticCurveTo(cx + rw, g.y1, cx + rw, g.y1 - 26);
    x.lineTo(cx + rw, yT + 10); x.quadraticCurveTo(cx + rw, yT - 6, cx + sw, yT - 12); x.lineTo(cx + sw, g.y0 - 6); x.closePath();
    x.fillStyle = '#fff6f1'; x.fill(); x.fillStyle = 'rgba(' + gasCol + ',' + (0.12 + 0.5 * press) + ')'; x.fill();
    x.strokeStyle = '#a8504f'; x.lineWidth = 3; x.stroke(); x.strokeStyle = '#f0a9a0'; x.lineWidth = 1.6; x.stroke();
    /* the folds of the rectum: shelves from alternate sides */
    if (p.rfold > 0.03) {
      x.fillStyle = '#f0a9a0'; x.strokeStyle = '#a8504f'; x.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach(function (fr, n) {
        var yy = yT + 12 + (g.y1 - 40 - yT) * fr, side = n === 1 ? 1 : -1, len = (0.15 + 0.75 * p.rfold) * rw;
        x.beginPath(); x.moveTo(cx + side * rw, yy - 4); x.quadraticCurveTo(cx + side * (rw - len), yy - 2, cx + side * (rw - len), yy + 1);
        x.quadraticCurveTo(cx + side * (rw - len * 0.6), yy + 5, cx + side * rw, yy + 4); x.closePath(); x.fill(); x.stroke();
      });
    }
    /* handles: the rectum's width (pink) and where it ends (dark) */
    x.lineWidth = 1.5; x.strokeStyle = '#2b1b17';
    x.fillStyle = '#f4a3b4'; x.beginPath(); x.arc(cx + rw, (yT + g.y1 - 26) / 2, HANDLE_R, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#2b1b17'; x.beginPath(); x.arc(cx - rw, yT + 10, HANDLE_R - 1, 0, 7); x.fill();
    /* levator ani slings, external sphincter (striped, voluntary), internal sphincter (smooth) */
    x.strokeStyle = '#c98d86'; x.lineWidth = 6;
    [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(cx + s * (cw + 14 + g.th), g.y1 + 14); x.lineTo(cx + s * half, g.y1 - 30); x.stroke(); });
    var ext = 'rgb(' + Math.round(226 - 90 * t) + ',' + Math.round(96 - 56 * t) + ',' + Math.round(104 - 50 * t) + ')';
    [-1, 1].forEach(function (s) {
      var xi = cx + s * (cw + 2), yA = g.y1 + 10, yB = g.y2 - 2;
      x.fillStyle = '#f3b9c4'; x.strokeStyle = '#a8504f'; x.lineWidth = 1;
      x.beginPath(); x.rect(Math.min(xi, xi + s * 7), yA, 7, yB - yA - 12); x.fill(); x.stroke();
      var xe = xi + s * 9;
      x.fillStyle = ext; x.strokeStyle = '#6e1f30'; x.beginPath(); x.rect(Math.min(xe, xe + s * g.th), yA + 8, g.th, yB - yA - 4); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(110,31,48,.45)'; for (var yy = yA + 14; yy < yB + 2; yy += 5) { x.beginPath(); x.moveTo(xe, yy); x.lineTo(xe + s * g.th, yy); x.stroke(); }
    });
    /* how far it can open */
    x.setLineDash([2, 3]); x.strokeStyle = 'rgba(43,27,23,.5)'; x.lineWidth = 1;
    [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(cx + s * g.gapMax / 2, g.y1 + 10); x.lineTo(cx + s * g.gapMax / 2, g.y2); x.stroke(); });
    x.setLineDash([]);
    /* cheeks either side of the cleft */
    var gapC = (p.spread >= 0 ? 3 + 30 * p.spread : 3 * (1 + p.spread)) + clamp(meter.cheek * 3, 0, 9) * (0.5 + 0.5 * Math.sin(now * 45));
    x.save(); x.beginPath(); x.rect(g.px0, g.y2 + 4, g.W - g.px0, g.H - g.y2 - 4); x.clip();
    x.fillStyle = S.butt.skin; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1.5;
    [-1, 1].forEach(function (s) { x.beginPath(); x.ellipse(cx + s * (gapC / 2 + g.rC * 1.05), g.y2 + 2 + g.rC * 0.62, g.rC * 1.05, g.rC, 0, 0, 7); x.fill(); x.stroke(); });
    x.restore();
    /* gas leaving */
    if (openN > 0.04) {
      x.fillStyle = 'rgba(' + gasCol + ',0.85)';
      for (i = 0; i < dg.out.length; i++) {
        var o = dg.out[i]; o.y += dt * (0.5 + 2.6 * flow); if (o.y > 1) { o.y -= 1; o.o = Math.random() * 2 - 1; }
        var yy2 = g.y1 - 10 + o.y * (g.H - g.y1 + 10), wide = yy2 < g.y1 + 6 ? rw * 0.5 : yy2 < g.y2 ? Math.max(0.5, cw - 1.5) : Math.max(1, gapC / 2 + (yy2 - g.y2) * 0.12);
        x.beginPath(); x.arc(cx + o.o * wide, yy2, 2, 0, 7); x.fill();
      }
    }
    x.fillStyle = '#4a3a35'; x.textAlign = 'left';
    x.fillText('sigmoid', g.px0 + 2, g.y0 + 2);
    x.textAlign = 'center'; x.fillStyle = '#8a6a60'; x.fillText('rectum', cx, Math.max(yT + 22, g.y1 - 44)); x.fillStyle = '#4a3a35'; x.textAlign = 'left';
    x.fillText('levator ani', g.px0 + 2, g.y1 - 34);
    x.textAlign = 'right'; x.fillText('internal', g.W - 3, g.y1 + 22); x.fillText('sphincter', g.W - 3, g.y1 + 33);
    x.textAlign = 'left'; x.fillText('external', g.px0 + 2, (g.y1 + g.y2) / 2 + 12); x.fillText('sphincter', g.px0 + 2, (g.y1 + g.y2) / 2 + 23);
    x.textAlign = 'center'; x.fillStyle = '#2b1b17'; x.fillText('cheek', cx - Math.min(half - 18, gapC / 2 + g.rC * 0.8), g.H - 8); x.fillText('cheek', cx + Math.min(half - 18, gapC / 2 + g.rC * 0.8), g.H - 8);
  }
  function dgPos(e) { var r = dg.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function nearestF(q) {
    var g = dg.geo, best = 0, bd = 1e9;
    for (var k = 0; k < PATH.M; k += 2) { var px = g.ox + PATH.X[k] * g.bh, py = g.oy + PATH.Y[k] * g.bh, d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = k; } }
    return { f: best / (PATH.M - 1), d: bd };
  }
  function dgApply(q) {
    var g = dg.geo, d = dg.drag, o = {};
    if (d.kind === 'dot' || d.kind === 'rdot') {
      var f = d.kind === 'dot' ? knotF(d.i) : rectHandleF(), c0 = g.pt(f), hw = Math.hypot(q.x - c0[0], q.y - c0[1]) / g.bh - 6.2 / g.bh;
      if (d.kind === 'dot') o['d' + d.i] = solveWidth('d' + d.i, f, hw); else o.rwidth = solveWidth('rwidth', f, hw);
    } else if (d.kind === 'rwidth') o.rwidth = clamp((Math.abs(q.x - g.cx) - 12) / (g.rwMax - 12), 0, 1);
    else if (d.kind === 'rlen') o.rlen = clamp((((g.y1 - 26) - q.y) / ((g.y1 - 26) - (g.y0 - 6)) - 0.35) / 0.65, 0, 1);
    else if (d.kind === 'reach') o.length = clamp((nearestF(q).f * 180 - 10) / 170, 0, 1);
    else if (d.kind === 'valve') o.aperture = clamp((2 * Math.abs(q.x - g.cx) - 3) / 22, 0.02, 1);
    else if (d.kind === 'cheeks') { var a = Math.abs(q.x - g.cx); o.spread = a < 3 ? clamp(a / 3 - 1, -1, 0) : clamp((2 * a - 3) / 30, 0, 1); }
    else return;
    setSynth(o, true);
  }
  dg.c.addEventListener('pointerdown', function (e) {
    var g = dg.geo; if (!g) return;
    var q = dgPos(e), best = -1, bd = HIT, i;
    if (q.x >= g.px0 - 4) {
      var midY = (g.yTop + g.y1 - 26) / 2;
      if (Math.hypot(q.x - (g.cx - g.rw), q.y - (g.yTop + 10)) < HIT) dg.drag = { kind: 'rlen' };
      else if (Math.hypot(q.x - (g.cx + g.rw), q.y - midY) < HIT || (q.y > g.yTop && q.y < g.y1 - 20 && Math.abs(Math.abs(q.x - g.cx) - g.rw) < 9)) dg.drag = { kind: 'rwidth' };
      else dg.drag = { kind: q.y < g.y1 + 6 ? 'push' : q.y < g.y2 ? 'valve' : 'cheeks' };
    } else {
      for (i = 0; i < 9; i++) {
        var f = i < 8 ? knotF(i) : rectHandleF(), h = g.pt(f, (i < 8 ? -1 : 1) * (tubeHW(f) + 6.2 / g.bh)), dd = Math.hypot(q.x - h[0], q.y - h[1]);
        if (dd < bd) { bd = dd; best = i; }
      }
      var r = g.pt(Math.min(1, g.reach), tubeHW(g.reach) + 6.4 / g.bh), near = nearestF(q);
      if (Math.hypot(q.x - r[0], q.y - r[1]) < Math.max(13, HIT - 6)) dg.drag = { kind: 'reach' };
      else if (best === 8) dg.drag = { kind: 'rdot' };
      else if (best >= 0) dg.drag = { kind: 'dot', i: best };
      else if (near.d < tubeHW(near.f) * g.bh + 4) dg.drag = { kind: near.f <= g.reach ? 'push' : 'reach' };
      else return;
    }
    if (dg.drag.kind === 'push') pushDown();
    dg.c.setPointerCapture(e.pointerId); e.preventDefault();
    dgApply(q);
  });
  dg.c.addEventListener('pointermove', function (e) { if (dg.drag) dgApply(dgPos(e)); });
  function dgUp() { if (dg.drag && dg.drag.kind === 'push') pushUp(); dg.drag = null; }
  dg.c.addEventListener('pointerup', dgUp); dg.c.addEventListener('pointercancel', dgUp);

  /* ---------- start ---------- */
  butt.set(S.butt); butt.spread = S.synth.spread; butt.turntable = S.turn;
  cloud.mode = S.cloud.mode; cloud.color = S.cloud.color; cloud.glitter = S.cloud.glitter; cloud.density = S.cloud.density; cloud.linger = S.cloud.linger;
  $('skin').value = S.butt.skin; $('cloudColor').value = S.cloud.color; $('optGlitter').checked = S.cloud.glitter; $('optAuto').checked = S.cloud.auto;
  $('optTrans').checked = S.trans; $('optReshape').checked = S.reshape; $('optTurn').checked = S.turn; $('optRing').checked = S.butt.ring > 0;
  setCloudMode(S.cloud.mode); setBg(S.bg); setRoom(S.room); applyOpts(); setBio({}, true);
  if (!butt.ok) note('This browser could not start WebGL, so the specimen is not drawn. The sound and the plan still work.' + (butt.error ? ' (' + butt.error + ')' : ''));
  note('The Oracle is in. It speaks only Flatulese; tick the box below for an English translation. Ask it something, or hold PUSH.');

  var last = performance.now(), gaugeFill = $('gauge').firstElementChild, cloudEl = $('cloud');
  function tick(dt, now) {
    butt.frame(dt);
    flowSm += (meter.flow - flowSm) * 0.4;
    var src = butt.ok ? butt.project() : { x: cloudEl.clientWidth / 2, y: cloudEl.clientHeight * 0.6, dx: 0, dy: 1, facing: 1, unit: cloudEl.clientHeight / 5 };
    cloud.emit(src, flowSm, dt); cloud.frame(dt);
    var z = src.facing >= -0.05 ? '3' : '1'; if (cloudEl.style.zIndex !== z) cloudEl.style.zIndex = z;
    gaugeFill.style.transform = 'scaleX(' + clamp(meter.reserve, 0, 1).toFixed(3) + ')';
    drawDiagram(dt);
    /* the meter stops arriving when the audio clock stops; let the valve close on screen */
    if (now - meterAt > 200) { meter.flow *= 0.85; meter.open *= 0.85; meter.cheek *= 0.85; }
  }
  function frame(now) {
    var ms = now - last; last = now;
    tick(Math.min(0.05, ms / 1000), now); butt.tune(ms);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* for the console, and for anyone who wants to script it */
  window.BrownTrombone = { state: S, setSynth: setSynth, setBio: setBio, gasMix: gasMix, setButt: setButt, setCloudMode: setCloudMode, setBg: setBg, ask: ask, step: function (dt) { tick(dt || 1 / 60, performance.now()); }, butt: butt, cloud: cloud, brain: brain, audio: A, meter: function () { return meter; }, diagram: function () { return dg.geo; } };
})();
