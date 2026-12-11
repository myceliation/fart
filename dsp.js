/* Flatus engine. A small physical model of a fart, in the manner of an
   articulatory voice synthesiser: gas under pressure, a sphincter that
   behaves like a brass player's lips, a colon that resonates behind it,
   and two cheeks that flap in front of it.

   One file, three uses: an AudioWorklet processor in the browser, a plain
   class on the main thread, and a module under Node for testing.

   Viral Public License. */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;
  var NSEG = 8;            /* diameter control points along the colon */
  var MAXN = 180;          /* longest waveguide, in sections */

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* Defaults. Everything is 0..1 except spread (-1 clenched .. 1 held apart). */
  var DEFAULTS = {
    push: 0.6,       /* abdominal pressure */
    tension: 0.42,   /* sphincter tone: pitch */
    grip: 0.3,       /* how hard it is held shut: pressure needed to open */
    aperture: 0.5,   /* how far it can open: flow and loudness */
    flop: 0.35,      /* loose tissue: pitch wander and stumble */
    wet: 0.15,       /* moisture: bubbles and sticking */
    air: 0.3,        /* turbulence: hiss */
    length: 0.45,    /* how far up the colon the gas column reaches */
    csound: 0.3,     /* speed of sound in the gas: 0.3 is air, hydrogen is faster, carbon dioxide slower */
    haustra: 0.4,    /* pouch depth along the colon */
    reson: 0.5,      /* how strongly the colon talks back to the valve */
    d0: 0.75, d1: 0.8, d2: 0.55, d3: 0.6, d4: 0.5, d5: 0.6, d6: 0.55, d7: 0.6,   /* colon widths, rectosigmoid to caecum */
    rwidth: 0.78,    /* rectum: width of the ampulla, the chamber just above the valve */
    rlen: 0.4,       /* rectum: length before the colon proper begins */
    rstretch: 0.5,   /* rectum: how far the wall gives under pressure (baggy .. stiff is 1 .. 0) */
    rfold: 0.3,      /* rectum: depth of the three transverse folds (valves of Houston) */
    cheek: 0.5,      /* cheek mass: flap rate and muffling */
    spread: 0.1,     /* -1 clenched .. 1 held apart */
    gas: 0.7,        /* reservoir size */
    refill: 0.5,     /* how fast the reservoir recovers */
    volume: 0.8
  };
  var KEYS = Object.keys(DEFAULTS);

  function Engine(sampleRate) {
    this.sr = sampleRate || 48000;
    this.dt = 1 / this.sr;
    this.p = {};       /* targets */
    this.s = {};       /* smoothed */
    for (var i = 0; i < KEYS.length; i++) { this.p[KEYS[i]] = DEFAULTS[KEYS[i]]; this.s[KEYS[i]] = DEFAULTS[KEYS[i]]; }
    this.gate = false;
    this.env = 0;            /* push envelope */
    this.reserve = 1;        /* 0..1 of the reservoir */
    /* sphincter */
    this.x1 = -0.2; this.v1 = 0; this.u1 = 0; this.u1prev = 0; this.stuck = 1;
    /* cheeks */
    this.x2 = 0; this.v2 = 0; this.u2 = 0;
    this.pUp = 0; this.pC = 0;
    /* colon waveguide */
    this.R = new Float32Array(MAXN + 1); this.L = new Float32Array(MAXN + 1);
    this.jR = new Float32Array(MAXN + 2); this.jL = new Float32Array(MAXN + 2);
    this.k = new Float32Array(MAXN + 1);
    this.N = 40; this.pT = 0; this.uAvg = 0;
    this.tractDirty = true;
    /* noise and filters */
    this.seed = 22222;
    this.wander = 0; this.wanderT = 0;
    this.bp1 = 0; this.bp2 = 0;        /* hiss band-pass state */
    this.lp1 = 0; this.lp2 = 0;        /* cheek low-pass */
    this.rum = 0;                      /* body rumble low-pass */
    this.hb1 = 0; this.hb2 = 0;        /* rectal chamber resonance */
    this.wph = 0;                      /* rectal wall wobble */
    this.dcx = 0; this.dcy = 0; this.prevU = 0;
    this.blips = [];
    /* meters */
    this.mFlow = 0; this.mLevel = 0; this.mOpen = 0; this.mCheek = 0; this.mPress = 0; this.mPulse = 0;
    this._lastOpen = false; this._pulseCount = 0;
  }

  Engine.DEFAULTS = DEFAULTS;

  /* The shape of the organ, shared with the drawing so that the picture is the model.
     pos runs from 0 at the anus to 1 at the caecum. The rectum takes the first stretch:
     narrow where it meets the canal, swelling into the ampulla, then easing into the colon. */
  function rectFrac(p) { return 0.04 + 0.12 * p.rlen; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var FOLDS = [0.42, 0.6, 0.8];
  function profile(p, pos) {
    var rf = rectFrac(p), u = clamp((pos - rf) / (1 - rf), 0, 1);
    var f = u * (NSEG - 1), a = Math.floor(f), b = Math.min(NSEG - 1, a + 1), t = f - a;
    var dc = p['d' + a] * (1 - t) + p['d' + b] * t;
    if (pos >= rf) return dc * (1 - p.haustra * 0.55 * (0.5 + 0.5 * Math.cos(TAU * 23 * pos)));
    var r = pos / rf, d = p.rwidth * (0.55 + 0.45 * smooth(0, 0.22, r));
    d += (dc - d) * smooth(0.6, 1, r);
    for (var i = 0; i < 3; i++) { var z = (r - FOLDS[i]) / 0.05; d *= 1 - p.rfold * 0.5 * Math.exp(-0.5 * z * z); }
    return d;
  }
  Engine.profile = profile;
  Engine.rectFrac = rectFrac;
  Engine.FOLDS = FOLDS;
  Engine.KEYS = KEYS;
  Engine.NSEG = NSEG;

  Engine.prototype.rnd = function () {           /* xorshift, -1..1 */
    var s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s;
    return (s >>> 0) / 2147483648 - 1;
  };

  Engine.prototype.set = function (obj) {
    for (var key in obj) {
      if (key === 'reserve') { this.reserve = clamp(+obj[key] || 0, 0, 1); continue; }
      if (!(key in this.p)) continue;
      var v = +obj[key]; if (v !== v) continue;
      this.p[key] = key === 'spread' ? clamp(v, -1, 1) : clamp(v, 0, 1);
      if (key === 'length' || key === 'haustra' || key === 'csound' || key.charAt(0) === 'd' || key === 'rwidth' || key === 'rlen' || key === 'rfold') this.tractDirty = true;
    }
  };

  Engine.prototype.setGate = function (on) { this.gate = !!on; };

  /* Rebuild the colon. The whole organ is MAXN sections long (about 1.3 m at 48 kHz in air).
     Only the part that holds gas takes part; the eight diameters are spread along the whole
     organ, so points beyond the gas do nothing. The rectum has no pouches, as in life. */
  Engine.prototype.buildTract = function () {
    var p = this.p, reach = 10 + p.length * (MAXN - 10), cR = 0.7 + p.csound;
    var N = clamp(Math.round(reach / cR), 8, MAXN);
    if (N !== this.N) { this.R.fill(0); this.L.fill(0); this.pT = 0; }
    this.N = N;
    var prev = 0;
    for (var i = 0; i < N; i++) {
      var pos = i / (N - 1) * reach / MAXN;
      var d = 0.12 + profile(p, pos);
      var area = d * d;
      this.k[i] = i === 0 ? 0 : (prev - area) / (prev + area);
      prev = area;
    }
    this.tractDirty = false;
  };

  Engine.prototype.blip = function (amp) {
    if (this.blips.length > 5) return;
    var f = 220 * Math.pow(2, (this.rnd() * 0.5 + 0.5) * 2.6);
    this.blips.push({ ph: 0, inc: TAU * f / this.sr, amp: amp, dec: Math.exp(-1 / (this.sr * (0.004 + 0.012 * (this.rnd() * 0.5 + 0.5)))), chirp: 1 + 0.00004 * (1 + this.rnd()) });
  };

  /* A short low flap: gas catching on a fold. */
  Engine.prototype.flap = function (amp) {
    if (this.blips.length > 7) return;
    var f = 140 * Math.pow(2, (this.rnd() * 0.5 + 0.5) * 1.6);
    this.blips.push({ ph: 0, inc: TAU * f / this.sr, amp: amp, dec: Math.exp(-1 / (this.sr * 0.0035)), chirp: 0.99998 });
  };

  /* Fill out[offset .. offset+n) with mono samples. */
  Engine.prototype.process = function (out, offset, n) {
    if (this.tractDirty) this.buildTract();
    var p = this.p, s = this.s, sr = this.sr, dt = this.dt;
    /* block-rate smoothing of the slow controls */
    var blk = 1 - Math.exp(-n / (sr * 0.02));
    for (var q = 0; q < KEYS.length; q++) { var key = KEYS[q]; s[key] += (p[key] - s[key]) * blk; }

    var N = this.N, R = this.R, L = this.L, jR = this.jR, jL = this.jL, k = this.k;

    /* sphincter */
    var fNat = 15 * Math.pow(2, s.tension * 3.5) * (1.2 - 0.45 * s.flop);
    var zeta1 = 0.06 + 0.05 * s.flop;
    var rest1 = -(0.03 + 0.55 * s.grip);
    var ap = 0.25 + 1.6 * s.aperture;
    var stickAmt = 0.25 * s.wet;
    /* rectum behind it */
    var dMin = Math.min(s.d2, s.d3, s.d4, s.d5);
    var C = (0.0012 + 0.006 * s.rwidth * s.rwidth) * (0.35 + 1.3 * s.rstretch) * (0.75 + 0.6 * s.rlen)
      * clamp(Math.pow(95 / fNat, 0.9), 0.2, 2.5);   /* a tighter valve couples to less of the chamber */
    var Rs = 0.5 + 2.0 * (1 - dMin) * (1 - dMin);
    var pMax = 0.25 + 1.75 * s.push;
    /* cheeks */
    var w2 = TAU * (58 - 44 * s.cheek);
    var zeta2 = 0.16 + 0.14 * s.cheek;
    var rest2 = s.spread >= 0 ? 0.12 + 1.6 * s.spread : 0.12 + 0.5 * s.spread;     /* <0: pressed shut */
    var C2 = 0.0016 + 0.004 * s.cheek;
    var muffle = clamp(0.25 + 0.6 * s.cheek - 0.5 * s.spread, 0, 1);
    var fc = 7000 * Math.pow(2, -muffle * 3.4);
    var lpA = 1 - Math.exp(-TAU * fc / sr);
    /* colon */
    var gT = 0.1 + 1.0 * s.reson;
    var loss = 0.9992 - 0.004 * (1 - s.reson);
    var zIn = 0.9;
    /* hiss band-pass (state variable), centre rises as the opening narrows */
    var fh = 900 + 2600 * (1 - s.aperture) + 800 * s.air;
    var svF = 2 * Math.sin(Math.PI * fh / sr), svQ = 0.9;
    var airAmt = 0.02 + 0.5 * s.air * s.air;
    var wetRate = s.wet * s.wet * 260;
    var vol = s.volume * 0.9;
    /* rectum: a baggy wall takes longer to pressurise and wobbles while it empties */
    var envUp = 1 - Math.exp(-1 / (sr * (0.012 + 0.16 * s.rstretch * s.rstretch))), envDn = 1 - Math.exp(-1 / (sr * 0.05));
    var wobF = TAU * (2.5 + 7 * (1 - s.rstretch)) * dt, wobD = 0.6 * Math.pow(Math.max(0, s.rstretch - 0.1), 1.3);
    /* the ampulla is a bottle with the canal for a neck: a bigger chamber booms lower */
    var vol2 = (0.2 + s.rwidth * s.rwidth) * (0.5 + s.rlen);
    var fH = clamp(70 / Math.sqrt(vol2), 45, 240), hbF = 2 * Math.sin(Math.PI * fH / sr), hbQ = 1 / (7 - 5 * s.rfold);
    var hbG = (0.15 + 0.9 * s.rwidth) * (0.4 + 0.6 * s.reson);
    var flapRate = s.rfold * s.rfold * 140;
    var drain = dt / (0.12 + 2.4 * s.gas * s.gas);        /* reservoir seconds at unit flow */
    var fill = dt * (0.03 + 0.9 * s.refill * s.refill);
    var kc = 9, zc = 0.5, inert = 0.0035 + 0.004 * s.flop;
    var x1 = this.x1, v1 = this.v1, u1 = this.u1, x2 = this.x2, v2 = this.v2, u2 = this.u2;
    var pUp = this.pUp, pC = this.pC, pT = this.pT, uAvg = this.uAvg, env = this.env, reserve = this.reserve;
    var sumFlow = 0, sumSq = 0, maxOpen = 0, maxCheek = 0;

    for (var i = 0; i < n; i++) {
      /* push envelope and reservoir */
      var target = this.gate ? 1 : 0;
      env += (target - env) * (target > env ? envUp : envDn);
      var gasF = reserve > 0.25 ? 1 : reserve * 4;
      var pSup = pMax * env * (0.25 + 0.75 * gasF) * (reserve > 0.002 ? 1 : 0);
      if (wobD > 0) { this.wph += wobF * (1 + 0.2 * this.wander); pSup *= 1 + wobD * (Math.sin(this.wph) + 0.35 * Math.sin(2.03 * this.wph)); }

      /* slow wander of the valve's natural rate */
      if (--this.wanderT <= 0) { this.wanderTarget = this.rnd(); this.wanderT = sr * (0.01 + 0.05 * (this.rnd() * 0.5 + 0.5)); }
      this.wander += ((this.wanderTarget || 0) - this.wander) * 0.0009;
      var w1 = TAU * fNat * (1 + this.wander * (0.05 + 0.5 * s.flop)) * (0.82 + 0.3 * pUp);   /* stretched tissue is stiffer */

      /* sphincter: a sprung mass pushed open by the pressure across it */
      var dp1 = pUp + gT * pT - pC;
      var hold = x1 < 0 ? rest1 - stickAmt * this.stuck : rest1;
      /* The air beyond the valve has mass. While the flow is growing that air pushes back and
         holds the lips apart; while it is falling it lets them go. This is what keeps a
         brass player's lips, and this valve, buzzing. */
      var lift = (u1 - this.u1prev) * sr * inert; this.u1prev = u1;
      if (lift > 1.2) lift = 1.2; else if (lift < -1.2) lift = -1.2;
      var a1 = w1 * w1 * (dp1 + lift - (x1 - hold)) - 2 * zeta1 * w1 * v1;
      if (x1 < 0) a1 += -w1 * w1 * kc * x1 - 2 * zc * w1 * v1;
      v1 += a1 * dt; x1 += v1 * dt;
      if (x1 > 1.6) { x1 = 1.6; if (v1 > 0) v1 = 0; }
      if (x1 > 0) this.stuck = 0; else if (x1 < -0.02) this.stuck = 1;
      var open1 = x1 > 0 ? x1 * ap : 0;
      var uT = open1 * dp1 / Math.sqrt(Math.abs(dp1) + 0.02);
      u1 += (uT - u1) * 0.35;

      /* rectum: fed through the colon's narrowest part, drained by the valve */
      var qin = (pSup - pUp) / Rs;
      pUp += dt * (qin - u1) / C;
      if (pUp < -0.2) pUp = -0.2;
      if (qin > 0) reserve -= qin * drain;
      if (!this.gate) reserve += fill;
      if (reserve < 0) reserve = 0; else if (reserve > 1) reserve = 1;

      /* colon: a lossy tube of varying width, shaken by the flow leaving it */
      uAvg += (u1 - uAvg) * 0.0006;
      var refNear = open1 > 0 ? 0.92 - 0.5 * Math.min(1, open1) : 0.92;
      jR[0] = L[0] * refNear - (u1 - uAvg) * zIn;
      jL[N] = R[N - 1] * 0.82;
      for (var m = 1; m < N; m++) {
        var w = k[m] * (R[m - 1] + L[m]);
        jR[m] = R[m - 1] - w; jL[m] = L[m] + w;
      }
      for (m = 0; m < N; m++) { R[m] = jR[m] * loss; L[m] = jL[m + 1] * loss; }
      pT = R[0] + L[0];
      if (pT > 3) pT = 3; else if (pT < -3) pT = -3;

      /* cheeks: a second, heavier valve fed by the gap between them */
      var a2 = w2 * w2 * (pC * 1.4 - (x2 - rest2)) - 2 * zeta2 * w2 * v2;
      if (x2 < 0) a2 += -w2 * w2 * 6 * x2 - 2 * 0.6 * w2 * v2;
      v2 += a2 * dt; x2 += v2 * dt;
      if (x2 > 2.4) { x2 = 2.4; if (v2 > 0) v2 = 0; }
      var open2 = x2 > 0 ? x2 * 1.5 : 0;
      var u2T = open2 * pC / Math.sqrt(Math.abs(pC) + 0.02);
      u2 += (u2T - u2) * 0.35;
      pC += dt * (u1 - u2) / C2;
      if (pC < 0) pC = 0; else if (pC > 4) pC = 4;

      /* what reaches the air: the change in flow, plus some of the flow itself */
      var du = (u2 - this.prevU) * sr / 900; this.prevU = u2;
      var y = du * 0.9 + u2 * 0.35;

      /* turbulence, loudest when the gap is narrow and the flow is fast */
      var white = this.rnd();
      var speed = u1 / (open1 + 0.15);
      var nz = white * speed * Math.sqrt(Math.abs(u1)) * airAmt;
      this.bp2 += svF * this.bp1;
      var hp = nz - this.bp2 - svQ * this.bp1;
      this.bp1 += svF * hp;
      y += this.bp1 * 1.6;

      /* the rectal chamber rings, excited by the gas leaving it */
      this.hb2 += hbF * this.hb1;
      var hbx = (u1 - uAvg) - this.hb2 - hbQ * this.hb1;
      this.hb1 += hbF * hbx;
      y += this.hb1 * hbG * hbQ * 0.45;
      /* gas catching on the rectal folds */
      if (flapRate > 0 && u1 > 0.05 && (this.rnd() * 0.5 + 0.5) < flapRate * dt * u1) this.flap(0.06 + 0.25 * s.rfold * Math.min(1, u1));

      /* bubbles */
      if (wetRate > 0 && u1 > 0.02 && (white * 0.5 + 0.5) < wetRate * dt * (0.3 + u1)) {
        this.blip(0.1 + 0.35 * s.wet * Math.min(1, u1 * 2));
        v1 -= w1 * 0.25 * s.wet;
      }
      for (var b = this.blips.length - 1; b >= 0; b--) {
        var bl = this.blips[b];
        y += Math.sin(bl.ph) * bl.amp; bl.ph += bl.inc; bl.inc *= bl.chirp; bl.amp *= bl.dec;
        if (bl.amp < 0.0005) this.blips.splice(b, 1);
      }

      /* flesh in the way */
      this.lp1 += (y - this.lp1) * lpA; this.lp2 += (this.lp1 - this.lp2) * lpA;
      this.rum += (pT - this.rum) * 0.05;
      var z = this.lp2 + this.rum * 0.12 * s.reson;
      /* dc block, soft clip */
      var dcy = z - this.dcx + 0.9985 * this.dcy; this.dcx = z; this.dcy = dcy;
      var o = dcy * vol * 3.2;
      o = o > 1.5 ? 1 : o < -1.5 ? -1 : o - o * o * o * 0.1481;
      out[offset + i] = o;

      sumFlow += u2; sumSq += o * o;
      if (open1 > maxOpen) maxOpen = open1;
      if (open2 > maxCheek) maxCheek = open2;
      var isOpen = x1 > 0;
      if (isOpen && !this._lastOpen) this._pulseCount++;
      this._lastOpen = isOpen;
    }

    this.x1 = x1; this.v1 = v1; this.u1 = u1; this.x2 = x2; this.v2 = v2; this.u2 = u2;
    this.pUp = pUp; this.pC = pC; this.pT = pT; this.uAvg = uAvg; this.env = env; this.reserve = reserve;
    /* guard against a blow-up reaching the speakers */
    if (!(x1 === x1) || !(pUp === pUp) || !(this.dcy === this.dcy)) this.reset();
    this.mFlow = sumFlow / n; this.mLevel = Math.sqrt(sumSq / n);
    this.mOpen = maxOpen; this.mCheek = maxCheek; this.mPress = pUp;
  };

  Engine.prototype.reset = function () {
    this.x1 = -0.2; this.v1 = 0; this.u1 = 0; this.x2 = 0; this.v2 = 0; this.u2 = 0;
    this.pUp = 0; this.pC = 0; this.pT = 0; this.uAvg = 0; this.prevU = 0;
    this.R.fill(0); this.L.fill(0);
    this.bp1 = this.bp2 = this.lp1 = this.lp2 = this.rum = this.dcx = this.dcy = this.hb1 = this.hb2 = 0;
    this.blips.length = 0;
  };

  /* ---- Player: the engine plus a queue of timed events. Used by the worklet
     and, where worklets are missing, by a ScriptProcessor on the main thread. ---- */
  function Player(sr, post) {
    this.sr = sr; this.engine = new Engine(sr); this.queue = []; this.frame = 0; this.sinceMeter = 0; this.post = post;
  }
  Player.prototype.handle = function (d) {
    var eng = this.engine, q = this.queue;
    if (d.type === 'set') eng.set(d.p);
    else if (d.type === 'gate') eng.setGate(d.on);
    else if (d.type === 'score') {
      /* events: [{t: seconds from now, p: {...}, gate: bool, id}] */
      if (d.clear) q.length = 0;
      for (var i = 0; i < d.events.length; i++) {
        var ev = d.events[i];
        q.push({ f: this.frame + Math.max(0, Math.round(ev.t * this.sr)), p: ev.p, gate: ev.gate, id: ev.id });
      }
      q.sort(function (a, b) { return a.f - b.f; });
    } else if (d.type === 'stop') { q.length = 0; eng.setGate(false); }
  };
  Player.prototype.render = function (out) {
    var n = out.length, pos = 0, eng = this.engine, q = this.queue;
    while (pos < n) {
      while (q.length && q[0].f <= this.frame + pos) {
        var ev = q.shift();
        if (ev.p) eng.set(ev.p);
        if (ev.gate !== undefined) eng.setGate(ev.gate);
        if (ev.id !== undefined) this.post({ type: 'ev', id: ev.id });
      }
      var end = n;
      if (q.length && q[0].f < this.frame + n) end = Math.max(pos + 1, q[0].f - this.frame);
      eng.process(out, pos, end - pos);
      pos = end;
    }
    this.frame += n; this.sinceMeter += n;
    if (this.sinceMeter >= this.sr / 50) {
      this.sinceMeter = 0;
      var pulses = eng._pulseCount; eng._pulseCount = 0;
      this.post({ type: 'meter', flow: eng.mFlow, level: eng.mLevel, open: eng.mOpen, cheek: eng.mCheek,
        press: eng.mPress, reserve: eng.reserve, pulses: pulses, busy: q.length > 0 || eng.gate });
    }
  };
  Engine.Player = Player;

  if (typeof registerProcessor === 'function' && typeof AudioWorkletProcessor === 'function') {
    var Proc = function () {
      var self = Reflect.construct(AudioWorkletProcessor, [], Proc);
      self.player = new Player(sampleRate, function (m) { self.port.postMessage(m); });
      self.port.onmessage = function (e) { self.player.handle(e.data); };
      return self;
    };
    Proc.prototype = Object.create(AudioWorkletProcessor.prototype);
    Proc.prototype.constructor = Proc;
    Proc.prototype.process = function (inputs, outputs) {
      var out = outputs[0][0]; if (!out) return true;
      this.player.render(out);
      for (var c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
      return true;
    };
    registerProcessor('flatus', Proc);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.FlatusEngine = Engine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
