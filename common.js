// Shared by the page and its background worker: what the phone keeps, and sealed messages to the owner's computer.
const STORE = "augur-keep", B = "/augur/", enc = new TextEncoder();
async function keep(k, v) { const c = await caches.open(STORE); if (v === undefined) { const r = await c.match(B + "_" + k); return r ? r.json() : null; } if (v === null) return c.delete(B + "_" + k); await c.put(B + "_" + k, new Response(JSON.stringify(v))); return v; }
const b64 = x => btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const PASS = /^(aug-[0-9a-f]{32})\.([\w-]{43})\.([\w-]{87})$/;
async function tellPC(msg) {
  const box = [...(await keep("out") || []), {...msg, at: Date.now()}].slice(-20), m = PASS.exec(await keep("pass") || ""); if (!m) return false; const left = [];
  const key = await crypto.subtle.importKey("raw", un64(m[2]), "AES-GCM", false, ["encrypt"]);
  for (const x of box) try {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv}, key, enc.encode(JSON.stringify(x)))), all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    const r = await fetch("https://ntfy.sh/" + m[1], {method: "POST", body: b64(all)}); if (!r.ok) throw 0; } catch { left.push(x); }
  await keep("out", left); return !left.length;
}
async function subscribe(reg) {
  const m = PASS.exec(await keep("pass") || ""); if (!m) throw Error("no pass"); const k = un64(m[3]); let s = await reg.pushManager.getSubscription(); const o = s && s.options && s.options.applicationServerKey;
  if (o && new Uint8Array(o).join() !== k.join()) { await s.unsubscribe(); s = null; }
  if (!s) s = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: k});
  let id = await keep("me"); if (!id) id = await keep("me", b64(crypto.getRandomValues(new Uint8Array(9)))); return tellPC({a: "sub", me: id, sub: s.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone});
}
