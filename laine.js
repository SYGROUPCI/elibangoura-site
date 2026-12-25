/* elibangoura.com · La vraie laine : les fils du site, peints par la carte graphique avec une laine calculée en volume (/matieres/laine.webp).
   La texture ne porte que la lumière ; la couleur vient de la page (--fil : la saison, la langue). Une image coûte moins qu'un tracé SVG.
   Sans carte graphique, ou tant que la laine n'est pas arrivée, les fils SVG restent en place. */
(function () {
  "use strict";
  var SOMMET = "attribute vec4 a;uniform vec4 r;uniform vec2 d;varying vec2 v;void main(){v=a.zw;vec2 p=(a.xy+d-r.xy)/r.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}";
  var POINT = "precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 c;uniform float o;void main(){" +
    "if(o>0.){float k=exp(-v.y*v.y*5.5)-.004;gl_FragColor=vec4(c.rgb,1.)*max(k,0.)*c.a;return;}" +
    "vec4 x=texture2D(t,vec2(v.x,v.y*.5+.5));float l=x.r/max(x.a,.002)*1.35;" +
    "vec3 f=mix(c.rgb*l,mix(c.rgb,vec3(1.),.62),smoothstep(.98,1.3,l)*.5);gl_FragColor=vec4(min(f,1.),1.)*x.a*c.a;}";
  var image = null, attente = [];
  function charge(fin) {
    if (image && image.pret) return fin();
    attente.push(fin);
    if (image) return;
    image = new Image();
    image.onload = function () { image.pret = true; attente.splice(0).forEach(function (f) { f(); }); };
    image.src = "/matieres/laine.webp";
  }
  function couleur(s) {
    s = s.trim(); var n = parseInt(s.slice(1), 16);
    return /^#[0-9a-f]{6}$/i.test(s) ? [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] : [0.573, 0.282, 0.8];
  }
  /* svg : le dessin remplacé. cadre() : la zone à peindre [x, y, largeur, hauteur], dans le repère du svg.
     brins() : [{ p: [[x, y]…], e: échelle, c: couleur, o: opacité, libre: bout effiloché, k: décalage }] */
  window.ebLaine = function (svg, cadre, brins) {
    var toile = document.createElement("canvas"), gl = null, prog, L = {}, tex, pret = false, tampon = new Float32Array(0), avant = "", moi;
    try { gl = toile.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true }); } catch (e) {}
    if (!gl) return null;
    toile.className = "toile-laine"; toile.setAttribute("aria-hidden", "true");
    function monte() {
      prog = gl.createProgram();
      [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, POINT]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(prog, s); });
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog); ["r", "d", "c", "o"].forEach(function (n) { L[n] = gl.getUniformLocation(prog, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); var a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      var net = gl.getExtension("EXT_texture_filter_anisotropic"); if (net) gl.texParameterf(gl.TEXTURE_2D, net.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true;
    }
    // Au zoom (deux doigts), on ne peint que ce qu'on voit, mais aussi fin que l'écran le permet
    function zone() {
      var r = cadre(), vv = window.visualViewport, z = vv ? vv.scale : 1, d = Math.min(4, (window.devicePixelRatio || 1) * z);
      if (z > 1.15) {
        var b = svg.getBoundingClientRect(), m = 60, x0 = Math.max(r[0], vv.offsetLeft - b.left - m), y0 = Math.max(r[1], vv.offsetTop - b.top - m);
        var x1 = Math.min(r[0] + r[2], vv.offsetLeft + vv.width - b.left + m), y1 = Math.min(r[1] + r[3], vv.offsetTop + vv.height - b.top + m);
        if (x1 - x0 > 4 && y1 - y0 > 4) { r = [Math.floor(x0), Math.floor(y0), Math.ceil(x1 - x0), Math.ceil(y1 - y0)]; d = Math.min(9, (window.devicePixelRatio || 1) * z); }
      }
      d = Math.min(d, Math.sqrt(10e6 / (r[2] * r[3])), 8192 / r[3], 8192 / r[2]);
      var cle = r + "|" + d;
      if (cle !== avant) { avant = cle; toile.width = Math.max(1, Math.round(r[2] * d)); toile.height = Math.max(1, Math.round(r[3] * d)); gl.viewport(0, 0, toile.width, toile.height);
        toile.style.left = r[0] + "px"; toile.style.top = r[1] + "px"; toile.style.width = r[2] + "px"; toile.style.height = r[3] + "px"; }
      gl.uniform4f(L.r, r[0], r[1], r[2], r[3]);
    }
    // Un ruban de triangles le long du fil
    function ruban(p, demi, ech, libre, k) {
      var n = p.length, s = 0, i, T = 0; if (tampon.length < n * 8) tampon = new Float32Array(n * 8);
      if (libre) for (i = 1; i < n; i++) T += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      for (i = 0; i < n; i++) {
        var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = demi;
        if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (libre) h *= Math.min(1, 0.25 + (T - s) / 7);
        var u = (s / ech + (k || 0) * 61) / 432, nx = -dy / l * h, ny = dx / l * h, j = i * 8;
        tampon[j] = p[i][0] + nx; tampon[j + 1] = p[i][1] + ny; tampon[j + 2] = u; tampon[j + 3] = 1;
        tampon[j + 4] = p[i][0] - nx; tampon[j + 5] = p[i][1] - ny; tampon[j + 6] = u; tampon[j + 7] = -1;
      }
      gl.bufferData(gl.ARRAY_BUFFER, tampon.subarray(0, n * 8), gl.DYNAMIC_DRAW); return n * 2;
    }
    function dessine() {
      if (!pret || gl.isContextLost()) return;
      zone(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      var jour = document.documentElement.getAttribute("data-theme") === "jour", O = jour ? [0.24, 0.14, 0.06] : [0, 0, 0], B = brins();
      B.forEach(function (b) { // l'ombre du mur : large et douce, puis serrée sous le fil
        if (b.p.length < 2) return; var e = b.e;
        gl.uniform1f(L.o, 1); gl.uniform4f(L.c, O[0], O[1], O[2], (jour ? 0.2 : 0.5) * b.o); gl.uniform2f(L.d, 3 * e, 7 * e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, ruban(b.p, 10 * e, e, b.libre));
        gl.uniform4f(L.c, O[0], O[1], O[2], (jour ? 0.42 : 0.7) * b.o); gl.uniform2f(L.d, e, 2.2 * e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, ruban(b.p, 6 * e, e, b.libre));
      });
      gl.uniform1f(L.o, 0); gl.uniform2f(L.d, 0, 0);
      B.forEach(function (b, i) { if (b.p.length < 2) return; gl.uniform4f(L.c, b.c[0], b.c[1], b.c[2], b.o); gl.drawArrays(gl.TRIANGLE_STRIP, 0, ruban(b.p, 8 * b.e, b.e, b.libre, b.k === undefined ? i : b.k)); });
    }
    function pose() { if (!moi.fini && monte()) { pret = true; avant = ""; if (!toile.parentNode) svg.parentNode.insertBefore(toile, svg.nextSibling); dessine(); svg.classList.add("en-laine"); } }
    toile.addEventListener("webglcontextlost", function (e) { e.preventDefault(); pret = false; svg.classList.remove("en-laine"); toile.style.visibility = "hidden"; });
    toile.addEventListener("webglcontextrestored", function () { toile.style.visibility = ""; pose(); });
    var vv = window.visualViewport, repos = 0;
    function zoome() { if (moi.fini) return; clearTimeout(repos); repos = setTimeout(dessine, 90); }
    if (vv) { vv.addEventListener("resize", zoome); vv.addEventListener("scroll", function () { if (vv.scale > 1.15) zoome(); }); }
    moi = { dessine: dessine, toile: toile, finit: function () { moi.fini = true; pret = false; var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } };
    charge(pose);
    return moi;
  };
  window.ebLaine.couleur = couleur;
  // Les points d'un tracé
  window.ebLaine.points = function (trace, n) { var T = trace.getTotalLength(), p = [], i, q; for (i = 0; i <= n; i++) { q = trace.getPointAtLength(T * i / n); p.push([q.x, q.y]); } return p; };
})();
