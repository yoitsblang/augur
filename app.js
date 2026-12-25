const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, Q = new URLSearchParams(location.search), UA = navigator.userAgent;
const alone = () => matchMedia("(display-mode: standalone)").matches, can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window, REG = can ? navigator.serviceWorker.register("sw.js").catch(() => null) : null;
let ASK = null, L = null, view = /^[twn]$/.test(Q.get("v") || "") ? Q.get("v") : "t", want = Q.get("id") || "", asked = false; addEventListener("beforeinstallprompt", e => { e.preventDefault(); ASK = e; if (!$("setup").hidden) steps(); });
const day = s => { const [y, m, d] = s.split("-"); return new Date(+y, m - 1, +d, 12); }, iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, gap = s => Math.round((day(s) - day(iso(new Date()))) / 864e5);
const name = s => { const g = gap(s), D = day(s); return g === 0 ? "Today" : g === 1 ? "Tomorrow" : g > 1 && g < 7 ? D.toLocaleDateString("en-US", {weekday: "long"}) : D.toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"}); };

// ---- first time: one button after the other
function step(h, p, b, f, b2, f2) { $("app").hidden = true; $("setup").hidden = false; $("setup").classList.toggle("wait", !b); $("sh").textContent = h; $("sp").textContent = p; $("sb").hidden = !b; if (b) { $("sb").textContent = b; $("sb").onclick = f; } $("s2").hidden = !b2; if (b2) { $("s2").textContent = b2; $("s2").onclick = f2; } }
let skip = false, installed = false;
async function steps() {
  const pass = await keep("pass"); if (!pass) return step("This app needs its link", "Open the Augur link that was sent to this phone. It only has to be done once.");
  if (/Android/.test(UA) && /Firefox/.test(UA) && !Q.has("stay")) return step("Get the app", "It installs through Chrome.", "Continue in Chrome", () => { location.href = `intent://yoitsblang.github.io/augur/#p=${pass}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent("https://yoitsblang.github.io/augur/?stay=1#p=" + pass)};end`; });
  if (installed) return step("It's on your phone", "Open Augur from your home screen. One button is left there.", "Open Augur", () => { location.href = "intent://yoitsblang.github.io/augur/#Intent;scheme=https;end"; });
  if (!alone() && !skip) { const go = () => { skip = true; steps(); };
    if (ASK) return step("What matters, before it happens", "Your day, your week and the week after, on one short list.", "Install Augur", async () => { ASK.prompt(); const c = await ASK.userChoice; if (c.outcome === "accepted") installed = true; else skip = true; ASK = null; steps(); });
    step("What matters, before it happens", /Android/.test(UA) ? "Getting ready…" : "Open this link on your phone to install it there."); setTimeout(() => { if (!ASK && !skip && !installed && !alone()) step("What matters, before it happens", "Tap ⋮ at the top, then Add to Home screen, then Install.", "I did that", () => { installed = true; steps(); }, "Use it in the browser", go); }, 3500); return; }
  if (!can) return step("This browser can't show notifications", "Open the link in Chrome.");
  if (Notification.permission === "denied") return step("Notifications are blocked", "Hold the Augur icon, tap App info, then Notifications, and allow them. Then come back here.", "Try again", () => location.reload());
  if (Notification.permission !== "granted") return step("One last tap", "A short list each morning, and a few alerts on days when something really happens.", "Turn on notifications", async () => { await Notification.requestPermission(); steps(); });
  step("Connecting to your PC", "Your first list is on its way. This can take a few minutes, and you can close the app meanwhile.");
  try { if (!await REG) throw 0; const ok = await subscribe(await navigator.serviceWorker.ready); await keep("sub", Date.now()); if (!ok) throw 0; } catch { step("That didn't go through", "The phone could not reach the internet just now.", "Try again", steps); }
}

// ---- the list
const line = i => { const D = [i.b]; return D[0]; };
function item(i) {
  const b = el("button", "it"), im = el("img"); im.src = `icons/${i.ic}.png`; im.alt = ""; im.onerror = () => { im.onerror = null; im.src = "icons/day.png"; }; b.append(im, el("b", "", i.t), el("span", "p", i.p || ""), el("span", "b", line(i))); b.setAttribute("aria-expanded", "false"); b.dataset.id = i.i; const box = el("div", "more"); box.hidden = true;
  if (i.m) box.append(el("p", "", i.m)); const a = el("div"); if (i.u && /^https:\/\//.test(i.u)) { const l = el("a", "", i.ul || "Open it"); l.href = i.u; l.target = "_blank"; l.rel = "noopener noreferrer"; a.append(l); }
  const say = (t, act) => { const x = el("button", "", t); x.onclick = async () => { const G = await keep("gone") || []; await keep("gone", [...G, i.i].slice(-200)); tellPC({a: act, id: i.i, g: i.g}); draw(); }; return x; }; a.append(say("Done with this", "done"), say("Fewer like this", "less")); box.append(a);
  b.onclick = () => { const o = box.hidden; box.hidden = !o; b.classList.toggle("open", o); b.setAttribute("aria-expanded", o); if (o) tellPC({a: "open", id: i.i, g: i.g}); }; return [b, box];
}
async function draw() {
  L = await keep("list"); if (!L) return steps(); $("setup").hidden = true; $("app").hidden = false; const gone = new Set(await keep("gone") || []), now = new Date();
  $("date").textContent = now.toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"}); const I = L.items.filter(i => !gone.has(i.i) && (gap(i.e || i.d) >= 0 || i.k)), of = {t: i => gap(i.d) <= 0, w: i => gap(i.d) >= 1 && gap(i.d) <= 7, n: i => gap(i.d) >= 8};
  const T = I.filter(of.t); $("head").textContent = gap(L.day) === 0 ? L.head : T.length ? T[0].t : "A quiet day"; $("hero").src = `icons/${T[0] ? T[0].ic : "day"}.png`;
  for (const b of document.querySelectorAll("nav button")) { b.setAttribute("aria-selected", b.dataset.v === view); b.onclick = () => { view = b.dataset.v; draw(); }; }
  const S = I.filter(of[view]), box = $("list"); box.replaceChildren(); let last = "";
  for (const i of view === "t" ? S : S.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)) { if (view !== "t" && i.d !== last) { box.append(el("p", "day", name(i.d))); last = i.d; } box.append(...item(i)); }
  if (view === "t") box.append(...await here()); if (!S.length) box.prepend(el("p", "none", {t: "Nothing that needs you today.", w: "Nothing on the calendar for the week yet.", n: "Nothing that far out yet."}[view]));
  const P = (await keep("past") || []).slice(0, 6); $("pastbox").hidden = view !== "t" || !P.length; $("past").replaceChildren(...P.map(p => { const r = el("div", "it"), im = el("img"); im.src = `icons/${p.ic || "day"}.png`; im.alt = ""; const h = (Date.now() - p.at) / 36e5; r.append(im, el("b", "", p.t), el("time", "", h < 1 ? "just now" : h < 24 ? Math.round(h) + " h ago" : new Date(p.at).toLocaleDateString("en-US", {weekday: "short"})), el("span", "b", p.b.split("\n")[0])); return r; }));
  const f = $("foot"); f.replaceChildren(`List made ${new Date(L.at).toLocaleString("en-US", {weekday: "long", hour: "numeric", minute: "2-digit"})}. `); if (L.site) { const a = el("a", "", "All predictions"); a.href = L.site; a.target = "_blank"; a.rel = "noopener"; f.append(a); }
  $("ask").hidden = !can || Notification.permission !== "default"; $("askb").onclick = async () => { await Notification.requestPermission(); if (Notification.permission === "granted") await subscribe(await navigator.serviceWorker.ready); draw(); };
  if (want) { const b = document.querySelector(`.it[data-id="${CSS.escape(want)}"]`); want = ""; if (b) { b.click(); b.scrollIntoView({block: "center"}); } }
}
// ---- weather where the phone is: the phone asks the Weather Service itself, the place goes nowhere else
async function here() {
  const on = await keep("here"), b = el("button", "it"), im = el("img"); im.src = "icons/sun.png"; im.alt = ""; const fill = (t, d) => b.replaceChildren(im, el("b", "", t), el("span"), el("span", "b", d));
  const look = async () => { fill("Looking up the weather here", "One moment."); try {
    const p = await new Promise((k, no) => navigator.geolocation.getCurrentPosition(k, no, {maximumAge: 18e5, timeout: 15000})), J = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); }), q = (await J(`https://api.weather.gov/points/${p.coords.latitude.toFixed(2)},${p.coords.longitude.toFixed(2)}`)).properties, F = (await J(q.forecast)).properties.periods.slice(0, 2);
    await keep("here", 1); const w = F[0].shortForecast.toLowerCase(); im.src = `icons/${/snow|ice|sleet/.test(w) ? "snow" : /thunder/.test(w) ? "storm" : /rain|shower|drizzle/.test(w) ? "rain" : "sun"}.png`; fill(`${q.relativeLocation.properties.city}: ${F[0].shortForecast}`, F.map(x => `${x.name}: ${x.temperature}°, ${(x.probabilityOfPrecipitation || {}).value || 0}% rain or snow`).join(". ") + ".");
  } catch (e) { fill("No weather for where you are", e && e.code === 1 ? "The phone doesn't share its place with this app." : "Tap to try again."); } };
  b.onclick = look; if (on) look(); else fill("Away from home?", "Tap for the weather where you are."); return [b];
}
if (can) navigator.serviceWorker.addEventListener("message", e => { const m = e.data || {}; if (m.show) { view = m.show.v || "t"; want = m.show.id || ""; } if (m.fresh || m.show) draw(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) keep("list").then(x => x && draw()); });
(async () => {
  const h = new URLSearchParams(location.hash.slice(1)).get("p"); if (h && PASS.test(h)) { const old = await keep("pass"), use = async () => { await keep("pass", h); await keep("me", null); }; if (!old || old === h) await keep("pass", h);
    else { history.replaceState(null, "", location.pathname); return step("Use this new link?", "This phone already gets its list from another link. Switch only if you were just sent a new one.", "Switch to the new link", async () => { await use(); steps(); }, "Keep what I have", () => draw()); } } if (location.hash || location.search) history.replaceState(null, "", location.pathname); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0);
  await draw(); if (L && can && Notification.permission === "granted" && await REG) subscribe(await navigator.serviceWorker.ready).catch(() => 0);
})();
