/* elibangoura.com · La porte du hall (22/12/2026). Quand on entre dans un monde, on entend le loquet, puis la porte de bois qui s'ouvre.
   Le son fait partie du site, sans bouton ni question (Khalil, 22/12/2026). Il ne part que d'un geste du visiteur, jamais tout seul.
   Il est fabriqué ici (Web Audio), sans fichier enregistré. Un monde qui n'est pas encore ouvert : le loquet résiste, la porte reste fermée. */
(function () {
  "use strict";
  var AC = window.AudioContext || window.webkitAudioContext, ctx = null;
  if (!AC) return;

  function audio() {
    if (!ctx) ctx = new AC();
    if (ctx.state !== "running") ctx.resume();
    return ctx;
  }
  function bruit(c, duree) {
    var n = Math.round(c.sampleRate * duree), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(); s.buffer = buf; return s;
  }
  // Le loquet : un petit choc de métal, deux notes claires qui s'éteignent vite
  function loquet(c, t, fort, sortie) {
    var s = bruit(c, .03), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = 1.2;
    g.gain.setValueAtTime(.55 * fort, t); g.gain.exponentialRampToValueAtTime(.001, t + .028);
    s.connect(f); f.connect(g); g.connect(sortie); s.start(t); s.stop(t + .03);
    [1870, 2930, 4410].forEach(function (hz, k) {
      var o = c.createOscillator(), og = c.createGain();
      o.frequency.value = hz; og.gain.setValueAtTime((.09 - k * .025) * fort, t); og.gain.exponentialRampToValueAtTime(.0005, t + .09 + k * .02);
      o.connect(og); og.connect(sortie); o.start(t); o.stop(t + .14);
    });
  }
  // Le grincement doux des gonds : un frottement qui accroche et relâche, filtré par le bois
  function grince(c, t, sortie) {
    var o = c.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(118, t); o.frequency.linearRampToValueAtTime(164, t + .32); o.frequency.linearRampToValueAtTime(132, t + .62);
    var acc = c.createGain(); acc.gain.value = 0;
    var lfo = c.createOscillator(); lfo.type = "square"; lfo.frequency.setValueAtTime(28, t); lfo.frequency.linearRampToValueAtTime(41, t + .6);
    var lg = c.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(acc.gain);
    var b1 = c.createBiquadFilter(); b1.type = "bandpass"; b1.frequency.value = 780; b1.Q.value = 4;
    var b2 = c.createBiquadFilter(); b2.type = "bandpass"; b2.frequency.value = 1450; b2.Q.value = 6;
    var env = c.createGain();
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(.2, t + .1); env.gain.setValueAtTime(.2, t + .42); env.gain.exponentialRampToValueAtTime(.001, t + .7);
    o.connect(acc); acc.connect(b1); acc.connect(b2); b1.connect(env); b2.connect(env); env.connect(sortie);
    o.start(t); lfo.start(t); o.stop(t + .72); lfo.stop(t + .72);
  }
  // L'air de la pièce qui entre quand la porte s'ouvre
  function souffle(c, t, sortie) {
    var s = bruit(c, .9), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "lowpass"; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + .5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .35); g.gain.exponentialRampToValueAtTime(.001, t + .88);
    s.connect(f); f.connect(g); g.connect(sortie); s.start(t); s.stop(t + .9);
  }
  function joue(futur) {
    var c = audio(), t = c.currentTime + .02, sortie = c.createGain();
    sortie.gain.value = .5; sortie.connect(c.destination);
    if (futur) { loquet(c, t, 1, sortie); loquet(c, t + .12, .7, sortie); loquet(c, t + .21, .45, sortie); return; }
    loquet(c, t, 1, sortie); grince(c, t + .16, sortie); souffle(c, t + .2, sortie);
  }

  document.addEventListener("eli-porte", function (e) { try { joue(e.detail && e.detail.futur); } catch (x) {} });
})();
