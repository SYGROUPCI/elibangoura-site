/* elibangoura.com · La bande tricotée de chaque chantier (Sur le métier). Un vrai jersey, maille par maille, à la couleur du chantier.
   Sa longueur dit où en est le travail ; il reste sur l'aiguille tant qu'il n'est pas rabattu. Pas commencé : un bout de fil, rien d'autre.
   Dessin fixe : rien ne bouge, donc rien à couper quand on réduit les animations. */
(function () {
  "use strict";
  var cartes = [].slice.call(document.querySelectorAll(".pas .carte"));
  if (!cartes.length || !document.createElement("canvas").getContext) return;

  function rvb(h) { h = (h || "#5b2a86").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function teinte(c, f) { return "rgb(" + c.map(function (v) { return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); }).join(",") + ")"; }
  function alea(g) { return function () { g = (g * 16807) % 2147483647; return g / 2147483647; }; }

  function dessine(cv, c, fait, rabattu) {
    var w = cv.clientWidth, H = cv.clientHeight, d = Math.min(3, devicePixelRatio || 1);
    if (!w) return;
    cv.width = Math.round(w * d); cv.height = Math.round(H * d);
    var x = cv.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, H);
    var r = alea(7 + Math.round(fait * 13) + c[0]);
    var sw = 7.4, rh = 6.2, rangs = 5, haut = rangs * rh, y0 = (H - haut) / 2 - 1;
    var aiguille = rabattu ? 0 : 26, dispo = w - aiguille - 6;
    var long = fait <= 0 ? 0 : Math.max(sw * 4, dispo * Math.min(1, fait / 100));
    var cols = Math.floor(long / sw);
    long = cols * sw;

    if (!cols) { // pas encore commencé : un bout de fil qui ondule, avec son ombre
      var trace = function (dx, dy) { x.beginPath(); x.moveTo(4 + dx, H / 2 + dy); x.bezierCurveTo(w * .12 + dx, H * .1 + dy, w * .2 + dx, H * .95 + dy, w * .3 + dx, H * .45 + dy); x.bezierCurveTo(w * .36 + dx, H * .2 + dy, w * .4 + dx, H * .6 + dy, w * .44 + dx, H * .55 + dy); };
      x.lineCap = "round";
      x.save(); x.shadowColor = "rgba(40,22,30,.3)"; x.shadowBlur = 3; x.shadowOffsetX = 1.5; x.shadowOffsetY = 2.5;
      trace(0, 0); x.strokeStyle = teinte(c, -.35); x.lineWidth = 3.2; x.stroke(); x.restore();
      trace(0, 0); x.strokeStyle = teinte(c, -.35); x.lineWidth = 3.2; x.stroke();
      trace(0, 0); x.strokeStyle = teinte(c, 0); x.lineWidth = 2.2; x.stroke();
      trace(-.4, -.6); x.strokeStyle = teinte(c, .35); x.lineWidth = .7; x.setLineDash([2.2, 2.6]); x.stroke(); x.setLineDash([]);
      return;
    }

    // chaque maille du jersey : un V de deux jambes penchées, bombées, éclairées en haut à gauche.
    // 1re passe : la masse sombre de chaque jambe, avec l'ombre portée (shadowBlur marche aussi dans Safari)
    function jambes(peint) {
      for (var j = 0; j < rangs; j++) for (var i = 0; i < cols; i++) {
        var cx = i * sw + sw / 2, cy = y0 + j * rh + rh / 2;
        for (var s = -1; s <= 1; s += 2) {
          x.save(); x.translate(cx + s * sw * .2, cy); x.rotate(s * .52);
          peint(i, j, s);
          x.beginPath(); x.ellipse(0, 0, sw * .24, rh * .8, 0, 0, Math.PI * 2); x.fill();
          x.restore();
        }
      }
    }
    x.save(); x.shadowColor = "rgba(40,22,30,.34)"; x.shadowBlur = 3; x.shadowOffsetX = 1.5; x.shadowOffsetY = 2;
    x.fillStyle = teinte(c, -.6); jambes(function () {}); x.restore();
    // 2e passe : la laine elle-même, un peu plus étroite pour laisser le creux entre les jambes
    var nuance = []; for (var q = 0; q < cols * rangs * 2; q++) nuance.push((r() - .5) * .14);
    var nq = 0;
    jambes(function () {
      var v = nuance[nq++], g = x.createLinearGradient(-sw * .24, -rh * .5, sw * .24, rh * .6);
      g.addColorStop(0, teinte(c, .4 + v)); g.addColorStop(.42, teinte(c, .08 + v)); g.addColorStop(1, teinte(c, -.5));
      x.fillStyle = g; x.scale(.82, .94);
    });
    // la torsion du fil : un trait clair en biais sur chaque jambe
    x.lineWidth = .5; x.lineCap = "round";
    for (var j2 = 0; j2 < rangs; j2++) for (var i2 = 0; i2 < cols; i2++) for (var s2 = -1; s2 <= 1; s2 += 2) {
      x.save(); x.translate(i2 * sw + sw / 2 + s2 * sw * .2, y0 + j2 * rh + rh / 2); x.rotate(s2 * .52);
      x.strokeStyle = teinte(c, .6).replace("rgb", "rgba").replace(")", ",.5)");
      x.beginPath(); x.moveTo(-sw * .08, -rh * .42); x.lineTo(sw * .06, -rh * .1); x.moveTo(-sw * .07, rh * .02); x.lineTo(sw * .06, rh * .3); x.stroke();
      x.restore();
    }
    // le duvet de la laine : quelques fibres claires qui dépassent
    x.lineWidth = .35; x.strokeStyle = teinte(c, .55).replace("rgb", "rgba").replace(")", ",.45)");
    for (var f = 0; f < cols * 3; f++) {
      var fx = r() * long, fy = y0 + r() * haut, a = r() * 6.28;
      x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + Math.cos(a) * 2, fy + Math.sin(a) * 2 - 1, fx + Math.cos(a) * 3.4, fy + Math.sin(a) * 3.4); x.stroke();
    }

    if (rabattu) { // rabattu : une chaînette sur le bord droit
      for (var k = 0; k < rangs; k++) {
        var gy = y0 + k * rh + rh / 2, gg = x.createRadialGradient(long - 1.5, gy - 1, .2, long, gy, rh * .6);
        gg.addColorStop(0, teinte(c, .35)); gg.addColorStop(1, teinte(c, -.45));
        x.fillStyle = gg; x.beginPath(); x.ellipse(long, gy, 2.4, rh * .55, 0, 0, Math.PI * 2); x.fill();
      }
      return;
    }

    // l'aiguille en bois, qui porte les mailles vivantes, avec sa pointe et sa tête
    var ax = long + 1, ay0 = y0 - 7, ay1 = y0 + haut + 7, aw = 3.6;
        var b = x.createLinearGradient(ax - aw / 2, 0, ax + aw / 2, 0);
    b.addColorStop(0, "#7a5126"); b.addColorStop(.35, "#e4bf86"); b.addColorStop(.6, "#c3914f"); b.addColorStop(1, "#5e3b18");
    x.save(); x.shadowColor = "rgba(40,22,30,.34)"; x.shadowBlur = 3; x.shadowOffsetX = 2; x.shadowOffsetY = 2.5;
    x.fillStyle = b;
    x.beginPath(); x.moveTo(ax - aw / 2, ay0 + 4); x.lineTo(ax, ay0 - 2); x.lineTo(ax + aw / 2, ay0 + 4); x.lineTo(ax + aw / 2, ay1); x.lineTo(ax - aw / 2, ay1); x.closePath(); x.fill(); x.restore();
    var t = x.createRadialGradient(ax - 1.4, ay1 + 1.2, .3, ax, ay1 + 2.6, 4.4);
    t.addColorStop(0, "#f2d6a6"); t.addColorStop(.5, "#b98545"); t.addColorStop(1, "#5e3b18");
    x.fillStyle = t; x.beginPath(); x.arc(ax, ay1 + 2.6, 3.6, 0, Math.PI * 2); x.fill();
    // les boucles de laine qui passent par-dessus l'aiguille
    for (var m = 0; m < rangs; m++) {
      var ly = y0 + m * rh + rh / 2, lg = x.createLinearGradient(ax - 3, 0, ax + 3, 0);
      lg.addColorStop(0, teinte(c, -.4)); lg.addColorStop(.45, teinte(c, .3)); lg.addColorStop(1, teinte(c, -.5));
      x.fillStyle = lg; x.beginPath(); x.ellipse(ax, ly, 3.4, rh * .34, 0, 0, Math.PI * 2); x.fill();
    }
  }

  var bandes = cartes.map(function (carte) {
    var pas = carte.closest(".pas"), fait = +pas.dataset.fait || 0, rabattu = +pas.dataset.etape === 4 || fait >= 100;
    var cv = document.createElement("canvas"); cv.className = "bande"; cv.setAttribute("aria-hidden", "true");
    carte.appendChild(cv);
    return function () { dessine(cv, rvb(pas.dataset.c), fait, rabattu); };
  });
  function tout() { bandes.forEach(function (f) { f(); }); }
  tout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tout);
  if (window.ResizeObserver) new ResizeObserver(tout).observe(cartes[0]); else addEventListener("resize", tout);
})();
