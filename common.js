// Shared by the page and its background worker: what this phone keeps. Nothing here is ever sent anywhere.
const STORE = "augur-keep", B = "/augur/", SENDER = "BBGdPi7Df0NsJDb3sgAi-IYDDu4YnZHlId62agfHgD0C_TE5bxe-JaZ3TNgon4IjNgyj6yMYfRuXKzAfuwlihk4";        // the owner's public sender key: only messages signed with its other half are accepted
async function keep(k, v) { const c = await caches.open(STORE); if (v === undefined) { const r = await c.match(B + "_" + k); return r ? r.json() : null; } if (v === null) return c.delete(B + "_" + k); await c.put(B + "_" + k, new Response(JSON.stringify(v))); return v; }
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function subscribe(reg) {                                       // the push address of this phone, as a short code for the owner's computer
  const k = un64(SENDER); let s = await reg.pushManager.getSubscription(); const o = s && s.options && s.options.applicationServerKey; if (o && new Uint8Array(o).join() !== k.join()) { await s.unsubscribe(); s = null; }
  if (!s) s = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: k}); const j = s.toJSON(); return `AUGUR~${j.endpoint.replace("https://fcm.googleapis.com/fcm/send/", "F!").replace("https://", "")}~${j.keys.p256dh}~${j.keys.auth}~`;
}
// days, and which lines are left after "done" and "fewer like this"
const day = s => { const [y, m, d] = s.split("-"); return new Date(+y, m - 1, +d, 12); }, iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, gap = s => Math.round((day(s) - day(iso(new Date()))) / 864e5);
const said = i => /^((under|over) )?\d+%$/.test(i.p || "") && !i.t.includes(i.p) ? `${i.p}: ${i.t}` : i.t;                  // a headline alone must carry its chance, or a forecast reads like news
const name = s => { const g = gap(s), D = day(s); return g <= 0 ? "Today" : g === 1 ? "Tomorrow" : g < 7 ? D.toLocaleDateString("en-US", {weekday: "long"}) : D.toLocaleDateString("en-US", g < 20 ? {weekday: "long", month: "long", day: "numeric"} : {month: "long", day: "numeric", ...(g > 200 ? {year: "numeric"} : {})}); };
async function left(L) { const gone = new Set(await keep("gone") || []), T = await keep("taste") || {}; return L.items.map(i => ({...i, s: (i.s || 1) * (T[i.g] || 1)})).filter(i => !gone.has(i.i) && i.s >= .6 && (i.k || gap(i.e || i.d) >= 0)); }
