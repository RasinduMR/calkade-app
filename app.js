/* Calc Kade — Order Desk
   Orders, stock, money and customers for කැල් Kade. Data lives in the shop's Firebase project
   and syncs live between every phone and laptop that is signed in. */
"use strict";

/* ================= small helpers ================= */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const thisMonth = () => today().slice(0, 7);
const money = n => { n = Math.round(num(n)); return (n < 0 ? "-" : "") + "Rs " + Math.abs(n).toLocaleString("en-US"); };
const plain = n => Math.round(num(n)).toLocaleString("en-US");
const daysAgo = d => d ? Math.floor((new Date(today()) - new Date(String(d).slice(0, 10))) / 864e5) : 0;
const niceDate = d => { if (!d) return ""; const x = new Date(String(d).slice(0, 10) + "T00:00:00"); return x.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const monthName = ym => { const [y, m] = ym.split("-"); return new Date(+y, +m - 1, 1).toLocaleString("en-US", { month: "short", year: "numeric" }).toUpperCase(); };
const addMonths = (ym, k) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 1 + k, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
function normPhone(p) { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("94") && d.length === 11) d = "0" + d.slice(2); if (d.length === 9 && d[0] === "7") d = "0" + d; return d; }
const waNumber = p => { const n = normPhone(p); return n.length === 10 && n[0] === "0" ? "94" + n.slice(1) : n; };
const firstName = n => { const w = String(n || "").trim().split(/\s+/).filter(x => !/^(mr|mrs|ms|miss|dr|rev)\.?$/i.test(x)); return w[0] || String(n || "").trim(); };
const shortModel = name => String(name || "").replace(/^casio\s*/i, "").replace(/^fx[-\s]?/i, "").replace(/\s*2nd edition/i, " 2nd").trim();

/* LCD-style number: faint "8"s behind the digits, like a real calculator screen */
function seg(n, minDigits) {
  const s = typeof n === "string" ? n : String(Math.round(num(n)));
  const g = "8".repeat(Math.max(s.replace(/[^0-9]/g, "").length + (s.startsWith("-") ? 1 : 0), minDigits || 0));
  return `<span class="seg"><span class="gh">${g}</span><span class="cur">${esc(s)}</span></span>`;
}

const ICON = {
  desk: '<path d="M4 5h16v10H4z"/><path d="M8 19h8M12 15v4"/>',
  orders: '<path d="M7 3h10l2 3v15H5V6z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  shelf: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><rect x="8" y="6" width="8" height="4" rx="1"/><path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v5M17.5 9.5v5"/>',
  people: '<circle cx="9" cy="8" r="3.3"/><path d="M3 20c.7-3.4 3.2-5.3 6-5.3s5.3 1.9 6 5.3"/><path d="M16 4.6a3.3 3.3 0 0 1 0 6.6M18.6 14.9c1.4.8 2.2 2.4 2.5 5"/>',
  setup: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 19z"/><path d="M9 9.5c.3 2.3 2.2 4.3 4.5 4.8l1.2-1.3 2 1-.4 1.6c-3.8.4-8-3.6-7.7-7.6L10.2 8l1 2z"/>',
  call: '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  move: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  truck: '<path d="M2 6h12v10H2zM14 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  out: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>'
};
const ic = (k, extra) => `<svg viewBox="0 0 24 24" ${extra || ""}>${ICON[k] || ""}</svg>`;

/* ================= constants ================= */
const STATUS = {
  new: { label: "New", color: "var(--blue)", next: "packed", act: "Pack", icon: "box" },
  packed: { label: "Packed", color: "var(--warn)", next: "sent", act: "Send", icon: "truck" },
  sent: { label: "Sent", color: "var(--or)", next: "delivered", act: "Delivered", icon: "check" },
  delivered: { label: "Delivered", color: "var(--good)" },
  returned: { label: "Returned", color: "var(--bad)" },
  cancelled: { label: "Cancelled", color: "var(--faint)" }
};
const OPEN = ["new", "packed", "sent"];
const EXP_CATS = ["Facebook ads", "Packaging", "Stock transport", "Courier / Domex", "Phone & data", "Printing", "Other"];
const DISTRICTS = ["Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar", "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"];
const DEFAULT_MODEL = "claude-sonnet-5-5";
const DEFAULT_WA = [
  { name: "Order confirmed", text: "ආයුබෝවන් {name} 😊\nකැල් Kade එකෙන් ඔබගේ order එක ({orderNo}) ලැබුණා.\n{items}\nමුළු මුදල (delivery සමඟ): රු. {total}\nදින 1-3ක් ඇතුළත ඔබට ලැබෙයි. ස්තූතියි! 🧮" },
  { name: "Parcel sent", text: "ආයුබෝවන් {name},\nඔබගේ calculator parcel එක ({orderNo}) අද {courier} එකට භාර දුන්නා 📦\nTracking no: {tracking}\nලැබෙන විට රු. {total} ගෙවන්න. ස්තූතියි! 🧮" },
  { name: "Delivered — thank you", text: "ස්තූතියි {name}! 🙏\nCalculator එක හොඳින් ලැබුණා කියලා හිතනවා. මොනවා හරි ප්‍රශ්නයක් තියෙනවා නම් අපිට message එකක් දාන්න.\nයාළුවන්ටත් කැල් Kade ගැන කියන්න 😊" },
  { name: "Couldn't reach you", text: "ආයුබෝවන් {name},\nඔබගේ order එක ({orderNo}) ගැන කතා කරන්න call කළා, ඒත් සම්බන්ධ කරගන්න බැරි වුණා. පුළුවන් වෙලාවක reply කරන්න. ස්තූතියි!" }
];
function defaultSettings() {
  return { businessName: "කැල් Kade", phone: "070 312 5455", email: "contact.calkade@gmail.com", address: "Matara, Sri Lanka",
    courier: "Domex", firstKg: 400, extraKg: 150, courierFirstKg: 400, courierExtraKg: 150, warrantyMonths: "",
    wa: JSON.parse(JSON.stringify(DEFAULT_WA)), claudeKey: "", claudeModel: DEFAULT_MODEL, attentionNew: 2, attentionSent: 6 };
}
function defaultProducts() {
  const P = (code, name, price, sort) => ({ id: uid(), code, name, price, cost: 0, weightKg: 0.3, reorder: 3, active: true, sort });
  return [P("100MS", "Casio FX-100MS", 2300, 1), P("991MS", "Casio FX-991MS", 2400, 2), P("991MS-2", "Casio FX-991MS 2nd Edition", 2600, 3),
    P("991ES+", "Casio FX-991ES Plus", 3200, 4), P("991ES+2", "Casio FX-991ES Plus 2nd Edition", 3400, 5), P("991EX", "Casio FX-991EX", 4800, 6)];
}

/* ================= data + live sync ================= */
const COLS = ["orders", "products", "restocks", "expenses", "capital"];
let DB = { settings: defaultSettings(), orders: [], products: [], restocks: [], expenses: [], capital: [] };
const CLOUD = { app: null, auth: null, db: null, user: null, ready: false, unsub: [], last: {}, lastSettings: "", pending: 0 };

function setLed() {
  const l = $("#led"), t = $("#ledTxt"); if (!l) return;
  const on = navigator.onLine;
  l.className = "led" + (!on ? " off" : CLOUD.pending ? " busy" : "");
  t.textContent = !on ? "Offline" : CLOUD.pending ? "Saving" : "Synced";
  l.title = !on ? "Offline — changes are kept and sync when internet is back" : CLOUD.pending ? "Saving…" : "Everything is saved online";
}
addEventListener("online", setLed); addEventListener("offline", setLed);

function save() {
  if (!CLOUD.ready) return;
  const F = window.FB, batches = []; let b = F.writeBatch(CLOUD.db), n = 0;
  const put = (ref, data) => { b.set(ref, data); if (++n >= 450) { batches.push(b); b = F.writeBatch(CLOUD.db); n = 0; } };
  const del = ref => { b.delete(ref); if (++n >= 450) { batches.push(b); b = F.writeBatch(CLOUD.db); n = 0; } };
  COLS.forEach(col => {
    const last = CLOUD.last[col] || (CLOUD.last[col] = new Map()); const seen = new Set();
    (DB[col] || []).forEach(it => {
      if (!it.id) it.id = uid(); seen.add(it.id);
      const j = JSON.stringify(it);
      if (last.get(it.id) !== j) { last.set(it.id, j); put(F.doc(CLOUD.db, col, it.id), JSON.parse(j)); }
    });
    [...last.keys()].forEach(id => { if (!seen.has(id)) { last.delete(id); del(F.doc(CLOUD.db, col, id)); } });
  });
  const ss = JSON.stringify({ settings: DB.settings, app: "calkade-desk", v: 1 });
  if (ss !== CLOUD.lastSettings) { CLOUD.lastSettings = ss; put(F.doc(CLOUD.db, "meta", "settings"), JSON.parse(ss)); }
  if (n) batches.push(b);
  batches.forEach(bt => { CLOUD.pending++; setLed(); bt.commit().catch(e => { console.error(e); toast("Could not save online: " + e.message); }).finally(() => { CLOUD.pending--; setLed(); }); });
}

async function nextOrderNo() {
  const F = window.FB; const localMax = Math.max(1000, ...DB.orders.map(o => num(o.no)));
  if (!CLOUD.ready) return localMax + 1;
  const ref = F.doc(CLOUD.db, "meta", "counters");
  const tx = F.runTransaction(CLOUD.db, async t => { const s = await t.get(ref); const cur = s.exists() ? num(s.data().order) : 0; const nx = Math.max(cur, localMax) + 1; t.set(ref, { order: nx }, { merge: true }); return nx; });
  try { return await Promise.race([tx, new Promise((_, rej) => setTimeout(() => rej(new Error("offline")), 5000))]); }
  catch (e) { return localMax + 1; }
}

