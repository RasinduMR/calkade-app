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
const products = all => [...DB.products].filter(p => all || p.active !== false).sort((a, b) => num(a.price) - num(b.price) || String(a.name).localeCompare(String(b.name)));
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

/* ================= periods & series ================= */
Object.assign(ICON, {
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5h.01"/>',
  up: '<path d="M7 17L17 7M9 7h8v8"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'
});
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const shiftDay = (s, k) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + k); return ymd(d); };
const dayList = (a, b) => { const out = []; for (let d = a; d <= b; d = shiftDay(d, 1)) out.push(d); return out; };
const PERIODS = [["7d", "7 days"], ["30d", "30 days"], ["month", "This month"], ["year", "This year"]];
function range(mode) {
  const t = today();
  if (mode === "7d" || mode === "30d") { const n = mode === "7d" ? 7 : 30; const from = shiftDay(t, -(n - 1)); return { from, to: t, pFrom: shiftDay(from, -n), pTo: shiftDay(from, -1), unit: "day", label: mode === "7d" ? "Last 7 days" : "Last 30 days", vs: "vs previous " + n + " days" }; }
  if (mode === "month") { const from = t.slice(0, 8) + "01"; const pm = addMonths(t.slice(0, 7), -1); const span = num(t.slice(8)); const pLast = new Date(+pm.slice(0, 4), +pm.slice(5), 0).getDate();
    return { from, to: t, pFrom: pm + "-01", pTo: pm + "-" + pad(Math.min(span, pLast)), unit: "day", label: monthName(t.slice(0, 7)), vs: "vs same days last month" }; }
  const y = t.slice(0, 4), py = String(+y - 1);
  return { from: y + "-01-01", to: t, pFrom: py + "-01-01", pTo: py + t.slice(4), unit: "month", label: y, vs: "vs same time last year" };
}
const within = (d, a, b) => { d = String(d || "").slice(0, 10); return d >= a && d <= b; };
function stats(a, b) {
  const os = DB.orders.filter(o => within(o.date, a, b) && o.status !== "cancelled");
  const sold = os.filter(o => o.status !== "returned");
  const revenue = sold.reduce((x, o) => x + calc(o).total, 0);
  const exp = DB.expenses.filter(e => within(e.date, a, b)).reduce((x, e) => x + num(e.amount), 0);
  const profit = os.reduce((x, o) => x + calc(o).profit, 0) - exp;
  const unitsN = sold.reduce((x, o) => x + units(o), 0);
  return { revenue, orders: sold.length, units: unitsN, profit, exp, aov: sold.length ? revenue / sold.length : 0, unknownCost: sold.some(o => !calc(o).costKnown) };
}
function series(R) {
  const keys = R.unit === "day" ? dayList(R.from, R.to) : [...Array(+R.to.slice(5, 7))].map((_, i) => R.from.slice(0, 4) + "-" + pad(i + 1));
  const map = new Map(keys.map(k => [k, { k, revenue: 0, orders: 0, units: 0, profit: 0 }]));
  DB.orders.forEach(o => { if (o.status === "cancelled" || !within(o.date, R.from, R.to)) return; const k = R.unit === "day" ? String(o.date).slice(0, 10) : String(o.date).slice(0, 7); const p = map.get(k); if (!p) return;
    const c = calc(o); p.profit += c.profit; if (o.status !== "returned") { p.revenue += c.total; p.orders++; p.units += c.units; } });
  DB.expenses.forEach(e => { if (!within(e.date, R.from, R.to)) return; const k = R.unit === "day" ? String(e.date).slice(0, 10) : String(e.date).slice(0, 7); const p = map.get(k); if (p) p.profit -= num(e.amount); });
  return [...map.values()];
}
function deltaHtml(cur, prev) {
  if (!prev && !cur) return `<span class="delta flat">—</span>`;
  if (!prev) return `<span class="delta up">new</span>`;
  const d = (cur - prev) / Math.abs(prev) * 100; const r = Math.round(d);
  return `<span class="delta ${r > 0 ? "up" : r < 0 ? "down" : "flat"}">${r > 0 ? "↑" : r < 0 ? "↓" : ""} ${Math.abs(r)}%</span>`;
}
const short = n => { n = num(n); const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(1) + "M" : a >= 1e4 ? Math.round(n / 1e3) + "k" : a >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(Math.round(n)); };
const PALETTE = ["#f37a30", "#4f8cff", "#2fbf9b", "#9b7bff", "#f2b84b", "#ef6f9c", "#5fc7e8", "#b8c25a"];
const modelColor = id => { const i = products(true).findIndex(p => p.id === id); return PALETTE[(i < 0 ? 0 : i) % PALETTE.length]; };
const pill = s => `<span class="pill" style="color:${STATUS[s].color};background:color-mix(in srgb, ${STATUS[s].color} 14%, transparent)">${STATUS[s].label}</span>`;

