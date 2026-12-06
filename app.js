/* في طريقك — نسخة تجريبية (MVP)
   البيانات محفوظة في المتصفح (localStorage). مفيش سيرفر في النسخة دي. */

'use strict';

// ---------- قواعد الشغل ----------
const ZONES = [
  'مدينة نصر', 'مصر الجديدة', 'التجمع الخامس', 'المعادي', 'وسط البلد', 'الزمالك',
  'المهندسين', 'الدقي', 'الهرم', 'فيصل', '6 أكتوبر', 'الشيخ زايد', 'الشروق', 'العبور'
];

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
  handed_over: 'استلمتها في الهب',
  out_for_delivery: 'خرجت للتوصيل',
  delivered: 'اتسلمت للعميل',
  returned: 'رجعت مرتجع'
};
const TRACK = ['pending', 'accepted', 'handed_over', 'out_for_delivery', 'delivered'];
const TRACK_LABEL = ['اتحجز', 'اتقبل', 'في الهب', 'في الطريق', 'اتسلم'];

// الحالات اللي بتحجز مكان في العربية
const HOLDS_SLOT = ['pending', 'accepted', 'handed_over', 'out_for_delivery', 'delivered', 'returned'];
// الخطوة الجاية المسموحة لشركة الشحن
const CARRIER_NEXT = {
  pending: ['accepted', 'rejected'],
  accepted: ['handed_over'],
  handed_over: ['out_for_delivery'],
  out_for_delivery: ['delivered', 'returned']
};

const STORE_KEY = 'fitariak_v1';
const SESSION_KEY = 'fitariak_session';

// ---------- أيقونات ----------
const IC = {
  van: '<svg viewBox="0 0 64 32" fill="none" aria-hidden="true"><path d="M60 22V12l-8-8H36v18" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M4 4h32v18H4z" fill="currentColor"/><path d="M42 6v8h14" stroke="currentColor" stroke-width="3"/><circle cx="14" cy="25" r="5" fill="#F5B700" stroke="currentColor" stroke-width="2"/><circle cx="48" cy="25" r="5" fill="#F5B700" stroke="currentColor" stroke-width="2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>',
  road: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 21 9 3M19 21 15 3"/><path d="M12 5v2M12 11v2M12 17v2"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  weight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l2 13H4z"/><circle cx="12" cy="5" r="2"/></svg>',
  ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>'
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

function relDay(s) {
  const diff = Math.round((new Date(s + 'T00:00') - new Date(ymd(now()) + 'T00:00')) / 864e5);
  if (diff === 0) return 'النهارده';
  if (diff === 1) return 'بكرة';
  if (diff === 2) return 'بعد بكرة';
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
  toast._t = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------- التخزين ----------
function seed() {
  const today = new Date();
  const d0 = ymd(today), d1 = ymd(addDays(today, 1)), d2 = ymd(addDays(today, 2));
  const cutoff = (dayStr, back = 1) => { const d = new Date(dayStr + 'T22:00'); d.setDate(d.getDate() - back); return d.toISOString(); };
  const sameDay = (dayStr) => new Date(dayStr + 'T12:00').toISOString();
  const c1 = { id: 'car_a', name: 'النجمة للشحن', phone: '01000000001', hubArea: 'القطامية', hubAddress: 'المنطقة الصناعية بالقطامية، بوابة 3', compCap: 1500 };
  const c2 = { id: 'car_b', name: 'سبيد لاين إكسبريس', phone: '01000000002', hubArea: 'الدقي', hubAddress: '12 شارع التحرير، الدقي', compCap: 1000 };
  const c3 = { id: 'car_c', name: 'رحلة لوجستيكس', phone: '01000000003', hubArea: 'العبور', hubAddress: 'المنطقة الصناعية الأولى، العبور', compCap: 2000 };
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
  // حجوزات سابقة عشان الكروت ما تبانش فاضية
  const bookings = [];
  const addB = (offerId, merchantId, recipient, zone, status, cod) => {
    const o = offers.find((x) => x.id === offerId);
    bookings.push({
      id: uid('bk'), code: trackingCode(), offerId, carrierId: o.carrierId, merchantId,
      recipient, phone: '01200000000', zone, address: 'عنوان تجريبي', cod, weight: 1, desc: 'طلب أونلاين', price: o.price,
      status, history: [{ status, at: new Date().toISOString() }], createdAt: new Date().toISOString()
    });
  };
  addB('off_1', 'mer_b', 'سارة محمود', 'مدينة نصر', 'accepted', 350);
  addB('off_1', 'mer_b', 'منى علي', 'التجمع الخامس', 'accepted', 520);
  addB('off_1', 'mer_b', 'هبة سامي', 'مصر الجديدة', 'pending', 280);
  addB('off_2', 'mer_b', 'ريم خالد', 'الدقي', 'accepted', 410);
  addB('off_5', 'mer_b', 'نورا حسن', 'العبور', 'pending', 190);
  return { settings: { commission: 12 }, carriers: [c1, c2, c3], merchants: [m1, m2], offers, bookings };
}

let DB = load();
function load() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) return JSON.parse(raw); } catch (e) { /* ignore */ }
  const s = seed();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  return s;
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch (e) { toast('مش قادر أحفظ البيانات على الجهاز ده'); }
}
function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
function setSession(s) { try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }

