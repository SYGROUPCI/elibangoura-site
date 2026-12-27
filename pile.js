/* elibangoura.com · La pile de carnets : on glisse d'une couverture à l'autre, on touche, elle s'ouvre sur son récit.
   Le glissement au doigt est celui du navigateur (rangée qui défile) ; ici : l'inclinaison, la souris, les flèches, l'ouverture, le marque-page. */
(function () {
  "use strict";
  var moi = document.currentScript, CLE = "eb-lus", calme = matchMedia("(prefers-reduced-motion: reduce)");
  function lus() { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { return []; } }

  /* Un récit est « lu » quand on arrive au bout de son texte (gardé sur ce téléphone seulement) */
  var id = moi && moi.getAttribute("data-lu"), fin = document.querySelector(".monde.seul .partage, .recit .suite");
  if (id && fin && window.IntersectionObserver) {
    var oeil = new IntersectionObserver(function (v) {
      if (!v[0].isIntersecting) return;
      oeil.disconnect(); var l = lus(); if (l.indexOf(id) < 0) { l.push(id); try { localStorage.setItem(CLE, JSON.stringify(l.slice(-200))); } catch (e) {} }
    });
    oeil.observe(fin);
  }

  [].forEach.call(document.querySelectorAll(".pile"), function (pile) {
    var rayon = pile.querySelector(".rayon"), places = [].slice.call(rayon.children), ou = pile.querySelector(".ou span");
    var livres = [].slice.call(pile.querySelectorAll(".reliure")), boutons = [].slice.call(pile.querySelectorAll(".tourne button")), ici = 0, prevu = 0, parti = false;
    pile.classList.add("vit");
    function marque() { var l = lus(); places.forEach(function (p) { var a = p.firstElementChild; p.querySelector(".signet").hidden = l.indexOf(a.getAttribute("data-id")) < 0; }); }

    function pose() {
      prevu = 0;
      var l = places[0].offsetWidth || 1, x = rayon.scrollLeft / l;
      ici = Math.max(0, Math.min(places.length - 1, Math.round(x)));
      places.forEach(function (p, i) {
        var e = Math.max(-2, Math.min(2, i - x));
        p.style.setProperty("--e", e.toFixed(3)); p.style.setProperty("--a", Math.min(1, Math.abs(e)).toFixed(3));
        p.style.setProperty("--rang", Math.min(9, Math.abs(i - ici))); p.classList.toggle("ici", i === ici);
      });
      livres.forEach(function (a, i) { a.classList.toggle("sorti", i === ici); if (i === ici) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      var rang = pile.querySelector(".etagere .rang"), tranche = livres[ici]; // la longue étagère suit le carnet choisi
      if (rang && tranche && rang.la !== ici) { rang.la = ici; var li = tranche.parentNode; rang.scrollTo({ left: li.offsetLeft - rang.offsetLeft - (rang.clientWidth - li.offsetWidth) / 2, behavior: calme.matches ? "auto" : "smooth" }); }
      if (ou) ou.textContent = ici + 1;
      if (boutons.length) { boutons[0].disabled = ici === 0; boutons[1].disabled = ici === places.length - 1; }
    }
    function demande() { if (!prevu) prevu = requestAnimationFrame(pose); }
    function va(n) { rayon.scrollTo({ left: n * places[0].offsetWidth, behavior: calme.matches ? "auto" : "smooth" }); }
    rayon.addEventListener("scroll", demande, { passive: true }); addEventListener("resize", demande);
    boutons.forEach(function (b) { b.addEventListener("click", function () { va(ici + +b.dataset.pas); }); });
    rayon.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      var n = Math.max(0, Math.min(places.length - 1, ici + d)); e.preventDefault(); va(n); places[n].firstElementChild.focus({ preventScroll: true });
    });

    /* À la souris, on tire la rangée comme avec le doigt */
    var debut = null, tire = false;
    rayon.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button === 0) { debut = { x: e.clientX, s: rayon.scrollLeft }; tire = false; } });
    addEventListener("pointermove", function (e) {
      if (!debut) return; var d = e.clientX - debut.x; if (!tire && Math.abs(d) < 6) return;
      tire = true; rayon.classList.add("tenu"); pile.classList.add("bouge"); rayon.scrollLeft = debut.s - d;
    });
    addEventListener("pointerup", function (e) {
      if (!debut) return; var d = e.clientX - debut.x, l = places[0].offsetWidth, de = Math.round(debut.s / l); debut = null; if (!tire) return;
      var n = Math.abs(d) > l * 0.18 ? de + (d < 0 ? Math.max(1, Math.round(-d / l)) : Math.min(-1, Math.round(-d / l))) : de;
      va(Math.max(0, Math.min(places.length - 1, n)));
      setTimeout(function () { tire = false; pile.classList.remove("bouge"); }, 0); setTimeout(function () { rayon.classList.remove("tenu"); }, 420);
    });
    rayon.addEventListener("dragstart", function (e) { e.preventDefault(); });

    /* Toucher celui du milieu l'ouvre ; toucher un voisin l'amène devant */
    places.forEach(function (p, i) {
      p.firstElementChild.addEventListener("click", function (e) {
        if (tire || parti) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        if (i !== ici) { e.preventDefault(); va(i); return; }
        if (calme.matches) return;
        e.preventDefault(); parti = true; var a = p.firstElementChild;
        rayon.classList.add("ouvre"); a.classList.add("ouvert");
        setTimeout(function () { location.href = a.href; }, 520);
      });
    });
    /* L'étagère : toucher une tranche amène ce carnet devant ; la toucher encore l'ouvre */
    livres.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || i === ici) return;
        e.preventDefault(); va(i);
        if (rayon.getBoundingClientRect().top < 0) rayon.scrollIntoView({ block: "start", behavior: calme.matches ? "auto" : "smooth" });
      });
    });
    addEventListener("pageshow", function (e) { marque(); if (e.persisted) { parti = false; rayon.classList.remove("ouvre"); places.forEach(function (p) { p.firstElementChild.classList.remove("ouvert"); }); } });
    marque(); pose();
  });
})();
