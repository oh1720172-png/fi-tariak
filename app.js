/* في طريقك — نسخة تجريبية (MVP)
   البيانات محفوظة في المتصفح (localStorage). مفيش سيرفر في النسخة دي. */

'use strict';

// ---------- قواعد الشغل ----------
const ZONES = [
  'مدينة نصر', 'مصر الجديدة', 'التجمع الخامس', 'المعادي', 'وسط البلد', 'الزمالك',
  'المهندسين', 'الدقي', 'الهرم', 'فيصل', '6 أكتوبر', 'الشيخ زايد', 'الشروق', 'العبور'
];

// طرق التحصيل من العميل اللي شركة الشحن ممكن تفعّلها
const PAY = {
  cash: 'كاش',
  card: 'فيزا (ماكينة POS)',
  instapay: 'إنستاباي',
  wallet: 'محافظ إلكترونية',
  fawry: 'فوري',
  link: 'لينك دفع',
  valu: 'تقسيط (ValU وغيره)'
};
const PAY_HINT = {
  wallet: 'فودافون كاش، اتصالات كاش، أورانج كاش، وي باي',
  link: 'المندوب يبعت للعميل لينك يدفع منه',
  valu: 'تقسيط من خلال شركات التمويل'
};
const PREPAID = 'prepaid';
// طرق تحويل فلوس التحصيل للتاجر
const REMIT = { instapay: 'إنستاباي', bank: 'تحويل بنكي', wallet: 'محفظة إلكترونية', cash: 'كاش من الهب' };

const STATUS = {
  pending: 'مستني القبول',
  accepted: 'اتقبل',
  rejected: 'اترفض',
  cancelled: 'اتلغى',
  handed_over: 'اتسلم في الهب',
  out_for_delivery: 'خرج للتوصيل',
  delivered: 'اتسلم للعميل',
  returned: 'مرتجع'
};
const ACTION_LABEL = {
  accepted: 'اقبل الحجز',
  rejected: 'ارفض',
  out_for_delivery: 'خرجت للتوصيل',
  delivered: 'اتسلمت للعميل',
  returned: 'رجعت مرتجع'
};
const TRACK = ['pending', 'accepted', 'handed_over', 'out_for_delivery', 'delivered'];
const TRACK_LABEL = ['اتحجز', 'اتقبل', 'في الهب', 'في الطريق', 'اتسلم'];

const HOLDS_SLOT = ['pending', 'accepted', 'handed_over', 'out_for_delivery', 'delivered', 'returned'];
// الاستلام في الهب (accepted ← handed_over) بمحضر استلام، والخروج للتوزيع (handed_over ← out_for_delivery) بمحضر خروج مندوب
const CARRIER_NEXT = {
  pending: ['accepted', 'rejected'],
  out_for_delivery: ['delivered', 'returned']
};
const RECORD_TITLE = {
  receive: 'محضر استلام شحنات',
  return: 'محضر تسليم مرتجعات',
  dispatch: 'محضر تسليم طرود لمندوب التوزيع',
  settle: 'محضر تسوية عهدة مندوب'
};
const RECORD_PREFIX = { receive: 'RC', return: 'RT', dispatch: 'DS', settle: 'ST' };
const isCash = (b) => Number(b.cod) > 0 && b.payMethod === 'cash';
const isNonCash = (b) => Number(b.cod) > 0 && b.payMethod !== 'cash';

const STORE_KEY = 'fitariak_v3';
const SESSION_KEY = 'fitariak_session';

// ---------- أيقونات ----------
const IC = {
  van: '<svg viewBox="0 0 64 32" fill="none" aria-hidden="true"><path d="M60 22V12l-8-8H36v18" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M4 4h32v18H4z" fill="currentColor"/><path d="M42 6v8h14" stroke="currentColor" stroke-width="3"/><circle cx="14" cy="25" r="5" fill="#F5B700" stroke="currentColor" stroke-width="2"/><circle cx="48" cy="25" r="5" fill="#F5B700" stroke="currentColor" stroke-width="2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>',
  road: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 21 9 3M19 21 15 3"/><path d="M12 5v2M12 11v2M12 17v2"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M7 12h10"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  weight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l2 13H4z"/><circle cx="12" cy="5" r="2"/></svg>',
  ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-4v4M16 13h2"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'
};

// ---------- أدوات ----------
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const num = (n) => Number(n || 0).toLocaleString('ar-EG');
const money = (n) => `${num(n)} ج`;
const now = () => new Date();
const fmtDay = (s) => new Date(s + 'T00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtShort = (s) => new Date(s + 'T00:00').toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
const fmtTime = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); const d = new Date(); d.setHours(h, m); return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }); };
const fmtDT = (iso) => new Date(iso).toLocaleString('ar-EG', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
const fmtFull = (iso) => new Date(iso).toLocaleString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function relDay(s) {
  const diff = Math.round((new Date(s + 'T00:00') - new Date(ymd(now()) + 'T00:00')) / 864e5);
  if (diff === 0) return 'النهارده';
  if (diff === 1) return 'بكرة';
  if (diff === 2) return 'بعد بكرة';
  if (diff === -1) return 'امبارح';
  return new Date(s + 'T00:00').toLocaleDateString('ar-EG', { weekday: 'long' });
}
function timeLeft(iso) {
  const ms = new Date(iso) - now();
  if (ms <= 0) return { text: 'الحجز قفل', urgent: true };
  const h = Math.floor(ms / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  if (h >= 24) return { text: `الحجز مفتوح لحد ${fmtDT(iso)}`, urgent: false };
  if (h >= 1) return { text: `الحجز يقفل بعد ${num(h)} ساعة`, urgent: h < 3 };
  return { text: `الحجز يقفل بعد ${num(m)} دقيقة`, urgent: true };
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2800);
}
// بصمة بسيطة لمحتوى المحضر عشان أي تعديل بعد الإمضاء يبان
function fingerprint(str) {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 ^ c, 2246822507);
  }
  return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
}

const scripts = {};
function loadScript(src) {
  if (!scripts[src]) {
    scripts[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => { delete scripts[src]; rej(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  return scripts[src];
}
const LIB_SCAN = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
const LIB_QR = 'https://unpkg.com/qrcode-generator@1.4.4/qrcode.js';

// ---------- التخزين ----------
function defaultPayments(on) {
  const p = {};
  Object.keys(PAY).forEach((k) => { p[k] = { on: on.includes(k), fee: 0 }; });
  return p;
}
function seed() {
  const today = new Date();
  const d0 = ymd(today), d1 = ymd(addDays(today, 1)), d2 = ymd(addDays(today, 2));
  const cutoff = (dayStr, back = 1) => { const d = new Date(dayStr + 'T22:00'); d.setDate(d.getDate() - back); return d.toISOString(); };
  const sameDay = (dayStr) => new Date(dayStr + 'T12:00').toISOString();
  const c1 = { id: 'car_a', name: 'النجمة للشحن', phone: '01000000001', hubArea: 'القطامية', hubAddress: 'المنطقة الصناعية بالقطامية، بوابة 3', compCap: 1500,
    payments: defaultPayments(['cash', 'card', 'instapay', 'wallet']), remitDays: 3, remitVia: ['instapay', 'bank'] };
  c1.payments.card.fee = 2;
  const c2 = { id: 'car_b', name: 'سبيد لاين إكسبريس', phone: '01000000002', hubArea: 'الدقي', hubAddress: '12 شارع التحرير، الدقي', compCap: 1000,
    payments: defaultPayments(['cash', 'wallet']), remitDays: 7, remitVia: ['wallet', 'cash'] };
  const c3 = { id: 'car_c', name: 'رحلة لوجستيكس', phone: '01000000003', hubArea: 'العبور', hubAddress: 'المنطقة الصناعية الأولى، العبور', compCap: 2000,
    payments: defaultPayments(['cash', 'card', 'instapay', 'wallet', 'fawry', 'link', 'valu']), remitDays: 2, remitVia: ['instapay', 'bank', 'wallet'] };
  c3.payments.card.fee = 1.5; c3.payments.valu.fee = 3;
  const m1 = { id: 'mer_a', name: 'متجر ورد للإكسسوارات', phone: '01100000001' };
  const m2 = { id: 'mer_b', name: 'بيت الكروشيه', phone: '01100000002' };
  const mk = (id, carrierId, date, zones, slotFrom, slotTo, capacity, price, cutoffAt, maxWeight, returnFee) =>
    ({ id, carrierId, date, zones, slotFrom, slotTo, capacity, price, cutoffAt, maxWeight, returnFee, active: true, createdAt: new Date().toISOString() });
  const offers = [
    mk('off_1', c1.id, d1, ['مدينة نصر', 'مصر الجديدة', 'التجمع الخامس'], '12:00', '16:00', 15, 45, cutoff(d1), 5, 25),
    mk('off_2', c2.id, d1, ['المهندسين', 'الدقي', 'فيصل', 'الهرم'], '10:00', '18:00', 10, 40, cutoff(d1), 3, 20),
    mk('off_3', c1.id, d2, ['المعادي', 'التجمع الخامس', 'الشروق'], '14:00', '20:00', 20, 42, cutoff(d2), 5, 25),
    mk('off_4', c2.id, d0, ['6 أكتوبر', 'الشيخ زايد'], '15:00', '21:00', 8, 50, sameDay(d0), 3, 25),
    mk('off_5', c3.id, d1, ['العبور', 'الشروق', 'مصر الجديدة'], '11:00', '17:00', 12, 38, cutoff(d1), 10, 20)
  ];
  const bookings = [];
  let n = 1000;
  const addB = (offerId, merchantId, recipient, zone, status, cod, payMethod) => {
    const o = offers.find((x) => x.id === offerId);
    bookings.push({
      id: uid('bk'), code: trackingCode(), ref: `ORD-${++n}`, offerId, carrierId: o.carrierId, merchantId,
      recipient, phone: '01200000000', zone, address: 'عنوان تجريبي', cod, payMethod, weight: 1, desc: 'طلب أونلاين', price: o.price,
      status, history: [{ status, at: new Date().toISOString() }], createdAt: new Date().toISOString()
    });
  };
  addB('off_1', 'mer_b', 'سارة محمود', 'مدينة نصر', 'accepted', 350, 'cash');
  addB('off_1', 'mer_b', 'منى علي', 'التجمع الخامس', 'accepted', 520, 'instapay');
  addB('off_1', 'mer_b', 'هبة سامي', 'مصر الجديدة', 'pending', 280, 'cash');
  addB('off_2', 'mer_b', 'ريم خالد', 'الدقي', 'accepted', 410, 'wallet');
  addB('off_5', 'mer_b', 'نورا حسن', 'العبور', 'pending', 190, 'card');
  c1.couriers = [{ id: 'cr_1', name: 'سيد أحمد', phone: '01055500011', nid: '' }, { id: 'cr_2', name: 'محمود فتحي', phone: '01055500012', nid: '' }];
  c2.couriers = [{ id: 'cr_3', name: 'حسن علي', phone: '01055500021', nid: '' }];
  c3.couriers = [{ id: 'cr_4', name: 'عمرو خالد', phone: '01055500031', nid: '' }];
  addB('off_1', 'mer_b', 'دينا فؤاد', 'مدينة نصر', 'accepted', 260, 'cash');
  addB('off_1', 'mer_b', 'ياسمين عادل', 'مدينة نصر', 'pending', 410, 'wallet');
  addB('off_1', 'mer_b', 'سلمى رضا', 'مدينة نصر', 'accepted', 175, 'cash');
  addB('off_1', 'mer_b', 'نهى كمال', 'مدينة نصر', 'pending', 330, 'instapay');

  // تاريخ شغل قديم عشان يبان سكور لكل شركة شحن
  const profiles = { car_a: { n: 24, late: 2, codLate: 3, rej: 1, stars: [5, 5, 4] }, car_b: { n: 18, late: 5, codLate: 7, rej: 4, stars: [3, 3, 4] }, car_c: { n: 22, late: 1, codLate: 1, rej: 0, stars: [5, 5, 5] } };
  const names = ['أحمد', 'منى', 'كريم', 'هالة', 'عمر', 'سارة', 'يوسف', 'ليلى', 'طارق', 'نور'];
  Object.entries(profiles).forEach(([cid, pr], ci) => {
    const c = [c1, c2, c3][ci];
    for (let d = 1; d <= 3; d++) {
      const date = ymd(addDays(today, -d - 9));
      const po = mk(`past_${cid}_${d}`, cid, date, offers.find((o) => o.carrierId === cid).zones, '12:00', '18:00', 12, 40, new Date(date + 'T09:00').toISOString(), 5, 25);
      po.active = false; offers.push(po);
    }
    for (let i = 0; i < pr.n + pr.rej; i++) {
      const po = offers.find((o) => o.id === `past_${cid}_${(i % 3) + 1}`);
      const rejected = i >= pr.n;
      const late = i < pr.late, codLate = i < pr.codLate;
      const dAt = new Date(po.date + (late ? 'T11:00' : 'T15:00')); if (late) dAt.setDate(dAt.getDate() + 1);
      const cod = i % 4 === 0 ? 0 : 150 + (i * 37) % 400;
      const conf = new Date(dAt.getTime() + (codLate ? c.remitDays + 3 : Math.max(0, c.remitDays - 1)) * 864e5);
      bookings.push({
        id: uid('bk'), code: trackingCode(), ref: `OLD-${cid}-${i}`, offerId: po.id, carrierId: cid, merchantId: i % 2 ? 'mer_a' : 'mer_b',
        recipient: names[i % names.length], phone: '01200000000', zone: po.zones[i % po.zones.length], address: 'عنوان قديم', cod, payMethod: 'cash', weight: 1, desc: 'طلب قديم', price: 40,
        status: rejected ? 'rejected' : 'delivered', deliveredAt: rejected ? undefined : dAt.toISOString(),
        remitConfirmedAt: !rejected && cod > 0 && conf < now() ? conf.toISOString() : undefined,
        rating: !rejected && i % 2 === 0 ? { sla: late ? 2 : pr.stars[0], cod: codLate ? 2 : pr.stars[1], rel: pr.stars[2] } : undefined,
        history: [{ status: rejected ? 'rejected' : 'delivered', at: rejected ? po.createdAt : dAt.toISOString() }], createdAt: new Date(po.date + 'T08:00').toISOString()
      });
    }
  });
  return { settings: { commission: 5, minFee: 2 }, carriers: [c1, c2, c3], merchants: [m1, m2], offers, bookings, records: [] };
}
function migrate(db) {
  db.records = db.records || [];
  db.settings = db.settings || {};
  if (db.settings.minFee === undefined) { db.settings.minFee = 2; if (db.settings.commission === 12) db.settings.commission = 5; }
  db.carriers.forEach((c) => { c.couriers = c.couriers || []; });
  return db;
}

let DB = load();
function load() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) return migrate(JSON.parse(raw)); } catch (e) { /* ignore */ }
  const s = seed();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  return s;
}
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch (e) { toast('مش قادر أحفظ البيانات على الجهاز ده'); } }
function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
function setSession(s) { try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }

const carrier = (id) => DB.carriers.find((c) => c.id === id);
const merchant = (id) => DB.merchants.find((m) => m.id === id);
const offer = (id) => DB.offers.find((o) => o.id === id);
const booking = (id) => DB.bookings.find((b) => b.id === id);
const record = (id) => DB.records.find((r) => r.id === id);
const courierOf = (carrierId, id) => carrier(carrierId)?.couriers?.find((x) => x.id === id);

