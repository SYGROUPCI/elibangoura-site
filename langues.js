/* elibangoura.com · Le fil des langues : une pelote posée sur un brin de laine.
   On la fait glisser (ou on touche une langue) : elle roule, file au cœur de la page en déroulant son fil, et la page change.
   Sans ce script, ou avec « réduire les animations », ce sont trois liens ordinaires. */
(function () {
  "use strict";
  var racine = document.documentElement, calme = matchMedia("(prefers-reduced-motion: reduce)");
  var NS = "http://www.w3.org/2000/svg", BRINS = ["ombre", "duvet", "ame", "torsade", "reflet"], CLE = "eb-fil";
  var occupe = false, voile = null;
  function doux(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function laine(svg) { return BRINS.map(function (b) { var p = document.createElementNS(NS, "path"); p.setAttribute("class", "brin-" + b); svg.appendChild(p); return p; }); }
  function anime(ms, pas, fin) {
    var t0 = 0;
    requestAnimationFrame(function f(t) { t0 = t0 || t; var x = Math.min(1, (t - t0) / ms); pas(x); if (x < 1) requestAnimationFrame(f); else if (fin) fin(); });
  }

  /* ---------- Le petit fil et sa pelote ---------- */
  function fil(nav) {
    var liens = [].slice.call(nav.querySelectorAll("a")), pelote = nav.querySelector(".pelote"), brins = laine(nav.querySelector(".brin"));
    var ici = liens.findIndex(function (a) { return a.hasAttribute("aria-current"); }), k = ici, debout = false, P = 46;
    nav.classList.add("vivant");
    // La vraie laine (laine.js) prend la place du tracé dès qu'elle est prête
    var dessin = nav.querySelector(".brin"), bord = null, laineFine = window.ebLaine && window.ebLaine(dessin, function () { return bord; }, function () {
      var p = window.ebLaine.points(brins[0], 44);
      return [{ p: p, e: 0.62, c: window.ebLaine.couleur(getComputedStyle(nav).getPropertyValue("--fil")), o: 1, k: 0 }];
    });
    var o = { nav: nav, pelote: pelote, ici: ici };
    // Le brin ploie sous la pelote : posé à plat sur téléphone, pendu au bord de l'écran sur ordinateur
    function dessine() {
      debout = getComputedStyle(nav).flexDirection === "column";
      P = (debout ? liens[0].offsetHeight : liens[0].offsetWidth) || P;
      var L = P * 3, m = (k + 0.5) * P, d;
      if (debout) { var h = nav.offsetTop + 4; d = "M42," + (-h) + " Q40," + (m / 2 - h / 2) + " 39," + m + " Q40," + (m + 26) + " 43," + (L + 6) + " q3,8 -2,13"; }
      else d = "M-4,36 Q" + m / 2 + ",41 " + m + ",41 Q" + (m + L) / 2 + ",41 " + (L + 4) + ",36";
      brins.forEach(function (b) { b.setAttribute("d", d); });
      bord = debout ? [20, -nav.offsetTop - 12, 44, L + nav.offsetTop + 40] : [-14, 22, L + 28, 36];
      if (laineFine) laineFine.dessine();
      nav.style.setProperty("--k", k.toFixed(4));
      nav.style.setProperty("--tour", (k * P / 17 * 57.3).toFixed(1) + "deg");
      var pres = Math.round(k); liens.forEach(function (a, i) { a.classList.toggle("dessus-laine", i === pres && Math.abs(k - i) < 0.32); });
    }
    o.dessine = dessine;
    o.va = function (n, fin) {
      var de = k, ms = 140 + Math.abs(n - de) * 170;
      anime(ms, function (x) { k = de + (n - de) * doux(x); dessine(); }, fin);
    };
    o.revient = function () { k = ici; pelote.style.opacity = ""; nav.classList.remove("tient"); dessine(); };

    /* Le glissement : la pelote suit le doigt, la langue la plus proche l'attrape */
    var debut = null, glisse = false, dernier = ici;
    nav.addEventListener("pointerdown", function (e) {
      if (occupe || calme.matches || e.button > 0) return;
      var r0 = liens[0].getBoundingClientRect(), r2 = liens[2].getBoundingClientRect(); // l'écart vu à l'écran (le fil est agrandi sur très grand écran)
      debut = { c: debout ? e.clientY : e.clientX, k: k, pas: ((debout ? r2.top - r0.top : r2.left - r0.left) / 2) || P }; glisse = false; dernier = Math.round(k);
    });
    nav.addEventListener("pointermove", function (e) {
      if (!debut) return;
      var d = (debout ? e.clientY : e.clientX) - debut.c;
      if (!glisse && Math.abs(d) < 6) return;
      if (!glisse) { glisse = true; nav.classList.add("tient"); try { nav.setPointerCapture(e.pointerId); } catch (_) {} }
      k = Math.max(-0.18, Math.min(liens.length - 0.82, debut.k + d / debut.pas)); dessine();
      var n = Math.max(0, Math.min(2, Math.round(k)));
      if (n !== dernier) { dernier = n; prepare(liens[n]); if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {} }
    });
    function lache() {
      if (!debut) return; debut = null;
      if (!glisse) return;
      nav.classList.remove("tient");
      var n = Math.max(0, Math.min(2, Math.round(k)));
      if (n === ici) o.va(ici); else part(o, liens[n], n);
      setTimeout(function () { glisse = false; }, 0); // le clic qui suit un glissement ne compte pas
    }
    nav.addEventListener("pointerup", lache);
    nav.addEventListener("pointercancel", function () { if (debut) { debut = null; glisse = false; nav.classList.remove("tient"); o.va(ici); } });
    nav.addEventListener("dragstart", function (e) { e.preventDefault(); });
    liens.forEach(function (a, n) {
      a.addEventListener("pointerenter", function () { prepare(a); });
      a.addEventListener("click", function (e) {
        if (glisse || occupe) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (n === ici) { e.preventDefault(); return; }
        if (calme.matches) return;
        e.preventDefault(); part(o, a, n);
      });
    });
    dessine();
    return o;
  }
  // La page d'arrivée se charge pendant que la pelote roule
  function prepare(a) {
    if (a.hasAttribute("aria-current") || a.dataset.pret) return; a.dataset.pret = "1";
    var l = document.createElement("link"); l.rel = "prefetch"; l.href = a.href; document.head.appendChild(l);
  }

  /* ---------- Le grand fil, jusqu'au cœur de la page ---------- */
  function centre(e) { var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function visible(e) { if (!e || !e.offsetParent && getComputedStyle(e).position !== "fixed") return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40; }
  // Le cœur : le sceau du carton, la photo du hall ; dans un monde, le milieu de l'écran
  function coeur() {
    var c = document.querySelector(".seuil-carton:not([hidden]) .sceau"), p = document.querySelector(".pola");
    var e = visible(c) ? c : visible(p) ? p : null;
    return { e: e, p: e ? centre(e) : [innerWidth / 2, innerHeight * 0.46] };
  }
  function grandFil(a, b, langue) {
    voile = document.createElement("div"); voile.className = "fil-voyage"; voile.setAttribute("aria-hidden", "true"); voile.setAttribute("data-l", langue);
    var svg = document.createElementNS(NS, "svg"); voile.appendChild(svg);
    var boule = document.createElement("span"); boule.className = "pelote"; voile.appendChild(boule); document.body.appendChild(voile);
    // Une grande boucle, comme un fil qu'on lance : plus ample quand il y a de la place
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ampleur = Math.min(150, l * 0.42), nx = -dy / l * ampleur, ny = dx / l * ampleur;
    var d = "M" + a + " C" + [a[0] + dx * 0.25 + nx, a[1] + dy * 0.25 + ny, a[0] + dx * 0.62 - nx, a[1] + dy * 0.62 - ny, b[0], b[1]].join(" ");
    // Le tracé est mesuré une fois, puis on n'en dessine que le bout déjà déroulé : léger, même sur un vieux téléphone
    var t = document.createElementNS(NS, "path"); t.setAttribute("d", d);
    var L = t.getTotalLength(), N = 48, pts = [];
    for (var i = 0; i <= N; i++) { var q = t.getPointAtLength(L * i / N); pts.push([q.x, q.y]); }
    var brins = laine(svg), fait = [], vraie = window.ebLaine && window.ebLaine(svg, function () { return [0, 0, innerWidth, innerHeight]; }, function () {
      return [{ p: fait, e: 0.62, c: window.ebLaine.couleur(getComputedStyle(voile).getPropertyValue("--fil")), o: 1, k: 0 }];
    });
    if (vraie) voile.finit = vraie.finit;
    return function (x, taille) { // x : où en est la pelote, de l'interrupteur (0) au cœur (1)
      var f = Math.max(0, Math.min(1, x)) * N, i = Math.min(N - 1, Math.floor(f)), r = f - i;
      var bout = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r];
      fait = pts.slice(0, i + 1).concat([bout]);
      var trace = "M" + fait.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join("L");
      brins.forEach(function (b) { b.setAttribute("d", trace); });
      if (vraie) vraie.dessine();
      boule.style.transform = "translate(" + (bout[0] - 17).toFixed(1) + "px," + (bout[1] - 17).toFixed(1) + "px) scale(" + taille.toFixed(3) + ") rotate(" + (L * x / 17 * 57.3).toFixed(0) + "deg)";
    };
  }
  function part(o, lien, n) {
    occupe = true; prepare(lien);
    // Quoi qu'il arrive au dessin (téléphone très lent, onglet en veille), la langue change
    var parti = false, sur = setTimeout(quitte, 1900);
    function quitte() { if (parti) return; parti = true; clearTimeout(sur); location.href = lien.href; }
    var c = coeur(), code = lien.getAttribute("hreflang");
    o.nav.setAttribute("data-l", code);
    o.va(n, function () {
      var pose = grandFil(centre(o.pelote), c.p, code); pose(0, 1); o.pelote.style.opacity = 0;
      try { sessionStorage.setItem(CLE, JSON.stringify({ l: code, t: Date.now() })); } catch (_) {}
      anime(560, function (x) { var e = doux(x); pose(e, 1 - e * 0.45); if (x > 0.8) racine.classList.add("change-langue"); }, quitte);
    });
  }
  // On arrive : le fil est encore tendu depuis le cœur, il se rembobine jusqu'à sa nouvelle place
  function arrive(fils) {
    var s = null; try { s = JSON.parse(sessionStorage.getItem(CLE)); sessionStorage.removeItem(CLE); } catch (_) {}
    if (!s || s.l !== racine.lang || Date.now() - s.t > 8000 || calme.matches) return;
    var o = fils.filter(function (f) { return visible(f.pelote); }).pop(); // sur le carton d'entrée, c'est le sien qui est devant
    if (!o) return;
    var pose = grandFil(centre(o.pelote), coeur().p, s.l); pose(1, 0.55); o.pelote.style.opacity = 0;
    anime(620, function (x) { var e = doux(x); pose(1 - e, 0.55 + e * 0.45); }, function () { o.pelote.style.opacity = ""; range(); });
  }
  function range() { if (voile) { if (voile.finit) voile.finit(); voile.remove(); voile = null; } }

  var fils = [].map.call(document.querySelectorAll(".langues"), fil);
  function tous() { fils.forEach(function (f) { f.dessine(); }); }
  addEventListener("resize", tous); if (document.fonts && document.fonts.ready) document.fonts.ready.then(tous);
  addEventListener("pageshow", function (e) { if (e.persisted) { occupe = false; racine.classList.remove("change-langue"); range(); fils.forEach(function (f) { f.nav.setAttribute("data-l", racine.lang); f.revient(); }); } });
  new MutationObserver(tous).observe(racine, { attributes: true, attributeFilter: ["data-theme"] });
  // Le hall place d'abord sa photo : on attend qu'il soit prêt
  requestAnimationFrame(function () { requestAnimationFrame(function () { tous(); arrive(fils); }); });
})();
