/* Le jus des douze raisins : un liquide calculé en direct. Chaque grain de matière laisse une bosse dans une image de hauteurs ;
   les bosses voisines se fondent, d'où les filets, les perles et les coulures ; puis la lumière passe au travers. */
window.jusDeRaisin = function (cv) {
  "use strict";
  var gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
  function prog(v, f) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, "#version 300 es\nprecision highp float;" + s[1]); gl.compileShader(o); gl.attachShader(p, o); });
    gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }
  // 1. les bosses : r = présence, g = présence x rayon, b = pulpe, a = peau
  var P1 = prog("layout(location=0) in vec4 a; layout(location=1) in float m; uniform vec2 T; out float R; flat out float M; void main(){ R=a.z; M=m; gl_Position=vec4(a.x/T.x*2.-1.,1.-a.y/T.y*2.,0,1); gl_PointSize=a.z*2.; }",
    "in float R; flat in float M; out vec4 o; void main(){ vec2 d=gl_PointCoord*2.-1.; float u=1.-dot(d,d); if(u<=0.) discard; u*=u; o=vec4(u,u*R,M>.5&&M<1.5?u:0.,M>1.5?u:0.); }");
  // 2. la lumière : la même grande source douce que sur les raisins, en haut un peu à gauche
  var P2 = prog("void main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1); }", [
    "uniform sampler2D H; uniform float K; out vec4 o; const float U=.42;",
    "float h2(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.x); }",
    "float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }",
    "vec4 z2(ivec2 p){ vec4 h=texelFetch(H,p,0); float R=h.g/max(h.r,1e-4), s=sqrt(h.r), pu=h.b/max(h.r,1e-4), u=(s<1.?s:1.+.8*(1.-exp(-(s-1.)*1.25)))-U; vec2 q=vec2(p)/K; float pe=h.a/max(h.r,1e-4); u+=pu*((br(q*.22)-.5)*.75+(br(q*.45)-.5)*.05)+pe*(br(q*.13)-.5)*.7; u=mix(u,.26*(1.-exp(-u*4.)),pe); u=mix(u,.75*(1.-exp(-u*1.6)),pu); return vec4(R*R*u,u,R,0); }",
    "float bt(vec3 d,vec3 c,float t,float b){ return smoothstep(t+b,t-b,acos(clamp(dot(d,normalize(c)),-1.,1.))); }",
    "vec3 ciel(vec3 d){ return mix(vec3(.05,.035,.06),vec3(.42,.42,.38),smoothstep(-.6,.9,d.y))+vec3(1.,.985,.94)*5.*bt(d,vec3(-.34,.66,.66),.26,.10)+vec3(1.,.95,.85)*.9*bt(d,vec3(.85,.25,-.2),.45,.3); }",
    "void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 h=texelFetch(H,p,0); if(h.r<.02) discard; vec4 c=z2(p); float u=c.y, w=max(1e-4,(abs(z2(p+ivec2(1,0)).y-u)+abs(z2(p+ivec2(0,1)).y-u))); float cov=smoothstep(-w,w*.6,u); if(cov<=0.) discard;",
    "  vec2 g=vec2(z2(p+ivec2(2,0)).x-z2(p-ivec2(2,0)).x,z2(p+ivec2(0,2)).x-z2(p-ivec2(0,2)).x)/8.; float z=sqrt(max(c.x,.0));",
    "  float pu=h.b/h.r, pe=h.a/h.r; vec2 q=gl_FragCoord.xy/K; float n1=br(q*.8), n2=br(q*.3); vec3 n=normalize(vec3(-g,z+.35)); n=normalize(n+vec3(n1-.5,n2-.5,0.)*(.16*pu+.03*pe));",
    "  float nz=max(n.z,.0), F=.02+.98*pow(1.-nz,5.); vec3 re=vec3(2.*nz*n.xy,2.*nz*nz-1.);",
    "  float ep=z/K; vec3 te=exp(-ep*vec3(.030,.010,.21))*vec3(1.02,1.10,.36); float fo=exp(-(pow(n.x-.30,2.)+pow(n.y+.55,2.))*6.);", // la lumière se rassemble du côté opposé à la source
    "  vec3 tr=refract(vec3(0,0,-1),n,1./1.34); vec3 eau=te*(ciel(vec3(-tr.xy*2.2,.35))*.36+.26+1.35*fo);",
    "  float a=clamp(.27+.62*pow(1.-nz,1.5)+.75*fo+ep*.035,0.,.97);",
    "  vec3 chair=mix(vec3(.55,.70,.07),vec3(.86,.93,.30),n1*.3+n2*.7)*(.42+.38*max(0.,dot(n,normalize(vec3(-.34,.66,.66))))+.85*fo+.22*pow(1.-nz,2.)); chair+=vec3(.20,.22,.12)*smoothstep(.58,.80,br(vec2(q.x*.9+q.y*.3,q.y*.22-q.x*.1)));",
    "  vec3 pl=mix(vec3(.50,.68,.03),vec3(.80,.88,.16),n2)*(.40+.62*max(0.,dot(n,normalize(vec3(-.34,.66,.66)))));",
    "  vec3 col=mix(mix(eau,chair,pu*.9),pl,pe); a=mix(mix(a,.62+.25*pow(1.-nz,1.5)+.2*fo,pu),.80+.18*pow(1.-nz,1.5),pe); vec3 br_=ciel(re)*F*1.15; col=col*a+br_+vec3(1.,.99,.95)*.55*bt(re,vec3(-.34,.66,.66),.17,.07); a=clamp(a+max(br_.r,0.)*.6+.5*bt(re,vec3(-.34,.66,.66),.17,.07),0.,1.);",
    "  col=col/(1.+.22*col); col=pow(max(col/max(a,1e-3),0.),vec3(1./2.1)); o=vec4(min(col,vec3(1.))*a,a)*cov; }"].join("\n"));
  if (!P1 || !P2) return null;
  var tex = gl.createTexture(), fb = gl.createFramebuffer(), vb = gl.createBuffer(), va = gl.createVertexArray(), vide = gl.createVertexArray(), L = 0, HH = 0, k = 1, G = [], tour = 0, avant = 0, R = Math.random, mort = false;
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
  function taille() {
    k = Math.min(2, devicePixelRatio || 1, Math.sqrt(3.2e6 / (cv.clientWidth * cv.clientHeight || 1))); var w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (w === L && h === HH) return; L = cv.width = w; HH = cv.height = h;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L, HH, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  }
  function met(x, y, vx, vy, r, vie, m, n, retard) { G.push({ x: x, y: y, vx: vx, vy: vy, r: r, v: vie, m: m || 0, n: n || null, d: -(retard || 0), g: 1 }); }
  // Un raisin de rayon r éclate en (x, y)
  function gicle(x, y, r) {
    if (mort) return false; taille(); if (!L) return false; var i, j, a, s = r / 55, tr = Math.sqrt(s);
    var part = [], ax = R() * 6.283; for (i = 0; i < 4; i++) part.push(ax + i * 1.571 + (R() - .5) * 1.1); // la peau cède en quatre endroits, jamais régulièrement
    for (i = 0; i < 13; i++) { // les jets : une tête, un filet qui s'étire derrière et se rompt en perles inégales
      a = part[i % 4] + (R() - .5) * (R() < .3 ? 2.6 : .8); var n = 7 + Math.floor(R() * R() * 20), v = (170 + 520 * Math.pow(R(), .8)) * tr, e = (2.4 + 3.6 * R() * R()) * s, c = (R() - .5) * .5, u = .42 + .42 * R(), noeud = 0, q = 0, ec = 0;
      for (j = 0; j < n; j++) { if (noeud-- <= 0) { noeud = Math.floor(R() * 4); ec = (R() - .5) * .10; q = j / (n - 1 || 1); } else q += .022; // les perles vont par grappes : elles gardent la même vitesse
        var b = a + c * (1 - q) * (1 - q) + ec * .5, f = v * (u + (1 - u) * q) * (1 + ec * .4), d = r * (.3 + .5 * q), bout = j === n - 1; met(x + Math.cos(b) * d, y + Math.sin(b) * d, Math.cos(b) * f, Math.sin(b) * f - 90 * tr, e * (bout ? 1.7 + R() * .7 : .55 + R() * .75), .7 + R() * .6); }
    }
    for (i = 0; i < 46; i++) { a = R() * 6.283; v = (320 + 620 * R()) * tr; met(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, Math.cos(a) * v, Math.sin(a) * v - 80, (1.3 + 2.4 * R() * R()) * s, .5 + R() * .5); } // la bruine
    for (i = 0; i < 12; i++) morceau(1, 7 + Math.floor(R() * 9), 3.2 + 1.8 * R()); // la pulpe
    for (i = 0; i < 3; i++) morceau(2, 18, 3.4); // des lambeaux de peau, courbes
    function morceau(m, n, t) {
      var a = R() * 6.283, v = (90 + 250 * R()) * tr, o1 = { x: x + Math.cos(a) * r * .45, y: y + Math.sin(a) * r * .45, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130 * tr, a: R() * 6, va: (R() - .5) * 13 };
      for (var i = 0; i < n; i++) { var b = m === 2 ? (Math.floor(i / 3) / 5 - .5) * 1.9 : R() * 6.283, l = m === 2 ? (8 + i % 3 * 3 + R()) * s : t * s * (.2 + R() * 1.5); met(0, 0, 0, 0, t * s * (.8 + R() * .7), 1.25, m, { o: o1, x: Math.cos(b) * l - (m === 2 ? 11 * s : 0), y: Math.sin(b) * l * (m === 2 ? 1.2 : .62), p: i === 0 }); }
      for (i = 0; i < 3; i++) met(0, 0, 0, 0, t * s * 1.25, 1.25, 0, { o: o1, x: (R() - .5) * t * s, y: (R() - .5) * t * s }); // chaque morceau reste mouillé
    }
    for (i = 0; i < 5; i++) { // les coulures : elles se forment, s'allongent, puis tombent
      var cx = x + (R() - .5) * r * 1.3, cy = y + r * (.1 + .5 * R()), t0 = R() * .16, e2 = (2.2 + 3 * R()) * s, lg = 70 + 70 * R();
      for (j = 0; j < 16; j++) { q = j / 15; met(cx + Math.sin(j * .7 + i) * .9 * s + (R() - .5) * 1.6 * s, cy + q * 5 * s, 0, (14 + lg * q * q) * tr, e2 * (j === 15 ? 1.85 : (.55 + .45 * q) * (.55 + .9 * R())), 1.05 + .5 * q + R() * .1, 0, null, t0); G[G.length - 1].g = .10 + .48 * q * q; }
    }
    lance(); return true;
  }
  function lance() { if (!tour) { avant = 0; tour = requestAnimationFrame(vole); } }
  function vole(t) {
    var dt = Math.max(0, Math.min(.034, (t - (avant || t - 16)) / 1000)), vrai = Math.max(dt, Math.min(.4, (t - (avant || t)) / 1000)), f = Math.exp(-dt * 1.7); avant = t; // sur un appareil lent, le jus ne reste pas plus longtemps
    G = G.filter(function (p) { p.d += p.d < 0 ? dt : vrai; return p.d < p.v && p.y < cv.clientHeight + 60; });
    var A = new Float32Array(G.length * 5), n = 0, x0 = L, y0 = HH, x1 = 0, y1 = 0, b;
    G.forEach(function (p) {
      if (p.n) { var o = p.n.o; if (p.n.p) { o.vx *= f; o.vy = o.vy * f + 980 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; } var c = Math.cos(o.a), s = Math.sin(o.a); p.x = o.x + p.n.x * c - p.n.y * s; p.y = o.y + p.n.x * s + p.n.y * c; }
      else if (p.d > 0) { p.vx *= f; p.vy = p.vy * f + 980 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.d < 0) return; var q = 1 - p.d / p.v, e = p.r * Math.min(1, q * 3.2) * Math.min(1, .35 + p.d * 14); if (e < .25) return; // la bosse déborde du bord visible : 1/sqrt(1 - U)
      A[n++] = p.x * k; A[n++] = p.y * k; A[n++] = b = e * 1.313 * k; x0 = Math.min(x0, p.x * k - b); x1 = Math.max(x1, p.x * k + b); y0 = Math.min(y0, p.y * k - b); y1 = Math.max(y1, p.y * k + b); A[n++] = 0; A[n++] = p.m;
    });
    gl.viewport(0, 0, L, HH); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P1); gl.uniform2f(gl.getUniformLocation(P1, "T"), L, HH);
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, A.subarray(0, n), gl.DYNAMIC_DRAW); if (n) gl.drawArrays(gl.POINTS, 0, n / 5);
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P2); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1f(gl.getUniformLocation(P2, "K"), k); gl.bindVertexArray(vide);
    if (n && x1 > x0 && y1 > y0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0) - 2, Math.floor(HH - y1) - 2, Math.ceil(x1 - x0) + 4, Math.ceil(y1 - y0) + 4); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); } // la lumière ne se calcule que là où il y a du jus
    tour = G.length ? requestAnimationFrame(vole) : 0;
  }
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); cancelAnimationFrame(tour); mort = true; G = []; });
  taille(); if (L) { met(-90, -90, 0, 0, 1, .05); lance(); } // une image à vide : la première giclée part sans attendre
  return { gicle: gicle };
};