function usedSlots(offerId) { return DB.bookings.filter((b) => b.offerId === offerId && HOLDS_SLOT.includes(b.status)).length; }
function remaining(o) { return Math.max(0, o.capacity - usedSlots(o.id)); }
function isOpen(o) { return o.active && now() < new Date(o.cutoffAt) && remaining(o) > 0; }
function payMethodsOf(c) { return Object.keys(PAY).filter((k) => c?.payments?.[k]?.on); }
function payLabel(k) { return k === PREPAID ? 'مدفوع مسبقاً' : PAY[k] || k; }
// ---------- تقييم شركات الشحن ----------
// السكور من ١٠٠ = ٤٠٪ الالتزام بالمعاد + ٣٥٪ تحويل فلوس التحصيل + ٢٥٪ المصداقية في إتاحة المكان
// كل جزء = ٧٠٪ من بيانات السيستم + ٣٠٪ من تقييم التجار
const SCORE = { weights: { sla: 0.4, cod: 0.35, rel: 0.25 }, sys: 0.7, rating: 0.3, minDelivered: 10, newScore: 80 };
const SCORE_LABEL = { sla: 'الالتزام بالمعاد', cod: 'تحويل الفلوس', rel: 'مصداقية المساحات' };
const statusAt = (b, st) => (b.history || []).slice().reverse().find((h) => h.status === st)?.at;
const deliveredAt = (b) => b.deliveredAt || statusAt(b, 'delivered');
function remitDue(b) {
  const d = deliveredAt(b); const c = carrier(b.carrierId);
  return d ? new Date(new Date(d).getTime() + (Number(c?.remitDays ?? 7) * 864e5)) : null;
}
function carrierScore(cid) {
  const bs = DB.bookings.filter((b) => b.carrierId === cid);
  const delivered = bs.filter((b) => b.status === 'delivered');
  // الالتزام بالمعاد: اتسلمت في يوم التوصيل أو قبله
  const onTime = delivered.filter((b) => { const d = deliveredAt(b), o = offer(b.offerId); return d && o && ymd(new Date(d)) <= o.date; }).length;
  // الشحنات اللي يومها عدّى ولسه ما اتحدثتش بتتحسب متأخرة
  const stale = bs.filter((b) => ['handed_over', 'out_for_delivery'].includes(b.status) && (offer(b.offerId)?.date || '9') < ymd(now())).length;
  const slaSys = delivered.length + stale ? (onTime / (delivered.length + stale)) * 100 : null;
  // التحويل: الشحنات اللي معاد تحويلها جه، أو التاجر أكّد استلامها
  const codDue = delivered.filter((b) => Number(b.cod) > 0 && (b.remitConfirmedAt || (remitDue(b) && remitDue(b) < now())));
  const codOk = codDue.filter((b) => b.remitConfirmedAt && new Date(b.remitConfirmedAt) <= new Date(remitDue(b).getTime() + 12 * 36e5)).length;
  const codSys = codDue.length ? (codOk / codDue.length) * 100 : null;
  // المصداقية: الحجوزات اللي اتقبلت مقابل اللي اترفضت
  const rejected = bs.filter((b) => b.status === 'rejected').length;
  const accepted = bs.filter((b) => !['pending', 'rejected', 'cancelled'].includes(b.status)).length;
  const relSys = accepted + rejected ? (accepted / (accepted + rejected)) * 100 : null;
  // تقييم التجار (١ لـ ٥ نجوم)
  const rated = bs.filter((b) => b.rating);
  const avg = (k) => { const xs = rated.map((b) => b.rating[k]).filter(Boolean); return xs.length ? ((xs.reduce((a, x) => a + x, 0) / xs.length - 1) / 4) * 100 : null; };
  const mix = (sys, rt) => (sys == null && rt == null ? null : sys == null ? rt : rt == null ? sys : SCORE.sys * sys + SCORE.rating * rt);
  const parts = { sla: mix(slaSys, avg('sla')), cod: mix(codSys, avg('cod')), rel: mix(relSys, avg('rel')) };
  let wsum = 0, total = 0;
  Object.entries(parts).forEach(([k, v]) => { if (v != null) { total += v * SCORE.weights[k]; wsum += SCORE.weights[k]; } });
  const overall = wsum ? Math.round(total / wsum) : null;
  const isNew = delivered.length < SCORE.minDelivered || overall == null;
  const stars = rated.length ? rated.reduce((a, b) => a + (b.rating.sla + b.rating.cod + b.rating.rel) / 3, 0) / rated.length : null;
  return { overall, isNew, rank: isNew ? SCORE.newScore : overall, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v == null ? null : Math.round(v)])),
    delivered: delivered.length, stale, ratings: rated.length, stars, onTime, codDue: codDue.length, codOk, rejected, accepted };
}
function scoreTone(v) { return v == null ? '' : v >= 90 ? 'great' : v >= 75 ? 'good' : 'weak'; }
function scoreWord(v) { return v >= 90 ? 'ممتاز' : v >= 75 ? 'كويس' : 'محتاج تحسين'; }
function scoreBadge(cid, detail = true) {
  const sc = carrierScore(cid);
  if (sc.isNew) return `<div class="score new"><b>جديد</b><span>أقل من ${num(SCORE.minDelivered)} شحنات متسلّمة</span></div>`;
  return `<div class="score ${scoreTone(sc.overall)}"><b>${num(sc.overall)}</b><span>${scoreWord(sc.overall)}${sc.ratings ? `، ${num(sc.ratings)} تقييم` : ''}</span></div>
    ${detail ? `<div class="score-parts">${Object.keys(SCORE_LABEL).map((k) => sc.parts[k] == null ? '' : `<span class="${scoreTone(sc.parts[k])}">${SCORE_LABEL[k]} <b>${num(sc.parts[k])}</b></span>`).join('')}</div>` : ''}`;
}

function canBook(o, { zone, weight, cod, payMethod }) {
  if (!o.active) return 'العرض ده اتوقف';
  if (now() >= new Date(o.cutoffAt)) return 'معاد الحجز على العربية دي خلص';
  if (remaining(o) <= 0) return 'العربية اتملت';
  if (!o.zones.includes(zone)) return 'المنطقة دي مش على خط العربية';
  if (Number(weight) > Number(o.maxWeight)) return `أقصى وزن على العربية دي ${num(o.maxWeight)} كجم`;
  if (Number(cod) > 0 && !payMethodsOf(carrier(o.carrierId)).includes(payMethod)) return 'اختار طريقة تحصيل شركة الشحن دي بتقبلها';
  return null;
}
function canCancel(b) { const o = offer(b.offerId); return ['pending', 'accepted'].includes(b.status) && o && now() < new Date(o.cutoffAt); }
function setStatus(b, status) { const at = new Date().toISOString(); b.status = status; b.history.push({ status, at }); if (status === 'delivered') b.deliveredAt = at; }
function feeFor(price) { return Math.max((price * DB.settings.commission) / 100, Number(DB.settings.minFee || 0)); }
function commissionOf(b) { return b.status === 'delivered' ? feeFor(b.price) : 0; }

// ---------- التسعير المقترح ----------
// المعاملات دي مبدئية وبتتظبط بعد أول شهر شغل (سكيمة التسعير المتغير)
const PRICING = {
  surge: [{ min: 80, mult: 1.3, label: 'طلب عالي جداً' }, { min: 50, mult: 1.15, label: 'طلب عالي' }],
  minBookings: 5,
  discount: [{ hours: 1, fill: 30, mult: 0.8 }, { hours: 3, fill: 50, mult: 0.9 }]
};
const roundHalf = (x) => Math.round(x * 2) / 2;
const priceFor = (o, z) => (o.zonePrices && o.zonePrices[z] != null ? o.zonePrices[z] : o.price);
function zoneDemand(date, zone, extraSupply = 0) {
  const offers = DB.offers.filter((o) => o.active && o.date === date && o.zones.includes(zone));
  const supply = offers.reduce((a, o) => a + o.capacity / o.zones.length, 0) + extraSupply;
  const booked = DB.bookings.filter((b) => b.zone === zone && HOLDS_SLOT.includes(b.status) && offer(b.offerId)?.date === date).length;
  return { booked, supply, pct: supply ? Math.round((booked / supply) * 100) : 0 };
}
function surgeFor(date, zone, extraSupply = 0) {
  const d = zoneDemand(date, zone, extraSupply);
  if (d.booked < PRICING.minBookings) return { mult: 1, pct: d.pct, d };
  const t = PRICING.surge.find((x) => d.pct >= x.min);
  return t ? { mult: t.mult, label: t.label, pct: d.pct, d } : { mult: 1, pct: d.pct, d };
}
function discountFor(o) {
  const hrs = (new Date(o.cutoffAt) - now()) / 36e5;
  const fill = Math.round((usedSlots(o.id) / o.capacity) * 100);
  if (hrs <= 0) return null;
  const t = PRICING.discount.find((x) => hrs < x.hours && fill < x.fill);
  return t ? { mult: t.mult, hrs, fill } : null;
}
// اقتراح سعر لمنطقة على رحلة: الزيادة بتكسب الخصم
function suggestFor(o, z) {
  const sg = surgeFor(o.date, z);
  let mult = sg.mult, reason = '';
  if (mult > 1) reason = `${sg.label}: الطلب على ${z} ${num(sg.pct)}٪`;
  else {
    const dc = discountFor(o);
    if (dc) { mult = dc.mult; reason = `العربية متملية ${num(dc.fill)}٪ وفاضل ${dc.hrs < 1 ? 'أقل من ساعة' : num(Math.ceil(dc.hrs)) + ' ساعات'} على القفل`; }
    else reason = `الطلب على ${z} رجع طبيعي (${num(sg.pct)}٪)`;
  }
  const price = roundHalf(o.price * mult);
  const current = priceFor(o, z);
  if (price === current) return null;
  if (o.dismissed && o.dismissed[`${z}|${mult}`]) return null;
  return { zone: z, mult, price, current, reason, up: price > current };
}
function tripSuggestions(o) {
  if (!isOpen(o) || o.autoPricingOff) return [];
  return o.zones.map((z) => suggestFor(o, z)).filter(Boolean);
}
function trackingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'FT-';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// ---------- الراوتر ----------
const routes = [];
let AFTER = null; // بيتنفذ بعد ما الصفحة تترسم (توقيع، QR...)
function route(pattern, fn) { routes.push({ re: new RegExp('^' + pattern.replace(/:\w+/g, '([^/]+)') + '$'), fn }); }
function go(path) { if (location.hash === '#' + path) render(); else location.hash = '#' + path; }
function currentPath() { return location.hash.replace(/^#/, '') || '/'; }
function render(keepScroll) {
  const path = currentPath();
  renderChrome(path);
  AFTER = null;
  const y = window.scrollY;
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      $('#app').innerHTML = r.fn(...m.slice(1).map(decodeURIComponent)) || '';
      window.scrollTo(0, keepScroll === true ? y : 0);
      if (AFTER) { const a = AFTER; AFTER = null; a(); }
      return;
    }
  }
  $('#app').innerHTML = emptyState('الصفحة دي مش موجودة', 'ارجع للرئيسية وكمّل من هناك.', '<a class="btn" href="#/">الرئيسية</a>');
}
window.addEventListener('hashchange', () => { closeScanner(); render(); });

function renderChrome(path) {
  const s = getSession();
  let name = '';
  if (s?.role === 'carrier') name = carrier(s.id)?.name || '';
  if (s?.role === 'merchant') name = merchant(s.id)?.name || '';
  if (s?.role === 'admin') name = 'إدارة المنصة';
  $('#whoami').innerHTML = s ? `<span class="who">${esc(name)}</span><button data-act="logout">خروج</button>` : '';

  const nav = $('#bottomnav');
  let items = [];
  if (s?.role === 'carrier') {
    const pending = DB.bookings.filter((b) => b.carrierId === s.id && b.status === 'pending').length;
    const sugN = DB.offers.filter((o) => o.carrierId === s.id).reduce((a, o) => a + tripSuggestions(o).length, 0);
    items = [['/carrier', IC.road, 'رحلاتي', sugN], ['/carrier/bookings', IC.inbox, 'الحجوزات', pending], ['/carrier/hub', IC.scan, 'الهب'], ['/carrier/account', IC.user, 'حسابي']];
  } else if (s?.role === 'merchant') {
    items = [['/merchant', IC.search, 'دوّر على عربية'], ['/merchant/bookings', IC.box, 'شحناتي'], ['/merchant/records', IC.doc, 'المحاضر']];
  }
  const onApp = path !== '/' && !path.startsWith('/login') && !path.startsWith('/waybill') && !path.startsWith('/record/') && !path.startsWith('/courier/');
  if (items.length && onApp) {
    nav.innerHTML = items.map(([h, ic, l, badge]) => {
      const active = path === h || (h !== '/carrier' && h !== '/merchant' && path.startsWith(h));
      return `<a href="#${h}" class="${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''}>${ic}<span>${l}</span>${badge ? `<b class="dot">${num(badge)}</b>` : ''}</a>`;
    }).join('');
    nav.hidden = false;
    document.body.classList.remove('no-nav');
  } else {
    nav.hidden = true;
    document.body.classList.add('no-nav');
  }
}
function requireRole(role) {
  const s = getSession();
  if (!s || s.role !== role) { setTimeout(() => go('/login/' + role), 0); return null; }
  return s;
}

// ---------- مكوّنات ----------
function emptyState(title, text, action = '') {
  return `<div class="empty">${IC.van}<h3>${title}</h3><p>${text}</p>${action}</div>`;
}
function cargoBay(o) {
  const used = usedSlots(o.id);
  const cells = Math.min(o.capacity, 20);
  const filled = Math.round((used / o.capacity) * cells);
  let html = '';
  for (let i = 0; i < cells; i++) html += `<i class="${i < filled ? '' : 'free'}"></i>`;
  return `<div class="cargo" aria-label="فاضي ${remaining(o)} مكان من ${o.capacity}">
    <div class="cargo-bay">${html}</div>
    <div class="cargo-cap"><b>${num(remaining(o))}</b> مكان فاضي من ${num(o.capacity)}</div>
  </div>`;
}
function routeList(o, c) {
  const varies = o.zones.some((z) => priceFor(o, z) !== o.price);
  return `<ul class="route"><li class="hub">الهب: ${esc(c?.hubArea)}</li>${o.zones.map((z) => {
    const p = priceFor(o, z);
    return `<li>${esc(z)}${varies ? ` <span class="zp ${p > o.price ? 'up' : p < o.price ? 'down' : ''}">${money(p)}</span>` : ''}</li>`;
  }).join('')}</ul>`;
}
function payChips(c) {
  const ms = payMethodsOf(c);
  return `<div class="pay-row">${IC.wallet}<span>التحصيل:</span>${ms.map((k) => `<em>${PAY[k]}</em>`).join('')}</div>`;
}
function tripCard(o, { cta = '', footExtra = '' } = {}) {
  const c = carrier(o.carrierId);
  const tl = timeLeft(o.cutoffAt);
  return `<article class="trip">
    <div class="trip-head">
      <div class="trip-when"><b>${relDay(o.date)}، ${fmtShort(o.date)}</b><span>توصيل من ${fmtTime(o.slotFrom)} لـ ${fmtTime(o.slotTo)}</span></div>
      ${(() => { const ps = o.zones.map((z) => priceFor(o, z)); const mn = Math.min(...ps), mx = Math.max(...ps);
        return `<div class="trip-price">${mn !== mx ? '<span>من</span>' : ''}<b>${money(mn)}</b><span>للشحنة</span></div>`; })()}
    </div>
    <div class="trip-body">${routeList(o, c)}${cargoBay(o)}</div>
    <div class="trip-facts">
      <span>${IC.weight}لحد ${num(o.maxWeight)} كجم</span>
      <span>${IC.ret}مرتجع ${money(o.returnFee)}</span>
      <span>${IC.shield}تعويض لحد ${money(c?.compCap)}</span>
      <span>${IC.clock}تحويل فلوسك خلال ${num(c?.remitDays)} ${c?.remitDays === 1 ? 'يوم' : 'أيام'}</span>
    </div>
    <div class="score-row">${scoreBadge(o.carrierId)}</div>
    ${payChips(c)}
    <div class="trip-foot">
      <div><div class="carrier-name">${esc(c?.name)}</div><div class="countdown ${tl.urgent ? 'urgent' : ''}">${tl.text}</div></div>
      ${cta}
    </div>
    ${footExtra}
  </article>`;
}
function tracker(b) {
  if (['rejected', 'cancelled'].includes(b.status)) return '';
  const ended = b.status === 'returned';
  const idx = ended ? 4 : TRACK.indexOf(b.status);
  const labels = TRACK_LABEL.slice();
  if (ended) labels[4] = 'مرتجع';
  const fill = (idx / 4) * 80;
  return `<div class="track ${ended ? 'ended' : ''}" aria-label="حالة الشحنة: ${STATUS[b.status]}">
    <span class="fill" style="width:${fill}%"></span>
    ${labels.map((l, i) => `<div class="${i < idx ? 'done' : i === idx ? 'now' : ''}">${l}</div>`).join('')}
  </div>`;
}
const statusPill = (st) => `<span class="status ${st}">${STATUS[st]}</span>`;
function codLine(b) {
  return Number(b.cod) > 0 ? `تحصيل ${money(b.cod)} ${payLabel(b.payMethod)}` : 'مدفوع مسبقاً';
}

