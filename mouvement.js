/* elibangoura.com · le mouvement des mondes (21/12/2026). Va avec le bloc 15 de matieres.css. Jamais chargé dans le hall.
   Chargé dans le <head>, sans `defer` : la classe `mv` est posée avant le premier dessin, donc rien ne clignote.
   Si quoi que ce soit échoue, la classe est retirée et la page s'affiche comme avant. */
(function () {
  "use strict";
  var racine = document.documentElement;
  /* « Revenir au hall » : si on en vient, on y retourne d'un pas en arrière. Le hall est encore là, prêt, à l'endroit où on l'avait laissé. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.retour,.suite-mondes a.hall");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || history.length < 2 || document.referrer.split(/[?#]/)[0] !== a.href) return;
    e.preventDefault(); history.back();
    setTimeout(function () { if (document.visibilityState === "visible") location.href = a.href; }, 700); // filet : pas de page derrière nous
  });
  if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  racine.classList.add("mv");
  // Filet : si le script ne va pas au bout, tout redevient visible au bout d'une seconde et demie
  var filet = setTimeout(function () { racine.classList.remove("mv"); }, 1500);

  function tous(sel, dans) { return [].slice.call((dans || document).querySelectorAll(sel)); }
  // Ce qui vit déjà dans une scène animée par le défilement garde son propre mouvement
  function dansUneScene(el) { return !!el.closest("[data-scrub],.scene,.relie,.ouvrir,.parti,.seuil,.portail,.hall"); }

  function titre() {
    var h1 = document.querySelector("h1");
    if (!h1 || dansUneScene(h1)) { racine.classList.add("mv-la"); return; }
    // Mot par mot : le texte reste le même pour un lecteur d'écran (aria-label sur le titre)
    var texte = h1.textContent.replace(/\s+/g, " ").trim(), mots = texte.split(" ");
    if (h1.children.length === 0 && mots.length <= 8) {
      h1.setAttribute("aria-label", texte);
      h1.textContent = "";
      mots.forEach(function (m, i) {
        var cache = document.createElement("span"), mot = document.createElement("span");
        cache.className = "mv-mot"; cache.setAttribute("aria-hidden", "true"); cache.style.setProperty("--i", i);
        mot.textContent = m; cache.appendChild(mot); h1.appendChild(cache);
        if (i < mots.length - 1) h1.appendChild(document.createTextNode(" "));
      });
    }
    var apres = 0.12 + mots.length * 0.085 + 0.3;
    racine.style.setProperty("--d", apres.toFixed(2) + "s");
    h1.classList.add("mv-pret");
    racine.classList.add("mv-la");
  }

  function fleches() {
    tous("a.retour,.suite-mondes .hall,footer a,.planche-lien a,.recit .suite a,.livre .lire,.voisins a small").forEach(function (a) {
      if (a.children.length) return;
      var t = a.textContent, g = /^\s*←\s*/.exec(t), d = /\s*→\s*$/.exec(t);
      if (!g && !d) return;
      var corps = t.slice(g ? g[0].length : 0, d ? t.length - d[0].length : t.length);
      a.textContent = "";
      function fl(signe, cote) { var s = document.createElement("span"); s.className = "mv-fl " + cote; s.textContent = signe; s.setAttribute("aria-hidden", "true"); return s; }
      // l'espace est une marge de la flèche (1ch) : un lien en flex avalerait un espace écrit
      if (g) a.appendChild(fl("←", "g"));
      a.appendChild(document.createTextNode(corps));
      if (d) a.appendChild(fl("→", "d"));
    });
  }

  function leves() {
    var cibles = tous([
      ".lexique h2", ".lexique dt", ".lexique dd", "section.fiche > *",
      ".prevenir", ".partage", ".pile",
      ".recit > h2", ".recit > .mot", ".recit > .suite", ".recit > .vues",
      ".ailleurs h2", ".ailleurs a",
      ".suite-mondes .porte", ".suite-mondes .hall", "footer"
    ].join(",")).filter(function (el) { return !dansUneScene(el); });
    var haut = innerHeight;
    cibles.forEach(function (el) {
      // Ce qui est déjà à l'écran à l'arrivée reste en place : on ne fait monter que ce qu'on découvre
      if (el.getBoundingClientRect().top < haut * 0.92) return;
      el.classList.add("mv-r");
    });
    var vague = 0, raz = 0;
    var oeil = new IntersectionObserver(function (vus) {
      vus.forEach(function (v) {
        if (!v.isIntersecting) return;
        v.target.style.setProperty("--j", Math.min(vague++, 5));
        v.target.classList.add("mv-vu");
        oeil.unobserve(v.target);
      });
      clearTimeout(raz); raz = setTimeout(function () { vague = 0; }, 120);
    }, { rootMargin: "0px 0px 40px 0px" });
    tous(".mv-r").forEach(function (el) { oeil.observe(el); });
    // Sécurité : au bout de la page, plus rien ne reste caché
    addEventListener("scroll", function auBout() {
      if (scrollY + innerHeight < document.documentElement.scrollHeight - 60) return;
      removeEventListener("scroll", auBout);
      tous(".mv-r:not(.mv-vu)").forEach(function (el) { el.classList.add("mv-vu"); });
    }, { passive: true });
  }

  function porte() {
    var p = document.querySelector(".suite-mondes .porte");
    if (!p) return;
    p.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || p.target === "_blank") return;
      e.preventDefault();
      var r = p.getBoundingClientRect();
      var x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
      var rayon = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 8;
      var o = document.createElement("div");
      o.className = "mv-portail";
      o.style.cssText = "left:" + x + "px;top:" + y + "px;--gros:" + (rayon / 60).toFixed(2) + ";background:" +
        (getComputedStyle(p).getPropertyValue("--f").trim() || getComputedStyle(p).backgroundColor);
      document.body.appendChild(o);
      p.classList.add("mv-part");
      o.getBoundingClientRect();
      o.classList.add("ouvre");
      setTimeout(function () { location.href = p.href; }, 560);
    });
    // Retour arrière du navigateur : la page revient sans le cercle
    addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      tous(".mv-portail").forEach(function (o) { o.remove(); });
      p.classList.remove("mv-part");
    });
  }

  function demarre() {
    try { titre(); fleches(); leves(); porte(); clearTimeout(filet); }
    catch (err) { racine.classList.remove("mv"); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarre);
  else demarre();
})();