let _rt = null;
function soon() {
  clearTimeout(_rt);
  _rt = setTimeout(() => {
    const a = document.activeElement;
    if (a && a.closest && a.closest("#main") && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { soon(); return; }
    render(); if (drawerOpen && drawerRefresh) drawerRefresh();
  }, 250);
}

function listen() {
  const F = window.FB; CLOUD.unsub.forEach(u => u()); CLOUD.unsub = [];
  let left = COLS.length + 1;
  return new Promise(resolve => {
    const done = () => { if (--left === 0) resolve(); };
    COLS.forEach(col => {
      let first = true; const last = CLOUD.last[col] = new Map(); DB[col] = [];
      CLOUD.unsub.push(F.onSnapshot(F.collection(CLOUD.db, col), snap => {
        snap.docChanges().forEach(ch => {
          const id = ch.doc.id, arr = DB[col], i = arr.findIndex(x => x.id === id);
          if (ch.type === "removed") { if (i >= 0) arr.splice(i, 1); last.delete(id); }
          else { const d = { ...ch.doc.data(), id }; last.set(id, JSON.stringify(d)); if (i >= 0) arr[i] = d; else arr.push(d); }
        });
        if (first) { first = false; done(); } else soon();
      }, err => { console.error(err); if (first) { first = false; done(); } toast("Sync problem: " + err.message); }));
    });
    let firstS = true;
    CLOUD.unsub.push(F.onSnapshot(F.doc(CLOUD.db, "meta", "settings"), snap => {
      if (snap.exists()) { const d = snap.data(); CLOUD.lastSettings = JSON.stringify(d); DB.settings = { ...defaultSettings(), ...(d.settings || {}) }; DB._hadSettings = true; }
      if (firstS) { firstS = false; done(); } else soon();
    }, err => { console.error(err); if (firstS) { firstS = false; done(); } }));
  });
}

/* Data written by an earlier version of the app is brought into this shape. */
function normalize() {
  let changed = false;
  const S = DB.settings;
  if (!Array.isArray(S.wa) || !S.wa.length) { S.wa = JSON.parse(JSON.stringify(DEFAULT_WA)); changed = true; }
  if (S.pricing && S.firstKg == null) { Object.assign(S, { firstKg: S.pricing.firstKg, extraKg: S.pricing.extraKg, courierFirstKg: S.pricing.courierFirstKg, courierExtraKg: S.pricing.courierExtraKg }); changed = true; }
  ["pricing", "pinHash", "pinSalt", "domex", "remindNewDays", "remindDispatchDays", "defaultDelivery", "defaultCourierCost"].forEach(k => { if (k in S) { delete S[k]; changed = true; } });
  const MAP = { New: "new", Confirmed: "new", Dispatched: "sent", Delivered: "delivered", Returned: "returned", Cancelled: "cancelled" };
  DB.orders.forEach(o => {
    if (!o.items) { o.items = o.productId ? [{ productId: o.productId, qty: num(o.qty) || 1, price: num(o.price), cost: num(o.unitCost) }] : []; ["productId", "qty", "price", "unitCost"].forEach(k => delete o[k]); changed = true; }
    if (MAP[o.status]) { o.status = MAP[o.status]; changed = true; }
    if (!STATUS[o.status]) { o.status = "new"; changed = true; }
    if (o.payment === "Bank Transfer") { o.payment = "Bank"; changed = true; }
  });
  DB.expenses.forEach(e => { if (e.note == null && e.description != null) { e.note = e.description; delete e.description; changed = true; } });
  DB.products.forEach((p, i) => { if (p.sort == null) { p.sort = i + 1; changed = true; } if (p.weightKg == null) { p.weightKg = 0.3; changed = true; } });
  return changed;
}

/* ================= business maths ================= */
const product = id => DB.products.find(p => p.id === id);
const products = all => [...DB.products].filter(p => all || p.active !== false).sort((a, b) => num(a.sort) - num(b.sort));
const orderNo = o => "CK-" + o.no;
const lineCost = l => { const p = product(l.productId); return num(l.cost) > 0 ? num(l.cost) : (p ? num(p.cost) : 0); };
const units = o => (o.items || []).reduce((a, l) => a + num(l.qty), 0);
const countsForStock = o => o.status !== "cancelled" && o.status !== "returned";
function byWeight(kg, first, extra) { if (kg <= 0) return 0; return num(first) + num(extra) * (Math.ceil(kg - 1e-9) - 1); }
const weightOf = items => items.reduce((a, l) => { const p = product(l.productId); return a + (p ? num(p.weightKg || 0.3) : 0.3) * num(l.qty); }, 0);
const deliveryFor = items => byWeight(weightOf(items), DB.settings.firstKg, DB.settings.extraKg);
const courierFor = items => byWeight(weightOf(items), DB.settings.courierFirstKg, DB.settings.courierExtraKg);
function calc(o) {
  const items = o.items || [];
  const sub = items.reduce((a, l) => a + num(l.qty) * num(l.price), 0);
  const total = sub - num(o.discount) + num(o.delivery);
  const cost = items.reduce((a, l) => a + num(l.qty) * lineCost(l), 0);
  const costKnown = items.every(l => lineCost(l) > 0);
  let profit = total - cost - num(o.courierCost);
  if (o.status === "cancelled") profit = 0; else if (o.status === "returned") profit = -num(o.courierCost);
  return { sub, total, cost, costKnown, profit, units: units(o) };
}
function stockOf(p) {
  const inn = DB.restocks.filter(r => r.productId === p.id).reduce((a, r) => a + num(r.qty), 0);
  const out = DB.orders.filter(countsForStock).reduce((a, o) => a + (o.items || []).filter(l => l.productId === p.id).reduce((x, l) => x + num(l.qty), 0), 0);
  const left = inn - out;
  return { inn, out, left, state: left <= 0 ? "out" : left <= num(p.reorder || 3) ? "low" : "ok" };
}
function inPeriod(d, mode, ym) {
  d = String(d || "");
  if (mode === "today") return d.slice(0, 10) === today();
  if (mode === "month") return d.slice(0, 7) === (ym || thisMonth());
  return true;
}
function periodStats(mode, ym) {
  const os = DB.orders.filter(o => inPeriod(o.date, mode, ym));
  const live = os.filter(o => o.status !== "cancelled");
  const value = live.filter(o => o.status !== "returned").reduce((a, o) => a + calc(o).total, 0);
  const exp = DB.expenses.filter(e => inPeriod(e.date, mode, ym)).reduce((a, e) => a + num(e.amount), 0);
  const profit = live.reduce((a, o) => a + calc(o).profit, 0) - exp;
  const unknownCost = live.some(o => o.status !== "returned" && !calc(o).costKnown);
  return { orders: live.length, units: live.filter(countsForStock).reduce((a, o) => a + units(o), 0), value, profit, exp, unknownCost };
}
function cashMonth(ym) {
  const del = DB.orders.filter(o => o.status === "delivered" && inPeriod(o.date, "month", ym));
  const ret = DB.orders.filter(o => o.status === "returned" && inPeriod(o.date, "month", ym));
  const salesIn = del.reduce((a, o) => a + calc(o).total, 0);
  const courier = [...del, ...ret].reduce((a, o) => a + num(o.courierCost), 0);
  const stock = DB.restocks.filter(r => inPeriod(r.date, "month", ym)).reduce((a, r) => a + num(r.amountPaid), 0);
  const exp = DB.expenses.filter(e => inPeriod(e.date, "month", ym)).reduce((a, e) => a + num(e.amount), 0);
  const profit = del.reduce((a, o) => a + calc(o).profit, 0) + ret.reduce((a, o) => a + calc(o).profit, 0) - exp;
  return { salesIn, courier, stock, exp, profit, delivered: del.length, returned: ret.length };
}
function cashAllTime() {
  const capital = DB.capital.reduce((a, c) => a + num(c.amount), 0);
  const del = DB.orders.filter(o => o.status === "delivered"), ret = DB.orders.filter(o => o.status === "returned");
  const inn = del.reduce((a, o) => a + calc(o).total, 0);
  const courier = [...del, ...ret].reduce((a, o) => a + num(o.courierCost), 0);
  const stock = DB.restocks.reduce((a, r) => a + num(r.amountPaid), 0);
  const exp = DB.expenses.reduce((a, e) => a + num(e.amount), 0);
  const cash = capital + inn - courier - stock - exp;
  const stockValue = products(true).reduce((a, p) => a + Math.max(0, stockOf(p).left) * num(p.cost), 0);
  const cod = DB.orders.filter(o => o.status === "sent" && o.payment !== "Bank").reduce((a, o) => a + calc(o).total - num(o.courierCost), 0);
  return { capital, cash, stockValue, cod };
}
function customers() {
  const m = new Map();
  [...DB.orders].sort((a, b) => num(a.no) - num(b.no)).forEach(o => {
    const k = normPhone(o.phone) || "n:" + String(o.customer || "").toLowerCase();
    let c = m.get(k);
    if (!c) { c = { key: k, orders: 0, spent: 0, delivered: 0, returned: 0, first: o.date, last: o.date, models: {} }; m.set(k, c); }
    Object.assign(c, { name: o.customer || c.name, phone: o.phone || c.phone, whatsapp: o.whatsapp || c.whatsapp, address: o.address || c.address, city: o.city || c.city, district: o.district || c.district });
    c.orders++; if (o.status === "delivered") { c.delivered++; c.spent += calc(o).total; } if (o.status === "returned") c.returned++;
    if ((o.date || "") > (c.last || "")) c.last = o.date;
    (o.items || []).forEach(l => { const p = product(l.productId); if (p) c.models[shortModel(p.name)] = 1; });
  });
  return [...m.values()];
}
const findCustomer = phone => { const k = normPhone(phone); if (k.length < 9) return null; return customers().find(c => c.key === k || normPhone(c.whatsapp) === k) || null; };
const itemsText = o => (o.items || []).map(l => { const p = product(l.productId); return `${p ? p.name : "Calculator"} × ${l.qty}`; }).join("\n");

/* ================= navigation ================= */
const PAGES = [["desk", "Desk", "desk"], ["orders", "Orders", "orders"], ["shelf", "Shelf", "shelf"], ["cash", "Cashbook", "cash"], ["people", "Customers", "people"], ["setup", "Setup", "setup"]];
let page = "desk";
const UI = { mode: "month", orderTab: "new", q: "", cashMonth: thisMonth(), cashTab: "ledger", showDone: 12, custQ: "" };
function go(p, extra) { page = p; Object.assign(UI, extra || {}); render(); window.scrollTo(0, 0); }
function buildNav() {
  $("#nav").innerHTML = PAGES.map(([k, l, i]) => `<button data-go="${k}">${ic(i)}${l}</button>`).join("");
  $("#dock").innerHTML = [["desk", "DESK", "desk"], ["orders", "ORDERS", "orders"], ["+", "", "plus"], ["shelf", "SHELF", "shelf"], ["cash", "CASH", "cash"]]
    .map(([k, l, i]) => k === "+" ? `<button class="plus" id="dockNew" aria-label="New order">${ic("plus")}</button>` : `<button data-go="${k}">${ic(i)}${l}</button>`).join("");
  $$("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  $("#dockNew").onclick = () => openOrder();
  $("#newTop").onclick = () => openOrder();
  $("#mMenu").onclick = e => popMenu(e.currentTarget, [["people", "Customers", () => go("people")], ["setup", "Setup", () => go("setup")], ["cash", "Cashbook", () => go("cash")]]);
}
function render() {
  $$("[data-go]").forEach(b => b.classList.toggle("on", b.dataset.go === page));
  ({ desk: renderDesk, orders: renderOrders, shelf: renderShelf, cash: renderCash, people: renderPeople, setup: renderSetup })[page]();
  setLed();
}

/* ================= DESK ================= */
function renderDesk() {
  const S = periodStats(UI.mode);
  const counts = { new: 0, packed: 0, sent: 0 }; DB.orders.forEach(o => { if (counts[o.status] != null) counts[o.status]++; });
  const delM = DB.orders.filter(o => o.status === "delivered" && inPeriod(o.date, "month")).length;
  const A = cashAllTime();
  const hr = new Date().getHours();
  const hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const ps = products();
  const maxLeft = Math.max(5, ...ps.map(p => stockOf(p).left));
  // things that need doing
  const todo = [];
  DB.orders.filter(o => o.status === "new" && daysAgo(o.date) >= num(DB.settings.attentionNew)).forEach(o => todo.push({ o, c: "var(--blue)", t: `${o.customer} — not packed yet`, s: `${orderNo(o)} · ${daysAgo(o.date)} days old` }));
  DB.orders.filter(o => o.status === "packed").forEach(o => todo.push({ o, c: "var(--warn)", t: `${o.customer} — packed, waiting to send`, s: `${orderNo(o)} · add the ${esc(DB.settings.courier)} tracking no` }));
  DB.orders.filter(o => o.status === "sent" && daysAgo(o.sentAt || o.date) >= num(DB.settings.attentionSent)).forEach(o => todo.push({ o, c: "var(--bad)", t: `${o.customer} — on the road ${daysAgo(o.sentAt || o.date)} days`, s: `${orderNo(o)} · call the customer or check tracking` }));
  // model sales this month
  const sold = {}; DB.orders.filter(o => countsForStock(o) && inPeriod(o.date, "month")).forEach(o => (o.items || []).forEach(l => { sold[l.productId] = (sold[l.productId] || 0) + num(l.qty); }));
  const maxSold = Math.max(1, ...Object.values(sold));
  $("#main").innerHTML = `
  <div class="ph"><div><div class="lbl">${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div><h1>${hello}</h1></div><div class="sp"></div>
    <button class="key or pnew" data-act="new">${ic("plus")}New order</button></div>
  <div class="desk">
    <div class="stack">
      <div class="plate">
        <div class="lcd display">
          <div class="disp-top"><span class="tag">Order value · ${UI.mode === "today" ? "Today" : UI.mode === "month" ? monthName(thisMonth()) : "All time"}</span>
            <div class="modekeys">${["today", "month", "all"].map(m => `<button data-mode="${m}" class="${UI.mode === m ? "on" : ""}">${m.toUpperCase()}</button>`).join("")}</div></div>
          <div class="big-read"><span class="rs">RS</span>${seg(S.value, 6)}</div>
          <div class="reads">
            <div><span class="tag">Orders</span>${seg(S.orders, 3)}</div>
            <div><span class="tag">Calculators</span>${seg(S.units, 3)}</div>
            <div><span class="tag">Est. profit${S.unknownCost ? " *" : ""}</span>${seg(S.profit, 5)}</div>
          </div>
        </div>
        ${S.unknownCost ? `<div class="hint" style="margin-top:10px">* Some models have no buying price yet, so the profit is too high. Set it in <a href="#" data-goto="shelf">Shelf → Edit</a>.</div>` : ""}
        <div class="statuskeys">
          <button class="skey ${counts.new ? "hot" : ""}" data-tab="new"><span class="t">NEW</span><span class="n">${counts.new}</span></button>
          <button class="skey" data-tab="packed"><span class="t">PACKED</span><span class="n">${counts.packed}</span></button>
          <button class="skey" data-tab="sent"><span class="t">ON ROAD</span><span class="n">${counts.sent}</span></button>
          <button class="skey" data-tab="delivered"><span class="t">DONE</span><span class="n">${delM}</span></button>
        </div>
      </div>
      <div class="plate"><h3>To do <span class="sp"></span><span class="chip">${todo.length}</span></h3>
        ${todo.length ? todo.slice(0, 8).map(x => `<div class="todo" data-open="${x.o.id}" style="cursor:pointer"><span class="dot" style="background:${x.c}"></span><div class="tx"><b>${esc(x.t)}</b><span>${x.s}</span></div>${ic("next", 'style="width:16px;height:16px;stroke:var(--faint);fill:none;stroke-width:2"')}</div>`).join("") : `<div class="empty">Nothing waiting. 👌</div>`}
      </div>
    </div>
    <div class="stack">
      <div class="plate"><h3>Shelf <span class="sp"></span><a href="#" data-goto="shelf" class="lbl" style="color:var(--or-ink);text-decoration:none">Open ›</a></h3>
        ${ps.map(p => { const s = stockOf(p); return `<div class="meter"><span class="m">${esc(shortModel(p.name))}</span><div class="bar"><i class="${s.state === "ok" ? "" : s.state}" style="width:${Math.max(0, Math.min(100, s.left / maxLeft * 100))}%"></i></div><span class="q ${s.state === "out" ? "out" : ""}">${s.left}</span></div>`; }).join("") || `<div class="empty">No models yet.</div>`}
      </div>
      <div class="plate"><h3>Sold this month by model</h3>
        <div class="bars">${ps.map(p => `<div><b>${sold[p.id] || 0}</b><i style="height:${Math.round((sold[p.id] || 0) / maxSold * 100)}%"></i><span>${esc(shortModel(p.name).replace(/\s*2nd/, "²"))}</span></div>`).join("")}</div>
      </div>
      <div class="plate"><h3>Money right now</h3>
        <div class="g2" style="gap:10px">
          <div class="lcd"><span class="tag">Cash (est.)</span><div style="text-align:right;font-size:22px;margin-top:6px;position:relative;z-index:1">${seg(A.cash, 5)}</div></div>
          <div class="lcd"><span class="tag">COD on the road</span><div style="text-align:right;font-size:22px;margin-top:6px;position:relative;z-index:1">${seg(A.cod, 5)}</div></div>
        </div>
        <div class="hint" style="margin-top:10px">Stock on the shelf is worth ${money(A.stockValue)} at buying price.</div>
      </div>
    </div>
  </div>`;
  $$("[data-mode]").forEach(b => b.onclick = () => { UI.mode = b.dataset.mode; renderDesk(); });
  $$("[data-tab]").forEach(b => b.onclick = () => go("orders", { orderTab: b.dataset.tab }));
  $$("[data-open]").forEach(b => b.onclick = () => openOrder(b.dataset.open));
  $$("[data-goto]").forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.goto); });
  $("[data-act=new]").onclick = () => openOrder();
}