/* ================= charts (plain SVG) ================= */
function spark(vals, color) {
  const w = 96, h = 34, n = vals.length; if (n < 2) return "";
  const mx = Math.max(...vals), mn = Math.min(0, ...vals), sp = (mx - mn) || 1;
  const pts = vals.map((v, i) => [i / (n - 1) * w, h - 2 - (v - mn) / sp * (h - 4)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  const gid = "sg" + Math.random().toString(36).slice(2, 7);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function niceMax(v) { if (v <= 0) return 4; const st = v / 4, p = Math.pow(10, Math.floor(Math.log10(st))), f = st / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p * 4; }
function trendChart(pts, unit) {
  const W = 760, H = 250, L = 48, R = 12, T = 12, B = 28, iw = W - L - R, ih = H - T - B, n = pts.length;
  const mx = niceMax(Math.max(...pts.map(p => p.revenue))), mo = Math.max(1, ...pts.map(p => p.orders));
  const x = i => L + (n === 1 ? iw / 2 : i / (n - 1) * iw), y = v => T + ih - v / mx * ih;
  const bw = Math.max(2, Math.min(18, iw / n * .5));
  let g = ""; for (let i = 0; i <= 4; i++) { const v = mx / 4 * i, yy = y(v); g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text class="ax" x="${L - 8}" y="${yy + 3.5}" text-anchor="end">${short(v)}</text>`; }
  const step = Math.ceil(n / (unit === "day" ? 8 : 12));
  const xl = pts.map((p, i) => (i % step === 0 && (n - 1 - i >= step * .6 || i === n - 1)) || i === n - 1 ? `<text class="ax" x="${x(i)}" y="${H - 8}" text-anchor="middle">${unit === "day" ? niceDate(p.k) : monthName(p.k).slice(0, 3)}</text>` : "").join("");
  const bars = pts.map((p, i) => p.orders ? `<rect x="${x(i) - bw / 2}" y="${T + ih - p.orders / mo * ih * .45}" width="${bw}" height="${p.orders / mo * ih * .45}" rx="2" fill="#4f8cff" opacity=".35"/>` : "").join("");
  const line = pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.revenue).toFixed(1)).join("");
  const hits = pts.map((p, i) => `<rect data-i="${i}" x="${x(i) - iw / n / 2}" y="${T}" width="${iw / n}" height="${ih}" fill="transparent"/>`).join("");
  return `<div class="chart" id="trend"><svg viewBox="0 0 ${W} ${H}"><defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f37a30" stop-opacity=".32"/><stop offset="1" stop-color="#f37a30" stop-opacity="0"/></linearGradient></defs>
    ${g}${bars}<path d="${line}L${x(n - 1)} ${T + ih}L${x(0)} ${T + ih}Z" fill="url(#tg)"/><path d="${line}" fill="none" stroke="#f37a30" stroke-width="2.2" stroke-linejoin="round"/>
    <line id="tgx" x1="0" x2="0" y1="${T}" y2="${T + ih}" stroke="#6c7582" stroke-dasharray="3 3" opacity="0"/><circle id="tgd" r="4.5" fill="#f37a30" stroke="#0b0d10" stroke-width="2" opacity="0"/>${xl}${hits}</svg><div class="tip" id="tgt"></div></div>`;
}
function bindTrend(pts, unit) {
  const box = $("#trend"); if (!box) return; const svg = $("svg", box), tip = $("#tgt"), gx = $("#tgx"), gd = $("#tgd");
  $$("rect[data-i]", svg).forEach(r => {
    r.onmouseenter = r.ontouchstart = () => { const p = pts[+r.dataset.i]; const cx = +r.getAttribute("x") + +r.getAttribute("width") / 2;
      const W = 760, mx = niceMax(Math.max(...pts.map(q => q.revenue))); const cy = 12 + (250 - 40) - p.revenue / mx * (250 - 40);
      gx.setAttribute("x1", cx); gx.setAttribute("x2", cx); gx.setAttribute("opacity", 1); gd.setAttribute("cx", cx); gd.setAttribute("cy", cy); gd.setAttribute("opacity", 1);
      tip.innerHTML = `<b>${unit === "day" ? new Date(p.k + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : monthName(p.k)}</b>Sales <strong>${money(p.revenue)}</strong><br>${p.orders} order${p.orders === 1 ? "" : "s"} · ${p.units} calculator${p.units === 1 ? "" : "s"}`;
      const bw = box.clientWidth; tip.style.opacity = 1; tip.style.left = Math.min(bw - tip.offsetWidth, Math.max(0, cx / W * bw - tip.offsetWidth / 2)) + "px"; tip.style.top = Math.max(0, cy / 250 * box.clientHeight - 64) + "px"; };
  });
  svg.onmouseleave = () => { tip.style.opacity = 0; gx.setAttribute("opacity", 0); gd.setAttribute("opacity", 0); };
}
function donut(segs, centerTop, centerBottom) {
  const tot = segs.reduce((a, s) => a + s.v, 0); const r = 54, c = 2 * Math.PI * r; let off = 0;
  const arcs = tot ? segs.filter(s => s.v > 0).map(s => { const len = s.v / tot * c; const gap = segs.filter(x => x.v > 0).length > 1 ? 2 : 0; const a = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${s.c}" stroke-width="16" stroke-dasharray="${Math.max(0, len - gap)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return a; }).join("") : "";
  return `<svg viewBox="0 0 140 140"><circle r="${r}" cx="70" cy="70" fill="none" stroke="#1e232b" stroke-width="16"/>${arcs}
    <text x="70" y="68" text-anchor="middle" fill="#e9ecf0" font-size="22" font-weight="700" font-family="Inter">${esc(centerTop)}</text><text x="70" y="86" text-anchor="middle" fill="#6c7582" font-size="10.5" font-family="Inter">${esc(centerBottom)}</text></svg>`;
}

/* ================= navigation ================= */
const PAGES = [["desk", "Dashboard", "desk"], ["orders", "Orders", "orders"], ["shelf", "Inventory", "shelf"], ["cash", "Finance", "cash"], ["people", "Customers", "people"], ["setup", "Settings", "setup"]];
let page = "desk";
const UI = { period: "30d", orderTab: "new", q: "", model: "", cashMonth: thisMonth(), showDone: 12, custQ: "" };
function go(p, extra) { page = p; Object.assign(UI, extra || {}); closeMenus(); render(); window.scrollTo(0, 0); }
function buildNav() {
  $("#nav").innerHTML = PAGES.map(([k, l, i]) => `<button data-go="${k}">${ic(i)}${l}</button>`).join("");
  $("#dock").innerHTML = [["desk", "Home", "desk"], ["orders", "Orders", "orders"], ["+", "", "plus"], ["shelf", "Stock", "shelf"], ["cash", "Finance", "cash"]]
    .map(([k, l, i]) => k === "+" ? `<button class="plus" id="dockNew" aria-label="New order"><span>${ic("plus")}</span></button>` : `<button data-go="${k}">${ic(i)}${l}</button>`).join("");
  $$("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  $("#dockNew").onclick = () => openOrder();
  $("#newTop").onclick = () => openOrder();
  $("#mMenu").onclick = e => { e.stopPropagation(); popMenu(e.currentTarget, [["people", "Customers", () => go("people")], ["setup", "Settings", () => go("setup")]]); };
}
function render() {
  $$("[data-go]").forEach(b => b.classList.toggle("on", b.dataset.go === page));
  ({ desk: renderDesk, orders: renderOrders, shelf: renderShelf, cash: renderCash, people: renderPeople, setup: renderSetup })[page]();
  setLed();
}

/* ================= DASHBOARD ================= */
function renderDesk() {
  const R = range(UI.period), cur = stats(R.from, R.to), prev = stats(R.pFrom, R.pTo), pts = series(R);
  const margin = cur.revenue ? Math.round(cur.profit / cur.revenue * 100) : 0;
  const ps = products(true);
  // per-model figures for the period
  const pm = new Map(ps.map(p => [p.id, { p, units: 0, revenue: 0, profit: 0 }]));
  DB.orders.forEach(o => { if (!countsForStock(o) || !within(o.date, R.from, R.to)) return; const c = calc(o);
    const share = c.sub ? 1 : 0;
    (o.items || []).forEach(l => { const m = pm.get(l.productId); if (!m) return; const lineRev = num(l.qty) * num(l.price); m.units += num(l.qty); m.revenue += lineRev; m.profit += lineRev - num(l.qty) * lineCost(l) - (share ? (num(o.discount) - num(o.delivery) + num(o.courierCost)) * (lineRev / c.sub) : 0); }); });
  const models = [...pm.values()].sort((a, b) => b.revenue - a.revenue);
  const totUnits = models.reduce((a, m) => a + m.units, 0);
  // pipeline
  const pipe = ["new", "packed", "sent", "delivered"].map(s => { const os = DB.orders.filter(o => o.status === s && (s !== "delivered" || within(o.date, R.from, R.to))); return { s, n: os.length, v: os.reduce((a, o) => a + calc(o).total, 0) }; });
  const pipeTot = pipe.reduce((a, x) => a + x.n, 0);
  // districts
  const dist = {}; DB.orders.filter(o => o.status !== "cancelled" && within(o.date, R.from, R.to)).forEach(o => { const k = o.district || o.city || "Not set"; dist[k] = (dist[k] || 0) + 1; });
  const topD = Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, 6); const maxD = topD.length ? topD[0][1] : 1;
  // inventory health (last 30 days speed)
  const d30 = shiftDay(today(), -29);
  const health = products().map(p => { const s = stockOf(p); const sold30 = DB.orders.filter(o => countsForStock(o) && within(o.date, d30, today())).reduce((a, o) => a + (o.items || []).filter(l => l.productId === p.id).reduce((x, l) => x + num(l.qty), 0), 0);
    const perDay = sold30 / 30; const cover = perDay ? Math.floor(Math.max(0, s.left) / perDay) : null; return { p, s, sold30, cover }; }).sort((a, b) => (a.cover ?? 9999) - (b.cover ?? 9999));
  // attention
  const todo = [];
  DB.orders.filter(o => o.status === "new" && daysAgo(o.date) >= num(DB.settings.attentionNew)).forEach(o => todo.push({ o, c: "var(--blue)", t: `Pack ${orderNo(o)} — ${o.customer}`, s: `Waiting ${daysAgo(o.date)} days` }));
  DB.orders.filter(o => o.status === "packed").forEach(o => todo.push({ o, c: "var(--amber)", t: `Send ${orderNo(o)} — ${o.customer}`, s: "Packed, add the tracking no and send" }));
  DB.orders.filter(o => o.status === "sent" && daysAgo(o.sentAt || o.date) >= num(DB.settings.attentionSent)).forEach(o => todo.push({ o, c: "var(--red)", t: `Check ${orderNo(o)} — ${o.customer}`, s: `On the road ${daysAgo(o.sentAt || o.date)} days — call or check tracking` }));
  health.filter(h => h.s.state !== "ok").forEach(h => todo.push({ p: h.p, c: h.s.state === "out" ? "var(--red)" : "var(--amber)", t: `${h.p.name} — ${h.s.state === "out" ? "out of stock" : "low stock"}`, s: `${Math.max(0, h.s.left)} left · ${h.sold30} sold in 30 days` }));
  const recent = [...DB.orders].sort((a, b) => num(b.no) - num(a.no)).slice(0, 7);
  const A = cashAllTime();
  const hr = new Date().getHours();
  const kpis = [
    { k: "Sales", c: "#f37a30", v: `<small>Rs</small>${plain(cur.revenue)}`, d: deltaHtml(cur.revenue, prev.revenue), s: spark(pts.map(p => p.revenue), "#f37a30") },
    { k: "Orders", c: "#4f8cff", v: plain(cur.orders), d: deltaHtml(cur.orders, prev.orders) + `<span>avg ${money(cur.aov)}</span>`, s: spark(pts.map(p => p.orders), "#4f8cff") },
    { k: "Calculators sold", c: "#2fbf9b", v: plain(cur.units), d: deltaHtml(cur.units, prev.units), s: spark(pts.map(p => p.units), "#2fbf9b") },
    { k: "Net profit" + (cur.unknownCost ? " *" : ""), c: "#9b7bff", v: `<small>Rs</small>${plain(cur.profit)}`, d: deltaHtml(cur.profit, prev.profit) + `<span>${margin}% margin</span>`, s: spark(pts.map(p => p.profit), "#9b7bff") }
  ];
  $("#main").innerHTML = `
  <div class="ph"><div><h1>${hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"}</h1><div class="sub">${R.label} · ${R.vs}</div></div><div class="sp"></div>
    <div class="segc" id="per">${PERIODS.map(([k, l]) => `<button data-p="${k}" class="${UI.period === k ? "on" : ""}">${l}</button>`).join("")}</div>
    <button class="btn pri pnew" data-act="new">${ic("plus")}New order</button></div>
  <div class="g g4">${kpis.map(k => `<div class="card kpi"><div class="k"><i style="background:${k.c}"></i>${k.k}</div><div class="v">${k.v}</div><div class="d">${k.d}</div>${k.s}</div>`).join("")}</div>
  ${cur.unknownCost ? `<div class="hint mt">* Some models have no buying price yet, so profit shows higher than it is. Add it in <a href="#" data-goto="shelf">Inventory</a>.</div>` : ""}
  <div class="g g21 mt">
    <div class="card"><div class="card-h"><h3>Sales trend</h3><span class="sub">${R.unit === "day" ? "per day" : "per month"}</span><span class="sp"></span><div class="legend"><span><i style="background:#f37a30"></i>Sales (Rs)</span><span><i style="background:#4f8cff;opacity:.5"></i>Orders</span></div></div>${trendChart(pts, R.unit)}</div>
    <div class="card"><div class="card-h"><h3>Sales by model</h3><span class="sp"></span><span class="sub">units</span></div>
      <div class="donut-wrap">${donut(models.map(m => ({ v: m.units, c: modelColor(m.p.id) })), plain(totUnits), "calculators")}
        <div class="dl">${models.filter(m => m.p.active !== false || m.units).map(m => `<div><i style="background:${modelColor(m.p.id)}"></i><span>${esc(shortModel(m.p.name))}</span><b>${m.units}</b><em>${totUnits ? Math.round(m.units / totUnits * 100) : 0}%</em></div>`).join("")}</div></div></div>
  </div>
  <div class="g g3 mt">
    <div class="card"><div class="card-h"><h3>Order pipeline</h3><span class="sp"></span><a href="#" data-goto="orders" class="sub" style="color:var(--or2)">Open board →</a></div>
      <div class="pipe">${pipeTot ? pipe.map(x => x.n ? `<i style="width:${x.n / pipeTot * 100}%;background:${STATUS[x.s].color}"></i>` : "").join("") : ""}</div>
      <div class="pl">${pipe.map(x => `<div data-tab="${x.s}"><i style="background:${STATUS[x.s].color}"></i><span>${x.s === "delivered" ? "Delivered (" + R.label.toLowerCase() + ")" : STATUS[x.s].label}</span><em>${money(x.v)}</em><b>${x.n}</b></div>`).join("")}</div>
      <div class="hint" style="margin-top:10px">COD on the road: <b style="color:var(--t1)">${money(A.cod)}</b></div></div>
    <div class="card"><div class="card-h"><h3>Top districts</h3><span class="sp"></span><span class="sub">orders</span></div>
      ${topD.length ? `<div class="hb">${topD.map(([k, v], i) => `<div><span>${esc(k)}</span><div class="tr"><i style="width:${v / maxD * 100}%;background:${PALETTE[(i + 1) % PALETTE.length]}"></i></div><b>${v}</b></div>`).join("")}</div>` : `<div class="empty">No orders in this period.</div>`}</div>
    <div class="card"><div class="card-h"><h3>Needs attention</h3><span class="sp"></span><span class="tag ${todo.length ? "or" : ""}">${todo.length}</span></div>
      ${todo.length ? `<div class="pl">${todo.slice(0, 6).map((x, i) => `<div data-todo="${i}"><i style="background:${x.c}"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.t)}<br><em>${esc(x.s)}</em></span><span></span><span style="color:var(--t3)">›</span></div>`).join("")}</div>` : `<div class="empty">All caught up.</div>`}</div>
  </div>
  <div class="card mt"><div class="card-h"><h3>Model performance</h3><span class="sub">${R.label}</span><span class="sp"></span><a href="#" data-goto="shelf" class="sub" style="color:var(--or2)">Inventory →</a></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Model</th><th class="n">Sold</th><th class="n">Sales</th><th class="n">Profit</th><th class="n">Margin</th><th style="width:22%">Share of sales</th><th class="n">In stock</th><th class="n">Stock lasts</th></tr></thead><tbody>
    ${models.map(m => { const h = health.find(x => x.p.id === m.p.id) || { s: stockOf(m.p), cover: null }; const known = num(m.p.cost) > 0; const tot = models.reduce((a, x) => a + x.revenue, 0) || 1;
      return `<tr><td><div style="display:flex;align-items:center;gap:9px"><i style="width:9px;height:9px;border-radius:3px;background:${modelColor(m.p.id)}"></i><b style="font-weight:600">${esc(m.p.name)}</b></div></td><td class="n">${m.units}</td><td class="n">${plain(m.revenue)}</td>
        <td class="n">${known ? plain(m.profit) : `<span class="t2">set cost</span>`}</td><td class="n">${known && m.revenue ? Math.round(m.profit / m.revenue * 100) + "%" : "—"}</td>
        <td><div class="mbar"><i style="width:${m.revenue / tot * 100}%;background:${modelColor(m.p.id)}"></i></div></td>
        <td class="n">${h.s.left}</td><td class="n">${h.s.left <= 0 ? `<span class="pill" style="color:var(--red);background:rgba(255,93,93,.12)">Out</span>` : h.cover == null ? `<span class="t2">no sales</span>` : `<span style="color:${h.cover < 7 ? "var(--red)" : h.cover < 21 ? "var(--amber)" : "var(--t1)"}">${h.cover} days</span>`}</td></tr>`; }).join("")}
    </tbody></table></div></div>
  <div class="g g21 mt">
    <div class="card"><div class="card-h"><h3>Recent orders</h3><span class="sp"></span><a href="#" data-goto="orders" class="sub" style="color:var(--or2)">All orders →</a></div>
      ${recent.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Status</th><th class="n">Total</th></tr></thead><tbody>
      ${recent.map(o => `<tr class="click" data-open="${o.id}"><td><span class="m">${orderNo(o)}</span><div class="t2">${niceDate(o.date)}</div></td><td>${esc(o.customer)}<div class="t2">${esc(o.city || o.district || "")}</div></td>
        <td>${(o.items || []).map(l => { const p = product(l.productId); return `<span class="tag" style="margin:1px">${esc(p ? shortModel(p.name) : "?")} ×${num(l.qty)}</span>`; }).join("")}</td><td>${pill(o.status)}</td><td class="n"><b>${plain(calc(o).total)}</b></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No orders yet — add the first one with “New order”.</div>`}</div>
    <div class="card"><div class="card-h"><h3>Cash position</h3><span class="sp"></span><a href="#" data-goto="cash" class="sub" style="color:var(--or2)">Finance →</a></div>
      <div class="pl" style="cursor:default">
        <div style="cursor:default"><i style="background:var(--green)"></i><span>Cash in hand (est.)</span><span></span><b>${money(A.cash)}</b></div>
        <div style="cursor:default"><i style="background:var(--or)"></i><span>COD on the road</span><span></span><b>${money(A.cod)}</b></div>
        <div style="cursor:default"><i style="background:var(--blue)"></i><span>Stock at buying price</span><span></span><b>${money(A.stockValue)}</b></div>
        <div style="cursor:default"><i style="background:var(--t3)"></i><span><b>Business worth</b></span><span></span><b>${money(A.cash + A.cod + A.stockValue)}</b></div></div>
      <div class="hint" style="margin-top:10px">Money you put in: ${money(A.capital)}</div></div>
  </div>`;
  $$("[data-p]").forEach(b => b.onclick = () => { UI.period = b.dataset.p; renderDesk(); });
  $$("[data-tab]").forEach(b => b.onclick = () => go("orders", { orderTab: b.dataset.tab }));
  $$("[data-open]").forEach(b => b.onclick = () => openOrder(b.dataset.open));
  $$("[data-goto]").forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.goto); });
  $$("[data-todo]").forEach(b => b.onclick = () => { const x = todo[+b.dataset.todo]; if (x.o) openOrder(x.o.id); else addStock(x.p.id); });
  $("[data-act=new]").onclick = () => openOrder();
  bindTrend(pts, R.unit);
}

/* ================= ORDERS (board) ================= */
function matches(o, q) {
  if (UI.model && !(o.items || []).some(l => l.productId === UI.model)) return false;
  if (!q) return true; q = q.toLowerCase();
  const hay = [orderNo(o), o.customer, o.phone, o.whatsapp, o.city, o.district, o.tracking, o.address, ...(o.items || []).map(l => (product(l.productId) || {}).name)].join(" ").toLowerCase();
  return hay.includes(q) || (normPhone(q).length >= 4 && normPhone(o.phone).includes(normPhone(q)));
}
function orderCard(o) {
  const c = calc(o), st = STATUS[o.status];
  const late = (o.status === "new" && daysAgo(o.date) >= num(DB.settings.attentionNew)) || (o.status === "sent" && daysAgo(o.sentAt || o.date) >= num(DB.settings.attentionSent));
  return `<div class="ocard" data-card="${o.id}">
    <div class="r1"><span class="no">${orderNo(o)}</span>${late ? `<span class="pill" style="color:var(--amber);background:rgba(242,184,75,.12)">${daysAgo(o.status === "sent" ? (o.sentAt || o.date) : o.date)}d</span>` : ""}<span class="dt">${niceDate(o.date)}</span></div>
    <div class="nm">${esc(o.customer || "—")}</div>
    <div class="pl2">${esc([o.city, o.district].filter(Boolean).join(", ") || o.phone || "")}</div>
    <div class="items">${(o.items || []).map(l => { const p = product(l.productId); return `<span class="tag" style="border-left:3px solid ${modelColor(l.productId)}">${esc(p ? shortModel(p.name) : "?")} ×${num(l.qty)}</span>`; }).join("")}
      ${o.payment === "Bank" ? `<span class="tag">Bank</span>` : ""}${o.tracking ? `<span class="tag">${esc(o.tracking)}</span>` : ""}</div>
    <div class="r3"><span class="amt"><small>Rs </small>${plain(c.total)}</span>
      ${st.next ? `<button class="btn xs pri" data-adv="${o.id}">${st.act} →</button>` : pill(o.status)}
      <button class="btn xs icon" data-wa="${o.id}" title="WhatsApp">${ic("wa")}</button>
      <button class="btn xs icon" data-more="${o.id}" title="More">${ic("more")}</button></div>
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
  <div class="ph"><div><h1>Orders</h1><div class="sub">Move each order along: New → Packed → Sent → Delivered.</div></div><div class="sp"></div><button class="btn pri pnew" id="oNew">${ic("plus")}New order</button></div>
  <div class="toolbar"><label class="search">${ic("search")}<input id="oq" placeholder="Search name, phone, order no, town, tracking…" value="${esc(q)}"></label>
    <select class="in" id="oModel" style="width:auto;min-width:170px"><option value="">All models</option>${products(true).map(p => `<option value="${p.id}" ${UI.model === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
    <div class="sp"></div><button class="btn sm deskonly" id="oClosed">Returned & cancelled · ${closed.length}</button><button class="btn sm deskonly" id="oCsv">Export CSV</button></div>
  <div class="seg-tabs">${cols.map(([s, l]) => `<button class="btn sm ${tab === s ? "on" : ""}" data-otab="${s}">${STATUS[s].label} · ${l.length}</button>`).join("")}<button class="btn sm ${tab === "closed" ? "on" : ""}" data-otab="closed">Closed · ${closed.length}</button></div>
  ${tab === "closed" ? `<div class="card"><div class="card-h"><h3>Returned & cancelled</h3><span class="sp"></span><button class="btn sm" id="backBoard">${ic("back")}Back to board</button></div>${closed.length ? `<div class="tbl-wrap"><table class="tbl"><tbody>${closed.map(o => `<tr class="click" data-open="${o.id}"><td><span class="m">${orderNo(o)}</span><div class="t2">${niceDate(o.date)}</div></td><td>${esc(o.customer)}<div class="t2">${esc(o.city || o.phone || "")}</div></td><td>${pill(o.status)}</td><td class="n">${plain(calc(o).total)}</td><td class="n"><button class="btn xs icon" data-more="${o.id}">${ic("more")}</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">None.</div>`}</div>`
  : `<div class="board">${cols.map(([s, l]) => {
      const shown = s === "delivered" ? l.slice(0, UI.showDone) : l; const val = l.reduce((a, o) => a + calc(o).total, 0);
      return `<div class="col ${tab === s ? "show" : ""}"><div class="col-h"><span class="dot" style="background:${STATUS[s].color}"></span>${STATUS[s].label}<span class="val">${l.length ? "· Rs " + short(val) : ""}</span><span class="cnt">${l.length}</span></div>
        ${shown.map(orderCard).join("") || `<div class="empty">${q || UI.model ? "No match." : "No orders here."}</div>`}
        ${s === "delivered" && l.length > shown.length ? `<button class="btn sm" style="width:100%" id="moreDone">Show more (${l.length - shown.length})</button>` : ""}</div>`;
    }).join("")}</div>`}`;
  $("#oNew").onclick = () => openOrder();
  const qi = $("#oq"); qi.oninput = () => { UI.q = qi.value; const p = qi.selectionStart; renderOrders(); const n = $("#oq"); n.focus(); n.setSelectionRange(p, p); };
  $("#oModel").onchange = e => { UI.model = e.target.value; renderOrders(); };
  $("#oClosed").onclick = () => { UI.orderTab = "closed"; renderOrders(); };
  $("#oCsv").onclick = exportOrders;
  if ($("#backBoard")) $("#backBoard").onclick = () => { UI.orderTab = "new"; renderOrders(); };
  if ($("#moreDone")) $("#moreDone").onclick = () => { UI.showDone += 24; renderOrders(); };
  $$("[data-otab]").forEach(b => b.onclick = () => { UI.orderTab = b.dataset.otab; renderOrders(); });
  $$("tr[data-open]").forEach(r => r.onclick = e => { if (e.target.closest("button")) return; openOrder(r.dataset.open); });
  bindCards($("#main"));
}
function bindCards(root) {
  $$("[data-card]", root).forEach(c => c.onclick = e => { if (e.target.closest("button")) return; openOrder(c.dataset.card); });
  $$("[data-adv]", root).forEach(b => b.onclick = () => advance(b.dataset.adv));
  $$("[data-wa]", root).forEach(b => b.onclick = () => waPick(b.dataset.wa, b));
  $$("[data-more]", root).forEach(b => b.onclick = e => { e.stopPropagation(); orderMenu(b.dataset.more, b); });
}
function setStatus(o, s) { o.status = s; o[s + "At"] = new Date().toISOString(); save(); render(); toast(`${orderNo(o)} moved to ${STATUS[s].label}`); }
function advance(id) { const o = DB.orders.find(x => x.id === id); if (!o) return; const nx = STATUS[o.status].next; if (!nx) return; if (nx === "sent") return askTracking(o); setStatus(o, nx); }
function askTracking(o) {
  sheet(`<h2>Send ${orderNo(o)}</h2>
    <div class="hint">${esc(o.customer)} · ${esc(o.city || "")}. Type the ${esc(DB.settings.courier)} tracking number from the waybill.</div>
    <div class="fld"><label>Tracking number</label><input class="in" id="tk" value="${esc(o.tracking || "")}" autocomplete="off" placeholder="e.g. DX123456789"></div>
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="tkSkip">Send without it</button><button class="btn pri" id="tkOk">Mark as sent</button></div>`, () => {
    const go2 = withNo => { if (withNo) o.tracking = $("#tk").value.trim().toUpperCase(); closeSheet(); setStatus(o, "sent"); };
    $("#tkOk").onclick = () => go2(true); $("#tkSkip").onclick = () => go2(false);
    $("#tk").addEventListener("keydown", e => { if (e.key === "Enter") go2(true); }); setTimeout(() => $("#tk").focus(), 80);
  });
}
function orderMenu(id, btn) {
  const o = DB.orders.find(x => x.id === id); if (!o) return;
  popMenu(btn, [
    ["edit", "Open order", () => openOrder(id)], ["wa", "WhatsApp…", () => waPick(id, btn)], ["call", "Call " + (o.phone || ""), () => { location.href = "tel:" + normPhone(o.phone); }], "-",
    ["print", "Print invoice", () => printInvoice(o)], ["tag", "Print parcel label", () => printLabel(o)], "-",
    ...Object.keys(STATUS).filter(s => s !== o.status).map(s => ["move", "Move to " + STATUS[s].label, () => s === "sent" ? askTracking(o) : setStatus(o, s)]), "-",
    ["trash", "Delete order", () => confirmSheet(`Delete ${orderNo(o)}?`, `${esc(o.customer)} — the order is removed for good and its calculators go back into stock.`, "Delete", () => { DB.orders = DB.orders.filter(x => x.id !== id); save(); render(); toast("Deleted " + orderNo(o)); }), "red"]
  ]);
}

/* ================= ORDER DRAWER ================= */
let drawerOpen = false, drawerRefresh = null;
function openDrawer(html, bind) { $("#drawer").innerHTML = html; $("#drawer").classList.add("on"); $("#scrim").classList.add("on"); drawerOpen = true; document.body.style.overflow = "hidden"; bind(); }
function closeDrawer() { $("#drawer").classList.remove("on"); $("#scrim").classList.remove("on"); drawerOpen = false; drawerRefresh = null; document.body.style.overflow = ""; }
$("#scrim").onclick = () => closeDrawer();
function openOrder(id, prefill) {
  closeMenus();
  const o = id ? DB.orders.find(x => x.id === id) : null;
  const d = o ? JSON.parse(JSON.stringify(o)) : Object.assign({ date: today(), status: "new", customer: "", phone: "", whatsapp: "", address: "", city: "", district: "", items: [], discount: 0, delivery: 0, courierCost: 0, payment: "COD", tracking: "", notes: "" }, prefill || {});
  let autoDel = !o || (num(o.delivery) === deliveryFor(o.items || []) && num(o.courierCost) === courierFor(o.items || []));
  const html = `
  <div class="dr-h"><button class="btn icon sm" data-close>${ic("close")}</button><div><h2>${o ? orderNo(o) + " · " + esc(o.customer) : "New order"}</h2><div class="sub">${o ? STATUS[o.status].label + " · " + niceDate(o.date) : "Add the calculators, then the customer"}</div></div><div class="sp"></div>
    ${o ? `<button class="btn sm icon" id="dMore">${ic("more")}</button>` : ""}</div>
  <div class="dr-b">
    ${o ? "" : `<div class="sec"><div class="st">Quick fill with Claude <em>— reads the customer's message for you</em></div>
      <div class="segsw qtabs"><button class="on" data-q="shot">Screenshot</button><button data-q="text">Paste text</button></div>
      <div id="qShot"><div class="dropz" id="drop"><img id="shot" class="hide"><span id="dropT">Drop or paste (Ctrl+V) a screenshot of the order message, or click to choose one.</span></div><input type="file" id="imgF" accept="image/*" class="hide"></div>
      <div id="qText" class="hide"><textarea class="in" id="qTxt" rows="4" placeholder="Paste the customer's WhatsApp / Messenger message here…"></textarea><div style="margin-top:8px;text-align:right"><button class="btn sm pri" id="qRead">Read with Claude</button></div></div>
      <div class="qstatus" id="qSt"></div></div>`}
    <div class="sec"><div class="st">Calculators <em id="pickSum"></em></div>
      <div class="picker" id="picker"></div>
      <div class="pricel" id="pricel"></div>
      <div class="warnline" id="stockWarn"></div></div>
    <div class="sec"><div class="st">Customer</div>
      <div class="row2"><div class="fld"><label>Name *</label><input class="in" id="fName" value="${esc(d.customer)}"></div>
        <div class="fld"><label>Phone *</label><input class="in" id="fPhone" inputmode="tel" value="${esc(d.phone)}" placeholder="07XXXXXXXX"></div></div>
      <div class="hint" id="custHint"></div>
      <div class="fld"><label>WhatsApp number (if different)</label><input class="in" id="fWa" inputmode="tel" value="${esc(d.whatsapp || "")}"></div>
      <div class="fld"><label>Address</label><textarea class="in" id="fAddr" rows="2">${esc(d.address)}</textarea></div>
      <div class="row2"><div class="fld"><label>Town</label><input class="in" id="fCity" value="${esc(d.city)}"></div>
        <div class="fld"><label>District</label><select class="in" id="fDist"><option value="">—</option>${DISTRICTS.map(x => `<option ${x === d.district ? "selected" : ""}>${x}</option>`).join("")}</select></div></div></div>
    <div class="sec"><div class="st">Delivery & payment</div>
      <div class="segsw" id="fPay"><button data-pay="COD" class="${d.payment !== "Bank" ? "on" : ""}">Cash on delivery</button><button data-pay="Bank" class="${d.payment === "Bank" ? "on" : ""}">Bank transfer</button></div>
      <div class="row3"><div class="fld"><label>Delivery charge</label><input class="in" type="number" id="fDel" value="${esc(d.delivery)}"></div>
        <div class="fld"><label>Courier cost (we pay)</label><input class="in" type="number" id="fCour" value="${esc(d.courierCost)}"></div>
        <div class="fld"><label>Discount</label><input class="in" type="number" id="fDisc" value="${esc(d.discount || 0)}"></div></div>
      <div class="hint" id="delHint"></div>
      <div class="row3"><div class="fld"><label>Order date</label><input class="in" type="date" id="fDate" value="${esc(d.date)}"></div>
        <div class="fld"><label>Status</label><select class="in" id="fStat">${Object.keys(STATUS).map(s => `<option value="${s}" ${s === d.status ? "selected" : ""}>${STATUS[s].label}</option>`).join("")}</select></div>
        <div class="fld"><label>Tracking number</label><input class="in" id="fTrk" value="${esc(d.tracking)}" autocomplete="off"></div></div>
      <div class="fld"><label>Notes</label><input class="in" id="fNotes" value="${esc(d.notes)}"></div></div>
    ${o ? `<div class="sec"><div class="st">Actions</div><div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn sm" id="dWa">${ic("wa")}WhatsApp</button><button class="btn sm" id="dCall">${ic("call")}Call</button><button class="btn sm" id="dInv">${ic("print")}Invoice</button><button class="btn sm" id="dLbl">${ic("tag")}Label</button></div></div>` : ""}
  </div>
  <div class="dr-f"><div class="sum"><span class="tl">Customer pays</span><span class="tv" id="rTot"></span><span class="pf" id="rProfit"></span></div>
    <button class="btn" data-close2>Cancel</button><button class="btn pri" id="dSave" style="min-height:42px;padding:0 20px">${o ? "Save changes" : "Add order"}</button></div>`;
  openDrawer(html, () => {
    const read = () => {
      d.customer = $("#fName").value.trim(); d.phone = $("#fPhone").value.trim(); d.whatsapp = $("#fWa").value.trim(); d.address = $("#fAddr").value.trim();
      d.city = $("#fCity").value.trim(); d.district = $("#fDist").value; d.delivery = num($("#fDel").value); d.courierCost = num($("#fCour").value); d.discount = num($("#fDisc").value);
      d.date = $("#fDate").value || today(); d.status = $("#fStat").value; d.tracking = $("#fTrk").value.trim().toUpperCase(); d.notes = $("#fNotes").value.trim();
      $$("[data-lp]").forEach(inp => { const l = d.items.find(x => x.productId === inp.dataset.lp); if (l) l.price = num(inp.value); });
    };
    const already = pid => o && countsForStock(o) ? (o.items || []).filter(l => l.productId === pid).reduce((a, l) => a + num(l.qty), 0) : 0;
    const setQty = (pid, q) => { const l = d.items.find(x => x.productId === pid); const p = product(pid);
      if (q <= 0) d.items = d.items.filter(x => x.productId !== pid); else if (l) l.qty = q; else d.items.push({ productId: pid, qty: q, price: num(p.price), cost: num(p.cost) }); };
    const drawPicker = () => {
      const list = products(); d.items.forEach(l => { if (!list.some(p => p.id === l.productId) && product(l.productId)) list.push(product(l.productId)); });
      $("#picker").innerHTML = list.map(p => { const l = d.items.find(x => x.productId === p.id); const left = stockOf(p).left + already(p.id); const q = l ? num(l.qty) : 0;
        return `<div class="pr ${q ? "sel" : ""}"><div class="pn"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${modelColor(p.id)};margin-right:7px"></span>${esc(p.name)}</div>
          <span class="pp">${money(p.price)}</span><span class="stk" style="color:${left <= 0 ? "var(--red)" : left <= num(p.reorder || 3) ? "var(--amber)" : "var(--t3)"}">${left <= 0 ? "Out of stock" : left + " in stock"}</span>
          <div class="stepper ${q ? "" : "zero"}"><button data-dec="${p.id}">−</button><span>${q}</span><button data-inc="${p.id}">+</button></div></div>`; }).join("");
      $("#pricel").innerHTML = d.items.length ? d.items.map(l => { const p = product(l.productId); return `<div class="pl3"><span>${esc(p ? p.name : "?")} × ${num(l.qty)} <span class="hint">· unit price</span></span><input class="in" type="number" data-lp="${l.productId}" value="${esc(l.price)}"></div>`; }).join("") : "";
      $("#pickSum").textContent = d.items.length ? `— ${d.items.reduce((a, l) => a + num(l.qty), 0)} item(s)` : "— use + to add";
      $$("[data-inc]").forEach(b => b.onclick = () => { read(); const l = d.items.find(x => x.productId === b.dataset.inc); setQty(b.dataset.inc, (l ? num(l.qty) : 0) + 1); upd(true); });
      $$("[data-dec]").forEach(b => b.onclick = () => { read(); const l = d.items.find(x => x.productId === b.dataset.dec); setQty(b.dataset.dec, (l ? num(l.qty) : 0) - 1); upd(true); });
      $$("[data-lp]").forEach(inp => inp.oninput = () => { read(); upd(false); });
    };
    const upd = redraw => {
      if (redraw) drawPicker();
      const kg = weightOf(d.items);
      if (autoDel) { d.delivery = deliveryFor(d.items); d.courierCost = courierFor(d.items); $("#fDel").value = d.delivery; $("#fCour").value = d.courierCost; }
      $("#delHint").innerHTML = autoDel ? `Worked out from the parcel weight (${kg.toFixed(1)} kg).` : `<a href="#" id="delAuto">Work it out from weight (${kg.toFixed(1)} kg)</a>`;
      if ($("#delAuto")) $("#delAuto").onclick = e => { e.preventDefault(); autoDel = true; upd(false); };
      const c = calc(d);
      $("#rTot").textContent = money(c.total);
      $("#rProfit").textContent = !d.items.length ? "Add at least one calculator" : c.costKnown ? `Profit ${money(c.profit)} · ${c.units} item(s)` : `${c.units} item(s) · set buying prices to see profit`;
      const warn = d.items.filter(l => { const p = product(l.productId); return p && countsForStock(d) && num(l.qty) > stockOf(p).left + already(p.id); }).map(l => shortModel(product(l.productId).name));
      $("#stockWarn").textContent = warn.length ? `Not enough in stock: ${warn.join(", ")}. Add stock in Inventory first, or the count will go below zero.` : "";
      const cu = findCustomer(d.phone), h = $("#custHint");
      if (cu && !(o && cu.orders === 1)) { h.innerHTML = `Returning customer · ${cu.orders} order(s), ${cu.delivered} delivered${cu.returned ? `, <span style="color:var(--red)">${cu.returned} returned</span>` : ""}${!d.address && cu.address ? ` · <a href="#" id="useCu">use saved address</a>` : ""}`;
        if ($("#useCu")) $("#useCu").onclick = e => { e.preventDefault(); $("#fName").value = $("#fName").value || cu.name || ""; $("#fAddr").value = cu.address || ""; $("#fCity").value = cu.city || ""; $("#fDist").value = cu.district || ""; read(); upd(false); }; }
      else h.textContent = "";
    };
    drawerRefresh = () => { read(); upd(true); };
    $("[data-close]").onclick = closeDrawer; $("[data-close2]").onclick = closeDrawer;
    ["#fDel", "#fCour"].forEach(s => $(s).addEventListener("input", () => { autoDel = false; }));
    $$("#drawer .dr-b .in").forEach(el => el.addEventListener("input", () => { read(); upd(false); }));
    $$("[data-pay]").forEach(b => b.onclick = () => { d.payment = b.dataset.pay; $$("[data-pay]").forEach(x => x.classList.toggle("on", x === b)); });
    upd(true);
    const readOrder = async src => {
      const st = $("#qSt"); st.className = "qstatus"; st.textContent = "Claude is reading it…";
      try {
        let content;
        if (src.file) { const img = await toJpeg(src.file); $("#shot").src = img.dataUrl; $("#shot").classList.remove("hide"); $("#dropT").textContent = "Reading this screenshot…"; content = [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.base64 } }, { type: "text", text: extractPrompt(false) }]; }
        else content = [{ type: "text", text: extractPrompt(true) + "\n\nMessage:\n\"\"\"\n" + src.text + "\n\"\"\"" }];
        const txt = window.__mockClaude ? await window.__mockClaude(content) : await claude(content, 1000);
        const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error("Claude did not send back the details");
        const r = JSON.parse(m[0]); let n = 0;
        const set = (sel, v) => { if (v != null && String(v).trim() !== "") { $(sel).value = String(v).trim(); $(sel).classList.add("auto"); n++; } };
        set("#fName", r.name); const ph = normPhone(r.phone); set("#fPhone", ph.length === 10 ? ph : r.phone);
        const cn = normPhone(r.chat_number); if (cn && cn !== ph) set("#fWa", cn.length === 10 ? cn : r.chat_number);
        set("#fAddr", r.address); set("#fCity", r.city);
        if (r.district) { const dm = DISTRICTS.find(x => x.toLowerCase() === String(r.district).toLowerCase().trim()); if (dm) set("#fDist", dm); }
        const notes = [r.notes, r.phone2 && normPhone(r.phone2) !== cn ? "2nd phone: " + r.phone2 : ""].filter(Boolean).join(" · "); if (notes) set("#fNotes", notes);
        read();
        (Array.isArray(r.items) ? r.items : []).forEach(it => { const k = String(it.model || "").toLowerCase().replace(/[^a-z0-9]/g, ""); if (!k) return;
          const p = products().find(p => p.name.toLowerCase().replace(/[^a-z0-9]/g, "") === k); if (!p) return; setQty(p.id, Math.max(1, parseInt(it.qty) || 1)); n++; });
        upd(true);
        st.className = "qstatus ok"; st.textContent = n ? `Filled ${n} field(s). Check the highlighted ones, then add the order.` : "No order details found — please type them in.";
        if ($("#dropT")) $("#dropT").textContent = "Drop another screenshot to read again.";
      } catch (e) {
        st.className = "qstatus err";
        st.textContent = e.message === "NO_KEY" ? "Claude isn't connected yet — add your API key in Settings → Claude. You can still type the details." :
          /x-api-key|authentication|401/i.test(e.message) ? "The Claude key isn't right. Paste it again in Settings → Claude." :
          /credit|billing|balance/i.test(e.message) ? "No Claude API credit left. Top up in the Claude Console." : "Claude couldn't read it: " + e.message;
      }
    };
    if (o) {
      $("#dMore").onclick = e => { e.stopPropagation(); orderMenu(o.id, e.currentTarget); };
      $("#dWa").onclick = e => waPick(o.id, e.currentTarget); $("#dCall").onclick = () => { location.href = "tel:" + normPhone(o.phone); };
      $("#dInv").onclick = () => printInvoice(o); $("#dLbl").onclick = () => printLabel(o);
    } else {
      $$("[data-q]").forEach(b => b.onclick = () => { $$("[data-q]").forEach(x => x.classList.toggle("on", x === b)); $("#qShot").classList.toggle("hide", b.dataset.q !== "shot"); $("#qText").classList.toggle("hide", b.dataset.q !== "text"); });
      const drop = $("#drop");
      drop.onclick = () => $("#imgF").click();
      $("#imgF").onchange = e => { if (e.target.files[0]) readOrder({ file: e.target.files[0] }); };
      drop.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("over"); });
      drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); const f = [...e.dataTransfer.files].find(f => f.type.startsWith("image/")); if (f) readOrder({ file: f }); });
      $("#qRead").onclick = () => { const t = $("#qTxt").value.trim(); if (t) readOrder({ text: t }); };
    }
    document.onpaste = e => { if (!drawerOpen || o) return; const f = [...((e.clipboardData || {}).files || [])].find(f => f.type.startsWith("image/")); if (f) { e.preventDefault(); readOrder({ file: f }); } };
    $("#dSave").onclick = async () => {
      read();
      if (!d.items.length) { toast("Add at least one calculator"); return; }
      if (!d.customer || !d.phone) { toast("Add the customer's name and phone"); (d.customer ? $("#fPhone") : $("#fName")).focus(); return; }
      if (o) { if (d.status !== o.status) d[d.status + "At"] = new Date().toISOString(); Object.assign(o, d); toast(orderNo(o) + " saved"); }
      else { $("#dSave").disabled = true; const no = await nextOrderNo(); const n = { ...d, id: uid(), no, created: new Date().toISOString() }; n[n.status + "At"] = n.created; DB.orders.push(n); toast(orderNo(n) + " added"); }
      save(); closeDrawer(); render();
    };
  });
}

/* ================= INVENTORY ================= */
function renderShelf() {
  const ps = products(true);
  const d30 = shiftDay(today(), -29);
  const rows = ps.map(p => { const s = stockOf(p); const sold30 = DB.orders.filter(o => countsForStock(o) && within(o.date, d30, today())).reduce((a, o) => a + (o.items || []).filter(l => l.productId === p.id).reduce((x, l) => x + num(l.qty), 0), 0);
    const perDay = sold30 / 30; const cover = perDay ? Math.floor(Math.max(0, s.left) / perDay) : null; const reorder = perDay ? Math.max(0, Math.ceil(perDay * 30 - Math.max(0, s.left))) : 0;
    return { p, s, sold30, cover, reorder, value: Math.max(0, s.left) * num(p.cost) }; });
  const onHand = rows.reduce((a, r) => a + Math.max(0, r.s.left), 0), value = rows.reduce((a, r) => a + r.value, 0);
  const alerts = rows.filter(r => r.p.active !== false && r.s.state !== "ok").length, noCost = rows.filter(r => !(num(r.p.cost) > 0)).length;
  const maxLeft = Math.max(1, ...rows.map(r => r.s.left));
  const rs = [...DB.restocks].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $("#main").innerHTML = `
  <div class="ph"><div><h1>Inventory</h1><div class="sub">${ps.length} models · stock goes down when an order is added and comes back if it's cancelled or returned</div></div><div class="sp"></div>
    <button class="btn" id="pNew">${ic("plus")}Add model</button><button class="btn pri" id="rNew">${ic("box")}Receive stock</button></div>
  <div class="g g4">
    <div class="card kpi"><div class="k"><i style="background:#2fbf9b"></i>Units in stock</div><div class="v">${plain(onHand)}</div><div class="d">across ${ps.filter(p => p.active !== false).length} active models</div></div>
    <div class="card kpi"><div class="k"><i style="background:#4f8cff"></i>Stock value</div><div class="v"><small>Rs</small>${plain(value)}</div><div class="d">at buying price</div></div>
    <div class="card kpi"><div class="k"><i style="background:#ff5d5d"></i>Low / out of stock</div><div class="v">${alerts}</div><div class="d">${alerts ? "models need stock" : "all good"}</div></div>
    <div class="card kpi"><div class="k"><i style="background:#f2b84b"></i>Missing buying price</div><div class="v">${noCost}</div><div class="d">${noCost ? "profit can't be worked out" : "all set"}</div></div>
  </div>
  <div class="card mt"><div class="card-h"><h3>Models</h3><span class="sp"></span><span class="sub">Reorder = enough for the next 30 days at the current selling speed</span></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Model</th><th>SKU</th><th class="n">Sell</th><th class="n">Buy</th><th class="n">Margin</th><th style="width:16%">In stock</th><th class="n">Sold 30d</th><th class="n">Lasts</th><th class="n">Reorder</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map(r => { const p = r.p, m = num(p.cost) > 0 ? num(p.price) - num(p.cost) : null; const st = p.active === false ? ["Hidden", "var(--t3)"] : r.s.state === "out" ? ["Out of stock", "var(--red)"] : r.s.state === "low" ? ["Low stock", "var(--amber)"] : ["In stock", "var(--green)"];
      return `<tr><td><div style="display:flex;align-items:center;gap:9px"><i style="width:9px;height:9px;border-radius:3px;background:${modelColor(p.id)}"></i><b style="font-weight:600">${esc(p.name)}</b></div></td><td class="m">${esc(p.code || "")}</td>
        <td class="n">${plain(p.price)}</td><td class="n">${m == null ? `<span style="color:var(--amber)">not set</span>` : plain(p.cost)}</td><td class="n">${m == null ? "—" : `${plain(m)} <span class="t2">${Math.round(m / num(p.price) * 100)}%</span>`}</td>
        <td><div style="display:flex;align-items:center;gap:10px"><b style="min-width:26px;text-align:right">${r.s.left}</b><div class="mbar" style="flex:1"><i style="width:${Math.max(0, r.s.left) / maxLeft * 100}%;background:${st[1]}"></i></div></div></td>
        <td class="n">${r.sold30}</td><td class="n">${r.cover == null ? "—" : r.cover + "d"}</td><td class="n">${r.reorder ? `<b style="color:var(--or2)">${r.reorder}</b>` : "—"}</td>
        <td><span class="pill" style="color:${st[1]};background:color-mix(in srgb, ${st[1]} 14%, transparent)">${st[0]}</span></td>
        <td class="n" style="white-space:nowrap"><button class="btn xs" data-rs="${p.id}">+ Stock</button> <button class="btn xs icon" data-pe="${p.id}" title="Edit">${ic("edit")}</button></td></tr>`; }).join("")}
    </tbody></table></div></div>
  <div class="card mt"><div class="card-h"><h3>Stock received</h3><span class="sp"></span><span class="sub">${rs.length} entries</span></div>
    ${rs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Model</th><th class="n">Qty</th><th class="n">Paid</th><th class="n">Each</th><th>Supplier / note</th><th></th></tr></thead><tbody>
    ${rs.map(r => { const p = product(r.productId); return `<tr><td>${niceDate(r.date)}</td><td>${esc(p ? p.name : "?")}</td><td class="n">${num(r.qty)}</td><td class="n">${plain(r.amountPaid)}</td><td class="n">${num(r.qty) && num(r.amountPaid) ? plain(num(r.amountPaid) / num(r.qty)) : "—"}</td><td class="t2">${esc(r.note || "")}</td><td class="n"><button class="btn xs icon ghost" data-rd="${r.id}">${ic("trash")}</button></td></tr>`; }).join("")}</tbody></table></div>`
    : `<div class="empty">No stock received yet. Press “Receive stock” when calculators arrive.</div>`}</div>`;
  $("#pNew").onclick = () => editProduct(); $("#rNew").onclick = () => addStock();
  $$("[data-rs]").forEach(b => b.onclick = () => addStock(b.dataset.rs));
  $$("[data-pe]").forEach(b => b.onclick = () => editProduct(b.dataset.pe));
  $$("[data-rd]").forEach(b => b.onclick = () => confirmSheet("Delete this stock entry?", "The stock count goes down by that many.", "Delete", () => { DB.restocks = DB.restocks.filter(r => r.id !== b.dataset.rd); save(); render(); }));
}
function addStock(pid) {
  const ps = products(); const p0 = product(pid) || ps[0] || {};
  sheet(`<h2>Receive stock</h2>
    <div class="fld"><label>Model</label><select class="in" id="sP">${ps.map(p => `<option value="${p.id}" ${p.id === p0.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
    <div class="row2"><div class="fld"><label>Quantity</label><input class="in" type="number" min="1" id="sQ" value="10"></div><div class="fld"><label>Total paid (Rs)</label><input class="in" type="number" id="sA" placeholder="for all of them"></div></div>
    <div class="row2"><div class="fld"><label>Date</label><input class="in" type="date" id="sD" value="${today()}"></div><div class="fld"><label>Supplier / note</label><input class="in" id="sN" placeholder="e.g. Robert Agencies"></div></div>
    <label class="hint" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sU" checked> Update this model's buying price</label>
    <div class="hint" id="sEach"></div>
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn pri" id="sOk">Add to stock</button></div>`, () => {
    const each = () => { const q = num($("#sQ").value), a = num($("#sA").value); $("#sEach").textContent = q && a ? `${money(a / q)} each.` : ""; };
    $("#sQ").oninput = each; $("#sA").oninput = each;
    $("#sOk").onclick = () => { const q = Math.round(num($("#sQ").value)); if (q <= 0) { toast("Enter the quantity"); return; }
      const a = num($("#sA").value), p = product($("#sP").value);
      DB.restocks.push({ id: uid(), productId: p.id, qty: q, amountPaid: a, date: $("#sD").value || today(), note: $("#sN").value.trim() });
      if ($("#sU").checked && a > 0) p.cost = Math.round(a / q);
      save(); closeSheet(); render(); toast(`+${q} ${shortModel(p.name)} added to stock`); };
    setTimeout(() => $("#sQ").select(), 80);
  });
}
function editProduct(id) {
  const p = id ? product(id) : null; const v = p || { name: "", code: "", price: 0, cost: 0, weightKg: 0.3, reorder: 3, active: true };
  sheet(`<h2>${p ? "Edit model" : "Add model"}</h2>
    <div class="row2"><div class="fld"><label>Model name</label><input class="in" id="pN" value="${esc(v.name)}" placeholder="Casio FX-991CW"></div><div class="fld"><label>SKU / code</label><input class="in" id="pC" value="${esc(v.code)}"></div></div>
    <div class="row2"><div class="fld"><label>Selling price</label><input class="in" type="number" id="pP" value="${esc(v.price)}"></div><div class="fld"><label>Buying price</label><input class="in" type="number" id="pB" value="${esc(v.cost || "")}" placeholder="what one costs you"></div></div>
    <div class="row2"><div class="fld"><label>Weight with box (kg)</label><input class="in" type="number" step="0.05" id="pW" value="${esc(v.weightKg)}"></div><div class="fld"><label>Low-stock warning at</label><input class="in" type="number" id="pR" value="${esc(v.reorder)}"></div></div>
    <label class="hint" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pA" ${v.active !== false ? "checked" : ""}> Available for new orders</label>
    <div class="acts">${p ? `<button class="btn ghost danger" id="pDel">Delete</button><span class="sp"></span>` : ""}<button class="btn ghost" data-x>Cancel</button><button class="btn pri" id="pOk">Save</button></div>`, () => {
    $("#pOk").onclick = () => { const d = { name: $("#pN").value.trim(), code: $("#pC").value.trim(), price: num($("#pP").value), cost: num($("#pB").value), weightKg: num($("#pW").value) || 0.3, reorder: num($("#pR").value), active: $("#pA").checked };
      if (!d.name) { toast("Enter the model name"); return; }
      if (p) Object.assign(p, d); else DB.products.push({ id: uid(), sort: Math.max(0, ...DB.products.map(x => num(x.sort))) + 1, ...d });
      save(); closeSheet(); render(); toast("Saved"); };
    if (p) $("#pDel").onclick = () => { if (DB.orders.some(o => (o.items || []).some(l => l.productId === p.id))) { toast("It's used in orders — untick “Available for new orders” instead"); return; }
      DB.products = DB.products.filter(x => x.id !== p.id); DB.restocks = DB.restocks.filter(r => r.productId !== p.id); save(); closeSheet(); render(); };
  });
}

/* ================= FINANCE ================= */
function renderCash() {
  const ym = UI.cashMonth, M = cashMonth(ym), A = cashAllTime();
  const del = DB.orders.filter(o => o.status === "delivered" && inPeriod(o.date, "month", ym));
  const cogs = del.reduce((a, o) => a + calc(o).cost, 0);
  const rows = [];
  DB.orders.filter(o => (o.status === "delivered" || o.status === "returned") && inPeriod(o.date, "month", ym)).forEach(o => { const c = calc(o);
    if (o.status === "delivered") rows.push({ d: o.date, t: `${orderNo(o)} · ${o.customer}`, s: o.payment === "Bank" ? "Bank transfer" : `COD ${plain(c.total)} less courier ${plain(o.courierCost)}`, a: c.total - num(o.courierCost), k: "Sale" });
    else rows.push({ d: o.date, t: `${orderNo(o)} · ${o.customer}`, s: "Returned — courier cost lost", a: -num(o.courierCost), k: "Return" }); });
  DB.restocks.filter(r => inPeriod(r.date, "month", ym) && num(r.amountPaid)).forEach(r => { const p = product(r.productId); rows.push({ d: r.date, t: `${p ? p.name : "?"} × ${r.qty}`, s: r.note || "", a: -num(r.amountPaid), k: "Stock" }); });
  DB.expenses.filter(e => inPeriod(e.date, "month", ym)).forEach(e => rows.push({ d: e.date, t: e.category || "Expense", s: e.note || "", a: -num(e.amount), k: "Expense", del: "expenses:" + e.id }));
  DB.capital.filter(c => inPeriod(c.date, "month", ym)).forEach(c => rows.push({ d: c.date, t: "Money put in", s: c.who || "", a: num(c.amount), k: "Capital", del: "capital:" + c.id }));
  rows.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  const months = [...Array(6)].map((_, i) => addMonths(ym, -i)).reverse().map(m => { const c = cashMonth(m); const cg = DB.orders.filter(o => o.status === "delivered" && inPeriod(o.date, "month", m)).reduce((a, o) => a + calc(o).cost, 0); return { m, ...c, costs: cg + c.courier + c.exp }; });
  const mx = niceMax(Math.max(1, ...months.map(x => Math.max(x.salesIn, x.costs))));
  const W = 760, H = 250, L = 48, T = 10, B = 26, ih = H - T - B, gw = (W - L - 10) / 6;
  let grid = ""; for (let i = 0; i <= 4; i++) { const yy = T + ih - ih / 4 * i; grid += `<line class="grid" x1="${L}" x2="${W - 10}" y1="${yy}" y2="${yy}"/><text class="ax" x="${L - 8}" y="${yy + 3.5}" text-anchor="end">${short(mx / 4 * i)}</text>`; }
  const bars = months.map((x, i) => { const cx = L + gw * i + gw / 2, bw = Math.min(16, gw * .28); const h1 = x.salesIn / mx * ih, h2 = x.costs / mx * ih;
    return `<rect x="${cx - bw - 2}" y="${T + ih - h1}" width="${bw}" height="${h1}" rx="3" fill="#2fbf9b"><title>Sales ${money(x.salesIn)}</title></rect><rect x="${cx + 2}" y="${T + ih - h2}" width="${bw}" height="${h2}" rx="3" fill="#ff5d5d" opacity=".75"><title>Costs ${money(x.costs)}</title></rect><text class="ax" x="${cx}" y="${H - 8}" text-anchor="middle" ${x.m === ym ? 'style="fill:#e9ecf0;font-weight:600"' : ""}>${monthName(x.m).slice(0, 3)}</text>`; }).join("");
  const kc = { Sale: "var(--green)", Return: "var(--red)", Stock: "var(--blue)", Expense: "var(--amber)", Capital: "var(--violet)" };
  $("#main").innerHTML = `
  <div class="ph"><div><h1>Finance</h1><div class="sub">Profit & loss, cash and every rupee in and out</div></div><div class="sp"></div>
    <div style="display:flex;align-items:center;gap:6px"><button class="btn sm icon" id="mPrev">${ic("back")}</button><span style="min-width:96px;text-align:center;font-weight:600">${monthName(ym)}</span><button class="btn sm icon" id="mNext" ${ym >= thisMonth() ? "disabled" : ""}>${ic("next")}</button></div>
    <button class="btn" id="cNew">${ic("plus")}Money in</button><button class="btn pri" id="eNew">${ic("plus")}Expense</button></div>
  <div class="g g4">
    <div class="card kpi"><div class="k"><i style="background:#2fbf9b"></i>Revenue (delivered)</div><div class="v"><small>Rs</small>${plain(M.salesIn)}</div><div class="d">${M.delivered} orders delivered</div></div>
    <div class="card kpi"><div class="k"><i style="background:#4f8cff"></i>Cost of calculators</div><div class="v"><small>Rs</small>${plain(cogs)}</div><div class="d">buying price of what was sold</div></div>
    <div class="card kpi"><div class="k"><i style="background:#f2b84b"></i>Expenses + courier</div><div class="v"><small>Rs</small>${plain(M.exp + M.courier)}</div><div class="d">${money(M.exp)} expenses · ${money(M.courier)} courier</div></div>
    <div class="card kpi"><div class="k"><i style="background:#9b7bff"></i>Net profit</div><div class="v" style="color:${M.profit < 0 ? "var(--red)" : "var(--t1)"}"><small>Rs</small>${plain(M.profit)}</div><div class="d">${M.salesIn ? Math.round(M.profit / M.salesIn * 100) + "% margin" : "—"}${M.returned ? ` · ${M.returned} returned` : ""}</div></div>
  </div>
  <div class="g g21 mt">
    <div class="card"><div class="card-h"><h3>Revenue vs costs</h3><span class="sub">6 months</span><span class="sp"></span><div class="legend"><span><i style="background:#2fbf9b"></i>Revenue</span><span><i style="background:#ff5d5d;opacity:.75"></i>Costs</span></div></div>
      <div class="chart"><svg viewBox="0 0 ${W} ${H}">${grid}${bars}</svg></div>
      <div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Month</th><th class="n">Revenue</th><th class="n">Costs</th><th class="n">Profit</th></tr></thead><tbody>${months.slice().reverse().map(x => `<tr><td>${monthName(x.m)}</td><td class="n">${plain(x.salesIn)}</td><td class="n">${plain(x.costs)}</td><td class="n" style="color:${x.profit < 0 ? "var(--red)" : "var(--green)"}"><b>${plain(x.profit)}</b></td></tr>`).join("")}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h3>Balance sheet</h3><span class="sub">today</span></div>
      <div class="pl" style="cursor:default">
        <div style="cursor:default"><i style="background:var(--green)"></i><span>Cash in hand (est.)</span><span></span><b>${money(A.cash)}</b></div>
        <div style="cursor:default"><i style="background:var(--or)"></i><span>COD on the road</span><span></span><b>${money(A.cod)}</b></div>
        <div style="cursor:default"><i style="background:var(--blue)"></i><span>Stock (buying price)</span><span></span><b>${money(A.stockValue)}</b></div>
        <div style="cursor:default"><i style="background:var(--t3)"></i><span><b>Total worth</b></span><span></span><b>${money(A.cash + A.cod + A.stockValue)}</b></div>
        <div style="cursor:default"><i style="background:var(--violet)"></i><span>Money put in</span><span></span><b>${money(A.capital)}</b></div>
        <div style="cursor:default"><i style="background:${A.cash + A.cod + A.stockValue - A.capital < 0 ? "var(--red)" : "var(--green)"}"></i><span>Gain on money put in</span><span></span><b>${money(A.cash + A.cod + A.stockValue - A.capital)}</b></div></div>
      <div class="hint" style="margin-top:10px">Add your own money with “Money in” so cash in hand stays right.</div></div>
  </div>
  <div class="card mt"><div class="card-h"><h3>Transactions</h3><span class="sub">${monthName(ym)}</span><span class="sp"></span><button class="btn sm" id="rNew2">${ic("box")}Stock purchase</button></div>
    ${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Type</th><th>Description</th><th class="n">Amount</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td class="t2" style="white-space:nowrap">${niceDate(r.d)}</td><td><span class="pill" style="color:${kc[r.k]};background:color-mix(in srgb, ${kc[r.k]} 14%, transparent)">${r.k}</span></td><td>${esc(r.t)}<div class="t2">${esc(r.s)}</div></td><td class="n" style="color:${r.a < 0 ? "var(--red)" : "var(--green)"}"><b>${r.a < 0 ? "−" : "+"}${plain(Math.abs(r.a))}</b></td><td class="n" style="width:40px">${r.del ? `<button class="btn xs icon ghost" data-del="${r.del}">${ic("trash")}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No transactions in ${monthName(ym)}.</div>`}</div>`;
  $("#mPrev").onclick = () => { UI.cashMonth = addMonths(ym, -1); renderCash(); };
  $("#mNext").onclick = () => { UI.cashMonth = addMonths(ym, 1); renderCash(); };
  $("#eNew").onclick = () => addExpense(); $("#cNew").onclick = () => addCapital(); $("#rNew2").onclick = () => addStock();
  $$("[data-del]").forEach(b => b.onclick = () => { const [col, id] = b.dataset.del.split(":"); confirmSheet("Delete this entry?", "", "Delete", () => { DB[col] = DB[col].filter(x => x.id !== id); save(); render(); }); });
}
function addExpense() {
  sheet(`<h2>Add expense</h2>
    <div class="row2"><div class="fld"><label>Amount (Rs)</label><input class="in" type="number" id="xA"></div><div class="fld"><label>Date</label><input class="in" type="date" id="xD" value="${today()}"></div></div>
    <div class="fld"><label>Category</label><select class="in" id="xC">${EXP_CATS.map(c => `<option>${c}</option>`).join("")}</select></div>
    <div class="fld"><label>Note</label><input class="in" id="xN" placeholder="e.g. 991EX boost post"></div>
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn pri" id="xOk">Save</button></div>`, () => {
    $("#xOk").onclick = () => { const a = num($("#xA").value); if (a <= 0) { toast("Enter the amount"); return; }
      DB.expenses.push({ id: uid(), amount: a, date: $("#xD").value || today(), category: $("#xC").value, note: $("#xN").value.trim() }); save(); closeSheet(); render(); toast("Expense saved"); };
    setTimeout(() => $("#xA").focus(), 80);
  });
}
function addCapital() {
  sheet(`<h2>Money in</h2><div class="hint">Your own money put into the business (for stock, ads…).</div>
    <div class="row2"><div class="fld"><label>Amount (Rs)</label><input class="in" type="number" id="kA"></div><div class="fld"><label>Date</label><input class="in" type="date" id="kD" value="${today()}"></div></div>
    <div class="fld"><label>From</label><input class="in" id="kW" value="Rasindu"></div>
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn pri" id="kOk">Save</button></div>`, () => {
    $("#kOk").onclick = () => { const a = num($("#kA").value); if (a <= 0) { toast("Enter the amount"); return; }
      DB.capital.push({ id: uid(), amount: a, date: $("#kD").value || today(), who: $("#kW").value.trim() }); save(); closeSheet(); render(); toast("Saved"); };
    setTimeout(() => $("#kA").focus(), 80);
  });
}

/* ================= CUSTOMERS ================= */
function renderPeople() {
  const q = UI.custQ.toLowerCase(), all = customers();
  const list = all.filter(c => !q || [c.name, c.phone, c.city, c.district].join(" ").toLowerCase().includes(q)).sort((a, b) => String(b.last).localeCompare(String(a.last)));
  const repeat = all.filter(c => c.orders > 1).length, spent = all.reduce((a, c) => a + c.spent, 0), buyers = all.filter(c => c.delivered).length;
  $("#main").innerHTML = `
  <div class="ph"><div><h1>Customers</h1><div class="sub">Built from your orders, one per phone number</div></div><div class="sp"></div><button class="btn" id="csv">Export CSV</button></div>
  <div class="g g4">
    <div class="card kpi"><div class="k"><i style="background:#4f8cff"></i>Customers</div><div class="v">${all.length}</div><div class="d">${buyers} received an order</div></div>
    <div class="card kpi"><div class="k"><i style="background:#2fbf9b"></i>Repeat customers</div><div class="v">${repeat}</div><div class="d">${all.length ? Math.round(repeat / all.length * 100) : 0}% came back</div></div>
    <div class="card kpi"><div class="k"><i style="background:#f37a30"></i>Average spend</div><div class="v"><small>Rs</small>${plain(buyers ? spent / buyers : 0)}</div><div class="d">per customer, delivered</div></div>
    <div class="card kpi"><div class="k"><i style="background:#ff5d5d"></i>Returned an order</div><div class="v">${all.filter(c => c.returned).length}</div><div class="d">check before sending COD again</div></div>
  </div>
  <div class="card mt"><div class="toolbar" style="margin-bottom:6px"><label class="search">${ic("search")}<input id="cq" placeholder="Search name, phone, town…" value="${esc(UI.custQ)}"></label></div>
    ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Customer</th><th>Town</th><th>Models bought</th><th class="n">Orders</th><th class="n">Spent</th><th class="n">Last order</th><th></th></tr></thead><tbody>
    ${list.map(c => `<tr><td><b style="font-weight:600">${esc(c.name)}</b><div class="t2">${esc(c.phone || "")}</div></td><td>${esc(c.city || c.district || "")}</td><td>${Object.keys(c.models).map(m => `<span class="tag" style="margin:1px">${esc(m)}</span>`).join("")}</td>
      <td class="n">${c.orders}${c.returned ? ` <span class="pill nodot" style="color:var(--red);background:rgba(255,93,93,.12)">${c.returned} returned</span>` : ""}</td><td class="n">${plain(c.spent)}</td><td class="n">${niceDate(c.last)}</td>
      <td class="n" style="white-space:nowrap"><a class="btn xs icon" href="https://wa.me/${waNumber(c.whatsapp || c.phone)}" target="_blank" rel="noopener" title="WhatsApp">${ic("wa")}</a> <a class="btn xs icon" href="tel:${normPhone(c.phone)}" title="Call">${ic("call")}</a> <button class="btn xs" data-cord="${esc(c.phone || "")}">New order</button></td></tr>`).join("")}</tbody></table></div>`
    : `<div class="empty">${q ? "No match." : "Customers appear here after the first order."}</div>`}</div>`;
  const ci = $("#cq"); ci.oninput = () => { UI.custQ = ci.value; const p = ci.selectionStart; renderPeople(); const n = $("#cq"); n.focus(); n.setSelectionRange(p, p); };
  $("#csv").onclick = exportCustomers;
  $$("[data-cord]").forEach(b => b.onclick = () => { const c = findCustomer(b.dataset.cord); openOrder(null, c ? { customer: c.name, phone: c.phone, whatsapp: c.whatsapp || "", address: c.address || "", city: c.city || "", district: c.district || "" } : {}); });
}

/* ================= SETTINGS ================= */
function renderSetup() {
  const S = DB.settings;
  $("#main").innerHTML = `
  <div class="ph"><div><h1>Settings</h1><div class="sub">Signed in as ${esc(CLOUD.user ? CLOUD.user.email : "")}</div></div><div class="sp"></div><button class="btn" id="signOut">${ic("out")}Sign out</button></div>
  <div class="g g2">
    <div class="g" style="align-content:start">
      <div class="card"><div class="card-h"><h3>Business</h3><span class="sub">shown on invoices and labels</span></div><div class="g" style="gap:10px">
        <div class="row2"><div class="fld"><label>Business name</label><input class="in" id="sName" value="${esc(S.businessName)}"></div><div class="fld"><label>Phone</label><input class="in" id="sPhone" value="${esc(S.phone)}"></div></div>
        <div class="fld"><label>Email</label><input class="in" id="sMail" value="${esc(S.email)}"></div>
        <div class="fld"><label>Address</label><input class="in" id="sAddr" value="${esc(S.address)}"></div>
        <div class="fld"><label>Warranty (months) — printed on invoices, leave empty to hide</label><input class="in" type="number" min="0" id="sWar" value="${esc(S.warrantyMonths)}"></div></div></div>
      <div class="card"><div class="card-h"><h3>Delivery</h3><span class="sub">charged by parcel weight</span></div><div class="g" style="gap:10px">
        <div class="fld"><label>Courier</label><input class="in" id="sCour" value="${esc(S.courier)}"></div>
        <div class="row2"><div class="fld"><label>Customer pays — first kg</label><input class="in" type="number" id="sF" value="${esc(S.firstKg)}"></div><div class="fld"><label>Customer pays — each extra kg</label><input class="in" type="number" id="sE" value="${esc(S.extraKg)}"></div></div>
        <div class="row2"><div class="fld"><label>Courier charges us — first kg</label><input class="in" type="number" id="sCF" value="${esc(S.courierFirstKg)}"></div><div class="fld"><label>Courier charges us — extra kg</label><input class="in" type="number" id="sCE" value="${esc(S.courierExtraKg)}"></div></div>
        <div class="hint" id="delEx"></div>
        <div class="row2"><div class="fld"><label>Flag unpacked orders after (days)</label><input class="in" type="number" id="sAN" value="${esc(S.attentionNew)}"></div><div class="fld"><label>Flag parcels on the road after (days)</label><input class="in" type="number" id="sAS" value="${esc(S.attentionSent)}"></div></div></div></div>
      <div><button class="btn pri" id="sSave">Save settings</button></div>
    </div>
    <div class="g" style="align-content:start">
      <div class="card"><div class="card-h"><h3>Claude</h3><span class="sub">reads order screenshots and messages</span></div><div class="g" style="gap:10px">
        <div class="fld"><label>Claude API key</label><input class="in" type="password" id="sKey" value="${esc(S.claudeKey)}" placeholder="sk-ant-…" autocomplete="off"></div>
        <div class="fld"><label>Model</label><input class="in" id="sModel" value="${esc(S.claudeModel || DEFAULT_MODEL)}"></div>
        <div class="hint">The key is saved in your online account, so screenshot reading works on every device you sign in on.</div>
        <div><button class="btn sm" id="sKeySave">Save key</button></div></div></div>
      <div class="card"><div class="card-h"><h3>WhatsApp messages</h3><span class="sub">{name} {orderNo} {items} {total} {tracking} {courier} {shop}</span></div>
        <div class="g" style="gap:12px">${S.wa.map((w, i) => `<div class="fld"><input class="in" data-wn="${i}" value="${esc(w.name)}" style="font-weight:600"><textarea class="in" data-wt="${i}" rows="4">${esc(w.text)}</textarea></div>`).join("")}</div>
        <div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm" id="waAdd">${ic("plus")}Add message</button><button class="btn sm pri" id="waSave">Save messages</button></div></div>
      <div class="card"><div class="card-h"><h3>Data</h3></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="bDown">Download backup</button><button class="btn sm" id="bUp">Restore backup…</button><button class="btn sm" id="oCsv2">Orders CSV</button><input type="file" id="bFile" accept=".json" class="hide"></div>
        <div class="hint" style="margin-top:8px">Everything is saved online automatically. A backup file is an extra copy you can keep on Google Drive.</div></div>
    </div></div>`;
  const ex = () => { const f = num($("#sF").value), e = num($("#sE").value); $("#delEx").textContent = "Customer pays: " + [1, 3, 4, 5, 10].map(n => `${n} pcs → ${money(byWeight(n * 0.3, f, e))}`).join(" · "); };
  ["#sF", "#sE"].forEach(s => $(s).oninput = ex); ex();
  $("#sSave").onclick = () => { Object.assign(S, { businessName: $("#sName").value.trim() || "කැල් Kade", phone: $("#sPhone").value.trim(), email: $("#sMail").value.trim(), address: $("#sAddr").value.trim(),
    warrantyMonths: $("#sWar").value.trim(), courier: $("#sCour").value.trim() || "Courier", firstKg: num($("#sF").value), extraKg: num($("#sE").value), courierFirstKg: num($("#sCF").value), courierExtraKg: num($("#sCE").value),
    attentionNew: num($("#sAN").value) || 2, attentionSent: num($("#sAS").value) || 6 }); save(); toast("Settings saved"); };
  $("#sKeySave").onclick = () => { S.claudeKey = $("#sKey").value.replace(/\s+/g, ""); S.claudeModel = $("#sModel").value.trim() || DEFAULT_MODEL; save(); toast("Claude key saved"); };
  const readWa = () => { S.wa = $$("[data-wn]").map((n, i) => ({ name: n.value.trim() || "Message", text: $(`[data-wt="${i}"]`).value })).filter(w => w.text.trim()); };
  $("#waSave").onclick = () => { readWa(); save(); toast("Messages saved"); renderSetup(); };
  $("#waAdd").onclick = () => { readWa(); S.wa.push({ name: "New message", text: "ආයුබෝවන් {name}, " }); renderSetup(); };
  $("#signOut").onclick = () => confirmSheet("Sign out on this device?", "Your data stays online. Sign in again with the business email and password.", "Sign out", () => window.FB.signOut(CLOUD.auth));
  $("#bDown").onclick = () => { const c = JSON.parse(JSON.stringify(DB)); c.settings.claudeKey = ""; delete c._hadSettings; download("calkade-backup-" + today() + ".json", JSON.stringify(c, null, 1), "application/json"); };
  $("#bUp").onclick = () => $("#bFile").click();
  $("#bFile").onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d.orders || !d.products) throw new Error("This is not a Calc Kade backup");
    confirmSheet("Restore this backup?", `${d.orders.length} orders, ${d.products.length} models. Everything online now is replaced by the backup.`, "Restore", () => { const key = DB.settings.claudeKey;
      COLS.forEach(c => DB[c] = Array.isArray(d[c]) ? d[c] : []); DB.settings = { ...defaultSettings(), ...(d.settings || {}), claudeKey: key }; normalize(); save(); render(); toast("Backup restored"); }); } catch (err) { toast(err.message); } }; r.readAsText(f); };
  $("#oCsv2").onclick = exportOrders;
}

/* ================= WhatsApp ================= */
function fill(t, o) {
  const c = calc(o);
  return t.replace(/\{name\}/g, firstName(o.customer)).replace(/\{fullname\}/g, o.customer || "").replace(/\{orderNo\}/g, orderNo(o))
    .replace(/\{items\}/g, itemsText(o)).replace(/\{total\}/g, plain(c.total)).replace(/\{tracking\}/g, o.tracking || "-")
    .replace(/\{courier\}/g, DB.settings.courier || "courier").replace(/\{shop\}/g, DB.settings.businessName || "");
}
function waPick(id) {
  closeMenus();
  const o = DB.orders.find(x => x.id === id); if (!o) return;
  const nums = [...new Set([o.whatsapp, o.phone].map(normPhone).filter(n => n.length >= 9))];
  if (!nums.length) { toast("No phone number on this order"); return; }
  sheet(`<h2>WhatsApp ${esc(firstName(o.customer))}</h2>
    ${nums.length > 1 ? `<div class="segsw" id="waNum">${nums.map((n, i) => `<button data-n="${n}" class="${i === 0 ? "on" : ""}">${n}</button>`).join("")}</div>` : `<div class="hint">${nums[0]}</div>`}
    <div class="g" style="gap:8px">${DB.settings.wa.map((w, i) => `<button class="btn" data-w="${i}" style="justify-content:flex-start">${ic("wa")}${esc(w.name)}</button>`).join("")}
      <button class="btn ghost" data-w="-1" style="justify-content:flex-start">Open the chat without a message</button></div>
    <div class="acts"><button class="btn ghost" data-x>Close</button></div>`, () => {
    let n = nums[0];
    $$("#waNum [data-n]").forEach(b => b.onclick = () => { n = b.dataset.n; $$("#waNum [data-n]").forEach(x => x.classList.toggle("on", x === b)); });
    $$("[data-w]").forEach(b => b.onclick = () => { const i = +b.dataset.w; const t = i < 0 ? "" : fill(DB.settings.wa[i].text, o); window.open("https://wa.me/" + waNumber(n) + (t ? "?text=" + encodeURIComponent(t) : ""), "_blank"); closeSheet(); });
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
function sheet(html, bind) { const s = $("#sheet"); s.innerHTML = html; s.classList.add("on"); $("#scrim2").classList.add("on"); $$("[data-x]", s).forEach(b => b.onclick = closeSheet); if (bind) bind(); }
function closeSheet() { $("#sheet").classList.remove("on"); $("#scrim2").classList.remove("on"); }
$("#scrim2").onclick = closeSheet;
function confirmSheet(title, body, okLabel, onOk) {
  sheet(`<h2>${esc(title)}</h2>${body ? `<div class="hint">${body}</div>` : ""}<div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn pri" id="cfOk">${esc(okLabel)}</button></div>`,
    () => { $("#cfOk").onclick = () => { closeSheet(); onOk(); }; });
}
function closeMenus() { $$(".menu").forEach(m => m.remove()); }
function popMenu(btn, items) {
  closeMenus();
  const m = document.createElement("div"); m.className = "menu";
  m.innerHTML = items.map((it, i) => it === "-" ? "<hr>" : `<button data-mi="${i}" class="${it[3] || ""}">${ic(it[0])}${esc(it[1])}</button>`).join("");
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + "px";
  m.style.top = (r.bottom + mh + 8 > innerHeight ? Math.max(8, r.top - mh - 6) : r.bottom + 6) + "px";
  $$("[data-mi]", m).forEach(b => b.onclick = e => { e.stopPropagation(); closeMenus(); items[+b.dataset.mi][2](); });
  setTimeout(() => document.addEventListener("click", closeMenus, { once: true }), 0);
}
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 2400); }
document.addEventListener("keydown", e => { if (e.key === "Escape") { if ($("#sheet").classList.contains("on")) closeSheet(); else if (drawerOpen) closeDrawer(); closeMenus(); } });

/* ================= sign in & start ================= */
function bootScreen(inner) { $("#boot").classList.remove("hide"); $("#boot").innerHTML = inner || `<div class="loading"><img src="logo-dark.png" alt="Calc Kade"><div class="spinner"></div><span>Loading your business…</span></div>`; }
function showLogin(msg) {
  bootScreen(`<div class="login card" style="padding:28px"><img src="logo-dark.png" alt="Calc Kade"><h1>Sign in</h1><p>Calc Kade business manager</p>
    <div class="fld"><label>Email</label><input class="in" type="email" id="lE" autocomplete="username" value="${esc(localStorage.getItem("calkade_email") || (window.CL_CONFIG && CL_CONFIG.teamEmail) || "")}"></div>
    <div class="fld"><label>Password</label><input class="in" type="password" id="lP" autocomplete="current-password"></div>
    <button class="btn pri" id="lGo" style="min-height:42px;margin-top:6px">Sign in</button><div class="err" id="lErr">${esc(msg || "")}</div></div>`);
  const go2 = async () => {
    const e = $("#lE").value.trim(), p = $("#lP").value; if (!e || !p) { $("#lErr").textContent = "Enter the email and password."; return; }
    $("#lGo").disabled = true; $("#lGo").textContent = "Signing in…";
    try { await window.FB.signInWithEmailAndPassword(CLOUD.auth, e, p); localStorage.setItem("calkade_email", e); }
    catch (err) { $("#lGo").disabled = false; $("#lGo").textContent = "Sign in"; const c = String(err.code || "");
      $("#lErr").textContent = /invalid|wrong|not-found|credential/.test(c) ? "Email or password is not right." : /network/.test(c) ? "No internet connection." : err.message; }
  };
  $("#lGo").onclick = go2; $("#lP").addEventListener("keydown", e => { if (e.key === "Enter") go2(); });
  setTimeout(() => ($("#lE").value ? $("#lP") : $("#lE")).focus(), 60);
}
async function start() {
  buildNav();
  const cfg = window.CL_CONFIG && CL_CONFIG.firebase;
  if (!cfg || !cfg.apiKey) { bootScreen(`<div class="login card"><h1>Not connected</h1><p>The Firebase settings (config.js) are missing.</p></div>`); return; }
  const F = window.FB;
  CLOUD.app = F.initializeApp(cfg); CLOUD.auth = F.getAuth(CLOUD.app);
  try { CLOUD.db = F.initializeFirestore(CLOUD.app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { CLOUD.db = F.initializeFirestore(CLOUD.app, {}); }
  F.onAuthStateChanged(CLOUD.auth, async user => {
    CLOUD.user = user;
    if (!user) { CLOUD.ready = false; CLOUD.unsub.forEach(u => u()); CLOUD.unsub = []; showLogin(); return; }
    bootScreen();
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
