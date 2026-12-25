/* elibangoura.com · La Maison
   Grand écran : les mondes en couronne autour du polaroid, un fil de laine vers chacun.
   Téléphone : en deux temps. Le premier écran est tout à elle (grande photo) ; un geste vers le bas,
   et le fil descend le long du bord, un monde par étage.
   Les fils pendent un peu, respirent doucement, et se tendent quand on touche un monde.
   Sans ce script, le hall reste une simple liste de liens. */
(function () {
  "use strict";
  var racine = document.documentElement;
  var hall = document.getElementById("hall");
  var svg = document.getElementById("fils");
  var coeur = document.getElementById("coeur");
  var portail = document.getElementById("portail");
  if (!hall || !svg || !coeur || !portail) return;

  var NS = "http://www.w3.org/2000/svg";
  var BRINS = ["yp-ombre", "yp-duvet", "yp-ame", "yp-torsade", "yp-reflet"];
  var mondes = Array.prototype.slice.call(document.querySelectorAll(".monde"));
  var calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fils = [];   // un par monde : { brins, o, e, c (point de contrôle de base), mou, tension, cible, vertical }
  var extras = []; // téléphone : le fil qui descend du haut jusqu'à la pince, et la queue du fil en bas
  var anime = 0, mode = "", largeurVue = 0, debutMondes = 0, finHall = 0;

  // Un seul tracé par fil, que les cinq brins (ombre, duvet, âme, torsade, reflet) réutilisent :
  // à chaque souffle on ne met à jour qu'un chemin au lieu de cinq.
  var defs = document.createElementNS(NS, "defs"), nFils = 0;
  svg.appendChild(defs);
  function cree(classe) {
    var g = document.createElementNS(NS, "g");
    if (classe) g.setAttribute("class", classe);
    var trace = document.createElementNS(NS, "path"), id = "fil-trace-" + (nFils++);
    trace.setAttribute("id", id);
    trace.setAttribute("class", "fil-trace");
    defs.appendChild(trace);
    BRINS.forEach(function (c) {
      var u = document.createElementNS(NS, "use");
      u.setAttribute("href", "#" + id);
      u.setAttribute("class", "yp " + c);
      g.appendChild(u);
    });
    svg.appendChild(g);
    return { g: g, brins: [trace], o: [0, 0], e: [0, 0], c: null, mou: 0, tension: 0, cible: 0, vertical: false };
  }
  extras.push(cree(""), cree(""));
  mondes.forEach(function (m) { fils.push(cree(m.classList.contains("futur") ? "futur-fil" : "")); });
  // Le brin du dernier passage : au retour, un petit bout de laine dépasse du nœud du monde ouvert la dernière fois
  var brin = null;
  try {
    var dejaVu = JSON.parse(localStorage.getItem("eli-brin") || "null");
    if (dejaVu && Date.now() - dejaVu.t < 30 * 864e5) mondes.forEach(function (m, i) { if (!brin && m.getAttribute("href") === dejaVu.h) { brin = cree("brin-passage"); brin.k = i; } });
  } catch (e) {}
  function cheminBrin(t, vivant) {
    var f = fils[brin.k], e = f.e, vx = f.o[0] - e[0], vy = f.o[1] - e[1], l = Math.hypot(vx, vy) || 1;
    vx /= l; vy /= l; // vers la photo
    // Il pend : à angle droit du fil, du côté du bas, et un peu vers la photo, jamais vers le nom
    var px = -vy, py = vx;
    if (py < -0.01 || (Math.abs(py) <= 0.01 && (mode === "tel" ? px > 0 : px < 0))) { px = -px; py = -py; }
    var dx = px + vx * 0.6, dy = py + vy * 0.6, n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    if (mode === "tel") { dx = -0.5; dy = 0.87; } // téléphone : le fil descend le long du bord, le brin pend à côté, dans la marge
    var qx = -dy, qy = dx, s = vivant ? Math.sin(t / 2100 + brin.k) * 1.6 : 0, L = mode === "tel" ? 26 : 21;
    function pt(a, b) { return (e[0] + dx * a + qx * b).toFixed(1) + "," + (e[1] + dy * a + qy * b).toFixed(1); }
    return "M" + pt(0, 0) + " C" + pt(L * 0.45, 0) + " " + pt(L * 0.75, 4 + s) + " " + pt(L, 2 + s * 1.4);
  }

  function rel(el) {
    var r = el.getBoundingClientRect(), h = hall.getBoundingClientRect();
    return [r.left - h.left + r.width / 2, r.top - h.top + r.height / 2];
  }
  function hauteurVue() { return racine.clientHeight || window.innerHeight; }

  // Disposition
  function dispose() { disposeAvec(false); }
  function disposeAvec(uneColonne) {
    var W = hall.clientWidth, n = mondes.length, H = hauteurVue();
    // uneColonne : l'écran est trop bas pour deux colonnes (téléphone en paysage, ordinateur très zoomé)
    mode = W < 600 || uneColonne ? "tel" : (H < 560 ? "colonnes" : "couronne");
    racine.setAttribute("data-mode", mode);
    hall.setAttribute("data-mode", mode);
    largeurVue = W;

    if (mode === "tel") hall.style.height = (2 * H) + "px"; else hall.style.height = "";
    var hC = coeur.offsetHeight;
    var cx = W / 2, cy = mode === "tel" ? H * 0.42 : (mode === "colonnes" ? H * 0.54 : H * 0.5);
    if (mode === "tel") {
      var basMarque = document.querySelector(".marque").getBoundingClientRect().bottom - hall.getBoundingClientRect().top;
      cy = Math.max(cy, basMarque + 40 + hC * 0.66); // la pince ne mord jamais sur l'en-tête
    }
    coeur.style.left = cx + "px";
    coeur.style.top = cy + "px";
    hall.style.setProperty("--spot-y", Math.round(cy / (mode === "tel" ? 2 * H : H) * 100) + "%");
    hall.style.setProperty("--bas-photo", (cy + hC / 2) + "px");

    var rx = Math.min(W * 0.36, Math.max(470, W * 0.27)), ry = Math.min(H * 0.30, Math.max(270, H * 0.25)); // grand écran : la couronne s'ouvre
    var bordFil = 44; // téléphone : le fil descend à 44 px du bord gauche
    // La place que prennent vraiment les noms, l'en-tête et la ligne d'heure : rien ne doit se toucher,
    // même dans une fenêtre basse ou très zoomée (ordinateur à 200-500 %).
    var hM = 0; mondes.forEach(function (m) { hM = Math.max(hM, m.offsetHeight); });
    var hautHall = hall.getBoundingClientRect().top;
    var motRetour = document.querySelector(".marque .retour"), basEntete = (motRetour && motRetour.offsetHeight ? motRetour : document.querySelector(".marque .sous")).getBoundingClientRect().bottom - hautHall; // le mot du retour compte dans l'en-tête
    if (mode === "couronne") {
      // Le monde du haut (nom au-dessus du nœud) reste sous l'en-tête ; ceux du bas restent au-dessus de l'heure.
      ry = Math.max(60, Math.min(ry, cy - basEntete - hM + 1, (H - 84 - hM - cy) / 0.91 - 4));
    }
    var debutCol = Math.max(H * 0.24, basEntete + 10 + hM / 2), etendueCol = Math.max(0, Math.min(H * 0.56, H - 96 - hM / 2 - debutCol));
    if (mode === "colonnes" && etendueCol / Math.max(1, Math.ceil(n / 2) - 1) < hM + 6) return disposeAvec(true);
    // Téléphone : les mondes commencent sous la photo et son texte, et gardent toujours un étage chacun ;
    // si l'écran est trop bas pour tout tenir, la page s'allonge au lieu de les tasser.
    var premierTel = 0, pasTel = 0;
    debutMondes = H; finHall = mode === "tel" ? 2 * H : 0;
    var titreMondes = document.querySelector(".titre-mondes");
    if (mode === "tel") {
      var seuil = document.querySelector(".seuil");
      // Écran large en une colonne (paysage, zoom) : le texte se range sous la photo, le fil passe à sa gauche
      if (seuil) seuil.style.left = W >= 600 ? Math.round(cx - coeur.offsetWidth / 2) + "px" : "";
      var basSeuil = seuil ? seuil.getBoundingClientRect().bottom - hautHall : 0;
      debutMondes = Math.max(H * 0.72, basSeuil + 24); // la lampe pointe dès le premier écran
      pasTel = Math.max(H * 0.68 / (n - 1), hM + 14);
      // La lampe pend au-dessus du titre « Les mondes de la Maison » : elle éclaire l'entrée des mondes (112 px pour elle)
      premierTel = debutMondes + 112 + Math.max(H * 0.13, 80 + hM / 2);
      finHall = Math.max(debutMondes + H, premierTel + (n - 1) * pasTel + hM / 2 + 40);
      var cran2 = document.querySelector(".cran-2"); if (cran2) cran2.style.top = debutMondes + "px";
      hall.style.height = finHall + "px";
      if (titreMondes) titreMondes.style.top = (debutMondes + 166) + "px";
      hall.style.setProperty("--titre-y", (debutMondes + 166) + "px");
      // Le défilement « aimanté » en deux écrans ne vaut que si tout tient dans deux écrans
      racine.style.scrollSnapType = finHall > debutMondes + H + 1 ? "none" : "";
    } else {
      if (titreMondes) titreMondes.style.top = "";
      var seuilL = document.querySelector(".seuil"); if (seuilL) seuilL.style.left = "";
      racine.style.scrollSnapType = "";
    }
    mondes.forEach(function (m, i) {
      var x, y, cote = "";
      if (mode === "tel") {
        cote = "cote-d";
        x = bordFil;
        y = premierTel + i * pasTel;
      } else if (mode === "colonnes") {
        var gauche = i < Math.ceil(n / 2), rang = gauche ? i : i - Math.ceil(n / 2), nb = gauche ? Math.ceil(n / 2) : Math.floor(n / 2);
        cote = gauche ? "cote-g" : "cote-d";
        x = W * (gauche ? 0.31 : 0.69);
        y = debutCol + rang * etendueCol / Math.max(1, nb - 1);
      } else {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        x = cx + Math.cos(a) * rx;
        y = cy + Math.sin(a) * ry;
        // Le nom se met du côté opposé à l'arrivée du fil, pour ne jamais être traversé
        if (Math.abs(Math.cos(a)) * rx > Math.abs(Math.sin(a)) * ry * 1.4) cote = x < cx ? "cote-g" : "cote-d";
        else if (y < cy) cote = "dessus";
      }
      m.classList.remove("cote-g", "cote-d", "dessus");
      if (cote) m.classList.add(cote);
      m.style.left = x + "px";
      m.style.top = y + "px";
      // Grand écran : un nom trop long ne doit jamais toucher le bord (le fil suit, il part du nœud)
      if (mode !== "tel") {
        var b = m.getBoundingClientRect(), h = hall.getBoundingClientRect(), marge = 18;
        var depasse = (b.right - h.left) - (W - marge), manque = marge - (b.left - h.left);
        if (depasse > 0) m.style.left = (x - depasse) + "px";
        else if (manque > 0) m.style.left = (x + manque) + "px";
      }
    });

    var c = rel(coeur);
    if (mode === "tel") {
      // Un seul fil continu : il tombe du haut jusqu'à la pince, passe derrière la photo,
      // glisse vers le bord gauche et descend en nouant chaque monde.
      var pince = rel(coeur.querySelector(".pince"));
      // Le fil part d'un petit clou sous l'en-tête : il ne traverse plus ni le nom ni l'heure
      extras[0].o = [pince[0] - 3, basMarque + 12]; hall.style.setProperty("--clou-x", (pince[0] - 3) + "px"); hall.style.setProperty("--clou-y", (basMarque + 12) + "px"); extras[0].e = [pince[0], pince[1] - 8]; extras[0].c = null; extras[0].vertical = true;
      mondes.forEach(function (m, i) {
        var f = fils[i];
        f.e = rel(m.querySelector(".noeud"));
        // Un monde pas encore noué glisse de quelques pixels : le nœud finit toujours sur le bord du fil,
        // on vise donc cette place, sans la mesurer en plein mouvement (Safari s'y trompait de 8 px).
        f.e[0] = bordFil;
        if (i === 0) {
          f.o = [c[0], c[1]];
          f.c = [bordFil - 6, cy + hC / 2 + 70];
          f.vertical = false;
        } else {
          f.o = fils[i - 1].e.slice();
          f.c = null;
          f.vertical = true;
        }
        f.mou = 7;
      });
      var der = fils[n - 1].e;
      extras[1].o = der.slice(); extras[1].e = [bordFil + 2, finHall + 20]; extras[1].c = null; extras[1].vertical = true;
      extras.forEach(function (x) { x.g.style.display = ""; x.mou = 6; });
    } else {
      extras.forEach(function (x) { x.g.style.display = "none"; });
      mondes.forEach(function (m, i) {
        var f = fils[i];
        f.o = [c[0] + (i - (n - 1) / 2) * 4, c[1] + 10];
        f.e = rel(m.querySelector(".noeud"));
        f.c = null;
        f.vertical = false;
        var dx = f.e[0] - f.o[0], dy = f.e[1] - f.o[1];
        f.mou = Math.min(70, Math.sqrt(dx * dx + dy * dy) * 0.14);
      });
    }
    trace(respire || 0);
    devide();
  }

  // Téléphone : en passant du premier au second écran, le fil se déroule avec le pouce
  // et noue les mondes un par un (on découvre le dessin de haut en bas).
  // Le bout du fil ne saute pas de pixel en pixel : il rejoint le doigt en douceur, image après image.
  // Rien n'est redessiné : une fenêtre glisse sur la laine déjà peinte, et la laine glisse à l'envers dedans.
  var fenetre = document.createElement("div"), bout = null, vise = 0, deroule = 0, avantFil = 0, dernierDoigt = 0;
  fenetre.className = "fils-fenetre"; fenetre.setAttribute("aria-hidden", "true");
  svg.parentNode.insertBefore(fenetre, svg); fenetre.appendChild(svg);
  function devide() {
    if (mode !== "tel") { cancelAnimationFrame(deroule); deroule = 0; bout = null; fenetre.style.transform = svg.style.transform = ""; if (laine) laine.toile.style.transform = attache.toile.style.transform = ""; mondes.forEach(function (m) { m.classList.remove("pas-noue"); }); return; }
    var H = hauteurVue(), haut = (parseFloat(hall.style.getPropertyValue("--bas-photo")) || H * 0.6) - 100, fin = finHall || 2 * H;
    // Le bout du fil attend 100 px derrière la photo : même quand elle se balance fort, on ne le voit pas coupé
    var p = calme.matches ? 1 : Math.max(0, Math.min(1, window.scrollY / ((fin - H) * 0.92)));
    vise = haut + p * (fin + 40 - haut);
    if (bout === null || calme.matches) { bout = vise; poseBout(); }
    else if (!deroule && bout !== vise) { avantFil = 0; deroule = requestAnimationFrame(suis); }
  }
  function suis(t) {
    var dt = avantFil ? Math.min(100, t - avantFil) : 16.7; avantFil = t;
    bout += (vise - bout) * (1 - Math.exp(-dt / 85));
    if (Math.abs(vise - bout) < 0.2) bout = vise;
    poseBout();
    deroule = bout === vise ? 0 : requestAnimationFrame(suis);
  }
  function poseBout() {
    var cache = Math.max(0, finHall - bout);
    fenetre.style.transform = "translate3d(0," + (-cache).toFixed(2) + "px,0)";
    svg.style.transform = "translate3d(0," + cache.toFixed(2) + "px,0)";
    if (laine) laine.toile.style.transform = attache.toile.style.transform = svg.style.transform;
    mondes.forEach(function (m) { var loin = parseFloat(m.style.top) > bout - 8; if (loin !== m.classList.contains("pas-noue")) m.classList.toggle("pas-noue", loin); });
  }
  window.addEventListener("scroll", function () { if (mode === "tel") { dernierDoigt = performance.now(); devide(); } }, { passive: true });

  // Le tracé : une courbe qui pend sous son propre poids (ou ondule doucement quand le fil descend)
  function chemin(f, t, i, vivant, dt) {
    // La tension suit le temps réel (et non le nombre d'images) : aussi vive sur un ordinateur lent
    f.tension += (f.cible - f.tension) * (1 - Math.pow(0.86, (dt || 16.7) / 16.7));
    if (Math.abs(f.cible - f.tension) < 0.001) f.tension = f.cible;
    var souffle = vivant ? Math.sin(t / 1700 + i * 1.3) * 3 : 0;
    var pend = (f.mou + souffle) * (1 - 0.85 * f.tension);
    var mx, my;
    if (f.c) { mx = f.c[0] + souffle * (1 - f.tension); my = f.c[1]; }
    else if (f.vertical) { mx = (f.o[0] + f.e[0]) / 2 + (i % 2 ? pend : -pend); my = (f.o[1] + f.e[1]) / 2; }
    else { mx = (f.o[0] + f.e[0]) / 2; my = (f.o[1] + f.e[1]) / 2 + pend; }
    return "M" + f.o[0].toFixed(1) + "," + f.o[1].toFixed(1) + " Q" + mx.toFixed(1) + "," + my.toFixed(1) + " " + f.e[0].toFixed(1) + "," + f.e[1].toFixed(1);
  }
  function trace(t, dt) {
    var vivant = !calme.matches;
    fils.concat(mode === "tel" ? extras : []).forEach(function (f, i) {
      var d = f.d = chemin(f, t, i, vivant, dt);
      for (var k = 0; k < f.brins.length; k++) f.brins[k].setAttribute("d", d);
    });
    if (brin) brin.brins[0].setAttribute("d", cheminBrin(t, vivant));
    if (laine) peint();
  }
  function peint() { laine.dessine(); if (attache && mode === "tel") attache.dessine(); }

  // La vraie laine (laine.js), peinte par-dessus les tracés ; sans carte graphique, les tracés suffisent
  var laine = null, attache = null, teintes = null;
  function teinte() { var L = window.ebLaine.couleur, st = getComputedStyle(hall); teintes = [L(st.getPropertyValue("--fil")), L(st.getPropertyValue("--fil-futur"))]; }
  function courbe(f) {
    if (!f.d) return []; // la laine est arrivée avant le premier tracé
    var n = f.d.match(/-?[\d.]+/g).map(Number), N = Math.max(8, Math.min(64, Math.ceil(Math.hypot(n[4] - n[0], n[5] - n[1]) / 9))), p = [], i, u, w;
    for (i = 0; i <= N; i++) { u = i / N; w = 1 - u; p.push([w * w * n[0] + 2 * w * u * n[2] + u * u * n[4], w * w * n[1] + 2 * w * u * n[3] + u * u * n[5]]); }
    return p;
  }
  if (window.ebLaine) {
    // Téléphone : deux petites toiles (la bande du bord où descend le fil, et le bout qui tient la pince) au lieu d'une toile de deux écrans
    laine = window.ebLaine(svg, function () { return mode === "tel" ? [0, Math.floor(extras[0].e[1]), 88, Math.ceil(finHall - extras[0].e[1])] : [0, 0, hall.clientWidth, hall.clientHeight]; }, function () {
      if (!teintes) teinte();
      var l = fils.concat(mode === "tel" ? [extras[1]] : []).map(function (f, i) { var x = i < fils.length && mondes[i].classList.contains("futur"); return { p: courbe(f), e: x ? 0.52 : 1, c: teintes[x ? 1 : 0], o: x ? 0.8 : 1, k: i }; });
      var o = brin && parseFloat(getComputedStyle(brin.g).opacity);
      if (o > 0.02) l.push({ p: window.ebLaine.points(brin.brins[0], 14), e: 0.9, c: teintes[0], o: o, libre: true, k: 9 });
      return l;
    });
    if (laine) {
      laine.toile.classList.add("fils");
      attache = window.ebLaine(svg, function () { var a = extras[0].o, b = extras[0].e; return [Math.floor(Math.min(a[0], b[0]) - 24), Math.floor(a[1] - 14), Math.ceil(Math.abs(a[0] - b[0]) + 48), Math.ceil(Math.max(8, b[1] - a[1]) + 34)]; }, function () {
        if (!teintes) teinte();
        return mode === "tel" ? [{ p: courbe(extras[0]), e: 1, c: teintes[0], o: 1, k: 7 }] : [];
      });
      attache.toile.classList.add("fils");
      new MutationObserver(function () { teintes = null; peint(); }).observe(racine, { attributes: true, attributeFilter: ["data-theme"] });
      new MutationObserver(function () { teintes = null; peint(); }).observe(hall, { attributes: true, attributeFilter: ["data-saison"] });
    }
  }

  // La respiration des fils est très lente (3 px en 5 s) : 20 images par seconde suffisent à l'œil.
  // Dès qu'un fil se tend ou se relâche, on repasse à chaque image. Le processeur reste au calme.
  var dernierTrace = 0, respire = 0;
  function boucle(t) {
    var bouge = fils.some(function (f) { return f.cible !== f.tension; });
    // Derrière le carton d'entrée, personne ne voit les fils : on laisse toute la place au sceau
    if (racine.classList.contains("avec-carton") && dernierTrace) { anime = requestAnimationFrame(boucle); return; }
    // Pendant qu'on fait défiler, les fils retiennent leur souffle : tout le téléphone est au mouvement
    if (!bouge && mode === "tel" && (deroule || t - dernierDoigt < 160)) { dernierTrace = t; anime = requestAnimationFrame(boucle); return; }
    if (bouge || t - dernierTrace >= 50) { var dt = Math.min(100, t - (dernierTrace || t)); respire += dt; trace(respire, dt); dernierTrace = t; }
    anime = requestAnimationFrame(boucle);
  }
  function demarre() {
    cancelAnimationFrame(anime);
    if (!calme.matches && !document.hidden) anime = requestAnimationFrame(boucle);
  }

  // Toucher un monde : le fil se tend, un cercle s'ouvre sur son atmosphère
  function ouvre(m, i) {
    var r = m.querySelector(".noeud").getBoundingClientRect(); // repère de l'écran (le portail est fixe)
    var futur = m.classList.contains("futur");
    portail.style.setProperty("--x", (r.left + r.width / 2) + "px");
    portail.style.setProperty("--y", (r.top + r.height / 2) + "px");
    portail.setAttribute("data-monde", m.dataset.monde || "");
    portail.style.setProperty("--fond", m.dataset.fond);
    portail.style.setProperty("--encre", m.dataset.encre);
    document.getElementById("portail-k").textContent = m.querySelector(".k").textContent;
    document.getElementById("portail-titre").textContent = m.querySelector(".t").textContent;
    document.getElementById("portail-p").textContent = m.dataset.p || "";
    document.getElementById("portail-etat").textContent = (futur ? { es: "Pronto", en: "Soon" } : { es: "Entrando…", en: "Stepping in…" })[document.documentElement.lang] || (futur ? "Bientôt" : "Entrée…");
    portail.classList.toggle("depart", !futur);
    document.dispatchEvent(new CustomEvent("eli-porte", { detail: { futur: futur } })); // porte.js : le son de la porte
    fils[i].cible = 1;
    if (!futur) try { localStorage.setItem("eli-brin", JSON.stringify({ h: m.getAttribute("href"), t: Date.now() })); } catch (e) {}
    portail.setAttribute("aria-hidden", "false");
    requestAnimationFrame(function () { portail.classList.add("ouvert"); });
    if (futur) setTimeout(function () { document.getElementById("portail-retour").focus(); }, 900);
    else setTimeout(function () { window.location.href = m.href; }, calme.matches ? 0 : 950);
  }
  function ferme() {
    portail.classList.remove("ouvert", "depart");
    portail.setAttribute("aria-hidden", "true");
    fils.forEach(function (f) { f.cible = 0; });
  }

  mondes.forEach(function (m, i) {
    m.style.setProperty("--i", i);
    m.addEventListener("pointerenter", function () { fils[i].cible = 1; });
    m.addEventListener("pointerleave", function () { if (!portail.classList.contains("ouvert")) fils[i].cible = 0; });
    m.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // nouvel onglet : on laisse faire
      e.preventDefault();
      ouvre(m, i);
    });
  });
  /* La page suivante se charge dès que le doigt se pose sur la porte (sw.js la garde quelques secondes), et sa première photo pendant qu'on visite le hall */
  function avance(e) {
    var m = e.target.closest && e.target.closest("a.monde.ouvert"), s = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (m && s) s.postMessage({ avance: m.href });
  }
  hall.addEventListener("pointerdown", avance, { passive: true }); hall.addEventListener("click", avance);
  function photos() { [].forEach.call(document.querySelectorAll("a.monde[data-photo]"), function (m) { new Image().src = m.getAttribute("data-photo"); }); }
  if (!(navigator.connection && navigator.connection.saveData)) {
    if (document.readyState === "complete") setTimeout(photos, 1200); else window.addEventListener("load", function () { setTimeout(photos, 1200); });
  }

  document.getElementById("portail-retour").addEventListener("click", ferme);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && portail.classList.contains("ouvert")) ferme(); });

  var suivre = document.querySelector(".suivre");
  if (suivre) suivre.addEventListener("click", function () {
    window.scrollTo({ top: debutMondes || hauteurVue(), behavior: calme.matches ? "auto" : "smooth" });
  });

  window.addEventListener("pageshow", function (e) { if (e.persisted) { ferme(); demarre(); } });
  document.addEventListener("visibilitychange", demarre);
  if (calme.addEventListener) calme.addEventListener("change", demarre);

  // Sur iPhone, la barre d'adresse change la hauteur pendant qu'on fait défiler :
  // en mode téléphone on ne recalcule que si la largeur change (rotation).
  var attente;
  window.addEventListener("resize", function () {
    if (mode === "tel" && hall.clientWidth === largeurVue) return;
    cancelAnimationFrame(attente);
    attente = requestAnimationFrame(dispose);
  });

  dispose();
  demarre();
  requestAnimationFrame(function () { requestAnimationFrame(function () { hall.classList.add("pret"); }); });
  var img = coeur.querySelector("img");
  if (img && !img.complete) img.addEventListener("load", dispose);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dispose);
  // Une police ou une feuille de style arrivée en retard change la hauteur des textes : on remet tout en place
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", dispose);
  if (document.readyState !== "complete") window.addEventListener("load", dispose);
})();
