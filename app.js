"use strict";
(() => {
const $ = id => document.getElementById(id);
const KEY = "kk_entries", SURE = 0.6, PAGE = 8;
const NONE = "Unidentified";
const MATERIALS = {
  "PET": "Plastic bottle (PET)", "HDPE": "Hard plastic (HDPE)", "PP": "Hard plastic (PP)",
  "multilayer sachet": "Layered plastic packet", "other plastic": "Other plastic", "glass": "Glass",
  "aluminium": "Aluminium", "paper/cardboard": "Paper or cardboard", "organic": "Food or organic waste", "other": "Something else"
};

let mine = load(), sample = null, photo = null, geo = null, busy = false, editing = null, shown = PAGE, previewUrl = "";
const book = () => sample || mine;

/* ---------- entries ---------- */
function tidy(e) {
  const text = (v, d, n) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : d);
  const brand = text(e.brand, NONE, 60);
  return {
    ...e,
    brand: /^(unknown|unidentified|none|n\/a)$/i.test(brand) ? NONE : brand,
    item: text(e.item, "Piece of litter", 80),
    material: MATERIALS[e.material] ? e.material : "other",
    recyclable: e.recyclable === true,
    confidence: Math.max(0, Math.min(1, Number(e.confidence) || 0)),
    ward: text(e.ward, "", 80),
    t: Number(e.t) || Date.now(),
    th: typeof e.th === "string" && e.th.startsWith("data:image/") ? e.th : ""
  };
}
function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    // Entries marked "s" were demo data in the first version.
    return Array.isArray(list) ? list.filter(e => e && typeof e === "object" && !e.s).map(tidy) : [];
  } catch { return []; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mine)); return true; } catch {}
  // Storage is full: drop the older previews before giving up.
  mine.slice(0, -20).forEach(e => { e.th = ""; });
  try { localStorage.setItem(KEY, JSON.stringify(mine)); return true; } catch { return false; }
}
const counts = e => e.reviewed || e.confidence >= SURE;
const named = e => e.brand !== NONE;
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
function tallyBy(list, key) {
  const m = new Map();
  list.forEach(e => { const k = key(e), id = k.toLowerCase(), c = m.get(id); m.set(id, [c ? c[0] : k, (c ? c[1] : 0) + 1]); });
  return [...m.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/* ---------- drawing the page ---------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === "data" ? Object.assign(n.dataset, v) : (n[k] = v);
  n.append(...kids.filter(k => k !== null && k !== undefined));
  return n;
}
const title = e => (named(e) ? e.brand : "Brand not clear");
const advice = e => (e.recyclable
  ? "Can be recycled. Give it to a kabadiwala or dry-waste collector, clean and dry."
  : "Hard to recycle. Put it in the dry-waste bin and please don't burn it.");

function marks(n) {
  // One square for each item found, up to 60.
  const box = el("span", { className: "marks" }, ...Array.from({ length: Math.min(n, 60) }, () => el("i")));
  box.setAttribute("aria-hidden", "true");
  return box;
}

function row(e) {
  const i = book().indexOf(e), doubt = !e.reviewed && e.confidence < SURE;
  const when = new Date(e.t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const what = el("div", { className: "what" }, e.th ? el("img", { src: e.th, alt: "", loading: "lazy" }) : null,
    el("div", {}, el("b", { textContent: title(e) }), el("span", { textContent: e.item })));
  const acts = el("div", { className: "acts" });
  if (sample) acts.append(e.reviewed ? "Checked" : doubt ? "Needs a check" : "Not checked");
  else {
    if (e.reviewed) acts.append("Checked");
    else acts.append(el("button", { type: "button", className: "plain", textContent: "Yes", ariaLabel: `Yes, ${title(e)}, ${e.item} is right`, data: { ok: i } }));
    acts.append(el("button", { type: "button", className: e.reviewed ? "link" : "plain", textContent: e.reviewed ? "Edit" : "Fix it", ariaLabel: `${e.reviewed ? "Edit" : "Fix it"}: ${title(e)}, ${e.item}`, data: { edit: i } }));
  }
  const sure = e.reviewed ? null : el("small", { className: doubt ? "doubt" : "", textContent: `${doubt ? "Needs a check, AI only" : "AI is"} ${Math.round(e.confidence * 100)}% sure` });
  const cell = (label, cls, ...k) => el("td", { className: cls, data: { l: label } }, ...k);
  what.lastChild.append(sure || "");
  return el("tr", {}, cell("Item", "what-c", what), cell("Made of", "", MATERIALS[e.material]),
    cell("Recyclable", "", e.recyclable ? "Yes" : "No"),
    cell("Found", "", (e.ward || "Area not given") + " ", el("small", { textContent: when })), cell("Is this right?", "acts-c", acts));
}

function render() {
  const all = book(), sel = $("area"), keep = sel.value;
  const areas = tallyBy(all.filter(e => e.ward), e => e.ward).map(a => a[0]).sort((a, b) => a.localeCompare(b));
  sel.replaceChildren(new Option("All areas", ""), ...areas.map(a => new Option(a, a)));
  sel.value = areas.includes(keep) ? keep : "";
  const list = all.filter(e => !sel.value || e.ward.toLowerCase() === sel.value.toLowerCase());
  const has = all.length > 0;

  $("tools").hidden = !has; $("empty").hidden = has; $("ledger").hidden = !has; $("summary").hidden = !has;
  $("sampleBar").hidden = !sample; $("clear").hidden = !!sample;
  $("rows").replaceChildren(...list.slice().sort((a, b) => b.t - a.t).slice(0, shown).map(row));
  $("more").hidden = list.length <= shown;
  $("more").textContent = `Show ${Math.min(PAGE, list.length - shown)} more`;

  const good = list.filter(e => counts(e) && named(e)), top = tallyBy(good, e => e.brand);
  const rec = list.filter(e => e.recyclable).length, check = list.filter(e => !counts(e)).length;
  $("summary").textContent = has ? `${plural(list.length, "item")} found, ${plural(top.length, "brand")} named. ${rec} can be recycled` +
    (check ? `, and ${check} ${check === 1 ? "needs" : "need"} a check.` : ".") : "";

  $("tally").replaceChildren(...top.slice(0, 10).map(([b, n]) => el("li", {}, el("b", { textContent: b }), marks(n), el("span", { className: "n", textContent: n }))));
  const left = list.length - good.length;
  $("tallyNote").textContent = !has ? "Brands are counted here once your khata has entries."
    : !top.length ? "No brand is clear enough to count yet. Check an entry above to add it."
    : left ? `${plural(left, "item")} left out because the brand isn't clear or hasn't been checked.` : "Every item in this list has been counted.";
  const mats = tallyBy(list, e => MATERIALS[e.material]);
  $("materials").replaceChildren(...(mats.length ? mats : [["No items yet", ""]]).map(([m, n]) => el("div", {}, el("dt", { textContent: m }), el("dd", { textContent: n }))));

  const done = mine.filter(e => e.reviewed && e.ai && e.ai.brand !== undefined);
  const right = done.filter(e => e.ai.brand.toLowerCase() === e.brand.toLowerCase()).length;
  $("accuracy").textContent = done.length ? `In your khata, the AI read the brand correctly on ${right} of the ${plural(done.length, "entry", "entries")} you checked.` : "";
}

/* ---------- photo ---------- */
function say(text, bad) { $("status").textContent = text; $("status").className = bad ? "bad" : ""; }

function setPhoto(file) {
  if (busy) return;
  $("result").replaceChildren(); say("");
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = ""; photo = null;
  const ok = file && file.type.startsWith("image/") && file.size > 0;
  if (ok) { photo = file; previewUrl = URL.createObjectURL(file); $("preview").src = previewUrl; }
  else if (file) say("That file isn't a photo. Choose a JPG or PNG.", true);
  $("preview").hidden = !ok; $("dropText").hidden = !!ok; $("pick").textContent = ok ? "Change photo" : "Choose photo";
}
$("preview").addEventListener("error", () => {
  if (!photo) return;
  photo = null; $("preview").hidden = true; $("dropText").hidden = false; $("pick").textContent = "Choose photo";
  say("This browser can't open that photo. Save it as a JPG and choose it again.", true);
});
$("file").addEventListener("click", ev => { if (busy) ev.preventDefault(); else ev.target.value = ""; });
$("file").addEventListener("change", ev => { if (ev.target.files[0]) setPhoto(ev.target.files[0]); });
["dragenter", "dragover"].forEach(t => $("drop").addEventListener(t, ev => { ev.preventDefault(); $("drop").classList.add("over"); }));
["dragleave", "drop"].forEach(t => $("drop").addEventListener(t, ev => { ev.preventDefault(); $("drop").classList.remove("over"); }));
$("drop").addEventListener("drop", ev => { if (ev.dataTransfer.files[0]) setPhoto(ev.dataTransfer.files[0]); });
// A photo dropped just outside the box shouldn't open in place of the page.
["dragover", "drop"].forEach(t => window.addEventListener(t, ev => ev.preventDefault()));

function draw(img, max, quality) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}
async function readPhoto(image) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 65000);
  try {
    const r = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image }), signal: stop.signal });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error((j && j.error) || "The server didn't answer properly. Try again in a minute.");
    return Array.isArray(j.items) ? j.items : [];
  } catch (e) {
    if (e.name === "AbortError") throw new Error("This took too long. Check your connection and try again.");
    if (e instanceof TypeError) throw new Error("You seem to be offline. Connect to the internet and try again.");
    throw e;
  } finally { clearTimeout(timer); }
}