const carrier = (id) => DB.carriers.find((c) => c.id === id);
const merchant = (id) => DB.merchants.find((m) => m.id === id);
const offer = (id) => DB.offers.find((o) => o.id === id);
const booking = (id) => DB.bookings.find((b) => b.id === id);

function usedSlots(offerId) { return DB.bookings.filter((b) => b.offerId === offerId && HOLDS_SLOT.includes(b.status)).length; }
function remaining(o) { return Math.max(0, o.capacity - usedSlots(o.id)); }
function isOpen(o) { return o.active && now() < new Date(o.cutoffAt) && remaining(o) > 0; }
function canBook(o, { zone, weight }) {
  if (!o.active) return 'العرض ده اتوقف';
  if (now() >= new Date(o.cutoffAt)) return 'معاد الحجز على العربية دي خلص';
  if (remaining(o) <= 0) return 'العربية اتملت';
  if (!o.zones.includes(zone)) return 'المنطقة دي مش على خط العربية';
  if (Number(weight) > Number(o.maxWeight)) return `أقصى وزن على العربية دي ${num(o.maxWeight)} كجم`;
  return null;
}
function canCancel(b) { const o = offer(b.offerId); return ['pending', 'accepted'].includes(b.status) && o && now() < new Date(o.cutoffAt); }
function setStatus(b, status) { b.status = status; b.history.push({ status, at: new Date().toISOString() }); save(); }
function commissionOf(b) { return b.status === 'delivered' ? (b.price * DB.settings.commission) / 100 : 0; }
function trackingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'FT-';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// ---------- الراوتر ----------
const routes = [];
function route(pattern, fn) { routes.push({ re: new RegExp('^' + pattern.replace(/:\w+/g, '([^/]+)') + '$'), fn }); }
function go(path) { if (location.hash === '#' + path) render(); else location.hash = '#' + path; }
function currentPath() { return location.hash.replace(/^#/, '') || '/'; }
function render() {
  const path = currentPath();
  renderChrome(path);
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { $('#app').innerHTML = r.fn(...m.slice(1).map(decodeURIComponent)) || ''; window.scrollTo(0, 0); return; }
  }
  $('#app').innerHTML = emptyState('الصفحة دي مش موجودة', 'ارجع للرئيسية وكمّل من هناك.', '<a class="btn" href="#/">الرئيسية</a>');
}
window.addEventListener('hashchange', render);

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
    items = [['/carrier', IC.road, 'رحلاتي'], ['/carrier/new', IC.plus, 'اعرض مكان'], ['/carrier/bookings', IC.inbox, 'الحجوزات', pending]];
  } else if (s?.role === 'merchant') {
    items = [['/merchant', IC.search, 'دوّر على عربية'], ['/merchant/bookings', IC.box, 'شحناتي']];
  }
  const onApp = path !== '/' && !path.startsWith('/login') && !path.startsWith('/waybill');
  if (items.length && onApp) {
    nav.innerHTML = items.map(([h, ic, l, badge]) =>
      `<a href="#${h}" class="${path === h ? 'active' : ''}" ${path === h ? 'aria-current="page"' : ''}>${ic}<span>${l}</span>${badge ? `<b class="dot">${num(badge)}</b>` : ''}</a>`).join('');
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
  return `<ul class="route">
    <li class="hub">الهب: ${esc(c?.hubArea)}</li>
    ${o.zones.map((z) => `<li>${esc(z)}</li>`).join('')}
  </ul>`;
}

