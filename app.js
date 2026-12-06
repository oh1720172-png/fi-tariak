/* سعة — نسخة تجريبية (MVP)
   البيانات محفوظة في المتصفح (localStorage). مفيش سيرفر في النسخة دي. */

'use strict';

// ---------- الإعدادات وقواعد الشغل ----------
const ZONES = [
  'مدينة نصر', 'مصر الجديدة', 'التجمع الخامس', 'المعادي', 'وسط البلد', 'الزمالك',
  'المهندسين', 'الدقي', 'الهرم', 'فيصل', '6 أكتوبر', 'الشيخ زايد', 'الشروق', 'العبور'
];

const STATUS = {
  pending: 'مستني قبول شركة الشحن',
  accepted: 'اتقبل - سلّم الشحنة في الهب',
  rejected: 'اترفض',
  cancelled: 'اتلغى',
  handed_over: 'اتسلم في الهب',
  out_for_delivery: 'خرج للتوصيل',
  delivered: 'اتسلم للعميل',
  returned: 'مرتجع'
};

// الحالات اللي بتحجز مكان في العربية
const HOLDS_SLOT = ['pending', 'accepted', 'handed_over', 'out_for_delivery', 'delivered', 'returned'];

// الخطوة الجاية المسموحة لشركة الشحن
const CARRIER_NEXT = {
  accepted: ['handed_over'],
  handed_over: ['out_for_delivery'],
  out_for_delivery: ['delivered', 'returned']
};

const STORE_KEY = 'sa3a_v1';
const SESSION_KEY = 'sa3a_session';

// ---------- أدوات ----------
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const money = (n) => `${Number(n || 0).toLocaleString('ar-EG')} ج`;
const num = (n) => Number(n || 0).toLocaleString('ar-EG');
const fmtDate = (s) => new Date(s + 'T00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtDT = (iso) => new Date(iso).toLocaleString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const now = () => new Date();

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------- التخزين ----------
function seed() {
  const today = new Date();
  const d0 = ymd(today), d1 = ymd(addDays(today, 1)), d2 = ymd(addDays(today, 2));
  const cutoff = (dayStr) => {
    const d = new Date(dayStr + 'T22:00');
    d.setDate(d.getDate() - 1);
    return d.toISOString();
  };
  const c1 = { id: 'car_a', name: 'شركة النجمة للشحن', phone: '01000000001', hubArea: 'القطامية', hubAddress: 'المنطقة الصناعية، القطامية - بوابة 3', compCap: 1500 };
  const c2 = { id: 'car_b', name: 'سبيد لاين إكسبريس', phone: '01000000002', hubArea: 'الدقي', hubAddress: '12 شارع التحرير، الدقي', compCap: 1000 };
  const m1 = { id: 'mer_a', name: 'متجر ورد للإكسسوارات', phone: '01100000001' };
  return {
    settings: { commission: 12 },
    carriers: [c1, c2],
    merchants: [m1],
    offers: [
      { id: 'off_1', carrierId: c1.id, date: d1, zones: ['مدينة نصر', 'مصر الجديدة', 'التجمع الخامس'], slotFrom: '12:00', slotTo: '16:00', capacity: 15, price: 45, cutoffAt: cutoff(d1), maxWeight: 5, returnFee: 25, active: true, createdAt: new Date().toISOString() },
      { id: 'off_2', carrierId: c2.id, date: d1, zones: ['المهندسين', 'الدقي', 'فيصل', 'الهرم'], slotFrom: '10:00', slotTo: '18:00', capacity: 10, price: 40, cutoffAt: cutoff(d1), maxWeight: 3, returnFee: 20, active: true, createdAt: new Date().toISOString() },
      { id: 'off_3', carrierId: c1.id, date: d2, zones: ['المعادي', 'التجمع الخامس', 'الشروق'], slotFrom: '14:00', slotTo: '20:00', capacity: 20, price: 42, cutoffAt: cutoff(d2), maxWeight: 5, returnFee: 25, active: true, createdAt: new Date().toISOString() },
      { id: 'off_4', carrierId: c2.id, date: d0, zones: ['6 أكتوبر', 'الشيخ زايد'], slotFrom: '13:00', slotTo: '19:00', capacity: 8, price: 50, cutoffAt: cutoff(d0), maxWeight: 3, returnFee: 25, active: true, createdAt: new Date().toISOString() }
    ],
    bookings: []
  };
}

let DB = load();
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  const s = seed();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  return s;
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch (e) { toast('مش قادر أحفظ البيانات في المتصفح'); }
}
function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
}
function setSession(s) {
  try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
}