/* ================= ORDERS (board) ================= */
function matches(o, q) {
  if (!q) return true; q = q.toLowerCase();
  const hay = [orderNo(o), o.customer, o.phone, o.whatsapp, o.city, o.district, o.tracking, o.address, ...(o.items || []).map(l => (product(l.productId) || {}).name)].join(" ").toLowerCase();
  return hay.includes(q) || (normPhone(q).length >= 4 && normPhone(o.phone).includes(normPhone(q)));
}
function orderCard(o) {
  const c = calc(o), st = STATUS[o.status];
  const old = (o.status === "new" && daysAgo(o.date) >= num(DB.settings.attentionNew)) || (o.status === "sent" && daysAgo(o.sentAt || o.date) >= num(DB.settings.attentionSent));
  return `<div class="ocard" data-card="${o.id}">
    <div class="r1"><span class="no">${orderNo(o)}</span>${old ? `<span class="chip warn">${daysAgo(o.status === "sent" ? (o.sentAt || o.date) : o.date)}d</span>` : ""}<span class="dt">${niceDate(o.date)}</span></div>
    <div class="nm">${esc(o.customer || "—")}</div>
    <div class="pl">${esc([o.city, o.district].filter(Boolean).join(", ") || o.phone || "")}</div>
    <div class="items">${(o.items || []).map(l => { const p = product(l.productId); return `<span class="chip or">${esc(p ? shortModel(p.name) : "?")} ×${num(l.qty)}</span>`; }).join("")}
      <span class="chip">${o.payment === "Bank" ? "BANK" : "COD"}</span>${o.tracking ? `<span class="chip">${esc(o.tracking)}</span>` : ""}</div>
    <div class="r3"><span class="amt"><small>RS</small>${plain(c.total)}</span>
      ${st.next ? `<button class="key xs or" data-adv="${o.id}">${ic(st.icon)}${st.act}</button>` : `<span class="chip" style="color:${st.color}">${st.label.toUpperCase()}</span>`}
      <button class="key xs icon" data-wa="${o.id}" title="WhatsApp" style="width:30px">${ic("wa")}</button>
      <button class="key xs icon" data-more="${o.id}" title="More" style="width:30px">${ic("more")}</button></div>
  </div>`;
}
function renderOrders() {
  const q = UI.q;
  const list = DB.orders.filter(o => matches(o, q)).sort((a, b) => num(b.no) - num(a.no));
  const by = s => list.filter(o => o.status === s);
  const done = by("delivered"), closed = list.filter(o => o.status === "returned" || o.status === "cancelled");
  const cols = [["new", by("new")], ["packed", by("packed")], ["sent", by("sent")], ["delivered", done]];
  const tab = UI.orderTab;
  $("#main").innerHTML = `
  <div class="ph"><div><div class="lbl">Order board</div><h1>Orders</h1></div><div class="sp"></div><button class="key or pnew" id="oNew">${ic("plus")}New order</button></div>
  <div class="toolbar"><label class="search">${ic("search")}<input id="oq" placeholder="Search name, phone, CK no, town, tracking…" value="${esc(q)}"></label>
    <div class="sp"></div><button class="key sm ghost deskonly" id="oClosed">Returned & cancelled (${closed.length})</button></div>
  <div class="seg-tabs">${cols.map(([s, l]) => `<button class="key sm ${tab === s ? "on" : ""}" data-otab="${s}">${STATUS[s].label} · ${l.length}</button>`).join("")}<button class="key sm ${tab === "closed" ? "on" : ""}" data-otab="closed">Closed · ${closed.length}</button></div>
  ${tab === "closed" ? `<div class="plate closed-list"><h3>Returned & cancelled</h3>${closed.length ? closed.map(o => `<div class="ocard" data-card="${o.id}"><span class="no">${orderNo(o)} · ${niceDate(o.date)}</span><div><div class="nm" style="margin:0">${esc(o.customer)}</div><div class="pl">${esc(o.city || o.phone || "")}</div></div><span class="chip" style="color:${STATUS[o.status].color}">${STATUS[o.status].label.toUpperCase()}</span><button class="key xs icon" data-more="${o.id}" style="width:30px">${ic("more")}</button></div>`).join("") : `<div class="empty">None.</div>`}<button class="key sm ghost" id="backBoard" style="margin-top:8px">${ic("back")}Back to the board</button></div>`
  : `<div class="board">${cols.map(([s, l]) => {
      const shown = s === "delivered" ? l.slice(0, UI.showDone) : l;
      return `<div class="col ${tab === s ? "show" : ""}"><div class="col-h"><span class="bul" style="background:${STATUS[s].color}"></span><span class="lbl">${STATUS[s].label}</span><span class="cnt">${l.length}</span></div>
        ${shown.map(orderCard).join("") || `<div class="empty">${q ? "No match." : s === "new" ? "No new orders." : "Empty."}</div>`}
        ${s === "delivered" && l.length > shown.length ? `<button class="key sm ghost colmore" id="moreDone">Show ${Math.min(24, l.length - shown.length)} more</button>` : ""}</div>`;
    }).join("")}</div>`}`;
  $("#oNew").onclick = () => openOrder();
  const qi = $("#oq"); qi.oninput = () => { UI.q = qi.value; const p = qi.selectionStart; renderOrders(); const n = $("#oq"); n.focus(); n.setSelectionRange(p, p); };
  $("#oClosed").onclick = () => { UI.orderTab = "closed"; renderOrders(); };
  if ($("#backBoard")) $("#backBoard").onclick = () => { UI.orderTab = "new"; renderOrders(); };
  if ($("#moreDone")) $("#moreDone").onclick = () => { UI.showDone += 24; renderOrders(); };
  $$("[data-otab]").forEach(b => b.onclick = () => { UI.orderTab = b.dataset.otab; renderOrders(); });
  bindCards($("#main"));
}
function bindCards(root) {
  $$("[data-card]", root).forEach(c => c.onclick = e => { if (e.target.closest("button")) return; openOrder(c.dataset.card); });
  $$("[data-adv]", root).forEach(b => b.onclick = () => advance(b.dataset.adv));
  $$("[data-wa]", root).forEach(b => b.onclick = () => waPick(b.dataset.wa, b));
  $$("[data-more]", root).forEach(b => b.onclick = () => orderMenu(b.dataset.more, b));
}
function setStatus(o, s) {
  o.status = s; o[s + "At"] = new Date().toISOString();
  save(); render(); toast(`${orderNo(o)} → ${STATUS[s].label.toUpperCase()}`);
}
function advance(id) {
  const o = DB.orders.find(x => x.id === id); if (!o) return; const nx = STATUS[o.status].next; if (!nx) return;
  if (nx === "sent") return askTracking(o);
  setStatus(o, nx);
}
function askTracking(o, after) {
  sheet(`<h2>Send ${orderNo(o)}</h2>
    <div class="hint">${esc(o.customer)} · ${esc(o.city || "")} — type the ${esc(DB.settings.courier)} tracking number from the waybill.</div>
    <div class="fld"><label>Tracking no</label><input class="in" id="tk" value="${esc(o.tracking || "")}" autocomplete="off" placeholder="e.g. DX123456789"></div>
    <div class="acts"><button class="key ghost" data-x>Cancel</button><button class="key" id="tkSkip">Send without it</button><button class="key or" id="tkOk">${ic("truck")}Mark as sent</button></div>`, () => {
    const go2 = withNo => { if (withNo) o.tracking = $("#tk").value.trim().toUpperCase(); closeSheet(); setStatus(o, "sent"); if (after) after(); };
    $("#tkOk").onclick = () => go2(true); $("#tkSkip").onclick = () => go2(false);
    $("#tk").addEventListener("keydown", e => { if (e.key === "Enter") go2(true); }); setTimeout(() => $("#tk").focus(), 80);
  });
}
function orderMenu(id, btn) {
  const o = DB.orders.find(x => x.id === id); if (!o) return;
  const moves = Object.keys(STATUS).filter(s => s !== o.status);
  popMenu(btn, [
    ["edit", "Open / edit", () => openOrder(id)],
    ["wa", "WhatsApp…", () => waPick(id, btn)],
    ["call", "Call " + (o.phone || ""), () => { location.href = "tel:" + normPhone(o.phone); }],
    "-",
    ["print", "Print invoice", () => printInvoice(o)],
    ["tag", "Print parcel label", () => printLabel(o)],
    "-",
    ...moves.map(s => ["move", "Move to " + STATUS[s].label, () => s === "sent" ? askTracking(o) : setStatus(o, s)]),
    "-",
    ["trash", "Delete order", () => confirmSheet(`Delete ${orderNo(o)}?`, `${esc(o.customer)} — this removes the order for good and puts its calculators back on the shelf.`, "Delete", () => { DB.orders = DB.orders.filter(x => x.id !== id); save(); render(); toast("Deleted " + orderNo(o)); }), "red"]
  ]);
}

