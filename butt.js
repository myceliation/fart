/* The specimen: a rear end drawn by sphere tracing a signed distance field,
   with sprung cheeks. No model file and no library; the shape is a formula,
   so every measurement is a slider.

   Viral Public License. */
(function (root) {
  'use strict';

  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform vec3 uCam,uRight,uUp,uFwd;uniform float uFov,uTime;',
    'uniform vec3 uOffL,uOffR;uniform vec2 uSq;',
    'uniform float uSize,uWidth,uPerk,uProj,uHips,uWaist,uThigh,uSpread,uOpen,uBuzz,uGloss,uRing;',
    'uniform vec3 uSkin;',
    'const vec3 PC=vec3(0.,.15,-.12);',
    'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
    'float ell(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}',
    'float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}',
    'vec3 pelvisR(){return vec3(.74+.36*uHips,.64,.5);}',
    'vec3 anusPos(){vec3 r=pelvisR();return PC+vec3(0.,-r.y*.80,r.z*.60);}',
    'float cheek(vec3 p,float s,vec3 off,float sq){',
    '  float S=.42+.34*uSize;',
    '  vec3 r=vec3(S*(.92+.25*uWidth),S*1.1,S*(.72+.42*uProj));',
    '  float sp=uSpread>0.?.30*uSpread:.10*uSpread;',
    '  vec3 c=vec3(s*(r.x*(.86+sp)+.02*sin(uTime*74.)*uBuzz),-.22+.26*uPerk-.1*uSize,.06+.14*uSize+.2*uProj);',
    '  vec3 q=p-c-off;',
    '  float k=1.+sq;q.y/=k;q.xz*=sqrt(k);',
    '  return ell(q,r);',
    '}',
    'float map(vec3 p){',
    '  vec3 pr=pelvisR();',
    '  float d=ell(p-PC,pr);',
    '  d=smin(d,ell(p-vec3(0.,1.2,-.16),vec3(.5+.26*uWaist,1.3,.36+.16*uWaist)),.3);',
    '  float tx=.4+.14*uHips,tr=.36+.16*uThigh;',
    '  float th=min(cone(p,vec3(tx,-.3,-.06),vec3(tx+.02,-2.4,-.04),tr,tr*.74),cone(p,vec3(-tx,-.3,-.06),vec3(-tx-.02,-2.4,-.04),tr,tr*.74));',
    '  d=smin(d,th,.2);',
    '  float ch=smin(cheek(p,1.,uOffR,uSq.y),cheek(p,-1.,uOffL,uSq.x),.035);',
    '  d=smin(d,ch,.22);',
    '  vec3 A=anusPos();',
    '  float hole=length(p-A)-(.02+.07*uOpen);',
    '  d=-smin(-d,hole,.05);',
    '  d=max(d,p.y-1.45);d=max(d,-p.y-1.75);',
    '  return d;',
    '}',
    'vec3 nrm(vec3 p){vec2 e=vec2(.0025,-.0025);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;',
    '  vec3 rd=normalize(uFwd+uFov*(uv.x*uRight+uv.y*uUp));',
    '  vec3 oc=uCam-vec3(0.,-.1,0.);float b=dot(oc,rd),c=dot(oc,oc)-7.3;float h=b*b-c;',
    '  if(h<0.){gl_FragColor=vec4(0.);return;}',
    '  float t=max(0.,-b-sqrt(h)),tmax=-b+sqrt(h),near=1e3,d=0.;bool hit=false;',
    '  for(int i=0;i<72;i++){',
    '    d=map(uCam+rd*t);near=min(near,d/t);',
    '    if(d<.0015*t){hit=true;break;}',
    '    t+=d*.9;if(t>tmax)break;',
    '  }',
    '  float px=2.*uFov/uRes.y;',
    '  if(!hit){float a=1.-smoothstep(0.,px*1.5,near);if(a<=.004){gl_FragColor=vec4(0.);return;}hit=true;gl_FragColor.a=a;}else gl_FragColor.a=1.;',
    '  float alpha=gl_FragColor.a;',
    '  vec3 p=uCam+rd*t,n=nrm(p);',
    '  vec3 A=anusPos();float ar=length(p-A);',
    '  vec3 base=uSkin;',
    /* blush toward the fullest part of each cheek */
    '  float S=.42+.34*uSize;vec3 apexR=vec3(S*.8,-.22+.26*uPerk-.1*uSize,.06+.14*uSize+.2*uProj+S*.7);',
    '  float bl=exp(-dot(vec2(abs(p.x)-apexR.x,p.y-apexR.y),vec2(abs(p.x)-apexR.x,p.y-apexR.y))*5.)*step(0.,p.z);',
    '  base=mix(base,base*vec3(1.08,.86,.84),bl*.5);',
    /* the valve: a puckered ring, darker toward the middle */
    '  float ring=1.-smoothstep(.05+.05*uOpen,.17+.06*uOpen,ar);',
    '  vec3 ad=p-A;float ang=atan(ad.y*1.3+ad.z,ad.x);',
    '  float pucker=.5+.5*cos(ang*14.+sin(ar*60.)*.6);',
    '  vec3 ringCol=mix(base*vec3(.82,.52,.5),base*vec3(.5,.26,.26),pucker*.55);',
    '  base=mix(base,ringCol,ring*uRing);',
    '  float pit=1.-smoothstep(.0,.035+.06*uOpen,ar);base=mix(base,vec3(.16,.05,.06),pit*.9*uRing);',
    /* cut faces of the mannequin */
    '  float capF=step(1.445,p.y)+step(p.y,-1.745);',
    '  base=mix(base,vec3(.93,.9,.86),clamp(capF,0.,1.));',
    /* light */
    '  vec3 L1=normalize(uRight*.5+uUp*.75+(-uFwd)*.7),L2=normalize(-uRight*.8+uUp*.1-uFwd*.25);',
    '  float ao=1.;for(int i=1;i<=4;i++){float hh=.05*float(i);ao-=(hh-map(p+n*hh))*(.55/float(i));}ao=clamp(ao,0.,1.);',
    '  float w1=dot(n,L1)*.5+.5,w2=max(dot(n,L2),0.);',
    '  vec3 col=base*(.22+.9*w1*w1)*mix(vec3(1.),vec3(1.,.93,.9),1.-w1);',
    '  col+=base*vec3(.5,.56,.7)*w2*.28;',
    '  col+=vec3(.75,.16,.1)*base*pow(1.-w1,2.)*.22;',                 /* light scattered under the skin */
    '  col*=mix(vec3(.52,.3,.28),vec3(1.),ao);',
    '  vec3 hv=normalize(L1-rd);float sp=pow(max(dot(n,hv),0.),mix(18.,90.,uGloss));',
    '  col+=vec3(1.,.97,.92)*sp*(.06+.6*uGloss)*ao;',
    '  float fr=pow(1.-max(dot(n,-rd),0.),3.);col+=vec3(.9,.8,.85)*fr*.16;',
    '  col=pow(clamp(col,0.,1.),vec3(.4545));',
    '  gl_FragColor=vec4(col*alpha,alpha);',
    '}'
  ].join('\n');

  var DEFAULTS = { size: 0.5, width: 0.5, perk: 0.5, proj: 0.5, hips: 0.5, waist: 0.4, thigh: 0.5, firm: 0.35, gloss: 0.3, skin: '#e2a48a', ring: 1 };

  function hexToRgb(h) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h || '');
    return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : [0.89, 0.64, 0.54];
  }

  function Butt(canvas) {
    var self = this;
    this.canvas = canvas;
    this.p = {}; this.cur = {};
    for (var k in DEFAULTS) { this.p[k] = DEFAULTS[k]; this.cur[k] = DEFAULTS[k]; }
    this.spread = 0.1; this.curSpread = 0.1;
    this.yaw = 0.42; this.pitch = 0.06; this.dist = 5.6; this.yawVel = 0;
    this.turntable = true;
    this.time = 0;
    this.open = 0; this.buzz = 0;
    /* two cheeks: offset, velocity, squash, squash velocity */
    this.ch = [{ o: [0, 0, 0], v: [0, 0, 0], s: 0, sv: 0 }, { o: [0, 0, 0], v: [0, 0, 0], s: 0, sv: 0 }];
    this.scale = Math.min(root.devicePixelRatio || 1, 1.5);
    this.slow = 0;
    this.ok = false;
    this.onpoke = null;
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return;
    this.gl = gl;
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { self.error = gl.getShaderInfoLog(s); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.error = gl.getProgramInfoLog(pr); return; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    ['uRes', 'uCam', 'uRight', 'uUp', 'uFwd', 'uFov', 'uTime', 'uOffL', 'uOffR', 'uSq', 'uSize', 'uWidth', 'uPerk', 'uProj', 'uHips', 'uWaist', 'uThigh',
      'uSpread', 'uOpen', 'uBuzz', 'uGloss', 'uRing', 'uSkin'].forEach(function (n) { self.u[n] = gl.getUniformLocation(pr, n); });
    this.ok = true;
    this._bind();
  }

  Butt.DEFAULTS = DEFAULTS;
  Butt.FOV = 0.42;                 /* tan of half the vertical field of view */
  Butt.TARGET = [0, -0.16, 0];

  Butt.prototype.set = function (o) { for (var k in o) if (k in this.p) this.p[k] = o[k]; };

  Butt.prototype._bind = function () {
    var self = this, c = this.canvas, drag = null, pts = {}, pinch = 0;
    function spread() { var k = Object.keys(pts); return k.length < 2 ? 0 : Math.hypot(pts[k[0]].x - pts[k[1]].x, pts[k[0]].y - pts[k[1]].y); }
    c.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(pts).length > 1) { pinch = spread(); drag = null; return; }   /* two fingers: zoom */
      drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false };
      c.setPointerCapture(e.pointerId); self.turntable = false;
    });
    c.addEventListener('pointermove', function (e) {
      if (pts[e.pointerId]) pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch) {
        var d = spread();
        if (d > 0) { self.dist = Math.max(3.6, Math.min(10, self.dist * pinch / d)); pinch = d; }
        return;
      }
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 5) drag.moved = true;
      drag.x = e.clientX; drag.y = e.clientY;
      self.yaw -= dx * 0.008; self.pitch = Math.max(-1.25, Math.min(1.1, self.pitch - dy * 0.006));
      self.yawVel = -dx * 0.008;
      /* swinging the view throws the cheeks the other way */
      self.kick(0, [dx * 0.05, dy * 0.03, 0]); self.kick(1, [dx * 0.05, dy * 0.03, 0]);
    });
    function up(e) {
      if (drag && !drag.moved) {
        var r = c.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, a = self.project();
        var right = fx > a.x / r.width, behind = a.facing >= 0;
        var side = (right === behind) ? 1 : 0;                  /* index 1 is the cheek at +x */
        self.kick(side, [0, 0.6, -3.2], 0.5); self.kick(1 - side, [0, 0.2, -0.8], 0.15);
        if (self.onpoke) self.onpoke(side);
      }
      drag = null;
    }
    function lift(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = 0; }
    c.addEventListener('pointerup', function (e) { var was = pinch; lift(e); if (!was) up(e); });
    c.addEventListener('pointercancel', function (e) { lift(e); drag = null; });
    c.addEventListener('wheel', function (e) {
      e.preventDefault(); self.dist = Math.max(3.6, Math.min(10, self.dist * (e.deltaY > 0 ? 1.08 : 0.93)));
    }, { passive: false });
  };

  /* Add velocity to one cheek (0 left, 1 right), and optionally squash it. */
  Butt.prototype.kick = function (i, v, squash) {
    var c = this.ch[i]; c.v[0] += v[0]; c.v[1] += v[1]; c.v[2] += v[2];
    if (squash) c.sv += squash * 9;
  };
  Butt.prototype.shake = function (amt) {
    for (var i = 0; i < 2; i++) this.kick(i, [(Math.random() - 0.5) * amt, (Math.random() - 0.3) * amt, (Math.random() - 0.5) * amt * 0.6], (Math.random() - 0.5) * amt * 0.12);
  };

  Butt.prototype.camera = function () {
    var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), T = Butt.TARGET;
    var cam = [T[0] + this.dist * sy * cp, T[1] + this.dist * sp, T[2] + this.dist * cy * cp];
    var f = [T[0] - cam[0], T[1] - cam[1], T[2] - cam[2]], fl = Math.hypot(f[0], f[1], f[2]); f = [f[0] / fl, f[1] / fl, f[2] / fl];
    var r = [f[2] * -1, 0, f[0]]; r = [-f[2], 0, f[0]];        /* forward x up(0,1,0) */
    var rl = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rl, 0, r[2] / rl];
    var u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { cam: cam, f: f, r: r, u: u };
  };

  /* Where the valve is on screen (CSS pixels), which way it points, and whether it faces the viewer. */
  Butt.prototype.project = function () {
    var k = this.camera(), c = this.cur, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    var prx = 0.74 + 0.36 * c.hips, A = [0, 0.15 - 0.64 * 0.80, -0.12 + 0.5 * 0.60];
    var n = [0, -0.78, 0.62];
    function proj(P) {
      var d = [P[0] - k.cam[0], P[1] - k.cam[1], P[2] - k.cam[2]];
      var z = d[0] * k.f[0] + d[1] * k.f[1] + d[2] * k.f[2];
      var x = (d[0] * k.r[0] + d[1] * k.r[1] + d[2] * k.r[2]) / (z * Butt.FOV), y = (d[0] * k.u[0] + d[1] * k.u[1] + d[2] * k.u[2]) / (z * Butt.FOV);
      return [w / 2 + x * h / 2, h / 2 - y * h / 2, z];
    }
    /* start the cloud at the surface of the cheeks, not deep in the cleft */
    var out = 0.26 + 0.26 * c.size + 0.18 * c.proj;
    var P0 = proj(A), P1 = proj([A[0] + n[0] * out, A[1] + n[1] * out, A[2] + n[2] * out]), P2 = proj([A[0] + n[0] * (out + 1), A[1] + n[1] * (out + 1), A[2] + n[2] * (out + 1)]);
    var dx = P2[0] - P1[0], dy = P2[1] - P1[1], dl = Math.hypot(dx, dy) || 1;
    var toCam = [k.cam[0] - A[0], k.cam[1] - A[1], k.cam[2] - A[2]], tl = Math.hypot(toCam[0], toCam[1], toCam[2]);
    var facing = (toCam[0] * n[0] + toCam[1] * n[1] + toCam[2] * n[2]) / tl;
    return { x: P1[0], y: P1[1], ax: P0[0], ay: P0[1], dx: dx / dl, dy: dy / dl, len: dl, facing: facing, unit: h / (2 * Butt.FOV * P1[2]), prx: prx };
  };

  /* Meter values from the synth, about 50 times a second. */
  Butt.prototype.meter = function (m) {
    this.open += (Math.min(1, m.open * 0.9) - this.open) * 0.5;
    var lvl = Math.min(1, m.level * 3);
    this.buzzTarget = lvl;
    var soft = 1.25 - this.cur.firm;
    if (m.pulses > 0) {
      var a = Math.min(1.6, 0.25 + m.flow * 2.2) * soft;
      this.kick(0, [-(0.2 + Math.random() * 0.5) * a, (Math.random() - 0.4) * a, (Math.random() - 0.2) * a]);
      this.kick(1, [(0.2 + Math.random() * 0.5) * a, (Math.random() - 0.4) * a, (Math.random() - 0.2) * a]);
    }
  };

  Butt.prototype.resize = function () {
    var c = this.canvas, w = Math.max(2, Math.round(c.clientWidth * this.scale)), h = Math.max(2, Math.round(c.clientHeight * this.scale));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  };

  Butt.prototype.frame = function (dt) {
    if (!this.ok) return;
    var gl = this.gl, u = this.u, c = this.cur, p = this.p, k;
    dt = Math.min(dt, 0.05); this.time += dt;
    var ease = 1 - Math.exp(-dt * 7);
    for (k in c) if (typeof c[k] === 'number') c[k] += (p[k] - c[k]) * ease;
    this.curSpread += (this.spread - this.curSpread) * ease;
    this.buzz += ((this.buzzTarget || 0) - this.buzz) * (1 - Math.exp(-dt * 18));
    this.buzzTarget = (this.buzzTarget || 0) * Math.exp(-dt * 10);
    if (this.turntable) this.yaw = 0.42 + Math.sin(this.time * 0.35) * 0.5;

    /* cheek springs: looser and slower when the flesh is soft and there is a lot of it */
    var firm = c.firm, massy = 0.6 + 0.9 * c.size;
    var w0 = (10 + 30 * firm) / massy, zeta = 0.12 + 0.3 * firm, steps = 4, h = dt / steps;
    var amp = (0.03 + 0.07 * (1 - firm)) * (0.6 + 0.8 * c.size);
    for (var s = 0; s < steps; s++) {
      for (var i = 0; i < 2; i++) {
        var ch = this.ch[i];
        for (var a = 0; a < 3; a++) {
          var wa = w0 * (a === 1 ? 0.82 : a === 2 ? 1.17 : 1);
          ch.v[a] += (-wa * wa * ch.o[a] - 2 * zeta * wa * ch.v[a]) * h; ch.o[a] += ch.v[a] * h;
          if (ch.o[a] > 3) ch.o[a] = 3; else if (ch.o[a] < -3) ch.o[a] = -3;
        }
        var ws = w0 * 1.6;
        ch.sv += (-ws * ws * ch.s - 2 * (zeta + 0.05) * ws * ch.sv + ch.v[1] * 4) * h; ch.s += ch.sv * h;
        if (ch.s > 1.5) ch.s = 1.5; else if (ch.s < -1.5) ch.s = -1.5;
      }
    }

    this.resize();
    var cam = this.camera();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform3fv(u.uCam, cam.cam); gl.uniform3fv(u.uRight, cam.r); gl.uniform3fv(u.uUp, cam.u); gl.uniform3fv(u.uFwd, cam.f);
    gl.uniform1f(u.uFov, Butt.FOV); gl.uniform1f(u.uTime, this.time % 1000);
    var L = this.ch[0], R = this.ch[1];
    gl.uniform3f(u.uOffL, L.o[0] * amp, L.o[1] * amp, L.o[2] * amp); gl.uniform3f(u.uOffR, R.o[0] * amp, R.o[1] * amp, R.o[2] * amp);
    gl.uniform2f(u.uSq, L.s * amp * 1.6, R.s * amp * 1.6);
    gl.uniform1f(u.uSize, c.size); gl.uniform1f(u.uWidth, c.width); gl.uniform1f(u.uPerk, c.perk); gl.uniform1f(u.uProj, c.proj);
    gl.uniform1f(u.uHips, c.hips); gl.uniform1f(u.uWaist, c.waist); gl.uniform1f(u.uThigh, c.thigh);
    gl.uniform1f(u.uSpread, this.curSpread); gl.uniform1f(u.uOpen, this.open); gl.uniform1f(u.uBuzz, this.buzz * (1.2 - firm));
    gl.uniform1f(u.uGloss, c.gloss); gl.uniform1f(u.uRing, c.ring);
    gl.uniform3fv(u.uSkin, hexToRgb(p.skin).map(function (v) { return Math.pow(v, 2.2); }));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* Drop resolution if the machine cannot keep up. Call with the time since the last frame.
     Very long gaps mean the tab is in the background, not that drawing is slow, so they are ignored. */
  Butt.prototype.tune = function (ms) {
    if (ms > 120) return;
    if (ms > 30) { if (++this.slow > 24 && this.scale > 0.45) { this.scale *= 0.8; this.slow = 0; } }
    else if (this.slow > 0) this.slow--;
  };

  root.Butt = Butt;
})(window);