// ---------- متابعة الشحنة من غير ربط سيستم ----------
const FAIL_REASONS = { no_answer: 'العميل مش بيرد', wrong_addr: 'العنوان غلط أو ناقص', postponed: 'العميل طلب معاد تاني', refused: 'العميل رفض الاستلام', carrier: 'سبب من شركة الشحن' };
const fmtClock = (iso) => new Date(iso).toLocaleString('ar-EG', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
function addAttempt(b, reason, by) {
  b.attempts = b.attempts || [];
  b.attempts.push({ reason, at: new Date().toISOString(), by });
  if (reason === 'refused') b.refused = true;
}
function attemptsList(b) {
  if (!b.attempts?.length) return '';
  return `<ul class="attempts">${b.attempts.map((a, i) => `<li><b>محاولة ${num(i + 1)} ما نجحتش</b><span>${FAIL_REASONS[a.reason] || esc(a.reason)}، ${fmtClock(a.at)}${a.by === 'courier' ? '، سجّلها المندوب' : ''}</span></li>`).join('')}</ul>`;
}
function failForm(b, act) {
  return `<div class="fail-form"><select aria-label="سبب إن الشحنة ما اتسلمتش" data-reason-for="${b.id}">${Object.entries(FAIL_REASONS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
    <button type="button" class="btn sm danger" data-act="${act}" data-id="${b.id}">سجّل محاولة فاشلة</button></div>`;
}
function trackLink(b) {
  const c = carrier(b.carrierId);
  if (!b.carrierAwb) return '';
  const url = c?.trackUrl && /^https?:\/\//.test(c.trackUrl) ? c.trackUrl.replace('{no}', encodeURIComponent(b.carrierAwb)) : '';
  return `<div class="awb-line"><span>رقم بوليصة ${esc(c?.name)}: <b dir="ltr">${esc(b.carrierAwb)}</b></span>${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">تابع على موقع ${esc(c?.name)}</a>` : ''}</div>`;
}
const courierUrl = (r) => `${location.origin}${location.pathname}#/courier/${r.token}`;
function waLink(phone, text) {
  const p = String(phone || '').replace(/\D/g, '').replace(/^0/, '20');
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

// ---------- الماسح (كاميرا) ----------
let SCANNER = null;
async function openScanner({ title, hint, continuous = false, onCode }) {
  closeScanner();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sheet-head"><h3>${esc(title)}</h3><button class="btn sm ghost" data-act="close-scan">قفل</button></div>
    <div id="reader" class="reader"><div class="reader-msg">بنفتح الكاميرا…</div></div>
    <p class="muted small" style="margin:10px 0 6px">${esc(hint)}</p>
    <form class="manual" data-form="manual-code"><input name="code" placeholder="أو اكتب الكود هنا" dir="ltr" autocomplete="off"><button class="btn sm">تمام</button></form>
    <ul class="scan-log" aria-live="polite"></ul>
  </div>`;
  document.body.appendChild(wrap);
  SCANNER = { wrap, onCode, continuous, cam: null, last: '', lastAt: 0 };
  const me = SCANNER;
  try {
    await loadScript(LIB_SCAN);
    if (SCANNER !== me) return;
    const cam = new window.Html5Qrcode('reader', { verbose: false });
    me.cam = cam;
    await cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 160 } }, (text) => handleScan(text.trim()));
  } catch (e) {
    const r = document.getElementById('reader');
    if (r) r.innerHTML = '<div class="reader-msg">مش قادر أفتح الكاميرا. اسمح للمتصفح يستخدمها، أو اكتب الكود بإيدك تحت.</div>';
  }
}
function handleScan(text) {
  const sc = SCANNER;
  if (!sc || !text) return;
  if (text === sc.last && Date.now() - sc.lastAt < 2500) return; // نفس الكود اتقرا تاني بسرعة
  sc.last = text; sc.lastAt = Date.now();
  if (navigator.vibrate) navigator.vibrate(60);
  const msg = sc.onCode(text);
  if (sc.continuous) {
    const log = sc.wrap.querySelector('.scan-log');
    if (log) log.insertAdjacentHTML('afterbegin', `<li class="${msg?.ok ? 'ok' : 'bad'}"><b dir="ltr">${esc(text)}</b> ${esc(msg?.text || '')}</li>`);
  } else {
    closeScanner();
  }
}
function closeScanner() {
  const sc = SCANNER;
  if (!sc) return;
  SCANNER = null;
  if (sc.cam) { sc.cam.stop().catch(() => {}).finally(() => { try { sc.cam.clear(); } catch (e) { /* ignore */ } }); }
  sc.wrap.remove();
}

// ---------- لوحة الإمضاء ----------
function initSignaturePads() {
  document.querySelectorAll('canvas.sig').forEach((cv) => {
    const ratio = window.devicePixelRatio || 1;
    const rect = cv.getBoundingClientRect();
    cv.width = rect.width * ratio; cv.height = rect.height * ratio;
    const ctx = cv.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#14213D';
    let drawing = false;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => { drawing = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); cv.dataset.signed = '1'; cv.closest('.sig-box')?.classList.add('signed'); });
    const end = () => { drawing = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  });
}

// ---------- الرئيسية ----------
route('/', () => {
  const s = getSession();
  const open = DB.offers.filter(isOpen);
  const seats = open.reduce((a, o) => a + remaining(o), 0);
  const zones = new Set(open.flatMap((o) => o.zones)).size;
  const roleName = { carrier: 'شركة شحن', merchant: 'تاجر', admin: 'إدارة' };
  return `
  <section class="hero">
    <h1>فيه عربية طالعة، وفيها مكان لشحنتك</h1>
    <p>احجز مكان في عربيات شركات الشحن اللي خارجة فعلاً. من غير عقد، وبسعر الشحنة الواحدة.</p>
    <div class="hero-road" aria-hidden="true"></div>
    <div class="hero-van" aria-hidden="true">${IC.van}</div>
  </section>
  <div class="pulse-row">
    <div><b>${num(open.length)}</b><span>عربية طالعة</span></div>
    <div><b>${num(seats)}</b><span>مكان فاضي</span></div>
    <div><b>${num(zones)}</b><span>منطقة</span></div>
  </div>
  ${s ? `<a class="btn amber block" href="#/${s.role}">كمّل كـ ${roleName[s.role]}</a><h2>أو ادخل بحساب تاني</h2>` : ''}
  <div class="role-list">
    <a class="role primary" href="#/login/merchant"><span class="ic">${IC.box}</span><span><strong>عايز أشحن</strong><span>شحنة أو كام شحنة، من غير عقد شهري</span></span><span class="chev">${IC.chev}</span></a>
    <a class="role" href="#/login/carrier"><span class="ic">${IC.road}</span><span><strong>عندي عربيات</strong><span>اعرض المكان الفاضي واملا عربيتك</span></span><span class="chev">${IC.chev}</span></a>
    <a class="role" href="#/login/admin"><span class="ic">${IC.chart}</span><span><strong>إدارة المنصة</strong><span>الحجوزات والعمولات</span></span><span class="chev">${IC.chev}</span></a>
  </div>
  <p class="demo-note">نسخة تجريبية: البيانات محفوظة على الجهاز ده بس. <a href="#" data-act="reset">ابدأ من البيانات التجريبية</a></p>`;
});

route('/login/:role', (role) => {
  if (role === 'admin') {
    return `<div class="page-head"><h1>دخول الإدارة</h1><p class="lead">في النسخة التجريبية الدخول من غير باسورد.</p></div>
    <button class="btn block" data-act="login" data-role="admin">ادخل لوحة الإدارة</button>`;
  }
  const isCarrier = role === 'carrier';
  const list = isCarrier ? DB.carriers : DB.merchants;
  return `<div class="page-head"><h1>${isCarrier ? 'ادخل كشركة شحن' : 'ادخل كتاجر'}</h1><p class="lead">اختار حسابك، أو اعمل حساب جديد في أقل من دقيقة.</p></div>
  ${list.map((x) => `<div class="panel account">
      <div class="account-main"><span class="avatar">${esc(x.name.trim().charAt(0))}</span><div><h3>${esc(x.name)}</h3><span class="muted small">${esc(x.phone)}</span></div></div>
      <button class="btn sm" data-act="login" data-role="${role}" data-id="${x.id}">ادخل</button>
    </div>`).join('')}
  <h2>حساب جديد</h2>
  <form class="panel" data-form="register" data-role="${role}">
    <div class="form-grid">
      <div class="field full"><label for="r-name">${isCarrier ? 'اسم الشركة' : 'اسم المتجر'}</label><input id="r-name" name="name" required autocomplete="organization"></div>
      <div class="field full"><label for="r-phone">رقم الموبايل</label><input id="r-phone" name="phone" type="tel" inputmode="numeric" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx" dir="ltr"></div>
      ${isCarrier ? `
      <div class="field"><label for="r-hub">منطقة الهب</label><input id="r-hub" name="hubArea" required placeholder="مثلاً القطامية"></div>
      <div class="field"><label for="r-comp">أقصى تعويض للشحنة (ج)</label><input id="r-comp" name="compCap" type="number" min="0" required value="1000"><div class="hint">المبلغ اللي بتدفعه لو الشحنة ضاعت أو اتكسرت</div></div>
      <div class="field full"><label for="r-addr">عنوان الهب بالتفصيل</label><input id="r-addr" name="hubAddress" required><div class="hint">بيظهر للتاجر بعد ما تقبل حجزه بس</div></div>` : ''}
    </div>
    ${isCarrier ? '<p class="muted small" style="margin:12px 0 0">بعد ما تدخل، ظبّط طرق التحصيل والتحويل من صفحة "حسابي".</p>' : ''}
    <button class="btn block" style="margin-top:16px">اعمل الحساب وادخل</button>
  </form>`;
});

// ---------- شركة الشحن ----------
route('/carrier', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const mine = DB.offers.filter((o) => o.carrierId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const pending = DB.bookings.filter((b) => b.carrierId === s.id && b.status === 'pending').length;
  const live = mine.filter(isOpen);
  const filled = mine.reduce((a, o) => a + usedSlots(o.id), 0);
  return `<div class="page-head row-head"><div><h1>رحلاتك</h1><p class="lead">المكان اللي عرضته على عربياتك، واتملى منه قد إيه.</p></div><a class="btn amber sm" href="#/carrier/new">${IC.plus}اعرض مكان</a></div>
  ${pending ? `<div class="notice"><span>عندك ${num(pending)} ${pending === 1 ? 'حجز مستني' : 'حجوزات مستنية'} ردك</span><a class="btn sm amber" href="#/carrier/bookings">رد عليهم</a></div>` : ''}
  <div class="pulse-row"><div><b>${num(live.length)}</b><span>رحلة مفتوحة</span></div><div><b>${num(filled)}</b><span>شحنة اتحجزت</span></div></div>
  ${(() => { const n = mine.reduce((a, o) => a + tripSuggestions(o).length, 0); return n ? `<div class="notice"><span>${IC.chart} فيه ${num(n)} ${n === 1 ? 'اقتراح سعر' : 'اقتراحات أسعار'} على رحلاتك حسب الطلب</span></div>` : ''; })()}
  ${mine.length ? mine.map((o) => {
    const closed = now() >= new Date(o.cutoffAt);
    const st = !o.active ? ['stopped', 'متوقف'] : closed ? ['closed', 'الحجز قفل'] : ['open', 'مفتوح للحجز'];
    const sugg = tripSuggestions(o);
    const sugPanel = sugg.length ? `<div class="suggest">
        <div class="suggest-head">${IC.chart}<b>اقتراح تسعير</b><span>القرار ليك، والسعر الجديد بيتطبق على الحجوزات الجاية بس.</span></div>
        ${sugg.map((x) => `<div class="suggest-row ${x.up ? 'up' : 'down'}">
          <div class="sr-main"><b>${esc(x.zone)}</b><span>${esc(x.reason)}</span></div>
          <div class="sr-price"><s>${money(x.current)}</s><b>${money(x.price)}</b></div>
          <div class="sr-act"><button class="btn sm ${x.up ? 'amber' : ''}" data-act="sug-accept" data-id="${o.id}" data-zone="${esc(x.zone)}" data-price="${x.price}">وافق</button><button class="btn sm ghost" data-act="sug-reject" data-id="${o.id}" data-zone="${esc(x.zone)}" data-mult="${x.mult}">ارفض</button></div>
        </div>`).join('')}
        ${sugg.length > 1 ? `<button class="link-btn" data-act="sug-accept-all" data-id="${o.id}">وافق على الكل</button>` : ''}
      </div>` : '';
    const extra = o.active && !closed ? `${sugPanel}<div class="btn-row" style="padding:0 16px 14px;margin:0"><button class="btn sm ghost" data-act="toggle-sugg" data-id="${o.id}">${o.autoPricingOff ? 'شغّل اقتراحات الأسعار' : 'وقّف اقتراحات الأسعار'}</button><button class="btn sm danger" data-act="stop-offer" data-id="${o.id}">وقّف الحجز على الرحلة دي</button></div>` : '';
    return tripCard(o, { cta: `<span class="status ${st[0]}">${st[1]}</span>`, footExtra: extra });
  }).join('') : emptyState('لسه ما عرضتش مكان', 'اعرض المكان الفاضي في عربية طالعة، والتجار يحجزوا فيه.', '<a class="btn amber" href="#/carrier/new">اعرض مكان فاضي</a>')}`;
});

route('/carrier/new', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const tomorrow = ymd(addDays(new Date(), 1));
  const c = carrier(s.id);
  return `<div class="page-head"><h1>اعرض مكان فاضي</h1><p class="lead">التاجر بيشوف المناطق والمعاد والسعر بس. خط السير الكامل بتاعك مش بيظهر لحد.</p></div>
  ${!payMethodsOf(c).length ? '<div class="notice"><span>لسه ما حددتش طرق التحصيل اللي بتقبلها</span><a class="btn sm amber" href="#/carrier/account">ظبّطها</a></div>' : ''}
  <form class="panel" data-form="offer">
    <div class="form-section">الرحلة</div>
    <div class="form-grid">
      <div class="field"><label for="o-date">يوم التوصيل</label><input id="o-date" type="date" name="date" required value="${tomorrow}" min="${ymd(new Date())}"></div>
      <div class="field"><label for="o-cut">آخر معاد للحجز والتسليم في الهب</label><input id="o-cut" type="datetime-local" name="cutoff" required value="${ymd(new Date())}T22:00"></div>
      <div class="field"><label for="o-from">التوصيل من الساعة</label><input id="o-from" type="time" name="slotFrom" required value="12:00"></div>
      <div class="field"><label for="o-to">لحد الساعة</label><input id="o-to" type="time" name="slotTo" required value="18:00"></div>
    </div>
    <div class="form-section">المناطق اللي العربية رايحاها</div>
    <div class="chips wrap">${ZONES.map((z) => `<label class="chip"><input type="checkbox" name="zones" value="${esc(z)}"><span>${esc(z)}</span></label>`).join('')}</div>
    <div class="form-section">المكان والسعر</div>
    <div class="form-grid">
      <div class="field"><label for="o-cap">عدد الشحنات الفاضية</label>
        <div class="stepper"><button type="button" data-act="step" data-target="o-cap" data-d="1" aria-label="زوّد">+</button><input id="o-cap" type="number" name="capacity" required min="1" max="500" value="10"><button type="button" data-act="step" data-target="o-cap" data-d="-1" aria-label="قلّل">−</button></div></div>
      <div class="field"><label for="o-price">سعر الشحنة (ج)</label><input id="o-price" type="number" name="price" required min="1" value="45"></div>
      <div class="field"><label for="o-w">أقصى وزن للشحنة (كجم)</label><input id="o-w" type="number" name="maxWeight" required min="0.5" step="0.5" value="5"></div>
      <div class="field"><label for="o-ret">سعر المرتجع (ج)</label><input id="o-ret" type="number" name="returnFee" required min="0" value="25"></div>
    </div>
    <div id="price-suggest" class="suggest form-suggest" hidden></div>
    <button class="btn amber block" style="margin-top:20px">انشر الرحلة</button>
  </form>`;
});

route('/carrier/bookings', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const order = { pending: 0, accepted: 1, handed_over: 2, out_for_delivery: 3 };
  const list = DB.bookings.filter((b) => b.carrierId === s.id)
    .sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || b.createdAt.localeCompare(a.createdAt));
  return `<div class="page-head"><h1>الحجوزات</h1><p class="lead">اقبل الحجوزات الجديدة، وحدّث حالة كل شحنة وهي ماشية. استلام الشحنات في الهب بيتعمل بمحضر من صفحة "الهب".</p></div>
  ${list.length ? list.map((b) => {
    const o = offer(b.offerId);
    const next = CARRIER_NEXT[b.status] || [];
    return `<article class="shipment">
      <div class="ship-head"><div><div class="ship-code">${esc(b.code)}</div><div class="muted small">${esc(merchant(b.merchantId)?.name)}، رحلة ${o ? relDay(o.date) : ''}${b.ref ? `، أوردر <span dir="ltr">${esc(b.ref)}</span>` : ''}</div></div>${statusPill(b.status)}</div>
      <div class="ship-who"><b>${esc(b.recipient)}</b> في ${esc(b.zone)}</div>
      <div class="muted small">${esc(b.address)}</div>
      <div class="trip-facts" style="padding:8px 0 0"><span>${IC.wallet}${codLine(b)}</span><span>${IC.weight}${num(b.weight)} كجم</span><span>سعر الشحن ${money(b.price)}</span></div>
      ${tracker(b)}
      ${b.status === 'delivered' && Number(b.cod) > 0 ? `<div class="remit ${b.remitConfirmedAt ? 'ok' : remitDue(b) < now() ? 'late' : ''}"><span>${b.remitConfirmedAt ? `التاجر أكّد استلام ${money(b.cod)}` : b.remitSentAt ? `سجّلت التحويل، ومستنيين التاجر يأكد` : `حوّل ${money(b.cod)} للتاجر قبل ${fmtDT(remitDue(b).toISOString())}`}</span>${!b.remitConfirmedAt && !b.remitSentAt ? `<button class="btn sm" data-act="remit-sent" data-id="${b.id}">حوّلت الفلوس</button>` : ''}</div>` : ''}
      ${b.courierId ? `<div class="muted small" style="margin-top:6px">مع المندوب ${esc(courierOf(b.carrierId, b.courierId)?.name)}${b.status === 'out_for_delivery' && record(b.dispatchRecordId)?.token ? `، <a href="#/record/${b.dispatchRecordId}">لينك المندوب في محضر الخروج</a>` : ''}</div>` : ''}
      ${attemptsList(b)}
      ${!['pending', 'rejected', 'cancelled'].includes(b.status) ? `<form class="awb-form" data-form="awb" data-id="${b.id}"><label for="awb-${b.id}">رقم البوليصة على السيستم بتاعك</label><div><input id="awb-${b.id}" name="awb" dir="ltr" value="${esc(b.carrierAwb || '')}" placeholder="مثلاً NJ-558201"><button class="btn sm ghost">احفظ</button></div></form>` : ''}
      ${b.status === 'out_for_delivery' ? failForm(b, 'carrier-fail') : ''}
      ${b.status === 'accepted' ? `<div class="btn-row"><button class="btn sm" data-act="go-hub" data-type="receive">استلمها بمحضر في الهب</button></div>` : ''}
      ${b.status === 'handed_over' ? `<div class="btn-row"><button class="btn sm" data-act="go-hub" data-type="dispatch">طلّعها مع مندوب بمحضر خروج</button></div>` : ''}
      ${next.length ? `<div class="btn-row">${next.map((n) => `<button class="btn sm ${n === 'rejected' || n === 'returned' ? 'danger' : n === 'accepted' ? 'amber' : ''}" data-act="set-status" data-id="${b.id}" data-status="${n}">${ACTION_LABEL[n]}</button>`).join('')}</div>` : ''}
    </article>`;
  }).join('') : emptyState('مفيش حجوزات لسه', 'أول ما تاجر يحجز على رحلة من رحلاتك، هتلاقيه هنا.', '<a class="btn" href="#/carrier/new">اعرض مكان فاضي</a>')}`;
});

// ----- حساب شركة الشحن: طرق التحصيل والتحويل -----
route('/carrier/account', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const c = carrier(s.id);
  c.payments = c.payments || defaultPayments(['cash']);
  c.remitVia = c.remitVia || [];
  const sc = carrierScore(c.id);
  const scorePanel = `<section class="panel score-panel">
    <div class="sp-head"><div><h3>تقييمك عند التجار</h3><p class="muted small">التجار بيشوفوا السكور ده، والرحلات بتترتب بيه. كل ما يعلى، رحلاتك بتظهر الأول.</p></div>${scoreBadge(c.id, false)}</div>
    <div class="sp-grid">
      ${[['sla', `${num(sc.onTime)} من ${num(sc.delivered + sc.stale)} شحنة اتسلمت في يومها${sc.stale ? `، منهم ${num(sc.stale)} يومها عدّى وما اتحدثتش` : ''}`], ['cod', `${num(sc.codOk)} من ${num(sc.codDue)} تحويل وصل التاجر في معاده`], ['rel', `${num(sc.accepted)} حجز اتقبل و${num(sc.rejected)} اترفض`]].map(([k, t]) => `<div class="sp-item"><span>${SCORE_LABEL[k]} (${num(SCORE.weights[k] * 100)}٪)</span><b class="${scoreTone(sc.parts[k])}">${sc.parts[k] == null ? '—' : num(sc.parts[k])}</b><small>${t}</small></div>`).join('')}
    </div>
    <p class="muted small" style="margin:8px 0 0">${sc.stars ? `متوسط تقييم التجار ${sc.stars.toLocaleString('ar-EG', { maximumFractionDigits: 1 })} من ٥ (${num(sc.ratings)} تقييم). ` : ''}كل جزء ٧٠٪ من بيانات السيستم و٣٠٪ من تقييم التجار.</p>
  </section>`;
  return `<div class="page-head"><h1>حسابي</h1><p class="lead">بيانات شركتك، وطرق التحصيل اللي المندوب بتاعك بيقبلها، وإزاي بتحوّل الفلوس للتاجر. التاجر بيشوف ده قبل ما يحجز.</p></div>
  ${scorePanel}
  <form class="panel" data-form="account">
    <div class="form-section" style="margin-top:0">بيانات الشركة</div>
    <div class="form-grid">
      <div class="field full"><label for="a-name">اسم الشركة</label><input id="a-name" name="name" required value="${esc(c.name)}"></div>
      <div class="field"><label for="a-phone">موبايل الهب</label><input id="a-phone" name="phone" type="tel" required pattern="01[0-9]{9}" dir="ltr" value="${esc(c.phone)}"></div>
      <div class="field"><label for="a-hub">منطقة الهب</label><input id="a-hub" name="hubArea" required value="${esc(c.hubArea)}"></div>
      <div class="field full"><label for="a-addr">عنوان الهب بالتفصيل</label><input id="a-addr" name="hubAddress" required value="${esc(c.hubAddress)}"></div>
      <div class="field full"><label for="a-comp">أقصى تعويض للشحنة (ج)</label><input id="a-comp" name="compCap" type="number" min="0" required value="${c.compCap}"></div>
    </div>

    <div class="form-section">التتبع على السيستم بتاعك</div>
    <div class="form-grid">
      <div class="field full"><label for="a-track">لينك التتبع على موقعكم</label><input id="a-track" name="trackUrl" type="url" dir="ltr" placeholder="https://example.com/track?awb={no}" value="${esc(c.trackUrl || '')}">
        <div class="hint">حط <span dir="ltr">{no}</span> مكان رقم البوليصة. التاجر هيلاقي زرار يفتح الشحنة على موقعكم على طول. سيبه فاضي لو مفيش.</div></div>
    </div>

    <div class="form-section">طرق التحصيل من العميل</div>
    <p class="muted small" style="margin:-4px 0 10px">فعّل اللي المندوب يقدر يحصّل بيه، وحط رسوم لو فيه (زي عمولة الماكينة).</p>
    <div class="pay-list">
      ${Object.keys(PAY).map((k) => `<div class="pay-item ${c.payments[k]?.on ? 'on' : ''}">
        <label class="switch"><input type="checkbox" name="pay_${k}" ${c.payments[k]?.on ? 'checked' : ''} data-act="toggle-pay"><span class="knob" aria-hidden="true"></span>
          <span class="pay-text"><b>${PAY[k]}</b>${PAY_HINT[k] ? `<small>${PAY_HINT[k]}</small>` : ''}</span></label>
        <div class="fee"><label for="fee_${k}">رسوم ٪</label><input id="fee_${k}" name="fee_${k}" type="number" min="0" max="20" step="0.5" value="${c.payments[k]?.fee || 0}"></div>
      </div>`).join('')}
    </div>

    <div class="form-section">تحويل فلوس التحصيل للتاجر</div>
    <div class="form-grid">
      <div class="field full"><label for="a-remit">بتحوّل الفلوس للتاجر خلال كام يوم من التسليم؟</label><input id="a-remit" name="remitDays" type="number" min="0" max="30" required value="${c.remitDays ?? 7}"></div>
    </div>
    <div class="filter-label">بتحوّل إزاي؟</div>
    <div class="chips wrap">${Object.keys(REMIT).map((k) => `<label class="chip"><input type="checkbox" name="remitVia" value="${k}" ${c.remitVia.includes(k) ? 'checked' : ''}><span>${REMIT[k]}</span></label>`).join('')}</div>
    <button class="btn amber block" style="margin-top:20px">احفظ الحساب</button>
  </form>
  <h2>المناديب</h2>
  <p class="muted small" style="margin:-6px 0 12px">المندوب بيمضي على محضر خروج وهو طالع بالطرود، وعلى محضر تسوية لما يرجع.</p>
  ${c.couriers.length ? c.couriers.map((x) => {
    const active = DB.bookings.filter((b) => b.courierId === x.id && b.dispatchRecordId && !b.settleRecordId).length;
    return `<div class="panel account">
      <div class="account-main"><span class="avatar">${esc(x.name.trim().charAt(0))}</span><div><h3>${esc(x.name)}</h3><span class="muted small" dir="ltr">${esc(x.phone)}</span>${active ? `<span class="muted small">، معاه ${num(active)} طرد عهدة</span>` : ''}</div></div>
      ${active ? '' : `<button class="btn sm danger" data-act="del-courier" data-id="${x.id}">شيله</button>`}
    </div>`;
  }).join('') : '<p class="muted">لسه ما ضفتش مناديب.</p>'}
  <form class="panel" data-form="courier">
    <div class="form-section" style="margin-top:0">ضيف مندوب</div>
    <div class="form-grid">
      <div class="field"><label for="cr-name">الاسم بالكامل</label><input id="cr-name" name="name" required></div>
      <div class="field"><label for="cr-phone">الموبايل</label><input id="cr-phone" name="phone" type="tel" required pattern="01[0-9]{9}" dir="ltr" placeholder="01xxxxxxxxx"></div>
      <div class="field full"><label for="cr-nid">الرقم القومي</label><input id="cr-nid" name="nid" inputmode="numeric" pattern="[0-9]{14}" dir="ltr" placeholder="14 رقم"><div class="hint">بيتكتب في محضر الخروج. لو سبته فاضي، هيتطلب وقت الإمضاء.</div></div>
    </div>
    <button class="btn block" style="margin-top:14px">ضيف المندوب</button>
  </form>`;
});

// ----- الهب: الاستلام، الخروج للتوزيع، التسوية، المرتجعات -----
let PRINT_NEXT = '';
let HUB = { type: 'receive', partyId: '', selected: [], outcome: {} };
const HUB_TABS = [['receive', 'استلام من تاجر'], ['dispatch', 'خروج مندوب'], ['settle', 'تسوية مندوب'], ['return', 'مرتجعات للتاجر']];
const isCourierType = (t) => t === 'dispatch' || t === 'settle';
function hubEligible(carrierId, type, partyId) {
  return DB.bookings.filter((b) => {
    if (b.carrierId !== carrierId) return false;
    if (type === 'receive') return b.status === 'accepted' && (!partyId || b.merchantId === partyId);
    if (type === 'return') return b.status === 'returned' && !b.returnRecordId && !!b.settleRecordId === !!b.dispatchRecordId && (!partyId || b.merchantId === partyId);
    if (type === 'dispatch') return b.status === 'handed_over';
    if (type === 'settle') return b.dispatchRecordId && !b.settleRecordId && (!partyId || b.courierId === partyId);
    return false;
  });
}
function hubParties(c, type) {
  const all = hubEligible(c.id, type, '');
  if (type === 'dispatch') return all.length ? (c.couriers || []) : [];
  if (type === 'settle') return [...new Set(all.map((b) => b.courierId))].map((id) => courierOf(c.id, id)).filter(Boolean);
  return [...new Set(all.map((b) => b.merchantId))].map(merchant).filter(Boolean);
}
function hubList(carrierId) { return hubEligible(carrierId, HUB.type, HUB.type === 'dispatch' ? '' : HUB.partyId); }
function sumCod(list, fn) { return list.filter(fn).reduce((a, b) => a + Number(b.cod || 0), 0); }
function settleOutcome(b) {
  if (HUB.outcome[b.id]) return HUB.outcome[b.id];
  if (b.status === 'returned') return 'returned';
  if (b.status === 'delivered') return 'delivered';
  return b.attempts?.length ? 'returned' : 'delivered';
}

route('/carrier/hub', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const c = carrier(s.id);
  const t = HUB.type;
  const parties = hubParties(c, t);
  if (HUB.partyId && !parties.find((p) => p.id === HUB.partyId)) HUB.partyId = '';
  if (!HUB.partyId && parties.length === 1) HUB.partyId = parties[0].id;
  const list = HUB.partyId ? hubEligible(s.id, t, t === 'dispatch' ? '' : HUB.partyId) : [];
  if (t === 'settle') HUB.selected = list.map((b) => b.id);
  else HUB.selected = HUB.selected.filter((id) => list.find((b) => b.id === id));
  const sel = list.filter((b) => HUB.selected.includes(b.id));
  const records = DB.records.filter((r) => r.carrierId === s.id).slice().reverse();
  const party = isCourierType(t) ? courierOf(s.id, HUB.partyId) : merchant(HUB.partyId);

  const empty = {
    receive: ['مفيش شحنات مستنية استلام', 'لما تقبل حجز، الشحنة بتظهر هنا لحد ما تستلمها من التاجر.'],
    dispatch: c.couriers.length ? ['مفيش شحنات في الهب جاهزة للتوزيع', 'الشحنات اللي استلمتها بمحضر من التاجر بتظهر هنا عشان تطلّعها مع مندوب.'] : ['لسه ما ضفتش مناديب', 'ضيف المناديب بتوعك من صفحة "حسابي" الأول.'],
    settle: ['مفيش مناديب عليهم عهدة', 'المندوب اللي خرج بمحضر بيظهر هنا لما يرجع عشان تسوّي عهدته.'],
    return: ['مفيش مرتجعات مستنية تتسلم', 'المرتجعات اللي اتسوّت مع المندوب بتظهر هنا لحد ما تسلّمها للتاجر.']
  }[t];
  const partyLabel = isCourierType(t) ? 'المندوب' : 'التاجر';

  // أرقام الملخص
  const delivered = t === 'settle' ? sel.filter((b) => settleOutcome(b) === 'delivered') : sel;
  const cashDue = sumCod(delivered, isCash);
  const nonCash = sumCod(delivered, isNonCash);
  const returnedN = t === 'settle' ? sel.filter((b) => settleOutcome(b) === 'returned').length : 0;

  const rows = t === 'settle'
    ? `<div class="checklist">${list.map((b) => {
        const oc = settleOutcome(b);
        return `<div class="check-row on settle-row">
          <span class="check-main"><b dir="ltr">${esc(b.code)}</b><span>${esc(b.recipient)} في ${esc(b.zone)}، ${Number(b.cod) > 0 ? `${money(b.cod)} ${payLabel(b.payMethod)}` : 'مدفوع'}</span>${b.status === 'delivered' ? '<small class="ok-note">المندوب علّم إنها اتسلمت</small>' : b.attempts?.length ? `<small class="bad-note">${FAIL_REASONS[b.attempts[b.attempts.length - 1].reason]}</small>` : ''}</span>
          <span class="outcome" role="group" aria-label="نتيجة الشحنة">
            <button type="button" class="${oc === 'delivered' ? 'on' : ''}" data-act="outcome" data-id="${b.id}" data-v="delivered">اتسلمت</button>
            <button type="button" class="${oc === 'returned' ? 'on bad' : ''}" data-act="outcome" data-id="${b.id}" data-v="returned">مرتجع</button>
          </span>
        </div>`;
      }).join('')}</div>`
    : `<div class="hub-bar">
        <button class="btn amber" data-act="hub-scan">${IC.scan}اعمل سكان للشحنات</button>
        <button class="btn ghost sm" data-act="hub-all">${sel.length === list.length ? 'شيل التحديد' : 'حدد الكل'}</button>
      </div>
      <div class="checklist">${list.map((b) => `<label class="check-row ${HUB.selected.includes(b.id) ? 'on' : ''}">
        <input type="checkbox" data-act="hub-pick" value="${b.id}" ${HUB.selected.includes(b.id) ? 'checked' : ''}>
        <span class="tick">${IC.check}</span>
        <span class="check-main"><b dir="ltr">${esc(b.code)}</b><span>${esc(b.recipient)} في ${esc(b.zone)}${t === 'dispatch' ? `، ${esc(merchant(b.merchantId)?.name)}` : ''}${b.ref ? `، أوردر <span dir="ltr">${esc(b.ref)}</span>` : ''}</span></span>
        <span class="check-cod">${Number(b.cod) > 0 ? `${money(b.cod)}<small>${payLabel(b.payMethod)}</small>` : 'مدفوع'}</span>
      </label>`).join('')}</div>`;

  const tally = t === 'settle'
    ? `<div class="sum-grid">
        <div><b>${num(sel.length - returnedN)}</b><span>اتسلمت</span></div>
        <div><b>${num(returnedN)}</b><span>مرتجع</span></div>
        <div><b>${money(cashDue)}</b><span>كاش مطلوب توريده</span></div>
        <div><b>${money(nonCash)}</b><span>اتحصّل فيزا وغيره</span></div>
      </div>`
    : `<div class="sum-grid">
        <div><b>${num(sel.length)}</b><span>من ${num(list.length)} شحنة</span></div>
        <div><b>${money(cashDue)}</b><span>تحصيل كاش</span></div>
        <div><b>${money(nonCash)}</b><span>تحصيل فيزا وغيره</span></div>
        <div><b>${num(sel.filter((b) => !(Number(b.cod) > 0)).length)}</b><span>مدفوعة مسبقاً</span></div>
      </div>`;

  // مين بيسلّم ومين بيستلم في كل نوع
  const roles = {
    receive: [`المسلِّم عن ${party?.name || ''}`, `المستلِم عن ${c.name}`, 'مندوب التاجر بيسلّم، ومسؤول الهب بيستلم.'],
    return: [`المستلِم عن ${party?.name || ''}`, `المسلِّم عن ${c.name}`, 'مسؤول الهب بيسلّم المرتجعات، ومندوب التاجر بيستلم.'],
    dispatch: ['المستلِم: مندوب التوزيع', `المسلِّم: مسؤول الهب عن ${c.name}`, 'المندوب بيستلم الطرود على سبيل الأمانة، ومسؤول الهب بيسلّم.'],
    settle: ['المسلِّم: مندوب التوزيع', `المستلِم: مسؤول الهب عن ${c.name}`, 'المندوب بيورّد الكاش ويرجّع المرتجعات والماكينات، ومسؤول الهب بيستلم.']
  }[t];

  const extraFields = t === 'dispatch'
    ? `<div class="form-grid" style="margin-bottom:12px"><div class="field"><label for="x-pos">عدد ماكينات POS مع المندوب</label><input id="x-pos" name="pos" type="number" min="0" max="20" value="${sel.some(isNonCash) ? 1 : 0}" required></div></div>`
    : t === 'settle'
      ? `<div class="form-grid" style="margin-bottom:12px">
          <div class="field"><label for="x-cash">الكاش اللي المندوب ورّده فعلاً (ج)</label><input id="x-cash" name="cashIn" type="number" min="0" step="0.01" value="${cashDue}" required data-due="${cashDue}" data-act="cash-input"><div class="hint" id="x-short">المطلوب ${money(cashDue)}</div></div>
          <div class="field"><label for="x-posback">ماكينات POS اللي رجعت</label><input id="x-posback" name="posBack" type="number" min="0" max="20" value="${dispatchPos(list)}" required></div>
        </div>`
      : '';

  return `<div class="page-head"><h1>الهب</h1><p class="lead">كل حركة للشحنات في الهب بمحضر يمضي عليه الطرفين: من التاجر، للمندوب، ومن المندوب، ولحد المرتجع للتاجر.</p></div>
  <div class="segment four" role="tablist">${HUB_TABS.map(([k, l]) => `<button role="tab" aria-selected="${t === k}" class="${t === k ? 'on' : ''}" data-act="hub-type" data-type="${k}">${l}</button>`).join('')}</div>
  ${!parties.length ? emptyState(empty[0], empty[1], t === 'dispatch' && !c.couriers.length ? '<a class="btn" href="#/carrier/account">ضيف مناديب</a>' : '') : `
  <div class="filter-label">${partyLabel}</div>
  <div class="chips">${parties.map((p) => `<label class="chip"><input type="radio" name="hub-party" value="${p.id}" ${HUB.partyId === p.id ? 'checked' : ''} data-act="hub-party"><span>${esc(p.name)}</span></label>`).join('')}</div>
  ${HUB.partyId ? `${rows}${tally}
  ${sel.length ? `
  <form class="panel" data-form="record">
    ${extraFields}
    <div class="print-note">${IC.doc}<span>المحضر بيتطبع نسختين. كل طرف يكتب اسمه ورقمه القومي ويمضي ويبصم على الورق، وياخد نسخة.</span></div>
    <div class="field" style="margin-top:12px"><label for="r-notes">ملاحظات (اختياري)</label><textarea id="r-notes" name="notes" placeholder="مثلاً: كرتونة الشحنة FT-XXXX فيها خبطة من بره"></textarea></div>
    <button class="btn amber block" style="margin-top:12px">اعتمد المحضر واطبعه (${num(sel.length)} شحنة)</button>
  </form>` : ''}` : ''}`}
  <h2>المحاضر</h2>
  ${records.length ? recordList(records) : '<p class="muted">لسه ما فيش محاضر.</p>'}`;
});
function dispatchPos(list) {
  const ids = [...new Set(list.map((b) => b.dispatchRecordId).filter(Boolean))];
  return ids.reduce((a, id) => a + Number(record(id)?.extra?.pos || 0), 0);
}

function recordParty(r) {
  return isCourierType(r.type) ? (r.courierRep?.name || courierOf(r.carrierId, r.courierId)?.name) : merchant(r.merchantId)?.name;
}
function recordList(records) {
  return records.map((r) => `<a class="panel record-row" href="#/record/${r.id}">
    <span class="rec-ic ${r.type}">${IC.doc}</span>
    <span class="rec-main"><b>${RECORD_TITLE[r.type]} رقم ${num(r.no)}</b><span>${esc(recordParty(r))} و${esc(carrier(r.carrierId)?.name)}، ${fmtDT(r.createdAt)}</span></span>
    <span class="rec-count">${num(r.bookingIds.length)} شحنة</span>
  </a>`).join('');
}

// ---------- التاجر ----------
let FILTER = { zone: '', day: '', pay: '', sort: 'score' };
route('/merchant', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const days = [['', 'أي يوم'], [ymd(now()), 'النهارده'], [ymd(addDays(now(), 1)), 'بكرة'], [ymd(addDays(now(), 2)), 'بعد بكرة']];
  const offers = DB.offers.filter(isOpen)
    .filter((o) => !FILTER.zone || o.zones.includes(FILTER.zone))
    .filter((o) => !FILTER.day || o.date === FILTER.day)
    .filter((o) => !FILTER.pay || payMethodsOf(carrier(o.carrierId)).includes(FILTER.pay))
    .sort((a, b) => {
      const pa = Math.min(...a.zones.map((z) => priceFor(a, z))), pb = Math.min(...b.zones.map((z) => priceFor(b, z)));
      if (FILTER.sort === 'price') return pa - pb || a.date.localeCompare(b.date);
      if (FILTER.sort === 'date') return a.date.localeCompare(b.date) || pa - pb;
      return carrierScore(b.carrierId).rank - carrierScore(a.carrierId).rank || a.date.localeCompare(b.date) || pa - pb;
    });
  return `<div class="page-head"><h1>رايح فين؟</h1><p class="lead">اختار المنطقة واليوم، وشوف العربيات الطالعة اللي فيها مكان.</p></div>
  <form data-form="filter">
    <div class="filter-label">اليوم</div>
    <div class="chips">${days.map(([v, l]) => `<label class="chip"><input type="radio" name="day" value="${v}" ${FILTER.day === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
    <div class="filter-label">المنطقة</div>
    <div class="chips"><label class="chip"><input type="radio" name="zone" value="" ${!FILTER.zone ? 'checked' : ''}><span>كل المناطق</span></label>${ZONES.map((z) => `<label class="chip"><input type="radio" name="zone" value="${esc(z)}" ${FILTER.zone === z ? 'checked' : ''}><span>${esc(z)}</span></label>`).join('')}</div>
    <div class="filter-label">العميل هيدفع إزاي؟</div>
    <div class="chips"><label class="chip"><input type="radio" name="pay" value="" ${!FILTER.pay ? 'checked' : ''}><span>أي طريقة</span></label>${Object.keys(PAY).map((k) => `<label class="chip"><input type="radio" name="pay" value="${k}" ${FILTER.pay === k ? 'checked' : ''}><span>${PAY[k]}</span></label>`).join('')}</div>
  </form>
  <div class="list-head"><h2>${offers.length ? `${num(offers.length)} ${offers.length === 1 ? 'عربية طالعة' : 'عربيات طالعة'}` : ''}</h2>
    ${offers.length ? `<div class="sort-row" role="group" aria-label="ترتيب">${[['score', 'الأعلى تقييماً'], ['price', 'الأرخص'], ['date', 'الأقرب']].map(([k, l]) => `<button class="${FILTER.sort === k ? 'on' : ''}" data-act="sort" data-v="${k}">${l}</button>`).join('')}</div>` : ''}</div>
  ${offers.length ? offers.map((o) => tripCard(o, { cta: `<a class="btn amber sm" href="#/merchant/book/${o.id}">احجز مكان</a>` })).join('')
    : emptyState('مفيش عربيات طالعة بالاختيار ده', 'جرّب يوم تاني، أو منطقة قريبة، أو طريقة تحصيل تانية.', '<button class="btn ghost" data-act="clear-filter">شوف كل العربيات</button>')}`;
});

let BATCH = { offerId: '', count: 0 };
route('/merchant/book/:id', (id) => {
  const s = requireRole('merchant'); if (!s) return '';
  const o = offer(id);
  if (!o) return emptyState('الرحلة دي مش موجودة', 'ممكن تكون اتشالت. دوّر على عربية تانية.', '<a class="btn" href="#/merchant">دوّر على عربية</a>');
  if (BATCH.offerId !== id) BATCH = { offerId: id, count: 0 };
  if (!isOpen(o)) {
    return (BATCH.count ? `<div class="notice"><span>حجزت ${num(BATCH.count)} شحنة على الرحلة دي</span><a class="btn sm" href="#/merchant/bookings">شحناتي</a></div>` : '') +
      emptyState('الحجز على الرحلة دي قفل', 'العربية اتملت أو معاد الحجز خلص.', '<a class="btn" href="#/merchant">دوّر على عربية تانية</a>');
  }
  const c = carrier(o.carrierId);
  const methods = payMethodsOf(c);
  return `<div class="page-head"><h1>احجز مكان</h1><p class="lead">على عربية ${esc(c?.name)}، ${relDay(o.date)} ${fmtShort(o.date)}.</p></div>
  ${BATCH.count ? `<div class="notice ok"><span>${IC.check} حجزت ${num(BATCH.count)} شحنة على الرحلة دي، وفاضل ${num(remaining(o))} مكان</span><a class="btn sm" href="#/merchant/bookings">خلّصت</a></div>` : tripCard(o)}
  <form class="panel" data-form="book" data-offer="${o.id}">
    <div class="form-section" style="margin-top:0">رقم الأوردر عندك</div>
    <div class="scan-field">
      <input id="b-ref" name="ref" placeholder="اعمل سكان للباركود أو اكتبه" dir="ltr" autocomplete="off">
      <button type="button" class="btn" data-act="scan-ref">${IC.scan}سكان</button>
    </div>
    <div class="hint">اختياري. بيربط الشحنة برقم الأوردر في متجرك، وبيظهر في المحضر.</div>
    <div class="form-section">رايحة لمين؟</div>
    <div class="form-grid">
      <div class="field"><label for="b-name">اسم المستلم</label><input id="b-name" name="recipient" required autocomplete="off"></div>
      <div class="field"><label for="b-phone">موبايل المستلم</label><input id="b-phone" name="phone" type="tel" inputmode="numeric" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx" dir="ltr"></div>
    </div>
    <div class="filter-label">المنطقة</div>
    <div class="chips wrap">${o.zones.map((z, i) => `<label class="chip"><input type="radio" name="zone" value="${esc(z)}" ${i === 0 ? 'checked' : ''} required><span>${esc(z)}</span></label>`).join('')}</div>
    <div class="field" style="margin-top:12px"><label for="b-addr">العنوان بالتفصيل</label><textarea id="b-addr" name="address" required placeholder="الشارع، رقم العمارة، الدور، علامة مميزة"></textarea></div>
    <div class="form-section">الشحنة والتحصيل</div>
    <div class="form-grid">
      <div class="field"><label for="b-desc">فيها إيه؟</label><input id="b-desc" name="desc" required placeholder="مثلاً شنطة يد"></div>
      <div class="field"><label for="b-w">الوزن (كجم)</label><input id="b-w" name="weight" type="number" min="0.1" step="0.1" max="${o.maxWeight}" value="1" required><div class="hint">أقصى وزن على العربية دي ${num(o.maxWeight)} كجم</div></div>
      <div class="field full"><label for="b-cod">المبلغ اللي هيتحصّل من العميل (ج)</label><input id="b-cod" name="cod" type="number" min="0" value="0" required><div class="hint">اكتب صفر لو العميل دافع أونلاين</div></div>
    </div>
    <div class="filter-label">العميل هيدفع إزاي؟</div>
    <div class="chips wrap">${methods.map((k, i) => `<label class="chip"><input type="radio" name="payMethod" value="${k}" ${i === 0 ? 'checked' : ''}><span>${PAY[k]}${c.payments[k].fee ? ` (+${num(c.payments[k].fee)}٪)` : ''}</span></label>`).join('')}</div>
    <div class="hint">دي الطرق اللي ${esc(c?.name)} بتحصّل بيها. الرسوم بتتخصم من مبلغ التحصيل.</div>
    <div class="terms">التعاقد على الشحنة بينك وبين ${esc(c?.name)} مباشرة. فلوس التحصيل بتتحوّل لك منهم خلال ${num(c?.remitDays)} أيام عن طريق ${(c?.remitVia || []).map((k) => REMIT[k]).join(' أو ') || 'الاتفاق'}. التعويض لحد ${money(c?.compCap)} لو الشحنة ضاعت أو اتكسرت.</div>
    <div class="summary"><div><b id="sum-price">${money(priceFor(o, o.zones[0]))}</b><span>سعر الشحن، والمرتجع ${money(o.returnFee)}</span></div>
      <div class="summary-actions"><button class="btn ghost-light sm" name="next" value="more">احجز وضيف تانية</button><button class="btn amber" name="next" value="done">أكّد الحجز</button></div></div>
  </form>`;
});

route('/merchant/bookings', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const list = DB.bookings.filter((b) => b.merchantId === s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<div class="page-head"><h1>شحناتي</h1><p class="lead">كل شحنة حجزتها، ووصلت لفين.</p></div>
  ${list.length ? list.map((b) => {
    const o = offer(b.offerId), c = carrier(b.carrierId);
    const revealed = !['pending', 'rejected', 'cancelled'].includes(b.status);
    const rec = b.receiveRecordId ? record(b.receiveRecordId) : null;
    return `<article class="shipment">
      <div class="ship-head"><div><div class="ship-code">${esc(b.code)}</div><div class="muted small">${esc(c?.name)}، ${o ? `${relDay(o.date)} ${fmtShort(o.date)}` : ''}${b.ref ? `، أوردر <span dir="ltr">${esc(b.ref)}</span>` : ''}</div></div>${statusPill(b.status)}</div>
      <div class="ship-who"><b>${esc(b.recipient)}</b> في ${esc(b.zone)}، ${codLine(b)}</div>
      ${tracker(b)}
      ${b.status === 'pending' ? '<div class="muted small">مستنيين شركة الشحن توافق. عنوان الهب هيظهر لك أول ما توافق.</div>' : ''}
      ${b.status === 'accepted' ? `<div class="reveal"><b>سلّم الشحنة في: ${esc(c?.hubAddress)}</b>قبل ${o ? fmtDT(o.cutoffAt) : ''}، وتليفون الهب ${esc(c?.phone)}. هتمضي على محضر استلام هناك.</div>` : ''}
      ${attemptsList(b)}
      ${trackLink(b)}
      ${b.status === 'delivered' ? merchantAfterDelivery(b) : ''}
      <div class="btn-row">
        ${revealed ? `<a class="btn sm ghost" href="#/waybill/${b.id}">البوليصة</a>` : ''}
        ${rec ? `<a class="btn sm ghost" href="#/record/${rec.id}">محضر الاستلام</a>` : ''}
        ${canCancel(b) ? `<button class="btn sm danger" data-act="cancel" data-id="${b.id}">إلغي الحجز</button>` : ''}
      </div>
    </article>`;
  }).join('') : emptyState('لسه ما حجزتش أي شحنة', 'دوّر على عربية طالعة للمنطقة اللي عايزها واحجز فيها.', '<a class="btn amber" href="#/merchant">دوّر على عربية</a>')}`;
});

function merchantAfterDelivery(b) {
  let out = '';
  if (Number(b.cod) > 0) {
    const due = remitDue(b);
    if (b.remitConfirmedAt) out += `<div class="remit ok">${IC.check}<span>أكّدت إن فلوس التحصيل (${money(b.cod)}) وصلتك ${fmtDT(b.remitConfirmedAt)}</span></div>`;
    else {
      const late = due && due < now();
      out += `<div class="remit ${late ? 'late' : ''}"><span>${b.remitSentAt ? `شركة الشحن بتقول إنها حوّلت ${money(b.cod)} ${fmtDT(b.remitSentAt)}. ` : ''}${late ? `معاد تحويل فلوس التحصيل عدّى (كان ${fmtDT(due.toISOString())})` : `المفروض فلوس التحصيل (${money(b.cod)}) توصلك قبل ${due ? fmtDT(due.toISOString()) : ''}`}</span>
        <button class="btn sm" data-act="remit-confirm" data-id="${b.id}">وصلتني الفلوس</button></div>`;
    }
  }
  if (b.rating) {
    out += `<div class="rated">تقييمك: ${Object.keys(SCORE_LABEL).map((k) => `${SCORE_LABEL[k]} ${'★'.repeat(b.rating[k])}<span class="dim">${'★'.repeat(5 - b.rating[k])}</span>`).join('، ')}</div>`;
  } else if (!Number(b.cod) || b.remitConfirmedAt || (remitDue(b) && remitDue(b) < now())) {
    out += `<form class="rate" data-form="rate" data-id="${b.id}">
      <b>قيّم ${esc(carrier(b.carrierId)?.name)} في الشحنة دي</b>
      ${Object.keys(SCORE_LABEL).filter((k) => k !== 'cod' || Number(b.cod) > 0).map((k) => `<div class="rate-row"><span>${SCORE_LABEL[k]}</span><span class="stars" role="radiogroup" aria-label="${SCORE_LABEL[k]}">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" id="r-${b.id}-${k}-${n}" name="${k}" value="${n}" required><label for="r-${b.id}-${k}-${n}" title="${n} من ٥">★</label>`).join('')}</span></div>`).join('')}
      <button class="btn sm">ابعت التقييم</button>
    </form>`;
  } else {
    out += '<div class="muted small">هتقدر تقيّم شركة الشحن بعد ما فلوس التحصيل توصلك أو معادها يعدّي.</div>';
  }
  return out;
}

route('/merchant/records', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const records = DB.records.filter((r) => r.merchantId === s.id).slice().reverse();
  return `<div class="page-head"><h1>المحاضر</h1><p class="lead">محاضر تسليم شحناتك لشركات الشحن، واستلام المرتجعات منها. كل محضر عليه إمضاء الطرفين.</p></div>
  ${records.length ? recordList(records) : emptyState('لسه ما فيش محاضر', 'لما تسلّم شحناتك في الهب وتمضي، المحضر هيتحفظ هنا.')}`;
});

// ----- صفحة المندوب: بلينك من غير حساب -----
route('/courier/:token', (token) => {
  const r = DB.records.find((x) => x.type === 'dispatch' && x.token === token);
  if (!r) return emptyState('اللينك ده مش شغال', 'اطلب من الهب يبعتلك لينك محضر الخروج تاني.');
  const c = carrier(r.carrierId), cr = courierOf(r.carrierId, r.courierId) || r.courierRep || {};
  const list = r.bookingIds.map((id) => DB.bookings.find((b) => b.id === id)).filter(Boolean);
  const open = list.filter((b) => b.status === 'out_for_delivery');
  const done = list.filter((b) => b.status === 'delivered').length;
  const failed = list.filter((b) => b.status !== 'delivered' && (b.status === 'returned' || b.attempts?.length)).length;
  const cash = list.filter((b) => b.status === 'delivered' && isCash(b)).reduce((a, b) => a + Number(b.cod), 0);
  const card = (b) => {
    const live = b.status === 'out_for_delivery';
    const tel = String(b.phone || '').replace(/\D/g, '');
    return `<article class="shipment cr-card ${live ? '' : 'closed'}">
      <div class="ship-head"><div><div class="ship-code" dir="ltr">${esc(b.code)}</div><div class="muted small">${esc(merchant(b.merchantId)?.name)}${b.carrierAwb ? `، بوليصتكم <span dir="ltr" style="white-space:nowrap">${esc(b.carrierAwb)}</span>` : ''}</div></div>${statusPill(b.status)}</div>
      <div class="ship-who"><b>${esc(b.recipient)}</b> في ${esc(b.zone)}</div>
      <div class="muted small">${esc(b.address)}</div>
      <div class="cr-cod ${Number(b.cod) > 0 ? '' : 'paid'}">${Number(b.cod) > 0 ? `حصّل ${money(b.cod)} ${payLabel(b.payMethod)}` : 'مدفوعة، ما تحصّلش حاجة'}</div>
      ${attemptsList(b)}
      ${b.status === 'delivered' ? `<div class="ok-note">اتسلمت ${fmtClock(b.deliveredAt || statusAt(b, 'delivered'))}</div>` : ''}
      ${live ? `<div class="btn-row">${tel ? `<a class="btn sm ghost" href="tel:${tel}">كلّم العميل</a>` : ''}<button class="btn sm amber" data-act="cr-deliver" data-id="${b.id}">اتسلمت</button></div>${failForm(b, 'cr-fail')}` : ''}
    </article>`;
  };
  return `<div class="page-head"><h1>شحناتك النهارده</h1><p class="lead">${esc(cr.name || 'المندوب')}، ${esc(c?.name)}. محضر خروج <span dir="ltr">${esc(r.serial)}</span>.</p></div>
  <div class="sum-grid cr-sum"><div><b>${num(open.length)}</b><span>لسه معاك</span></div><div><b>${num(done)}</b><span>اتسلمت</span></div><div><b>${num(failed)}</b><span>ما اتسلمتش</span></div><div><b>${money(cash)}</b><span>كاش معاك</span></div></div>
  <p class="muted small">علّم على كل شحنة أول ما تخلص. لو ما اتسلمتش، اختار السبب وسجّل المحاولة، ورجّعها الهب آخر اليوم مع العهدة.</p>
  ${list.map(card).join('')}`;
});

route('/waybill/:id', (id) => {
  const b = booking(id);
  if (!b) return emptyState('البوليصة مش موجودة', 'ارجع لشحناتك واختار الشحنة تاني.', '<a class="btn" href="#/merchant/bookings">شحناتي</a>');
  const o = offer(b.offerId), c = carrier(b.carrierId), m = merchant(b.merchantId);
  AFTER = () => drawQR('wb-qr', b.code);
  return `<div class="no-print btn-row" style="margin:0 0 14px"><button class="btn" data-act="print">اطبع البوليصة</button><a class="btn ghost" href="#/merchant/bookings">رجوع</a></div>
  <div class="waybill">
    <div class="wb-head"><span class="logo-word">في طريقك</span><span>${o ? fmtDay(o.date) : ''}</span></div>
    <div class="wb-code"><div id="wb-qr" class="wb-qr" aria-label="QR كود الشحنة"></div><b>${esc(b.code)}</b>${b.ref ? `<span class="muted small">أوردر <span dir="ltr">${esc(b.ref)}</span></span>` : ''}</div>
    <div class="wb-grid">
      <div><small>شركة الشحن</small><strong>${esc(c?.name)}</strong></div>
      <div><small>الراسل</small><strong>${esc(m?.name)}</strong></div>
      <div><small>المستلم</small><strong>${esc(b.recipient)}</strong></div>
      <div><small>موبايل المستلم</small><strong dir="ltr">${esc(b.phone)}</strong></div>
      <div class="full"><small>العنوان</small><strong>${esc(b.zone)}، ${esc(b.address)}</strong></div>
      <div><small>المحتوى</small><strong>${esc(b.desc)}، ${num(b.weight)} كجم</strong></div>
      <div class="wb-cod"><small>المطلوب تحصيله</small><strong>${Number(b.cod) > 0 ? money(b.cod) : 'مدفوع مسبقاً'}</strong>${Number(b.cod) > 0 ? `<small>${payLabel(b.payMethod)}</small>` : ''}</div>
    </div>
  </div>`;
});
async function drawQR(elId, text) {
  const el = document.getElementById(elId);
  if (!el) return;
  try {
    await loadScript(LIB_QR);
    const qr = window.qrcode(0, 'M');
    qr.addData(text); qr.make();
    el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch (e) { el.innerHTML = '<span class="muted small">الـ QR محتاج نت عشان يتعمل</span>'; }
}

// ----- عرض المحضر -----
const BLANK = '<span class="blank"></span>';
route('/record/:id', (id) => {
  const r = record(id);
  if (!r) return emptyState('المحضر مش موجود', 'ارجع لقائمة المحاضر.', '<a class="btn" href="#/">الرئيسية</a>');
  const c = carrier(r.carrierId), m = merchant(r.merchantId);
  const t = r.type, courierT = isCourierType(t), paper = r.signMode === 'paper';
  const cr = courierT ? (courierOf(r.carrierId, r.courierId) || {}) : null;
  const rep = courierT ? r.courierRep : r.merchantRep;
  const hub = r.carrierRep;
  const items = r.items;
  const isDel = (x) => t !== 'settle' || x.outcome === 'delivered';
  const cashT = items.filter((x) => isDel(x) && Number(x.cod) > 0 && x.payMethod === 'cash').reduce((a, x) => a + Number(x.cod), 0);
  const nonCashT = items.filter((x) => isDel(x) && Number(x.cod) > 0 && x.payMethod !== 'cash').reduce((a, x) => a + Number(x.cod), 0);
  const prepaidN = items.filter((x) => !(Number(x.cod) > 0)).length;
  const s = getSession();
  const back = s?.role === 'carrier' ? '#/carrier/hub' : s?.role === 'admin' ? '#/admin' : '#/merchant/records';
  const valid = fingerprint(recordPayload(r)) === r.fingerprint;
  const autoPrint = PRINT_NEXT === r.id; PRINT_NEXT = '';
  AFTER = async () => { await drawQR('rec-qr', `${r.serial}|${r.fingerprint}`); if (autoPrint) setTimeout(() => window.print(), 300); };
  const ex = r.extra || {};
  const delivN = items.filter((x) => x.outcome === 'delivered').length;
  const retN = items.filter((x) => x.outcome === 'returned').length;
  const nidTxt = (n) => n ? `<span dir="ltr">${esc(n)}</span>` : '(................................)';
  const courierWho = `${esc(rep?.name || '')}، حامل بطاقة الرقم القومي رقم ${nidTxt(rep?.nid)}، بصفتي مندوب توزيع لدى شركة ${esc(c?.name)}`;
  const who = (p, org) => `${esc(p.name)}${p.nid ? ` (رقم قومي ${esc(p.nid)})` : ''}${org ? ` عن ${esc(org)}` : ''}`;

  const body = paper ? {
    receive: `أقر أنا الموقّع أدناه، بصفتي ممثلاً عن شركة ${esc(c?.name)}، بأنني استلمت من ممثل ${esc(m?.name)} الموقّع أدناه عدد (${num(items.length)}) شحنة بحالتها الظاهرية السليمة، وذلك على سبيل الأمانة، لتوصيلها إلى العملاء المبينة أسماؤهم بالبيان التالي، وتحصيل المبالغ الموضحة قرين كل منها. وتلتزم الشركة بتوصيل الشحنات، وتوريد المبالغ المحصّلة إلى التاجر خلال مدة أقصاها (${num(r.terms.remitDays)}) أيام من تاريخ التسليم للعميل، ورد ما لم يتم تسليمه من شحنات، وتعويض التاجر عن الفقد أو التلف بقيمة الشحنة وبحد أقصى (${money(r.terms.compCap)}) للشحنة الواحدة.`,
    return: `أقر أنا الموقّع أدناه، بصفتي ممثلاً عن ${esc(m?.name)}، بأنني استلمت من ممثل شركة ${esc(c?.name)} الموقّع أدناه عدد (${num(items.length)}) شحنة مرتجعة بحالتها الظاهرية الموضحة، طبقاً للبيان التالي، وبالتوقيع على هذا المحضر تبرأ ذمة الشركة من هذه الشحنات.`,
    dispatch: `أقر أنا ${courierWho}، بأنني استلمت من ممثل الشركة الموقّع أدناه عدد (${num(items.length)}) طرد بحالة سليمة خالية من أي عيب ظاهر أو نقص، وعدد (${num(ex.pos || 0)}) ماكينة دفع إلكتروني (POS)، وذلك على سبيل الأمانة، لتوصيل الطرود إلى العملاء المبينة أسماؤهم بالبيان التالي، وتحصيل المبالغ الموضحة قرين كل منها. وأتعهد بتوريد كامل المبالغ المحصّلة، ورد الطرود التي لم يتم تسليمها والماكينات، إلى الشركة في ذات يوم التوزيع أو فور مطالبتي بها. وأقر بأن امتناعي عن الرد أو التوريد عند المطالبة يعرّضني للمساءلة المدنية والجنائية، بما في ذلك المساءلة عن جريمة خيانة الأمانة المؤثمة قانوناً.`,
    settle: `أقر أنا الموقّع أدناه، بصفتي ممثلاً عن شركة ${esc(c?.name)}، بأنني استلمت من مندوب التوزيع / ${esc(rep?.name || '')}، حامل بطاقة الرقم القومي رقم ${nidTxt(rep?.nid)}، مبلغاً نقدياً قدره (${money(ex.cashIn || 0)})، وعدد (${num(retN)}) طرد مرتجع، وعدد (${num(ex.posBack || 0)}) ماكينة دفع إلكتروني، وذلك تسويةً لعهدته الثابتة بمحضر الخروج رقم (${esc((ex.dispatchSerials || []).join('، '))}). وقد أفاد المندوب بتسليم عدد (${num(delivN)}) طرد إلى العملاء.${Number(ex.cashIn) > Number(ex.cashDue) ? ` وقد ورّد المندوب مبلغاً زائداً قدره (${money(Number(ex.cashIn) - Number(ex.cashDue))}) عن المستحق.` : ''}${Number(ex.shortage) > 0 ? ` ويقر المندوب بوجود عجز في التوريد قدره (${money(ex.shortage)}) يلتزم بسداده للشركة فور المطالبة.` : ' وبذلك تُخلى عهدة المندوب من الطرود والمبالغ الواردة بهذا المحضر.'}`
  }[t] : {
    receive: `أقر أنا ${who(hub, c?.name)} بأنني استلمت من ${who(rep, m?.name)} عدد (${num(items.length)}) شحنة بحالتها الظاهرية الموضحة، وذلك على سبيل الأمانة لتوصيلها للعملاء المذكورين في البيان التالي وتحصيل المبالغ الموضحة قرين كل منها.`,
    return: `أقر أنا ${who(rep, m?.name)} بأنني استلمت من ${who(hub, c?.name)} عدد (${num(items.length)}) شحنة مرتجعة بحالتها الظاهرية الموضحة، طبقاً للبيان التالي.`,
    dispatch: `أقر أنا ${who(rep)} بأنني استلمت من ${who(hub, c?.name)} عدد (${num(items.length)}) طرد على سبيل الأمانة.`,
    settle: `أقر أنا ${who(hub, c?.name)} بأنني استلمت من مندوب التوزيع ${who(rep)} مبلغ (${money(ex.cashIn || 0)}) نقداً تسويةً لعهدته.`
  }[t];

  const summary = t === 'settle'
    ? [['تم تسليمه للعملاء', num(delivN)], ['مرتجع', num(retN)], ['النقدية المستحقة', money(cashT)], ['النقدية الموردة', money(ex.cashIn || 0)], ['العجز', money(ex.shortage || 0)], ['ماكينات مردودة', num(ex.posBack || 0)]]
    : [['عدد الطرود', num(items.length)], ['تحصيل نقدي', money(cashT)], ['تحصيل إلكتروني', money(nonCashT)], ['مدفوعة مسبقاً', num(prepaidN)], ...(t === 'dispatch' ? [['ماكينات POS', num(ex.pos || 0)]] : [])];

  const secondParty = courierT
    ? `<div><small>الطرف الثاني (مندوب التوزيع)</small><b>${esc(rep?.name || '')}</b><span>الرقم القومي: ${nidTxt(rep?.nid)}</span><span dir="ltr">${esc(cr.phone || '')}</span></div>`
    : `<div><small>الطرف الثاني (التاجر)</small><b>${esc(m?.name)}</b><span dir="ltr">${esc(m?.phone)}</span></div>`;

  // خانات التوقيع على الورق: [العنوان، الصفة، الاسم المطبوع، الرقم القومي المطبوع]
  const sideCarrier = ['ممثل شركة الشحن', `ممثل شركة ${c?.name}`, '', ''];
  const sideMerchant = ['ممثل التاجر', `ممثل ${m?.name}`, '', ''];
  const sideCourier = ['مندوب التوزيع', 'مندوب توزيع', rep?.name || '', rep?.nid || ''];
  const pair = { receive: [sideMerchant, sideCarrier], return: [sideCarrier, sideMerchant], dispatch: [sideCarrier, sideCourier], settle: [sideCourier, sideCarrier] }[t];
  const signBlock = paper
    ? `<section class="rd-paper-signs">${pair.map(([title, role, name, nid], i) => `<div class="ps">
        <h4>${i === 0 ? 'الطرف المسلِّم' : 'الطرف المستلِم'} (${esc(title)})</h4>
        <div class="ps-line"><span>الاسم:</span>${name ? `<b>${esc(name)}</b>` : BLANK}</div>
        <div class="ps-line"><span>الصفة:</span><b>${esc(role)}</b></div>
        <div class="ps-line"><span>الرقم القومي:</span>${nid ? `<b dir="ltr">${esc(nid)}</b>` : BLANK}</div>
        <div class="ps-line"><span>التوقيع:</span>${BLANK}</div>
        <div class="ps-line"><span>التاريخ:</span><b>&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;/ ٢٠&nbsp;&nbsp;&nbsp;&nbsp;</b></div>
        <div class="ps-thumb">بصمة إبهام<br>اليد اليمنى</div>
      </div>`).join('')}</section>`
    : `<section class="rd-signs">${[[rep, courierT ? 'مندوب التوزيع' : `عن ${m?.name}`], [hub, `عن ${c?.name}`]].map(([p, l]) => `<div>
        <small>${esc(l)}</small><b>${esc(p.name)}</b>${p.nid ? `<span dir="ltr">ر.ق ${esc(p.nid)}</span>` : ''}
        <div class="sign-row"><img src="${p.sig}" alt="إمضاء ${esc(p.name)}"><span class="thumb">بصمة إبهام<br>اليد اليمنى</span></div></div>`).join('')}</section>`;

  const crLink = t === 'dispatch' && r.token && s?.role === 'carrier' ? `<div class="no-print courier-share">
      <div><b>لينك المندوب</b><span>المندوب يفتحه من موبايله من غير حساب، ويعلّم على كل شحنة اتسلمت ولا لأ. التاجر بيشوف التحديث على طول.</span></div>
      <div class="btn-row"><a class="btn wa" href="${waLink(cr?.phone, `أهلاً ${cr?.name || ''}، ده لينك شحنات النهارده (${items.length} شحنة). علّم على كل شحنة أول ما تخلص: ${courierUrl(r)}`)}" target="_blank" rel="noopener">ابعته على واتساب</a><button class="btn ghost" data-act="copy-link" data-url="${esc(courierUrl(r))}">انسخ اللينك</button><a class="btn ghost" href="#/courier/${r.token}">افتحه</a></div>
    </div>` : '';
  return `<div class="no-print btn-row" style="margin:0 0 14px"><button class="btn amber" data-act="print">اطبع المحضر</button><a class="btn ghost" href="${back}">رجوع</a></div>
  ${crLink}
  ${paper ? '<p class="no-print muted small" style="margin:-4px 0 12px">اطبعه نسختين. كل طرف يكتب بياناته ويوقّع ويبصم في الخانة بتاعته، وياخد نسخة.</p>' : ''}
  <article class="record-doc">
    <header class="rd-head">
      <div><span class="logo-word">في طريقك</span><h1>${RECORD_TITLE[t]}</h1></div>
      <div class="rd-serial"><div id="rec-qr" class="rd-qr"></div><span>رقم المحضر</span><b dir="ltr">${esc(r.serial)}</b></div>
    </header>
    <p class="rd-date">إنه في يوم ${fmtFull(r.createdAt)}، وبمقر ${esc(c?.hubArea ? 'هب ' + c.hubArea : 'الشركة')}، حُرر هذا المحضر بين كل من:</p>
    <section class="rd-parties">
      <div><small>الطرف الأول (شركة الشحن)</small><b>${esc(c?.name)}</b><span>${esc(c?.hubAddress)}</span><span dir="ltr">${esc(c?.phone)}</span></div>
      ${secondParty}
    </section>
    <section class="rd-summary">${summary.map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join('')}</section>
    <h3 class="rd-sub">الإقرار</h3>
    <p class="rd-body">${body}</p>
    <h3 class="rd-sub">بيان الطرود</h3>
    <div class="table-wrap rd-table"><table>
      <thead><tr><th>م</th><th>رقم البوليصة</th><th>رقم الطلب</th><th>المرسل إليه</th><th>منطقة التسليم</th><th>طريقة الدفع</th><th>مبلغ التحصيل</th>${t === 'settle' ? '<th>النتيجة</th>' : ''}</tr></thead>
      <tbody>${items.map((x, i) => `<tr><td class="num">${num(i + 1)}</td><td dir="ltr" style="text-align:right">${esc(x.code)}</td><td dir="ltr" style="text-align:right">${esc(x.ref || '—')}</td><td>${esc(x.recipient)}</td><td>${esc(x.zone)}</td><td>${Number(x.cod) > 0 ? payLabel(x.payMethod) : 'مدفوعة'}</td><td class="num">${Number(x.cod) > 0 ? money(x.cod) : '—'}</td>${t === 'settle' ? `<td>${x.outcome === 'delivered' ? 'تم التسليم' : 'مرتجع'}</td>` : ''}</tr>`).join('')}</tbody>
      <tfoot>
        <tr><td colspan="6">إجمالي التحصيل النقدي</td><td class="num">${money(cashT)}</td>${t === 'settle' ? '<td></td>' : ''}</tr>
        <tr><td colspan="6">إجمالي التحصيل الإلكتروني</td><td class="num">${money(nonCashT)}</td>${t === 'settle' ? '<td></td>' : ''}</tr>
        <tr class="grand"><td colspan="6">الإجمالي الكلي (${num(items.length)} طرد)</td><td class="num">${money(cashT + nonCashT)}</td>${t === 'settle' ? '<td></td>' : ''}</tr>
      </tfoot>
    </table></div>
    <div class="rd-notes"><b>ملاحظات:</b> ${r.notes ? esc(r.notes) : (paper ? `${BLANK}${BLANK}` : 'لا توجد.')}</div>
    ${paper ? '<p class="rd-body rd-close">ويقر الطرفان الموقّعان أدناه بصحة كافة البيانات الواردة بهذا المحضر، وبمطابقة الطرود والمبالغ المذكورة به لما تم تسليمه واستلامه فعلياً. وقد حُرر هذا المحضر من نسختين، بيد كل طرف نسخة للعمل بموجبها عند اللزوم.</p>' : ''}
    ${signBlock}
    <footer class="rd-foot">
      <span>رقم التحقق: <b dir="ltr">${esc(r.fingerprint)}</b> <span class="no-print">${valid ? '<em class="ok">البيانات ما اتعدلتش بعد الاعتماد</em>' : '<em class="bad">البيانات اتغيّرت بعد الاعتماد</em>'}</span></span>
      <span>صادر إلكترونياً من منصة في طريقك، والمنصة وسيط وليست طرفاً في هذا المحضر.</span>
    </footer>
  </article>`;
});
function recordPayload(r) {
  if (r.signMode === 'paper') {
    return JSON.stringify(['paper', r.serial, r.type, r.carrierId, r.merchantId, r.courierId || '', r.createdAt, r.items, r.terms, r.notes, r.extra || {}, r.courierRep || null]);
  }
  const rep = r.merchantRep || r.courierRep;
  const base = [r.serial, r.type, r.carrierId, r.merchantId, r.createdAt, r.items, r.terms, r.notes,
    rep.name, rep.nid, rep.sig.length, r.carrierRep.name, r.carrierRep.nid, r.carrierRep.sig.length];
  if (r.courierId || r.extra) base.push(r.courierId || '', r.extra || {});
  return JSON.stringify(base);
}

// ---------- الإدارة ----------
route('/admin', () => {
  const s = requireRole('admin'); if (!s) return '';
  const bs = DB.bookings;
  const delivered = bs.filter((b) => b.status === 'delivered');
  const totalComm = delivered.reduce((a, b) => a + commissionOf(b), 0);
  const offered = DB.offers.reduce((a, o) => a + o.capacity, 0);
  const booked = bs.filter((b) => HOLDS_SLOT.includes(b.status)).length;
  const fill = offered ? Math.round((booked / offered) * 100) : 0;
  const closedOut = bs.filter((b) => ['delivered', 'returned'].includes(b.status)).length;
  const success = closedOut ? Math.round((delivered.length / closedOut) * 100) : 0;
  const byCarrier = DB.carriers.map((c) => {
    const mine = bs.filter((b) => b.carrierId === c.id);
    const del = mine.filter((b) => b.status === 'delivered');
    return { c, total: mine.length, del: del.length, gmv: del.reduce((a, b) => a + b.price, 0), comm: del.reduce((a, b) => a + commissionOf(b), 0) };
  });
  return `<div class="page-head"><h1>لوحة الإدارة</h1><p class="lead">المنصة ماشية إزاي، والعمولة المستحقة على كل شركة شحن.</p></div>
  <div class="kpis">
    <div class="kpi money"><b>${money(totalComm)}</b><span>العمولة المستحقة</span></div>
    <div class="kpi"><b>${num(bs.length)}</b><span>حجز</span></div>
    <div class="kpi"><b>${num(fill)}٪</b><span>من المكان المعروض اتحجز</span></div>
    <div class="kpi"><b>${closedOut ? num(success) + '٪' : '—'}</b><span>تسليم ناجح</span></div>
  </div>
  <form class="panel inline-form" data-form="settings" style="margin-top:12px">
    <div class="field"><label for="a-comm">العمولة على الشحنة المتسلّمة ٪</label><input id="a-comm" name="commission" type="number" min="0" max="50" step="0.5" value="${DB.settings.commission}"></div>
    <div class="field"><label for="a-min">بحد أدنى (ج)</label><input id="a-min" name="minFee" type="number" min="0" step="0.5" value="${DB.settings.minFee}"></div>
    <button class="btn">احفظ النسبة</button>
  </form>
  <h2>حسب شركة الشحن</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>شركة الشحن</th><th>حجوزات</th><th>اتسلمت</th><th>قيمة الشحن</th><th>العمولة</th><th>التقييم</th></tr></thead>
    <tbody>${byCarrier.map((r) => `<tr><td>${esc(r.c.name)}</td><td class="num">${num(r.total)}</td><td class="num">${num(r.del)}</td><td class="num">${money(r.gmv)}</td><td class="num">${money(r.comm)}</td><td>${(() => { const sc = carrierScore(r.c.id); return sc.isNew ? 'جديد' : `<b class="${scoreTone(sc.overall)}">${num(sc.overall)}</b>`; })()}</td></tr>`).join('')}</tbody>
  </table></div>
  <h2>المحاضر</h2>
  ${DB.records.length ? recordList(DB.records.slice().reverse()) : '<p class="muted">لسه ما فيش محاضر.</p>'}
  <h2>آخر الحجوزات</h2>
  ${bs.length ? `<div class="table-wrap"><table>
    <thead><tr><th>الكود</th><th>التاجر</th><th>شركة الشحن</th><th>الحالة</th><th>السعر</th></tr></thead>
    <tbody>${bs.slice().reverse().map((b) => `<tr><td dir="ltr" style="text-align:right">${esc(b.code)}</td><td>${esc(merchant(b.merchantId)?.name)}</td><td>${esc(carrier(b.carrierId)?.name)}</td><td>${statusPill(b.status)}</td><td class="num">${money(b.price)}</td></tr>`).join('')}</tbody>
  </table></div>` : emptyState('مفيش حجوزات لسه', 'أول حجز على المنصة هيظهر هنا.')}`;
});

// ---------- الأحداث ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const s = getSession();
  if (act === 'logout') { setSession(null); go('/'); return; }
  if (act === 'login') { setSession({ role: el.dataset.role, id: el.dataset.id || 'admin' }); HUB = { type: 'receive', merchantId: '', selected: [] }; go('/' + el.dataset.role); return; }
  if (act === 'reset') { e.preventDefault(); DB = seed(); save(); setSession(null); FILTER = { zone: '', day: '', pay: '', sort: 'score' }; toast('رجعنا للبيانات التجريبية'); go('/'); return; }
  if (act === 'clear-filter') { FILTER = { zone: '', day: '', pay: '', sort: FILTER.sort }; render(); return; }
  if (act === 'sort') { FILTER.sort = el.dataset.v; render(true); return; }
  if (act === 'close-scan') { closeScanner(); return; }
  if (act === 'step') {
    const inp = document.getElementById(el.dataset.target);
    inp.value = Math.max(Number(inp.min || 0), Math.min(Number(inp.max || 9999), Number(inp.value || 0) + Number(el.dataset.d)));
    updateOfferSuggest();
    return;
  }
  if (act === 'sug-accept' || act === 'sug-accept-all' || act === 'sug-reject') {
    const o = offer(el.dataset.id);
    if (!o || s?.role !== 'carrier' || o.carrierId !== s.id) return;
    o.zonePrices = o.zonePrices || {}; o.dismissed = o.dismissed || {}; o.priceLog = o.priceLog || [];
    const apply = (z, price) => { o.zonePrices[z] = price; o.priceLog.push({ zone: z, price, at: new Date().toISOString() }); };
    if (act === 'sug-accept') { apply(el.dataset.zone, Number(el.dataset.price)); toast(`سعر ${el.dataset.zone} بقى ${money(el.dataset.price)}`); }
    else if (act === 'sug-accept-all') { tripSuggestions(o).forEach((x) => apply(x.zone, x.price)); toast('الأسعار المقترحة اتطبقت'); }
    else { o.dismissed[`${el.dataset.zone}|${el.dataset.mult}`] = true; toast('رفضت الاقتراح، والسعر زي ما هو'); }
    save(); render(true);
    return;
  }
  if (act === 'remit-confirm') {
    const b = booking(el.dataset.id);
    if (b && s?.role === 'merchant' && b.merchantId === s.id) { b.remitConfirmedAt = new Date().toISOString(); save(); toast('اتسجل إن الفلوس وصلتك'); render(true); }
    return;
  }
  if (act === 'remit-sent') {
    const b = booking(el.dataset.id);
    if (b && s?.role === 'carrier' && b.carrierId === s.id) { b.remitSentAt = new Date().toISOString(); save(); toast('اتسجل التحويل، ومستنيين التاجر يأكد'); render(true); }
    return;
  }
  if (act === 'toggle-sugg') {
    const o = offer(el.dataset.id);
    if (o && s?.role === 'carrier' && o.carrierId === s.id) { o.autoPricingOff = !o.autoPricingOff; save(); toast(o.autoPricingOff ? 'وقفنا اقتراحات الأسعار على الرحلة دي' : 'اقتراحات الأسعار رجعت'); render(true); }
    return;
  }
  if (act === 'stop-offer') {
    const o = offer(el.dataset.id);
    if (o && s?.role === 'carrier' && o.carrierId === s.id) { o.active = false; save(); toast('وقفنا الحجز على الرحلة'); render(true); }
    return;
  }
  if (act === 'set-status') {
    const b = booking(el.dataset.id), st = el.dataset.status;
    if (!b || !s || s.role !== 'carrier' || b.carrierId !== s.id) return;
    if (!(CARRIER_NEXT[b.status] || []).includes(st)) { toast('الخطوة دي مش مسموحة دلوقتي'); return; }
    setStatus(b, st); save();
    toast(`${b.code}: ${STATUS[st]}`);
    render(true);
    return;
  }
  if (act === 'cancel') {
    const b = booking(el.dataset.id);
    if (b && s?.role === 'merchant' && b.merchantId === s.id && canCancel(b)) { setStatus(b, 'cancelled'); save(); toast('الحجز اتلغى'); render(true); }
    else toast('مينفعش تلغي بعد معاد الحجز');
    return;
  }
  if (act === 'print') { window.print(); return; }
  if (act === 'copy-link') { navigator.clipboard?.writeText(el.dataset.url).then(() => toast('اللينك اتنسخ'), () => toast(el.dataset.url)); return; }
  if (act === 'cr-deliver' || act === 'cr-fail' || act === 'carrier-fail') {
    const b = DB.bookings.find((x) => x.id === el.dataset.id);
    if (!b || b.status !== 'out_for_delivery') { toast('الشحنة دي اتقفلت خلاص'); render(true); return; }
    if (act === 'carrier-fail' && (!s || s.role !== 'carrier' || s.id !== b.carrierId)) return;
    if (act === 'cr-deliver') { setStatus(b, 'delivered'); b.deliveredBy = 'courier'; toast(`${b.recipient}: اتسلمت`); }
    else {
      const reason = document.querySelector(`[data-reason-for="${b.id}"]`)?.value || 'no_answer';
      addAttempt(b, reason, act === 'cr-fail' ? 'courier' : 'carrier');
      toast('المحاولة اتسجلت');
    }
    save(); render(true); return;
  }
  if (act === 'toggle-pay') { el.closest('.pay-item')?.classList.toggle('on', el.checked); return; }

  // سكان رقم الأوردر في الحجز
  if (act === 'scan-ref') {
    openScanner({
      title: 'سكان رقم الأوردر', hint: 'وجّه الكاميرا على الباركود أو الـ QR اللي على الأوردر.',
      onCode: (text) => { const inp = $('#b-ref'); if (inp) { inp.value = text; $('#b-name')?.focus(); toast('رقم الأوردر اتسجل'); } return { ok: true }; }
    });
    return;
  }
  // الهب
  if (act === 'go-hub') { HUB = { type: el.dataset.type, partyId: '', selected: [], outcome: {} }; go('/carrier/hub'); return; }
  if (act === 'hub-type') { HUB = { type: el.dataset.type, partyId: '', selected: [], outcome: {} }; render(true); return; }
  if (act === 'hub-party') { HUB.partyId = el.value; HUB.selected = []; HUB.outcome = {}; render(true); return; }
  if (act === 'outcome') { HUB.outcome[el.dataset.id] = el.dataset.v; render(true); return; }
  if (act === 'hub-pick') {
    HUB.selected = el.checked ? [...new Set([...HUB.selected, el.value])] : HUB.selected.filter((x) => x !== el.value);
    render(true); return;
  }
  if (act === 'hub-all') {
    const list = hubList(s.id);
    HUB.selected = HUB.selected.length === list.length ? [] : list.map((b) => b.id);
    render(true); return;
  }
  if (act === 'hub-scan') {
    const titles = { receive: 'سكان الشحنات اللي بتستلمها من التاجر', dispatch: 'سكان الطرود اللي خارجة مع المندوب', return: 'سكان المرتجعات اللي بتسلّمها للتاجر' };
    openScanner({
      title: titles[HUB.type] || 'سكان',
      hint: HUB.type === 'receive' ? 'اعمل سكان للـ QR اللي على بوليصتنا، وبعده على طول سكان لبوليصة السيستم بتاعك عشان الرقمين يترابطوا. الكاميرا هتفضل مفتوحة لحد ما تقفلها.' : 'اعمل سكان للـ QR اللي على البوليصة، أو باركود الأوردر بتاع التاجر. الكاميرا هتفضل مفتوحة لحد ما تقفلها.',
      continuous: true,
      onCode: (text) => {
        const list = hubList(s.id);
        const b = list.find((x) => x.code === text || (x.ref && x.ref === text));
        if (!b && HUB.type === 'receive' && HUB.lastId && !DB.bookings.find((x) => x.code === text)) {
          const last = DB.bookings.find((x) => x.id === HUB.lastId);
          if (last && !last.carrierAwb) { last.carrierAwb = text; HUB.lastId = ''; save(); render(true); return { ok: true, text: `رقم بوليصتكم اتربط بشحنة ${last.recipient}` }; }
        }
        if (b) HUB.lastId = b.id;
        if (!b) {
          const other = DB.bookings.find((x) => x.carrierId === s.id && (x.code === text || (x.ref && x.ref === text)));
          return { ok: false, text: other ? `مش في القائمة دي، حالتها: ${STATUS[other.status]}` : 'مش لاقي شحنة بالكود ده' };
        }
        if (HUB.selected.includes(b.id)) return { ok: true, text: 'متحددة قبل كده' };
        HUB.selected.push(b.id);
        render(true);
        return { ok: true, text: `${b.recipient}، اتحددت` };
      }
    });
    return;
  }
  if (act === 'del-courier') {
    const c = carrier(s.id);
    c.couriers = c.couriers.filter((x) => x.id !== el.dataset.id);
    save(); toast('المندوب اتشال'); render(true);
    return;
  }
  if (act === 'clear-sig') {
    const cv = document.getElementById(el.dataset.for);
    if (cv) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv.dataset.signed = ''; cv.closest('.sig-box')?.classList.remove('signed'); }
  }
});

