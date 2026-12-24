/* elibangoura.com · La lampe du hall (22/12/2026). Elle s'allume seule quand le soir tombe à Logroño, et la chaînette l'allume ou l'éteint à la main.
   Elle suit la lumière du site (lumiere.js, data-theme) ; un geste sur la chaînette tient jusqu'au prochain changement de lumière.
   Images : lampe/*.webp, rendues en 3D par maquettes/lampe-3d/rendu.js. */
(function () {
  "use strict";
  var hall = document.getElementById("hall"), racine = document.documentElement, CLE = "eb-lampe", calme = matchMedia("(prefers-reduced-motion: reduce)");
  if (!hall) return;
  var NOMS = { fr: "La lampe du hall", es: "La lámpara del recibidor", en: "The hall lamp" };
  function nuit() { return racine.getAttribute("data-theme") === "nuit"; }
  function lis() { try { return JSON.parse(sessionStorage.getItem(CLE)); } catch (e) { return null; } }
  function garde(v) { try { sessionStorage.setItem(CLE, JSON.stringify(v)); } catch (e) {} }

  var b = document.createElement("button"), halo = document.createElement("span"), nom = NOMS[racine.lang] || NOMS.fr;
  b.type = "button"; b.className = "lampe"; b.setAttribute("aria-label", nom); b.title = nom;
  b.innerHTML = '<span class="corps"><i class="eteinte"></i><i class="allumee"></i><i class="chaine"></i></span>';
  halo.className = "halo-lampe"; halo.setAttribute("aria-hidden", "true");
  /* Ordinateur et tablette : pendue au plafond, près du réglage de la lumière. Téléphone : à un clou de laiton, au-dessus du titre « Les mondes de la Maison », qu'elle éclaire. */
  hall.insertBefore(halo, hall.firstChild); hall.appendChild(b);
  /* Le premier soir, elle s'allume quand on la voit : sur téléphone, en arrivant dessous */
  function vueAlors(f) {
    if (!("IntersectionObserver" in window)) return setTimeout(f, 1400);
    var o = new IntersectionObserver(function (l) { if (l.some(function (x) { return x.isIntersecting; })) { o.disconnect(); setTimeout(f, racine.getAttribute("data-mode") === "tel" ? 350 : 1400); } }, { threshold: .6 });
    o.observe(b);
  }

  function pose(oui, doux) {
    b.setAttribute("aria-pressed", String(oui)); racine.classList.toggle("lampe-allumee", oui);
    b.classList.remove("hesite"); if (oui && doux && !calme.matches) { void b.offsetWidth; b.classList.add("hesite"); }
  }
  var g = lis(), dep = g && g.theme === racine.getAttribute("data-theme") ? g : null, vue = !!g;
  if (dep) pose(dep.oui);
  else if (nuit() && !vue && !calme.matches) { pose(false); vueAlors(function () { if (nuit() && b.getAttribute("aria-pressed") === "false" && !lis()) { pose(true, true); retient(); } }); }
  else pose(nuit());
  function retient() { garde({ theme: racine.getAttribute("data-theme"), oui: b.getAttribute("aria-pressed") === "true" }); }
  new MutationObserver(function () { pose(nuit(), true); retient(); }).observe(racine, { attributes: true, attributeFilter: ["data-theme"] });

  /* La chaînette : on la tire (elle descend sous le doigt), on lâche, elle remonte et la lampe répond */
  var y0 = null, tiree = 0;
  function tire(v) { tiree = v; b.style.setProperty("--tire", v.toFixed(1) + "px"); }
  b.addEventListener("pointerdown", function (e) { if (e.button > 0) return; y0 = e.clientY; b.classList.add("tenue"); tire(5); try { b.setPointerCapture(e.pointerId); } catch (x) {} });
  b.addEventListener("pointermove", function (e) { if (y0 === null) return; tire(5 + 11 * (1 - Math.exp(-Math.max(0, e.clientY - y0) / 16))); });
  function lache() { if (y0 === null) return; y0 = null; b.classList.remove("tenue"); tire(0); }
  b.addEventListener("pointerup", lache); b.addEventListener("pointercancel", lache);
  b.addEventListener("click", function () {
    pose(b.getAttribute("aria-pressed") !== "true", true); retient();
    b.classList.remove("balance"); if (!calme.matches) { void b.offsetWidth; b.classList.add("balance"); }
  });
})();