const carrier = (id) => DB.carriers.find((c) => c.id === id);
const merchant = (id) => DB.merchants.find((m) => m.id === id);
const offer = (id) => DB.offers.find((o) => o.id === id);
const booking = (id) => DB.bookings.find((b) => b.id === id);

// ---------- قواعد الشغل ----------
function usedSlots(offerId) {
  return DB.bookings.filter((b) => b.offerId === offerId && HOLDS_SLOT.includes(b.status)).length;
}
function remaining(o) { return Math.max(0, o.capacity - usedSlots(o.id)); }
function isOpen(o) { return o.active && now() < new Date(o.cutoffAt) && remaining(o) > 0; }

function canBook(o, { zone, weight }) {
  if (!o.active) return 'العرض ده متوقف';
  if (now() >= new Date(o.cutoffAt)) return 'معاد الحجز (cut-off) خلص';
  if (remaining(o) <= 0) return 'العربية اتملت';
  if (!o.zones.includes(zone)) return 'المنطقة دي مش ضمن العرض';
  if (Number(weight) > Number(o.maxWeight)) return `أقصى وزن ${o.maxWeight} كجم`;
  return null;
}
function canCancel(b) {
  const o = offer(b.offerId);
  return ['pending', 'accepted'].includes(b.status) && o && now() < new Date(o.cutoffAt);
}
function setStatus(b, status) {
  b.status = status;
  b.history.push({ status, at: new Date().toISOString() });
  save();
}
function commissionOf(b) { return b.status === 'delivered' ? (b.price * DB.settings.commission) / 100 : 0; }
function trackingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'SA-';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// ---------- الراوتر ----------
const routes = [];
function route(pattern, fn) { routes.push({ re: new RegExp('^' + pattern.replace(/:\w+/g, '([^/]+)') + '$'), fn }); }
function go(path) { location.hash = '#' + path; }
function render() {
  const path = location.hash.replace(/^#/, '') || '/';
  renderWho();
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { $('#app').innerHTML = r.fn(...m.slice(1).map(decodeURIComponent)) || ''; window.scrollTo(0, 0); return; }
  }
  $('#app').innerHTML = '<div class="empty">الصفحة مش موجودة. <a href="#/">ارجع للرئيسية</a></div>';
}
window.addEventListener('hashchange', render);

function renderWho() {
  const s = getSession();
  if (!s) { $('#whoami').innerHTML = ''; return; }
  let name = 'الإدارة';
  if (s.role === 'carrier') name = carrier(s.id)?.name || '';
  if (s.role === 'merchant') name = merchant(s.id)?.name || '';
  $('#whoami').innerHTML = `<span>${esc(name)}</span><button data-act="logout">خروج</button>`;
}

function requireRole(role) {
  const s = getSession();
  if (!s || s.role !== role) { setTimeout(() => go('/login/' + role), 0); return null; }
  return s;
}

// ---------- الصفحات ----------
route('/', () => {
  const s = getSession();
  const open = DB.offers.filter(isOpen);
  const seats = open.reduce((a, o) => a + remaining(o), 0);
  return `
  <section class="hero">
    <h1>اشحن بالشحنة، من غير عقد</h1>
    <p class="sub" style="margin:0">احجز مكان فاضي في عربيات شركات الشحن اللي طالعة فعلاً. شركة الشحن بتملا عربيتها، وإنت بتشحن بسعر أقل.</p>
  </section>
  <div class="stats">
    <div class="stat"><b>${num(open.length)}</b><span>عربية متاحة للحجز</span></div>
    <div class="stat"><b>${num(seats)}</b><span>مكان فاضي</span></div>
  </div>
  ${s ? `<a class="btn block" href="#/${s.role}">كمّل كـ ${s.role === 'carrier' ? 'شركة شحن' : s.role === 'merchant' ? 'تاجر' : 'إدارة'}</a><h2>أو ادخل بحساب تاني</h2>` : '<h2>إنت مين؟</h2>'}
  <div class="roles">
    <a class="role" href="#/login/merchant"><strong>أنا تاجر</strong><span class="meta">عايز أشحن شحنة أو كام شحنة من غير عقد شهري</span></a>
    <a class="role" href="#/login/carrier"><strong>أنا شركة شحن</strong><span class="meta">عندي مكان فاضي في عربياتي وعايز أملاه</span></a>
    <a class="role" href="#/login/admin"><strong>إدارة المنصة</strong><span class="meta">الحجوزات والعمولات</span></a>
  </div>
  <p class="meta" style="margin-top:20px">نسخة تجريبية: البيانات محفوظة على الجهاز ده بس. <a href="#" data-act="reset">رجّع البيانات التجريبية</a></p>`;
});