/* ================= ORDER DRAWER ================= */
let drawerOpen = false, drawerRefresh = null;
function openDrawer(html, bind) { $("#drawer").innerHTML = html; $("#drawer").classList.add("on"); $("#scrim").classList.add("on"); drawerOpen = true; document.body.style.overflow = "hidden"; bind(); }
function closeDrawer() { $("#drawer").classList.remove("on"); $("#scrim").classList.remove("on"); drawerOpen = false; drawerRefresh = null; document.body.style.overflow = ""; }
$("#scrim").onclick = () => closeDrawer();

function openOrder(id, prefill) {
  const o = id ? DB.orders.find(x => x.id === id) : null;
  const d = o ? JSON.parse(JSON.stringify(o)) : Object.assign({ date: today(), status: "new", customer: "", phone: "", whatsapp: "", address: "", city: "", district: "", items: [], discount: 0, delivery: 0, courierCost: 0, payment: "COD", tracking: "", notes: "" }, prefill || {});
  let autoDel = !o || (num(o.delivery) === deliveryFor(o.items || []) && num(o.courierCost) === courierFor(o.items || []));
  let qmode = "shot";
  const html = `
  <div class="dr-h"><button class="key icon sm" data-close>${ic("close")}</button><div><div class="lbl">${o ? orderNo(o) + " · " + STATUS[o.status].label : "New order"}</div><h2>${o ? esc(o.customer) : "Add an order"}</h2></div><div class="sp"></div>
    ${o ? `<button class="key sm icon" id="dMore">${ic("more")}</button>` : ""}</div>
  <div class="dr-b">
    ${o ? "" : `<div class="sec quick"><span class="lbl">Quick fill with Claude</span>
      <div class="qtabs"><button class="key sm on" data-q="shot">${ic("img")}Screenshot</button><button class="key sm" data-q="text">Paste text</button></div>
      <div id="qShot"><div class="dropz" id="drop"><img id="shot" class="hide"><span id="dropT">Drop or paste (Ctrl+V) the customer's message screenshot — or tap to choose.</span></div><input type="file" id="imgF" accept="image/*" class="hide"></div>
      <div id="qText" class="hide"><textarea class="in" id="qTxt" rows="4" placeholder="Paste the customer's WhatsApp / Messenger message here…"></textarea><div style="margin-top:8px;text-align:right"><button class="key sm or" id="qRead">Read with Claude</button></div></div>
      <div class="qstatus" id="qSt"></div></div>`}
    <div class="sec"><span class="lbl">Calculators</span>
      <div class="models" id="mGrid"></div>
      <div class="lines" id="lines"></div>
      <div class="warnline" id="stockWarn"></div></div>
    <div class="sec"><span class="lbl">Customer</span>
      <div class="row2"><div class="fld"><label>Name *</label><input class="in" id="fName" value="${esc(d.customer)}"></div>
        <div class="fld"><label>Phone *</label><input class="in" id="fPhone" inputmode="tel" value="${esc(d.phone)}" placeholder="07XXXXXXXX"></div></div>
      <div class="hint" id="custHint"></div>
      <div class="fld"><label>WhatsApp no (if different)</label><input class="in" id="fWa" inputmode="tel" value="${esc(d.whatsapp || "")}"></div>
      <div class="fld"><label>Address</label><textarea class="in" id="fAddr" rows="2">${esc(d.address)}</textarea></div>
      <div class="row2"><div class="fld"><label>Town</label><input class="in" id="fCity" value="${esc(d.city)}"></div>
        <div class="fld"><label>District</label><select class="in" id="fDist"><option value="">—</option>${DISTRICTS.map(x => `<option ${x === d.district ? "selected" : ""}>${x}</option>`).join("")}</select></div></div></div>
    <div class="sec"><span class="lbl">Delivery & payment</span>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="segsw" id="fPay"><button data-pay="COD" class="${d.payment !== "Bank" ? "on" : ""}">Cash on delivery</button><button data-pay="Bank" class="${d.payment === "Bank" ? "on" : ""}">Bank transfer</button></div></div>
      <div class="row3"><div class="fld"><label>Delivery (customer)</label><input class="in" type="number" id="fDel" value="${esc(d.delivery)}"></div>
        <div class="fld"><label>Courier (we pay)</label><input class="in" type="number" id="fCour" value="${esc(d.courierCost)}"></div>
        <div class="fld"><label>Discount</label><input class="in" type="number" id="fDisc" value="${esc(d.discount || 0)}"></div></div>
      <div class="hint" id="delHint"></div>
      <div class="row3"><div class="fld"><label>Date</label><input class="in" type="date" id="fDate" value="${esc(d.date)}"></div>
        <div class="fld"><label>Status</label><select class="in" id="fStat">${Object.keys(STATUS).map(s => `<option value="${s}" ${s === d.status ? "selected" : ""}>${STATUS[s].label}</option>`).join("")}</select></div>
        <div class="fld"><label>Tracking no</label><input class="in" id="fTrk" value="${esc(d.tracking)}" autocomplete="off"></div></div>
      <div class="fld"><label>Notes</label><input class="in" id="fNotes" value="${esc(d.notes)}"></div></div>
    ${o ? `<div class="sec"><span class="lbl">Quick actions</span><div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="key sm" id="dWa">${ic("wa")}WhatsApp</button><button class="key sm" id="dCall">${ic("call")}Call</button><button class="key sm" id="dInv">${ic("print")}Invoice</button><button class="key sm" id="dLbl">${ic("tag")}Label</button></div></div>` : ""}
  </div>
  <div class="dr-f"><div class="receipt"><div class="lcd"><div><span class="tag">Total</span><div class="pf" id="rProfit"></div></div><div style="font-size:30px;position:relative;z-index:1;white-space:nowrap"><span class="rs">RS</span><span id="rTot"></span></div></div>
    <button class="key or" id="dSave" style="min-height:58px;padding:0 20px">${o ? "Save" : "Add order"}</button></div></div>`;

  openDrawer(html, () => {
    const read = () => {
      d.customer = $("#fName").value.trim(); d.phone = $("#fPhone").value.trim(); d.whatsapp = $("#fWa").value.trim(); d.address = $("#fAddr").value.trim();
      d.city = $("#fCity").value.trim(); d.district = $("#fDist").value; d.delivery = num($("#fDel").value); d.courierCost = num($("#fCour").value); d.discount = num($("#fDisc").value);
      d.date = $("#fDate").value || today(); d.status = $("#fStat").value; d.tracking = $("#fTrk").value.trim().toUpperCase(); d.notes = $("#fNotes").value.trim();
      $$("[data-lp]").forEach(inp => { const l = d.items[+inp.dataset.lp]; if (l) l.price = num(inp.value); });
    };
    const drawModels = () => {
      $("#mGrid").innerHTML = products().map(p => { const s = stockOf(p); const inO = d.items.find(l => l.productId === p.id);
        const already = o ? (o.items || []).filter(l => l.productId === p.id && countsForStock(o)).reduce((a, l) => a + num(l.qty), 0) : 0;
        const left = s.left + already;
        return `<button class="mtile ${inO ? "sel" : ""}" data-pid="${p.id}"><span class="c">${esc(shortModel(p.name))}</span><span class="p">${money(p.price)}</span><span class="s ${left <= 0 ? "out" : left <= num(p.reorder || 3) ? "low" : ""}">${left} ON SHELF</span>${inO ? `<span class="qb">${num(inO.qty)}</span>` : ""}</button>`; }).join("");
      $$("[data-pid]").forEach(b => b.onclick = () => { read(); const l = d.items.find(x => x.productId === b.dataset.pid); const p = product(b.dataset.pid);
        if (l) l.qty = num(l.qty) + 1; else d.items.push({ productId: p.id, qty: 1, price: num(p.price), cost: num(p.cost) }); upd(true); });
    };
    const drawLines = () => {
      $("#lines").innerHTML = d.items.map((l, i) => { const p = product(l.productId); return `<div class="line"><span class="nm">${esc(p ? p.name : "Removed model")}</span>
        <div class="stepper"><button data-dec="${i}">−</button><span>${num(l.qty)}</span><button data-inc="${i}">+</button></div>
        <input class="in" type="number" data-lp="${i}" value="${esc(l.price)}" title="Unit price">
        <button class="key xs icon ghost" data-rm="${i}" style="width:28px">${ic("close")}</button></div>`; }).join("") || `<div class="hint">Tap a model above to add it. Tap again to add one more.</div>`;
      $$("[data-inc]").forEach(b => b.onclick = () => { read(); d.items[+b.dataset.inc].qty++; upd(true); });
      $$("[data-dec]").forEach(b => b.onclick = () => { read(); const l = d.items[+b.dataset.dec]; l.qty = Math.max(1, num(l.qty) - 1); upd(true); });
      $$("[data-rm]").forEach(b => b.onclick = () => { read(); d.items.splice(+b.dataset.rm, 1); upd(true); });
      $$("[data-lp]").forEach(inp => inp.oninput = () => { read(); upd(false); });
    };
    const upd = redraw => {
      if (redraw) { drawModels(); drawLines(); }
      const kg = weightOf(d.items);
      if (autoDel) { d.delivery = deliveryFor(d.items); d.courierCost = courierFor(d.items); $("#fDel").value = d.delivery; $("#fCour").value = d.courierCost; }
      $("#delHint").innerHTML = autoDel ? `Worked out from weight: ${kg.toFixed(1)} kg.` : `<a href="#" id="delAuto">Work it out from weight (${kg.toFixed(1)} kg)</a>`;
      if ($("#delAuto")) $("#delAuto").onclick = e => { e.preventDefault(); autoDel = true; upd(false); };
      const c = calc(d);
      $("#rTot").innerHTML = seg(c.total, 5);
      $("#rProfit").textContent = !d.items.length ? "ADD A MODEL" : c.costKnown ? `PROFIT ${money(c.profit)}` : "SET BUYING PRICE TO SEE PROFIT";
      // stock check
      const warn = d.items.filter(l => { const p = product(l.productId); if (!p) return false; const s = stockOf(p); const already = o && countsForStock(o) ? (o.items || []).filter(x => x.productId === p.id).reduce((a, x) => a + num(x.qty), 0) : 0; return countsForStock(d) && num(l.qty) > s.left + already; })
        .map(l => shortModel(product(l.productId).name));
      $("#stockWarn").textContent = warn.length ? `Not enough on the shelf: ${warn.join(", ")}. Add stock in Shelf, or the count will go below zero.` : "";
      const cu = findCustomer(d.phone);
      const h = $("#custHint");
      if (cu && !(o && cu.orders === 1)) { h.innerHTML = `Returning customer · ${cu.orders} order(s), ${cu.delivered} delivered${cu.returned ? `, <span style="color:var(--bad)">${cu.returned} returned</span>` : ""}${!d.address && cu.address ? ` · <a href="#" id="useCu">use saved address</a>` : ""}`;
        if ($("#useCu")) $("#useCu").onclick = e => { e.preventDefault(); $("#fName").value = $("#fName").value || cu.name || ""; $("#fAddr").value = cu.address || ""; $("#fCity").value = cu.city || ""; $("#fDist").value = cu.district || ""; read(); upd(false); }; }
      else h.textContent = "";
    };
    drawerRefresh = () => { read(); upd(true); };
    $("[data-close]").onclick = closeDrawer;
    ["#fDel", "#fCour"].forEach(s => $(s).addEventListener("input", () => { autoDel = false; }));
    $$("#drawer .dr-b .in").forEach(el => el.addEventListener("input", () => { read(); upd(false); }));
    $$("[data-pay]").forEach(b => b.onclick = () => { d.payment = b.dataset.pay; $$("[data-pay]").forEach(x => x.classList.toggle("on", x === b)); });
    upd(true);
    if (o) {
      $("#dMore").onclick = e => orderMenu(o.id, e.currentTarget);
      $("#dWa").onclick = e => waPick(o.id, e.currentTarget); $("#dCall").onclick = () => { location.href = "tel:" + normPhone(o.phone); };
      $("#dInv").onclick = () => printInvoice(o); $("#dLbl").onclick = () => printLabel(o);
    } else {
      $$("[data-q]").forEach(b => b.onclick = () => { qmode = b.dataset.q; $$("[data-q]").forEach(x => x.classList.toggle("on", x === b)); $("#qShot").classList.toggle("hide", qmode !== "shot"); $("#qText").classList.toggle("hide", qmode !== "text"); });
      const drop = $("#drop");
      drop.onclick = () => $("#imgF").click();
      $("#imgF").onchange = e => { if (e.target.files[0]) readOrder({ file: e.target.files[0] }); };
      drop.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("over"); });
      drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); const f = [...e.dataTransfer.files].find(f => f.type.startsWith("image/")); if (f) readOrder({ file: f }); });
      $("#qRead").onclick = () => { const t = $("#qTxt").value.trim(); if (t) readOrder({ text: t }); };
      setTimeout(() => $("#fName").focus({ preventScroll: true }), 300);
    }
    const readOrder = async src => {
      const st = $("#qSt"); st.className = "qstatus"; st.innerHTML = "Claude is reading it…";
      try {
        let content;
        if (src.file) { const img = await toJpeg(src.file); $("#shot").src = img.dataUrl; $("#shot").classList.remove("hide"); $("#dropT").textContent = "Reading this screenshot…"; content = [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.base64 } }, { type: "text", text: extractPrompt(false) }]; }
        else content = [{ type: "text", text: extractPrompt(true) + "\n\nMessage:\n\"\"\"\n" + src.text + "\n\"\"\"" }];
        const txt = window.__mockClaude ? await window.__mockClaude(content) : await claude(content, 1000);
        const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error("Claude did not send back the details");
        const r = JSON.parse(m[0]); let n = 0;
        const set = (sel, v) => { if (v != null && String(v).trim() !== "") { $(sel).value = String(v).trim(); $(sel).classList.add("auto"); n++; } };
        set("#fName", r.name);
        const ph = normPhone(r.phone); set("#fPhone", ph.length === 10 ? ph : r.phone);
        const cn = normPhone(r.chat_number); if (cn && cn !== ph) set("#fWa", cn.length === 10 ? cn : r.chat_number);
        set("#fAddr", r.address); set("#fCity", r.city);
        if (r.district) { const dm = DISTRICTS.find(x => x.toLowerCase() === String(r.district).toLowerCase().trim()); if (dm) set("#fDist", dm); }
        const notes = [r.notes, r.phone2 && normPhone(r.phone2) !== cn ? "2nd phone: " + r.phone2 : ""].filter(Boolean).join(" · "); if (notes) set("#fNotes", notes);
        read();
        (Array.isArray(r.items) ? r.items : []).forEach(it => {
          const k = String(it.model || "").toLowerCase().replace(/[^a-z0-9]/g, ""); if (!k) return;
          const p = products().find(p => p.name.toLowerCase().replace(/[^a-z0-9]/g, "") === k); if (!p) return;
          const l = d.items.find(x => x.productId === p.id); const q = Math.max(1, parseInt(it.qty) || 1);
          if (l) l.qty = q; else d.items.push({ productId: p.id, qty: q, price: num(p.price), cost: num(p.cost) }); n++;
        });
        upd(true);
        st.className = "qstatus ok"; st.textContent = n ? `Filled ${n} thing(s). Check the green fields, then add the order.` : "No order details found — please type them.";
        if ($("#dropT")) $("#dropT").textContent = "Drop another screenshot to read again.";
      } catch (e) {
        st.className = "qstatus err";
        st.textContent = e.message === "NO_KEY" ? "Claude isn't connected yet — add your API key in Setup → Claude. You can still type the details." :
          /x-api-key|authentication|401/i.test(e.message) ? "The Claude key is not right. Paste it again in Setup → Claude." :
          /credit|billing|balance/i.test(e.message) ? "No Claude API credit left. Top up in the Claude Console." : "Claude couldn't read it: " + e.message;
      }
    };
    document.onpaste = e => { if (!drawerOpen || o) return; const f = [...(e.clipboardData || {}).files || []].find(f => f.type.startsWith("image/")); if (f) { e.preventDefault(); readOrder({ file: f }); } };
    $("#dSave").onclick = async () => {
      read();
      if (!d.customer || !d.phone) { toast("Add the customer name and phone"); (d.customer ? $("#fPhone") : $("#fName")).focus(); return; }
      if (!d.items.length) { toast("Pick at least one calculator model"); return; }
      if (o) {
        if (d.status !== o.status) d[d.status + "At"] = new Date().toISOString();
        Object.assign(o, d); toast(orderNo(o) + " saved");
      } else {
        $("#dSave").disabled = true;
        const no = await nextOrderNo();
        const n = { ...d, id: uid(), no, created: new Date().toISOString() }; n[n.status + "At"] = n.created;
        DB.orders.push(n); toast(orderNo(n) + " added");
      }
      save(); closeDrawer(); render();
    };
  });
}

