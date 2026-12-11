/* The cloud: soft puffs on a 2D canvas, pushed out along the direction the
   valve points. Five kinds: brown, green, rainbow with glitter, any colour,
   and a picture that shows only where the cloud is (a track matte).

   Viral Public License. */
(function (root) {
  'use strict';

  function Cloud(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.mode = 'brown'; this.color = '#c8a2ff'; this.glitter = false;
    this.density = 0.6; this.linger = 0.5; this.stink = 0;      /* stink 0..1 turns the brown cloud sulphur-green */
    this.puffs = []; this.sparks = [];
    this.sprites = {};
    this.image = null;                 /* canvas or image used in picture mode */
    this.matte = document.createElement('canvas'); this.mctx = this.matte.getContext('2d');
    this.t = 0; this.acc = 0; this.hue = 0;
    this.dpr = Math.min(root.devicePixelRatio || 1, 2);
  }

  var PALETTES = {
    brown: ['#6b4a2b', '#7d5a36', '#8c6b3f', '#5a3d22', '#9a7b4f', '#74593a'],
    green: ['#7fae3c', '#9bc53d', '#5f8f2f', '#b5d156', '#6fa04a', '#8cbf4a']
  };

  Cloud.prototype.sprite = function (color) {
    var s = this.sprites[color]; if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 64;
    var g = s.getContext('2d');
    /* soft falloff through alpha, keeping the colour constant */
    var a = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(0.5, 'rgba(0,0,0,0.55)'); a.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = a; g.fillRect(0, 0, 64, 64);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, 64, 64);
    this.sprites[color] = s; return s;
  };

  Cloud.prototype.resize = function () {
    var c = this.canvas, w = Math.round(c.clientWidth * this.dpr), h = Math.round(c.clientHeight * this.dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.matte.width = w; this.matte.height = h; }
  };

  Cloud.prototype.pickColor = function () {
    if (this.mode === 'rainbow') { this.hue = (this.hue + 7 + Math.random() * 9) % 360; return 'hsl(' + (Math.round(this.hue / 15) * 15) + ',95%,62%)'; }
    if (this.mode === 'custom') return this.color;
    if (this.mode === 'image') return '#ffffff';
    var p = PALETTES[this.mode] || PALETTES.brown, col = p[(Math.random() * p.length) | 0];
    if (this.mode === 'brown' && this.stink > 0.1) {
      var k = Math.round(this.stink * 4) / 4 * 0.75, a = parseInt(col.slice(1), 16), t = [0x9c, 0xab, 0x30];
      col = 'rgb(' + [a >> 16 & 255, a >> 8 & 255, a & 255].map(function (v, i) { return Math.round(v + (t[i] - v) * k); }).join(',') + ')';
    }
    return col;
  };

  /* src: {x, y, dx, dy, unit} in CSS pixels; flow 0..1; dt seconds */
  Cloud.prototype.emit = function (src, flow, dt) {
    if (flow <= 0.004) return;
    var rate = (30 + 170 * this.density) * Math.min(1.5, flow * 3 + 0.15);
    this.acc += rate * dt;
    var u = src.unit, speed = u * (0.9 + 5.5 * Math.min(1, flow * 2.2));
    while (this.acc >= 1) {
      this.acc -= 1;
      if (this.puffs.length > 520) this.puffs.shift();
      var ang = (Math.random() - 0.5) * 0.7, ca = Math.cos(ang), sa = Math.sin(ang);
      var dx = src.dx * ca - src.dy * sa, dy = src.dx * sa + src.dy * ca, v = speed * (0.55 + Math.random() * 0.7);
      this.puffs.push({ x: src.x + (Math.random() - 0.5) * u * 0.12, y: src.y + (Math.random() - 0.5) * u * 0.12, vx: dx * v, vy: dy * v,
        r: u * (0.1 + Math.random() * 0.1), grow: u * (0.25 + Math.random() * 0.4), age: 0, life: (1.6 + Math.random() * 2.2) * (0.5 + 1.6 * this.linger),
        col: this.pickColor(), seed: Math.random() * 100, a: 0.34 + Math.random() * 0.2 });
      var glit = this.mode === 'rainbow' || this.glitter;
      if (glit && Math.random() < 0.75 && this.sparks.length < 420) {
        var sv = speed * (0.6 + Math.random() * 1.3);
        this.sparks.push({ x: src.x, y: src.y, vx: dx * sv + (Math.random() - 0.5) * u * 1.2, vy: dy * sv + (Math.random() - 0.5) * u * 1.2, age: 0, life: 1.4 + Math.random() * 2.6,
          size: u * (0.008 + Math.random() * 0.016), tw: 6 + Math.random() * 16, ph: Math.random() * 6.28, hue: (Math.random() * 360) | 0, star: Math.random() < 0.4 });
      }
    }
  };

  Cloud.prototype.clear = function () { this.puffs.length = 0; this.sparks.length = 0; };

  Cloud.prototype.frame = function (dt) {
    this.resize(); this.t += dt;
    var ctx = this.ctx, d = this.dpr, W = this.canvas.width, H = this.canvas.height, i, p, t = this.t;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    var target = ctx, matte = this.mode === 'image';
    if (matte) { target = this.mctx; target.setTransform(1, 0, 0, 1, 0, 0); target.globalCompositeOperation = 'source-over'; target.clearRect(0, 0, W, H); }
    target.setTransform(d, 0, 0, d, 0, 0);
    var drag = Math.exp(-dt * 1.5);
    for (i = this.puffs.length - 1; i >= 0; i--) {
      p = this.puffs[i]; p.age += dt;
      if (p.age > p.life) { this.puffs.splice(i, 1); continue; }
      /* slow curling drift, and a little lift as the gas warms the air */
      p.vx = p.vx * drag + Math.sin(p.y * 0.012 + t * 0.9 + p.seed) * 14 * dt;
      p.vy = p.vy * drag + (Math.cos(p.x * 0.011 + t * 0.7 + p.seed) * 12 - 16) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt * (1 - 0.5 * p.age / p.life);
      var k = p.age / p.life, al = p.a * Math.min(1, p.age * 9) * (1 - k) * (1 - k * 0.3);
      target.globalAlpha = matte ? Math.min(1, al * 2.2) : al;
      target.drawImage(this.sprite(p.col), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    target.globalAlpha = 1;
    if (matte) {
      /* keep the picture only where the cloud is */
      var img = this.image || this.placeholder();
      target.setTransform(1, 0, 0, 1, 0, 0); target.globalCompositeOperation = 'source-in';
      var iw = img.width || img.videoWidth, ih = img.height || img.videoHeight, sc = Math.max(W / iw, H / ih);
      target.drawImage(img, (W - iw * sc) / 2, (H - ih * sc) / 2, iw * sc, ih * sc);
      target.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.matte, 0, 0);
    }
    /* glitter falls, twinkles, and is drawn additively so it shines over the cloud */
    if (this.sparks.length) {
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalCompositeOperation = 'lighter';
      var sd = Math.exp(-dt * 2.2);
      for (i = this.sparks.length - 1; i >= 0; i--) {
        p = this.sparks[i]; p.age += dt;
        if (p.age > p.life) { this.sparks.splice(i, 1); continue; }
        p.vx *= sd; p.vy = p.vy * sd + 55 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        var tw = 0.5 + 0.5 * Math.sin(p.ph + t * p.tw), fade = Math.min(1, (p.life - p.age) * 2);
        ctx.globalAlpha = (0.25 + 0.75 * tw * tw) * fade;
        ctx.fillStyle = 'hsl(' + p.hue + ',100%,' + (62 + 30 * tw) + '%)';
        var s = p.size * (0.7 + 0.8 * tw);
        if (p.star) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 2.4); ctx.quadraticCurveTo(p.x, p.y, p.x + s * 2.4, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s * 2.4);
          ctx.quadraticCurveTo(p.x, p.y, p.x - s * 2.4, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s * 2.4); ctx.fill();
        } else {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ph + t * 3); ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore();
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  };

  /* Shown in picture mode until the visitor chooses a picture of their own. */
  Cloud.prototype.placeholder = function () {
    if (this._ph) return this._ph;
    var c = document.createElement('canvas'); c.width = 480; c.height = 320;
    var g = c.getContext('2d'), bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'], i;
    for (i = 0; i < 7; i++) { g.fillStyle = bars[i]; g.fillRect(i * 480 / 7, 0, 480 / 7 + 1, 230); }
    for (i = 0; i < 16; i++) { g.fillStyle = 'hsl(0,0%,' + (i * 6.6) + '%)'; g.fillRect(i * 30, 230, 30, 90); }
    g.fillStyle = '#000'; g.fillRect(110, 120, 260, 70); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center';
    g.fillText('YOUR PICTURE', 240, 166);
    this._ph = c; return c;
  };

  root.Cloud = Cloud;
})(window);