function updateOfferSuggest() {
  const f = document.querySelector('form[data-form="offer"]');
  const box = document.getElementById('price-suggest');
  if (!f || !box) return;
  const fd = new FormData(f);
  const zones = fd.getAll('zones'), date = fd.get('date'), base = Number(fd.get('price') || 0), cap = Number(fd.get('capacity') || 0);
  if (!zones.length || !date || !base) { box.hidden = true; return; }
  const extra = cap / zones.length;
  const rows = zones.map((z) => ({ z, sg: surgeFor(date, z, extra) }));
  const hot = rows.filter((r) => r.sg.mult !== 1);
  const keep = box.querySelector('input[name=useSuggest]');
  const checked = keep ? keep.checked : true;
  box.hidden = false;
  box.innerHTML = `<div class="suggest-head">${IC.chart}<b>الطلب على المناطق دي يوم ${relDay(date)}</b><span>${hot.length ? 'فيه مناطق عليها طلب عالي، ودي أسعار مقترحة ليها.' : 'الطلب طبيعي، السعر اللي حاطه مناسب.'}</span></div>
    ${rows.map(({ z, sg }) => `<div class="suggest-row ${sg.mult > 1 ? 'up' : ''}">
      <div class="sr-main"><b>${esc(z)}</b><span>الطلب ${num(sg.pct)}٪ (${num(sg.d.booked)} حجز)${sg.mult > 1 ? `، ${sg.label}` : ''}</span></div>
      <div class="sr-price">${sg.mult > 1 ? `<s>${money(base)}</s><b>${money(roundHalf(base * sg.mult))}</b>` : `<b>${money(base)}</b>`}</div>
    </div>`).join('')}
    ${hot.length ? `<label class="check-inline"><input type="checkbox" name="useSuggest" ${checked ? 'checked' : ''}> طبّق الأسعار المقترحة على المناطق اللي عليها طلب</label>` : ''}`;
}

