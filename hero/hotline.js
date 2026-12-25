/* Hero: one photoreal scene stored in parts (bare scene, how much paint shows at each point, the handset on its own),
   so the paint can be any color. The pour down the wall is simulated in 220 columns and lit in the shader. */
(function () {
  "use strict";
  var hero = document.querySelector(".hotl"); if (!hero) { return; }
  var cv = hero.querySelector(".hot-gl"), sw = [].slice.call(hero.querySelectorAll(".hot-sw button")), cta = hero.querySelector(".hot-est"), say = hero.querySelector(".hot-say"), tap = hero.querySelector(".hot-tap");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var K = window.HOT_SCENE || JSON.parse(cv.getAttribute("data-scene"));
  var N = 220, W = 0, H = 0, S = 1, OX = 0, OY = 0, gl, pr, loc = {}, ready = false, seen = true, raf = 0, last = 0, now = 0, phone = false;
  var cur = 0, base = [1, 1, 1], baseOn = 0, A = layer(), B = layer(), buf = new Uint8Array(N * 2 * 4), jit = [], wet = 0;
  var hx = 0, hy = 0, hr = 0, mode = "ring", t0 = 0, from = null, drag = null, pour = 0, land = 0, pool = 0, tail = 0, sx = 0, dir = -1, picked = false, big = 1;
  function layer() { return { c: [1, 1, 1], f: new Float32Array(220), v: new Float32Array(220), top: new Float32Array(220).fill(9), on: 0 }; }
  function lin(h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); }
  var i, s1 = 0; for (i = 0; i < N; i++) { /* some columns run faster: that is what makes drips */
    s1 = Math.sin(i * 12.9898) * 43758.5453; jit.push(0.80 + 0.16 * Math.sin(i * 0.31 + 1) * Math.sin(i * 0.083) + 0.06 * Math.sin(i * 0.47 + 2) + 0.02 * (s1 - Math.floor(s1)));
  }
  [9, 24, 41, 55, 73, 92, 104, 121, 139, 151, 170, 188, 203].forEach(function (c, k) { var a = [0.42, 0.25, 0.5, 0.3, 0.36][k % 5], w = [2.1, 1.7, 2.6][k % 3], j; for (j = -8; j <= 8; j++) { if (jit[c + j]) { jit[c + j] += a * Math.exp(-j * j / (w * w * 1.7)); } } });

  function size() {
    W = hero.clientWidth; H = hero.clientHeight; phone = W < 900;
    if (phone) { var c = K.m; S = Math.min(W, 520) / (c[2] - c[0]); OX = W > 520 ? W - 1600 * S : -c[0] * S; OY = H - 1000 * S; }
    else { S = Math.max(W / 1600, H / 1000); OX = W - 1600 * S; OY = H - 1000 * S; }
    var d = Math.min(1.6, window.devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    var b = K.phone; tap.style.left = OX + b[0] * S + "px"; tap.style.top = OY + b[1] * S + "px"; tap.style.width = (b[2] - b[0]) * S + "px"; tap.style.height = (b[3] - b[1]) * S + "px";
  }
  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var FS = "precision highp float;varying vec2 v;uniform sampler2D a,b,h,n;uniform vec2 R;uniform vec3 C;uniform vec3 c0,c1,c2;uniform float on0,W2,big;uniform vec4 HB;uniform vec3 HT;uniform vec4 PR;uniform vec4 SH;uniform vec2 M;uniform vec3 cc;" +
    "vec3 L(vec3 x){return pow(x,vec3(2.2));}" +
    "float hs(float x){return fract(sin(x*127.1)*43758.5);}float vn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}" +
    "float vn2(vec2 p){return mix(vn(p.x+floor(p.y)*57.),vn(p.x+floor(p.y)*57.+57.),smoothstep(0.,1.,fract(p.y)));}" +
    "vec2 col(float x,float r){float f=clamp(x*220.-.5,0.,219.);float i=floor(f),k=f-i;vec4 p=texture2D(n,vec2((i+.5)/220.,r)),q=texture2D(n,vec2((min(i+1.,219.)+.5)/220.,r));" +
    "vec2 P=vec2(p.x*255./256.+p.y*255./65536.,p.z*255./256.+p.w*255./65536.),Q=vec2(q.x*255./256.+q.y*255./65536.,q.z*255./256.+q.w*255./65536.);return mix(P,Q,k)*2.;}" +
    /* film thickness at a wall point: fat rounded nose at the running edge, thin film above it */
    "float th(vec2 s,float r){vec2 c=col(s.x/R.x,r);float u=R.y;float w=R.x/220.;float sl=(col((s.x+w)/R.x,r).x-col((s.x-w)/R.x,r).x)*u/(2.*w);float d=(c.x-s.y/u)*u/sqrt(1.+sl*sl),e=(s.y/u-c.y)*u;if(c.y>.004)d=min(d,e*1.4);if(d<=0.)return 0.;float k=sqrt(clamp(d/(13.*big),0.,1.));return k*(5.+11.*exp(-d/(34.*big)))*big+(vn(s.x*.05/big)+vn(s.x*.021/big))*3.2*k*W2;}" +
    "vec3 gloss(vec3 n,vec3 c,float lum,float w){float df=.62+.38*clamp(dot(n,normalize(vec3(-.45,-.55,.75)))/.75,0.,1.5);" +
    "vec3 r=reflect(vec3(0.,0.,-1.),n);float bx=smoothstep(-.92,-.70,r.x)*(1.-smoothstep(-.42,-.26,r.x))*smoothstep(-.98,-.72,r.y)*(1.-smoothstep(-.34,-.16,r.y));" +
    "float b2=smoothstep(.45,.62,r.x)*(1.-smoothstep(.8,.95,r.x))*(1.-smoothstep(.2,.6,abs(r.y)));float fr=.04+.96*pow(1.-max(n.z,0.),4.);" +
    "return c*df*lum+vec3(1.,.97,.92)*(bx*.75+b2*.22)*w+vec3(.8,.88,1.)*fr*.35*w;}" +
    "vec4 film(vec2 s,float r,vec3 c,float lum){float t=th(s,r);if(t<=0.)return vec4(0.);float e=1.5;vec2 g=vec2(th(s+vec2(e,0.),r)-t,th(s+vec2(0.,e),r)-t)/e;vec3 n=normalize(vec3(-g*.95,1.));return vec4(gloss(n,c,lum,.35+.65*W2),smoothstep(0.,2.6,t));}" +
    "vec4 hand(vec2 q,float half2){vec2 c=(HB.xy+HB.zw)*.5;vec2 d=q-c-HT.xy;float s=sin(-HT.z),k=cos(HT.z);d=vec2(k*d.x-s*d.y,s*d.x+k*d.y)+c;vec2 u=(d-HB.xy)/(HB.zw-HB.xy);if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)return vec4(0.);return texture2D(h,vec2(u.x*.5+half2*.5,u.y));}" +
    "float sha(vec2 q,float r){float a=0.,z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;for(int i=0;i<14;i++){float t=float(i)*2.4+z;a+=hand(q+vec2(cos(t),sin(t))*r*sqrt((float(i)+.5)/14.),0.).a;}return a/14.;}" +
    "void main(){vec2 s=vec2(v.x,1.-v.y)*R;vec2 q=(s-C.xy)/C.z;vec2 u=q/vec2(1600.,1000.);u.y=abs(u.y);u.x=clamp(u.x,0.,1.);" +
    "vec3 k=L(texture2D(a,u).rgb);float w=L(texture2D(b,vec2(u.x,u.y*.5)).rrr).r;float np=texture2D(b,vec2(u.x,min(u.y*.5+.5,.9995))).r;" +
    "float lum=dot(k,vec3(.33))/.70;vec3 O=k+w*cc*1.25;" +
    /* wall */
    "float edge=M.x+M.y*(vn(q.x*.03)-.35);float wall=np*smoothstep(1.5,-1.5,q.y-edge);" +
    "vec3 X=k;if(on0>.5){float t2=(vn(s.x*.05/big)+vn(s.x*.021/big))*3.2;float t3=(vn((s.x+1.5)*.05/big)+vn((s.x+1.5)*.021/big))*3.2;X=gloss(normalize(vec3(-(t3-t2)*.6*W2,0.,1.)),c0,lum,.35+.65*W2);}" +
    "float dA=(col(s.x/R.x,.25).x*R.y-s.y),dB=(col(s.x/R.x,.75).x*R.y-s.y);" +
    "X*=1.-.30*exp(min(dA,0.)/(9.*big))*step(dA,0.)*step(.004,col(s.x/R.x,.25).x)*step(col(s.x/R.x,.25).y,s.y/R.y);vec4 f=film(s,.25,c1,lum);X=mix(X,f.rgb,f.a);" +
    "X*=1.-.30*exp(min(dB,0.)/(9.*big))*step(dB,0.)*step(.004,col(s.x/R.x,.75).x)*step(col(s.x/R.x,.75).y,s.y/R.y);f=film(s,.75,c2,lum);X=mix(X,f.rgb,f.a);" +
    /* handset shade on the wall, then on the phone */
    "float up=clamp(length(HT.xy)/160.,0.,1.);X*=1.-.34*sha(q-vec2(46.,58.)*up-vec2(4.,5.),14.+34.*up)*step(.02,up);O*=1.-.62*(1.-up)*sha(q-vec2(3.,20.),20.);" +
    "X=mix(O,X,wall);" +
    /* the ribbon of paint, and the pool it makes */
    "if(PR.w>0.){vec2 e=(q-vec2(PR.x,SH.x))/vec2(SH.y,SH.y*.24);float r=length(e)+.10*(vn(atan(e.y,e.x)*2.2+9.)-.5);if(SH.y>2.&&np>.4){float dd=(1.-r);X*=1.-.25*smoothstep(-.25,0.,dd)*step(dd,0.);if(dd>0.){vec3 n=normalize(vec3(e.x*exp(-dd*7.)*1.6,e.y*exp(-dd*7.)*1.4-.25,1.));X=mix(X,gloss(n,cc,.95,1.),smoothstep(0.,.05,dd));}}" +
    "float y0=PR.y+SH.z,y1=PR.z;float z=q.y-PR.y;float cx=PR.x+sin(q.y*.021+W2*3.)*2.5*smoothstep(0.,200.,z);float ww=PR.w*(.40+.60*exp(-max(z,0.)/55.))*(1.+.10*sin(q.y*.05+M.x));float nose=PR.w*.62;ww=mix(ww,sqrt(max(0.,nose*nose-pow(max(0.,q.y-(y1-nose)),2.))),step(y1-nose,q.y)*step(y1,SH.x-3.));" +
    "float dx=(q.x-cx)/max(ww,.01);if(q.y>y0&&q.y<y1&&abs(dx)<1.){vec3 n=vec3(dx,0.,sqrt(1.-dx*dx));vec3 g=gloss(normalize(n+vec3(0.,-.18,0.)),cc,1.,1.);X=mix(X,g*(1.-.35*smoothstep(.3,1.,dx)),smoothstep(1.,1.-2./max(ww*C.z,2.),abs(dx)));}}" +
    "vec4 H1=hand(q,0.),H2=hand(q,1.);if(H1.a>.003){vec3 hc=L(H1.rgb/H1.a)+L(vec3(H2.r/max(H1.a,.01)))*cc*1.25;X=mix(X,hc,H1.a);}" +
    "gl_FragColor=vec4(pow(clamp(X,0.,1.),vec3(1./2.2)),1.);}";
  function T(i, src, w, h, near) {
    gl.activeTexture(gl.TEXTURE0 + i); if (!T[i]) { T[i] = gl.createTexture(); } gl.bindTexture(gl.TEXTURE_2D, T[i]);
    if (i === 2) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); } else { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    if (w) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); } else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR);
  }
  function init(im) {
    gl = cv.getContext("webgl", { alpha: false, antialias: false }); if (!gl) { return false; }
    function s(k, src) { var o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(o)); } return o; }
    pr = gl.createProgram(); gl.attachShader(pr, s(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, s(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { throw new Error("link"); } gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var p = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ["R", "C", "c0", "c1", "c2", "on0", "W2", "big", "HB", "HT", "PR", "SH", "M", "cc"].forEach(function (k) { loc[k] = gl.getUniformLocation(pr, k); }); "abhn".split("").forEach(function (k, i) { gl.uniform1i(gl.getUniformLocation(pr, k), i); });
    T(0, im[0]); T(1, im[1]); T(2, im[2]); return true;
  }
  function enc(L, row) { var i, o, a, b, f = L.f; function g(j) { j = j < 0 ? 0 : j > N - 1 ? N - 1 : j; return f[j]; } for (i = 0; i < N; i++) { o = (row * N + i) * 4; a = f[i] ? (g(i - 2) + 3 * g(i - 1) + 4 * g(i) + 3 * g(i + 1) + g(i + 2)) / 12 : 0; a = Math.max(0, Math.min(65535, a * 32768 | 0)); b = Math.max(0, Math.min(65535, L.top[i] * 32768 | 0)); buf[o] = a >> 8; buf[o + 1] = a & 255; buf[o + 2] = b >> 8; buf[o + 3] = b & 255; } }
  function draw() {
    enc(A, 0); enc(B, 1); T(3, buf, N, 2, true); gl.viewport(0, 0, cv.width, cv.height); big = phone ? 0.8 : 1.15;
    gl.uniform2f(loc.R, W, H); gl.uniform3f(loc.C, OX, OY, S); gl.uniform3fv(loc.c0, base); gl.uniform3fv(loc.c1, A.c); gl.uniform3fv(loc.c2, B.c); gl.uniform3fv(loc.cc, B.c); gl.uniform1f(loc.on0, baseOn); gl.uniform1f(loc.W2, wet); gl.uniform1f(loc.big, big);
    gl.uniform4fv(loc.HB, K.hand); gl.uniform3f(loc.HT, hx, hy, hr); var e = cup(); gl.uniform4f(loc.PR, e[0], e[1], Math.min(land, K.floor), pour > 0 || tail < K.floor && land > 0 ? K.rib : 0); gl.uniform4f(loc.SH, K.floor, pool, tail, 0); gl.uniform2f(loc.M, K.shelf, 14); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function cup() { var b = K.hand, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, dx = K.cup[0] - cx, dy = K.cup[1] - cy, c = Math.cos(hr), s = Math.sin(hr); return [cx + hx + dx * c - dy * s, cy + hy + dx * s + dy * c]; }
  function wetAt(px, py, r) { if (mode !== "hand") { py = -9999; } /* start columns that sit under the pouring end */
    var c = (OX + px * S) / W, y = Math.max(0, (OY + py * S) / H), i, a = Math.max(0, Math.floor((c - r) * N)), z = Math.min(N - 1, Math.ceil((c + r) * N)); if (y < 0.09) { y = 0; }
    for (i = a; i <= z; i++) { if (B.top[i] > 2 || (y < B.top[i])) { if (B.top[i] > 2) { B.f[i] = y; B.v[i] = 0.05; } B.top[i] = y; B.on = 1; } }
  }
  function run(L, dt) { var i, full = true; if (!L.on) { return true; } for (i = 0; i < N; i++) { if (L.top[i] < 2) { if (L.f[i] < 1.25) { L.v[i] = Math.min(1.25, L.v[i] + dt * 1.5); L.f[i] += L.v[i] * jit[i] * dt; } } if (L.f[i] < 1.06 || L.top[i] > 0.02) { full = false; } } return full; }
  function color(k, auto) {
    if (B.on) { if (A.on) { base = A.c; baseOn = 1; } A = B; for (var i = 0; i < N; i++) { if (A.top[i] > 0.02) { A.top[i] = 0; if (A.f[i] === 0) { A.v[i] = 0.4; } } } B = layer(); }
    cur = k; B.c = lin(sw[k].getAttribute("data-c")); sw.forEach(function (b, j) { b.setAttribute("aria-pressed", j === k ? "true" : "false"); });
    if (!auto) { picked = true; label(); }
    if (calm || !ready) { base = B.c; baseOn = 1; A = layer(); B = { c: base, f: new Float32Array(N), v: new Float32Array(N), top: new Float32Array(N).fill(9), on: 0 }; if (ready) { draw(); } hero.classList.add("hot-wet"); return; }
    mode = "lift"; t0 = now; from = [hx, hy, hr]; wake();
  }
  function label() { /* the color goes with the visitor to the form */
    var n = sw[cur].getAttribute("data-n"); if (cta) { cta.textContent = "Estimate it in " + n; } if (say) { say.textContent = n + ". Nice pick."; }
    var m = document.getElementById("hmm"); if (m && (!m.value || /^Color I like: /.test(m.value))) { m.value = "Color I like: " + n + ". "; }
  }
  function io(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function frame(t) {
    raf = 0; if (!ready || !seen || document.hidden) { return; } var dt = Math.min(0.045, (t - last) / 1000); last = t; now += dt; var e = now - t0, k, busy = true;
    var ex = (W * 0.90 - OX) / S - K.cup[0], topY = (H * 0.055 - OY) / S - K.cup[1], lx = (W * 0.04 - OX) / S - K.cup[0];
    if (mode === "ring") {
      var c = now % 3.4, on = c < 0.42 || (c > 0.62 && c < 1.04); hr = on ? Math.sin(now * 95) * 0.022 : hr * 0.8; hy = on ? -3 - 3 * Math.abs(Math.sin(now * 61)) : hy * 0.8; hx = 0;
      if (!B.on && !baseOn && now > 1.05) { mode = "lift"; t0 = now; from = [0, 0, 0]; } else if (!on && c > 1.3) { busy = wet > 0.02; }
    } else if (mode === "lift") {
      k = Math.min(1, e / 0.62); var q = io(k); hx = from[0] + (ex - from[0]) * q * q; hy = from[1] + (topY - from[1]) * q; hr = from[2] + (0.42 - from[2]) * q; if (k > 0.42) { pour = 1; } if (k >= 1) { mode = "sweep"; t0 = now; }
    } else if (mode === "sweep") {
      k = Math.min(1, e / 1.35); hx = ex + (lx - ex) * (k * k * (3 - 2 * k)); hy = topY + Math.sin(k * 3.1416) * 14; hr = 0.42 + 0.10 * Math.sin(k * 6.28); if (k > 0.96) { wetAt(cup()[0], cup()[1], 0.2); mode = "home"; t0 = now; from = [hx, hy, hr]; }
    } else if (mode === "home") {
      k = Math.min(1, Math.max(0, e - 0.1) / 0.85); q = io(k); hx = from[0] * (1 - q); hy = from[1] * (1 - q * q); hr = from[2] * (1 - q); pour = 0; if (k >= 1) { mode = "ring"; now = Math.floor(now / 3.4) * 3.4 + 5; hero.classList.add("hot-wet"); }
    } else if (mode === "hand") { var m = 1 - Math.exp(-dt * 14); hx += (drag[0] - hx) * m; hy += (drag[1] - hy) * m; hr += (0.42 - hr) * m; pour = 1; }
    var p = cup();
    if (pour) { if (!land) { land = p[1]; tail = 0; } land = Math.min(K.floor, land + dt * (700 + 2600 * Math.max(0, land - p[1]) / 500)); pool = land >= K.floor ? Math.min(mode === "hand" ? 90 : 34, pool + dt * 90) : pool; var r = mode === "hand" ? 0.035 : 0.05; if (mode === "lift") { /* only the ribbon falls until the handset reaches the top */ } else if (Math.abs(p[0] - (sx || p[0])) > 1) { var st = 6, j; for (j = 0; j <= st; j++) { wetAt(sx + (p[0] - sx) * j / st, p[1], r); } } else { wetAt(p[0], p[1], r); } if (mode === "sweep" && now - t0 < 0.1) { wetAt((W - OX) / S, -OY / S, 0.12); } }
    else if (land) { tail += dt * 2400; pool *= 0.93; if (tail > K.floor) { land = 0; pool = 0; } }
    sx = p[0]; if (sx < 0 && !phone) { sx = p[0]; }
    run(A, dt); if (run(B, dt) && B.on) { base = B.c; baseOn = 1; A = layer(); var cc = B.c; B = layer(); B.c = cc; }
    wet += ((A.on || B.on || pour ? 1 : 0.12) - wet) * (1 - Math.exp(-dt * (A.on || B.on || pour ? 6 : 0.35)));
    draw(); raf = requestAnimationFrame(frame); if (!busy && Math.floor(t / 16) % 2) { /* resting between rings */ }
  }
  function wake() { if (!raf && ready && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  sw.forEach(function (b, k) { b.addEventListener("click", function () { color(k); }); });
  var moved = false, st;
  tap.addEventListener("pointerdown", function (e) { if (!ready || calm) { return; } st = [e.clientX, e.clientY, hx, hy]; moved = false; });
  tap.addEventListener("pointermove", function (e) { if (!st || !(e.buttons || e.pointerType === "touch")) { return; } var dx = e.clientX - st[0], dy = e.clientY - st[1]; if (!moved && Math.hypot(dx, dy) < 9) { return; }
    if (!moved) { moved = true; try { tap.setPointerCapture(e.pointerId); } catch (z) { /* fine */ } if (B.on || baseOn) { var nx = (cur + 1) % sw.length; color(nx); } else { picked = true; } from = null; mode = "hand"; } /* keep the handset off the headline: right half on a laptop, below the buttons on a phone */
    var low = phone ? (sw[0].getBoundingClientRect().bottom - hero.getBoundingClientRect().top + 60 - OY) / S - K.cup[1] : (-20 - OY) / S - K.cup[1], far = phone ? -K.cup[0] : (W * 0.70 - OX) / S - K.cup[0];
    drag = [Math.max(far, st[2] + dx / S), Math.max(low, Math.min(0, st[3] + dy / S - 40))]; mode = "hand"; wake(); });
  function up() { if (st && moved) { mode = "lift"; t0 = now; from = [hx, hy, hr]; } st = null; }
  tap.addEventListener("pointerup", up); tap.addEventListener("pointercancel", up);
  tap.addEventListener("click", function () { if (moved) { moved = false; return; } color((cur + 1) % sw.length); });
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { document.documentElement.classList.toggle("rg-view", en[0].intersectionRatio > 0.25); }, { threshold: [0, 0.25, 0.5] }).observe(hero); }
  function start(im) {
    try { size(); if (!init(im)) { return; } } catch (er) { if (window.console) { console.warn(er.message); } return; }
    ready = true; B.c = lin(sw[0].getAttribute("data-c")); draw(); hero.classList.add("hot-live"); if (calm) { return; } wake();
    addEventListener("resize", function () { size(); if (ready) { draw(); } });
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[0].isIntersecting; wake(); }).observe(hero); } document.addEventListener("visibilitychange", wake);
  }
  function load() { var n = 0, im = ["scene", "paint", "handset"].map(function (f) { var i = new Image(); i.decoding = "async"; i.onload = function () { if (++n === 3) { start(im); } }; i.src = "/hero/" + f + ".webp?v=1"; return i; }); }
  requestAnimationFrame(function () { requestAnimationFrame(load); });
})();