route('/login/:role', (role) => {
  if (role === 'admin') {
    return `<h1>دخول الإدارة</h1>
    <p class="sub">في النسخة التجريبية الدخول من غير باسورد.</p>
    <button class="btn block" data-act="login" data-role="admin">ادخل</button>`;
  }
  const list = role === 'carrier' ? DB.carriers : DB.merchants;
  const label = role === 'carrier' ? 'شركة شحن' : 'تاجر';
  return `
  <h1>دخول كـ ${label}</h1>
  <p class="sub">اختار حسابك أو سجّل حساب جديد.</p>
  ${list.map((x) => `<div class="card row between"><div><h3>${esc(x.name)}</h3><span class="meta">${esc(x.phone)}</span></div><button class="btn small" data-act="login" data-role="${role}" data-id="${x.id}">ادخل</button></div>`).join('')}
  <h2>حساب جديد</h2>
  <form class="card" data-form="register" data-role="${role}">
    <div class="field"><label>${role === 'carrier' ? 'اسم الشركة' : 'اسم المتجر'}</label><input name="name" required></div>
    <div class="field"><label>رقم الموبايل</label><input name="phone" type="tel" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx"></div>
    ${role === 'carrier' ? `
    <div class="grid2">
      <div class="field"><label>منطقة الهب</label><input name="hubArea" required placeholder="مثلاً: القطامية"></div>
      <div class="field"><label>أقصى تعويض للشحنة (ج)</label><input name="compCap" type="number" min="0" required value="1000"></div>
    </div>
    <div class="field"><label>عنوان الهب بالتفصيل (بيظهر للتاجر بعد القبول بس)</label><input name="hubAddress" required></div>` : ''}
    <button class="btn block">سجّل وادخل</button>
  </form>`;
});

// ----- شركة الشحن -----
function carrierTabs(active) {
  const t = [['/carrier', 'عروض السعة'], ['/carrier/new', 'عرض جديد'], ['/carrier/bookings', 'الحجوزات']];
  return `<nav class="tabs">${t.map(([h, l]) => `<a href="#${h}" class="${h === active ? 'active' : ''}">${l}</a>`).join('')}</nav>`;
}

route('/carrier', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const mine = DB.offers.filter((o) => o.carrierId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const pending = DB.bookings.filter((b) => b.carrierId === s.id && b.status === 'pending').length;
  return `${carrierTabs('/carrier')}
  ${pending ? `<div class="notice">عندك ${num(pending)} حجز مستني قبولك. <a href="#/carrier/bookings">شوفهم</a></div>` : ''}
  <h1>عروض السعة بتاعتك</h1>
  ${mine.length ? mine.map((o) => {
    const used = usedSlots(o.id);
    const pct = Math.round((used / o.capacity) * 100);
    const closed = now() >= new Date(o.cutoffAt);
    return `<div class="card">
      <div class="row between"><h3>${fmtDate(o.date)}</h3>
        <span class="badge ${!o.active ? 'cancelled' : closed ? '' : 'accepted'}">${!o.active ? 'متوقف' : closed ? 'الحجز قفل' : 'مفتوح للحجز'}</span></div>
      <div class="meta">${esc(o.zones.join('، '))} · ${o.slotFrom}–${o.slotTo}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="row between"><span>اتحجز ${num(used)} من ${num(o.capacity)}</span><span class="price">${money(o.price)}</span></div>
      <div class="meta">آخر معاد حجز وتسليم في الهب: ${fmtDT(o.cutoffAt)}</div>
      ${o.active && !closed ? `<div class="row" style="margin-top:8px"><button class="btn small danger" data-act="stop-offer" data-id="${o.id}">وقّف العرض</button></div>` : ''}
    </div>`;
  }).join('') : '<div class="empty">لسه ما عرضتش سعة. <a href="#/carrier/new">اعرض أول سعة</a></div>'}`;
});

