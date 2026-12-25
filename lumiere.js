/* elibangoura.com · La lumière du site (24/12/2026). Chargé dans le <head> sans « defer » : la bonne lumière est là dès le premier dessin.
   Une petite horloge de laiton donne l'heure de Logroño ; son ciel tourne entre le soleil et la lune.
   Deux choix : la lumière de Logroño, ou l'inverse. L'inverse tient jusqu'à ce que Logroño l'ait rejoint. Dans le hall, la chaînette de la lampe fait le même geste (lampe.js). */
(function () {
  "use strict";
  var racine = document.documentElement, CLE = "eb-lumiere", calme = matchMedia("(prefers-reduced-motion: reduce)");
  // Lever et coucher du soleil à Logroño, mois par mois (la même table que vie.js)
  var SOLEIL = [[8.8, 18.1], [8.4, 18.75], [7.9, 19.6], [8.0, 20.85], [7.35, 21.35], [7.0, 21.75], [7.25, 21.7], [7.75, 21.15], [8.25, 20.35], [8.5, 19.2], [8.3, 18.0], [8.75, 17.85]];
  var MOTS = {
    fr: { heure: function (h, m) { return h + " h " + m + " à Logroño"; }, jour: "il fait jour", nuit: "il fait nuit", versjour: "voir le jour", versnuit: "voir la nuit", retour: "revenir à l'heure de Logroño", court: "heure de Logroño" },
    es: { heure: function (h, m) { return h + ":" + m + " en Logroño"; }, jour: "es de día", nuit: "es de noche", versjour: "ver el día", versnuit: "ver la noche", retour: "volver a la hora de Logroño", court: "hora de Logroño" },
    en: { heure: function (h, m) { return h + ":" + m + " in Logroño"; }, jour: "it's daytime", nuit: "it's night", versjour: "see the day", versnuit: "see the night", retour: "back to Logroño time", court: "Logroño time" }
  };
  function la() {
    var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", month: "numeric", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var h = +p.hour + p.minute / 60, s = SOLEIL[p.month - 1];
    return { h: +p.hour, m: p.minute, ciel: h >= s[0] - 0.5 && h < s[1] + 0.6 ? "jour" : "nuit" };
  }
  function garde(m) { mode = m; try { localStorage.setItem(CLE, m); } catch (e) {} }
  var mode = "auto"; try { mode = localStorage.getItem(CLE); } catch (e) {}
  if (mode !== "jour" && mode !== "nuit") mode = "auto";
  function theme() { return mode === "auto" ? la().ciel : mode; }
  // La barre du navigateur prend la couleur de la pièce
  function barre() { var m = document.querySelector('meta[name="theme-color"]'), b = document.body; if (m && b) { var c = getComputedStyle(b).backgroundColor; if (!/, 0\)$/.test(c)) m.setAttribute("content", c); } }
  function pose() { racine.setAttribute("data-theme", theme()); barre(); }
  pose();
  // La saison donne sa couleur au fil des étiquettes et des coutures (matieres.css). ?saison= : seulement sur le PC d'essai
  (function () {
    var d = new Date(), j = (d.getMonth() + 1) * 100 + d.getDate(), q = location.hostname === "localhost" && /[?&]saison=(\w+)/.exec(location.search);
    racine.setAttribute("data-fil", q ? q[1] : j < 320 || j >= 1221 ? "hiver" : j < 621 ? "printemps" : j < 923 ? "ete" : "automne");
  })();

  // La nouvelle lumière s'ouvre en cercle depuis l'horloge, ou depuis la lampe
  function eclaire(de) {
    if (racine.getAttribute("data-theme") === theme()) return;
    if (calme.matches || !document.startViewTransition || innerHeight < 500 || !de) { pose(); return; }
    var r = de.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    racine.classList.add("lumiere-va");
    var t = document.startViewTransition(pose);
    t.ready.then(function () {
      racine.animate({ clipPath: ["circle(0 at " + x + "px " + y + "px)", "circle(" + R + "px at " + x + "px " + y + "px)"] }, { duration: 720, easing: "cubic-bezier(.45,0,.2,1)", fill: "both", pseudoElement: "::view-transition-new(root)" });
    }).catch(function () {});
    t.finished.catch(function () {}).then(function () { racine.classList.remove("lumiere-va"); });
  }

  /* L'heure, les aiguilles et les mots */
  function dit() {
    var t = la(), M = MOTS[racine.lang] || MOTS.fr;
    if (mode === t.ciel) garde("auto"); // Logroño a rejoint le choix du visiteur : on suit de nouveau son heure
    [].forEach.call(document.querySelectorAll(".lumiere"), function (b) {
      var heure = M.heure(t.h, t.m), geste = mode === "auto" ? (t.ciel === "jour" ? M.versnuit : M.versjour) : M.retour;
      b.querySelector(".h-heure").style.transform = "rotate(" + ((t.h % 12) * 30 + t.m / 2) + "deg)";
      b.querySelector(".h-minute").style.transform = "rotate(" + t.m * 6 + "deg)";
      b.querySelector(".dit-heure").textContent = heure + ", " + M[t.ciel];
      b.querySelector(".dit-geste").textContent = b.closest(".hall") && mode !== "auto" ? M.court : geste;
      b.setAttribute("aria-label", heure + ", " + M[t.ciel] + ". " + geste.charAt(0).toUpperCase() + geste.slice(1));
      b.classList.add("vit");
    });
  }
  function bascule(de) {
    var c = la().ciel; garde(mode === "auto" ? (c === "jour" ? "nuit" : "jour") : "auto");
    dit(); eclaire(de);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
  }
  window.ebLumiere = { bascule: bascule };

  var minute = 0;
  function tic() { clearTimeout(minute); dit(); if (racine.getAttribute("data-theme") !== theme()) pose(); minute = setTimeout(tic, 60050 - Date.now() % 60000); }
  function demarre() {
    barre(); tic();
    [].forEach.call(document.querySelectorAll(".lumiere"), function (b) { b.addEventListener("click", function () { bascule(b.querySelector(".horloge")); }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) tic(); });
    // revenu d'un pas en arrière : la lumière a pu être changée dans une autre pièce
    addEventListener("pageshow", function (e) { if (!e.persisted) return; try { mode = localStorage.getItem(CLE); } catch (x) {} if (mode !== "jour" && mode !== "nuit") mode = "auto"; tic(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarre); else demarre();
})();
