/* elibangoura.com · Jour, nuit, ou l'heure de Logroño. Chargé dans le <head> sans « defer » : la bonne lumière est là dès le premier dessin.
   Une lentille de verre glisse entre le soleil et la lune ; au milieu, l'éclipse : le site suit le vrai soleil de Logroño. */
(function () {
  "use strict";
  var racine = document.documentElement, CLE = "eb-lumiere", MODES = ["jour", "auto", "nuit"], calme = matchMedia("(prefers-reduced-motion: reduce)");
  // Lever et coucher du soleil à Logroño, mois par mois (la même table que vie.js)
  var SOLEIL = [[8.8, 18.1], [8.4, 18.75], [7.9, 19.6], [8.0, 20.85], [7.35, 21.35], [7.0, 21.75], [7.25, 21.7], [7.75, 21.15], [8.25, 20.35], [8.5, 19.2], [8.3, 18.0], [8.75, 17.85]];
  function lis() { try { var m = localStorage.getItem(CLE); return MODES.indexOf(m) < 0 ? "auto" : m; } catch (e) { return "auto"; } }
  function jourLa() {
    var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", month: "numeric", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var h = +p.hour + p.minute / 60, s = SOLEIL[p.month - 1]; return h >= s[0] - 0.5 && h < s[1] + 0.6;
  }
  var mode = lis();
  function theme() { return mode === "auto" ? (jourLa() ? "jour" : "nuit") : mode; }
  // La barre du navigateur prend la couleur de la pièce
  function barre() { var m = document.querySelector('meta[name="theme-color"]'), b = document.body; if (m && b) { var c = getComputedStyle(b).backgroundColor; if (!/, 0\)$/.test(c)) m.setAttribute("content", c); } }
  function pose() { racine.setAttribute("data-theme", theme()); barre(); }
  pose();
  setInterval(function () { if (mode === "auto" && racine.getAttribute("data-theme") !== theme()) pose(); }, 60000);

  // La nouvelle lumière s'ouvre en cercle depuis la lentille
  function eclaire(rail) {
    if (racine.getAttribute("data-theme") === theme()) return;
    if (calme.matches || !document.startViewTransition || innerHeight < 500) { pose(); return; }
    var r = rail.querySelector(".lentille").getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    racine.classList.add("lumiere-va");
    var t = document.startViewTransition(pose);
    t.ready.then(function () {
      racine.animate({ clipPath: ["circle(0 at " + x + "px " + y + "px)", "circle(" + R + "px at " + x + "px " + y + "px)"] }, { duration: 720, easing: "cubic-bezier(.45,0,.2,1)", fill: "both", pseudoElement: "::view-transition-new(root)" });
    }).catch(function () {});
    t.finished.catch(function () {}).then(function () { racine.classList.remove("lumiere-va"); });
  }

  function doux(t) { return 1 - Math.pow(1 - t, 3); }
  function rail(z, tous) {
    var choix = [].slice.call(z.querySelectorAll("[role=radio]")), lentille = z.querySelector(".lentille"), ombre = z.querySelector(".astre-ombre"), rayons = z.querySelector(".astre-rayons"), dit = z.querySelector(".dit");
    var p = MODES.indexOf(mode), anim = 0;
    function dessine() {
      z.style.setProperty("--p", p.toFixed(3));
      // l'ombre traverse l'astre : loin (soleil), pile dessus (éclipse), un peu passée (croissant de lune)
      var dx = p <= 1 ? 19 * (1 - p) : -4.6 * (p - 1), n = Math.max(0, p - 1);
      ombre.setAttribute("cx", (20 + dx).toFixed(2)); ombre.setAttribute("cy", (20 - n * 2.6).toFixed(2)); ombre.setAttribute("r", (7.3 + n * 0.6).toFixed(2));
      ombre.style.opacity = Math.max(0, Math.min(1, p * 5 - 0.6)).toFixed(2);
      rayons.style.opacity = Math.max(0, 1 - p * 1.6).toFixed(2); rayons.setAttribute("transform", "rotate(" + (p * 60).toFixed(1) + " 20 20)");
    }
    function va(n) { cancelAnimationFrame(anim); var de = p, t0 = 0; if (calme.matches) { p = n; dessine(); return; } anim = requestAnimationFrame(function f(t) { t0 = t0 || t; var x = Math.min(1, (t - t0) / 380); p = de + (n - de) * doux(x); dessine(); if (x < 1) anim = requestAnimationFrame(f); }); }
    function choisis(n) {
      mode = MODES[n]; try { localStorage.setItem(CLE, mode); } catch (e) {}
      tous().forEach(function (o) { o.suis(o.z === z); });
      setTimeout(function () { eclaire(z); }, calme.matches ? 0 : 230);
    }
    var o = { z: z, suis: function (bouge) { var n = MODES.indexOf(mode); choix.forEach(function (c, i) { c.setAttribute("aria-checked", String(i === n)); c.tabIndex = i === n ? 0 : -1; }); if (dit) dit.textContent = choix[n].getAttribute("aria-label"); if (bouge) va(n); else { p = n; dessine(); } } };
    var debut = null, glisse = false, dernier = p;
    function pas() { return choix[1].getBoundingClientRect().left - choix[0].getBoundingClientRect().left || 44; }
    z.addEventListener("pointerdown", function (e) { if (e.button > 0) return; debut = { x: e.clientX, p: p }; glisse = false; });
    z.addEventListener("pointermove", function (e) {
      if (!debut) return; var d = e.clientX - debut.x; if (!glisse && Math.abs(d) < 6) return;
      if (!glisse) { glisse = true; cancelAnimationFrame(anim); z.classList.add("tenu"); try { z.setPointerCapture(e.pointerId); } catch (_) {} }
      p = Math.max(-0.08, Math.min(2.08, debut.p + d / pas())); dessine();
      var n = Math.round(p); if (n !== dernier) { dernier = n; if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {} }
    });
    function lache() { if (!debut) return; debut = null; if (!glisse) return; z.classList.remove("tenu"); choisis(Math.max(0, Math.min(2, Math.round(p)))); setTimeout(function () { glisse = false; }, 0); }
    z.addEventListener("pointerup", lache); z.addEventListener("pointercancel", lache);
    choix.forEach(function (c, n) { c.addEventListener("click", function () { if (!glisse) choisis(n); }); });
    z.addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault();
      var n = Math.max(0, Math.min(2, MODES.indexOf(mode) + d)); choisis(n); choix[n].focus();
    });
    o.suis(false); z.classList.add("vit"); return o;
  }
  function demarre() { barre(); var liste = []; liste = [].map.call(document.querySelectorAll(".lumiere"), function (z) { return rail(z, function () { return liste; }); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarre); else demarre();
})();
