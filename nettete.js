// Net même de tout près : dès qu'on zoome (au doigt ou au clavier), les images montrées sont remplacées
// par leur version très fine. Sans zoom, rien de plus n'est chargé.
(function () {
  var fait = false, vv = window.visualViewport, la = {}, ADR = /https?:\/\/[^"') ]+\.webp[^"') ]*/g;
  function fine(u) {
    if (/-fin\.webp/.test(u)) return u;
    if (/\/(ouvrages\/papier|matieres\/poil)\.webp/.test(u)) return u.replace(".webp", "-fin.webp");
    if (/\/(etagere|lampe|pelotes|polaroid|horloge|enveloppe|metier)\/[^\/?]+\.webp/.test(u)) return u.replace(".webp", "-fin.webp");
    if (/\/photos\/ascenseur\/(?!eli-)[^\/?]+\.webp/.test(u)) return u.replace(".webp", "-fin.webp");
    if (/\/fetes\/grappe(-nue)?\.webp/.test(u)) return u.replace(".webp", "-fin.webp");
    if (/\/(photos|fetes|saisons)\/[^?]*-p\.webp/.test(u)) return u.replace("-p.webp", ".webp");
    return u;
  }
  function pret(u) { var f = fine(u); return la[f] ? f : u; }
  function charge(u) { return new Promise(function (dit) { var i = new Image(); i.onload = function () { la[u] = 1; dit(); }; i.onerror = dit; i.src = u; }); }
  // Dans les feuilles de style, seulement les adresses dont la version fine est bien arrivée
  function regles(liste, base) {
    [].forEach.call(liste, function (r) {
      if (r.cssRules && r.cssRules.length) regles(r.cssRules, base);
      var v = r.style && r.style.getPropertyValue("--velours"); // le velours est rangé dans une variable
      if (v && v.indexOf("/matieres/poil.webp") > 0 && la[new URL("/matieres/poil-fin.webp", base).href]) r.style.setProperty("--velours", v.replace("poil.webp", "poil-fin.webp"));
      var b = r.style && r.style.backgroundImage; if (!b || b.indexOf(".webp") < 0) return;
      var n = b.replace(/url\("?(?!data:)([^"')]+\.webp[^"')]*)"?\)/g, function (t, u) { u = new URL(u, base).href; var f = pret(u); return f === u ? t : 'url("' + f + '")'; });
      if (n !== b) r.style.backgroundImage = n;
    });
  }
  function affine() {
    var bas = {}, fonds = [], imgs = [];
    [].forEach.call(document.querySelectorAll("body *"), function (e) {
      if (e.tagName === "IMG") { var s = e.currentSrc || e.src, f = fine(s); if (f !== s) { bas[f] = 1; imgs.push([e, f]); } }
      if (e.tagName === "image") { var h = e.href.baseVal, g = fine(h); if (g !== h) { bas[g] = 1; imgs.push([e, g]); } }
      [null, "::before", "::after"].forEach(function (p) {
        var v = getComputedStyle(e, p).backgroundImage, n = 0; if (v.indexOf(".webp") < 0) return;
        (v.match(ADR) || []).forEach(function (u) { var f = fine(u); if (f !== u) { bas[f] = 1; n = 1; } });
        if (n && !p && e.style.backgroundImage) fonds.push([e, v]);
      });
    });
    Promise.all(Object.keys(bas).map(charge)).then(function () {
      [].forEach.call(document.styleSheets, function (f) { try { regles(f.cssRules, f.href || location.href); } catch (e) {} });
      fonds.forEach(function (x) { x[0].style.backgroundImage = x[1].replace(ADR, pret); });
      imgs.forEach(function (x) { if (!la[x[1]]) return; if (x[0].tagName === "image") x[0].setAttribute("href", x[1]); else { x[0].removeAttribute("srcset"); x[0].src = x[1]; } });
      document.documentElement.classList.add("fin");
    });
  }
  // ebFin : les objets créés ensuite naissent déjà fins. Le reste attend que la page soit complète (lampe, piles) ; un second regard prend les retardataires.
  function quand() { if (document.readyState !== "complete") return addEventListener("load", quand, { once: true }); affine(); setTimeout(affine, 2500); }
  function voit() { if (!fait && (vv ? vv.scale : 1) * (window.devicePixelRatio || 1) > 3.6) { fait = true; window.ebFin = true; quand(); } }
  if (vv) vv.addEventListener("resize", voit);
  addEventListener("resize", voit); addEventListener("load", voit); voit();
})();
