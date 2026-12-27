// Shared by the page and its background worker: what this phone keeps. Nothing here is ever sent anywhere.
const STORE = "augur-keep", B = "/augur/", SENDER = "BBGdPi7Df0NsJDb3sgAi-IYDDu4YnZHlId62agfHgD0C_TE5bxe-JaZ3TNgon4IjNgyj6yMYfRuXKzAfuwlihk4";        // the owner's public sender key: only messages signed with its other half are accepted
// a small database on the phone: k single things, c and e the statistics line by line. Until December 26 all of it was in the browser's page cache, which refuses quick rewrites; what is still there moves over by itself
let DB = null; const ok = r => new Promise((y, n) => { r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
function base() { return DB = DB || new Promise((y, n) => { const r = indexedDB.open("augur", 1); r.onupgradeneeded = () => ["k", "c", "e"].forEach(x => r.result.createObjectStore(x)); r.onsuccess = () => { r.result.onclose = () => DB = null; r.result.onversionchange = () => { r.result.close(); DB = null; }; y(r.result); }; r.onerror = () => { DB = null; n(r.error); }; }); }
const done = t => new Promise((y, n) => { t.oncomplete = () => y(); t.onabort = t.onerror = () => n(t.error); });
async function keep(k, v) {
  const d = await base(); if (v !== undefined) { const t = d.transaction("k", "readwrite"); t.objectStore("k").put(v, k); await done(t); return v; }
  const x = await ok(d.transaction("k").objectStore("k").get(k)); if (x !== undefined) return x; const r = await caches.open(STORE).then(c => c.match(B + "_" + k)).catch(() => null); return r ? keep(k, await r.json()) : null;
}
const rows = async k => ok((await base()).transaction(k).objectStore(k).getAll());
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function subscribe(reg) {                                       // the push address of this phone, as a short code for the owner's computer
  const k = un64(SENDER); let s = await reg.pushManager.getSubscription(); const o = s && s.options && s.options.applicationServerKey; if (o && new Uint8Array(o).join() !== k.join()) { await s.unsubscribe(); s = null; }
  if (!s) s = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: k}); const j = s.toJSON(); return `AUGUR~${j.endpoint.replace("https://fcm.googleapis.com/fcm/send/", "F!").replace("https://", "")}~${j.keys.p256dh}~${j.keys.auth}~`;
}
// the statistics come in many sealed pieces, in any order. c and e are kept line by line, the newest wins; the other kinds are replaced as a whole
async function stash(s) {
  if (s.k !== "c" && s.k !== "e") { const k = "s_" + s.k, o = await keep(k); if (o && o.a > s.a) return; const n = o && o.a === s.a ? o : {a: s.a, p: {}}; n.p[s.j] = s.x; await keep(k, n); return; }
  const t = (await base()).transaction(s.k, "readwrite"), O = t.objectStore(s.k); for (const r of s.x) { const i = s.k === "c" ? r.id : r[0], q = O.get(i); q.onsuccess = () => { if (!q.result || s.a >= q.result[0]) O.put([s.a, r], i); }; } await done(t);
}
// days, and which lines are left after "done" and "fewer like this"
const day = s => { const [y, m, d] = s.split("-"); return new Date(+y, m - 1, +d, 12); }, iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, gap = s => Math.round((day(s) - day(iso(new Date()))) / 864e5);
const said = i => /^((under|over) )?\d+%$/.test(i.p || "") && !i.t.includes(i.p) ? `${i.p}: ${i.t}` : i.t;                  // a headline alone must carry its chance, or a forecast reads like news
const name = s => { const g = gap(s), D = day(s); return g <= 0 ? "Today" : g === 1 ? "Tomorrow" : g < 7 ? D.toLocaleDateString("en-US", {weekday: "long"}) : D.toLocaleDateString("en-US", g < 20 ? {weekday: "long", month: "long", day: "numeric"} : {month: "long", day: "numeric", ...(g > 200 ? {year: "numeric"} : {})}); };
async function left(L) { const gone = new Set(await keep("gone") || []), T = await keep("taste") || {}; return L.items.map(i => ({...i, s: (i.s || 1) * (T[i.g] || 1)})).filter(i => !gone.has(i.i) && i.s >= .6 && (i.k || gap(i.e || i.d) >= 0)); }
