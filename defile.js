/* elibangoura.com · le défilement qui fait avancer une scène.
   Chaque <section data-scrub> reçoit --p (0 → 1) pendant que sa scène reste fixée à l'écran.
   Une page peut écouter l'événement « defile » pour ses propres réglages : e.detail = { el, p }. */
(function () {
  "use strict";
  // Défini avant tout premier rendu : les pages s'en servent dès le premier événement « defile »
  window.segment = function (p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); };
  var calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // La hauteur de la scène elle-même, pas celle de la fenêtre : elle ne bouge pas quand la barre de Safari se replie
  var scenes = [].slice.call(document.querySelectorAll("[data-scrub]")).map(function (el) { return { el: el, scene: el.querySelector(".scene"), p: null, dit: null }; });
  if (!scenes.length) return;
  // Lissage : la scène rattrape le doigt en douceur, au même rythme sur un écran à 60 ou à 120 images par seconde
  var RATTRAPE = 90, image = 0, avant = 0;
  function rendu(t) {
    image = 0;
    var H = innerHeight, dt = avant ? Math.min(100, Math.max(0, t - avant)) : 16.7, k = 1 - Math.exp(-dt / RATTRAPE), encore = false;
    scenes.map(function (s) {
      var r = s.el.getBoundingClientRect(), h = s.scene && s.scene.clientHeight || H;
      s.cible = calme ? 1 : Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - h - 2)));
      s.loin = r.bottom < 0 || r.top > H;
      return s;
    }).forEach(function (s) {
      // Hors de l'écran, elle est déjà à sa place : rien ne se rejoue quand on y revient
      if (calme || s.p === null || s.loin || Math.abs(s.cible - s.p) < 0.0004) s.p = s.cible;
      else { s.p += (s.cible - s.p) * k; encore = true; }
      if (s.p === s.dit) return;
      s.dit = s.p;
      s.el.style.setProperty("--p", s.p.toFixed(5));
      s.el.dispatchEvent(new CustomEvent("defile", { detail: { el: s.el, p: s.p } }));
    });
    avant = encore ? t : 0;
    if (encore) demande();
  }
  function demande() { if (!image) image = requestAnimationFrame(rendu); }
  addEventListener("scroll", demande, { passive: true });
  // Une nouvelle taille d'écran : tout se recalcule, même si l'on n'a pas défilé
  addEventListener("resize", function () { scenes.forEach(function (s) { s.dit = null; }); demande(); });
  addEventListener("load", function () { scenes.forEach(function (s) { s.dit = null; }); demande(); });
  rendu(0);
})();