function tripCard(o, { cta = '', footExtra = '' } = {}) {
  const c = carrier(o.carrierId);
  const tl = timeLeft(o.cutoffAt);
  return `<article class="trip">
    <div class="trip-head">
      <div class="trip-when"><b>${relDay(o.date)}، ${fmtShort(o.date)}</b><span>توصيل من ${fmtTime(o.slotFrom)} لـ ${fmtTime(o.slotTo)}</span></div>
      <div class="trip-price"><b>${money(o.price)}</b><span>للشحنة</span></div>
    </div>
    <div class="trip-body">${routeList(o, c)}${cargoBay(o)}</div>
    <div class="trip-facts">
      <span>${IC.weight}لحد ${num(o.maxWeight)} كجم</span>
      <span>${IC.ret}مرتجع ${money(o.returnFee)}</span>
      <span>${IC.shield}تعويض لحد ${money(c?.compCap)}</span>
    </div>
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
  return `<div class="page-head"><h1>رحلاتك</h1><p class="lead">المكان اللي عرضته على عربياتك، واتملى منه قد إيه.</p></div>
  ${pending ? `<div class="notice"><span>عندك ${num(pending)} ${pending === 1 ? 'حجز مستني' : 'حجوزات مستنية'} ردك</span><a class="btn sm amber" href="#/carrier/bookings">رد عليهم</a></div>` : ''}
  <div class="pulse-row"><div><b>${num(live.length)}</b><span>رحلة مفتوحة</span></div><div><b>${num(filled)}</b><span>شحنة اتحجزت</span></div></div>
  ${mine.length ? mine.map((o) => {
    const closed = now() >= new Date(o.cutoffAt);
    const st = !o.active ? ['stopped', 'متوقف'] : closed ? ['closed', 'الحجز قفل'] : ['open', 'مفتوح للحجز'];
    const cta = `<span class="status ${st[0]}">${st[1]}</span>`;
    const extra = o.active && !closed ? `<div style="padding:0 16px 14px"><button class="btn sm danger" data-act="stop-offer" data-id="${o.id}">وقّف الحجز على الرحلة دي</button></div>` : '';
    return tripCard(o, { cta, footExtra: extra });
  }).join('') : emptyState('لسه ما عرضتش مكان', 'اعرض المكان الفاضي في عربية طالعة، والتجار يحجزوا فيه.', '<a class="btn amber" href="#/carrier/new">اعرض مكان فاضي</a>')}`;
});

route('/carrier/new', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const tomorrow = ymd(addDays(new Date(), 1));
  return `<div class="page-head"><h1>اعرض مكان فاضي</h1><p class="lead">التاجر بيشوف المناطق والمعاد والسعر بس. خط السير الكامل بتاعك مش بيظهر لحد.</p></div>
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
    <button class="btn amber block" style="margin-top:20px">انشر الرحلة</button>
  </form>`;
});

route('/carrier/bookings', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const order = { pending: 0, accepted: 1, handed_over: 2, out_for_delivery: 3 };
  const list = DB.bookings.filter((b) => b.carrierId === s.id)
    .sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || b.createdAt.localeCompare(a.createdAt));
  return `<div class="page-head"><h1>الحجوزات</h1><p class="lead">اقبل الحجوزات الجديدة، وحدّث حالة كل شحنة وهي ماشية.</p></div>
  ${list.length ? list.map((b) => {
    const o = offer(b.offerId);
    const next = CARRIER_NEXT[b.status] || [];
    return `<article class="shipment">
      <div class="ship-head"><div><div class="ship-code">${esc(b.code)}</div><div class="muted small">${esc(merchant(b.merchantId)?.name)}، رحلة ${o ? relDay(o.date) : ''}</div></div>${statusPill(b.status)}</div>
      <div class="ship-who"><b>${esc(b.recipient)}</b> في ${esc(b.zone)}</div>
      <div class="muted small">${esc(b.address)}</div>
      <div class="trip-facts" style="padding:8px 0 0"><span>تحصيل ${money(b.cod)}</span><span>${IC.weight}${num(b.weight)} كجم</span><span>سعر الشحن ${money(b.price)}</span></div>
      ${tracker(b)}
      ${next.length ? `<div class="btn-row">${next.map((n) => `<button class="btn sm ${n === 'rejected' || n === 'returned' ? 'danger' : n === 'accepted' ? 'amber' : ''}" data-act="set-status" data-id="${b.id}" data-status="${n}">${ACTION_LABEL[n]}</button>`).join('')}</div>` : ''}
    </article>`;
  }).join('') : emptyState('مفيش حجوزات لسه', 'أول ما تاجر يحجز على رحلة من رحلاتك، هتلاقيه هنا.', '<a class="btn" href="#/carrier/new">اعرض مكان فاضي</a>')}`;
});

// ---------- التاجر ----------
let FILTER = { zone: '', day: '' };
route('/merchant', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const days = [['', 'أي يوم'], [ymd(now()), 'النهارده'], [ymd(addDays(now(), 1)), 'بكرة'], [ymd(addDays(now(), 2)), 'بعد بكرة']];
  const offers = DB.offers.filter(isOpen)
    .filter((o) => !FILTER.zone || o.zones.includes(FILTER.zone))
    .filter((o) => !FILTER.day || o.date === FILTER.day)
    .sort((a, b) => a.date.localeCompare(b.date) || a.price - b.price);
  return `<div class="page-head"><h1>رايح فين؟</h1><p class="lead">اختار المنطقة واليوم، وشوف العربيات الطالعة اللي فيها مكان.</p></div>
  <form data-form="filter">
    <div class="filter-label">اليوم</div>
    <div class="chips">${days.map(([v, l]) => `<label class="chip"><input type="radio" name="day" value="${v}" ${FILTER.day === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
    <div class="filter-label">المنطقة</div>
    <div class="chips"><label class="chip"><input type="radio" name="zone" value="" ${!FILTER.zone ? 'checked' : ''}><span>كل المناطق</span></label>${ZONES.map((z) => `<label class="chip"><input type="radio" name="zone" value="${esc(z)}" ${FILTER.zone === z ? 'checked' : ''}><span>${esc(z)}</span></label>`).join('')}</div>
  </form>
  <h2>${offers.length ? `${num(offers.length)} ${offers.length === 1 ? 'عربية طالعة' : 'عربيات طالعة'}` : ''}</h2>
  ${offers.length ? offers.map((o) => tripCard(o, { cta: `<a class="btn amber sm" href="#/merchant/book/${o.id}">احجز مكان</a>` })).join('')
    : emptyState('مفيش عربيات طالعة بالاختيار ده', 'جرّب يوم تاني أو منطقة قريبة.', '<button class="btn ghost" data-act="clear-filter">شوف كل العربيات</button>')}`;
});

route('/merchant/book/:id', (id) => {
  const s = requireRole('merchant'); if (!s) return '';
  const o = offer(id);
  if (!o) return emptyState('الرحلة دي مش موجودة', 'ممكن تكون اتشالت. دوّر على عربية تانية.', '<a class="btn" href="#/merchant">دوّر على عربية</a>');
  if (!isOpen(o)) return emptyState('الحجز على الرحلة دي قفل', 'العربية اتملت أو معاد الحجز خلص.', '<a class="btn" href="#/merchant">دوّر على عربية تانية</a>');
  const c = carrier(o.carrierId);
  return `<div class="page-head"><h1>احجز مكان</h1><p class="lead">على عربية ${esc(c?.name)}، ${relDay(o.date)} ${fmtShort(o.date)}.</p></div>
  ${tripCard(o)}
  <form class="panel" data-form="book" data-offer="${o.id}">
    <div class="form-section">رايحة لمين؟</div>
    <div class="form-grid">
      <div class="field"><label for="b-name">اسم المستلم</label><input id="b-name" name="recipient" required autocomplete="off"></div>
      <div class="field"><label for="b-phone">موبايل المستلم</label><input id="b-phone" name="phone" type="tel" inputmode="numeric" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx" dir="ltr"></div>
    </div>
    <div class="filter-label">المنطقة</div>
    <div class="chips wrap">${o.zones.map((z, i) => `<label class="chip"><input type="radio" name="zone" value="${esc(z)}" ${i === 0 ? 'checked' : ''} required><span>${esc(z)}</span></label>`).join('')}</div>
    <div class="field" style="margin-top:12px"><label for="b-addr">العنوان بالتفصيل</label><textarea id="b-addr" name="address" required placeholder="الشارع، رقم العمارة، الدور، علامة مميزة"></textarea></div>
    <div class="form-section">الشحنة</div>
    <div class="form-grid">
      <div class="field"><label for="b-desc">فيها إيه؟</label><input id="b-desc" name="desc" required placeholder="مثلاً شنطة يد"></div>
      <div class="field"><label for="b-w">الوزن (كجم)</label><input id="b-w" name="weight" type="number" min="0.1" step="0.1" max="${o.maxWeight}" value="1" required><div class="hint">أقصى وزن على العربية دي ${num(o.maxWeight)} كجم</div></div>
      <div class="field full"><label for="b-cod">المبلغ اللي هيتحصّل من العميل (ج)</label><input id="b-cod" name="cod" type="number" min="0" value="0" required><div class="hint">اكتب صفر لو العميل دافع أونلاين</div></div>
    </div>
    <div class="terms">التعاقد على الشحنة بينك وبين ${esc(c?.name)} مباشرة، وفلوس التحصيل بتتحوّل لك منهم. التعويض لحد ${money(c?.compCap)} لو الشحنة ضاعت أو اتكسرت.</div>
    <div class="summary"><div><b>${money(o.price)}</b><span>سعر الشحن، والمرتجع ${money(o.returnFee)}</span></div><button class="btn amber">أكّد الحجز</button></div>
  </form>`;
});

route('/merchant/bookings', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const list = DB.bookings.filter((b) => b.merchantId === s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<div class="page-head"><h1>شحناتي</h1><p class="lead">كل شحنة حجزتها، ووصلت لفين.</p></div>
  ${list.length ? list.map((b) => {
    const o = offer(b.offerId), c = carrier(b.carrierId);
    const revealed = !['pending', 'rejected', 'cancelled'].includes(b.status);
    return `<article class="shipment">
      <div class="ship-head"><div><div class="ship-code">${esc(b.code)}</div><div class="muted small">${esc(c?.name)}، ${o ? `${relDay(o.date)} ${fmtShort(o.date)}` : ''}</div></div>${statusPill(b.status)}</div>
      <div class="ship-who"><b>${esc(b.recipient)}</b> في ${esc(b.zone)}، تحصيل ${money(b.cod)}</div>
      ${tracker(b)}
      ${b.status === 'pending' ? '<div class="muted small">مستنيين شركة الشحن توافق. عنوان الهب هيظهر لك أول ما توافق.</div>' : ''}
      ${b.status === 'accepted' ? `<div class="reveal"><b>سلّم الشحنة في: ${esc(c?.hubAddress)}</b>قبل ${o ? fmtDT(o.cutoffAt) : ''}، وتليفون الهب ${esc(c?.phone)}</div>` : ''}
      <div class="btn-row">
        ${revealed ? `<a class="btn sm ghost" href="#/waybill/${b.id}">البوليصة</a>` : ''}
        ${canCancel(b) ? `<button class="btn sm danger" data-act="cancel" data-id="${b.id}">إلغي الحجز</button>` : ''}
      </div>
    </article>`;
  }).join('') : emptyState('لسه ما حجزتش أي شحنة', 'دوّر على عربية طالعة للمنطقة اللي عايزها واحجز فيها.', '<a class="btn amber" href="#/merchant">دوّر على عربية</a>')}`;
});

route('/waybill/:id', (id) => {
  const b = booking(id);
  if (!b) return emptyState('البوليصة مش موجودة', 'ارجع لشحناتك واختار الشحنة تاني.', '<a class="btn" href="#/merchant/bookings">شحناتي</a>');
  const o = offer(b.offerId), c = carrier(b.carrierId), m = merchant(b.merchantId);
  return `<div class="no-print btn-row" style="margin:0 0 14px"><button class="btn" data-act="print">اطبع البوليصة</button><a class="btn ghost" href="#/merchant/bookings">رجوع</a></div>
  <div class="waybill">
    <div class="wb-head"><span class="logo-word">في طريقك</span><span>${o ? fmtDay(o.date) : ''}</span></div>
    <div class="wb-code"><b>${esc(b.code)}</b><div class="wb-bars" aria-hidden="true"></div></div>
    <div class="wb-grid">
      <div><small>شركة الشحن</small><strong>${esc(c?.name)}</strong></div>
      <div><small>الراسل</small><strong>${esc(m?.name)}</strong></div>
      <div><small>المستلم</small><strong>${esc(b.recipient)}</strong></div>
      <div><small>موبايل المستلم</small><strong dir="ltr">${esc(b.phone)}</strong></div>
      <div class="full"><small>العنوان</small><strong>${esc(b.zone)}، ${esc(b.address)}</strong></div>
      <div><small>المحتوى</small><strong>${esc(b.desc)}، ${num(b.weight)} كجم</strong></div>
      <div class="wb-cod"><small>المطلوب تحصيله</small><strong>${money(b.cod)}</strong></div>
    </div>
  </div>`;
});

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
    <div class="field"><label for="a-comm">نسبة العمولة على الشحنة المتسلّمة ٪</label><input id="a-comm" name="commission" type="number" min="0" max="50" step="0.5" value="${DB.settings.commission}"></div>
    <button class="btn">احفظ النسبة</button>
  </form>
  <h2>حسب شركة الشحن</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>شركة الشحن</th><th>حجوزات</th><th>اتسلمت</th><th>قيمة الشحن</th><th>العمولة</th></tr></thead>
    <tbody>${byCarrier.map((r) => `<tr><td>${esc(r.c.name)}</td><td class="num">${num(r.total)}</td><td class="num">${num(r.del)}</td><td class="num">${money(r.gmv)}</td><td class="num">${money(r.comm)}</td></tr>`).join('')}</tbody>
  </table></div>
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
  if (act === 'logout') { setSession(null); go('/'); return; }
  if (act === 'login') { setSession({ role: el.dataset.role, id: el.dataset.id || 'admin' }); go('/' + el.dataset.role); return; }
  if (act === 'reset') { e.preventDefault(); DB = seed(); save(); setSession(null); FILTER = { zone: '', day: '' }; toast('رجعنا للبيانات التجريبية'); go('/'); return; }
  if (act === 'clear-filter') { FILTER = { zone: '', day: '' }; render(); return; }
  if (act === 'step') {
    const inp = document.getElementById(el.dataset.target);
    const v = Math.max(Number(inp.min || 0), Math.min(Number(inp.max || 9999), Number(inp.value || 0) + Number(el.dataset.d)));
    inp.value = v;
    return;
  }
  if (act === 'stop-offer') {
    const o = offer(el.dataset.id);
    if (o) { o.active = false; save(); toast('وقفنا الحجز على الرحلة'); render(); }
    return;
  }
  if (act === 'set-status') {
    const b = booking(el.dataset.id), st = el.dataset.status, s = getSession();
    if (!b || !s || s.role !== 'carrier' || b.carrierId !== s.id) return;
    if (!(CARRIER_NEXT[b.status] || []).includes(st)) { toast('الخطوة دي مش مسموحة دلوقتي'); return; }
    setStatus(b, st);
    toast(`الشحنة ${esc(b.code)}: ${STATUS[st]}`);
    render();
    return;
  }
  if (act === 'cancel') {
    const b = booking(el.dataset.id);
    if (b && canCancel(b)) { setStatus(b, 'cancelled'); toast('الحجز اتلغى'); render(); }
    else toast('مينفعش تلغي بعد معاد الحجز');
    return;
  }
  if (act === 'print') window.print();
});

document.addEventListener('change', (e) => {
  const f = e.target.closest('form[data-form="filter"]');
  if (!f) return;
  const fd = new FormData(f);
  FILTER = { zone: fd.get('zone') || '', day: fd.get('day') || '' };
  render();
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form;
  const v = Object.fromEntries(new FormData(f).entries());

  if (kind === 'register') {
    const role = f.dataset.role;
    if (role === 'carrier') {
      const c = { id: uid('car'), name: v.name.trim(), phone: v.phone.trim(), hubArea: v.hubArea.trim(), hubAddress: v.hubAddress.trim(), compCap: Number(v.compCap) };
      DB.carriers.push(c); save(); setSession({ role, id: c.id }); go('/carrier');
    } else {
      const m = { id: uid('mer'), name: v.name.trim(), phone: v.phone.trim() };
      DB.merchants.push(m); save(); setSession({ role, id: m.id }); go('/merchant');
    }
    toast('الحساب اتعمل');
    return;
  }

  if (kind === 'offer') {
    const s = getSession();
    const zones = new FormData(f).getAll('zones');
    if (!zones.length) { toast('اختار منطقة واحدة على الأقل'); return; }
    if (v.slotTo <= v.slotFrom) { toast('معاد نهاية التوصيل لازم يكون بعد البداية'); return; }
    const cutoffAt = new Date(v.cutoff);
    if (cutoffAt <= now()) { toast('آخر معاد للحجز لازم يكون لسه ما جاش'); return; }
    if (cutoffAt > new Date(v.date + 'T' + v.slotFrom)) { toast('آخر معاد للحجز لازم يكون قبل بداية التوصيل'); return; }
    DB.offers.push({
      id: uid('off'), carrierId: s.id, date: v.date, zones, slotFrom: v.slotFrom, slotTo: v.slotTo,
      capacity: Number(v.capacity), price: Number(v.price), cutoffAt: cutoffAt.toISOString(),
      maxWeight: Number(v.maxWeight), returnFee: Number(v.returnFee), active: true, createdAt: new Date().toISOString()
    });
    save(); toast('الرحلة اتنشرت'); go('/carrier');
    return;
  }

  if (kind === 'book') {
    const s = getSession();
    const o = offer(f.dataset.offer);
    if (!o) { toast('الرحلة دي مش موجودة'); return; }
    const err = canBook(o, { zone: v.zone, weight: v.weight });
    if (err) { toast(err); return; }
    DB.bookings.push({
      id: uid('bk'), code: trackingCode(), offerId: o.id, carrierId: o.carrierId, merchantId: s.id,
      recipient: v.recipient.trim(), phone: v.phone.trim(), zone: v.zone, address: v.address.trim(),
      cod: Number(v.cod), weight: Number(v.weight), desc: v.desc.trim(), price: o.price,
      status: 'pending', history: [{ status: 'pending', at: new Date().toISOString() }], createdAt: new Date().toISOString()
    });
    save();
    toast('الحجز اتأكد، ومستني موافقة شركة الشحن');
    go('/merchant/bookings');
    return;
  }

  if (kind === 'settings') { DB.settings.commission = Number(v.commission); save(); toast('النسبة اتحفظت'); render(); }
});

render();
