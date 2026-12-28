// The part that works while the app is closed: opens each sealed message, keeps the newest list, draws the card and shows the notification.
importScripts("common.js?6");
const V = "augur-shell-10", KINDS = "day week rain snow storm sun power health money film music sky space world vote win miss news crowd you idea cards air".split(" ");
const SHELL = ["", "app.js", "stats.js", "common.js", "style.css", "manifest.json", "icon-192.png", "badge.png", ...["grotesk", "inter", "mono"].map(f => `fonts/${f}.woff2`), ...KINDS.map(k => `icons/${k}.png`)].map(x => B + x);
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => fetch(u, {cache: "no-cache"}).then(r => r.ok && c.put(u, r)).catch(() => 0))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("augur-shell") && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()).then(async () => { for (const w of await self.clients.matchAll({type: "window"})) if (new URL(w.url).pathname.startsWith(B)) w.navigate(B).catch(() => 0); })));
self.addEventListener("fetch", e => {                                // the kept copy at once, a fresh one for next time
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return; const key = e.request.mode === "navigate" ? B : u.pathname; if (!SHELL.includes(key)) return;
  const net = fetch(e.request.mode === "navigate" ? B : e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(key, k)); } return r; }); e.waitUntil(net.catch(() => 0)); e.respondWith(caches.match(key, {cacheName: V}).then(h => h || net));
});
async function open_(d) {                                          // squeezed, but sent as text: Chrome drops a message that is not text
  const t = d.text(); if (t[0] === "{") return JSON.parse(t); return new Response(new Blob([un64(t)]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).json(); }

// ---- the card: drawn here, so nothing in it ever passes through a picture server
const pic = async k => createImageBitmap(await (await caches.match(`${B}icons/${KINDS.includes(k) ? k : "day"}.png`) || await fetch(`${B}icons/${KINDS.includes(k) ? k : "day"}.png`)).blob());
function wrap(g, t, w, max) { const L = []; let l = ""; for (const x of t.split(/\s+/)) { if (l && g.measureText(l + " " + x).width > w) { L.push(l); l = x; } else l = l ? l + " " + x : x; } L.push(l); if (L.length > max) { L.length = max; while (g.measureText(L[max - 1] + "…").width > w) L[max - 1] = L[max - 1].replace(/\s*\S+$/, ""); L[max - 1] = L[max - 1].replace(/[,.;:]$/, "") + "…"; } return L; }
async function card(n) {
  const W = 1080, H = 540, c = new OffscreenCanvas(W, H), g = c.getContext("2d"), F = (z, w = 400) => g.font = `${w} ${z}px Roboto, system-ui, sans-serif`, C = {win: ["#0d4a35", "#3df0a0"], miss: ["#4a1228", "#ff7b9c"], money: ["#4a3505", "#ffcf5c"], news: ["#0e3556", "#6cc8ff"], crowd: ["#0e3556", "#6cc8ff"]}[n.ic] || ["#35186e", "#c9a6ff"];
  let q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, C[0]); q.addColorStop(1, "#0b0718"); g.fillStyle = q; g.fillRect(0, 0, W, H); let s = 7; for (let i = 0; i < 70; i++) { s = s * 16807 % 2147483647; const x = s % W; s = s * 16807 % 2147483647; const y = s % H; g.fillStyle = `rgba(255,255,255,${.08 + s % 30 / 100})`; g.fillRect(x, y, 1 + s % 3, 1 + s % 3); }
  const tile = async (k, x, y, z) => { g.save(); g.beginPath(); g.roundRect(x, y, z, z, z * .23); g.clip(); g.drawImage(await pic(k), x, y, z, z); g.restore(); };
  if (n.rows) {                                                       // the daily card: up to four lines, each with its own picture
    F(46, 700); g.fillStyle = "#fff"; g.fillText(n.head || "Today", 48, 82); const h = (H - 118) / Math.max(3, n.rows.length); let y = 112;
    for (const r of n.rows.slice(0, 4)) { const z = Math.min(88, h - 14); await tile(r[0], 48, y + (h - z) / 2, z); F(37, 500); g.fillStyle = "#fff"; const L = wrap(g, r[1], W - 48 - z - 70, h > 92 ? 2 : 1); L.forEach((l, i) => g.fillText(l, 48 + z + 28, y + h / 2 + 13 + (i - (L.length - 1) / 2) * 43)); y += h; }
  } else {                                                            // one thing: its picture, the number, what it is
    await tile(n.ic, 48, 110, 320); const x = 416, w = W - x - 44; let y = 150; if (n.p != null) { F(150, 800); g.fillStyle = C[1]; g.fillText(n.p, x - 6, 196); F(34); g.fillStyle = "#d8cdf0"; g.fillText(n.ps || "our odds", x, 246); y = 316; }
    F(n.p != null ? 44 : 54, 700); g.fillStyle = "#fff"; const z = n.p != null ? 54 : 66; wrap(g, n.big || n.t, w, n.p != null ? 4 : 5).forEach((l, i) => g.fillText(l, x, y + i * z)); }
  const b = await c.convertToBlob({type: "image/png"}); return new Promise((k, no) => { const r = new FileReader(); r.onload = () => k(r.result); r.onerror = no; r.readAsDataURL(b); });
}
// the morning notification is put together here, so lines you marked as done are left out
async function morning(n, L) {
  const z = n.eve ? 1 : 0, I = (await left(L)).sort((a, b) => b.s - a.s), T = I.filter(i => z ? gap(i.d) === 1 : gap(i.d) <= 0), near = I.filter(i => gap(i.d) > z && gap(i.d) <= 40), W = [...near.filter(i => gap(i.d) <= 7), ...near.filter(i => gap(i.d) > 7)].slice(0, 4 - Math.min(2, T.length)), D = new Date(Date.now() + z * 864e5), wd = D.toLocaleDateString("en-US", {weekday: "long"}); n.rows = [...T.slice(0, 2).map(i => [i.ic, i.t + (i.p && !i.t.includes(i.p.replace("°", "")) ? (i.t.endsWith("?") ? " " : ", ") + i.p : "")]), ...W.map(i => { const w = gap(i.d) < 7 ? name(i.d) : day(i.d).toLocaleDateString("en-US", {month: "long", day: "numeric"}); return [i.ic, `${i.t.includes(w) ? "" : w + ": "}${i.t}${i.p ? ", " + i.p : ""}`]; })];
  n.t = n.t || `${wd}: ${T.length} numbers for ${z ? "tomorrow" : "today"}`; n.b = n.rows.map(r => r[1]).join("\n"); n.head = D.toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"}); if (T[0]) n.ic = T[0].ic; n.card = 1;
}
async function join(l) {                                             // a long list comes in several messages with the same time stamp, in any order
  const o = await keep("list"); if (o && o.at > l.at) return o; if (o && o.at === l.at) { const have = new Set(o.items.map(i => i.i)); l = {...o, ...l, items: [...o.items, ...l.items.filter(i => !have.has(i.i))]}; } await keep("list", l); return l;
}
async function take(d) {
  const m = await open_(d), n = m.n, L = m.l ? await join(m.l) : null; if (m.s) await stash(m.s);
  if (n.more) {                                                       // only more lines: no second buzz while the day's card is there
    for (const w of await clients.matchAll({type: "window", includeUncontrolled: true})) w.postMessage(m.s ? {stats: 1} : {fresh: 1}); if ((await self.registration.getNotifications({tag: "day"})).length) return;
    return self.registration.showNotification(n.t, {body: n.b, icon: B + "icons/week.png", badge: B + "badge.png", tag: "day", silent: true, data: {id: "day", v: "t"}}); }
  if (n.day) await morning(n, L); const T = await keep("taste") || {}; const at = Date.now(), H = await keep("past") || []; await keep("past", [{t: n.t, b: n.b, ic: n.ic, p: n.p, at, id: n.id, u: n.u}, ...H].slice(0, 30));
  for (const w of await clients.matchAll({type: "window", includeUncontrolled: true})) w.postMessage({fresh: 1});
  const o = {body: n.b, icon: `${B}icons/${KINDS.includes(n.ic) ? n.ic : "day"}.png`, badge: B + "badge.png", tag: n.tag || n.id, renotify: true, timestamp: at, data: {id: n.id, u: n.u, v: n.v, g: n.g}, silent: (T[n.g] || 1) < .7 || undefined, vibrate: (T[n.g] || 1) < .7 ? undefined : n.loud ? [60, 40, 60, 40, 160] : [50, 60, 90], actions: n.act || []};
  if (n.card) try { o.image = await card(n); } catch {}
  await self.registration.showNotification(n.t, o);
}
self.addEventListener("push", e => { self.registration.update().catch(() => 0); if (e.data) e.waitUntil(navigator.locks.request("take", () => take(e.data)).catch(() => self.registration.showNotification("Augur", {body: "A new list is here. Tap to open it.", icon: B + "icons/day.png", badge: B + "badge.png"}))); });
self.addEventListener("notificationclick", e => {
  const d = e.notification.data || {}; e.notification.close(); if (e.action === "less") { e.waitUntil(keep("taste").then(T => keep("taste", {...T, [d.g]: Math.max(.1, ((T || {})[d.g] || 1) * .6)}))); return; }
  if (e.action === "link" && d.u) { e.waitUntil(clients.openWindow(d.u)); return; }
  e.waitUntil((async () => { const u = B + "?" + new URLSearchParams({v: d.v || "t", ...(d.id ? {id: d.id} : {})}); for (const w of await clients.matchAll({type: "window", includeUncontrolled: true})) if (new URL(w.url).pathname.startsWith(B)) { w.postMessage({show: d}); return w.focus(); } return clients.openWindow(u); })());
});
self.addEventListener("pushsubscriptionchange", e => e.waitUntil(subscribe(self.registration)));                   // the page notices the new code and asks for it