$("form").addEventListener("submit", async ev => {
  ev.preventDefault();
  if (busy) return;
  if (!photo) { say("Choose a photo first.", true); $("file").focus(); return; }
  const img = $("preview"), place = $("ward").value.trim(), where = geo;
  busy = true; $("go").disabled = true; $("go").textContent = "Checking photo"; $("result").replaceChildren();
  say("Reading the packets. This can take up to a minute.");
  try {
    await img.decode();
    const th = draw(img, 112, 0.6);
    const items = await readPhoto(draw(img, 1280, 0.8).split(",")[1]);
    const now = Date.now();
    const added = items.filter(x => x && typeof x === "object").slice(0, 8).map((x, i) => {
      const e = tidy({ brand: x.brand, item: x.item, material: x.material, recyclable: x.recyclable, confidence: x.confidence, ward: place, geo: where, t: now + i, th });
      e.ai = { brand: e.brand, material: e.material, recyclable: e.recyclable };
      return e;
    });
    if (!added.length) say("No litter found in this photo. Go closer and try again.");
    else {
      sample = null; mine.push(...added); $("area").value = "";
      const stored = save();
      render();
      say(stored ? `Found ${plural(added.length, "item")}, now added to your khata.` : "Found it, but this browser's storage is full. Download your report before you close the page.", !stored);
      $("result").replaceChildren(...added.map(e => el("li", {}, el("b", { textContent: title(e) }), el("span", { textContent: `${e.item}. ${MATERIALS[e.material]}.` }), el("span", { textContent: advice(e) }))));
    }
  } catch (e) {
    say(e instanceof DOMException ? "This photo can't be read. Choose another one." : e.message, true);
  }
  busy = false; $("go").disabled = false; $("go").textContent = "Check photo";
});