route('/carrier/new', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const tomorrow = ymd(addDays(new Date(), 1));
  const defCutoff = `${ymd(new Date())}T22:00`;
  return `${carrierTabs('/carrier/new')}
  <h1>اعرض سعة فاضية</h1>
  <p class="sub">التاجر هيشوف الزون والمعاد والسعر بس. خط السير بتاعك مش بيظهر لحد.</p>
  <form class="card" data-form="offer">
    <div class="grid2">
      <div class="field"><label>يوم التوصيل</label><input type="date" name="date" required value="${tomorrow}" min="${ymd(new Date())}"></div>
      <div class="field"><label>آخر معاد للحجز والتسليم في الهب</label><input type="datetime-local" name="cutoff" required value="${defCutoff}"></div>
      <div class="field"><label>التوصيل من الساعة</label><input type="time" name="slotFrom" required value="12:00"></div>
      <div class="field"><label>لحد الساعة</label><input type="time" name="slotTo" required value="18:00"></div>
      <div class="field"><label>عدد الشحنات الفاضية</label><input type="number" name="capacity" required min="1" max="500" value="10"></div>
      <div class="field"><label>سعر الشحنة (ج)</label><input type="number" name="price" required min="1" value="45"></div>
      <div class="field"><label>أقصى وزن للشحنة (كجم)</label><input type="number" name="maxWeight" required min="0.5" step="0.5" value="5"></div>
      <div class="field"><label>سعر المرتجع (ج)</label><input type="number" name="returnFee" required min="0" value="25"></div>
    </div>
    <div class="field"><label>المناطق اللي العربية رايحاها</label>
      <div class="chips">${ZONES.map((z) => `<label class="chip-check"><input type="checkbox" name="zones" value="${esc(z)}"><span>${esc(z)}</span></label>`).join('')}</div>
    </div>
    <button class="btn block">انشر العرض</button>
  </form>`;
});