/* ================= SHELF ================= */
function renderShelf() {
  const ps = products(true);
  const rs = [...DB.restocks].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $("#main").innerHTML = `
  <div class="ph"><div><div class="lbl">Stock</div><h1>Shelf</h1><div class="sub">Calculators go off the shelf when an order is added, and come back if it's cancelled or returned.</div></div><div class="sp"></div>
    <button class="key" id="pNew">${ic("plus")}New model</button><button class="key or" id="rNew">${ic("box")}Add stock</button></div>
  <div class="shelf">${ps.map(p => { const s = stockOf(p); const margin = num(p.cost) > 0 ? num(p.price) - num(p.cost) : null;
    return `<div class="calc ${p.active === false ? "off" : ""}"><div class="brandline"><b>${esc(p.name)}</b><span>${esc(p.code || "")}</span></div>
      <div class="lcd"><div class="stockread"><span class="tag">${s.state === "out" ? "OUT OF STOCK" : s.state === "low" ? "LOW STOCK" : "ON SHELF"}</span>${seg(s.left, 3)}</div></div>
      <div class="kv"><div><span>SELL</span><b>${plain(p.price)}</b></div><div><span>BUY</span><b style="${num(p.cost) > 0 ? "" : "color:var(--warn)"}">${num(p.cost) > 0 ? plain(p.cost) : "SET"}</b></div><div><span>MARGIN</span><b style="color:var(--good)">${margin == null ? "—" : plain(margin)}</b></div></div>
      <div class="hint" style="font-size:12px">${s.inn} in · ${s.out} sold${p.active === false ? " · hidden from orders" : ""}</div>
      <div class="keys"><button class="key sm or" data-rs="${p.id}">+ Stock</button><button class="key sm" data-pe="${p.id}">${ic("edit")}Edit</button></div></div>`; }).join("")}</div>
  <div class="plate" style="margin-top:20px"><h3>Stock bought</h3>
    ${rs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Model</th><th class="n">Qty</th><th class="n">Paid</th><th class="n">Each</th><th>Note</th><th></th></tr></thead><tbody>
    ${rs.map(r => { const p = product(r.productId); return `<tr><td>${niceDate(r.date)}</td><td>${esc(p ? p.name : "?")}</td><td class="n">${num(r.qty)}</td><td class="n">${plain(r.amountPaid)}</td><td class="n">${num(r.qty) ? plain(num(r.amountPaid) / num(r.qty)) : "—"}</td><td>${esc(r.note || "")}</td><td class="n"><button class="key xs ghost" data-rd="${r.id}">${ic("trash")}</button></td></tr>`; }).join("")}</tbody></table></div>`
    : `<div class="empty">No stock added yet. Press “Add stock” when calculators come in.</div>`}</div>`;
  $("#pNew").onclick = () => editProduct();
  $("#rNew").onclick = () => addStock();
  $$("[data-rs]").forEach(b => b.onclick = () => addStock(b.dataset.rs));
  $$("[data-pe]").forEach(b => b.onclick = () => editProduct(b.dataset.pe));
  $$("[data-rd]").forEach(b => b.onclick = () => confirmSheet("Delete this stock entry?", "The shelf count goes down by that many.", "Delete", () => { DB.restocks = DB.restocks.filter(r => r.id !== b.dataset.rd); save(); render(); }));
}
function addStock(pid) {
  const ps = products(); const p0 = product(pid) || ps[0] || {};
  sheet(`<h2>Add stock</h2>
    <div class="fld"><label>Model</label><select class="in" id="sP">${ps.map(p => `<option value="${p.id}" ${p.id === p0.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
    <div class="row2"><div class="fld"><label>How many</label><input class="in" type="number" min="1" id="sQ" value="10"></div><div class="fld"><label>Total paid (Rs)</label><input class="in" type="number" id="sA" placeholder="for all of them"></div></div>
    <div class="row2"><div class="fld"><label>Date</label><input class="in" type="date" id="sD" value="${today()}"></div><div class="fld"><label>Note</label><input class="in" id="sN" placeholder="e.g. Robert Agencies"></div></div>
    <label class="hint" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sU" checked> Use this as the model's buying price</label>
    <div class="hint" id="sEach"></div>
    <div class="acts"><button class="key ghost" data-x>Cancel</button><button class="key or" id="sOk">Add to shelf</button></div>`, () => {
    const each = () => { const q = num($("#sQ").value), a = num($("#sA").value); $("#sEach").textContent = q && a ? `That's ${money(a / q)} each.` : ""; };
    $("#sQ").oninput = each; $("#sA").oninput = each;
    $("#sOk").onclick = () => { const q = Math.round(num($("#sQ").value)); if (q <= 0) { toast("Type how many"); return; }
      const a = num($("#sA").value), p = product($("#sP").value);
      DB.restocks.push({ id: uid(), productId: p.id, qty: q, amountPaid: a, date: $("#sD").value || today(), note: $("#sN").value.trim() });
      if ($("#sU").checked && a > 0) p.cost = Math.round(a / q);
      save(); closeSheet(); render(); toast(`+${q} ${shortModel(p.name)} on the shelf`); };
    setTimeout(() => $("#sQ").select(), 80);
  });
}
function editProduct(id) {
  const p = id ? product(id) : null; const v = p || { name: "", code: "", price: 0, cost: 0, weightKg: 0.3, reorder: 3, active: true };
  sheet(`<h2>${p ? "Edit model" : "New model"}</h2>
    <div class="row2"><div class="fld"><label>Name</label><input class="in" id="pN" value="${esc(v.name)}" placeholder="Casio FX-991CW"></div><div class="fld"><label>Short code</label><input class="in" id="pC" value="${esc(v.code)}"></div></div>
    <div class="row2"><div class="fld"><label>Selling price</label><input class="in" type="number" id="pP" value="${esc(v.price)}"></div><div class="fld"><label>Buying price</label><input class="in" type="number" id="pB" value="${esc(v.cost || "")}" placeholder="what one costs you"></div></div>
    <div class="row2"><div class="fld"><label>Weight (kg, with box)</label><input class="in" type="number" step="0.05" id="pW" value="${esc(v.weightKg)}"></div><div class="fld"><label>Warn when this many left</label><input class="in" type="number" id="pR" value="${esc(v.reorder)}"></div></div>
    <label class="hint" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pA" ${v.active !== false ? "checked" : ""}> Show in new orders</label>
    <div class="acts">${p ? `<button class="key ghost red" id="pDel">Delete</button><span class="sp"></span>` : ""}<button class="key ghost" data-x>Cancel</button><button class="key or" id="pOk">Save</button></div>`, () => {
    $("#pOk").onclick = () => { const d = { name: $("#pN").value.trim(), code: $("#pC").value.trim(), price: num($("#pP").value), cost: num($("#pB").value), weightKg: num($("#pW").value) || 0.3, reorder: num($("#pR").value), active: $("#pA").checked };
      if (!d.name) { toast("Type the model name"); return; }
      if (p) Object.assign(p, d); else DB.products.push({ id: uid(), sort: Math.max(0, ...DB.products.map(x => num(x.sort))) + 1, ...d });
      save(); closeSheet(); render(); toast("Saved"); };
    if (p) $("#pDel").onclick = () => { const used = DB.orders.some(o => (o.items || []).some(l => l.productId === p.id));
      if (used) { toast("It's used in orders — untick “Show in new orders” instead"); return; }
      DB.products = DB.products.filter(x => x.id !== p.id); DB.restocks = DB.restocks.filter(r => r.productId !== p.id); save(); closeSheet(); render(); };
  });
}

