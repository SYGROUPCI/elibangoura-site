/* elibangoura.com · Les fêtes dans le hall : la neige en laine (21 décembre au 6 janvier) et les douze raisins (31 décembre, 1er janvier).
   Le serveur ne charge ce fichier que pendant la saison (worker/index.js, enSaison). Le hall reste entier sans lui. */
(function () {
  "use strict";
  var racine = document.documentElement, hall = document.getElementById("hall");
  if (!hall) return;
  var calme = matchMedia("(prefers-reduced-motion: reduce)");
  var L = { es: 1, en: 1 }[racine.lang] ? racine.lang : "fr", H = 36e5;

  // L'heure. En essai (localhost seulement) : ?moment=2026-12-31T23:59:40, heure de Logroño
  var decale = 0, essai = location.hostname === "localhost" && (location.search.match(/[?&]moment=([\dT:-]+)/) || [])[1];
  if (essai) decale = Date.parse(essai + "Z") - H - Date.now();
  function la() { return Date.now() + decale; }
  // En hiver, Logroño est à UTC+1 : minuit y tombe à 23 h UTC la veille
  var ici = new Date(la() + H), an = ici.getUTCMonth() === 0 ? ici.getUTCFullYear() : ici.getUTCFullYear() + 1; // l'année qui arrive (ou qui commence)
  var minuit = Date.UTC(an - 1, 11, 31, 23);
  var neige = la() >= Date.UTC(an - 1, 11, 20, 23) && la() < Date.UTC(an, 0, 6, 23);
  var raisins = la() >= minuit - 7 * 24 * H && la() < minuit + 24 * H; // la grappe se montre sept jours avant, elle ne se goûte qu'à minuit
  var anniversaire = la() >= Date.UTC(an, 0, 5, 23) && la() < Date.UTC(an, 0, 6, 23); // le 6 janvier à Logroño : l'anniversaire d'Elisabeth

  /* Un hasard qui se répète : les mêmes mailles à chaque visite */
  function hasard(g) { return function () { g = (g * 16807) % 2147483647; return g / 2147483647; }; }
  function toile(l, h) { var c = document.createElement("canvas"); c.width = l; c.height = h || l; return c; }
  // Les objets sont de vrais rendus en volume, calculés d'avance (maquettes/fetes/rendu) : lumière, matière, ombres
  function image(n) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = "/fetes/" + n + ".webp"; }); }
  function attend(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ================= 1. La neige en laine ================= */
  // Un flocon au crochet : un seul fil, du cœur au bout, pour pouvoir le détricoter
  var MODELES = [
    { cote: [[.48, .32, 1]], bout: .25, pli: .32 },
    { cote: [[.58, .30, .85]], bout: .24, pli: .40 },
    { cote: [[.42, .36, .75]], bout: .28, pli: .26 }
  ];
  function maille(m) {
    var P = [], u = Math.PI / 3;
    function pt(r, a, e) { P.push([Math.cos(a) * r - Math.sin(a) * (e || 0), Math.sin(a) * r + Math.cos(a) * (e || 0)]); }
    function boucle(r, a, vers, lon, lar) {
      var bx = Math.cos(a) * r, by = Math.sin(a) * r, c = Math.cos(vers), s = Math.sin(vers);
      for (var i = 1; i < 16; i++) { var t = i / 16, x = lon * Math.sin(Math.PI * t), y = lar * Math.sin(2 * Math.PI * t) * .5; P.push([bx + c * x - s * y, by + s * x + c * y]); }
    }
    for (var k = 0; k < 6; k++) {
      var a = k * u - Math.PI / 2, r;
      for (r = .1; r < m.cote[0][0]; r += .04) pt(r, a, -.034);
      m.cote.forEach(function (c, n) {
        boucle(c[0], a, a - 1.02 * c[2], c[1], .20); boucle(c[0], a, a + 1.02 * c[2], c[1], .20);
        var fin = m.cote[n + 1] ? m.cote[n + 1][0] : .76; for (r = c[0]; r < fin; r += .04) pt(r, a, -.034);
      });
      boucle(.76, a, a - 1.15, m.bout, .19); boucle(.76, a, a, m.bout, .19); boucle(.76, a, a + 1.15, m.bout, .19);
      for (r = .74; r > m.pli; r -= .04) pt(r, a, .034);
      for (var t = 0; t <= 1.001; t += .1) pt(m.pli + Math.sin(Math.PI * t) * .07, a + u * t);   // l'arceau jusqu'à la branche suivante
      for (r = m.pli; r > .14; r -= .04) pt(r, a + u, -.05);
    }
    for (var q = 0; q <= 14; q++) pt(.13, q * Math.PI / 7);                                         // l'anneau du cœur ferme l'ouvrage
    return pas(P, 220);
  }
  function pas(P, n) { // les mêmes points, à distance égale le long du fil
    var d = [0], i; for (i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    var R = [], T = d[d.length - 1], j = 0;
    for (i = 0; i < n; i++) { var c = T * i / (n - 1); while (j < d.length - 2 && d[j + 1] < c) j++; var f = (c - d[j]) / ((d[j + 1] - d[j]) || 1); R.push([P[j][0] + (P[j + 1][0] - P[j][0]) * f, P[j][1] + (P[j + 1][1] - P[j][1]) * f]); }
    return R;
  }
  // Le fil défait garde le pli des mailles : il ondule, et ne se tend jamais tout à fait
  function brin(x, P, de, e, k, col) {
    var n = P.length - de, i, tour, Q = []; if (n < 3) return;
    for (i = de; i < P.length; i++) Q.push([P[i][0], P[i][1]]);
    for (tour = 0; tour < 3; tour++) { var av = Q[0]; for (i = 1; i < n - 1; i++) { var ici = Q[i]; Q[i] = [(av[0] + 2 * ici[0] + Q[i + 1][0]) / 4, (av[1] + 2 * ici[1] + Q[i + 1][1]) / 4]; av = ici; } }
    // Une courbe continue, relevée tous les demi-brins, avec la petite ondulation que la maille laisse au fil
    var C = [], pas = e * .5, du = 0, long = 0;
    for (i = 0; i < n - 1; i++) {
      var a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(n - 1, i + 2)], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || .01;
      for (; du < l; du += pas) {
        var u = du / l, v = u * u, w = v * u, o = [0, 1].map(function (q) { return .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * v + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * w); });
        var tx = (c[0] - b[0]) / l, ty = (c[1] - b[1]) / l, g = Math.sin((long + du) / e * .62) * e * .3; C.push([o[0] - ty * g, o[1] + tx * g, tx, ty]);
      }
      du -= l; long += l;
    }
    function trait(l, c) { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); C.forEach(function (q, i) { x[i ? "lineTo" : "moveTo"](q[0], q[1]); }); x.stroke(); }
    function torsion(l, c, dec) { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); for (var i = dec; i < C.length; i += 2) { var q = C[i], h = e * .36, z = e * .34; x.moveTo(q[0] + q[3] * h - q[2] * z, q[1] - q[2] * h - q[3] * z); x.lineTo(q[0] - q[3] * h + q[2] * z, q[1] + q[2] * h + q[3] * z); } x.stroke(); }
    x.lineCap = x.lineJoin = "round";
    x.shadowColor = "rgba(28,12,36,.5)"; x.shadowBlur = 3 * k; x.shadowOffsetY = 2.5 * k; trait(e, col[0]); x.shadowColor = "transparent"; x.shadowBlur = x.shadowOffsetY = 0;
    trait(e * 1.75, "rgba(240,233,221,.16)"); trait(e, col[1]); x.lineCap = "butt"; torsion(e * .34, "rgba(255,253,247,.95)", 0); torsion(e * .16, "rgba(108,92,98,.42)", 1);
  }

  /* ================= 1. Ce qui tombe, ce qui monte : la saison en laine ================= */
  // Chaque saison est au crochet, d'un seul fil, et se détricote au toucher. Les ouvrages sont rendus d'avance (maquettes/saisons/rendu).
  var SAISONS = {
    hiver: { vole: ["flocon0", "flocon1", "flocon2"], pose: ["flocon1", "flocon0", "flocon2"], fil: ["#d3cabd", "#d8d0c4"], t: [26, 60], sens: 1, v: 1 },
    printemps: { vole: ["petale", "petale", "petale", "fleur"], pose: ["fleur", "petale", "fleur"], fil: ["#e2c3c9", "#ecd3d8"], t: [24, 50], sens: 1, v: .8, vole2: "pétale" },
    ete: { vole: ["aigrette"], pose: ["tournesol", "tournesol", "aigrette"], fil: ["#e6dfcd", "#efe9da"], t: [34, 62], sens: -1, v: .5 },
    automne: { vole: ["feuille0", "feuille1"], pose: ["feuille1", "feuille0"], fil: ["#d2883a", "#dd9a4c"], t: [32, 66], sens: 1, v: .9 }
  };
  // Le calendrier se refait seul chaque année : équinoxes et solstices (Meeus, Astronomical Algorithms, chap. 27)
  function bascule(an, k) {
    var Y = (an - 2000) / 1000, J = [2451623.80984 + 365242.37404 * Y + .05169 * Y * Y - .00411 * Y * Y * Y - .00057 * Y * Y * Y * Y, 2451716.56767 + 365241.62603 * Y + .00325 * Y * Y + .00888 * Y * Y * Y - .0003 * Y * Y * Y * Y, 2451810.21715 + 365242.01767 * Y - .11575 * Y * Y + .00337 * Y * Y * Y + .00078 * Y * Y * Y * Y, 2451900.05952 + 365242.74049 * Y - .06223 * Y * Y - .00823 * Y * Y * Y + .00032 * Y * Y * Y * Y][k];
    var T = (J - 2451545) / 36525, W = (35999.373 * T - 2.47) * Math.PI / 180, dl = 1 + .0334 * Math.cos(W) + .0007 * Math.cos(2 * W), S = 0;
    [[485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112], [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906], [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226], [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328], [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848], [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074]].forEach(function (c) { S += c[0] * Math.cos((c[1] + c[2] * T) * Math.PI / 180); });
    return (J + .00001 * S / dl - 2440587.5) * 864e5 - 69e3; // en temps universel (TT moins ~69 s)
  }
  function saisonDu(t) {
    var a = new Date(t).getUTCFullYear(), b = [0, 1, 2, 3].map(function (k) { return bascule(a, k); });
    return t < b[0] ? "hiver" : t < b[1] ? "printemps" : t < b[2] ? "ete" : t < b[3] ? "automne" : "hiver";
  }
  var choix = location.hostname === "localhost" && (location.search.match(/[?&]saison=(\w+)/) || [])[1], saison = SAISONS[choix] ? choix : neige ? "hiver" : saisonDu(la()); // les fêtes (21 décembre au 6 janvier) sont toujours l'hiver
  window.__saison = { nom: saison, bascules: [0, 1, 2, 3].map(function (k) { return new Date(bascule(new Date(la()).getUTCFullYear(), k)).toISOString(); }) };

  var FILS = { fleur: ["#e2c3c9", "#ecd3d8"], petale: ["#e6c9ce", "#efd8dc"], tournesol: ["#d9a52a", "#e6b83c"], aigrette: ["#e6dfcd", "#efe9da"], feuille0: ["#d2883a", "#dd9a4c"], feuille1: ["#a33a45", "#b54d57"] };
  function laSaison() {
    var S = SAISONS[saison], R = hasard(2026 + new Date(la()).getUTCFullYear()), noms = [], fils = {}, images = {}, rep = saison === "hiver" ? "/fetes/" : "/saisons/";
    S.vole.concat(S.pose).forEach(function (n) { if (noms.indexOf(n) < 0) noms.push(n); });
    noms.forEach(function (n, i) {
      image(n).then(function (v) { images[n] = v; });
      if (saison === "hiver") fils[n] = maille(MODELES[+n.slice(-1)]);
      else fetch(rep + n + ".json").then(function (r) { return r.json(); }).then(function (P) { fils[n] = P; }).catch(function () {});
    });
    function image(n) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = rep + n + ".webp"; }); }
    hall.setAttribute("data-saison", saison); // les fils et le fond prennent la teinte de la saison (fetes.css)
    var couche = document.createElement("div"); couche.className = "neige"; couche.setAttribute("aria-hidden", "true");
    hall.insertBefore(couche, hall.firstChild);
    var tel = innerWidth < 600, vivants = [];
    function objet(t, n) {
      var e = document.createElement("i"); e.className = "flocon"; e.style.width = e.style.height = t + "px"; e.style.backgroundImage = "url(" + rep + n + ((devicePixelRatio || 1) * t > 90 || window.ebFin ? "" : "-p") + ".webp)";
      var f = { e: e, t: t, m: n, x: 0, y: 0, a: saison === "automne" || saison === "ete" ? (R() - .5) * 50 : R() * 360 }; f.a0 = f.a; vivants.push(f); return f;
    }
    function retire(f) { f.e.remove(); var i = vivants.indexOf(f); if (i >= 0) vivants.splice(i, 1); if (reste === 0 && !vivants.some(function (v) { return !v.pose; })) suite(true); }

    // Ceux qui se sont déjà posés, au bas du hall ; un seul est resté accroché au polaroid
    (tel ? [[9, 30, 0], [18, 22, 1], [80, 24, 2], [89, 32, 1]] : [[3.4, 34, 1], [6.1, 46, 0], [9.6, 30, 2], [13, 24, 1], [22, 26, 0], [77, 28, 2], [81, 26, 0], [73, 42, 1], [69.6, 32, 2]]).forEach(function (p) {
      var g = saison === "hiver" ? 1 : 1.25, f = objet(Math.round(p[1] * g), S.pose[p[2] % S.pose.length]); f.pose = true; f.e.classList.add("pose");
      f.e.style.left = p[0] + "%"; f.e.style.transform = "translate(-50%,0) rotate(" + Math.round(f.a) + "deg)"; f.e.style.bottom = (15 - f.t * .16) + "px"; couche.appendChild(f.e);
    });
    var pola = document.querySelector(".pola");
    // Qui a vu toute une saison garde une trace : la saison suivante, devinée, accrochée au polaroid
    var SUITE = { hiver: ["printemps", "fleur"], printemps: ["ete", "tournesol"], ete: ["automne", "feuille0"], automne: ["hiver", "flocon0"] }, cle = "eb-vu-" + saison + "-" + new Date(la()).getUTCFullYear(), vu = false;
    try { vu = localStorage.getItem(cle) === "1"; } catch (_) {}
    function devine(e) { var n = SUITE[saison][1]; e.style.backgroundImage = "url(" + (n.indexOf("flocon") ? "/saisons/" : "/fetes/") + n + "-p.webp)"; }
    if (pola) { var g = objet(tel ? 40 : 34, S.pose[0]); if (vu) devine(g.e); g.pose = true; g.a = 14; g.e.classList.add("accroche"); pola.appendChild(g.e); }

    // Les textes : un objet qui passe derrière s'efface, on lit toujours
    var textes = [];
    function mesure() {
      var o = hall.getBoundingClientRect(); textes = [];
      hall.querySelectorAll(".nom,.sous,.heure,.monde .t,.monde .q,.bio,.suivre,.titre-mondes,.pied,.langues,.lumiere,.grappe,.vers-echarpe,.echarpe-murale").forEach(function (n) {
        var r = n.getBoundingClientRect(); if (r.width) textes.push([r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]);
      });
      // Ceux du sol laissent la place aux mots du bas
      var mots = [].map.call(hall.querySelectorAll(".heure,.pied,.vers-echarpe,.echarpe-murale"), function (n) { var g = document.createRange(); g.selectNodeContents(n); var r = g.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; });
      vivants.forEach(function (f) {
        if (!f.pose || !f.e.classList.contains("pose")) return; var b = f.e.offsetLeft - f.t / 2 - 4, h = f.e.offsetTop;
        f.e.style.visibility = mots.some(function (r) { return b < r[2] && b + f.t + 8 > r[0] && h < r[3] && h + f.t > r[1]; }) ? "hidden" : "";
      });
    }
    function gene(f) { var m = f.t * .5; return textes.some(function (r) { return f.x > r[0] - m && f.x < r[2] + m && f.y > r[1] - m && f.y < r[3] + m; }); }

    // Le jeu, sans le dire : chaque averse ne vient que si l'on a joué avec la précédente, et son pas n'est jamais le même.
    // Rien ne tourne sans fin : qui ne touche rien voit une averse, puis le calme.
    var VAGUES = [{ n: tel ? 18 : 30, pas: 1 }, { n: tel ? 9 : 14, pas: .5 }, { n: tel ? 5 : 7, pas: .2 }, { n: tel ? 12 : 18, pas: 1.9, vent: 1 }, { n: tel ? 10 : 16, pas: 1 }];
    var vague = 0, reste = VAGUES[0].n, defaits = 0, rythme = 1, vent = 0, prochain = 0, avant = 0, premier = true, roule = false;
    window.__jeu = function () { return { vague: vague, defaits: defaits, rythme: +rythme.toFixed(2), reste: reste, vivants: vivants.filter(function (f) { return !f.pose; }).length }; };
    function chute() {
      var mi = S.t[0], ma = S.t[1], f = objet(Math.round((tel ? mi * .9 : mi) + Math.pow(R(), 1.6) * (ma - mi)), S.vole[Math.floor(R() * S.vole.length)]);
      f.x0 = 20 + R() * (hall.clientWidth - 40); f.o = 0; f.v = (34 + f.t * .75 + R() * 14) * S.v; f.ph = R() * 7; f.b = saison === "hiver" ? 4 + R() * 9 : 10 + R() * 22; f.va = (R() - .5) * 26;
      var h = innerHeight;
      if (S.sens > 0) f.y = premier ? scrollY + R() * h * .55 : (scrollY > h * .6 ? scrollY : 0) - 40;
      else f.y = premier ? scrollY + h * (.45 + R() * .55) : Math.min(hall.clientHeight, scrollY + h) + 40; // les aigrettes montent du bas
      couche.appendChild(f.e); return f;
    }
    function tourne(t) {
      var dt = Math.min(.05, (t - (avant || t)) / 1000); avant = t;
      var V = VAGUES[vague % VAGUES.length]; rythme += (V.pas - rythme) * Math.min(1, dt * 1.6); vent += ((V.vent || 0) - vent) * Math.min(1, dt * .8);
      prochain -= dt * Math.max(.35, rythme);
      if (premier) { mesure(); for (var i = 0; i < (tel ? 5 : 9); i++) { chute(); reste--; } premier = false; prochain = 1; }
      if (prochain <= 0 && reste > 0) { chute(); if (!--reste) suite(); prochain = (.7 + R() * 1.3) * (V.pas > 1.5 ? .45 : 1); }
      var bas = hall.clientHeight, encore = false, d = dt * rythme;
      vivants.slice().forEach(function (f) {
        if (f.pose) return; encore = true;
        if (f.tenu) { f.o = 1; f.e.style.opacity = 1; f.e.style.transform = "translate3d(" + (f.x - f.t / 2).toFixed(1) + "px," + (f.y - f.t / 2).toFixed(1) + "px,0) rotate(" + f.a.toFixed(1) + "deg) scale(1.12)"; return; }
        f.y += f.v * d * S.sens; f.x0 += vent * 42 * d * (.6 + f.t / 90);
        if (saison === "automne") { var u = f.y / 70 + f.ph; f.x = f.x0 + Math.sin(u) * f.b * 2.4; f.a = f.a0 + Math.cos(u) * 34; }  // la feuille se balance, et penche du côté où elle glisse
        else if (saison === "ete") { f.x = f.x0 + Math.sin(f.y / 140 + f.ph) * f.b * 1.6; f.a = f.a0 + Math.sin(f.y / 90 + f.ph) * 9; }
        else { f.a += f.va * d * (saison === "printemps" ? 2.2 : 1); f.x = f.x0 + Math.sin(f.y / 95 + f.ph) * f.b; }
        var fin = S.sens > 0 ? f.y > bas - 60 : f.y < scrollY - 20 && f.y < 60, but = fin ? 0 : gene(f) ? .13 : .96; f.o += (but - f.o) * Math.min(1, dt * 4.5);
        f.e.style.opacity = f.o.toFixed(3);
        f.e.style.transform = "translate3d(" + (f.x - f.t / 2).toFixed(1) + "px," + (f.y - f.t / 2).toFixed(1) + "px,0) rotate(" + f.a.toFixed(1) + "deg)";
        if (S.sens > 0 ? f.y > bas - 10 : f.y < -f.t || (f.o < .02 && fin) || f.x < -80 || f.x > hall.clientWidth + 80) retire(f);
      });
      if (encore || reste > 0) requestAnimationFrame(tourne); else roule = false;
    }
    function relance() { if (!roule && !calme.matches) { roule = true; avant = 0; requestAnimationFrame(tourne); } }
    // Une averse finie et trois ouvrages défaits : la suivante arrive, à un autre pas
    var MOTS = { fr: { hiver: "L'hiver est passé par ici", printemps: "Le printemps est passé par ici", ete: "L'été est passé par ici", automne: "L'automne est passé par ici" }, es: { hiver: "El invierno pasó por aquí", printemps: "La primavera pasó por aquí", ete: "El verano pasó por aquí", automne: "El otoño pasó por aquí" }, en: { hiver: "Winter came this way", printemps: "Spring came this way", ete: "Summer came this way", automne: "Autumn came this way" } };
    function souvenir() {
      try { localStorage.setItem(cle, "1"); } catch (_) {}
      if (!pola || pola.querySelector(".trace")) return; var m = document.createElement("span"); m.className = "trace"; m.textContent = MOTS[L][saison]; pola.appendChild(m);
      setTimeout(function () { m.classList.add("vue"); if (g && g.e.isConnected) devine(g.e); }, 600);
    }
    function joue() { defaits++; suite(); }
    var attente = false;
    function suite(calme) { // appelé à chaque ouvrage défait, quand l'averse a fini de tomber, et quand le ciel est vide (calme : personne n'a joué, la saison continue quand même)
      if (attente || reste > 0 || (defaits < 3 && !calme)) return;
      if (defaits >= 3 && vague % VAGUES.length === VAGUES.length - 1) souvenir(); // une saison vue en entier : une trace douce, jamais une obligation
      attente = true; defaits = 0; vague++; setTimeout(function () { attente = false; reste = VAGUES[vague % VAGUES.length].n; prochain = 0; relance(); }, 900);
    }
    function commence() { if (racine.classList.contains("avec-carton")) return setTimeout(commence, 500); mesure(); relance(); }
    setTimeout(commence, 700);
    addEventListener("resize", function () { setTimeout(mesure, 400); }); addEventListener("load", mesure);

    // Au toucher, l'ouvrage se détricote. Les liens gardent toujours la priorité.
    function sous(ev) {
      if (ev.target.closest && ev.target.closest("a,button,.langues,.lumiere")) return null;
      var mieux = null, dm = 1e9;
      vivants.forEach(function (f) { var r = f.e.getBoundingClientRect(), d = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2); if (d < Math.max(ev.pointerType === "mouse" ? 26 : 34, f.t * .7) && d < dm) { dm = d; mieux = f; } });
      return mieux;
    }
    var appui = null;
    // Le flocon touché s'arrête sous le doigt. À la souris, on peut l'emporter ; au doigt, glisser fait toujours défiler la page. Il se détricote quand on lâche
    function lache() { if (!appui) return; appui.f.tenu = false; hall.classList.remove("tient-flocon"); appui = null; }
    addEventListener("pointerdown", function (ev) {
      lache(); var f = ev.button > 0 || !hall.contains(ev.target) ? null : sous(ev); if (!f) return;
      appui = { f: f, x: ev.clientX, y: ev.clientY, dx: f.x - ev.clientX, dy: f.y - ev.clientY - scrollY, porte: ev.pointerType === "mouse" && !f.pose, id: ev.pointerId };
      if (!f.pose) { f.tenu = true; hall.classList.add("tient-flocon"); }
      if (f.e.classList.contains("accroche")) ev.stopPropagation();
    }, true);
    addEventListener("pointermove", function (ev) { if (appui && appui.porte && ev.pointerId === appui.id) { appui.f.x = ev.clientX + appui.dx; appui.f.y = ev.clientY + scrollY + appui.dy; } }, { passive: true });
    addEventListener("pointerup", function (ev) {
      if (!appui || ev.pointerId !== appui.id) return; var q = appui; lache();
      if ((q.porte || Math.hypot(ev.clientX - q.x, ev.clientY - q.y) < 14) && vivants.indexOf(q.f) >= 0) { detricote(q.f); joue(); }
    }, true);
    addEventListener("pointercancel", lache); addEventListener("blur", lache);
    if (matchMedia("(hover:hover)").matches) hall.addEventListener("pointermove", function (ev) { hall.classList.toggle("sur-flocon", !!sous(ev)); });

    function detricote(f) {
      var r = f.e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, s = f.t * 70 / 168, a = f.a * Math.PI / 180, vue = images[f.m], N0 = fils[f.m];
      retire(f); if (calme.matches || !vue || !N0) return;
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {}
      var k = Math.min(2, devicePixelRatio || 1), c = toile(innerWidth * k, innerHeight * k), x = c.getContext("2d"); c.className = "brin-libre"; document.body.appendChild(c); x.scale(k, k);
      cx += 4 / 168 * f.t * Math.sin(a); cy -= 4 / 168 * f.t * Math.cos(a);
      var reste = toile(Math.ceil(f.t * k * 1.5)), y = reste.getContext("2d"), dr = f.t * .75;
      var N = N0.map(function (p) { var X = cx + (p[0] * Math.cos(a) - p[1] * Math.sin(a)) * s, Y = cy + (p[0] * Math.sin(a) + p[1] * Math.cos(a)) * s; return [X, Y, X, Y]; });
      var l = Math.hypot(N[1][0] - N[0][0], N[1][1] - N[0][1]) * 2, n = N.length, t0 = 0, e = Math.max(1.7, f.t * .034), duree = saison === "hiver" ? 1.25 : 1.6;
      requestAnimationFrame(function va(t) {
        t0 = t0 || t; var s1 = (t - t0) / 1000, p = Math.min(1, s1 / duree), front = Math.floor(n * (1 - p * p * (3 - 2 * p))), i;
        for (var tour = 0; tour < 2; tour++) {
          for (i = front; i < n; i++) { var q = N[i], vx = (q[0] - q[2]) * .965, vy = (q[1] - q[3]) * .965; q[2] = q[0]; q[3] = q[1]; q[0] += vx + Math.sin(i * .35 + s1 * 5) * .018; q[1] += vy + .085; }
          for (var w = 0; w < 14; w++) for (i = Math.max(1, front); i < n; i++) {
            var A = N[i - 1], B = N[i], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || .01, m = (d - l) / d;
            if (i > front + 2) { var Z = N[i - 2], ex = B[0] - Z[0], ey = B[1] - Z[1], z = Math.hypot(ex, ey) || .01, h = (l * 1.72 - z) / z * .16; if (h > 0) { B[0] += ex * h; B[1] += ey * h; Z[0] -= ex * h; Z[1] -= ey * h; } } // la laine ne se plie pas à angle vif
            if (m < 0) continue; var libre = i - 1 >= front; B[0] -= dx * m * (libre ? .5 : 1); B[1] -= dy * m * (libre ? .5 : 1); if (libre) { A[0] += dx * m * .5; A[1] += dy * m * .5; }
          }
        }
        x.clearRect(0, 0, innerWidth, innerHeight);
        if (front > 1) { // ce qui tient encore : l'ouvrage, découpé le long du fil qui reste
          y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = "source-over"; y.clearRect(0, 0, reste.width, reste.height); y.setTransform(k, 0, 0, k, dr * k, dr * k); y.rotate(a);
          y.lineCap = y.lineJoin = "round"; y.lineWidth = .17 * s; y.beginPath(); for (i = 0; i < front; i++) y[i ? "lineTo" : "moveTo"](N0[i][0] * s, N0[i][1] * s); y.stroke();
          y.globalCompositeOperation = "source-in"; y.drawImage(vue, -f.t / 2, -f.t * 80 / 168, f.t, f.t); x.shadowColor = "rgba(28,12,36,.45)"; x.shadowBlur = 3 * k; x.shadowOffsetY = 3 * k; x.drawImage(reste, cx - dr, cy - dr, dr * 2, dr * 2); x.shadowColor = "transparent";
        }
        x.globalAlpha = Math.max(0, Math.min(1, (duree + 1.25 - s1) / .7)); brin(x, N, Math.max(0, front - 1), e, k, FILS[f.m] || S.fil); x.globalAlpha = 1;
        if (s1 < duree + 1.25) requestAnimationFrame(va); else c.remove();
      });
    }
  }

  /* ================= 2. Les douze raisins ================= */
  var DIT = {
    fr: { titre: "Les douze raisins", tot: "Patience, la cloche n'a pas encore sonné.", minuit: "Minuit à Logroño", coup: function (n) { return n === 1 ? "Premier coup" : "Coup " + n + " sur 12"; },
      mange: "Un coup, un raisin, un vœu.", retour: "Revenir au hall", voeu: "Douze raisins, douze vœux. Qu'ils tiennent toute l'année, maille après maille.", bonne: "Bonne année", raisin: "Raisin", reste: "minuit dans", jours: "dans # jours", ferme: "pas avant minuit" },
    es: { titre: "Las doce uvas", tot: "Paciencia, la campana aún no ha sonado.", minuit: "Medianoche en Logroño", coup: function (n) { return n === 1 ? "Primera campanada" : "Campanada " + n + " de 12"; },
      mange: "Una campanada, una uva, un deseo.", retour: "Volver al vestíbulo", voeu: "Doce uvas, doce deseos. Que duren todo el año, punto a punto.", bonne: "Feliz año", raisin: "Uva", reste: "medianoche en", jours: "en # días", ferme: "aún no es la hora" },
    en: { titre: "The twelve grapes", tot: "Patience, the bell hasn't rung yet.", minuit: "Midnight in Logroño", coup: function (n) { return n === 1 ? "First stroke" : "Stroke " + n + " of 12"; },
      mange: "One stroke, one grape, one wish.", retour: "Back to the hall", voeu: "Twelve grapes, twelve wishes. May they hold all year, stitch by stitch.", bonne: "Happy New Year", raisin: "Grape", reste: "midnight in", jours: "in # days", ferme: "not until midnight" }
  }[L];
  // La grappe en volume : le cadre de chaque grain (x, y, côté, en part de la grappe), son plan, et les voisins qui lui font de l'ombre
  var GRAINS = [[0.2238, 0.1303, 0.2714], [0.5211, 0.1233, 0.2701], [0.3638, 0.071, 0.2897], [0.0383, 0.2927, 0.2788], [0.6967, 0.2917, 0.2725], [0.224, 0.2892, 0.2775], [0.5122, 0.2905, 0.2876], [0.204, 0.4627, 0.2726], [0.5041, 0.4398, 0.2858], [0.3632, 0.4965, 0.2862], [0.2458, 0.6918, 0.2841], [0.4791, 0.6942, 0.2933]], PLAN = [2, 1, 9, 6, 5, 10, 11, 4, 3, 12, 8, 7], RAFLE = 20, VOISINS = [[1, 2, 3, 5, 7], [0, 2, 4, 6, 8], [0, 1, 4, 5, 6], [0, 5, 7], [1, 2, 6, 8], [0, 2, 3, 6, 7, 8, 9], [1, 2, 4, 5, 7, 8, 9], [0, 3, 5, 6, 8, 9, 10, 11], [1, 4, 5, 6, 7, 9, 10, 11], [5, 6, 7, 8, 10, 11], [7, 8, 9, 11], [7, 8, 9, 10]];

  function lesRaisins() {
    var CLE = "eb-raisins-" + an, fini = false; try { fini = localStorage.getItem(CLE) === "1"; } catch (_) {}
    var b = document.createElement("button"); b.type = "button"; b.className = "grappe";
    var mot = document.createElement("span"); mot.className = "quand"; function vignette() { var i = new Image(210, 210); i.alt = ""; i.decoding = "async"; i.src = "/fetes/" + (fini ? "grappe-nue" : "grappe") + ".webp"; return i; }
    b.appendChild(vignette()); b.appendChild(mot);
    // Au téléphone, la grappe pend à côté de « Suivre le fil » ; ailleurs, dans le coin du hall
    function place() { var ou = racine.getAttribute("data-mode") === "tel" && document.querySelector(".seuil") || hall; if (b.parentNode !== ou) ou.appendChild(b); ou.classList.toggle("aux-raisins", ou !== hall); }
    place(); addEventListener("resize", function () { setTimeout(place, 60); });
    function deux(n) { return (n < 10 ? "0" : "") + n; }
    function compte() {
      var s = Math.ceil((minuit - la()) / 1000); if (s <= 0) return null;
      if (s > 86400) return an + " " + DIT.jours.replace("#", Math.ceil(s / 86400));
      var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return DIT.reste + " " + (h ? h + "\u00a0h\u00a0" + deux(m) : m + ":" + deux(s % 60));
    }
    var scene = document.createElement("dialog"); scene.className = "raisins"; scene.setAttribute("aria-labelledby", "raisins-titre");
    scene.innerHTML = '<div class="r-corps"><div class="r-tete"><h2 id="raisins-titre"></h2><p class="r-dit" aria-live="polite"></p></div>' +
      '<div class="r-grappe"><span class="r-onde" aria-hidden="true"></span><canvas class="r-bois" width="880" height="880" aria-hidden="true"></canvas><span class="r-anneau" aria-hidden="true"></span></div>' +
      '<div class="r-pied"><p class="r-compte"></p><div class="r-boutons"><button type="button" class="r-retour"></button></div></div></div>' +
      '<div class="r-fin" hidden><p class="r-an"></p><p class="r-voeu"></p><p class="r-autres"></p><button type="button" class="r-retour"></button></div><canvas class="r-jus" aria-hidden="true"></canvas><canvas class="r-or" aria-hidden="true"></canvas>';
    document.body.appendChild(scene);
    function q(s) { return scene.querySelector(s); }
    var dit = q(".r-dit"), grosse = q(".r-grappe"), cpt = q(".r-compte"), onde = q(".r-onde"), or = q(".r-or"), corps = q(".r-corps"), fin = q(".r-fin");
    q("h2").textContent = DIT.titre;
    scene.querySelectorAll(".r-retour").forEach(function (r) { r.textContent = DIT.retour; r.addEventListener("click", function () { scene.close(); }); });

    var grains = [], manges = 0, sonne = 0, dernier = -1e4, file = [], charge = null, passage = 0;
    var jus = null, vues = null, restent = GRAINS.map(function () { return 1; }), bois = q(".r-bois"), anneau = q(".r-anneau");
    // Un grain, puis l'ombre de chaque voisin encore là ; celle du grain qu'on vient de prendre s'efface doucement
    function peins(i) {
      var t = 288, x = grains[i].firstChild.getContext("2d"); if (!vues[0]) return;
      x.globalCompositeOperation = "copy"; x.globalAlpha = 1; x.drawImage(vues[0], i % 4 * t, Math.floor(i / 4) * t, t, t, 0, 0, t, t);
      if (!vues[1]) return; x.globalCompositeOperation = "multiply";
      VOISINS[i].forEach(function (j) { var f = restent[j]; if (f > 0) { x.globalAlpha = f; x.drawImage(vues[1], j * 96 + .5, i * 96 + .5, 95, 95, 0, 0, t, t); } });
      x.globalAlpha = 1; x.globalCompositeOperation = "destination-in"; x.drawImage(vues[0], i % 4 * t, Math.floor(i / 4) * t, t, t, 0, 0, t, t);
    }
    function peinsBois() {
      var x = bois.getContext("2d"); if (!vues[2]) return;
      x.globalCompositeOperation = "copy"; x.globalAlpha = 1; x.drawImage(vues[2], 0, 0, 880, 880);
      if (!vues[3]) return; x.globalCompositeOperation = "multiply";
      grains.forEach(function (g, i) { var f = restent[i]; if (f > 0) { x.globalAlpha = f; x.drawImage(vues[3], i % 4 * 144 + .5, Math.floor(i / 4) * 144 + .5, 143, 143, 0, 0, 880, 880); } });
      x.globalAlpha = 1; x.globalCompositeOperation = "destination-in"; x.drawImage(vues[2], 0, 0, 880, 880);
      if (!vues[4]) return; x.globalCompositeOperation = "destination-out"; // chaque grain encore là cache ce qui passe derrière lui, au pixel près
      grains.forEach(function (g, i) { var f = restent[i], c = GRAINS[i]; if (f > 0) { x.globalAlpha = f; x.drawImage(vues[4], i % 4 * 288, Math.floor(i / 4) * 288, 288, 288, c[0] * 880, c[1] * 880, c[2] * 880, c[2] * 880); } });
      x.globalAlpha = 1;
    }
    function eclaircit(part) {
      var t0 = 0; function pas(f) { restent[part] = f; if (vues) { VOISINS.forEach(function (v, i) { if (v.indexOf(part) >= 0 && !grains[i].disabled) peins(i); }); peinsBois(); } }
      if (calme.matches) return pas(0);
      requestAnimationFrame(function va(t) { t0 = t0 || t; var p = Math.min(1, (t - t0) / 320); pas(1 - p); if (p < 1) requestAnimationFrame(va); });
    }
    // L'anneau doré n'est là que pour qui vient au clavier
    addEventListener("keydown", function () { scene.classList.add("clavier"); }, true); addEventListener("pointerdown", function () { scene.classList.remove("clavier"); }, true);
    function prepare() {
      if (grains.length) return;
      bois.style.zIndex = RAFLE;
      GRAINS.forEach(function (g, i) {
        var e = document.createElement("button"), c = toile(288); e.type = "button"; e.className = "grain-r"; e.setAttribute("aria-label", DIT.raisin + " " + (i + 1));
        e.style.cssText = "left:" + (g[0] + g[2] / 2) * 100 + "%;top:" + (g[1] + g[2] / 2) * 100 + "%;width:" + g[2] * 100 + "%;z-index:" + PLAN[i]; e.appendChild(c);
        e.addEventListener("click", function () { touche(e); }); grosse.appendChild(e); grains.push(e);
        e.addEventListener("focus", function () { anneau.style.cssText = "left:" + e.style.left + ";top:" + e.style.top + ";width:" + e.style.width; });
      });
      grosse.classList.add("attend");
      var sj = document.createElement("script"); sj.src = "/fetes/jus.js"; sj.onload = function () { if (!calme.matches) try { jus = window.jusDeRaisin(q(".r-jus")); } catch (_) {} }; document.head.appendChild(sj);
      charge = Promise.all(["grains", "ombres", "rafle", "ombres-rafle", "cache", "gouttes"].map(image)).then(function (v) { vues = v; grains.forEach(function (_, i) { peins(i); }); peinsBois(); grosse.classList.remove("attend"); });
    }
    /* Un coup, un raisin, au même instant. La cloche garde son pas de trois secondes et croque d'elle-même ;
       qui touche un raisin donne le coup lui-même : personne n'est jamais en retard, et rien ne reste après le douzième. */
    var ORDRE = [9, 11, 10, 8, 7, 6, 5, 3, 4, 2, 1, 0], SERRE = 620;
    function coup(e) {
      clearTimeout(sonne); sonne = 0; if (!scene.open || manges >= 12) return;
      if (document.hidden) { sonne = setTimeout(coup, 500); return; } // la page est cachée : la cloche attend qu'on revienne
      e = e || file.shift() || grains[ORDRE.filter(function (i) { return !grains[i].disabled; })[0]];
      dernier = performance.now(); bong(); croque(e); cpt.textContent = DIT.coup(manges); dit.textContent = DIT.mange;
      if (manges < 12) sonne = setTimeout(coup, file.length ? SERRE : 3000);
    }
    function touche(e) {
      if (e.disabled || file.indexOf(e) >= 0) return;
      if (la() < minuit) { dit.textContent = DIT.tot; tremble(e); return; }
      var d = SERRE - (performance.now() - dernier); if (d <= 0) return coup(e);
      file.push(e); tremble(e); clearTimeout(sonne); sonne = setTimeout(coup, d); // deux coups ne se marchent pas dessus : celui-ci suit
    }
    function tremble(e) { if (!calme.matches) e.animate([{ rotate: "0deg" }, { rotate: "-7deg" }, { rotate: "5deg" }, { rotate: "-2deg" }, { rotate: "0deg" }], { duration: 420, easing: "ease-out" }); }
    function croque(e) {
      manges++; e.disabled = true;
      var r = e.getBoundingClientRect(), s = scene.getBoundingClientRect();
      if (!calme.matches) {
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
        e.style.zIndex = 40; e.animate([{ scale: "1 1", opacity: 1 }, { scale: "1.07 .93", opacity: 1, offset: .5 }, { scale: "1.12 1.08", opacity: 0 }], { duration: 110, easing: "cubic-bezier(.45,0,.7,.5)", fill: "forwards" });
        var gx = r.left + r.width / 2 - s.left, gy = r.top + r.height / 2 - s.top, T = Math.max(.75, Math.min(1.25, r.width / 110));
        if (!jus || !jus.gicle(gx, gy, r.width / 2)) { eclat(gx, gy, 34, 480 * T, null, 7.5 * T, 1.15, r.width * .34); eclat(gx, gy, 46, 700 * T, null, 2.3 * T, .8, r.width * .4); } // sans carte graphique : de grosses gouttes, et la bruine qui part devant
      }
      e.classList.add("mange"); eclaircit(grains.indexOf(e));
      if (manges === 12) attend(calme.matches ? 600 : 1000).then(bouquet);
      else if (document.activeElement === e || document.activeElement === document.body) grains.filter(function (g) { return !g.disabled; })[0].focus({ preventScroll: true });
    }

    /* La cloche : douze coups, un toutes les trois secondes, comme à la Puerta del Sol (plus vite si l'on croque plus vite). Elle sonne d'elle-même, sans rien demander.
       Les navigateurs gardent le son fermé tant qu'on n'a pas touché la page : le premier geste, n'importe où, l'ouvre pour de bon. */
    var A = window.AudioContext || window.webkitAudioContext, audio = null, sortie = null, fonte = null;
    // Le bronze est fondu d'avance, comme les raisins (maquettes/fetes/rendu/cloche.py) : modes d'une vraie cloche, choc du battant, pierre de la place
    function fond() {
      return fonte || (fonte = fetch("/fetes/cloche.mp3").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (o) {
        return new Promise(function (ok, non) { var p = audio.decodeAudioData(o, ok, non); if (p && p.catch) p.catch(non); });
      }).catch(function () { fonte = null; }));
    }
    function ouvreLeSon() {
      if (!A) return;
      if (!audio) audio = new A();
      if (audio.state !== "running") { var p = audio.resume(); if (p && p.catch) p.catch(function () {}); }
      return audio;
    }
    function geste() { if (!fini && minuit - la() < 24 * H) { if (ouvreLeSon()) fond(); } }
    ["pointerup", "touchend", "click", "keydown"].forEach(function (n) { addEventListener(n, geste, { capture: true, passive: true }); });
    var frappe = 0, avant1 = null; // le dernier coup : son numéro, et l'instant où il a été donné
    function bong() {
      onde.classList.remove("va"); void onde.offsetWidth; onde.classList.add("va");
      if (!ouvreLeSon()) return;
      var moi = ++frappe, t0 = performance.now();
      function joue(bronze) {
        if (!bronze || moi !== frappe || !scene.open) return;
        if (audio.state !== "running") { audio.addEventListener("statechange", function r() { audio && audio.removeEventListener("statechange", r); joue(bronze); }); return; }
        if (!sortie) { sortie = audio.createGain(); sortie.connect(audio.destination); }
        // Qui ouvre le son au milieu d'un coup entre dans la pièce pendant que la cloche résonne encore
        var u = (performance.now() - t0) / 1000, s = audio.createBufferSource(); var v = audio.createGain(); s.buffer = bronze; s.connect(v); v.connect(sortie);
        if (avant1) avant1.gain.setTargetAtTime(.32, audio.currentTime, .12); avant1 = v; // le battant étouffe un peu le coup d'avant
        s.start(0, u < .4 ? 0 : Math.min(u, 9));
      }
      fond().then(joue);
    }
    function silence() { // on sort : le son s'éloigne, il n'est pas coupé net
      frappe++; if (!sortie) return; var g = sortie; sortie = null;
      g.gain.setValueAtTime(1, audio.currentTime); g.gain.linearRampToValueAtTime(0, audio.currentTime + .9); setTimeout(function () { g.disconnect(); }, 1200);
    }
    function minuitSonne() { // la grappe se montre d'abord entière ; à minuit pile, le premier coup tombe à l'heure
      if (sonne || manges === 12) return; var d = Math.max(1100, minuit - la()), ici = passage;
      Promise.all([attend(d), Promise.race([charge.then(function () { return attend(450); }), attend(3000)])]).then(function () { if (ici === passage && !sonne) coup(); });
    }

    /* L'or : une gerbe, une seule fois */
    var poudre = [], tourneOr = 0, avantOr = 0;
    function eclat(x, y, n, v, feuille, t, vie, peau) {
      if (!tourneOr) { var k = Math.min(2, devicePixelRatio || 1); or.width = scene.clientWidth * k; or.height = scene.clientHeight * k; or.getContext("2d").setTransform(k, 0, 0, k, 0, 0); }
      for (var i = 0; i < n; i++) {
        var a = Math.random() * 6.283, f = v * (.25 + Math.pow(Math.random(), .6) * .95);
        poudre.push({ x: x + Math.cos(a) * (peau || 0), y: y + Math.sin(a) * (peau || 0), vx: Math.cos(a) * f, vy: Math.sin(a) * f - v * .25, t: t * (.4 + Math.random()), or: feuille, k: t < 3 ? 0 : [0, 1, 1, 2, 2, 3, 4][Math.floor(Math.random() * 7)], f: [1, 2, 3, 4, 5, 6, 7].map(function () { return .62 + Math.random() * .5; }), i: Math.random() * 6, v: vie * (.55 + Math.random() * .6), d: 0, r: Math.random() * 6, vr: (Math.random() - .5) * 16 });
      }
      if (!tourneOr) { avantOr = 0; tourneOr = requestAnimationFrame(vole); }
    }
    function vole(t) {
      var x = or.getContext("2d"), dt = Math.min(.04, (t - (avantOr || t)) / 1000); avantOr = t; x.clearRect(0, 0, or.width, or.height);
      poudre = poudre.filter(function (p) { p.d += dt; return p.d < p.v; });
      poudre.forEach(function (p) {
        var f = Math.exp(-dt * 1.5), q1 = 1 - p.d / p.v; p.vx *= f; p.vy = p.vy * f + (p.or ? 210 : 900) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        var a = Math.min(1, q1 * 2.2); x.save(); x.translate(p.x, p.y); x.globalAlpha = a;
        if (p.or) { // une feuille d'or froissée : sombre de profil, blanche quand elle prend la lumière
          var pli = Math.cos(p.r * 1.7 + p.i), l = Math.pow(Math.abs(Math.cos(p.r * 1.7 + p.i - .5)), 9), m = .35 + .65 * Math.abs(pli), g = x.createLinearGradient(-p.t, -p.t, p.t, p.t), c = function (k) { k = Math.max(0, Math.min(1, k)); return "rgb(" + [92 + 163 * k, 60 + 184 * k, 20 + 190 * k * k].map(Math.round) + ")"; };
          g.addColorStop(0, c(m * .62 + l)); g.addColorStop(.5, c(m * .42 + l * .7)); g.addColorStop(1, c(m * .22 + l * .3)); x.rotate(p.r * .6 + p.i); x.scale(1, .22 + .78 * Math.abs(pli)); x.fillStyle = g;
          x.beginPath(); p.f.forEach(function (d, i) { var u = i * .8976; x[i ? "lineTo" : "moveTo"](Math.cos(u) * p.t * d, Math.sin(u) * p.t * d); }); x.closePath(); x.fill();
        } else { // une goutte de jus : un rendu en volume, lui aussi (rendu/gouttes.py)
          if (vues && vues[5]) { var ang = Math.atan2(p.vy, p.vx), j = Math.round(-ang / (Math.PI / 8)), t = p.t * 3.8; x.rotate(ang + j * Math.PI / 8); x.drawImage(vues[5], (j + 32) % 16 * 64, p.k * 64, 64, 64, -t / 2, -t / 2, t, t); } // la direction la plus proche parmi seize : la lumière reste en haut
        }
        x.restore();
      });
      if (poudre.length) tourneOr = requestAnimationFrame(vole); else { tourneOr = 0; x.clearRect(0, 0, or.width, or.height); }
    }

    function motDeFin(vite) {
      q(".r-an").textContent = DIT.bonne + " " + an; q(".r-voeu").textContent = DIT.voeu;
      var autres = q(".r-autres"); autres.textContent = "";
      [["fr", "Bonne année " + an], ["es", "Feliz año " + an], ["en", "Happy New Year " + an]].forEach(function (x) { if (x[0] === L) return; var s = document.createElement("span"); s.lang = x[0]; s.textContent = x[1]; autres.appendChild(s); });
      corps.hidden = true; fin.hidden = false; fin.classList.toggle("vite", !!vite); fin.querySelector(".r-retour").focus({ preventScroll: true });
    }
    function bouquet() {
      fini = true; try { localStorage.setItem(CLE, "1"); } catch (_) {}
      var r = grosse.getBoundingClientRect(), s = scene.getBoundingClientRect();
      if (!calme.matches) eclat(r.left + r.width / 2 - s.left, r.top + r.height * .5 - s.top, innerWidth < 600 ? 170 : 280, Math.min(760, innerHeight * .8), 1, 4.2, 3.1);
      if (!calme.matches) q(".r-jus").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" }); // le mot se lit sans rien devant
      motDeFin(); b.replaceChild(vignette(), b.firstChild); affiche();
    }

    var direct = false, refus = 0;
    function affiche() {
      var c = compte(), reste = minuit - la();
      if (Date.now() > refus) mot.textContent = fini ? DIT.bonne + " " + an : c || DIT.minuit;
      b.classList.toggle("minuit", !c && !fini); b.setAttribute("aria-label", DIT.titre + ", " + mot.textContent);
      if (c) { if (direct === false) direct = true; if (reste < 6e4 && !vues && !grains.length) { prepare(); if (ouvreLeSon()) fond(); } }
      // Minuit approche pendant qu'on est là : la scène s'ouvre un souffle avant, et la cloche sonne à l'heure pile
      if (direct && reste < 1300 && !fini && !scene.open && !document.hidden && !racine.classList.contains("avec-carton")) { direct = null; if (reste > -6e5) ouvre(); }
    }
    function ouvre() {
      if (fini) motDeFin(true); else { prepare(); dit.textContent = DIT.mange; if (!manges) cpt.textContent = DIT.minuit; }
      scene.showModal();
      if (!fini) { minuitSonne(); grains.filter(function (g) { return !g.disabled; })[0].focus({ preventScroll: true }); }
    }
    affiche(); setInterval(affiche, 1000); if (minuit > la()) { setTimeout(affiche, Math.max(0, minuit - la() - 1250)); setTimeout(affiche, minuit - la() + 15); }
    document.addEventListener("visibilitychange", affiche);
    b.addEventListener("click", function () {
      if (fini || !compte()) return ouvre();
      // Avant l'heure, on regarde sans goûter
      refus = Date.now() + 2200; mot.textContent = DIT.ferme; b.setAttribute("aria-label", DIT.titre + ", " + DIT.ferme); setTimeout(affiche, 2250);
      if (!calme.matches) b.firstChild.animate([{ rotate: "0deg" }, { rotate: "-7deg" }, { rotate: "5deg" }, { rotate: "-3deg" }, { rotate: "0deg" }], { duration: 700, easing: "ease-in-out" });
    });
    // Sortie en cours de route : la cloche reprendra où l'on s'est arrêté
    scene.addEventListener("close", function () { clearTimeout(sonne); sonne = 0; file = []; passage++; silence(); b.focus({ preventScroll: true }); });
  }

  /* ================= 3. La guirlande d'anniversaire (6 janvier) ================= */
  // Un vrai rendu en volume (maquettes/fetes/rendu/guirlande.js) : un cordon de laine écrue et des pompons, fibre par fibre.
  // Elle pend sous le nom, au-dessus de la photo ; elle se mesure et ne passe jamais devant un texte, sinon elle ne se montre pas.
  function laGuirlande() {
    var DIT = {
      fr: "Une guirlande de pompons en laine : aujourd'hui, 6 janvier, c'est l'anniversaire d'Elisabeth.",
      es: "Una guirnalda de pompones de lana: hoy, 6 de enero, es el cumpleaños de Elisabeth.",
      en: "A garland of wool pompoms: today, 6 January, is Elisabeth's birthday."
    }[L];
    // Les images : [nom, largeur, hauteur] de la version légère (la version fine fait le double)
    var IM = { tel: ["guirlande-tel", 600, 128], large: ["guirlande", 1100, 160], gauche: ["guirlande-gauche", 500, 154], droite: ["guirlande-droite", 500, 155] };
    var TEXTES = ".nom,.sous,.heure,.monde .t,.monde .q,.bio,.suivre,.titre-mondes,.pied,.langues,.lumiere,.grappe,.vers-echarpe,.echarpe-murale";
    function piece(k) {
      var g = document.createElement("div"), i = document.createElement("img"), m = IM[k];
      g.className = "guirlande"; g.hidden = true; i.alt = ""; i.decoding = "async"; i.width = m[1]; if (m[2]) i.height = m[2];
      i.srcset = "/fetes/" + m[0] + "-p.webp " + m[1] + "w, /fetes/" + m[0] + ".webp " + 2 * m[1] + "w"; i.src = "/fetes/" + m[0] + "-p.webp";
      i.onload = function () { g.classList.add("la"); place(); }; g.appendChild(i); hall.appendChild(g); return { g: g, i: i };
    }
    var P = {}, o, W;
    function boite(n) { var r = n.getBoundingClientRect(); return r.width ? [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top] : null; }
    // Pour un texte, le cadre de ses lettres (un titre peut prendre toute la largeur, ses mots non)
    var LETTRES = ".nom,.sous,.heure,.t,.q,.bio,.suivre,.titre-mondes,.pied";
    function boites(sel) { var t = []; hall.querySelectorAll(sel).forEach(function (n) { var b = boite(n); if (b && n.matches(LETTRES)) { var r = document.createRange(); r.selectNodeContents(n); var c = r.getBoundingClientRect(); b = c.width ? [c.left - o.left, c.top - o.top, c.right - o.left, c.bottom - o.top] : null; } if (b) t.push(b); }); return t; }
    function rapport(k) { var i = P[k] && P[k].i; return i && i.naturalWidth ? i.naturalHeight / i.naturalWidth : (IM[k][2] / IM[k][1] || .37); }
    // Pose un morceau en x, y, largeur l ; il ne se montre que si aucun texte ne touche son cadre et qu'il reste dans le hall
    function pose(k, x, y, l, textes) {
      var h = l * rapport(k), ok = l >= (k === "tel" ? 300 : k === "large" ? 420 : 170) && x >= 0 && x + l <= W + .5 && !textes.some(function (b) { return b[2] > x && b[0] < x + l && b[3] > y && b[1] < y + h; });
      if (!ok) return false; if (!P[k]) P[k] = piece(k);
      P[k].g.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + l + "px;height:" + h + "px"; P[k].g.hidden = false; return true;
    }
    function place() {
      o = hall.getBoundingClientRect(); W = o.width;
      for (var k in P) P[k].g.hidden = true;
      var tel = racine.getAttribute("data-mode") === "tel", textes = boites(TEXTES), nom = (function () { var n = hall.querySelector(".marque .nom"); if (!n) return null; var r = document.createRange(); r.selectNodeContents(n); var b = r.getBoundingClientRect(); return b.width ? [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top] : null; })(), bas = 0, haut = Infinity, montre = false;
      boites(".marque .nom,.marque .sous,.marque .heure").forEach(function (b) { bas = Math.max(bas, b[3]); });
      boites(".coeur,.pince,.flocon.accroche").forEach(function (b) { haut = Math.min(haut, b[1]); });
      if (tel) montre = pose("tel", 0, bas + 4, W, textes);
      else if (nom) {
        // Deux ailes, de part et d'autre du nom, entre la lumière et les fils des langues
        var g0 = 0, d0 = W; boites(".lumiere").forEach(function (b) { if (b[2] < nom[0]) g0 = Math.max(g0, b[2] + 14); });
        boites("body>.langues,.hall>.langues").forEach(function (b) { if (b[0] > nom[2]) d0 = Math.min(d0, b[0] - 14); });
        var l = Math.min((nom[3] - nom[1]) * 8, nom[0] - 18 - g0, d0 - nom[2] - 18), y = Math.max(4, nom[1] - 22);
        montre = pose("gauche", nom[0] - 18 - l, y, l, textes) && pose("droite", nom[2] + 18, y, l, textes);
        if (!montre) { for (var j in P) P[j].g.hidden = true; var L2 = Math.min(1100, W - 48, (haut - 8 - bas - 4) / rapport("large")); montre = pose("large", (W - L2) / 2, bas + 4, L2, textes); }
      }
      cadre.hidden = !montre;
    }
    // La phrase, pour les lecteurs d'écran : une seule, quelle que soit la façon dont la guirlande est pendue
    var cadre = document.createElement("span"); cadre.className = "guirlande-dit"; cadre.setAttribute("role", "img"); cadre.setAttribute("aria-label", DIT); hall.appendChild(cadre);
    place(); addEventListener("resize", function () { setTimeout(place, 80); }); addEventListener("load", place);
    // L'heure et les mondes s'écrivent après coup : la guirlande suit
    var m = hall.querySelector(".marque"); if (m && window.ResizeObserver) new ResizeObserver(function () { place(); }).observe(m);
    setTimeout(place, 1200);
  }

  if (anniversaire) laGuirlande();
  if (raisins) lesRaisins();
  laSaison(); // toute l'année : la saison du moment
})();
