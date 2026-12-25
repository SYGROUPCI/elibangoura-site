/* elibangoura.com · Hors ligne : les pages déjà visitées restent lisibles quand le réseau tombe (dans le train, à la campagne).
   Le réseau passe toujours en premier : une page en ligne est toujours la plus récente. La mémoire ne sert que sans réseau.
   Jamais gardés : l'atelier, les formulaires et tout ce qui passe par /api/. */
"use strict";
const PAGES = "eb-pages-1", FIXES = "eb-fixes-1", MAX_PAGES = 40;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== PAGES && k !== FIXES) await caches.delete(k);
  await self.clients.claim();
})()));

const TEXTE = {
  fr: ["Pas de réseau", "La laine attend la connexion.", "Les pages déjà ouvertes restent lisibles. Celle-ci reviendra avec le réseau.", "Revenir au hall", "/"],
  es: ["Sin conexión", "La lana espera la conexión.", "Las páginas ya abiertas siguen disponibles. Esta volverá con la red.", "Volver al vestíbulo", "/es/"],
  en: ["No connection", "The yarn is waiting for the network.", "Pages you have already opened are still here. This one will come back with the connection.", "Back to the hall", "/en/"]
};
function horsLigne(chemin) {
  const L = (chemin.match(/^\/(es|en)\//) || [])[1] || "fr", t = TEXTE[L];
  return new Response(`<!doctype html><html lang="${L}"><meta charset="utf-8"><meta name="color-scheme" content="only light"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t[0]} · Eli Bangoura</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3ead8;color:#2e1f3e;font-family:Georgia,serif;text-align:center;padding:24px;box-sizing:border-box}
h1{font-style:italic;font-weight:400;font-size:clamp(34px,8vw,52px);margin:18px 0 8px}p{font:15px/1.6 ui-monospace,monospace;color:#5b4a6b;max-width:30em;margin:8px auto}
a{display:inline-block;margin-top:18px;padding:14px 8px;font-size:16px;color:#4a2d6b}svg{width:86px;height:86px}</style>
<body><main><svg viewBox="0 0 100 100" aria-hidden="true"><defs>
<radialGradient id="p" cx="36%" cy="32%" r="72%"><stop offset="0" stop-color="#9a6cc8"/><stop offset=".45" stop-color="#5a3582"/><stop offset=".85" stop-color="#2c1742"/><stop offset="1" stop-color="#1c0d2b"/></radialGradient>
<radialGradient id="o" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(30,14,40,.32)"/><stop offset="1" stop-color="rgba(30,14,40,0)"/></radialGradient>
<radialGradient id="l" cx="34%" cy="28%" r="30%"><stop offset="0" stop-color="rgba(255,240,255,.34)"/><stop offset="1" stop-color="rgba(255,240,255,0)"/></radialGradient>
<clipPath id="b"><circle cx="50" cy="50" r="35"/></clipPath></defs>
<ellipse cx="54" cy="89" rx="34" ry="6" fill="url(#o)"/><circle cx="50" cy="50" r="35" fill="url(#p)"/>
<g clip-path="url(#b)" fill="none" stroke-linecap="round">
<g stroke="rgba(20,8,30,.5)" stroke-width="3.4"><path d="M8 38c22-14 54-14 86 8"/><path d="M8 52c26-14 58-10 86 10"/><path d="M8 66c26-12 56-8 84 12"/><path d="M28 92c2-30 18-56 52-74"/><path d="M40 96c2-28 16-50 48-64"/></g>
<g stroke="rgba(214,180,240,.42)" stroke-width="1.6"><path d="M8 37c22-14 54-14 86 8"/><path d="M8 51c26-14 58-10 86 10"/><path d="M8 65c26-12 56-8 84 12"/><path d="M28 91c2-30 18-56 52-74"/><path d="M40 95c2-28 16-50 48-64"/></g></g>
<circle cx="50" cy="50" r="35" fill="url(#l)"/><circle cx="50" cy="50" r="34.5" fill="none" stroke="rgba(10,0,20,.35)" stroke-width="1.2"/>
<path d="M82 64c9 5 9 15 1 20s-12 9-6 14" fill="none" stroke="#3d2260" stroke-width="2.8" stroke-linecap="round"/><path d="M82 63.4c9 5 9 15 1 20" fill="none" stroke="rgba(214,180,240,.4)" stroke-width="1" stroke-linecap="round"/></svg>
<h1>${t[0]}</h1><p>${t[1]}</p><p>${t[2]}</p><a href="${t[4]}">← ${t[3]}</a></main></body></html>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
async function range(nom, req, rep, max) {
  const c = await caches.open(nom);
  await c.put(req, rep);
  if (max) { const k = await c.keys(); for (let i = 0; i < k.length - max; i++) await c.delete(k[i]); }
}

// La porte qu'on touche dans le hall : sa page part tout de suite, et sert si on entre dans les dix secondes
const enAvance = new Map();
self.addEventListener("message", e => {
  const a = e.data && e.data.avance; if (!a) return;
  const u = new URL(a, location.origin);
  if (u.origin !== location.origin || /^\/(api|atelier|cdn-cgi)(\/|$)/.test(u.pathname)) return;
  const deja = enAvance.get(u.href); if (deja && Date.now() - deja.t < 9000) return;
  const p = fetch(u.href, { credentials: "same-origin" }).then(r => (r.ok && !r.redirected && r.type === "basic" ? r : null), () => null);
  enAvance.set(u.href, { t: Date.now(), p });
  e.waitUntil(p);
});
async function laPage(r) {
  const a = enAvance.get(r.url); enAvance.delete(r.url);
  return (a && Date.now() - a.t < 10000 && await a.p) || fetch(r);
}

self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range")) return;
  if (/^\/(api|atelier|cdn-cgi)(\/|$)/.test(u.pathname)) return;

  // Les pages : le réseau d'abord ; sans réseau, la dernière copie vue ; sinon la page « pas de réseau »
  if (r.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const rep = await laPage(r);
        if (rep.ok && rep.type === "basic") e.waitUntil(range(PAGES, new Request(u.origin + u.pathname), rep.clone(), MAX_PAGES));
        return rep;
      } catch {
        return (await caches.match(u.origin + u.pathname, { cacheName: PAGES })) || horsLigne(u.pathname);
      }
    })());
    return;
  }

  // Photos de l'atelier et polices : elles ne changent jamais sous le même nom, la copie gardée suffit
  // (sauf la carte postale, qui peut prendre la place de la photo plus tard)
  if (/^\/(media|fonts)\//.test(u.pathname) && !/-carte\.jpg$/.test(u.pathname)) {
    e.respondWith((async () => {
      const deja = await caches.match(r, { cacheName: FIXES });
      if (deja) return deja;
      const rep = await fetch(r);
      if (rep.ok && rep.type === "basic") e.waitUntil(range(FIXES, r, rep.clone(), 200));
      return rep;
    })());
    return;
  }

  // Styles et scripts : le réseau d'abord (toujours la dernière version), la copie gardée sans réseau
  if (/\.(css|js|svg|webp|png|jpg|woff2)$/.test(u.pathname)) {
    e.respondWith((async () => {
      try {
        const rep = await fetch(r);
        if (rep.ok && rep.type === "basic") e.waitUntil(range(FIXES, new Request(u.origin + u.pathname), rep.clone(), 200));
        return rep;
      } catch {
        const deja = await caches.match(u.origin + u.pathname, { cacheName: FIXES });
        if (deja) return deja;
        return Response.error();
      }
    })());
  }
});