/* ---------- look ---------- */
$("pick").addEventListener("click", () => $("file").click());
const dark = () => document.documentElement.dataset.theme === "dark";
const nameTheme = () => { $("theme").textContent = dark() ? "Light mode" : "Dark mode"; document.querySelector("meta[name=theme-color]").content = dark() ? "#0c0d0f" : "#ffffff"; };
$("theme").addEventListener("click", () => {
  if (dark()) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = "dark";
  try { localStorage.setItem("kk_theme", dark() ? "dark" : "light"); } catch {}
  nameTheme();
});
nameTheme();

/* ---------- place ---------- */
$("ward").addEventListener("input", () => { geo = null; });
$("geo").addEventListener("click", () => {
  if (!navigator.geolocation) return say("This browser can't share your location. Type the area instead.", true);
  const b = $("geo"); b.disabled = true; say("Finding your area.");
  navigator.geolocation.getCurrentPosition(async p => {
    const at = { lat: +p.coords.latitude.toFixed(3), lng: +p.coords.longitude.toFixed(3) };
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=en&lat=${at.lat}&lon=${at.lng}`);
      const a = (await r.json()).address || {};
      const name = [a.neighbourhood || a.suburb || a.quarter || a.village || a.city_district, a.city || a.town || a.county || a.state_district].filter(Boolean).join(", ");
      if (!name) throw 0;
      $("ward").value = name.slice(0, 80); geo = at; say(`Area set to ${name}. Change it if it's wrong.`);
    } catch { say("Couldn't find the area name. Type it instead.", true); }
    b.disabled = false;
  }, err => {
    b.disabled = false;
    say(err.code === 1 ? "Location is blocked for this site. Allow it in your browser, or type the area." : "Couldn't get your location. Type the area instead.", true);
  }, { timeout: 10000 });
});