document.addEventListener('input', (e) => {
  if (e.target.closest('form[data-form="offer"]') && e.target.name !== 'useSuggest') updateOfferSuggest();
  if (e.target.dataset?.act !== 'cash-input') return;
  const due = Number(e.target.dataset.due || 0), got = Number(e.target.value || 0);
  const h = document.getElementById('x-short');
  if (h) { const d = due - got; h.textContent = d > 0 ? `المطلوب ${money(due)}، فيه عجز ${money(d)}` : d < 0 ? `المطلوب ${money(due)}، فيه زيادة ${money(-d)}` : `المطلوب ${money(due)}، مظبوط`; h.style.color = d > 0 ? 'var(--stop)' : ''; }
});

document.addEventListener('change', (e) => {
  if (e.target.closest('form[data-form="offer"]') && e.target.name !== 'useSuggest') updateOfferSuggest();
  const bf = e.target.closest('form[data-form="book"]');
  if (bf && e.target.name === 'zone') {
    const o = offer(bf.dataset.offer); const el = document.getElementById('sum-price');
    if (o && el) el.textContent = money(priceFor(o, e.target.value));
    return;
  }
  const f = e.target.closest('form[data-form="filter"]');
  if (!f) return;
  const fd = new FormData(f);
  FILTER = { zone: fd.get('zone') || '', day: fd.get('day') || '', pay: fd.get('pay') || '', sort: FILTER.sort };
  render(true);
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form;
  const v = Object.fromEntries(new FormData(f).entries());
  const s = getSession();

  if (kind === 'awb') {
    const b = DB.bookings.find((x) => x.id === f.dataset.id);
    if (!b || !s || s.id !== b.carrierId) return;
    b.carrierAwb = (v.awb || '').trim(); save();
    toast(b.carrierAwb ? 'رقم البوليصة اتربط' : 'رقم البوليصة اتشال'); render(true); return;
  }
  if (kind === 'manual-code') { const code = (v.code || '').trim(); if (code) { f.reset(); handleScan(code); } return; }

  if (kind === 'register') {
    const role = f.dataset.role;
    if (role === 'carrier') {
      const c = { id: uid('car'), name: v.name.trim(), phone: v.phone.trim(), hubArea: v.hubArea.trim(), hubAddress: v.hubAddress.trim(), compCap: Number(v.compCap),
        payments: defaultPayments(['cash']), remitDays: 7, remitVia: ['instapay'] };
      DB.carriers.push(c); save(); setSession({ role, id: c.id }); go('/carrier/account');
      toast('الحساب اتعمل. ظبّط طرق التحصيل');
    } else {
      const m = { id: uid('mer'), name: v.name.trim(), phone: v.phone.trim() };
      DB.merchants.push(m); save(); setSession({ role, id: m.id }); go('/merchant');
      toast('الحساب اتعمل');
    }
    return;
  }

  if (kind === 'account') {
    const c = carrier(s.id);
    const fd = new FormData(f);
    const payments = {};
    Object.keys(PAY).forEach((k) => { payments[k] = { on: fd.get('pay_' + k) === 'on', fee: Math.max(0, Number(fd.get('fee_' + k) || 0)) }; });
    if (!Object.values(payments).some((p) => p.on)) { toast('فعّل طريقة تحصيل واحدة على الأقل'); return; }
    const remitVia = fd.getAll('remitVia');
    if (!remitVia.length) { toast('اختار طريقة واحدة على الأقل لتحويل الفلوس للتاجر'); return; }
    Object.assign(c, { name: v.name.trim(), phone: v.phone.trim(), hubArea: v.hubArea.trim(), hubAddress: v.hubAddress.trim(),
      compCap: Number(v.compCap), payments, remitDays: Number(v.remitDays), remitVia, trackUrl: (v.trackUrl || '').trim() });
    save(); toast('الحساب اتحفظ'); render(true);
    return;
  }

  if (kind === 'offer') {
    const zones = new FormData(f).getAll('zones');
    if (!zones.length) { toast('اختار منطقة واحدة على الأقل'); return; }
    if (v.slotTo <= v.slotFrom) { toast('معاد نهاية التوصيل لازم يكون بعد البداية'); return; }
    const cutoffAt = new Date(v.cutoff);
    if (cutoffAt <= now()) { toast('آخر معاد للحجز لازم يكون لسه ما جاش'); return; }
    if (cutoffAt > new Date(v.date + 'T' + v.slotFrom)) { toast('آخر معاد للحجز لازم يكون قبل بداية التوصيل'); return; }
    const zonePrices = {};
    if (v.useSuggest === 'on') {
      const extra = Number(v.capacity) / zones.length;
      zones.forEach((z) => { const sg = surgeFor(v.date, z, extra); if (sg.mult !== 1) zonePrices[z] = roundHalf(Number(v.price) * sg.mult); });
    }
    DB.offers.push({
      zonePrices,
      id: uid('off'), carrierId: s.id, date: v.date, zones, slotFrom: v.slotFrom, slotTo: v.slotTo,
      capacity: Number(v.capacity), price: Number(v.price), cutoffAt: cutoffAt.toISOString(),
      maxWeight: Number(v.maxWeight), returnFee: Number(v.returnFee), active: true, createdAt: new Date().toISOString()
    });
    save(); toast('الرحلة اتنشرت'); go('/carrier');
    return;
  }

  if (kind === 'book') {
    const o = offer(f.dataset.offer);
    if (!o) { toast('الرحلة دي مش موجودة'); return; }
    const cod = Number(v.cod);
    const payMethod = cod > 0 ? v.payMethod : PREPAID;
    const err = canBook(o, { zone: v.zone, weight: v.weight, cod, payMethod });
    if (err) { toast(err); return; }
    const ref = (v.ref || '').trim();
    if (ref) {
      const dup = DB.bookings.find((b) => b.merchantId === s.id && b.ref === ref && !['cancelled', 'rejected'].includes(b.status));
      if (dup) { toast(`رقم الأوردر ده متسجل قبل كده على الشحنة ${dup.code}`); return; }
    }
    DB.bookings.push({
      id: uid('bk'), code: trackingCode(), ref, offerId: o.id, carrierId: o.carrierId, merchantId: s.id,
      recipient: v.recipient.trim(), phone: v.phone.trim(), zone: v.zone, address: v.address.trim(),
      cod, payMethod, weight: Number(v.weight), desc: v.desc.trim(), price: priceFor(o, v.zone), basePrice: o.price,
      demandAtBooking: zoneDemand(o.date, v.zone).pct,
      status: 'pending', history: [{ status: 'pending', at: new Date().toISOString() }], createdAt: new Date().toISOString()
    });
    save();
    BATCH = { offerId: o.id, count: (BATCH.offerId === o.id ? BATCH.count : 0) + 1 };
    const more = e.submitter?.value === 'more';
    if (more && isOpen(o)) {
      toast('الشحنة اتحجزت. ضيف اللي بعدها');
      render();
      setTimeout(() => $('#b-ref')?.focus(), 50);
    } else {
      toast(BATCH.count > 1 ? `حجزت ${num(BATCH.count)} شحنات، ومستنيين موافقة شركة الشحن` : 'الحجز اتأكد، ومستني موافقة شركة الشحن');
      BATCH = { offerId: '', count: 0 };
      go('/merchant/bookings');
    }
    return;
  }

  if (kind === 'record') {
    const t = HUB.type;
    const list = hubList(s.id).filter((b) => HUB.selected.includes(b.id));
    if (!list.length) { toast('حدد شحنة واحدة على الأقل'); return; }
    const c = carrier(s.id);
    const no = DB.records.filter((r) => r.carrierId === s.id).length + 1;
    const createdAt = new Date().toISOString();
    const items = list.map((b) => ({ code: b.code, ref: b.ref || '', recipient: b.recipient, zone: b.zone, cod: b.cod, payMethod: b.payMethod,
      ...(t === 'settle' ? { outcome: settleOutcome(b) } : {}) }));
    const r = {
      id: uid('rec'), no, serial: `${RECORD_PREFIX[t]}-${createdAt.slice(0, 10).replace(/-/g, '')}-${String(no).padStart(4, '0')}-${c.id.replace(/[^a-z0-9]/gi, '').slice(-3).toUpperCase()}`,
      type: t, carrierId: s.id, merchantId: isCourierType(t) ? '' : HUB.partyId, bookingIds: list.map((b) => b.id), createdAt,
      items, terms: { remitDays: c.remitDays, compCap: c.compCap }, notes: (v.notes || '').trim(), signMode: 'paper'
    };
    if (isCourierType(t)) {
      const crp = courierOf(s.id, HUB.partyId);
      r.courierId = HUB.partyId; r.courierRep = { name: crp?.name || '', nid: crp?.nid || '' };
      if (t === 'dispatch') r.extra = { pos: Number(v.pos || 0) };
      else {
        const due = list.filter((b) => settleOutcome(b) === 'delivered' && isCash(b)).reduce((a, b) => a + Number(b.cod), 0);
        const cashIn = Number(v.cashIn || 0);
        r.extra = { cashDue: due, cashIn, shortage: Math.max(0, Math.round((due - cashIn) * 100) / 100), posBack: Number(v.posBack || 0),
          dispatchSerials: [...new Set(list.map((b) => record(b.dispatchRecordId)?.serial).filter(Boolean))] };
      }
    }
    r.fingerprint = fingerprint(recordPayload(r));
    if (t === 'dispatch') r.token = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
    DB.records.push(r);
    list.forEach((b) => {
      if (t === 'receive') { setStatus(b, 'handed_over'); b.receiveRecordId = r.id; }
      else if (t === 'dispatch') { setStatus(b, 'out_for_delivery'); b.courierId = HUB.partyId; b.dispatchRecordId = r.id; }
      else if (t === 'settle') { const oc = settleOutcome(b); if (b.status !== oc) setStatus(b, oc); b.settleRecordId = r.id; }
      else { b.returnRecordId = r.id; b.history.push({ status: 'returned_to_merchant', at: createdAt }); }
    });
    save();
    HUB.selected = []; HUB.outcome = {};
    toast('المحضر اتعمل. اطبعه نسختين');
    PRINT_NEXT = r.id;
    go('/record/' + r.id);
    return;
  }

  if (kind === 'rate') {
    const b = booking(f.dataset.id);
    if (!b || s?.role !== 'merchant' || b.merchantId !== s.id || b.rating) return;
    b.rating = { sla: Number(v.sla), cod: Number(v.cod || v.sla), rel: Number(v.rel), at: new Date().toISOString() };
    save(); toast('شكراً، التقييم اتسجل'); render(true);
    return;
  }

  if (kind === 'courier') {
    const c = carrier(s.id);
    c.couriers.push({ id: uid('cr'), name: v.name.trim(), phone: v.phone.trim(), nid: (v.nid || '').trim() });
    save(); toast('المندوب اتضاف'); render(true);
    return;
  }

  if (kind === 'settings') { DB.settings.commission = Number(v.commission); DB.settings.minFee = Number(v.minFee); save(); toast('العمولة اتحفظت'); render(true); }
});

render();
