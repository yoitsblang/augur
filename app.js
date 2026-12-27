const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, Q = new URLSearchParams(location.search), UA = navigator.userAgent;
const alone = () => matchMedia("(display-mode: standalone)").matches, can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window, REG = can ? navigator.serviceWorker.register("sw.js").catch(() => null) : null;
let ASK = null, L = null, view = /^[tmwnoy]$/.test(Q.get("v") || "") ? Q.get("v") : "t", want = Q.get("id") || "", asked = false; addEventListener("beforeinstallprompt", e => { e.preventDefault(); ASK = e; if (!$("setup").hidden) steps(); });
// ---- first time: one button after the other
function step(h, p, b, f, b2, f2) { $("app").hidden = true; $("setup").hidden = false; $("setup").classList.toggle("wait", !b); $("sh").textContent = h; $("sp").textContent = p; $("sb").hidden = !b; if (b) { $("sb").textContent = b; $("sb").onclick = f; } $("s2").hidden = !b2; if (b2) { $("s2").textContent = b2; $("s2").onclick = f2; } }
let skip = false, installed = false;
async function steps() {
  $("code").hidden = true;
  if (/Android/.test(UA) && /Firefox/.test(UA) && !Q.has("stay")) return step("Get the app", "It installs through Chrome.", "Continue in Chrome", () => { location.href = `intent://yoitsblang.github.io/augur/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent("https://yoitsblang.github.io/augur/?stay=1")};end`; });
  if (installed) return step("It's on your phone", "Open Augur from your home screen. Two taps are left there.", "Open Augur", () => { location.href = "intent://yoitsblang.github.io/augur/#Intent;scheme=https;end"; });
  if (!alone() && !skip) { const go = () => { skip = true; steps(); };
    if (ASK) return step("What matters, before it happens", "Today, tomorrow and the weeks after in numbers, the most important first.", "Install Augur", async () => { ASK.prompt(); const c = await ASK.userChoice; if (c.outcome === "accepted") installed = true; else skip = true; ASK = null; steps(); });
    step("What matters, before it happens", /Android/.test(UA) ? "Getting ready…" : "Open this page on your phone to install it there."); setTimeout(() => { if (!ASK && !skip && !installed && !alone()) step("What matters, before it happens", "Tap ⋮ at the top, then Add to Home screen, then Install.", "I did that", () => { installed = true; steps(); }, "Use it in the browser", go); }, 3500); return; }
  if (!can) return step("This browser can't show notifications", "Open the page in Chrome.");
  if (Notification.permission === "denied") return step("Notifications are blocked", "Hold the Augur icon, tap App info, then Notifications, and allow them. Then come back here.", "Try again", () => location.reload());
  if (Notification.permission !== "granted") return step("Turn on notifications", "The new numbers each morning and evening, and an alert when something really happens.", "Turn on", async () => { await Notification.requestPermission(); steps(); });
  let code; step("One moment", "Getting this phone's code."); try { if (!await REG) throw 0; code = await subscribe(await navigator.serviceWorker.ready); await keep("code", code); } catch { return step("That didn't go through", "The phone could not reach the internet just now.", "Try again", steps); }
  const copied = await keep("copied"), copy = async () => { try { await navigator.clipboard.writeText(code); } catch { $("code").focus(); $("code").select(); document.execCommand("copy"); } await keep("copied", 1); step("Now paste it to Claude", "Send it in the Augur chat. Your first list shows up here a minute later. You can close this.", "Copy it again", copy); $("sb").classList.add("low"); $("code").hidden = false; };
  $("code").value = code; if (copied) return copy_(copy); step("One last thing", "Copy your phone's code and send it to Claude in the Augur chat. Only once, and it's not a secret.", "Copy my code", copy);
}
function copy_(copy) { step("Waiting for your first list", "Did you send your code to Claude in the Augur chat? If not, copy it again.", "Copy my code", copy); $("code").hidden = false; }