/* ================= CASHBOOK ================= */
function renderCash() {
  const ym = UI.cashMonth, M = cashMonth(ym), A = cashAllTime();
  const rows = [];
  DB.orders.filter(o => (o.status === "delivered" || o.status === "returned") && inPeriod(o.date, "month", ym)).forEach(o => {
    const c = calc(o);
    if (o.status === "delivered") rows.push({ d: o.date, t: `${orderNo(o)} · ${o.customer}`, s: o.payment === "Bank" ? "Bank transfer" : `COD ${plain(c.total)} − courier ${plain(o.courierCost)}`, a: c.total - num(o.courierCost), k: "sale" });
    else rows.push({ d: o.date, t: `${orderNo(o)} · ${o.customer}`, s: "Returned — courier cost lost", a: -num(o.courierCost), k: "ret" });
  });
  DB.restocks.filter(r => inPeriod(r.date, "month", ym) && num(r.amountPaid)).forEach(r => { const p = product(r.productId); rows.push({ d: r.date, t: `Stock · ${p ? shortModel(p.name) : "?"} × ${r.qty}`, s: r.note || "", a: -num(r.amountPaid), k: "stock" }); });
  DB.expenses.filter(e => inPeriod(e.date, "month", ym)).forEach(e => rows.push({ d: e.date, t: e.category || "Expense", s: e.note || "", a: -num(e.amount), k: "exp", id: e.id }));
  DB.capital.filter(c => inPeriod(c.date, "month", ym)).forEach(c => rows.push({ d: c.date, t: "Money put in", s: c.who || "", a: num(c.amount), k: "cap", id: c.id }));
  rows.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  const last6 = [...Array(6)].map((_, i) => addMonths(thisMonth(), -i)).reverse().map(m => ({ m, ...cashMonth(m) }));
  const maxP = Math.max(1, ...last6.map(x => Math.abs(x.profit)));
  $("#main").innerHTML = `
  <div class="ph"><div><div class="lbl">Money</div><h1>Cashbook</h1></div><div class="sp"></div>
    <div class="monthpick"><button class="key sm icon" id="mPrev">${ic("back")}</button><span class="m">${monthName(ym)}</span><button class="key sm icon" id="mNext" ${ym >= thisMonth() ? "disabled" : ""}>${ic("next")}</button></div></div>
  <div class="plate"><div class="lcd"><div class="cash-lcd">
    <div><span class="tag">Sales delivered</span>${seg(M.salesIn, 5)}</div>
    <div><span class="tag">Stock bought</span>${seg(M.stock, 5)}</div>
    <div><span class="tag">Expenses + courier</span>${seg(M.exp + M.courier, 5)}</div>
    <div><span class="tag">Profit</span>${seg(M.profit, 5)}</div></div></div>
    <div class="hint" style="margin-top:10px">Profit = delivered orders minus their calculators' buying price, courier and this month's expenses. Stock bought isn't a loss — it's still on the shelf.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="key or sm" id="eNew">${ic("plus")}Expense</button><button class="key sm" id="cNew">${ic("plus")}Money put in</button><button class="key sm" id="rNew2">${ic("box")}Stock bought</button></div></div>
  <div class="g2" style="margin-top:18px">
    <div class="plate"><h3>${monthName(ym)} ledger <span class="sp"></span><span class="chip">${rows.length}</span></h3>
      ${rows.length ? `<div class="tbl-wrap"><table class="tbl"><tbody>${rows.map(r => `<tr><td style="width:62px;color:var(--dim);font-family:var(--mono);font-size:12px">${niceDate(r.d)}</td><td><b style="font-weight:600">${esc(r.t)}</b><div class="hint" style="font-size:12px">${esc(r.s)}</div></td><td class="n ${r.a < 0 ? "minus" : "plus"}">${r.a < 0 ? "−" : "+"}${plain(Math.abs(r.a))}</td><td class="n" style="width:36px">${r.id ? `<button class="key xs ghost" data-del="${r.k}:${r.id}">${ic("trash")}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Nothing this month yet.</div>`}</div>
    <div class="stack">
      <div class="plate"><h3>Profit — last 6 months</h3>
        <div class="bars">${last6.map(x => `<div><b style="color:${x.profit < 0 ? "var(--bad)" : "var(--ink)"}">${Math.abs(x.profit) < 1000 ? Math.round(x.profit) : (x.profit / 1000).toFixed(1) + "k"}</b><i style="height:${Math.round(Math.abs(x.profit) / maxP * 100)}%;${x.profit < 0 ? "background:var(--bad)" : ""}"></i><span>${monthName(x.m).slice(0, 3)}</span></div>`).join("")}</div></div>
      <div class="plate"><h3>The whole business</h3>
        <table class="tbl"><tbody>
          <tr><td>Money put in</td><td class="n">${money(A.capital)}</td></tr>
          <tr><td>Cash in hand (est.)</td><td class="n">${money(A.cash)}</td></tr>
          <tr><td>COD still to come</td><td class="n">${money(A.cod)}</td></tr>
          <tr><td>Stock on the shelf (buying price)</td><td class="n">${money(A.stockValue)}</td></tr>
          <tr><td><b>Business worth</b></td><td class="n"><b>${money(A.cash + A.cod + A.stockValue)}</b></td></tr></tbody></table>
        <div class="hint" style="margin-top:8px">Add each time you put your own money in with “Money put in”, so the cash in hand is right.</div></div>
    </div></div>`;
  $("#mPrev").onclick = () => { UI.cashMonth = addMonths(ym, -1); renderCash(); };
  $("#mNext").onclick = () => { UI.cashMonth = addMonths(ym, 1); renderCash(); };
  $("#eNew").onclick = () => addExpense(); $("#cNew").onclick = () => addCapital(); $("#rNew2").onclick = () => addStock();
  $$("[data-del]").forEach(b => b.onclick = () => { const [k, id] = b.dataset.del.split(":"); const col = k === "exp" ? "expenses" : "capital";
    confirmSheet("Delete this entry?", "", "Delete", () => { DB[col] = DB[col].filter(x => x.id !== id); save(); render(); }); });
}
function addExpense() {
  sheet(`<h2>Expense</h2>
    <div class="row2"><div class="fld"><label>Amount (Rs)</label><input class="in" type="number" id="xA"></div><div class="fld"><label>Date</label><input class="in" type="date" id="xD" value="${today()}"></div></div>
    <div class="fld"><label>What for</label><select class="in" id="xC">${EXP_CATS.map(c => `<option>${c}</option>`).join("")}</select></div>
    <div class="fld"><label>Note</label><input class="in" id="xN" placeholder="e.g. 991EX boost post"></div>
    <div class="acts"><button class="key ghost" data-x>Cancel</button><button class="key or" id="xOk">Save</button></div>`, () => {
    $("#xOk").onclick = () => { const a = num($("#xA").value); if (a <= 0) { toast("Type the amount"); return; }
      DB.expenses.push({ id: uid(), amount: a, date: $("#xD").value || today(), category: $("#xC").value, note: $("#xN").value.trim() }); save(); closeSheet(); render(); toast("Expense saved"); };
    setTimeout(() => $("#xA").focus(), 80);
  });
}
function addCapital() {
  sheet(`<h2>Money put in</h2><div class="hint">Your own money that went into the business (to buy stock, ads…).</div>
    <div class="row2"><div class="fld"><label>Amount (Rs)</label><input class="in" type="number" id="kA"></div><div class="fld"><label>Date</label><input class="in" type="date" id="kD" value="${today()}"></div></div>
    <div class="fld"><label>Who</label><input class="in" id="kW" value="Rasindu"></div>
    <div class="acts"><button class="key ghost" data-x>Cancel</button><button class="key or" id="kOk">Save</button></div>`, () => {
    $("#kOk").onclick = () => { const a = num($("#kA").value); if (a <= 0) { toast("Type the amount"); return; }
      DB.capital.push({ id: uid(), amount: a, date: $("#kD").value || today(), who: $("#kW").value.trim() }); save(); closeSheet(); render(); toast("Saved"); };
    setTimeout(() => $("#kA").focus(), 80);
  });
}

/* ================= CUSTOMERS ================= */
function renderPeople() {
  const q = UI.custQ.toLowerCase();
  const list = customers().filter(c => !q || [c.name, c.phone, c.city, c.district].join(" ").toLowerCase().includes(q)).sort((a, b) => String(b.last).localeCompare(String(a.last)));
  const all = customers(); const repeat = all.filter(c => c.orders > 1).length;
  $("#main").innerHTML = `
  <div class="ph"><div><div class="lbl">${all.length} people · ${repeat} came back</div><h1>Customers</h1></div><div class="sp"></div><button class="key sm" id="csv">Download CSV</button></div>
  <div class="toolbar"><label class="search">${ic("search")}<input id="cq" placeholder="Search name, phone, town…" value="${esc(UI.custQ)}"></label></div>
  <div class="plate">${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Customer</th><th>Town</th><th>Models</th><th class="n">Orders</th><th class="n">Spent</th><th class="n">Last</th><th></th></tr></thead><tbody>
    ${list.map(c => `<tr><td><b style="font-weight:600">${esc(c.name)}</b><div class="hint" style="font-size:12px;font-family:var(--mono)">${esc(c.phone || "")}</div></td><td>${esc(c.city || c.district || "")}</td><td>${Object.keys(c.models).map(m => `<span class="chip or" style="margin:1px">${esc(m)}</span>`).join("")}</td>
      <td class="n">${c.orders}${c.returned ? ` <span class="chip bad">${c.returned}R</span>` : ""}</td><td class="n">${plain(c.spent)}</td><td class="n">${niceDate(c.last)}</td>
      <td class="n" style="white-space:nowrap"><a class="key xs icon" style="width:30px" href="https://wa.me/${waNumber(c.whatsapp || c.phone)}" target="_blank" rel="noopener">${ic("wa")}</a> <a class="key xs icon" style="width:30px" href="tel:${normPhone(c.phone)}">${ic("call")}</a> <button class="key xs" data-cord="${esc(c.phone || "")}">Order</button></td></tr>`).join("")}</tbody></table></div>`
    : `<div class="empty">${q ? "No match." : "Customers show up here after the first order."}</div>`}</div>`;
  const ci = $("#cq"); ci.oninput = () => { UI.custQ = ci.value; const p = ci.selectionStart; renderPeople(); const n = $("#cq"); n.focus(); n.setSelectionRange(p, p); };
  $("#csv").onclick = exportCustomers;
  $$("[data-cord]").forEach(b => b.onclick = () => { const c = findCustomer(b.dataset.cord); openOrder(null, c ? { customer: c.name, phone: c.phone, whatsapp: c.whatsapp || "", address: c.address || "", city: c.city || "", district: c.district || "" } : {}); });
}

/* ================= SETUP ================= */
function renderSetup() {
  const S = DB.settings;
  $("#main").innerHTML = `
  <div class="ph"><div><div class="lbl">Signed in as ${esc(CLOUD.user ? CLOUD.user.email : "")}</div><h1>Setup</h1></div><div class="sp"></div><button class="key ghost" id="signOut">${ic("out")}Sign out</button></div>
  <div class="g2">
    <div class="stack">
      <div class="plate"><h3>Shop details <span class="sp"></span><span class="hint" style="text-transform:none;letter-spacing:0;font-family:var(--ui)">on invoices & labels</span></h3>
        <div class="stack" style="gap:10px">
          <div class="row2"><div class="fld"><label>Shop name</label><input class="in" id="sName" value="${esc(S.businessName)}"></div><div class="fld"><label>Phone</label><input class="in" id="sPhone" value="${esc(S.phone)}"></div></div>
          <div class="fld"><label>Email</label><input class="in" id="sMail" value="${esc(S.email)}"></div>
          <div class="fld"><label>Address</label><input class="in" id="sAddr" value="${esc(S.address)}"></div>
          <div class="fld"><label>Warranty (months) — printed on invoices, empty = not shown</label><input class="in" type="number" min="0" id="sWar" value="${esc(S.warrantyMonths)}"></div></div></div>
      <div class="plate"><h3>Delivery</h3>
        <div class="stack" style="gap:10px">
          <div class="fld"><label>Courier</label><input class="in" id="sCour" value="${esc(S.courier)}"></div>
          <div class="row2"><div class="fld"><label>Customer pays · first kg</label><input class="in" type="number" id="sF" value="${esc(S.firstKg)}"></div><div class="fld"><label>Customer pays · each extra kg</label><input class="in" type="number" id="sE" value="${esc(S.extraKg)}"></div></div>
          <div class="row2"><div class="fld"><label>Courier charges us · first kg</label><input class="in" type="number" id="sCF" value="${esc(S.courierFirstKg)}"></div><div class="fld"><label>Courier charges us · extra kg</label><input class="in" type="number" id="sCE" value="${esc(S.courierExtraKg)}"></div></div>
          <div class="hint" id="delEx"></div>
          <div class="row2"><div class="fld"><label>Flag new orders after (days)</label><input class="in" type="number" id="sAN" value="${esc(S.attentionNew)}"></div><div class="fld"><label>Flag parcels on the road after (days)</label><input class="in" type="number" id="sAS" value="${esc(S.attentionSent)}"></div></div></div></div>
      <button class="key or" id="sSave" style="justify-self:start">Save setup</button>
    </div>
    <div class="stack">
      <div class="plate"><h3>Claude — reads order screenshots</h3>
        <div class="stack" style="gap:10px">
          <div class="fld"><label>Claude API key</label><input class="in" type="password" id="sKey" value="${esc(S.claudeKey)}" placeholder="sk-ant-…" autocomplete="off"></div>
          <div class="fld"><label>Model</label><input class="in" id="sModel" value="${esc(S.claudeModel || DEFAULT_MODEL)}"></div>
          <div class="hint">The key is saved in the shop's online account, so every phone you sign in on can read screenshots. Get one at console.anthropic.com.</div>
          <button class="key sm" id="sKeySave" style="justify-self:start">Save key</button></div></div>
      <div class="plate"><h3>WhatsApp messages</h3>
        <div class="hint" style="margin-bottom:10px">Use {name} {orderNo} {items} {total} {tracking} {courier} {shop}</div>
        <div class="stack" style="gap:12px" id="waList">${S.wa.map((w, i) => `<div class="fld"><input class="in" data-wn="${i}" value="${esc(w.name)}" style="font-weight:600"><textarea class="in" data-wt="${i}" rows="4">${esc(w.text)}</textarea></div>`).join("")}</div>
        <div style="display:flex;gap:8px;margin-top:10px"><button class="key sm" id="waAdd">${ic("plus")}Add message</button><button class="key sm or" id="waSave">Save messages</button></div></div>
      <div class="plate"><h3>Backup</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="key sm" id="bDown">Download backup</button><button class="key sm" id="bUp">Restore backup…</button><button class="key sm" id="oCsv">Orders CSV</button><input type="file" id="bFile" accept=".json" class="hide"></div>
        <div class="hint" style="margin-top:8px">Everything is already saved online. A backup file is an extra copy — keep one on Google Drive now and then.</div></div>
    </div></div>`;
  const ex = () => { const f = num($("#sF").value), e = num($("#sE").value); $("#delEx").textContent = "Customer pays: " + [1, 3, 4, 5, 10].map(n => `${n} calc → ${money(byWeight(n * 0.3, f, e))}`).join(" · "); };
  ["#sF", "#sE"].forEach(s => $(s).oninput = ex); ex();
  $("#sSave").onclick = () => { Object.assign(S, { businessName: $("#sName").value.trim() || "කැල් Kade", phone: $("#sPhone").value.trim(), email: $("#sMail").value.trim(), address: $("#sAddr").value.trim(),
    warrantyMonths: $("#sWar").value.trim(), courier: $("#sCour").value.trim() || "Courier", firstKg: num($("#sF").value), extraKg: num($("#sE").value), courierFirstKg: num($("#sCF").value), courierExtraKg: num($("#sCE").value),
    attentionNew: num($("#sAN").value) || 2, attentionSent: num($("#sAS").value) || 6 }); save(); toast("Setup saved"); };
  $("#sKeySave").onclick = () => { S.claudeKey = $("#sKey").value.replace(/\s+/g, ""); S.claudeModel = $("#sModel").value.trim() || DEFAULT_MODEL; save(); toast("Claude key saved"); };
  const readWa = () => { S.wa = $$("[data-wn]").map((n, i) => ({ name: n.value.trim() || "Message", text: $(`[data-wt="${i}"]`).value })).filter(w => w.text.trim()); };
  $("#waSave").onclick = () => { readWa(); save(); toast("Messages saved"); renderSetup(); };
  $("#waAdd").onclick = () => { readWa(); S.wa.push({ name: "New message", text: "ආයුබෝවන් {name}, " }); renderSetup(); };
  $("#signOut").onclick = () => confirmSheet("Sign out on this device?", "Your data stays online. Sign in again with the shop email and password.", "Sign out", () => window.FB.signOut(CLOUD.auth));
  $("#bDown").onclick = () => { const c = JSON.parse(JSON.stringify(DB)); c.settings.claudeKey = ""; delete c._hadSettings; download("calkade-backup-" + today() + ".json", JSON.stringify(c, null, 1), "application/json"); };
  $("#bUp").onclick = () => $("#bFile").click();
  $("#bFile").onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d.orders || !d.products) throw new Error("This is not a Calc Kade backup");
    confirmSheet("Restore this backup?", `${d.orders.length} orders, ${d.products.length} models. Everything online now is replaced by the backup.`, "Restore", () => { const key = DB.settings.claudeKey;
      COLS.forEach(c => DB[c] = Array.isArray(d[c]) ? d[c] : []); DB.settings = { ...defaultSettings(), ...(d.settings || {}), claudeKey: key }; normalize(); save(); render(); toast("Backup restored"); }); } catch (err) { toast(err.message); } }; r.readAsText(f); };
  $("#oCsv").onclick = exportOrders;
}

/* ================= WhatsApp ================= */
function fill(t, o) {
  const c = calc(o);
  return t.replace(/\{name\}/g, firstName(o.customer)).replace(/\{fullname\}/g, o.customer || "").replace(/\{orderNo\}/g, orderNo(o))
    .replace(/\{items\}/g, itemsText(o)).replace(/\{total\}/g, plain(c.total)).replace(/\{tracking\}/g, o.tracking || "-")
    .replace(/\{courier\}/g, DB.settings.courier || "courier").replace(/\{shop\}/g, DB.settings.businessName || "");
}
function waPick(id, btn) {
  const o = DB.orders.find(x => x.id === id); if (!o) return;
  const nums = [...new Set([o.whatsapp, o.phone].map(normPhone).filter(n => n.length >= 9))];
  if (!nums.length) { toast("No phone number on this order"); return; }
  const send = (t, n) => window.open("https://wa.me/" + waNumber(n) + (t ? "?text=" + encodeURIComponent(t) : ""), "_blank");
  sheet(`<h2>WhatsApp ${esc(firstName(o.customer))}</h2>
    ${nums.length > 1 ? `<div class="segsw" id="waNum">${nums.map((n, i) => `<button data-n="${n}" class="${i === 0 ? "on" : ""}">${n}</button>`).join("")}</div>` : `<div class="hint" style="font-family:var(--mono)">${nums[0]}</div>`}
    <div class="stack" style="gap:8px">${DB.settings.wa.map((w, i) => `<button class="key" data-w="${i}" style="justify-content:flex-start;text-align:left;white-space:normal">${ic("wa")}${esc(w.name)}</button>`).join("")}
      <button class="key ghost" data-w="-1" style="justify-content:flex-start">Open the chat (empty)</button></div>
    <div class="acts"><button class="key ghost" data-x>Close</button></div>`, () => {
    let n = nums[0];
    $$("#waNum [data-n]").forEach(b => b.onclick = () => { n = b.dataset.n; $$("#waNum [data-n]").forEach(x => x.classList.toggle("on", x === b)); });
    $$("[data-w]").forEach(b => b.onclick = () => { const i = +b.dataset.w; send(i < 0 ? "" : fill(DB.settings.wa[i].text, o), n); closeSheet(); });
  });
}

/* ================= Claude ================= */
function extractPrompt(isText) {
  return `${isText ? "Below is a customer's order message" : "This is a screenshot of a customer's order message"} for කැල් Kade (Calc Kade), a shop in Matara, Sri Lanka that sells Casio scientific calculators by courier (from WhatsApp, Facebook Messenger, a comment or similar). It may be in Sinhala, English or Singlish.
The shop's models are: ${products().map(p => p.name).join("; ")}.
Reply with ONLY one JSON object, no other text:
{"name":"","phone":"","phone2":"","chat_number":"","address":"","city":"","district":"","items":[{"model":"","qty":1}],"notes":""}
Rules:
- name: the customer's name as given for delivery.
- phone: the delivery/contact number they typed for the parcel; phone2: a second number if any. Sri Lankan format 07XXXXXXXX (convert +94 to 0).
- chat_number: the WhatsApp number the customer is messaging from, if it is visible (chat title, "~ +94 …"), else "".
- address: full delivery address in English letters for the courier label; transliterate Sinhala (e.g. මාතර → Matara, පාර → Road). Don't repeat the town.
- city: the town, in English letters. district: one of Sri Lanka's 25 districts in English, if clear from the address, else "".
- items: each model they want, written exactly as in the shop's list (e.g. "991es plus 2nd" → Casio FX-991ES Plus 2nd Edition, "ex" or "classwiz" → Casio FX-991EX), with how many. [] if no model is clear.
- notes: anything else useful (e.g. needed by a date, gift), else "".
- Use "" for anything not given. Never invent details.`;
}
async function claude(content, maxTokens) {
  const key = (DB.settings.claudeKey || "").replace(/\s+/g, ""); if (!key) throw new Error("NO_KEY");
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: DB.settings.claudeModel || DEFAULT_MODEL, max_tokens: maxTokens || 1000, messages: [{ role: "user", content }] }) });
  const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || "HTTP " + r.status);
  return j.content.filter(c => c.type === "text").map(c => c.text).join("");
}
async function toJpeg(file) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)); const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(url); const dataUrl = c.toDataURL("image/jpeg", .88); return { dataUrl, base64: dataUrl.split(",")[1] };
}

/* ================= printing ================= */
function doPrint(html) {
  const a = $("#printArea"); a.innerHTML = html;
  Promise.all($$("img", a).map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => setTimeout(() => window.print(), 60));
}
function printInvoice(o) {
  const S = DB.settings, c = calc(o), w = num(S.warrantyMonths);
  doPrint(`<div class="inv"><div class="head"><div><img src="logo.png" alt=""><div style="margin-top:6px">${esc(S.address)}<br>${esc(S.phone)}${S.email ? " · " + esc(S.email) : ""}</div></div>
    <div><div class="ttl">INVOICE</div><div class="mono" style="text-align:right">${orderNo(o)}<br>${esc(o.date)}</div></div></div>
    <div class="bar"></div>
    <div><b>Bill to</b><br>${esc(o.customer)}<br>${esc(o.address)}${o.city ? ", " + esc(o.city) : ""}<br><span class="mono">${esc(o.phone)}</span></div>
    <table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>
      ${(o.items || []).map(l => { const p = product(l.productId); return `<tr><td>${esc(p ? p.name : "Calculator")}</td><td class="r">${num(l.qty)}</td><td class="r">${plain(l.price)}</td><td class="r">${plain(num(l.qty) * num(l.price))}</td></tr>`; }).join("")}
      ${num(o.discount) ? `<tr><td colspan="3">Discount</td><td class="r">−${plain(o.discount)}</td></tr>` : ""}
      <tr><td colspan="3">Delivery</td><td class="r">${plain(o.delivery)}</td></tr>
      <tr class="tot"><td colspan="3">Total (Rs)</td><td class="r">${plain(c.total)}</td></tr></tbody></table>
    <div class="box">Payment: <b>${o.payment === "Bank" ? "Bank transfer" : "Cash on delivery — please pay Rs " + plain(c.total) + " to the courier"}</b>${o.tracking ? `<br>${esc(S.courier)} tracking: <b class="mono">${esc(o.tracking)}</b>` : ""}</div>
    ${w > 0 ? `<div class="box"><b>Warranty:</b> ${w} month${w > 1 ? "s" : ""} from ${esc(o.date)}. Please keep this invoice to claim it.</div>` : ""}
    <p style="margin-top:24px">Thank you for buying from ${esc(S.businessName)}! 🧮</p></div>`);
}
function printLabel(o) {
  const S = DB.settings, c = calc(o);
  doPrint(`<div class="lbl-print"><div style="font-size:11px;letter-spacing:.1em">TO</div><div class="to">${esc(o.customer)}</div>
    <div>${esc(o.address)}</div><div><b>${esc([o.city, o.district].filter(Boolean).join(", "))}</b></div><div>Tel: <b>${esc(o.phone)}</b></div>
    <div class="cod">${o.payment === "Bank" ? "PAID" : "COD Rs " + plain(c.total)}</div>
    <div style="margin-top:6px;font-family:var(--mono);font-size:12px">${orderNo(o)}${o.tracking ? " · " + esc(o.tracking) : ""}</div><hr>
    <div style="display:flex;gap:10px;align-items:center;font-size:12px"><img src="logo.png" style="height:46px" alt=""><div>FROM <b>${esc(S.businessName)}</b><br>${esc(S.phone)}<br>${esc(S.address)}</div></div></div>`);
}

/* ================= export ================= */
function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
const csvCell = v => { const s = String(v ?? ""); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function exportOrders() {
  const head = ["Order", "Date", "Status", "Customer", "Phone", "Address", "Town", "District", "Items", "Units", "Total", "Delivery", "Courier", "Payment", "Tracking", "Profit"];
  const rows = [...DB.orders].sort((a, b) => num(a.no) - num(b.no)).map(o => { const c = calc(o); return [orderNo(o), o.date, STATUS[o.status].label, o.customer, o.phone, o.address, o.city, o.district, itemsText(o).replace(/\n/g, "; "), c.units, c.total, o.delivery, o.courierCost, o.payment, o.tracking, c.profit].map(csvCell).join(","); });
  download("calkade-orders-" + today() + ".csv", "﻿" + [head.join(","), ...rows].join("\r\n"), "text/csv");
}
function exportCustomers() {
  const rows = customers().map(c => [c.name, c.phone, c.whatsapp, c.address, c.city, c.district, c.orders, c.delivered, c.spent, c.last].map(csvCell).join(","));
  download("calkade-customers-" + today() + ".csv", "﻿" + ["Name,Phone,WhatsApp,Address,Town,District,Orders,Delivered,Spent,Last order", ...rows].join("\r\n"), "text/csv");
}

/* ================= sheets, menus, toast ================= */
function sheet(html, bind) {
  const s = $("#sheet"); s.innerHTML = html; s.classList.add("on"); $("#scrim2").classList.add("on");
  $$("[data-x]", s).forEach(b => b.onclick = closeSheet); if (bind) bind();
}
function closeSheet() { $("#sheet").classList.remove("on"); $("#scrim2").classList.remove("on"); }
$("#scrim2").onclick = closeSheet;
function confirmSheet(title, body, okLabel, onOk) {
  sheet(`<h2>${esc(title)}</h2>${body ? `<div class="hint">${body}</div>` : ""}<div class="acts"><button class="key ghost" data-x>Cancel</button><button class="key or" id="cfOk">${esc(okLabel)}</button></div>`,
    () => { $("#cfOk").onclick = () => { closeSheet(); onOk(); }; });
}
function closeMenus() { $$(".menu").forEach(m => m.remove()); }
function popMenu(btn, items) {
  closeMenus();
  const m = document.createElement("div"); m.className = "menu";
  m.innerHTML = items.map((it, i) => it === "-" ? "<hr>" : `<button data-mi="${i}" class="${it[3] || ""}">${ic(it[0])}${esc(it[1])}</button>`).join("");
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(); const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + "px";
  m.style.top = (r.bottom + mh + 8 > innerHeight ? Math.max(8, r.top - mh - 6) : r.bottom + 6) + "px";
  $$("[data-mi]", m).forEach(b => b.onclick = e => { e.stopPropagation(); closeMenus(); items[+b.dataset.mi][2](); });
  setTimeout(() => document.addEventListener("click", closeMenus, { once: true }), 0);
}
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 2400); }
document.addEventListener("keydown", e => { if (e.key === "Escape") { if ($("#sheet").classList.contains("on")) closeSheet(); else if (drawerOpen) closeDrawer(); closeMenus(); } });

/* ================= sign in & start ================= */
function bootScreen(inner, lcdText) {
  $("#boot").classList.remove("hide");
  $("#boot").innerHTML = `<div class="unit"><div class="hd"><img src="logo-dark.png" alt="Calc Kade"><div class="solar"></div></div>
    <div class="lcd"><span class="tag">CK-991 · ORDER DESK</span><div class="seg14">${lcdText}</div></div>${inner || `<div class="model">CALC KADE · MATARA</div>`}</div>`;
}
function showLogin(msg) {
  bootScreen(`<input class="in" type="email" id="lE" placeholder="Shop email" autocomplete="username" value="${esc(localStorage.getItem("calkade_email") || (window.CL_CONFIG && CL_CONFIG.teamEmail) || "")}">
    <input class="in" type="password" id="lP" placeholder="Password" autocomplete="current-password">
    <button class="key or" id="lGo" style="min-height:50px">ON · Sign in</button><div class="err" id="lErr">${esc(msg || "")}</div><div class="model">CALC KADE · MATARA</div>`, "HELLO<span class='blink'>_</span>");
  const go2 = async () => {
    const e = $("#lE").value.trim(), p = $("#lP").value; if (!e || !p) { $("#lErr").textContent = "Type the email and password."; return; }
    $("#lGo").disabled = true; $("#lGo").textContent = "Signing in…";
    try { await window.FB.signInWithEmailAndPassword(CLOUD.auth, e, p); localStorage.setItem("calkade_email", e); }
    catch (err) { $("#lGo").disabled = false; $("#lGo").textContent = "ON · Sign in"; const c = String(err.code || "");
      $("#lErr").textContent = /invalid|wrong|not-found|credential/.test(c) ? "Email or password is not right." : /network/.test(c) ? "No internet connection." : err.message; }
  };
  $("#lGo").onclick = go2; $("#lP").addEventListener("keydown", e => { if (e.key === "Enter") go2(); });
  setTimeout(() => ($("#lE").value ? $("#lP") : $("#lE")).focus(), 60);
}
async function start() {
  buildNav();
  const cfg = window.CL_CONFIG && CL_CONFIG.firebase;
  if (!cfg || !cfg.apiKey) { bootScreen(`<div class="err">Firebase settings (config.js) are missing.</div>`, "ERROR"); return; }
  const F = window.FB;
  CLOUD.app = F.initializeApp(cfg); CLOUD.auth = F.getAuth(CLOUD.app);
  try { CLOUD.db = F.initializeFirestore(CLOUD.app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { CLOUD.db = F.initializeFirestore(CLOUD.app, {}); }
  F.onAuthStateChanged(CLOUD.auth, async user => {
    CLOUD.user = user;
    if (!user) { CLOUD.ready = false; CLOUD.unsub.forEach(u => u()); CLOUD.unsub = []; showLogin(); return; }
    bootScreen("", "LOADING<span class='blink'>_</span>");
    await listen(); CLOUD.ready = true;
    let changed = false;
    if (!DB.products.length) { DB.products = defaultProducts(); changed = true; }
    if (!DB._hadSettings) changed = true;
    if (normalize()) changed = true;
    if (changed) save();
    $("#boot").classList.add("hide");
    render();
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
start();
