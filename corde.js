/* elibangoura.com · La corde à linge des pièces finies. Le glissement au doigt est celui du navigateur ; ici : les années, les flèches, la souris, le balancement, et la pièce qu'on décroche. */
(function () {
  "use strict";
  var bloc = document.querySelector(".corde"); if (!bloc) return;
  var piste = bloc.querySelector(".glisse"), places = [].slice.call(piste.querySelectorAll("li")), liens = places.map(function (p) { return p.querySelector(".pendu"); });
  var calme = matchMedia("(prefers-reduced-motion: reduce)"), ou = bloc.querySelector(".tourne .ou"), sur = ou.dataset.sur, boutons = [].slice.call(bloc.querySelectorAll(".tourne button")), annees = [].slice.call(bloc.querySelectorAll(".annees button"));
  var prevu = 0, dernier = 0;
  bloc.classList.add("vit");

  /* La photo détourée : on trouve le haut de la pièce, pour que la pince la tienne vraiment */
  function accroche(im) {
    try {
      var w = 48, h = Math.max(8, Math.round(48 * im.naturalHeight / im.naturalWidth)), t = document.createElement("canvas"), x, d, i, j, g = w, r = -1;
      t.width = w; t.height = h; x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); d = x.getImageData(0, 0, w, h).data;
      function plein(i, j) { return d[(j * w + i) * 4 + 3] > 120; }
      if (plein(1, 1) && plein(w - 2, 1) && plein(1, h - 2)) { im.classList.add("tirage"); return; }
      for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (plein(i, j)) { g = Math.min(g, i); r = Math.max(r, i); }
      if (r < 0) return;
      // le point le plus haut dans le tiers du milieu : c'est là que mord la pince
      var a = Math.round(g + (r - g) * .33), b = Math.round(g + (r - g) * .67), haut = h, ici = (g + r) / 2;
      for (j = 0; j < h && haut === h; j++) { var s = 0, n = 0; for (i = a; i <= b; i++) if (plein(i, j)) { s += i; n++; } if (n) { haut = j; ici = s / n; } }
      im.style.setProperty("--dx", ((.5 - (ici + .5) / w) * 100).toFixed(1) + "%"); im.style.setProperty("--dy", (-(haut + 1) / h * 100).toFixed(1) + "%");
    } catch (e) {}
  }
  liens.forEach(function (a) { var im = a.querySelector("img"); if (!im) return; if (im.complete && im.naturalWidth) accroche(im); else im.addEventListener("load", function () { accroche(im); }, { once: true }); });

  /* ---------- La corde et le poids des pièces ----------
     Chaque pince est un ressort (la corde plie), chaque pièce un pendule accroché dessous, avec son propre rythme. On ne calcule que ce qui se voit, et rien quand tout est au repos. */
  var fil = new Image(), prete = false, brins = [], corps = places.map(function (p, i) {
    var h = Math.sin(i * 12.9898) * 43758.5453; h -= Math.floor(h);
    return { p: p, y: 0, vy: 0, a: 0, va: 0, r: 0, vr: 0, bas: 5 * Math.sin(i * .9 + 1) + 5 * h, k: 34 + 22 * h, h: h, vu: false };
  }), HAUT = 72, tourne = 0, avantT = 0, elan = 0;
  function finesse() { var v = window.visualViewport; return Math.min(6, (window.devicePixelRatio || 1) * Math.max(1, v ? v.scale : 1)); }
  function hauteur(i) { return i < 0 || i >= corps.length ? -4 : corps[i].bas + corps[i].y; }
  // le morceau i va de la pince i à la suivante ; le tout premier et le tout dernier filent hors de l'écran
  function peint(i) {
    if (!prete) return;
    var b = brins[i + 1], l = pas(), marge = parseFloat(getComputedStyle(piste.firstElementChild).paddingLeft) || 20, w = i < 0 || i === corps.length - 1 ? marge + l / 2 : l, f = finesse(), c = b.x;
    if (b.w !== w || b.f !== f) { b.w = w; b.f = f; b.t.width = Math.ceil(w * f); b.t.height = Math.ceil(HAUT * f); b.t.style.width = w + "px"; b.t.style.left = i < 0 ? -marge + "px" : l / 2 + "px"; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, b.t.width, b.t.height); c.imageSmoothingQuality = "high";
    var T = 205, E = T * fil.naturalHeight / fil.naturalWidth, ech = fil.naturalWidth / T, y0 = hauteur(i), y1 = hauteur(i + 1), mou = 3 + 3 * (i < 0 ? .5 : corps[i].h), n = Math.ceil(w / 7), dep = i < 0 ? T * 40 - marge - l / 2 : i * l, base = 44 + l * .045 - 14;
    if (i < 0) dep = ((-w) % T + T) % T;
    function y(t) { return y0 + (y1 - y0) * t + mou * 4 * t * (1 - t); }
    for (var k = 0; k < n; k++) {
      var a = k * w / n, z = (k + 1) * w / n, ya = y(k / n), p = (y((k + 1) / n) - ya) / (z - a), s = (dep + a) % T, long = z - a + .7;
      c.setTransform(f, p * f, 0, f, a * f, (base + ya - E / 2) * f);
      var un = Math.min(long, T - s); c.drawImage(fil, s * ech, 0, un * ech, fil.naturalHeight, 0, 0, un, E);
      if (un < long) c.drawImage(fil, 0, 0, (long - un) * ech, fil.naturalHeight, un, 0, long - un, E);
    }
  }
  function pose1(b) { var s = b.p.style; s.setProperty("--y", (b.bas + b.y).toFixed(2)); s.setProperty("--v", b.a.toFixed(2)); s.setProperty("--r", b.r.toFixed(2)); }
  function visibles() { var l = pas(), a = piste.scrollLeft, z = a + piste.clientWidth; corps.forEach(function (b, i) { var x = (i + .5) * l; b.vu = x > a - l && x < z + l * 1.5; }); }
  function image(t) {
    var dt = Math.min(.034, (t - avantT) / 1000 || .016), vif = false; avantT = t;
    for (var m = 0; m < 2; m++) corps.forEach(function (b, i) {
      if (!b.vu) { b.y = b.vy = b.a = b.va = b.r = b.vr = 0; return; }
      var h = dt / 2, g = i ? corps[i - 1].y : 0, d = i < corps.length - 1 ? corps[i + 1].y : 0;
      b.va += (-b.k * b.a - 1.9 * b.va) * h; b.a = Math.max(-15, Math.min(15, b.a + b.va * h));
      b.vr += (-(b.k * .5) * b.r - 1.6 * b.vr + b.va * .5) * h; b.r = Math.max(-22, Math.min(22, b.r + b.vr * h));
      b.vy += (-150 * b.y + 60 * (g + d - 2 * b.y) - 5 * b.vy) * h; b.y = Math.max(-12, Math.min(16, b.y + b.vy * h)); // les voisines se tirent l'une l'autre par la corde
    });
    corps.forEach(function (b) { if (b.vu) { if (Math.abs(b.a) + Math.abs(b.va) * .2 + Math.abs(b.y) + Math.abs(b.vy) * .1 + Math.abs(b.r) * .5 > .12) vif = true; pose1(b); } });
    for (var i = -1; i < corps.length; i++) if ((corps[i] && corps[i].vu) || (corps[i + 1] && corps[i + 1].vu)) peint(i);
    if (vif) tourne = requestAnimationFrame(image); else { tourne = 0; bloc.classList.remove("bouge"); }
  }
  function anime() { visibles(); if (!tourne) { avantT = performance.now(); bloc.classList.add("bouge"); tourne = requestAnimationFrame(image); } }
  // la corde qu'on tire : c'est le changement de vitesse qui balance les pièces
  function secoue(dx) { var d = Math.max(-60, Math.min(60, dx - elan)); elan = dx; visibles(); if (!calme.matches) corps.forEach(function (b) { if (b.vu) { b.va += d * (1.1 + b.h * .7); b.vy += Math.abs(d) * .35; } }); anime(); }
  function pousse(i, vy, va) { if (calme.matches || !corps[i]) return; corps[i].vy += vy; corps[i].va += va; anime(); }
  fil.onload = function () {
    for (var i = -1; i < corps.length; i++) { var t = document.createElement("canvas"); t.className = "brin"; t.setAttribute("aria-hidden", "true"); t.width = t.height = 1; t.style.height = HAUT + "px"; places[Math.max(0, i)].insertBefore(t, places[Math.max(0, i)].firstChild); brins.push({ t: t, x: t.getContext("2d") }); }
    prete = true; bloc.classList.add("vraie"); anime();
  };
  fil.src = "/corde/droit.webp"; corps.forEach(pose1);
  function net() { if (finesse() > 3.6 && !/-fin/.test(fil.src)) { var g = new Image(); g.onload = function () { fil = g; anime(); }; g.src = "/corde/droit-fin.webp"; } anime(); }
  addEventListener("resize", net); if (window.visualViewport) visualViewport.addEventListener("resize", net); net();
  liens.forEach(function (a, i) { a.addEventListener("pointerdown", function () { pousse(i, 70, i % 2 ? 14 : -14); }); });
  if (window.IntersectionObserver) { // un souffle d'air quand la corde arrive à l'écran
    var vent = new IntersectionObserver(function (v) { if (!v[0].isIntersecting) return; vent.disconnect(); visibles(); corps.forEach(function (b, i) { if (b.vu) setTimeout(function () { pousse(i, 12, 26 + b.h * 14); }, 110 * (i % 9)); }); }, { threshold: .35 });
    vent.observe(piste);
  }

  function pas() { return places[0].offsetWidth || 1; }
  function ici() { return piste.scrollLeft >= piste.scrollWidth - piste.clientWidth - 2 ? places.length - 1 : Math.max(0, Math.min(places.length - 1, Math.round(piste.scrollLeft / pas()))); }
  function vues() { return Math.max(1, Math.floor((piste.clientWidth - 20) / pas())); }
  function pose() {
    prevu = 0; var n = places.length, long = piste.scrollWidth - piste.clientWidth, v = vues(), x = piste.scrollLeft, d = Math.min(n - v, Math.max(0, Math.round(x / pas()))), fin = x >= long - 2;
    if (fin) d = n - v; if (d < 0) d = 0;
    bloc.classList.toggle("court", long < 4);
    ou.textContent = (v > 1 ? (d + 1) + " – " + Math.min(n, d + v) : d + 1) + " " + sur + " " + n;
    boutons[0].disabled = x < 3; boutons[1].disabled = fin;
    // l'année soulignée est celle de la première pièce visible ; au bout de la corde, la dernière
    var an = places[fin && long > 4 && x > 3 ? n - 1 : d].dataset.an;
    annees.forEach(function (b) { if (b.dataset.an === an) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    secoue(x - dernier); dernier = x;
  }
  function demande() { if (!prevu) prevu = requestAnimationFrame(pose); }
  function va(x) { piste.scrollTo({ left: x, behavior: calme.matches ? "auto" : "smooth" }); }
  piste.addEventListener("scroll", demande, { passive: true }); addEventListener("resize", demande);
  boutons.forEach(function (b) { b.addEventListener("click", function () { va((Math.round(piste.scrollLeft / pas()) + +b.dataset.pas * vues()) * pas()); }); });
  annees.forEach(function (b) { b.addEventListener("click", function () { var p = places.filter(function (p) { return p.dataset.an === b.dataset.an; })[0]; if (p) va(places.indexOf(p) * pas()); }); });

  /* À la souris, on tire la corde comme avec le doigt */
  var debut = null, tire = false;
  piste.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && !e.button) { debut = { x: e.clientX, s: piste.scrollLeft }; tire = false; } });
  addEventListener("pointermove", function (e) { if (!debut) return; var d = e.clientX - debut.x; if (!tire && Math.abs(d) < 6) return; tire = true; piste.classList.add("tenue"); piste.scrollLeft = debut.s - d; });
  addEventListener("pointerup", function () { if (!debut) return; debut = null; setTimeout(function () { tire = false; piste.classList.remove("tenue"); }, 0); });
  piste.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* Décrocher une pièce */
  var dlg = document.querySelector(".decroche"), photos = dlg.querySelector(".photos"), points = dlg.querySelector(".points"), qui = 0;
  function montre(i) {
    finVol(); qui = i; var a = liens[i], l = a.dataset.photos ? a.dataset.photos.split(",") : [];
    photos.textContent = ""; points.textContent = ""; photos.classList.toggle("haute", a.dataset.haute === "1"); photos.hidden = !l.length;
    l.forEach(function (u, k) { var im = new Image(); im.src = u; im.alt = k ? "" : a.dataset.titre; im.draggable = false; photos.appendChild(im); if (l.length > 1) { var p = document.createElement("i"); if (!k) p.className = "ici"; points.appendChild(p); } });
    photos.scrollLeft = 0; photos.tabIndex = l.length > 1 ? 0 : -1;
    dlg.querySelector("h3").textContent = a.dataset.titre; dlg.querySelector(".sous").textContent = a.dataset.sous; dlg.querySelector(".texte").textContent = a.dataset.texte;
    dlg.querySelector(".sous").hidden = !a.dataset.sous; dlg.querySelector(".texte").hidden = !a.dataset.texte;
    dlg.querySelector(".tourne .ou").textContent = (i + 1) + " " + sur + " " + liens.length; dlg.scrollTop = 0;
    var b = dlg.querySelectorAll(".tourne button"); b[0].disabled = i === 0; b[1].disabled = i === liens.length - 1;
  }
  // la place exacte de l'image dans son cadre (object-fit: contain)
  function cadre(im) {
    var r = im.getBoundingClientRect(), s = getComputedStyle(im), g = parseFloat(s.paddingLeft) || 0, w = r.width - 2 * g, h = r.height, q = im.naturalWidth / im.naturalHeight || 1, l = Math.min(w, h * q);
    return { x: r.left + r.width / 2 - l / 2, y: r.top + r.height / 2 - l / q / 2, w: l, h: l / q };
  }
  function ramene() { var p = places[qui], x = qui * pas(); if (x < piste.scrollLeft - 4 || x + pas() > piste.scrollLeft + piste.clientWidth + 4) { piste.scrollLeft = x; dernier = piste.scrollLeft; elan = 0; } }
  var vol = null;
  function finVol() { if (!vol) return; vol.v.onfinish = null; vol.v.cancel(); vol.im.remove(); vol.li.classList.remove("absente"); dlg.classList.remove("vole", "part"); vol = null; }
  // la pièce quitte sa pince et vient vers nous (aller), puis retourne s'y suspendre (retour)
  function vole(aller, fin) {
    finVol(); var li = places[qui], petite = li.querySelector(".balance img"), grande = photos.firstElementChild;
    if (calme.matches || !petite || !grande || !petite.naturalWidth || !dlg.animate) { if (fin) fin(); return; }
    corps[qui].a = corps[qui].va = corps[qui].r = corps[qui].vr = 0; pose1(corps[qui]);
    function part() {
      if (!dlg.open) return;
      var a = petite.getBoundingClientRect(), b = cadre(grande), im = new Image(); if (!b.w || !a.width) { if (fin) fin(); return; }
      if (petite.classList.contains("tirage")) a = { left: a.left + 6, top: a.top + 6, width: a.width - 12 };
      im.src = grande.src; im.alt = ""; im.className = "envol"; im.style.cssText = "left:" + b.x + "px;top:" + b.y + "px;width:" + b.w + "px;height:" + b.h + "px"; dlg.appendChild(im);
      li.classList.add("absente"); dlg.classList.add("vole"); if (!aller) dlg.classList.add("part");
      var e = a.width / b.w, bas = "translate(" + (a.left - b.x) + "px," + (a.top - b.y) + "px) scale(" + e + ")", mi = "translate(" + (a.left - b.x) * .45 + "px," + ((a.top - b.y) * .45 - 26) + "px) rotate(" + (qui % 2 ? 4 : -4) + "deg) scale(" + (e + (1 - e) * .55) + ")", K = [{ transform: bas }, { transform: mi }, { transform: "none" }];
      if (!aller) K.reverse();
      var v = im.animate(K, { duration: aller ? 520 : 400, easing: "cubic-bezier(.3,.6,.2,1)", fill: "both" }); vol = { v: v, im: im, li: li };
      if (aller) pousse(qui, -90, 0);
      v.onfinish = function () { finVol(); if (!aller) pousse(qui, 95, 30); if (fin) fin(); };
    }
    if (grande.complete && grande.naturalWidth) part(); else if (grande.decode) grande.decode().then(part, function () { if (fin) fin(); }); else part();
  }
  function raccroche() {
    if (!dlg.open || dlg.classList.contains("part")) return;
    ramene(); var k = Math.round(photos.scrollLeft / (photos.clientWidth || 1)); if (k) photos.scrollLeft = 0;
    vole(false, function () { if (dlg.open) dlg.close(); });
  }
  photos.addEventListener("scroll", function () { var k = Math.round(photos.scrollLeft / (photos.clientWidth || 1)); [].forEach.call(points.children, function (p, i) { p.className = i === k ? "ici" : ""; }); }, { passive: true });
  if (dlg.showModal) {
    liens.forEach(function (a, i) { a.addEventListener("click", function (e) {
      if (tire) { e.preventDefault(); return; } if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault(); montre(i); dlg.showModal(); vole(true);
    }); });
    [].forEach.call(dlg.querySelectorAll(".tourne button"), function (b) { b.addEventListener("click", function () { montre(Math.max(0, Math.min(liens.length - 1, qui + +b.dataset.pas))); }); });
    dlg.querySelector(".ferme").addEventListener("click", raccroche);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); raccroche(); });
    dlg.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, n = qui + d; if (!d || e.target === photos || n < 0 || n >= liens.length) return; e.preventDefault(); montre(n); });
    // en refermant, la corde montre la pièce qu'on vient de regarder
    dlg.addEventListener("close", function () { ramene(); liens[qui].focus({ preventScroll: true }); });
  }
  pose();
})();
