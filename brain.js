/* The Oracle's brain, and the rules that turn its words into wind.

   Two brains. The built-in one is a very small language model: a lookup
   table of reply lines plus a second-order Markov chain trained on them in
   the page. It needs no network. The other is a real small transformer
   (SmolLM2, 135 million parameters) that the visitor may choose to download;
   it runs in the browser too.

   Viral Public License. */
(function (root) {
  'use strict';

  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function frac(h, n) { return ((h >>> (n * 5)) & 1023) / 1023; }
  function words(s) { return (s.toLowerCase().match(/[a-z']+/g) || []); }

  /* ---------- the built-in brain ---------- */
  function Brain(corpus) {
    this.c = corpus || { greetings: ['...'], farewells: ['...'], questions: ['...'], statements: ['...'], insults: ['...'], compliments: ['...'], short: ['...'], topics: [] };
    this.recent = [];
    this.gen = null;          /* transformer pipeline, when loaded */
    this.history = [];
    this.train();
  }

  Brain.prototype.train = function () {
    var c = this.c, lines = [], k, i, j, self = this;
    for (k in c) if (k !== 'topics') lines = lines.concat(c[k]);
    for (i = 0; i < c.topics.length; i++) lines = lines.concat(c.topics[i].replies);
    this.chain = {}; this.starts = []; this.byWord = {}; this.vocab = {};
    var links = 0;
    lines.forEach(function (line) {
      var w = line.split(/\s+/);
      if (w.length < 3) return;
      self.starts.push([w[0], w[1]]);
      for (j = 0; j + 2 <= w.length; j++) {
        var key = w[j] + ' ' + w[j + 1], nx = j + 2 < w.length ? w[j + 2] : null;
        (self.chain[key] = self.chain[key] || []).push(nx); links++;
        var plain = w[j].toLowerCase().replace(/[^a-z]/g, '');
        if (plain.length > 3) (self.byWord[plain] = self.byWord[plain] || []).push([w[j], w[j + 1]]);
        self.vocab[plain] = 1;
      }
    });
    this.lineSet = {}; lines.forEach(function (l) { self.lineSet[l] = 1; });
    this.stats = { lines: lines.length, states: Object.keys(this.chain).length, links: links, vocab: Object.keys(this.vocab).length };
  };

  Brain.prototype.pick = function (list) {
    var fresh = list.filter(function (l) { return this.recent.indexOf(l) < 0; }, this);
    var pool = fresh.length ? fresh : list, l = pool[(Math.random() * pool.length) | 0];
    this.recent.push(l); if (this.recent.length > 60) this.recent.shift();
    return l;
  };

  /* A new sentence from the chain, starting at a word from the visitor's message when it knows one. */
  Brain.prototype.ramble = function (seedWords) {
    for (var attempt = 0; attempt < 12; attempt++) {
      var st = null, i;
      for (i = 0; seedWords && i < seedWords.length && !st; i++) {
        var opts = this.byWord[seedWords[i]];
        if (opts && Math.random() < 0.8) { st = opts[(Math.random() * opts.length) | 0]; st = [st[0].charAt(0).toUpperCase() + st[0].slice(1), st[1]]; }
      }
      if (!st) st = this.starts[(Math.random() * this.starts.length) | 0];
      var out = [st[0], st[1]];
      while (out.length < 24) {
        var nx = this.chain[out[out.length - 2] + ' ' + out[out.length - 1]];
        if (!nx) break;
        var w = nx[(Math.random() * nx.length) | 0];
        if (w === null) break;
        out.push(w);
      }
      var s = out.join(' ');
      if (out.length >= 6 && out.length < 22 && /[.?]$/.test(s) && !this.lineSet[s]) return s;
    }
    return null;
  };

  var RE_GREET = /^(hi|hello|hey|yo|sup|howdy|hola|greetings|good (morning|evening|afternoon|day))\b/;
  var RE_BYE = /\b(bye|goodbye|farewell|see (you|ya)|cya|good ?night|later|i'?m (leaving|going)|gotta go)\b/;
  var RE_RUDE = /\b(stupid|dumb|idiot|gross|disgusting|stink|stinks|stinky|smelly|shut up|hate you|ugly|suck|sucks|loser|fuck|shit|crap|useless|worst|nasty|moron|lame|boring|trash|garbage)\b/;
  var RE_NICE = /\b(love you|love it|great|beautiful|amazing|nice|good job|well done|thank|thanks|awesome|genius|cool|wonderful|best|brilliant|impressive|lovely|bravo|respect|proud)\b/;
  var RE_ASK = /\?\s*$|^(who|what|when|where|why|how|which|do|does|did|is|are|am|can|could|will|would|should|have|has|may|was|were)\b/;

  Brain.prototype.topicFor = function (ws) {
    var best = null, bestScore = 0, t = this.c.topics;
    for (var i = 0; i < t.length; i++) {
      var sc = 0;
      for (var j = 0; j < t[i].keys.length; j++) {
        var key = t[i].keys[j];
        if (key.indexOf(' ') >= 0) { if (ws.join(' ').indexOf(key) >= 0) sc += 2; continue; }
        for (var q = 0; q < ws.length; q++) {
          var w = ws[q];
          if (w === key || w === key + 's' || w + 's' === key || (key.length > 4 && w.length > 4 && (w.indexOf(key) === 0 || key.indexOf(w) === 0))) { sc += 1 + key.length / 20; break; }
        }
      }
      if (sc > bestScore) { bestScore = sc; best = t[i]; }
    }
    return best;
  };

  /* The built-in brain's answer. */
  Brain.prototype.reply = function (text) {
    var low = (text || '').toLowerCase().trim(), ws = words(low), c = this.c, line, topic = this.topicFor(ws);
    if (RE_GREET.test(low) && ws.length < 5) line = this.pick(c.greetings);
    else if (RE_BYE.test(low) && ws.length < 7) line = this.pick(c.farewells);
    else if (topic) line = this.pick(topic.replies);
    else if (RE_RUDE.test(low)) line = this.pick(c.insults);
    else if (RE_NICE.test(low)) line = this.pick(c.compliments);
    else if (ws.length < 2) line = this.pick(c.short);
    else if (RE_ASK.test(low)) line = this.pick(c.questions);
    else line = this.pick(c.statements);
    /* now and then it improvises, alone or after the stock line */
    var content = ws.filter(function (w) { return w.length > 3; }), r = Math.random();
    if (r < 0.34) {
      var extra = this.ramble(content);
      if (extra) line = (!topic && r < 0.12) ? extra : (line + ' ' + extra).split(/\s+/).length <= 22 ? line + ' ' + extra : line;
    }
    return line;
  };

  /* ---------- the optional transformer ---------- */
  Brain.MODEL = 'HuggingFaceTB/SmolLM2-135M-Instruct';
  Brain.LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';
  var SYSTEM = 'You are the Oracle, a talking human rear end that speaks only in farts. This text is the subtitle of what you just said. ' +
    'Answer in one or two short, dry sentences. Be earnest and a little pompous. Mention gas, pressure, your colon or your cheeks when it fits. Never use lists or emoji.';

  Brain.prototype.loadModel = function (onProgress) {
    var self = this;
    if (this.gen) return Promise.resolve();
    return import(Brain.LIB).then(function (mod) {
      self.lib = mod;
      if (mod.env) mod.env.allowLocalModels = false;
      var files = {};
      return mod.pipeline('text-generation', Brain.MODEL, {
        dtype: 'q8', device: 'wasm',
        progress_callback: function (p) {
          if (!onProgress || !p || !p.file) return;
          if (p.status === 'progress') files[p.file] = [p.loaded || 0, p.total || 0];
          var a = 0, b = 0; for (var f in files) { a += files[f][0]; b += files[f][1]; }
          onProgress(b ? a / b : 0, a, b);
        }
      });
    }).then(function (gen) { self.gen = gen; });
  };

  /* Streams the answer word by word through onWord; resolves with the whole text. */
  Brain.prototype.replyModel = function (text, onWord) {
    var self = this, mod = this.lib, buf = '', said = [], sentences = 0, done = false;
    var msgs = [{ role: 'system', content: SYSTEM }].concat(this.history.slice(-4)).concat([{ role: 'user', content: text }]);
    var stopper = mod.InterruptableStoppingCriteria ? new mod.InterruptableStoppingCriteria() : null;
    /* A model this small does not know when to stop, so stop it after two sentences. */
    function word(w) {
      if (done) return;
      said.push(w); onWord(w);
      if (/[.!?]["')]?$/.test(w)) sentences++;
      if ((sentences >= 2 && said.length >= 6) || (sentences >= 1 && said.length >= 16) || said.length >= 30) { done = true; if (stopper) stopper.interrupt(); }
    }
    function flush(final) {
      var m;
      while ((m = /^\s*(\S+)(\s+)/.exec(buf))) { word(m[1]); buf = buf.slice(m[0].length); }
      if (final && buf.trim()) { word(buf.trim()); buf = ''; }
    }
    var streamer = new mod.TextStreamer(this.gen.tokenizer, {
      skip_prompt: true, skip_special_tokens: true,
      callback_function: function (t) { buf += t; flush(false); }
    });
    var opts = { max_new_tokens: 48, do_sample: true, temperature: 0.75, top_p: 0.9, repetition_penalty: 1.18, streamer: streamer };
    if (stopper) opts.stopping_criteria = stopper;
    return this.gen(msgs, opts).then(function () {
      flush(true);
      var full = said.join(' ');
      self.history.push({ role: 'user', content: text }, { role: 'assistant', content: full });
      return full;
    });
  };

  /* ---------- words into wind ---------- */
  var VOWEL_H = { i: 0.2, y: 0.15, e: 0.1, a: 0, o: -0.11, u: -0.19 };
  var PLOSIVE = /^[pbtdkgcq]/, FRIC = /^(sh|th|ch|[sfzvhx])/, SOFT = /^[mnlrwj]/;

  function syllables(w) {
    var parts = w.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+(?![aeiouy]))?/g);
    if (!parts) return [w];
    /* silent final e: "make" is one beat, not two */
    if (parts.length > 1 && /^[^aeiouy]+e$/.test(parts[parts.length - 1]) && !/le$/.test(w)) { var last = parts.pop(); parts[parts.length - 1] += last; }
    return parts;
  }

  function onomato(syl, f) {
    var head = f.wet > 0.45 ? (f.kind === 'p' ? 'spl' : 'squ') : f.kind === 'p' ? (f.low ? 'b' : 'p') : f.kind === 'f' ? (f.low ? 'pf' : 'f') : f.kind === 's' ? (f.low ? 'br' : 'fr') : (f.low ? 'bl' : 'p');
    var n = clamp(Math.round(f.dur * 14), 1, 6), body;
    if (f.h > 0.12) body = (f.kind === 'f' ? 'w' : 'r') + new Array(n + 1).join('e');
    else if (f.h < -0.08) body = new Array(Math.ceil(n / 2) + 1).join('u') + new Array(Math.floor(n / 2) + 2).join('r');
    else if (f.kind === 'f') body = new Array(n + 2).join('f') + 'r';
    else body = (f.low ? 'r' : '') + new Array(n + 1).join('a');
    if (head.slice(-1) === body.charAt(0)) body = body.slice(1) || body;
    return head + body + (f.last ? (f.h > 0.12 ? 'p' : f.wet > 0.45 ? 'sh' : f.low ? 'p' : 't') : '');
  }

  /* Turn one word (with any punctuation attached) into timed synth events.
     base: the valve's resting settings. ctx: {i, n} position in the reply, n may be unknown (0).
     Returns {events, dur, ono, text}; event times count from the start of the word. */
  function scoreWord(token, base, ctx) {
    var m = /^([^A-Za-z0-9']*)([A-Za-z0-9']+)?(.*)$/.exec(token), core = m[2] || '', tail = m[3] || '';
    var w = core.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) {
      if (/\d/.test(core)) w = 'num' + ['oh', 'un', 'tu', 'tri', 'for', 'fi', 'six', 'sev', 'ate', 'ni'][core.charCodeAt(0) % 10];
      else return { events: [{ t: 0, gate: false }], dur: /[.!?;:]/.test(token) ? 0.28 : 0.12, ono: token.trim(), text: token };
    }
    var h = hash(w), syl = syllables(w), ev = [], t = 0, onos = [];
    var shout = core.length > 1 && core === core.toUpperCase() && /[A-Z]/.test(core), ask = /\?/.test(tail), bang = /!/.test(tail), stop = /[.!?]/.test(tail), comma = /[,;:]/.test(tail) || /^[-–—]+$/.test(tail.trim());
    var pos = ctx && ctx.n ? ctx.i / ctx.n : Math.min(1, ((ctx && ctx.i) || 0) / 14);
    var decl = -0.13 * pos, stressWord = w.length > 3;
    var wordWet = /sh|sp|bl|sl|w|oo|ui|qu/.test(w) ? 0.28 : 0;
    for (var s = 0; s < syl.length; s++) {
      var sy = syl[s], v = (sy.match(/[aeiouy]/) || ['a'])[0], last = s === syl.length - 1;
      var kind = PLOSIVE.test(sy) ? 'p' : FRIC.test(sy) ? 'f' : SOFT.test(sy) ? 's' : 'v';
      var hgt = VOWEL_H[v] || 0, stress = (stressWord && s === 0) ? 1 : 0.55;
      var dur = 0.075 + 0.026 * sy.length + (last ? 0.035 : 0) + (last && stop ? 0.13 : 0) + (frac(h, s % 4) - 0.5) * 0.03;
      if (shout) dur *= 1.25;
      var tension = base.tension + hgt + decl + (stress - 0.55) * 0.12 + (frac(h, 1) - 0.5) * 0.1;
      if (ask && last) tension += 0.24; else if (ask) tension += 0.06 * (s + 1);
      if (bang) tension += 0.08;
      if (last && stop && !ask) tension -= 0.1;
      var push = base.push * (0.7 + 0.42 * stress) + (shout ? 0.3 : 0) + (bang ? 0.22 : 0);
      var wet = clamp(base.wet + wordWet + (frac(h, 2) < 0.15 ? 0.3 : 0), 0, 1);
      var air = base.air, ap = base.aperture + (v === 'a' || v === 'o' ? 0.12 : -0.05);
      tension = clamp(tension, 0.02, 1); push = clamp(push, 0.12, 1);
      var P = { tension: tension, push: push, wet: wet, air: air, aperture: clamp(ap, 0.03, 1), reserve: 1 };
      if (kind === 'p') {
        /* a stop: shut, build pressure, burst */
        ev.push({ t: t, gate: false, p: { tension: tension, wet: wet, grip: clamp(base.grip + 0.18, 0, 1) } });
        ev.push({ t: t + 0.034, gate: true, p: { tension: P.tension, push: clamp(push + 0.3, 0, 1), wet: wet, air: air, aperture: P.aperture, grip: base.grip, reserve: 1 } });
        ev.push({ t: t + 0.085, p: { push: push } });
      } else if (kind === 'f') {
        /* a hiss: nearly shut, fast thin air, then it opens */
        ev.push({ t: t, gate: true, p: { tension: clamp(tension + 0.16, 0, 1), push: push * 0.8, air: clamp(air + 0.55, 0, 1), aperture: 0.06, wet: wet, reserve: 1 } });
        ev.push({ t: t + Math.min(0.075, dur * 0.45), p: P });
      } else if (kind === 's') {
        /* a glide: dip and recover without stopping the flow */
        ev.push({ t: t, gate: true, p: { tension: clamp(tension - 0.1, 0, 1), push: push * 0.85, air: air, aperture: P.aperture, wet: wet, reserve: 1 } });
        ev.push({ t: t + 0.05, p: P });
      } else ev.push({ t: t, gate: true, p: P });
      if (ask && last) ev.push({ t: t + dur * 0.5, p: { tension: clamp(tension + 0.14, 0, 1) } });
      if (last && stop && !ask) ev.push({ t: t + dur * 0.55, p: { tension: clamp(tension - 0.12, 0.02, 1), push: push * 0.7 } });
      onos.push(onomato(sy, { kind: kind, low: tension < 0.4, h: hgt, wet: wet, dur: dur, last: last }));
      t += dur;
    }
    /* what follows the word */
    var gap = stop ? 0.3 : comma ? 0.16 : (h % 3 === 0 ? 0.045 : 0);
    if (gap) { ev.push({ t: t, gate: false }); t += gap; }
    var ono = onos.join(syl.length > 3 ? '-' : '');
    if (shout || bang) ono = ono.toUpperCase();
    return { events: ev, dur: t, ono: ono + (ask ? '?' : bang ? '!' : stop ? '.' : comma ? ',' : ''), text: token };
  }

  /* ---------- how a reply reshapes the specimen ---------- */
  var CUES = [
    [/\b(big|bigger|huge|giant|large|massive|enormous|thicc|fat|dump truck)\b/, { butt: { size: 0.95, proj: 0.85, hips: 0.8 }, synth: { cheek: 0.9 } }],
    [/\b(small|smaller|tiny|little|flat|skinny|petite)\b/, { butt: { size: 0.12, proj: 0.15, hips: 0.25 }, synth: { cheek: 0.15 } }],
    [/\b(wet|wetter|juicy|soggy|rain|ocean|sea|water|soup|moist|swamp|slime)\b/, { synth: { wet: 0.9 } }],
    [/\b(dry|drier|desert|dust|sand|crisp)\b/, { synth: { wet: 0.02, air: 0.6 } }],
    [/\b(high|higher|squeak|squeaky|tight|whistle|mouse|soprano)\b/, { synth: { tension: 0.88, aperture: 0.25 } }],
    [/\b(deep|deeper|low|lower|bass|tuba|thunder|baritone)\b/, { synth: { tension: 0.1, length: 0.9, reson: 0.8 } }],
    [/\b(long|longer|forever|endless|marathon)\b/, { synth: { gas: 1, length: 0.85 } }],
    [/\b(short|quick|brief|fast)\b/, { synth: { gas: 0.25, length: 0.1 } }],
    [/\b(loud|louder|scream|yell|blast|explode|explosion|power|hard|harder)\b/, { synth: { push: 1, aperture: 0.9 } }],
    [/\b(quiet|quieter|soft|softer|whisper|gentle|silent|shh|sneaky)\b/, { synth: { push: 0.22, air: 0.9, aperture: 0.15, grip: 0.1 } }],
    [/\b(clench|hold|squeeze)\b/, { synth: { spread: -0.8, grip: 0.8 } }],
    [/\b(spread|open|relax|loose|looser)\b/, { synth: { spread: 0.9, grip: 0.05, flop: 0.8 } }],
    [/\b(jiggle|wobble|jelly|bounce|shake|twerk|soft)\b/, { butt: { firm: 0.02 }, shake: 5 }],
    [/\b(firm|toned|gym|squat|squats|muscle|exercise|steel|strong)\b/, { butt: { firm: 0.95, perk: 0.9 } }],
    [/\b(shiny|oil|oiled|glossy|sweat|sweaty)\b/, { butt: { gloss: 1 } }],
    [/\b(rainbow|glitter|sparkle|unicorn|magic|fabulous|party)\b/, { cloud: 'rainbow' }],
    [/\b(green|toxic|sick|rotten|poison|egg|eggs|sulfur|cabbage|broccoli)\b/, { cloud: 'green', bio: { sulfur: 0.95, srb: 0.85 } }],
    [/\b(methane|cow|cows|fire|flame|burn|lighter)\b/, { bio: { meth: 0.95, fibre: 0.8 } }],
    [/\b(antibiotic|antibiotics|sterile|soap)\b/, { bio: { ferm: 0.08, meth: 0.02, srb: 0.05, acet: 0.05, prot: 0.1 } }],
    [/\b(huge|massive|cavern|cave|echo|boom|deep|bass)\b/, { synth: { rwidth: 1, rlen: 0.9 } }],
    [/\b(wobble|wobbly|jelly|bouncy|bounce|baggy)\b/, { synth: { rstretch: 1 } }],
    [/\b(brown|beans|bean|chili|coffee|mud|chocolate)\b/, { cloud: 'brown', bio: { fibre: 0.95, ferm: 0.85 } }]
  ];
  var BUTT_KEYS = ['size', 'width', 'perk', 'proj', 'hips', 'waist', 'thigh', 'firm'];
  var SYNTH_KEYS = ['cheek', 'haustra', 'length', 'reson', 'flop', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'rwidth', 'rlen', 'rstretch', 'rfold'];

  /* What the visitor said and what the Oracle answered decide how it changes shape.
     Named cues win; otherwise the words are hashed and a few sliders move. */
  function mood(userText, reply) {
    var low = (userText || '').toLowerCase(), out = { butt: {}, synth: {}, bio: {}, cloud: null, shake: 0 }, hit = false, i, k;
    for (i = 0; i < CUES.length; i++) if (CUES[i][0].test(low)) {
      hit = true; var c = CUES[i][1];
      for (k in c.butt || {}) out.butt[k] = c.butt[k];
      for (k in c.synth || {}) out.synth[k] = c.synth[k];
      for (k in c.bio || {}) out.bio[k] = c.bio[k];
      if (c.cloud) out.cloud = c.cloud;
      if (c.shake) out.shake = c.shake;
    }
    var h = hash(reply || low), h2 = hash((reply || '') + '#');
    var nB = hit ? 1 : 3, nS = hit ? 1 : 3;
    for (i = 0; i < nB; i++) { k = BUTT_KEYS[(h >>> (i * 4)) % BUTT_KEYS.length]; if (!(k in out.butt)) out.butt[k] = 0.1 + 0.8 * frac(h2, i); }
    for (i = 0; i < nS; i++) { k = SYNTH_KEYS[(h2 >>> (i * 4)) % SYNTH_KEYS.length]; if (!(k in out.synth)) out.synth[k] = 0.1 + 0.8 * frac(h, i + 2); }
    if (!out.cloud) {
      if (RE_NICE.test(low)) out.cloud = 'rainbow'; else if (RE_RUDE.test(low)) out.cloud = 'green';
    }
    if (/!/.test(userText || '') || (userText && userText.length > 3 && userText === userText.toUpperCase() && /[A-Z]/.test(userText))) out.shake = Math.max(out.shake, 3);
    return out;
  }

  Brain.scoreWord = scoreWord; Brain.mood = mood; Brain.syllables = syllables; Brain.hash = hash;
  root.Brain = Brain;
})(typeof window !== 'undefined' ? window : globalThis);