route('/carrier/bookings', () => {
  const s = requireRole('carrier'); if (!s) return '';
  const list = DB.bookings.filter((b) => b.carrierId === s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `${carrierTabs('/carrier/bookings')}
  <h1>الحجوزات</h1>
  ${list.length ? list.map((b) => {
    const o = offer(b.offerId);
    const actions = b.status === 'pending'
      ? `<button class="btn small" data-act="set-status" data-id="${b.id}" data-status="accepted">اقبل</button><button class="btn small danger" data-act="set-status" data-id="${b.id}" data-status="rejected">ارفض</button>`
      : (CARRIER_NEXT[b.status] || []).map((n) => `<button class="btn small ${n === 'returned' ? 'danger' : ''}" data-act="set-status" data-id="${b.id}" data-status="${n}">${STATUS[n]}</button>`).join('');
    return `<div class="card">
      <div class="row between"><h3>${esc(b.code)}</h3><span class="badge ${b.status}">${STATUS[b.status]}</span></div>
      <div class="meta">${esc(merchant(b.merchantId)?.name)} · ${o ? fmtDate(o.date) : ''}</div>
      <div>${esc(b.recipient)} · ${esc(b.zone)} · ${esc(b.address)}</div>
      <div class="meta">تحصيل: ${money(b.cod)} · وزن ${num(b.weight)} كجم · سعر الشحن ${money(b.price)}</div>
      ${actions ? `<div class="row" style="margin-top:8px">${actions}</div>` : ''}
    </div>`;
  }).join('') : '<div class="empty">مفيش حجوزات لسه.</div>'}`;
});

// ----- التاجر -----
function merchantTabs(active) {
  const t = [['/merchant', 'دوّر على عربية'], ['/merchant/bookings', 'شحناتي']];
  return `<nav class="tabs">${t.map(([h, l]) => `<a href="#${h}" class="${h === active ? 'active' : ''}">${l}</a>`).join('')}</nav>`;
}

let FILTER = { zone: '', date: '' };
route('/merchant', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const offers = DB.offers
    .filter(isOpen)
    .filter((o) => !FILTER.zone || o.zones.includes(FILTER.zone))
    .filter((o) => !FILTER.date || o.date === FILTER.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.price - b.price);
  return `${merchantTabs('/merchant')}
  <h1>عربيات طالعة فيها مكان</h1>
  <form class="card grid2" data-form="filter">
    <div class="field"><label>المنطقة</label><select name="zone"><option value="">كل المناطق</option>${ZONES.map((z) => `<option ${FILTER.zone === z ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select></div>
    <div class="field"><label>يوم التوصيل</label><input type="date" name="date" value="${FILTER.date}"></div>
  </form>
  ${offers.length ? offers.map((o) => {
    const c = carrier(o.carrierId);
    return `<div class="card">
      <div class="row between"><h3>${fmtDate(o.date)}</h3><span class="price">${money(o.price)}</span></div>
      <div>${esc(o.zones.join('، '))}</div>
      <div class="meta">التوصيل ${o.slotFrom}–${o.slotTo} · فاضي ${num(remaining(o))} مكان · أقصى وزن ${num(o.maxWeight)} كجم · مرتجع ${money(o.returnFee)}</div>
      <div class="meta">${esc(c?.name)} · التسليم في هب ${esc(c?.hubArea)} قبل ${fmtDT(o.cutoffAt)} · تعويض لحد ${money(c?.compCap)}</div>
      <a class="btn block" style="margin-top:8px" href="#/merchant/book/${o.id}">احجز</a>
    </div>`;
  }).join('') : '<div class="empty">مفيش عربيات متاحة بالفلتر ده. جرّب منطقة أو يوم تاني.</div>'}`;
});

route('/merchant/book/:id', (id) => {
  const s = requireRole('merchant'); if (!s) return '';
  const o = offer(id);
  if (!o) return '<div class="empty">العرض مش موجود.</div>';
  const c = carrier(o.carrierId);
  return `${merchantTabs('')}
  <h1>احجز شحنة</h1>
  <div class="card">
    <h3>${esc(c?.name)} · ${fmtDate(o.date)}</h3>
    <div class="meta">${esc(o.zones.join('، '))} · ${o.slotFrom}–${o.slotTo} · فاضي ${num(remaining(o))}</div>
    <div class="price">${money(o.price)} للشحنة</div>
  </div>
  <form class="card" data-form="book" data-offer="${o.id}">
    <div class="grid2">
      <div class="field"><label>اسم المستلم</label><input name="recipient" required></div>
      <div class="field"><label>موبايل المستلم</label><input name="phone" type="tel" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx"></div>
      <div class="field"><label>المنطقة</label><select name="zone" required>${o.zones.map((z) => `<option>${esc(z)}</option>`).join('')}</select></div>
      <div class="field"><label>مبلغ التحصيل COD (ج)</label><input name="cod" type="number" min="0" value="0" required></div>
      <div class="field"><label>الوزن (كجم)</label><input name="weight" type="number" min="0.1" step="0.1" value="1" required></div>
      <div class="field"><label>محتوى الشحنة</label><input name="desc" required placeholder="مثلاً: شنطة يد"></div>
    </div>
    <div class="field"><label>العنوان بالتفصيل</label><textarea name="address" required></textarea></div>
    <p class="meta">بالحجز إنت موافق إن التعاقد على الشحنة بينك وبين شركة الشحن مباشرة، وإن فلوس التحصيل بتتحول لك منها. المنصة وسيط بس.</p>
    <button class="btn block">أكّد الحجز</button>
  </form>`;
});

route('/merchant/bookings', () => {
  const s = requireRole('merchant'); if (!s) return '';
  const list = DB.bookings.filter((b) => b.merchantId === s.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `${merchantTabs('/merchant/bookings')}
  <h1>شحناتي</h1>
  ${list.length ? list.map((b) => {
    const o = offer(b.offerId);
    const c = carrier(b.carrierId);
    const revealed = !['pending', 'rejected', 'cancelled'].includes(b.status);
    return `<div class="card">
      <div class="row between"><h3>${esc(b.code)}</h3><span class="badge ${b.status}">${STATUS[b.status]}</span></div>
      <div>${esc(b.recipient)} · ${esc(b.zone)} · تحصيل ${money(b.cod)}</div>
      <div class="meta">${esc(c?.name)} · ${o ? fmtDate(o.date) : ''} · ${money(b.price)}</div>
      ${revealed ? `<div class="meta">سلّم في: ${esc(c?.hubAddress)} · تليفون: ${esc(c?.phone)}${o ? ` · قبل ${fmtDT(o.cutoffAt)}` : ''}</div>` : ''}
      <div class="row" style="margin-top:8px">
        ${revealed ? `<a class="btn small secondary" href="#/waybill/${b.id}">البوليصة</a>` : ''}
        ${canCancel(b) ? `<button class="btn small danger" data-act="cancel" data-id="${b.id}">إلغي</button>` : ''}
      </div>
    </div>`;
  }).join('') : '<div class="empty">لسه ما حجزتش. <a href="#/merchant">دوّر على عربية</a></div>'}`;
});

route('/waybill/:id', (id) => {
  const b = booking(id);
  if (!b) return '<div class="empty">البوليصة مش موجودة.</div>';
  const o = offer(b.offerId), c = carrier(b.carrierId), m = merchant(b.merchantId);
  return `<div class="no-print row" style="margin-bottom:12px"><button class="btn" data-act="print">اطبع</button><a class="btn secondary" href="#/merchant/bookings">رجوع</a></div>
  <div class="waybill">
    <div class="row between"><strong>سعة · بوليصة شحن</strong><span>${o ? fmtDate(o.date) : ''}</span></div>
    <div class="code">${esc(b.code)}</div>
    <dl>
      <dt>شركة الشحن</dt><dd>${esc(c?.name)}</dd>
      <dt>الراسل</dt><dd>${esc(m?.name)} · ${esc(m?.phone)}</dd>
      <dt>المستلم</dt><dd>${esc(b.recipient)} · ${esc(b.phone)}</dd>
      <dt>العنوان</dt><dd>${esc(b.zone)} · ${esc(b.address)}</dd>
      <dt>المحتوى</dt><dd>${esc(b.desc)} · ${num(b.weight)} كجم</dd>
      <dt>التحصيل</dt><dd>${money(b.cod)}</dd>
    </dl>
  </div>`;
});

// ----- الإدارة -----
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
  return `<h1>لوحة الإدارة</h1>
  <div class="stats">
    <div class="stat"><b>${num(bs.length)}</b><span>إجمالي الحجوزات</span></div>
    <div class="stat"><b>${num(fill)}٪</b><span>Fill rate (المحجوز ÷ المعروض)</span></div>
    <div class="stat"><b>${num(success)}٪</b><span>نسبة التسليم الناجح</span></div>
    <div class="stat"><b>${money(totalComm)}</b><span>العمولة المستحقة</span></div>
  </div>
  <form class="card row" data-form="settings">
    <label style="margin:0">نسبة العمولة ٪</label>
    <input name="commission" type="number" min="0" max="50" step="0.5" value="${DB.settings.commission}" style="width:100px">
    <button class="btn small">احفظ</button>
  </form>
  <h2>العمولة حسب شركة الشحن</h2>
  <div class="table-wrap"><table>
    <tr><th>شركة الشحن</th><th>حجوزات</th><th>اتسلمت</th><th>قيمة الشحن</th><th>العمولة</th></tr>
    ${byCarrier.map((r) => `<tr><td>${esc(r.c.name)}</td><td>${num(r.total)}</td><td>${num(r.del)}</td><td>${money(r.gmv)}</td><td>${money(r.comm)}</td></tr>`).join('')}
  </table></div>
  <h2>كل الحجوزات</h2>
  ${bs.length ? `<div class="table-wrap"><table>
    <tr><th>الكود</th><th>التاجر</th><th>شركة الشحن</th><th>الحالة</th><th>السعر</th></tr>
    ${bs.slice().reverse().map((b) => `<tr><td>${esc(b.code)}</td><td>${esc(merchant(b.merchantId)?.name)}</td><td>${esc(carrier(b.carrierId)?.name)}</td><td><span class="badge ${b.status}">${STATUS[b.status]}</span></td><td>${money(b.price)}</td></tr>`).join('')}
  </table></div>` : '<div class="empty">مفيش حجوزات لسه.</div>'}`;
});

// ---------- الأحداث ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'logout') { setSession(null); go('/'); return; }
  if (act === 'login') {
    setSession({ role: el.dataset.role, id: el.dataset.id || 'admin' });
    go('/' + el.dataset.role);
    return;
  }
  if (act === 'reset') {
    e.preventDefault();
    DB = seed(); save(); setSession(null); toast('رجعت البيانات التجريبية'); render();
    return;
  }
  if (act === 'stop-offer') {
    const o = offer(el.dataset.id);
    if (o) { o.active = false; save(); toast('العرض اتوقف'); render(); }
    return;
  }
  if (act === 'set-status') {
    const b = booking(el.dataset.id);
    const st = el.dataset.status;
    const s = getSession();
    if (!b || !s || s.role !== 'carrier' || b.carrierId !== s.id) return;
    const allowed = b.status === 'pending' ? ['accepted', 'rejected'] : (CARRIER_NEXT[b.status] || []);
    if (!allowed.includes(st)) { toast('الخطوة دي مش مسموحة'); return; }
    setStatus(b, st);
    toast(STATUS[st]);
    render();
    return;
  }
  if (act === 'cancel') {
    const b = booking(el.dataset.id);
    if (b && canCancel(b)) { setStatus(b, 'cancelled'); toast('الحجز اتلغى'); render(); }
    else toast('مينفعش تلغي بعد الـ cut-off');
    return;
  }
  if (act === 'print') { window.print(); }
});

document.addEventListener('change', (e) => {
  const f = e.target.closest('form[data-form="filter"]');
  if (!f) return;
  FILTER = { zone: f.zone.value, date: f.date.value };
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
    toast('أهلاً بيك');
    return;
  }

  if (kind === 'offer') {
    const s = getSession();
    const zones = new FormData(f).getAll('zones');
    if (!zones.length) { toast('اختار منطقة واحدة على الأقل'); return; }
    if (v.slotTo <= v.slotFrom) { toast('معاد نهاية التوصيل لازم يكون بعد البداية'); return; }
    const cutoffAt = new Date(v.cutoff);
    if (cutoffAt <= now()) { toast('آخر معاد للحجز لازم يكون في المستقبل'); return; }
    if (cutoffAt > new Date(v.date + 'T' + v.slotFrom)) { toast('آخر معاد للحجز لازم يكون قبل بداية التوصيل'); return; }
    DB.offers.push({
      id: uid('off'), carrierId: s.id, date: v.date, zones, slotFrom: v.slotFrom, slotTo: v.slotTo,
      capacity: Number(v.capacity), price: Number(v.price), cutoffAt: cutoffAt.toISOString(),
      maxWeight: Number(v.maxWeight), returnFee: Number(v.returnFee), active: true, createdAt: new Date().toISOString()
    });
    save(); toast('العرض اتنشر'); go('/carrier');
    return;
  }

  if (kind === 'book') {
    const s = getSession();
    const o = offer(f.dataset.offer);
    if (!o) { toast('العرض مش موجود'); return; }
    const err = canBook(o, { zone: v.zone, weight: v.weight });
    if (err) { toast(err); return; }
    const b = {
      id: uid('bk'), code: trackingCode(), offerId: o.id, carrierId: o.carrierId, merchantId: s.id,
      recipient: v.recipient.trim(), phone: v.phone.trim(), zone: v.zone, address: v.address.trim(),
      cod: Number(v.cod), weight: Number(v.weight), desc: v.desc.trim(), price: o.price,
      status: 'pending', history: [{ status: 'pending', at: new Date().toISOString() }], createdAt: new Date().toISOString()
    };
    DB.bookings.push(b); save();
    toast('الحجز اتبعت لشركة الشحن');
    go('/merchant/bookings');
    return;
  }

  if (kind === 'settings') {
    DB.settings.commission = Number(v.commission);
    save(); toast('اتحفظت'); render();
  }
});

render();
