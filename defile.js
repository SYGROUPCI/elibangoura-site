/* elibangoura.com · le défilement qui fait avancer une scène.
   Chaque <section data-scrub> reçoit --p (0 → 1) pendant que sa scène reste fixée à l'écran.
   Une page peut écouter l'événement « defile » pour ses propres réglages : e.detail = { el, p }. */
(function () {
  "use strict";
  // Défini avant tout premier rendu : les pages s'en servent dès le premier événement « defile »
  window.segment = function (p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); };
  var calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var scenes = [].slice.call(document.querySelectorAll("[data-scrub]"));
  if (!scenes.length) return;
  // Lissage : la scène rattrape le défilement en douceur au lieu de sauter à chaque cran de molette
  var memoire = {}, prochain = 0;
  function lisse(cle, cible) {
    if (calme) return cible;
    var a = memoire[cle];
    if (a == null) a = cible;
    else {
      a += (cible - a) * 0.14;
      if (Math.abs(cible - a) < 0.0005) a = cible;
      else if (!prochain) prochain = requestAnimationFrame(function () { prochain = 0; rendu(); });
    }
    memoire[cle] = a;
    return a;
  }
  function rendu() {
    var H = innerHeight;
    scenes.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -H || r.top > 2 * H) return;
      var p = calme ? 1 : lisse(i, Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - H))));
      el.style.setProperty("--p", p.toFixed(4));
      el.dispatchEvent(new CustomEvent("defile", { detail: { el: el, p: p } }));
    });
  }
  var att = 0;
  addEventListener("scroll", function () { if (!att) att = requestAnimationFrame(function () { att = 0; rendu(); }); }, { passive: true });
  addEventListener("resize", rendu);
  rendu();
})();
