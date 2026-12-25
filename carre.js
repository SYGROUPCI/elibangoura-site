/* elibangoura.com · Le carré à tricoter : on tire la laine du doigt, un petit carré de jersey se fait maille après maille.
   Les mailles, les boucles et l'aiguille sont calculées en volume (maquettes/blender : maille.py, boucle.py) ; la couleur se pose ici.
   Rien ne part chez nous : l'image se fabrique dans le téléphone du visiteur, qui la garde ou l'envoie lui-même. */
(function () {
  "use strict";
  var zone = document.querySelector(".carre"), toile = zone && zone.querySelector("canvas"), x = toile && toile.getContext("2d");
  if (!x) return;
  var calme = matchMedia("(prefers-reduced-motion: reduce)"), COLS = 15, RANGS = 17, TOUT = COLS * RANGS, RH = 0.78, PAS = 8, PENTE = 6;
  var CREME = [240, 232, 217];
  var MOTIFS = [
    { nom: "coeur", c: [116, 58, 166], d: ["..##...##..", ".####.####.", "###########", "###########", "###########", ".#########.", ".#########.", "..#######..", "...#####...", "....###....", ".....#....."] },
    { nom: "flocon", c: [38, 70, 140], d: [".....#.....", "..#.###.#..", ".##..#..##.", "...#.#.#...", ".#..###..#.", "###########", ".#..###..#.", "...#.#.#...", ".##..#..##.", "..#.###.#..", ".....#....."] },
    { nom: "eli", c: [122, 26, 58], d: ["...........", "..#######..", "..#######..", "..##.......", "..##.......", "..######...", "..######...", "..##.......", "..##.......", "..#######..", "..#######.."] },
    { nom: "etoile", c: [30, 104, 84], d: [".....#.....", ".....#.....", "....###....", "....###....", "###########", ".#########.", "..#######..", "..#######..", ".####.####.", ".##.....##.", "##.......##"] },
    { nom: "vagues", c: [24, 96, 128], f: function (c, r) { return (r + [0, 0, 1, 2, 2, 1][c % 6]) % 4 === 0; } },
    { nom: "losanges", c: [176, 112, 34], f: function (c, r) { var a = Math.abs((c + 1) % 8 - 4), b = Math.abs((r + 4) % 8 - 4); return a + b === 4 || a + b === 0; } },
    { nom: "lune", c: [62, 40, 118], d: ["....###..#.", "..####.....", ".###.....#.", ".###...#...", "###...###..", "###....#...", "###........", ".###.....#.", ".####...##.", "..#######..", "....###...."] }
  ];
  function clair(m, c, r) { // r compté depuis le bas
    var h = RANGS - 1 - r;
    if (h === 1 || h === RANGS - 2) return c % 2 === 1;
    if (h < 3 || h > RANGS - 4) return false;
    if (m.f) return c > 0 && c < COLS - 1 && m.f(c, h);
    var l = m.d[h - 3]; return !!l && l.charAt(c - 2) === "#";
  }

  /* ---------- Les images ---------- */
  var IMG = {}, teints = {};
  function charge(nom, src) { return new Promise(function (ok, non) { var i = new Image(); i.onload = function () { IMG[nom] = i; ok(); }; i.onerror = non; i.src = src; }); }
  function teinte(nom, c, gain) { // la laine grise prend la couleur ; les reflets tirent vers le blanc, comme sur une vraie fibre
    var cle = nom + c; if (teints[cle]) return teints[cle];
    var i = IMG[nom], t = document.createElement("canvas"); t.width = i.naturalWidth; t.height = i.naturalHeight;
    var k = t.getContext("2d", { willReadFrequently: true }); k.drawImage(i, 0, 0); var d = k.getImageData(0, 0, t.width, t.height), p = d.data;
    for (var n = 0; n < p.length; n += 4) { if (!p[n + 3]) continue; var s = p[n] * gain, a = Math.min(1.5, s * 1.15), b = Math.max(0, s - 0.95) * 110; p[n] = c[0] * a + b; p[n + 1] = c[1] * a + b; p[n + 2] = c[2] * a + b; }
    k.putImageData(d, 0, 0); return teints[cle] = t;
  }
  function boule(c) {
    var cle = "boule" + c; if (teints[cle]) return teints[cle];
    var i = IMG.pelote, t = document.createElement("canvas"); t.width = i.naturalWidth; t.height = i.naturalHeight; var k = t.getContext("2d");
    k.drawImage(i, 0, 0); k.globalCompositeOperation = "color"; k.fillStyle = "rgb(" + c + ")"; k.fillRect(0, 0, t.width, t.height); k.globalCompositeOperation = "destination-in"; k.drawImage(i, 0, 0);
    return teints[cle] = t;
  }

  /* ---------- L'état ---------- */
  var numero = 0; try { numero = +localStorage.getItem("eb-carre") || 0; localStorage.setItem("eb-carre", (numero + 1) % MOTIFS.length); } catch (e) {}
  var motif = MOTIFS[numero % MOTIFS.length], cible = 0, fait = 0, fini = 0, balance = 0, vitesse = 0, tour = 0, image = 0, avant = 0, pret = false, L = 0, H = 0, D = 1;
  var compteur = zone.querySelector("[data-rang]"), jeu = zone.querySelector(".jeu"), apres = zone.querySelector(".apres"), envoyer = zone.querySelector("[data-envoyer]"), garder = zone.querySelector("[data-garder]");
  var lisse = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

  /* Une maille : c, r choisissent laquelle des seize ; (px, py) est le pied de la maille, st sa largeur */
  function maille(k, c, r, clr, px, py, st) {
    var a = teinte(IMG.mailleFin ? "mailleFin" : "maille", clr, 1 / 240), l = a.width / 4, h = a.height / 4;
    k.drawImage(a, (c % 4) * l, (r % 4) * h, l, h, px - 0.15 * st, py - 1.05 * st, 1.3 * st, 1.85 * st);
  }
  function lisiere(k, x0, y0, st, clr, sens) { // la chaînette du bord : les mêmes mailles, couchées
    k.save(); k.beginPath(); k.rect(x0 + 0.06 * st, y0 - 2 * st, (COLS - 0.12) * st, 4 * st); k.clip();
    for (var i = 0, n = Math.round(COLS / RH), p = COLS / n; i < n; i++) { k.save(); k.translate(x0 + (i + 0.35) * p * st, y0); k.rotate(Math.PI / 2); k.scale(0.74, p / RH); maille(k, i, i + (sens ? 2 : 0), clr, -0.5 * st, 0, st); k.restore(); }
    k.restore();
  }
  function pied(r, st) { return (RANGS - r) * RH * st; } // la place d'un rang dans le carré fini, depuis le haut
  function bord(k, x0, y0, st) { // le premier bord monté
    k.save(); k.beginPath(); k.rect(x0 + 0.06 * st, 0, (COLS - 0.12) * st, 1e4); k.clip();
    for (var a = 0, m = Math.round(COLS / RH), p = COLS / m; a < m; a++) { k.save(); k.translate(x0 + (a + 0.35) * p * st, y0 + pied(0, st) + 0.3 * st); k.rotate(Math.PI / 2); k.scale(0.74, p / RH); maille(k, a, a, motif.c, -0.5 * st, 0, st); k.restore(); }
    k.restore();
  }
  function point(k, x0, y, st, c, r) { // une maille sur son fond d'ombre ; y est le pied du rang
    maille(k, c, r, clair(motif, c, r) ? CREME : motif.c, x0 + c * st, y - 0.12 * st, st);
    k.globalCompositeOperation = "destination-over";
    k.fillStyle = "rgb(" + motif.c.map(function (v) { return Math.round(v * 0.32); }) + ")";
    k.fillRect(x0 + (c + (c ? 0 : 0.12)) * st, y - 0.15 * st, (c && c < COLS - 1 ? 1.03 : 0.88) * st, 0.95 * RH * st);
    k.globalCompositeOperation = "source-over";
  }
  function rangee(k, x0, y0, st, r) { for (var c = 0; c < COLS; c++) point(k, x0, y0 + pied(r, st), st, c, r); }
  /* Les rangs finis restent sur leur propre toile : à chaque image, on ne redessine que le rang en cours */
  var etoffe = document.createElement("canvas"), clef = "", rangs = 0;
  function tissu(k, x0, y0, st, n) {
    var rang = Math.min(RANGS, Math.floor(n / COLS + 1e-6)), i = n - rang * COLS, j = i * (COLS + PENTE) / COLS, sens = rang % 2 === 0, u = st * D, c, e = etoffe.getContext("2d"), cl = [u, motif.nom, !!IMG.mailleFin].join();
    function descend(c) { return lisse((j - (sens ? COLS - 1 - c : c)) / PENTE); }
    if (cl !== clef || rangs > rang) { clef = cl; rangs = 0; etoffe.width = Math.ceil((COLS + 1) * u); etoffe.height = Math.ceil((RANGS * RH + 3) * u); bord(e, u / 2, u, u); }
    for (; rangs < rang; rangs++) rangee(e, u / 2, u, u, rangs);
    var pente = balance / (RANGS * RH); k.save(); k.transform(1, 0, pente, 1, -pente * y0, 0);
    for (c = 0; c < COLS;) { // les colonnes de même hauteur se posent d'un seul morceau
      var s = descend(c), f = c + 1; while (f < COLS && descend(f) === s) f++;
      var g = c ? Math.round((c + 0.5) * u) : 0, d = f < COLS ? Math.round((f + 0.5) * u) : etoffe.width, y = y0 + (rang + s - RANGS) * RH * st - st;
      k.drawImage(etoffe, g, 0, d - g, etoffe.height, x0 - st / 2 + g / D, y, (d - g) / D, etoffe.height / D); c = f;
    }
    if (rang < RANGS) for (c = 0; c < COLS; c++) if (descend(c) > 0) point(k, x0, y0 + descend(c) * RH * st, st, c, rang);
    k.restore();
    return { rang: rang, i: i, ici: Math.max(0, Math.min(COLS - 1, j - PENTE / 2)), sens: sens, descend: descend };
  }
  function fil(k, P, e, c) { // un brin de laine le long d'une courbe
    var t = teinte("laine", c, 1.35 / 255), u = 0, U = t.width / 432, q = P(0);
    for (var n = 1, N = 70; n <= N; n++) {
      var w = P(n / N), dx = w[0] - q[0], dy = w[1] - q[1], l = Math.hypot(dx, dy); if (l < 0.01) continue;
      k.save(); k.translate(q[0], q[1]); k.rotate(Math.atan2(dy, dx)); k.drawImage(t, (u % 420) * U, 0, Math.max(1, l / e * U), t.height, -0.3, -8 * e, l + 0.9, 16 * e); k.restore(); u += l / e; q = w;
    }
  }
  /* L'ombre d'un dessin : le même, réduit et noirci, puis agrandi ; bien plus léger qu'un flou calculé à chaque image */
  var petit = document.createElement("canvas"), petites = {};
  function silhouette(src, w, h, toile2) { var k = toile2.getContext("2d"); toile2.width = w; toile2.height = h; k.imageSmoothingQuality = "high"; k.drawImage(src, 1, 1, w - 2, h - 2); k.globalCompositeOperation = "source-in"; k.fillStyle = "#06020a"; k.fillRect(0, 0, w, h); return toile2; }
  function aiguille(k, x1, y1, w, h, dy) { var a = IMG.aiguilleFin || IMG.aiguille, o = petites.a || (petites.a = silhouette(IMG.aiguille, 260, 18, document.createElement("canvas"))), g = k.globalAlpha; k.globalAlpha = g * 0.32; k.drawImage(o, x1 + 2, y1 + dy - 3, w, h + 6); k.drawImage(o, x1 + 1, y1 + dy * 0.45, w, h); k.globalAlpha = g; k.drawImage(a, x1, y1, w, h); }

  function courte(k, x1, y1, w, al, ah, dy) { // la même aiguille, raccourcie : la pointe d'un côté, la boule de l'autre
    var b = al * 0.12; k.save(); k.beginPath(); k.rect(x1, y1 - 20, w - b, ah + 60); k.clip(); aiguille(k, x1, y1, al, ah, dy); k.restore();
    k.save(); k.beginPath(); k.rect(x1 + w - b, y1 - 20, b * 1.2, ah + 60); k.clip(); aiguille(k, x1 + w - al, y1, al, ah, dy); k.restore();
  }

  var calque = document.createElement("canvas");
  function dessine() {
    if (!pret) return;
    var st = L / (L / H > 1 ? 25.4 : 20.6), S = 20.6 * st, ya = 5.9 * st, x0 = (S - COLS * st) / 2, sortie = fini ? lisse(fini) : 0, k = calque.getContext("2d"), hautT = ya + 0.42 * st, info;
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, L, H);
    // le tissu, sur son calque : il disparaît derrière l'aiguille
    k.setTransform(D, 0, 0, D, 0, 0); k.clearRect(0, 0, L, H);
    info = tissu(k, x0, hautT, st, Math.min(fait, TOUT));
    var fin = fait >= TOUT, actif = fin ? 0 : info.sens ? COLS - 1 - info.ici : info.ici, xa = x0 + (actif + 0.5) * st;
    if (!fin) { k.save(); k.globalCompositeOperation = "destination-out"; k.fillRect(0, 0, L, ya + 0.1 * st); k.restore(); }
    var al = 21.2 * st, ah = 1.4 * st, geste = calme.matches ? 0 : Math.sin(info.i * Math.PI * 2);
    // l'aiguille qui travaille, derrière
    if (sortie < 1) {
      x.save(); x.globalAlpha = 1 - sortie; x.translate((fin ? x0 + 0.5 * st : xa) - 0.45 * st + sortie * 6 * st, ya + (0.55 + geste * 0.16) * st - sortie * 5 * st); x.rotate(-0.5 + geste * 0.05);
      courte(x, -0.35 * st, -ah / 2, 9.4 * st, al, ah, 7); x.restore();
    }
    // la pelote et le fil qui court jusqu'à la maille
    var bx = 3.1 * st, by = 2.75 * st, br = 2.35 * st * (1 - 0.18 * fait / TOUT);
    if (sortie < 1) {
      x.save(); x.globalAlpha = 1 - sortie;
      var tendu = Math.min(1, Math.abs(vitesse) * 1.4), ex = fin ? x0 + 0.5 * st : xa, ey = ya - 0.35 * st, dx = bx + br * 0.72, dy = by + br * 0.5, creux = (2.0 - 1.5 * tendu) * st;
      var P = function (t) { var a = 1 - t; return [a * a * a * dx + 3 * a * a * t * (dx + (ex - dx) * 0.3) + 3 * a * t * t * (dx + (ex - dx) * 0.8) + t * t * t * ex, a * a * a * dy + 3 * a * a * t * (dy + creux * 0.7) + 3 * a * t * t * (ey - st + creux * 0.5) + t * t * t * ey]; };
      if (!fin) { x.save(); x.translate(2, 6); x.globalAlpha *= 0.4; x.strokeStyle = "#08030c"; x.lineWidth = 0.3 * st; x.lineCap = "round"; x.beginPath(); for (var n = 0; n <= 24; n++) { var q = P(n / 24); x.lineTo(q[0], q[1]); } x.stroke(); x.restore(); }
      if (!fin) fil(x, P, st / 13, motif.c);
      var o = x.createRadialGradient(bx + 5, by + 11, br * 0.5, bx + 5, by + 11, br * 1.3); o.addColorStop(0, "rgba(8,3,12,.6)"); o.addColorStop(1, "rgba(8,3,12,0)"); x.fillStyle = o; x.fillRect(bx - br * 1.6, by - br * 1.5, br * 3.4, br * 3.4);
      x.save(); x.translate(bx, by); x.rotate(tour); x.drawImage(boule(motif.c), -br, -br, 2 * br, 2 * br); x.restore();
      var j = x.createRadialGradient(bx - br * 0.3, by - br * 0.4, br * 0.1, bx, by, br); j.addColorStop(0, "rgba(255,255,255,.14)"); j.addColorStop(0.35, "rgba(20,4,31,0)"); j.addColorStop(0.75, "rgba(20,4,31,.42)"); j.addColorStop(0.97, "rgba(12,2,20,.74)"); j.addColorStop(1, "rgba(12,2,20,0)");
      x.fillStyle = j; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill(); x.restore();
    }
    // l'aiguille qui porte, ses boucles, puis le tissu devant leurs pieds
    var ax = (S - al) / 2 + 0.25 * st + sortie * L * 1.15;
    if (sortie < 1) aiguille(x, ax, ya - ah / 2, al, ah, 9);
    if (!fin) for (var c = 0; c < COLS; c++) {
      var s = info.descend(c), rc = s > 0.5 ? info.rang : info.rang - 1, b = teinte(IMG.bouclesFin ? "bouclesFin" : "boucles", rc >= 0 && clair(motif, c, rc) ? CREME : motif.c, 1 / 240), l = b.width / 4;
      x.drawImage(b, (c % 4) * l, 0, l, b.height * 0.62, x0 + c * st, ya - (0.85 + Math.sin(Math.PI * s) * 0.4) * st, st, 2.4 * 0.62 * st);
    }
    silhouette(calque, Math.round(L / 7), Math.round(H / 7), petit); x.save(); x.globalAlpha = 0.34; x.drawImage(petit, 4, 11, L, H); x.drawImage(petit, 1.5, 4, L, H); x.restore(); x.drawImage(calque, 0, 0, L, H);
    if (!fin && fait > 0) { var g = x.createLinearGradient(0, ya + 0.1 * st, 0, ya + 1.1 * st); g.addColorStop(0, "rgba(8,3,12,.5)"); g.addColorStop(1, "rgba(8,3,12,0)"); x.save(); x.beginPath(); x.rect(x0, ya + 0.1 * st, COLS * st, st); x.clip(); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(x0, ya + 0.3 * st, COLS * st, st); x.restore(); }
    if (fin) lisiere(x, x0, hautT + 0.1 * st, st, motif.c, 1);
  }

  /* ---------- Le mouvement ---------- */
  function rendu(t) {
    image = 0; var dt = Math.min(60, Math.max(8, avant ? t - avant : 16)), k = calme.matches ? 1 : 1 - Math.exp(-dt / 70), v = fait; avant = t;
    fait += (cible - fait) * k; if (Math.abs(cible - fait) < 0.01) fait = cible;
    v = (fait - v) / dt * 16; vitesse += (v - vitesse) * 0.25; tour -= v * 0.075; balance += (vitesse * 0.9 - balance) * 0.12; if (calme.matches) balance = vitesse = 0;
    if (fait >= TOUT && fini < 1) { fini = calme.matches ? 1 : Math.min(1, fini + dt / 1100); if (fini >= 1) termine(); }
    dessine(); ecrit();
    if (fait !== cible || Math.abs(balance) > 0.004 || Math.abs(vitesse) > 0.004 || (fait >= TOUT && fini < 1)) demande(); else avant = 0;
  }
  function demande() { if (!image) image = requestAnimationFrame(rendu); }
  var dit = -1;
  function ecrit() { var r = Math.min(RANGS, Math.floor(fait / COLS + 1e-6)); if (r === dit) return; dit = r; compteur.textContent = compteur.dataset.rang.replace("0", r).replace("17", RANGS); }
  function avance(n) { if (!pret) return; cible = Math.min(TOUT, cible + n); demande(); }
  function termine() { zone.classList.add("fini"); var tenait = jeu.contains(document.activeElement); jeu.hidden = true; apres.hidden = false; if (tenait) garder.focus({ preventScroll: true }); prepare(); }
  function recommence() {
    numero++; motif = MOTIFS[numero % MOTIFS.length]; try { localStorage.setItem("eb-carre", (numero + 1) % MOTIFS.length); } catch (e) {}
    for (var n in teints) if (n !== "laine") delete teints[n]; cible = fait = fini = balance = vitesse = 0; fichier = null; zone.classList.remove("fini"); apres.hidden = true; jeu.hidden = false; dessine(); ecrit(); jeu.querySelector("button").focus({ preventScroll: true });
  }

  /* ---------- Le doigt : on tire de côté, la page défile toujours de haut en bas ---------- */
  var tenu = null, px = 0, reste = 0;
  toile.addEventListener("pointerdown", function (e) { if (e.button || fait >= TOUT) return; tenu = e.pointerId; px = e.clientX; try { toile.setPointerCapture(tenu); } catch (_) {} zone.classList.add("tire"); });
  toile.addEventListener("pointermove", function (e) { if (e.pointerId !== tenu) return; reste += Math.abs(e.clientX - px); px = e.clientX; var n = reste / PAS; if (n > 0.02) { reste = 0; avance(n); } });
  function lache(e) { if (e.pointerId !== tenu) return; tenu = null; zone.classList.remove("tire"); if (e.type === "pointerup" && cible === Math.floor(cible)) avance(cible ? 0 : 1); cible = Math.min(TOUT, Math.ceil(cible - 0.05)); demande(); }
  toile.addEventListener("pointerup", lache); toile.addEventListener("pointercancel", lache);
  zone.querySelector("[data-un-rang]").addEventListener("click", function () { if (fait < TOUT) { cible = Math.min(TOUT, (Math.floor(cible / COLS + 1e-6) + 1) * COLS); demande(); } });
  zone.querySelector("[data-autre]").addEventListener("click", recommence);

  /* ---------- L'image à garder : 1080 × 1350, faite ici ---------- */
  var fichier = null;
  function photo() {
    var t = document.createElement("canvas"); t.width = 1080; t.height = 1350; var k = t.getContext("2d"), st = 60;
    var f = k.createLinearGradient(0, 0, 700, 1350); f.addColorStop(0, "#f3ebdd"); f.addColorStop(1, "#d8c8ac"); k.fillStyle = f; k.fillRect(0, 0, 1080, 1350);
    if (IMG.grain) { k.globalAlpha = 0.28; k.globalCompositeOperation = "soft-light"; k.fillStyle = k.createPattern(IMG.grain, "repeat"); k.fillRect(0, 0, 1080, 1350); k.globalAlpha = 1; k.globalCompositeOperation = "source-over"; }
    var c = document.createElement("canvas"); c.width = 1080; c.height = 1080; var q = c.getContext("2d"), x0 = (1080 - COLS * st) / 2, y0 = 130; bord(q, x0, y0, st); for (var r = 0; r < RANGS; r++) rangee(q, x0, y0, st, r); lisiere(q, x0, y0 + 0.1 * st, st, motif.c, 1);
    k.save(); k.translate(540, 585); k.rotate(-0.028); k.shadowColor = "rgba(58,34,14,.5)"; k.shadowBlur = 46; k.shadowOffsetX = 14; k.shadowOffsetY = 30; k.drawImage(c, -540, -540); k.shadowBlur = 8; k.shadowOffsetX = 3; k.shadowOffsetY = 6; k.drawImage(c, -540, -540); k.restore();
    k.textAlign = "center"; k.fillStyle = "#3a1c50"; k.font = "italic 62px 'Instrument Serif',Georgia,serif"; k.fillText(zone.dataset.legende, 540, 1196); k.fillStyle = "#6d5437"; k.font = "28px 'DM Mono',monospace"; k.fillText("elibangoura.com", 540, 1258);
    return t;
  }
  function prepare() { photo().toBlob(function (b) { if (!b) return; fichier = new File([b], "carre-elibangoura.png", { type: "image/png" }); envoyer.hidden = !(navigator.canShare && navigator.canShare({ files: [fichier] })); zone.dataset.image = "prete"; }, "image/png"); }
  garder.addEventListener("click", function () { if (!fichier) return; var u = URL.createObjectURL(fichier), a = document.createElement("a"); a.href = u; a.download = fichier.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); });
  envoyer.addEventListener("click", function () { if (fichier) navigator.share({ files: [fichier], text: zone.dataset.message + " https://elibangoura.com/sur-le-metier/" }).catch(function () {}); });

  /* ---------- La taille, et la netteté au zoom ---------- */
  var vv = window.visualViewport, fines = false, repos = 0;
  function taille() {
    var z = vv ? vv.scale : 1; L = toile.clientWidth; H = toile.clientHeight; if (!L) return;
    D = Math.min((window.devicePixelRatio || 1) * Math.max(1, z), Math.sqrt(6e6 / (L * H)));
    var w = Math.round(L * D), h = Math.round(H * D); if (toile.width !== w || toile.height !== h) { toile.width = calque.width = w; toile.height = calque.height = h; }
    if (pret && !fines && L / 25.4 * D > 90) { fines = true; Promise.all([charge("mailleFin", "/carre/maille-fin.webp"), charge("bouclesFin", "/carre/boucles-fin.webp"), charge("aiguilleFin", "/carre/aiguille-fin.webp")]).then(dessine, function () {}); }
    dessine();
  }
  function plusTard() { clearTimeout(repos); repos = setTimeout(taille, 120); }
  addEventListener("resize", plusTard); if (vv) vv.addEventListener("resize", plusTard);
  function commence() {
    zone.classList.add("prete");
    Promise.all([charge("maille", "/carre/maille.webp"), charge("boucles", "/carre/boucles.webp"), charge("aiguille", "/carre/aiguille.webp"), charge("laine", "/matieres/laine.webp"), charge("pelote", "/pelotes/metier-pelote.webp"), charge("grain", "/matieres/grain.webp").catch(function () {})])
      .then(function () { pret = true; taille(); ecrit(); zone.classList.add("la"); }, function () { zone.hidden = true; });
  }
  zone.hidden = false;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e, o) { if (e.some(function (a) { return a.isIntersecting; })) { o.disconnect(); commence(); } }, { rootMargin: "900px 0px" }).observe(zone); else commence();
  window.ebCarre = { avance: avance, photo: photo, dessine: dessine, etat: function () { return { fait: fait, tout: TOUT, motif: motif.nom, fini: fini, pret: pret }; } };
})();
