/* elibangoura.com · le défilement qui fait avancer une scène.
   Chaque <section data-scrub> reçoit --p (0 → 1) pendant que sa scène reste fixée à l'écran.
   Une page peut écouter l'événement « defile » pour ses propres réglages : e.detail = { el, p }. */
(function () {
  "use strict";
  var calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var scenes = [].slice.call(document.querySelectorAll("[data-scrub]"));
  if (!scenes.length) return;
  function rendu() {
    var H = innerHeight;
    scenes.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -H || r.top > 2 * H) return;
      var p = calme ? 1 : Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - H)));
      el.style.setProperty("--p", p.toFixed(4));
      el.dispatchEvent(new CustomEvent("defile", { detail: { el: el, p: p } }));
    });
  }
  var att = 0;
  addEventListener("scroll", function () { if (!att) att = requestAnimationFrame(function () { att = 0; rendu(); }); }, { passive: true });
  addEventListener("resize", rendu);
  rendu();
  window.segment = function (p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); };
})();