/* ---------- khata actions ---------- */
$("rows").addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b || sample) return;
  if (b.dataset.ok !== undefined) {
    const i = b.dataset.ok; mine[i].reviewed = true; save(); render();
    const next = $("rows").querySelector(`[data-edit="${i}"]`); if (next) next.focus();
  } else openEditor(mine[b.dataset.edit]);
});
$("eMat").replaceChildren(...Object.entries(MATERIALS).map(([v, t]) => new Option(t, v)));
function openEditor(e) {
  editing = e;
  $("eBrand").value = named(e) ? e.brand : ""; $("eItem").value = e.item; $("eMat").value = e.material; $("eRec").checked = e.recyclable;
  $("editor").showModal();
}
$("editForm").addEventListener("submit", () => {
  Object.assign(editing, tidy({ ...editing, brand: $("eBrand").value, item: $("eItem").value, material: $("eMat").value, recyclable: $("eRec").checked }), { reviewed: true });
  save(); render();
});
$("eCancel").addEventListener("click", () => $("editor").close());
$("eDelete").addEventListener("click", () => { mine.splice(mine.indexOf(editing), 1); save(); $("editor").close(); render(); $("h-khata").focus(); });
$("clear").addEventListener("click", () => { $("confirm").returnValue = ""; $("confirm").showModal(); });
$("confirm").addEventListener("close", () => { if ($("confirm").returnValue === "yes") { mine = []; save(); $("result").replaceChildren(); say(""); render(); $("h-khata").focus(); } });
$("area").addEventListener("change", () => { shown = PAGE; render(); });
$("more").addEventListener("click", () => { shown += PAGE; render(); });

/* ---------- sample, with invented brands ---------- */
$("sample").addEventListener("click", () => {
  const D = 864e5, kinds = [["Chatpata Chips", "Chips packet", "multilayer sachet", 0, .93, 7], ["Himjal", "Water bottle", "PET", 1, .95, 5], ["Mithu Namkeen", "Namkeen packet", "multilayer sachet", 0, .87, 4],
    ["Aamras Cola", "Soft drink bottle", "PET", 1, .9, 3], ["Doodhwala", "Milk pouch", "other plastic", 0, .78, 2], [NONE, "Torn sachet", "multilayer sachet", 0, .38, 2]];
  const places = ["Station Road", "Main Market", "Lake Side"];
  let n = 0;
  sample = kinds.flatMap(([brand, item, material, r, confidence, k]) => Array.from({ length: k }, () => tidy({ brand, item, material, recyclable: !!r, confidence, ward: places[n % 3], t: Date.now() - (n++ % 9) * D })));
  shown = PAGE; render(); $("h-khata").focus();
});
$("endSample").addEventListener("click", () => { sample = null; render(); $("h-khata").focus(); });

/* ---------- report ---------- */
function cell(v) {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // stops spreadsheets running text as a formula
  return `"${s.replace(/"/g, '""')}"`;
}
$("export").addEventListener("click", () => {
  const a = $("area").value, list = book().filter(e => !a || e.ward.toLowerCase() === a.toLowerCase());
  const head = ["Date", "Brand", "Item", "Material", "Recyclable", "AI confidence", "Checked by a person", "AI's first brand", "AI's first material", "Area", "Latitude", "Longitude", "Sample data"];
  const lines = list.map(e => [new Date(e.t).toLocaleDateString("en-CA"), e.brand, e.item, e.material, e.recyclable ? "yes" : "no", e.confidence, e.reviewed ? "yes" : "no", e.ai ? e.ai.brand : "", e.ai ? e.ai.material : "", e.ward, e.geo ? e.geo.lat : "", e.geo ? e.geo.lng : "", sample ? "yes" : "no"]);
  const url = URL.createObjectURL(new Blob(["\ufeff" + [head, ...lines].map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const l = el("a", { href: url, download: sample ? "kachrakhata-sample.csv" : "kachrakhata-report.csv" });
  document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});

window.addEventListener("storage", ev => { if (ev.key === KEY || ev.key === null) { if ($("editor").open) $("editor").close(); mine = load(); render(); } });
render();
})();