// ---- the five parts at the bottom
let part = "now";
function go(p) { part = p; for (const b of document.querySelectorAll("#parts button")) { const on = b.dataset.p === p; if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); $("v-" + b.dataset.p).hidden = !on; } if (p !== "now") return draw_(p); strip(); }
for (const b of document.querySelectorAll("#parts button")) b.onclick = () => { go(b.dataset.p); scrollTo(0, 0); };
$("strip").onclick = () => { go("res"); scrollTo(0, 0); };
let settle; function arrived() { dirty = true; clearTimeout(settle); settle = setTimeout(() => { if ($("app").hidden) return; if (part === "now") strip(); else if (scrollY < 80 && !document.querySelector(".tp[aria-expanded=true]")) draw_(part); }, 1500); }     // while somebody reads, the page does not jump

// ---- the list
const TAB = {t: g => g <= 0, m: g => g === 1, w: g => g >= 2 && g <= 7, n: g => g >= 8 && g <= 15, o: g => g >= 16 && g <= 38, y: g => g > 38};
const HEAD = {t: "Today", m: "Tomorrow", w: "The week ahead", n: "In two weeks", o: "The next month", y: "Further out"}, FROM = {d: "Intel Desk", c: "Betting crowd", b: "Bookmakers"};
const share = p => { const m = /^(under |over )?(\d+)%$/.exec(p || ""); return m ? +m[2] : null; };
const dueBy = i => { if (/next 7 days/.test(i.t)) return ""; const g = gap(i.d); return g < 7 ? name(i.d) : day(i.d).toLocaleDateString("en-US", {weekday: g < 20 ? "short" : undefined, month: "short", day: "numeric", year: g > 200 ? "numeric" : undefined}); };
function bar(p) { const v = share(p); if (v == null) return ""; const o = el("span", "bar_"), f = el("i"); f.style.width = Math.max(2, v) + "%"; o.append(f); return o; }
function item(i, rank, when) {
  const b = el("button", "it"), im = el("img"), pic = el("span", "pic"), top = el("span", "top"); im.src = `icons/${i.ic}.png`; im.alt = ""; im.onerror = () => { im.onerror = null; im.src = "icons/day.png"; }; pic.append(im, el("i", "", rank)); const by = el("span", "when", when || ""); if (FROM[i.o]) by.prepend(el("em", "from " + i.o, FROM[i.o])); top.append(el("span", "p", i.p || ""), by); b.append(pic, top, bar(i.p), el("b", "", i.t), el("span", "b", i.b)); b.setAttribute("aria-expanded", "false"); b.dataset.id = i.i; const box = el("div", "more"); box.hidden = true;
  if (i.m) box.append(el("p", "", i.m)); const a = el("div"); if (i.u && /^https:\/\//.test(i.u)) { const l = el("a", "", i.ul || "The whole forecast"); l.href = i.u; l.target = "_blank"; l.rel = "noopener noreferrer"; a.append(l); }
  const say = (t, act) => { const x = el("button", "", t); x.onclick = async () => { await keep("gone", [...(await keep("gone") || []), i.i].slice(-300)); if (act === "less") { const T = await keep("taste") || {}; T[i.g] = Math.max(.1, (T[i.g] || 1) * .6); await keep("taste", T); } draw(); }; return x; }; a.append(say("Hide this", "done"), say("Fewer like this", "less")); box.append(a);
  b.onclick = () => { const o = box.hidden; box.hidden = !o; b.classList.toggle("open", o); b.setAttribute("aria-expanded", o); }; return [b, box];
}
// the Intel Desk's card: how tense the world is, its bottom line, and the predictions it is surest to be judged on next
function desk(I) {
  const k = L.desk, box = $("desk"), D = I.filter(i => i.o === "d" && gap(i.d) >= 0 && gap(i.d) <= 36).sort((a, b) => (b.q || 0) - (a.q || 0)).slice(0, 3); box.hidden = !"tmw".includes(view) || (!k && !D.length); if (box.hidden) return; box.replaceChildren(); const h = el("div", "dh"); h.append(el("h2", "", "Intel Desk"));
  if (k) { const m = el("span", "lvl"), s = el("span", "seg"); for (let n = 1; n <= k.of; n++) s.append(el("i", n <= k.n ? "on" : "")); m.append(s, el("b", "", k.lv)); m.title = `World tension ${k.n} of ${k.of}`; h.append(m); } box.append(h); if (k) box.append(el("p", "dt", k.t));
  if (D.length) { box.append(el("h3", "", "What it expects next")); for (const i of D) { const [b, more] = item(i, "", ""); b.classList.add("mini"); box.append(b, more); } }
  const a = el("a", "dl", "Open the Intel Desk"); a.href = "https://yoitsblang.github.io/desk/"; a.target = "_blank"; a.rel = "noopener noreferrer"; box.append(a);
}
async function draw() {
  L = await keep("list"); if (!L) return steps(); $("setup").hidden = true; $("app").hidden = false; const now = new Date();
  const far = view === "m" ? 1 : 0, that = new Date(now.getTime() + far * 864e5); $("date").textContent = "tm".includes(view) ? that.toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"}) : {w: "From " + new Date(now.getTime() + 2 * 864e5).toLocaleDateString("en-US", {weekday: "long"}) + " to " + new Date(now.getTime() + 7 * 864e5).toLocaleDateString("en-US", {weekday: "long"}), n: "8 to 15 days from now", o: "16 to 38 days from now", y: "Beyond a month"}[view]; const I = (await left(L)).sort((a, b) => b.s - a.s), T = I.filter(i => TAB.t(gap(i.d))); $("head").textContent = HEAD[view];
  for (const b of document.querySelectorAll("#when button")) { const on = b.dataset.v === view; b.setAttribute("aria-selected", on); if (on) b.parentElement.scrollTo({left: b.offsetLeft - 60, behavior: "smooth"}); b.onclick = () => { view = b.dataset.v; scrollTo(0, 0); draw(); }; }
  const S = I.filter(i => TAB[view](gap(i.d))), box = $("list"); box.replaceChildren(); const R = S.map((i, k) => item(i, k + 1, "tm".includes(view) ? "" : dueBy(i))); $("lead").replaceChildren(...(R[0] || [])); R.slice(1).forEach(r => box.append(...r)); desk(I); $("rest").hidden = $("desk").hidden || R.length < 2; $("rest").textContent = {t: "More for today", m: "More for tomorrow", w: "More this week"}[view] || "";
  if (view === "m" && S.length < 9) box.append(el("p", "none", "More of tomorrow comes this evening, when its numbers are locked."));
  if (view === "t") box.append(...await here()); if (!S.length) box.prepend(el("p", "none", view === "t" ? "Today's numbers come with the next list." : "Nothing here yet. It fills with the next list."));
  const P = (await keep("past") || []).filter(p => p.t !== "Augur has new numbers").slice(0, 6); $("pastbox").hidden = view !== "t" || !P.length; $("past").replaceChildren(...P.map(p => { const r = el("div", "it"), im = el("img"); im.src = `icons/${p.ic || "day"}.png`; im.alt = ""; const h = (Date.now() - p.at) / 36e5; r.append(im, el("b", "", p.t), el("time", "", h < 1 ? "just now" : h < 24 ? Math.round(h) + " h ago" : new Date(p.at).toLocaleDateString("en-US", {weekday: "short"})), el("span", "b", p.b.split("\n")[0])); return r; }));
  const f = $("foot"), late = Math.max(0, (L.n || 0) - L.items.length); f.replaceChildren(`${I.length} numbers, the most important first.${late ? ` ${late} more are on their way.` : ""} Made ${new Date(L.at).toLocaleString("en-US", {weekday: "long", hour: "numeric", minute: "2-digit"})}. `); strip();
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
if (can) navigator.serviceWorker.addEventListener("message", e => { const m = e.data || {}; if (m.show) { view = m.show.v || "t"; want = m.show.id || ""; } if (m.show) go("now"); if (m.stats) arrived(); if (m.fresh || m.show) draw(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) keep("list").then(x => x && draw()); });
(async () => {
  if (location.hash || location.search) history.replaceState(null, "", location.pathname); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0);
  go("now"); await draw(); if (!L || !can || Notification.permission !== "granted" || !await REG) return;       // the phone's push address can change on its own: then the code has to be sent once more
  const c = await subscribe(await navigator.serviceWorker.ready).catch(() => null), old = await keep("code"); if (c && c !== old) { const a = $("ask"); a.hidden = false; a.firstElementChild.textContent = "This phone got a new code. Copy it and send it to Claude, or the lists stop."; $("askb").textContent = "Copy"; $("askb").onclick = async () => { await navigator.clipboard.writeText(c); await keep("code", c); a.hidden = true; }; }
})();
