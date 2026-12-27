/* elibangoura.com · Coups de cœur : le paquet de photos instantanées.
   On prend celle du dessus (doigt, souris), elle glisse de côté et repasse sous le paquet. Aussi : toucher, flèches, clavier. */
(function () {
  "use strict";
  var bloc = document.querySelector(".paquet-bloc"); if (!bloc) return;
  var pile = bloc.querySelector(".paquet"), cartes = [].slice.call(pile.children), n = cartes.length; if (!n) return;
  var calme = matchMedia("(prefers-reduced-motion: reduce)"), rang = bloc.querySelector(".rang"), ordre = cartes.map(function (c, i) { return i; });
  // Chaque photo garde son petit travers : le paquet a l'air posé à la main
  var A = [-1.4, 3.2, -4.1, 1.9, 4.6, -3.1, 2.5, -2, 3.8], X = [0, 3, -4, 2.5, -2, 4, -3, 2, -3.5], Y = [0, 2, 1, -1.5, 2.5, -2, 1.5, -1, 2];
  var FLECHE = "cubic-bezier(.3,.7,.3,1)";

  function repos(c, r) { return { x: (r ? X[c % 9] : 0) + "%", y: (r ? Y[c % 9] : 0) + "%", a: (r ? A[c % 9] : A[c % 9] * 0.4).toFixed(2) + "deg" }; }
  function range() {
    ordre.forEach(function (c, r) {
      var e = cartes[c], p = repos(c, r);
      // Les photos du fond ne se chargent qu'en approchant du dessus
      if (r < 5 || r > n - 3) { var im = e.querySelector("img[data-src]"); if (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); } }
      e.style.setProperty("--x", p.x); e.style.setProperty("--y", p.y); e.style.setProperty("--a", p.a);
      e.style.zIndex = e.haut != null ? e.haut : n - r;
      e.classList.toggle("dessus", r === 0); e.classList.toggle("cache", r > 3 && e.haut == null);
      if (r === 0) { e.classList.add("vue"); e.setAttribute("aria-current", "true"); } else e.removeAttribute("aria-current");
    });
    if (rang) rang.textContent = ordre[0] + 1;
  }
  // La photo sort du paquet par le côté, puis y rentre : dessous (on avance) ou dessus (on revient)
  function voyage(e, depuis, cote, avant, apres) {
    if (e.vol) e.vol.cancel();
    var l = e.offsetWidth, dehors = "translate(" + Math.round(cote * l * 1.07) + "px," + Math.round(-l * 0.03) + "px) rotate(" + cote * 8 + "deg)";
    e.haut = avant; e.classList.add("vole"); range();
    var va = e.vol = e.animate([{ transform: depuis }, { transform: dehors }], { duration: 250, easing: "cubic-bezier(.3,.3,.4,1)", fill: "forwards" });
    va.onfinish = function () {
      if (e.vol !== va) return;
      e.haut = apres; range(); e.style.transition = "none"; void e.offsetWidth;
      var c = cartes.indexOf(e), p = repos(c, ordre.indexOf(c));
      var rentre = e.vol = e.animate([{ transform: dehors }, { transform: "translate(" + p.x + "," + p.y + ") rotate(" + p.a + ")" }], { duration: 360, easing: FLECHE });
      va.cancel();
      rentre.onfinish = function () { if (e.vol !== rentre) return; e.vol = null; e.haut = null; e.style.transition = ""; e.classList.remove("vole"); range(); };
    };
  }
  function ouEst(e) { var t = getComputedStyle(e).transform; return t === "none" ? "translate(0px,0px)" : t; }
  function suivante(cote) {
    if (n < 2) return; var e = cartes[ordre[0]], d = ouEst(e);
    e.style.transform = ""; ordre.push(ordre.shift());
    if (calme.matches) return range(); voyage(e, d, cote || -1, n + 2, 0);
  }
  function precedente() {
    if (n < 2) return; var e = cartes[ordre[n - 1]], d = ouEst(e); ordre.unshift(ordre.pop());
    if (calme.matches) return range(); voyage(e, d, 1, 0, n + 2);
  }

  /* Prendre la photo du dessus : la page défile toujours de haut en bas */
  var prise = null, glisse = false;
  pile.addEventListener("pointerdown", function (ev) {
    var e = cartes[ordre[0]]; if (n < 2 || prise || !ev.isPrimary || ev.button || !e.contains(ev.target) || e.vol) return;
    glisse = false; prise = { e: e, id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, t: ev.timeStamp, px: ev.clientX, v: 0, a: parseFloat(e.style.getPropertyValue("--a")) || 0 };
  });
  addEventListener("pointermove", function (ev) {
    if (!prise || ev.pointerId !== prise.id) return;
    var q = prise, dx = ev.clientX - q.x, dy = ev.clientY - q.y;
    if (!glisse) { if (Math.abs(dx) < 6) return; glisse = true; q.e.classList.add("tenu"); try { q.e.setPointerCapture(q.id); } catch (x) {} }
    var dt = ev.timeStamp - q.t; if (dt > 0) { q.v = 0.6 * (ev.clientX - q.px) / dt + 0.4 * q.v; q.t = ev.timeStamp; q.px = ev.clientX; }
    q.dx = dx; q.e.style.transform = "translate(" + dx + "px," + (dy * 0.35).toFixed(1) + "px) rotate(" + (q.a + dx * 0.035).toFixed(2) + "deg)";
  }, { passive: true });
  function lache(ev) {
    if (!prise || ev.pointerId !== prise.id) return;
    var q = prise; prise = null; if (!glisse) return;
    var l = q.e.offsetWidth, part = ev.type === "pointerup" && (Math.abs(q.dx) > l * 0.26 || (Math.abs(q.dx) > 24 && Math.abs(q.v) > 0.45 && q.v * q.dx > 0 && ev.timeStamp - q.t < 120));
    if (part) suivante(q.dx < 0 ? -1 : 1);
    q.e.classList.remove("tenu"); if (!part) { void q.e.offsetWidth; q.e.style.transform = ""; }
    setTimeout(function () { glisse = false; }, 0);
  }
  addEventListener("pointerup", lache); addEventListener("pointercancel", lache);
  pile.addEventListener("dragstart", function (ev) { ev.preventDefault(); });
  pile.addEventListener("click", function (ev) { if (!glisse && cartes[ordre[0]].contains(ev.target)) suivante(-1); });
  [].forEach.call(bloc.querySelectorAll(".paquet-tour button"), function (b) { b.addEventListener("click", function () { if (+b.dataset.pas > 0) suivante(-1); else precedente(); }); });
  bloc.addEventListener("keydown", function (ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === "ArrowRight") { ev.preventDefault(); suivante(-1); } else if (ev.key === "ArrowLeft") { ev.preventDefault(); precedente(); }
  });

  // Sous le paquet, toucher un nom amène sa photo dessus
  [].forEach.call(document.querySelectorAll(".inventaire [data-carte]"), function (b) { b.addEventListener("click", function () {
    var i = ordre.indexOf(+b.dataset.carte); ordre = ordre.slice(i).concat(ordre.slice(0, i)); range();
    pile.scrollIntoView({ block: "center", behavior: calme.matches ? "auto" : "smooth" });
  }); });

  pile.classList.add("vit"); if (n > 1) pile.classList.add("plusieurs");
  range();
  /* La première fois qu'on voit le paquet, celle du dessus bouge un peu : on comprend qu'elle se prend */
  if (n > 1 && !calme.matches && window.IntersectionObserver) {
    var oeil = new IntersectionObserver(function (v) {
      if (!v[0].isIntersecting) return; oeil.disconnect();
      setTimeout(function () {
        var e = cartes[ordre[0]]; if (e.vol || prise || ordre[0]) return; var d = ouEst(e);
        e.animate([{ transform: d }, { transform: "translate(-7%,0) rotate(-3.4deg)", offset: 0.45 }, { transform: d }], { duration: 900, easing: "ease-in-out" });
      }, 900);
    }, { threshold: 0.6 });
    oeil.observe(pile);
  }
})();
