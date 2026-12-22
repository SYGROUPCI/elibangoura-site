/* elibangoura.com · La vie du hall : la lumière de Logroño, le polaroid suspendu, le carton d'entrée.
   S'ajoute à maison.js sans le modifier. */
(function () {
  "use strict";
  var racine = document.documentElement;
  var hall = document.getElementById("hall");
  var pola = document.querySelector(".pola");
  var calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!hall || !pola) return;

  /* ---------- 1. La lumière de Logroño ---------- */
  // Lever et coucher du soleil à Logroño, heure locale, mois par mois (à la demi-heure près, ça suffit)
  var SOLEIL = [[8.8, 18.1], [8.4, 18.75], [7.9, 19.6], [8.0, 20.85], [7.35, 21.35], [7.0, 21.75],
                [7.25, 21.7], [7.75, 21.15], [8.25, 20.35], [8.5, 19.2], [8.3, 18.0], [8.75, 17.85]];
  var LANGUE = { es: 1, en: 1, sus: 1 }[racine.lang] ? racine.lang : "fr";
  var PHRASE = {
    fr: { aube: "le jour se lève", jour: "portes ouvertes", doree: "l'heure dorée", nuit: "la Maison veille" },
    es: { aube: "amanece", jour: "puertas abiertas", doree: "la hora dorada", nuit: "la Maison vela" },
    en: { aube: "the day is breaking", jour: "doors open", doree: "golden hour", nuit: "the Maison keeps watch" },
    sus: { aube: "kuye iba", jour: "dɛe rabixi", doree: "nunmare xɛma", nuit: "Banxi a kɔɛ" }
  }[LANGUE];
  var forcee = null, essai = (location.search.match(/[?&]lumiere=(aube|jour|doree|nuit)/) || [])[1]; // ?lumiere=doree pour essayer
  var ligne = document.getElementById("heure");

  function maintenantLogrono() {
    var p = {};
    new Intl.DateTimeFormat({ fr: "fr-FR", es: "es-ES", en: "en-GB", sus: "en-GB" }[LANGUE], { timeZone: "Europe/Madrid", weekday: "long", hour: "2-digit", minute: "2-digit", month: "numeric", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { jour: LANGUE === "sus" ? { Monday: "Tɛnɛn", Tuesday: "Talata", Wednesday: "Arabaa", Thursday: "Alamisa", Friday: "Arijuma", Saturday: "Sibiti", Sunday: "Lahadi" }[p.weekday] : p.weekday, h: +p.hour + (+p.minute) / 60, mois: +p.month - 1 };
  }
  function lumiere() {
    var t = maintenantLogrono(), h = forcee == null ? t.h : forcee, s = SOLEIL[t.mois], moment;
    if (h >= s[0] - 0.5 && h < s[0] + 1.5) moment = "aube";
    else if (h >= s[0] + 1.5 && h < s[1] - 1.5) moment = "jour";
    else if (h >= s[1] - 1.5 && h < s[1] + 0.6) moment = "doree";
    else moment = "nuit";
    hall.setAttribute("data-lumiere", moment);
    ombre(h, s);
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    var deux = (mm < 10 ? "0" : "") + mm, debut = t.jour.charAt(0).toUpperCase() + t.jour.slice(1) + ", ";
    var tete = debut + { fr: hh + " h " + deux + " à Logroño : ", es: hh + ":" + deux + " en Logroño: ", en: hh + ":" + deux + " in Logroño: ", sus: hh + ":" + deux + " Logroño: " }[LANGUE], ciel = MOT && MOT[CIEL];
    ligne.innerHTML = tete + "<em>" + PHRASE[moment] + (ciel ? ", " + ciel : "") + "</em>";
    // Petit téléphone : si la phrase dépasse, on ne garde que le temps qu'il fait
    if (ciel) { var place = document.createRange(); place.selectNodeContents(ligne); place = place.getBoundingClientRect(); if (place.left < 6 || place.right > racine.clientWidth - 6) ligne.innerHTML = tete + "<em>" + ciel + "</em>"; }
    ligne.classList.add("vue");
  }
  // L'ombre du polaroid suit le soleil : longue le matin et le soir, courte à midi, simple veilleuse la nuit
  function ombre(h, s) {
    var jour = h > s[0] && h < s[1], midi = (s[0] + s[1]) / 2;
    var e = jour ? Math.sin(Math.PI * (h - s[0]) / (s[1] - s[0])) : 0; // hauteur du soleil, de 0 à 1
    var cote = jour ? (midi - h) / (midi - s[0]) : 0;                   // 1 le matin, -1 le soir
    hall.style.setProperty("--sx", (cote * -26).toFixed(1) + "px");
    hall.style.setProperty("--sy", (jour ? 8 + (1 - e) * 14 : 16).toFixed(1) + "px");
    hall.style.setProperty("--sb", (jour ? 14 + (1 - e) * 24 : 34).toFixed(1) + "px");
    hall.style.setProperty("--so", (jour ? 0.6 + e * 0.3 : 0.55).toFixed(2));
  }
  if (essai) { var s0 = SOLEIL[maintenantLogrono().mois]; forcee = { aube: s0[0] + 0.3, jour: (s0[0] + s0[1]) / 2, doree: s0[1] - 0.6, nuit: 23.4 }[essai]; }
  lumiere();
  setInterval(lumiere, 30000);
  addEventListener("resize", lumiere); if (document.fonts && document.fonts.ready) document.fonts.ready.then(lumiere);

  /* ---------- 2. Le polaroid suspendu ---------- */
  var lustre = document.createElement("span");
  lustre.className = "lustre";
  pola.querySelector(".pic").appendChild(lustre);

  var th = 0, w = 0, tenu = false, cibleTenue = 0, boucle = 0, avant = 0;
  var depart = null; // { angle du doigt, angle de la photo } au moment de la prise
  var tx = 0, ty = 0; // inclinaison du téléphone (ou position de la souris), de -1 à 1
  function pose() {
    pola.style.transform = "rotate(" + (-3 + th).toFixed(2) + "deg)";
    lustre.style.setProperty("--lx", (50 + th * 3.2 + tx * 34).toFixed(1) + "%");
    lustre.style.setProperty("--irise", Math.min(0.9, Math.abs(w) / 60 + Math.abs(th) / 30 + Math.abs(tx) * 0.35).toFixed(2));
  }
  function pas(t) {
    var dt = Math.min(0.033, (t - (avant || t)) / 1000 || 0.016); avant = t;
    if (tenu) { var nv = th + (cibleTenue - th) * 0.35; w = (nv - th) / Math.max(dt, 0.008); th = nv; }
    else { w += (-34 * th - 1.5 * w) * dt; th += w * dt; }
    pose();
    if (tenu || Math.abs(th) > 0.03 || Math.abs(w) > 0.05) boucle = requestAnimationFrame(pas);
    else { th = 0; w = 0; pose(); boucle = 0; avant = 0; }
  }
  function lance() { if (!boucle && !calme.matches) boucle = requestAnimationFrame(pas); }
  function pousse(deg) { if (calme.matches) return; th = deg; w = 0; lance(); }

  function pivot() {
    var r = pola.getBoundingClientRect();
    return [r.left + r.width * 0.24, r.top - r.height * 0.06];
  }
  function angleDoigt(e) { var p = pivot(); return -Math.atan2(e.clientX - p[0], e.clientY - p[1]) * 180 / Math.PI; }
  pola.addEventListener("pointerdown", function (e) {
    if (calme.matches) return;
    hall.classList.add("tient");
    tenu = true; depart = [angleDoigt(e), th]; cibleTenue = th;
    pola.classList.add("tenu");
    try { pola.setPointerCapture(e.pointerId); } catch (_) {}
    lance();
  });
  pola.addEventListener("pointermove", function (e) {
    if (!tenu) return;
    cibleTenue = Math.max(-38, Math.min(38, depart[1] + (angleDoigt(e) - depart[0])));
  });
  function lache() { if (!tenu) return; tenu = false; hall.classList.remove("tient"); pola.classList.remove("tenu"); w = Math.max(-260, Math.min(260, w)); lance(); }
  pola.addEventListener("pointerup", lache);
  pola.addEventListener("pointercancel", lache);

  // La profondeur : un voile flou passe entre le polaroid tenu et le reste du hall
  var voile = document.createElement("div");
  voile.className = "voile";
  voile.setAttribute("aria-hidden", "true");
  hall.appendChild(voile);

  // La lumière qui bouge : le reflet du polaroid et la brillance de la cire suivent l'inclinaison du téléphone
  var cireLumiere = document.getElementById("cire-lumiere"), prevu = 0;
  function incline(x, y) {
    tx = Math.max(-1, Math.min(1, x)); ty = Math.max(-1, Math.min(1, y));
    if (prevu) return;
    prevu = requestAnimationFrame(function () {
      prevu = 0;
      if (!boucle) pose();
      if (cireLumiere && !carton.hidden) { cireLumiere.setAttribute("x", (45 + tx * 55).toFixed(1)); cireLumiere.setAttribute("y", (35 + ty * 45).toFixed(1)); }
    });
  }
  var ecoute = false;
  function ecouteInclinaison() {
    if (ecoute || calme.matches) return; ecoute = true;
    window.addEventListener("deviceorientation", function (e) {
      if (e.gamma == null) return;
      incline(e.gamma / 25, (e.beta - 50) / 25);
    });
  }
  // Safari sur iPhone demande la permission, et seulement après un geste : on la demande en brisant le sceau ou en touchant le polaroid
  var demandee = false;
  function demandeInclinaison() {
    if (demandee || calme.matches) return; demandee = true;
    var D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === "function") {
      D.requestPermission().then(function (r) { if (r === "granted") ecouteInclinaison(); }).catch(function () {});
    } else ecouteInclinaison();
  }
  if (!(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function")) ecouteInclinaison();
  pola.addEventListener("click", demandeInclinaison);
  // Sur ordinateur, la souris tient lieu d'inclinaison
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("mousemove", function (e) {
      if (calme.matches) return;
      incline((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
    }, { passive: true });
  }

  // Au défilement sur téléphone, la photo vacille un peu, comme un cadre accroché
  var dernierY = window.scrollY;
  window.addEventListener("scroll", function () {
    var d = window.scrollY - dernierY; dernierY = window.scrollY;
    if (calme.matches || tenu || racine.getAttribute("data-mode") !== "tel") return;
    w += Math.max(-40, Math.min(40, d * 0.5)); lance();
  }, { passive: true });

  /* ---------- 3. Le carton d'entrée ---------- */
  var carton = document.getElementById("carton"), sceau = document.getElementById("sceau");
  var minuteur = 0, ouvert = false;
  function montreCarton() {
    ouvert = false;
    carton.hidden = false; carton.classList.remove("parti");
    sceau.classList.remove("appui", "brise");
    racine.classList.add("avec-carton");
    var c = carton.querySelector(".carton"); c.style.animation = "none"; void c.offsetWidth; c.style.animation = "";
  }
  function entre(vite) {
    if (ouvert) return; ouvert = true;
    clearTimeout(minuteur);
    try { localStorage.setItem("eb-carton", "1"); } catch (_) {}
    sceau.classList.add("brise");
    if (!vite) vibre([35, 30, 18]);
    setTimeout(function () {
      carton.classList.add("parti");
      setTimeout(function () { racine.classList.remove("avec-carton"); pousse(13); }, vite ? 300 : 900);
      setTimeout(function () { carton.hidden = true; }, 1700);
    }, vite ? 0 : 450);
  }
  // Le doigt sent la cire : de petits battements qui se rapprochent, puis la cassure.
  // (Android ; Safari sur iPhone ne propose pas la vibration aux sites : il ne se passe rien, sans erreur.)
  function vibre(motif) { if (!calme.matches && navigator.vibrate) { try { navigator.vibrate(motif); } catch (_) {} } }
  function appuie(e) {
    if (e) e.preventDefault();
    if (ouvert) return;
    sceau.classList.add("appui");
    vibre([12, 190, 8, 150, 10, 110, 12, 80, 14]);
    minuteur = setTimeout(function () { entre(false); }, calme.matches ? 0 : 850);
  }
  function relache() { if (ouvert) return; clearTimeout(minuteur); if (sceau.classList.contains("appui")) vibre(0); sceau.classList.remove("appui"); }
  sceau.addEventListener("pointerdown", appuie);
  sceau.addEventListener("pointerup", relache);
  sceau.addEventListener("pointerleave", relache);
  sceau.addEventListener("pointercancel", relache);
  sceau.addEventListener("pointerup", demandeInclinaison);
  sceau.addEventListener("click", demandeInclinaison);
  sceau.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  sceau.addEventListener("click", function (e) { if (e.detail === 0) entre(false); }); // clavier : Entrée ou Espace
  document.getElementById("sans-ceremonie").addEventListener("click", function () { demandeInclinaison(); entre(true); });

  // Le carton ne s'ouvre qu'à la première visite (le script en tête de page l'a déjà affiché)
  if (racine.classList.contains("avec-carton")) montreCarton(); else pousse(13);

  /* ---------- 4. Le ciel de Logroño sur le polaroid ---------- */
  // Quand il pleut à Logroño, des gouttes se posent sur la photo : chacune montre, renversé, ce qu'il y a autour d'elle, comme une vraie goutte.
  // Quand il neige, une petite couche de neige se pose sur le haut du cadre, et quelques flocons sur la photo.
  // En essai (localhost seulement) : ?ciel=pluie ou ?ciel=neige
  function alea(g) { return function () { g = g * 16807 % 2147483647; return g / 2147483647; }; }
  function pluie(pic, img) {
    var cv = document.createElement("canvas"), A = alea(20261222), gouttes = [];
    cv.className = "gouttes"; cv.setAttribute("aria-hidden", "true"); pic.appendChild(cv);
    // Des gouttes qui ne se chevauchent pas, et aucune sur le visage d'Eli
    for (var essais = 0; gouttes.length < 46 && essais < 2000; essais++) {
      var r = gouttes.length < 12 ? 0.016 + A() * 0.022 : gouttes.length < 26 ? 0.008 + A() * 0.008 : 0.003 + A() * 0.004, g = [0.04 + A() * 0.92, 0.03 + A() * 0.94, r, 1.04 + A() * 0.22, A() < 0.18 ? 0.06 + A() * 0.12 : 0];
      if (g[0] > 0.3 && g[0] < 0.7 && g[1] < 0.34) continue;           // le visage
      if (r > 0.012 && g[0] > 0.34 && g[0] < 0.66 && g[1] < 0.85) continue; // les grosses gouttes restent au bord, pas sur Eli
      if (gouttes.some(function (h) { return Math.hypot(h[0] - g[0], (h[1] - g[1]) * 1.3) < (h[2] + g[2]) * 1.6; })) continue;
      gouttes.push(g);
    }
    function dessine() {
      var w = pic.clientWidth, h = pic.clientHeight, d = Math.min(3, window.devicePixelRatio || 1);
      if (!w || !img.naturalWidth) return;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      var x = cv.getContext("2d"); x.scale(d, d);
      // La photo est posée comme en CSS : object-fit cover, object-position 50 % 12 %
      var nw = img.naturalWidth, nh = img.naturalHeight, k = Math.max(w / nw, h / nh), ox = (w - nw * k) * 0.5, oy = (h - nh * k) * 0.12;
      gouttes.forEach(function (g) {
        var cx = g[0] * w, cy = g[1] * h, r = g[2] * w, ry = r * g[3], champ = r * 6;
        // Une goutte qui a glissé laisse derrière elle une trace humide, à peine plus sombre
        if (g[4]) { var tl = g[4] * h, tr = x.createLinearGradient(cx, cy - tl, cx, cy);
          tr.addColorStop(0, "rgba(20,12,26,0)"); tr.addColorStop(1, "rgba(20,12,26,.16)");
          x.fillStyle = tr; x.beginPath(); x.moveTo(cx - r * 0.25, cy - tl); x.quadraticCurveTo(cx - r * 0.7, cy - tl * 0.4, cx - r * 0.62, cy); x.lineTo(cx + r * 0.62, cy); x.quadraticCurveTo(cx + r * 0.5, cy - tl * 0.5, cx + r * 0.1, cy - tl); x.fill(); }
        // L'ombre de la goutte sur le papier
        x.save(); x.filter = "blur(" + Math.max(0.6, r * 0.22).toFixed(1) + "px)"; x.fillStyle = "rgba(25,12,28,.24)";
        x.beginPath(); x.ellipse(cx + r * 0.22, cy + ry * 0.32, r, ry, 0, 0, 6.2832); x.fill(); x.restore();
        // La lentille : ce qui l'entoure, vu en grand angle et renversé
        x.save(); x.beginPath(); x.ellipse(cx, cy, r, ry, 0, 0, 6.2832); x.clip();
        x.translate(cx, cy); x.scale(-1, -1);
        x.drawImage(img, (cx - champ - ox) / k, (cy - champ * g[3] - oy) / k, 2 * champ / k, 2 * champ * g[3] / k, -r, -ry, 2 * r, 2 * ry);
        x.setTransform(d, 0, 0, d, 0, 0);
        // Le bord sombre, le cœur clair, et la lumière qui se rassemble en bas
        var gr = x.createRadialGradient(cx + r * 0.16, cy + ry * 0.2, r * 0.1, cx + r * 0.1, cy + ry * 0.12, r * 1.2);
        gr.addColorStop(0, "rgba(255,255,255,.1)"); gr.addColorStop(0.62, "rgba(255,255,255,0)"); gr.addColorStop(0.8, "rgba(30,18,36,.2)"); gr.addColorStop(1, "rgba(14,6,18,.62)");
        x.fillStyle = gr; x.fillRect(cx - r, cy - ry, 2 * r, 2 * ry);
        var ca = x.createRadialGradient(cx + r * 0.12, cy + ry * 0.58, 0, cx + r * 0.12, cy + ry * 0.58, r * 0.62);
        ca.addColorStop(0, "rgba(255,255,255,.38)"); ca.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = ca; x.fillRect(cx - r, cy - ry, 2 * r, 2 * ry);
        x.restore();
        // Le reflet de la fenêtre, en haut à gauche
        var hx = cx - r * 0.36, hy = cy - ry * 0.42, hr = Math.max(0.8, r * 0.24), sp = x.createRadialGradient(hx, hy, 0, hx, hy, hr * 1.3);
        sp.addColorStop(0, "rgba(255,255,255,.96)"); sp.addColorStop(0.45, "rgba(255,255,255,.55)"); sp.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = sp; x.beginPath(); x.ellipse(hx, hy, hr * 1.3, hr, -0.6, 0, 6.2832); x.fill();
      });
      cv.classList.add("la");
    }
    (img.decode ? img.decode() : Promise.resolve()).then(dessine, dessine);
    if (window.ResizeObserver) new ResizeObserver(function () { dessine(); }).observe(pic);
  }
  function neige(pola) {
    var cv = document.createElement("canvas"), A, pince = pola.querySelector(".pince");
    cv.className = "neige-pola"; cv.setAttribute("aria-hidden", "true"); pola.appendChild(cv);
    function dessine() {
      var w = pola.clientWidth, h = pola.clientHeight, d = Math.min(3, window.devicePixelRatio || 1), H = Math.max(7, w * 0.055), m = H * 2;
      if (!w) return;
      A = alea(6121);
      cv.style.top = -m + "px"; cv.style.height = (h + m) + "px";
      cv.width = Math.round(w * d); cv.height = Math.round((h + m) * d);
      var x = cv.getContext("2d"); x.scale(d, d);
      // La pince garde sa place : pas de neige dessous
      var p0 = -1, p1 = -1;
      if (pince) { var pr = pince.getBoundingClientRect(), qr = pola.getBoundingClientRect(); p0 = pince.offsetLeft - pince.offsetWidth * 0.5 - 3; p1 = p0 + pince.offsetWidth + 6; }
      // La couche de neige sur le haut du cadre : bombée, irrégulière, qui s'amincit aux bouts
      var haut = [];
      for (var i = 0; i <= 80; i++) { var u = i / 80, bout = Math.min(1, Math.min(u, 1 - u) * 9); haut.push(H * bout * (0.62 + 0.25 * Math.sin(u * 17 + 1) * Math.sin(u * 5) + 0.13 * A())); }
      x.save(); x.filter = "blur(1.4px)"; x.fillStyle = "rgba(60,50,80,.28)"; x.fillRect(w * 0.03, m - 0.5, w * 0.94, 3.2); x.restore();
      for (var n = 0; n < w * 22; n++) {
        var u = 0.02 + A() * 0.96, px = u * w; if (px > p0 && px < p1) continue;
        var e = haut[Math.round(u * 80)], y = m + 1 - Math.sqrt(A()) * e, rr = 0.8 + A() * 2.2, t = (m - y) / (e || 1);
        // Le haut de la couche prend la lumière, le bas est dans l'ombre bleutée
        var c = 214 + Math.round(Math.min(1, t * 1.4) * 38 + A() * 4);
        x.fillStyle = "rgba(" + (c - 12) + "," + (c - 5) + "," + Math.min(255, c + 6) + "," + (0.75 + A() * 0.25) + ")";
        x.beginPath(); x.arc(px, y, rr, 0, 6.2832); x.fill();
      }
      for (var s = 0; s < w * 0.18; s++) { var sx = 0.03 + A() * 0.94, sx2 = sx * w; if (sx2 > p0 && sx2 < p1) continue; x.fillStyle = "rgba(255,255,255," + (0.7 + A() * 0.3) + ")"; x.fillRect(sx2, m - A() * haut[Math.round(sx * 80)] * 0.9, 1, 1); }
      // Quelques flocons posés sur la photo et sur le cadre, à demi fondus
      for (var f = 0; f < 22; f++) {
        var fx = A() * w, fy = m + A() * h, fr = 0.6 + A() * 1.4;
        if (fx > w * 0.3 && fx < w * 0.7 && fy < m + h * 0.3) continue;
        x.save(); x.filter = "blur(" + (0.3 + A() * 0.5).toFixed(2) + "px)"; x.fillStyle = "rgba(250,252,255," + (0.65 + A() * 0.3) + ")";
        x.beginPath(); x.arc(fx, fy, fr, 0, 6.2832); x.fill(); x.restore();
      }
      cv.classList.add("la");
    }
    dessine();
    if (window.ResizeObserver) new ResizeObserver(function () { dessine(); }).observe(pola);
  }
  var MOT = { fr: { pluie: "il pleut", neige: "il neige" }, es: { pluie: "llueve", neige: "nieva" }, en: { pluie: "it's raining", neige: "it's snowing" }, sus: {} }[LANGUE], CIEL = "";
  (function () {
    var pola = document.querySelector(".pola"), pic = pola && pola.querySelector(".pic"), img = pic && pic.querySelector("img");
    if (!img) return;
    var force = location.hostname === "localhost" && (location.search.match(/[?&]ciel=(pluie|neige|autre)/) || [])[1];
    (force ? Promise.resolve({ ciel: force }) : fetch("/api/meteo").then(function (r) { return r.json(); })).then(function (j) {
      CIEL = j && j.ciel;
      if (CIEL === "pluie") pluie(pic, img); else if (CIEL === "neige") neige(pola); else return;
      hall.setAttribute("data-ciel", CIEL);
      lumiere();
    }).catch(function () {});
  })();
})();
/* ---------- « nouveau » : un mot à la main sur le monde qui vient de recevoir quelque chose ---------- */
(function () {
  var ajoute = false;
  [].forEach.call(document.querySelectorAll(".monde[data-neuf]"), function (m) {
    var cle = "eb-vu-" + m.getAttribute("data-monde"), date = m.getAttribute("data-neuf"), vu = "";
    try { vu = localStorage.getItem(cle) || ""; } catch (_) {}
    if (vu >= date) return;
    var k = m.querySelector(".k");
    if (!k) return;
    var mot = document.createElement("span");
    mot.className = "neuf-mot";
    mot.textContent = { es: "nuevo", en: "new", sus: "nɛnɛ" }[document.documentElement.lang] || "nouveau";
    k.appendChild(mot);
    m.classList.add("neuf");
    m.addEventListener("click", function () { try { localStorage.setItem(cle, date); } catch (_) {} });
    ajoute = true;
  });
  // Le mot allonge le nom : on laisse maison.js replacer les mondes pour qu'aucun ne touche le bord
  if (ajoute) window.dispatchEvent(new Event("resize"));
})();

/* Le mot du retour (22/12/2026) : qui revient après quelques heures trouve un petit mot écrit à la main sous le nom d'Eli.
   La date de la dernière venue reste dans ce navigateur (localStorage), rien ne part ailleurs. */
(function () {
  "use strict";
  var marque = document.querySelector(".hall .marque"), sous = marque && marque.querySelector(".sous");
  if (!sous) return;
  var L = { es: 1, en: 1, sus: 1 }[document.documentElement.lang] ? document.documentElement.lang : "fr";
  var avant = null, maintenant = Date.now();
  try { avant = JSON.parse(localStorage.getItem("eli-venue") || "null"); localStorage.setItem("eli-venue", JSON.stringify({ t: maintenant })); } catch (e) {}
  var force = location.hostname === "localhost" && /[?&]retour=1/.test(location.search);
  var ecart = avant && avant.t ? maintenant - avant.t : 0;
  if (!force && !(ecart > 4 * 36e5 && ecart < 90 * 864e5)) return;
  var mot = document.createElement("p");
  mot.className = "retour";
  mot.textContent = {
    fr: "Vous revoilà. Le fil vous attendait.",
    es: "Has vuelto. El hilo te esperaba.",
    en: "You're back. The yarn was waiting for you.",
    sus: "I bara gbilen. Gɛsɛ nu i mamɛma."
  }[L];
  sous.after(mot);
  window.dispatchEvent(new Event("resize"));
  requestAnimationFrame(function () { requestAnimationFrame(function () { mot.classList.add("vue"); }); });
})();
