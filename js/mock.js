// وضع التجربة (?mock=1): بيانات وهمية بنفس قوانين السيرفر — للتجربة والعرض بس
(function () {
  if (!/[?&]mock=1/.test(location.search) && !(window.FOURAT && window.FOURAT.MOCK)) return;
  const K = 'fourat.mockdb.v1';
  const uid = () => 'm' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const now = () => new Date().toISOString();
  const CENTER = [34.3684, 41.9829];
  function seed() {
    const P = (id, phone, name, admin) => ({ id, phone, name, is_admin: !!admin, blocked: false, created_at: now() });
    const db = {
      settings: { commission_rate: 0.05, service_fee: 250, delivery_base: 1000, delivery_step_m: 500, delivery_step_fee: 250, delivery_max: 3000, dispatch_queue: true, city_center: { lat: CENTER[0], lng: CENTER[1] }, city_radius_m: 3000, ordering_open: true, pay_master: '1831320120' },
      profiles: [P('u-admin', '9647700000001', 'عبد', true), P('u-cust', '9647700000002', 'أحمد'), P('u-shop', '9647700000003', 'أبو علي'),
        P('u-drv', '9647700000004', 'علي'), P('u-shop2', '9647700000005', 'أم سارة'), P('u-drv2', '9647700000006', 'عمر')],
      addresses: [{ id: 'a1', user_id: 'u-cust', label: 'البيت', lat: 34.3701, lng: 41.9805, landmark: 'يم المدرسة، باب أخضر', is_default: true, created_at: now() }],
      shops: [
        { id: 's1', owner_id: 'u-shop', name: 'مشويات الديرة', type: 'restaurant', owner_name: 'أبو علي', phone: '9647700000003', lat: 34.369, lng: 41.984, status: 'active', is_open: true, prep_minutes: 15, open_time: '10:00', close_time: '23:00', open_days: [0, 1, 2, 3, 4, 5, 6], sort: 1, rating_sum: 47, rating_count: 10, created_at: now(), logo_url: null, cover_url: null },
        { id: 's2', owner_id: 'u-shop2', name: 'حلويات النخلة', type: 'restaurant', owner_name: 'أم سارة', phone: '9647700000005', lat: 34.372, lng: 41.979, status: 'active', is_open: true, prep_minutes: 10, open_time: '09:00', close_time: '23:00', open_days: [0, 1, 2, 3, 4, 5, 6], sort: 2, rating_sum: 0, rating_count: 0, created_at: now() },
        { id: 's3', owner_id: 'u-admin', name: 'أسواق النخلة', type: 'market', owner_name: 'حسن', phone: '9647700000009', lat: 34.366, lng: 41.987, status: 'active', is_open: true, prep_minutes: 10, sort: 3, rating_sum: 0, rating_count: 0, created_at: now() },
        { id: 's4', owner_id: 'u-x', name: 'كوزمتك الورد', type: 'cosmetics', owner_name: 'نور', phone: '9647700000010', lat: 34.371, lng: 41.990, status: 'active', is_open: false, prep_minutes: 10, sort: 4, rating_sum: 0, rating_count: 0, created_at: now() },
        { id: 's5', owner_id: 'u-y', name: 'فرن الصباح', type: 'restaurant', owner_name: 'محمود', phone: '9647700000011', lat: 34.367, lng: 41.982, status: 'pending', is_open: false, prep_minutes: 15, sort: 0, rating_sum: 0, rating_count: 0, created_at: now() }
      ],
      categories: [{ id: 'c1', shop_id: 's1', name: 'مشويات', sort: 1 }, { id: 'c2', shop_id: 's1', name: 'سندويچات', sort: 2 }, { id: 'c3', shop_id: 's1', name: 'مشروبات', sort: 3 },
        { id: 'c4', shop_id: 's2', name: 'كيك', sort: 1 }, { id: 'c5', shop_id: 's3', name: 'خضار وفواكه', sort: 1 }, { id: 'c6', shop_id: 's3', name: 'منظفات', sort: 2 }],
      products: [
        { id: 'p1', shop_id: 's1', category_id: 'c1', name: 'كباب لحم', description: 'نفر كامل ويّا خبز وخضرة', price: 8000, available: true, sort: 1 },
        { id: 'p2', shop_id: 's1', category_id: 'c1', name: 'تكة دجاج', description: 'نفر', price: 7000, available: true, sort: 2 },
        { id: 'p3', shop_id: 's1', category_id: 'c1', name: 'معلاگ', price: 6000, available: false, sort: 3 },
        { id: 'p4', shop_id: 's1', category_id: 'c2', name: 'لفة كباب', price: 3000, available: true, sort: 1 },
        { id: 'p5', shop_id: 's1', category_id: 'c3', name: 'لبن', price: 500, available: true, sort: 1 },
        { id: 'p6', shop_id: 's2', category_id: 'c4', name: 'كيك شوكولاتة', price: 15000, available: true, sort: 1 },
        { id: 'p7', shop_id: 's3', category_id: 'c5', name: 'طماطة كيلو', price: 1000, available: true, sort: 1 },
        { id: 'p8', shop_id: 's3', category_id: 'c6', name: 'مسحوق غسيل', price: 4500, available: true, sort: 1 }
      ],
      promos: [{ id: 'pr1', shop_id: 's1', badge: 'خصم 20%', line: 'على كل المشويات', featured: true, active: true, sort: 1 },
        { id: 'pr2', shop_id: 's2', badge: 'توصيل مجاني', line: 'لحد السبت', featured: false, active: true, sort: 2 },
        { id: 'pr3', shop_id: 's3', badge: 'خصم 10%', line: 'على المنظفات', featured: false, active: true, sort: 3 }],
      drivers: [{ id: 'u-drv', full_name: 'علي حسن', vehicle: 'motorbike', status: 'active', deposit_paid: true, online: false, last_lat: 34.368, last_lng: 41.986, created_at: now() },
        { id: 'u-drv2', full_name: 'عمر خالد', vehicle: 'car', status: 'pending', deposit_paid: false, online: false, created_at: now(), id_card_url: 'x', residence_url: 'x', vehicle_url: 'x' }],
      orders: [], order_items: [], order_asks: [], offers: [], session: null
    };
    return db;
  }
  let db; try { db = JSON.parse(localStorage.getItem(K)) || seed() } catch (e) { db = seed() }
  // نسخة التجربة (مو ?mock=1 مال الفحص): الحسابات الجاهزة إلها كلمة مرور 123456، حتى الدخول يبين مثل الحقيقي
  const PREVIEW = !!(window.FOURAT && window.FOURAT.MOCK) && !/[?&]mock=1/.test(location.search);
  if (PREVIEW && !db.pwSeed) { db.profiles.forEach(p => { if (/^964770000000[0-9]$/.test(p.phone) && !p.pw) p.pw = '123456' }); db.pwSeed = true }
  db.order_asks = db.order_asks || []; db.banners = db.banners || []; db.payments = db.payments || []; db.support = db.support || []; db.payNo = db.payNo || 0;
  db.profiles.forEach(p => { p.staff_perms = p.staff_perms || [] });
  db.orders.forEach(o => { if (o.app_cash == null) { o.discount = o.discount || 0; o.disc_shop = o.disc_shop || 0; o.shop_cash = o.items_total - o.disc_shop; o.app_cash = o.service_fee - o.discount + o.disc_shop } });
  db.shop_staff = db.shop_staff || [];
  db.shift_bookings = db.shift_bookings || [];
  db.shift_slots = db.shift_slots || [0, 1, 2, 3, 4, 5, 6].flatMap(d => [{ id: 'sl' + d + 'a', dow: d, starts: '10:00', ends: '16:00', capacity: 3, active: true }, { id: 'sl' + d + 'b', dow: d, starts: '16:00', ends: '23:00', capacity: 3, active: true }]);
  const save = () => { try { localStorage.setItem(K, JSON.stringify(db)) } catch (e) { } };
  save();
  const subs = [];
  function emit(table, row, type) {
    subs.forEach(s => {
      if (s.table !== table) return;
      if (s.filter) { const m = s.filter.match(/^(\w+)=eq\.(.+)$/); if (m && String(row[m[1]]) !== m[2]) return; }
      setTimeout(() => s.cb({ eventType: type || 'UPDATE', new: row, old: row }), 30);
    });
  }
  const me = () => db.profiles.find(p => p.id === db.session);
  const err = m => { throw new Error(m) };
  const wait = (ms) => new Promise(r => setTimeout(r, ms || 120));
  const clone = o => JSON.parse(JSON.stringify(o));
  const isOwner = () => !!(me() && me().is_admin);
  const fmtN = n => Number(n || 0).toLocaleString('en-US');
  db.audit = db.audit || []; db.broadcasts = db.broadcasts || []; db.auditNo = db.auditNo || 0;
  db.coupons = db.coupons || [
    { id: 'cp1', code: 'FURAT10', title: 'خصم فرات', kind: 'pct', value: 10, max_off: 2000, min_order: 5000, shop_id: null, shop_type: null, shop_pct: 0, uses_limit: null, per_user: 1, first_only: false, for_user: null, listed: true, starts_at: null, ends_at: null, active: true, created_at: now() },
    { id: 'cp2', code: null, title: 'توصيل مجاني من الديرة', kind: 'free', value: 0, max_off: null, min_order: 8000, shop_id: 's1', shop_type: null, shop_pct: 0, uses_limit: null, per_user: 5, first_only: false, for_user: null, listed: true, starts_at: null, ends_at: null, active: true, created_at: now() },
    { id: 'cp3', code: 'HALA', title: 'أهلاً بيك بفرات', kind: 'amt', value: 3000, max_off: null, min_order: 10000, shop_id: null, shop_type: null, shop_pct: 0, uses_limit: 100, per_user: 1, first_only: true, for_user: null, listed: true, starts_at: null, ends_at: null, active: true, created_at: now() }];
  const cpText = c => c.kind === 'pct' ? 'خصم ' + c.value + '%' + (c.max_off ? ' لحد ' + fmtN(c.max_off) : '') : c.kind === 'amt' ? 'خصم ' + fmtN(c.value) + ' د.ع' : 'توصيل مجاني';
  const cpAmounts = (c, sub, f) => { let off = c.kind === 'pct' ? Math.floor(sub * c.value / 100 / 250) * 250 : c.kind === 'amt' ? Math.min(c.value, sub) : f; if (c.kind === 'pct' && c.max_off) off = Math.min(off, c.max_off); off = Math.max(0, off || 0); return { off, shop_part: c.shop_pct >= 100 ? off : Math.floor(off * c.shop_pct / 100 / 250) * 250 } };
  const cpUsed = (c, uid) => db.orders.filter(o => o.coupon_id === c.id && !['rejected', 'cancelled'].includes(o.status) && (!uid || o.customer_id === uid)).length;
  function cpErr(c, shopId, uid, sub, f) {
    if (!c || !c.active || (c.for_user && c.for_user !== uid)) return 'الكود غلط أو موقوف';
    if (c.starts_at && new Date(c.starts_at) > Date.now()) return 'الكود يشتغل من ' + new Date(c.starts_at).toLocaleDateString('en-GB').slice(0, 5);
    if (c.ends_at && new Date(c.ends_at) < Date.now()) return 'الكود خلص وقته';
    const sh = db.shops.find(x => x.id === shopId) || {};
    if (c.shop_id && c.shop_id !== shopId) return 'هذا الكود لـ«' + ((db.shops.find(x => x.id === c.shop_id) || {}).name || 'محل ثاني') + '» بس';
    if (c.shop_type && c.shop_type !== sh.type) return 'هذا الكود ' + ({ restaurant: 'للمطاعم', market: 'للماركتات', cosmetics: 'لمحلات التجميل' }[c.shop_type] || 'لمحلات ثانية') + ' بس';
    if (sub < c.min_order) return 'الكود لطلب من ' + fmtN(c.min_order) + ' د.ع وفوگ (بلا التوصيل)';
    if (c.first_only && db.orders.some(o => o.customer_id === uid && o.status === 'delivered')) return 'الكود لأول طلب بس';
    if (c.uses_limit && cpUsed(c) >= c.uses_limit) return 'الكود خلص — انستعمل كله';
    if (cpUsed(c, uid) >= Math.max(1, c.per_user || 1)) return c.per_user > 1 ? 'استعملت هذا الكود ' + c.per_user + ' مرات' : 'استعملت هذا الكود قبل';
    if (cpAmounts(c, sub, f).off <= 0) return c.kind === 'free' ? 'التوصيل أصلاً بلا أجرة' : 'الطلب صغير على هذا الخصم';
    return null;
  }
  function cpPick(code, shopId, uid, sub, f) {
    code = String(code || '').trim().toUpperCase();
    if (code) { const c = db.coupons.find(x => x.code && x.code.toUpperCase() === code); const e = cpErr(c, shopId, uid, sub, f); if (e) return { err: e, off: 0, shop_part: 0 }; return Object.assign({ c }, cpAmounts(c, sub, f)) }
    let best = { off: 0, shop_part: 0 };
    db.coupons.filter(c => !c.code && c.active).forEach(c => { if (!cpErr(c, shopId, uid, sub, f)) { const a = cpAmounts(c, sub, f); if (a.off > best.off) best = Object.assign({ c }, a) } });
    return best;
  }
  db.errands = db.errands || [{ id: 'er1', no: 1, kind: 'buy', customer_id: 'u-x', customer_name: 'نور', customer_phone: '9647700000010', driver_id: null, status: 'pending', items: [{ t: 'خبز صمون ×10' }, { t: 'لبن كبير' }, { t: 'طبقة بيض' }], details: 'إذا ماكو لبن كبير جيب صغيرين', from_label: 'أي ماركت قريب', addr_lat: 34.3712, addr_lng: 41.9871, addr_label: 'البيت', addr_landmark: 'قرب الجامع', payer: 'me', budget: 8000, bill: null, delivery_fee: 1000, service_fee: 250, total: 1250, created_at: now(), service_settled: false }];
  db.errNo = db.errNo || 1;
  const erTot = e => { e.total = (e.bill || 0) + e.delivery_fee + e.service_fee; return e };
  const erMine = id => { const e = db.errands.find(x => x.id === id); if (!e) err('الطلب مو موجود'); return e };
  const erBusy = () => db.orders.some(o => o.driver_id === db.session && ['accepted', 'ready', 'picked'].includes(o.status)) || db.errands.some(e => e.driver_id === db.session && ['accepted', 'picked'].includes(e.status));
  const erDrv = id => { const e = erMine(id); if (e.driver_id !== db.session) err('هذا مو مشوارك'); return e };
  const erEmit = e => { save(); emit('errands', e, 'UPDATE'); return clone(e) };
  const money = o => { o.discount = o.discount || 0; o.disc_shop = o.disc_shop || 0; o.total = o.items_total + o.delivery_fee + o.service_fee - o.discount; o.shop_cash = o.items_total - o.disc_shop; o.app_cash = o.service_fee - o.discount + o.disc_shop; return o };
  const audit = (shop, kind, summary) => { const u = me(); if (!u) return; const role = u.is_admin ? 'الإدارة' : shop && db.shops.find(x => x.id === shop && x.owner_id === u.id) ? 'صاحب المحل' : shop && db.shop_staff && db.shop_staff.find(x => x.shop_id === shop && x.user_id === u.id) ? 'موظف المحل' : '';
    db.audit.unshift({ id: ++db.auditNo, at: now(), actor_name: u.name || u.phone, actor_role: role, shop_id: shop || null, kind, summary }); db.audit = db.audit.slice(0, 500) };
  const can = p => !!(me() && !me().blocked && (me().is_admin || (me().staff_perms || []).includes(p)));
  const isAdmin = () => !!(me() && (me().is_admin || (me().staff_perms || []).length));
  const staffOf = id => db.shop_staff.find(x => x.shop_id === id && x.user_id === db.session && x.active);
  const ownsShop = id => !!db.shops.find(s => s.id === id && s.owner_id === db.session) || !!(staffOf(id) && staffOf(id).is_manager);
  const shopCan = (id, p) => { if (ownsShop(id)) return true; const m = staffOf(id); if (!m) return false; return p === 'any' || (p === 'orders' && m.can_orders) || (p === 'menu' && m.can_menu) || (p === 'price' && m.can_menu && m.can_price) || (p === 'money' && m.can_money) };
  const bgNow = d => { const t = new Date((d || new Date()).getTime() + 3 * 36e5); return { ymd: t.toISOString().slice(0, 10), dow: t.getUTCDay(), min: t.getUTCHours() * 60 + t.getUTCMinutes() } };
  const wkStart = ymd => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10) };
  const ymdAdd = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) };
  const atBg = (ymd, hm) => new Date(ymd + 'T' + String(hm).slice(0, 5) + ':00+03:00');
  const activeDriver = () => !!db.drivers.find(d => d.id === db.session && d.status === 'active');
  function dist(a, b, c, d) { return App.distM(a, b, c, d) }
  function fee(lat, lng) {
    const st = db.settings, d = dist(st.city_center.lat, st.city_center.lng, lat, lng);
    if (d <= st.city_radius_m) return st.delivery_base;
    return Math.min(st.delivery_max, st.delivery_base + Math.ceil((d - st.city_radius_m) / st.delivery_step_m) * st.delivery_step_fee);
  }
  // نفس item_unit بالسيرفر: يرفض الاختيار الناقص أو الغلط
  function unitOf(p, sel) {
    sel = sel || [];
    sel.forEach(x => { if (!Array.isArray(x) || !(p.options || [])[x[0]] || !p.options[x[0]].items[x[1]]) err('خيارات الأكلة تغيّرت، شيلها من السلة وضيفها من جديد') });
    const u = App.optUnit(p, sel); if (u.missing) err('اختار ' + u.missing); return u;
  }
  function cleanOpts(p) {
    const out = [];
    (p.options || []).forEach(g => {
      if (!['size', 'pick', 'extra'].includes(g.t)) err('نوع خيار غلط');
      const items = (g.items || []).filter(i => String(i.n || '').trim()).map(i => ({ n: String(i.n).trim().slice(0, 40), p: Math.round(Number(i.p) || 0) }));
      if (!items.length) return;
      if (items.some(i => i.p < 0 || (g.t === 'size' && i.p <= 0))) err('اكتب سعر كل خيار');
      out.push({ t: g.t, name: String(g.name || '').trim().slice(0, 30) || err('اكتب اسم مجموعة الخيارات'), items });
    });
    if (out.filter(g => g.t === 'size').length > 1) err('مجموعة أحجام وحدة بس لكل أكلة');
    p.options = out; const sz = out.find(g => g.t === 'size'); if (sz) p.price = Math.min(...sz.items.map(i => i.p));
    return p;
  }
  function guard(orderId, role) {
    const o = db.orders.find(x => x.id === orderId); if (!o) err('الطلب مو موجود');
    if (role === 'shop' && !ownsShop(o.shop_id)) err('ما يصير');
    if (role === 'customer' && o.customer_id !== db.session) err('ما يصير');
    if (!['pending', 'accepted', 'ready'].includes(o.status)) err('الطلب طلع، ما يتعدّل هسه');
    db.order_asks.filter(a => a.order_id === orderId && a.status === 'pending' && new Date(a.expires_at) < Date.now()).forEach(a => { a.status = 'expired' });
    return o;
  }
  const left = (orderId, except) => db.order_items.filter(i => i.order_id === orderId && !i.removed && i.id !== except).length;
  function touch(o) { o.changed_at = now(); save(); emit('orders', o, 'UPDATE') }
  function recalc(o) {
    const its = db.order_items.filter(i => i.order_id === o.id && !i.removed);
    o.items_total = its.reduce((a, i) => a + i.price * i.qty, 0);
    const c = o.coupon_id && db.coupons.find(x => x.id === o.coupon_id);
    if (c) { const a = cpAmounts(c, o.items_total, o.delivery_fee); o.discount = a.off; o.disc_shop = a.shop_part }
    o.commission = Math.round((o.items_total - (o.disc_shop || 0)) * db.settings.commission_rate);
    money(o); sync(o); touch(o);
  }
  function statsFor(id) {
    const day = 864e5, t = Date.now();
    const rated = db.orders.filter(o => o.driver_id === id && o.driver_rating && o.driver_rate_reason !== 'shop' && t - new Date(o.delivered_at).getTime() < 60 * day)
      .sort((a, b) => String(b.delivered_at).localeCompare(String(a.delivered_at))).slice(0, 29);
    const took = db.orders.filter(o => o.driver_id === id && ['delivered', 'cancelled'].includes(o.status) && t - new Date(o.assigned_at || o.created_at).getTime() < 30 * day);
    const del = took.filter(o => o.status === 'delivered').length, comp = took.length ? del / took.length : 1;
    const avg = rated.length ? rated.reduce((a, o) => a + o.driver_rating, 0) / rated.length : 0;
    const level = del >= 10 && comp >= .95 && (rated.length < 5 || avg >= 4.5) ? 'gold' : del >= 3 && comp >= .9 && (rated.length < 5 || avg >= 4) ? 'silver' : 'bronze';
    return { level, rating: Math.round(avg * 100) / 100, ratings: rated.length, deliveries30: del, completion: Math.round(comp * 100) };
  }
  function withItems(o) { const x = clone(o); x.order_items = db.order_items.filter(i => i.order_id === o.id).map(clone); x.order_asks = db.order_asks.filter(a => a.order_id === o.id).map(clone); const s = db.shops.find(s => s.id === o.shop_id); x.shops = s ? clone(s) : null; return x }
  function holder(f) {
    if (!f.queue || !f.queue.length || !f.q_until) return null;
    const u = new Date(f.q_until).getTime(), t = Date.now(), ep = t < u ? f.q_pos : f.q_pos + 1 + Math.floor((t - u) / 20000);
    return ep < f.queue.length ? f.queue[ep] : null;
  }
  function sync(o) {
    const prev = db.offers.find(f => f.order_id === o.id);
    db.offers = db.offers.filter(f => f.order_id !== o.id);
    if (!o.driver_id && (o.status === 'accepted' || o.status === 'ready')) {
      const s = db.shops.find(s => s.id === o.shop_id);
      const f = { order_id: o.id, shop_id: s.id, shop_name: s.name, shop_lat: s.lat, shop_lng: s.lng, addr_lat: o.addr_lat, addr_lng: o.addr_lng, addr_label: o.addr_label, delivery_fee: o.delivery_fee, total: o.total, items_count: db.order_items.filter(i => i.order_id === o.id && !i.removed).reduce((a, i) => a + i.qty, 0), ready_by: new Date(new Date(o.accepted_at || now()).getTime() + (o.prep_minutes || 15) * 60000).toISOString(), created_at: now() };
      if (prev && prev.queue) { f.queue = prev.queue; f.q_pos = prev.q_pos; f.q_until = prev.q_until }
      else if (db.settings.dispatch_queue !== false) {
        const rank = { gold: 0, silver: 1 }, last = id => db.orders.filter(x => x.driver_id === id && x.status === 'delivered').map(x => x.delivered_at).sort().pop() || '';
        const q = db.drivers.filter(d => d.status === 'active' && d.online && !db.orders.some(x => x.driver_id === d.id && ['accepted', 'ready', 'picked'].includes(x.status)))
          .sort((a, b) => ((rank[a.level] ?? 2) - (rank[b.level] ?? 2)) || last(a.id).localeCompare(last(b.id))).slice(0, 3).map(d => d.id);
        if (q.length) { f.queue = q; f.q_pos = 0; f.q_until = new Date(Date.now() + 20000).toISOString() }
      }
      db.offers.push(f); emit('order_offers', f, 'INSERT');
    } else emit('order_offers', { order_id: o.id }, 'DELETE');
  }
  function upd(o, patch) { Object.assign(o, patch); money(o); sync(o); save(); emit('orders', o, 'UPDATE'); return clone(o) }

  const M = {
    async sendCode(phone) { await wait(300); if (!phone) err('رقم غلط'); return { test_code: '1234' } },
    async quickLogin(phone) { return M.verifyCode(phone, '1234') },
    // الدخول بالإيميل (الرمز بالتجربة 123456)
    async emailCode(email, create) { await wait(300); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email || '')) err('اكتب الإيميل صحيح، مثل ali@gmail.com أو ali@icloud.com'); if (create === false && !db.profiles.find(x => x.email === email)) err('هذا الإيميل ما مسجّل — دوس «سجّل هسه» وسوّي حساب'); return { test_code: '123456' } },
    async verifyEmail(email, code, kind) {
      await wait(300); if (code !== '123456') err('الرمز غلط أو انتهى — اطلب رمز جديد');
      let p = db.profiles.find(x => x.email === email);
      if (!p) { const pend = (db.pendingSign || {})[email]; p = { id: uid(), email, phone: null, name: pend ? pend.name : null, pw: pend ? pend.pw : null, is_admin: false, blocked: false, created_at: now() }; db.profiles.push(p) }
      else if (kind === 'signup' && (db.pendingSign || {})[email] && !p.pw) p.pw = db.pendingSign[email].pw;
      if (db.pendingSign) delete db.pendingSign[email];
      db.session = p.id; save(); return true;
    },
    async emailLogin(email, pw) { await wait(250); const p = db.profiles.find(x => x.email === email); if (!p || !p.pw || p.pw !== pw) err('الإيميل أو كلمة المرور غلط — إذا دخلت قبل بالرمز، دوس «نسيت كلمة المرور؟»'); db.session = p.id; save(); return true },
    async emailSignUp(email, pw, name) {
      await wait(300); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email || '')) err('اكتب الإيميل صحيح، مثل ali@gmail.com أو ali@icloud.com');
      if ((pw || '').length < 6) err('كلمة المرور لازم 6 حروف أو أرقام على الأقل');
      if (db.profiles.find(x => x.email === email)) err('هذا الإيميل مسجّل من قبل — ادخل بكلمة المرور، أو دوس «نسيت كلمة المرور؟»');
      db.pendingSign = db.pendingSign || {}; db.pendingSign[email] = { pw, name }; save(); return { test_code: '123456' };
    },
    async resendSignup() { await wait(200); return { test_code: '123456' } },
    async setMyPhone(phone, name) {
      const u = me(); if (!u) err('لازم تسجّل دخول');
      let d = String(phone || '').replace(/\D/g, '').replace(/^(00)?964/, '').replace(/^0/, '');
      if (d.length !== 10 || d[0] !== '7') err('اكتب رقم موبايل عراقي صحيح، مثل 0770 123 4567');
      const ph = '964' + d, nm = (name || '').trim();
      const other = db.profiles.find(x => x.phone === ph && x.id !== u.id);
      if (other) {
        // نسخة التجربة بس: الحسابات الجاهزة (0001–0004) تنربط بالإيميل حتى تجرّب الإدارة والمحل والسائق
        if (!other.email && /^964770000000\d$/.test(ph) && !u.phone) { other.email = u.email; if (u.pw) other.pw = u.pw; db.profiles = db.profiles.filter(x => x !== u); db.session = other.id; save(); return clone(other) }
        err('هذا الرقم مسجّل بحساب ثاني — إذا هو رقمك، احجي ويّا إدارة فرات');
      }
      u.phone = ph; if (nm) u.name = nm; save(); return clone(u);
    },
    async verifyCode(phone, code) {
      await wait(300); if (code !== '1234') err('الرمز غلط');
      let p = db.profiles.find(x => x.phone === phone);
      if (!p) { p = { id: uid(), phone, name: null, is_admin: false, blocked: false, created_at: now() }; db.profiles.push(p) }
      db.session = p.id; save(); return true;
    },
    // كلمة المرور (نفس السيرفر): الحسابات الجاهزة بالتجربة معفية لحد ما تصفّرها الإدارة
    async loginState(phone) { await wait(150); const p = db.profiles.find(x => x.phone === phone); return !p ? 'new' : p.pw ? 'set' : 'none' },
    async passLogin(phone, pw) { await wait(250); const p = db.profiles.find(x => x.phone === phone); if (!p || p.pw !== pw) err('كلمة المرور غلط'); db.session = p.id; save(); return true },
    async setPassword(pw) { if (!me()) err('لازم تسجّل دخول'); if ((pw || '').length < 6) err('كلمة المرور لازم 6 حروف أو أرقام على الأقل'); me().pw = pw; me().pwReset = false; save(); return true },
    async deleteMyAccount() {
      const u = me(); if (!u) err('لازم تسجّل دخول'); if (u.is_admin) err('حساب المؤسس ما ينحذف');
      if (db.shops.some(s => s.owner_id === u.id && s.status !== 'rejected')) err('عندك محل بفرات — احجي ويّانا حتى نسكّر المحل ونسدّد الحساب، وبعدين نحذف حسابك');
      if (db.orders.some(o => (o.customer_id === u.id || o.driver_id === u.id) && ['pending', 'accepted', 'ready', 'picked'].includes(o.status))) err('عندك طلب بعده ما خلص — انتظر لحد ما يوصل');
      db.addresses = db.addresses.filter(a => a.user_id !== u.id); db.orders.forEach(o => { if (o.customer_id === u.id) { o.customer_name = 'زبون محذوف'; o.customer_phone = null } });
      Object.assign(u, { name: 'حساب محذوف', phone: 'deleted-' + u.id, blocked: true, pw: null }); audit(null, 'person', 'حساب انحذف بطلب صاحبه'); db.session = null; save();
    },
    async myPwSet() { const u = me(); if (!u) return false; return !!u.pw || (/^964770000000[0-9]$/.test(u.phone) && !u.pwReset) },
    async resetPassword(id) { if (!isOwner()) err('للمؤسس بس'); const p = db.profiles.find(x => x.id === id); if (!p || p.is_admin) err('ما يصير'); p.pw = null; p.pwReset = true; audit(null, 'person', 'صفّر كلمة مرور ' + (p.name || p.phone)); save() },
    async session() { return db.session ? { id: db.session } : null },
    async signOut() { db.session = null; save() },
    async profile() { return me() ? clone(me()) : null },
    async setName(name) { me().name = name; save() },
    async settings() { return clone(db.settings) },
    async addresses() { return clone(db.addresses.filter(a => a.user_id === db.session)) },
    async addAddress(a) { const r = Object.assign({ id: uid(), user_id: db.session, created_at: now(), is_default: true }, a); db.addresses.unshift(r); save(); return clone(r) },
    async shops() { await wait(); return clone(db.shops.filter(s => s.status === 'active').sort((a, b) => a.sort - b.sort)) },
    async shopById(id) { const s = db.shops.find(s => s.id === id && (s.status === 'active' || s.owner_id === db.session || isAdmin())); return s ? clone(s) : null },
    async menu(shopId) { await wait(); const own = shopCan(shopId, 'menu') || isAdmin(); return { cats: clone(db.categories.filter(c => c.shop_id === shopId).sort((a, b) => a.sort - b.sort)), prods: clone(db.products.filter(p => p.shop_id === shopId && (own || (!p.hidden && (p.review || 'ok') === 'ok'))).sort((a, b) => a.sort - b.sort)) } },
    async promos() { return db.promos.filter(p => p.active).map(p => Object.assign(clone(p), { shops: clone(db.shops.find(s => s.id === p.shop_id)) })) },
    async quote(shopId, items, lat, lng, code) {
      const sub = items.reduce((a, it) => { const p = db.products.find(p => p.id === it.product_id && p.shop_id === shopId); return a + (p ? unitOf(p, it.opts).unit * it.qty : 0) }, 0);
      const f = fee(lat, lng), cp = db.session ? cpPick(code, shopId, db.session, sub, f) : { off: 0 };
      return { items_total: sub, delivery_fee: f, service_fee: db.settings.service_fee, discount: cp.off, coupon: cp.c ? { code: cp.c.code, title: cp.c.title, auto: !cp.c.code } : null, coupon_err: cp.err || null, total: sub + f + db.settings.service_fee - cp.off };
    },
    async myCoupons(shopId) {
      const u = me(); if (!u) return []; const sh = db.shops.find(x => x.id === shopId);
      return clone(db.coupons.filter(c => c.active && (c.listed || c.for_user === u.id) && (!c.for_user || c.for_user === u.id) && (!c.starts_at || new Date(c.starts_at) <= Date.now()) && (!c.ends_at || new Date(c.ends_at) > Date.now())
        && (!shopId || ((!c.shop_id || c.shop_id === shopId) && (!c.shop_type || (sh && c.shop_type === sh.type))))
        && !(c.first_only && db.orders.some(o => o.customer_id === u.id && o.status === 'delivered')) && !(c.uses_limit && cpUsed(c) >= c.uses_limit) && cpUsed(c, u.id) < Math.max(1, c.per_user || 1))
        .map(c => { const s = db.shops.find(x => x.id === c.shop_id); return Object.assign({}, c, { text: cpText(c), auto: !c.code, mine: !!c.for_user, shop_name: s ? s.name : null, shop_logo: s ? s.logo_url : null }) }));
    },
    async search(text) {
      const nz = t => String(t || '').toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[\u064B-\u0652\u0640]/g, '');
      const q = nz(String(text || '').trim()); if (q.length < 2) return { shops: [], products: [] };
      const act = db.shops.filter(s => s.status === 'active');
      return clone({ shops: act.filter(s => nz(s.name).includes(q)).slice(0, 10).map(s => ({ id: s.id, name: s.name, type: s.type, logo_url: s.logo_url, is_open: s.is_open })),
        products: db.products.filter(p => !p.hidden && (p.review || 'ok') === 'ok' && act.some(s => s.id === p.shop_id) && (nz(p.name).includes(q) || nz(p.description).includes(q)))
          .sort((a, b) => (b.available - a.available) || (nz(b.name).startsWith(q) - nz(a.name).startsWith(q)) || a.name.length - b.name.length).slice(0, 40)
          .map(p => { const s = act.find(x => x.id === p.shop_id); return { id: p.id, name: p.name, price: p.price, was_price: p.was_price, image_url: p.image_url, available: p.available, shop_id: p.shop_id, shop_name: s.name, shop_logo: s.logo_url, shop_type: s.type } }) });
    },
    async topProducts(shopId, n) {
      const cnt = {}; db.orders.filter(o => o.status === 'delivered').forEach(o => db.order_items.filter(i => i.order_id === o.id && !i.removed && i.product_id).forEach(i => { cnt[i.product_id] = (cnt[i.product_id] || 0) + i.qty }));
      if (!Object.keys(cnt).length) db.products.forEach((p, i) => { cnt[p.id] = 10 - i });  // تجربة: ماكو طلبات بعد
      return clone(Object.entries(cnt).map(([id, sold]) => ({ p: db.products.find(p => p.id === id), sold })).filter(x => x.p && !x.p.hidden && x.p.available && (!shopId || x.p.shop_id === shopId))
        .sort((a, b) => b.sold - a.sold).slice(0, n || 12).map(x => { const s = db.shops.find(y => y.id === x.p.shop_id) || {}; return { id: x.p.id, name: x.p.name, price: x.p.price, was_price: x.p.was_price, image_url: x.p.image_url, shop_id: x.p.shop_id, shop_name: s.name, shop_logo: s.logo_url, sold: x.sold } }));
    },
    async placeOrder(shopId, items, addr, note, when, code) {
      await wait(400); const u = me(); if (!u) err('لازم تسجّل دخول');
      if (!db.settings.ordering_open) err('الطلبات مسدودة هسه');
      const s = db.shops.find(s => s.id === shopId); if (!s || s.status !== 'active') err('المحل مو موجود');
      if (!s.is_open) err('المحل مسدود هسه'); if (s.owner_id === u.id) err('ما تگدر تطلب من محلك');
      if (!when) { if (!App.shopOpenAt(s, new Date())) err(s.pre_closed !== false || s.pre_sched !== false ? 'المحل مسدود هسه — تگدر تحجز لوقت يكون مفتوح بيه' : 'المحل مسدود هسه') }
      else { if (s.pre_closed === false && s.pre_sched === false) err('هذا المحل ما ياخذ طلبات محجوزة'); if (s.pre_sched === false && App.shopOpenAt(s, new Date())) err('هذا المحل ما ياخذ حجز بموعد — اطلب هسه'); const w = new Date(when); if (w < Date.now() + 20 * 6e4) err('اختار وقت بعد 20 دقيقة على الأقل'); if (w > Date.now() + 2 * 864e5) err('تگدر تحجز لحد يومين بس'); if (!App.shopOpenAt(s, w)) err('المحل مسدود بهذا الوقت') }
      let sub = 0; items.forEach(it => { const p = db.products.find(p => p.id === it.product_id && p.shop_id === shopId); if (!p || p.hidden || (p.review || 'ok') !== 'ok') err('أكلة مو موجودة'); if (!p.available) err('«' + p.name + '» خلصانة هسه'); const u = unitOf(p, it.opts); sub += u.unit * it.qty });
      const num = db.orders.filter(o => o.shop_id === shopId).reduce((a, o) => Math.max(a, o.number), 0) + 1;
      const o = { id: uid(), number: num, customer_id: u.id, shop_id: shopId, driver_id: null, status: 'pending', customer_name: u.name, customer_phone: u.phone, addr_lat: addr.lat, addr_lng: addr.lng, addr_label: addr.label, addr_landmark: addr.landmark, note: note || null, items_total: sub, delivery_fee: fee(addr.lat, addr.lng), service_fee: db.settings.service_fee, commission: Math.round(sub * db.settings.commission_rate), prep_minutes: null, created_at: now(), shop_cash_paid: false, commission_settled: false, service_settled: false, rating: null };
      const cp = cpPick(code, shopId, u.id, sub, o.delivery_fee); if (cp.err) err(cp.err);
      if (cp.c) { o.coupon_id = cp.c.id; o.coupon_code = cp.c.code; o.coupon_title = cp.c.title; o.discount = cp.off; o.disc_shop = cp.shop_part; o.commission = Math.round((sub - cp.shop_part) * db.settings.commission_rate) }
      money(o); o.scheduled_for = when ? new Date(when).toISOString() : null;
      db.orders.unshift(o);
      items.forEach(it => { const p = db.products.find(p => p.id === it.product_id); const u = unitOf(p, it.opts); db.order_items.push({ id: uid(), order_id: o.id, product_id: p.id, name: p.name, price: u.unit, qty: it.qty, note: it.note || null, options: u.label }) });
      save(); emit('orders', o, 'INSERT'); return clone(o);
    },
    // ── تعديل الطلب (نفس قواعد السيرفر) ──
    async itemCheck(id, on) { const it = db.order_items.find(i => i.id === id); const o = guard(it && it.order_id, 'shop'); it.checked = !!on && !it.removed; touch(o) },
    async itemQty(id, qty) {
      const it = db.order_items.find(i => i.id === id); if (!it || it.removed) err('المادة مو موجودة'); const o = guard(it.order_id, 'shop');
      if (qty >= it.qty) err('تگدر تنقّص بس');
      if (qty < 1) { if (left(o.id, it.id) === 0) err('هاي آخر مادة بالطلب — ارفض الطلب بدالها'); it.removed = true; it.checked = false } else it.qty = qty;
      db.order_asks.filter(a => a.item_id === id && ['pending', 'replied'].includes(a.status)).forEach(a => { a.status = 'cancelled'; a.answered_at = now() });
      recalc(o);
    },
    async itemAsk(id, msg, alt, qty, opts) {
      const it = db.order_items.find(i => i.id === id); if (!it || it.removed) err('المادة مو موجودة'); const o = guard(it.order_id, 'shop');
      msg = (msg || '').trim().slice(0, 300) || null; if (!alt && !msg) err('اكتب للزبون أو ضيف بديل');
      let p = null, u = null;
      if (alt) { p = db.products.find(x => x.id === alt && x.shop_id === o.shop_id); if (!p || p.hidden) err('البديل مو موجود'); if (!p.available) err('«' + p.name + '» خلصانة هم'); u = unitOf(p, opts) }
      db.order_asks.filter(a => a.item_id === id && ['pending', 'replied'].includes(a.status)).forEach(a => { a.status = 'cancelled'; a.answered_at = now() });
      const a = { id: uid(), order_id: o.id, item_id: id, kind: 'missing', message: msg, prod_id: p && p.id, prod_name: p && p.name, prod_price: u && u.unit, prod_options: u && u.label, prod_qty: p ? (qty || 1) : null, custom: false, status: 'pending', reply: null, created_at: now(), expires_at: new Date(Date.now() + 5 * 6e4).toISOString(), answered_at: null };
      db.order_asks.push(a); touch(o); return clone(a);
    },
    async addPropose(orderId, d) {
      const o = guard(orderId, 'shop'); const qty = d.qty || 1; if (qty < 1 || qty > 20) err('عدد غلط');
      if (db.order_asks.filter(a => a.order_id === orderId && a.kind === 'add' && a.status === 'pending').length >= 5) err('أكو 5 اقتراحات تنتظر الزبون');
      let a;
      if (d.prod) { const p = db.products.find(x => x.id === d.prod && x.shop_id === o.shop_id); if (!p || p.hidden) err('المادة مو موجودة'); if (!p.available) err('«' + p.name + '» خلصانة'); const u = unitOf(p, d.opts); a = { prod_id: p.id, prod_name: p.name, prod_price: u.unit, prod_options: u.label, custom: false } }
      else { const n = String(d.name || '').trim().slice(0, 60); if (n.length < 2) err('اكتب اسم المادة'); if (!(d.price >= 250 && d.price <= 500000)) err('سعر غلط'); a = { prod_id: null, prod_name: n, prod_price: d.price, prod_options: null, custom: true } }
      a = Object.assign(a, { id: uid(), order_id: orderId, item_id: null, kind: 'add', message: (d.msg || '').trim() || null, prod_qty: qty, status: 'pending', reply: null, created_at: now(), expires_at: new Date(Date.now() + 5 * 6e4).toISOString(), answered_at: null });
      db.order_asks.push(a); touch(o); return clone(a);
    },
    async askCancel(id) { const a = db.order_asks.find(x => x.id === id); if (!a) err('مو موجود'); const o = guard(a.order_id, 'shop'); if (['pending', 'replied'].includes(a.status)) { a.status = 'cancelled'; a.answered_at = now() } touch(o) },
    async askAnswer(id, choice, reply) {
      const a = db.order_asks.find(x => x.id === id); if (!a) err('مو موجود'); const o = guard(a.order_id, 'customer');
      if (a.status === 'expired') err('خلص الوقت'); if (!['pending', 'replied'].includes(a.status)) err('انجاوب قبل');
      const add = (by) => db.order_items.push({ id: uid(), order_id: o.id, product_id: a.prod_id, name: a.prod_name, price: a.prod_price, qty: a.prod_qty, note: null, options: a.prod_options, checked: false, removed: false, added_by: by, custom: !!a.custom });
      if (choice === 'reply') { const t = String(reply || '').trim().slice(0, 300); if (!t) err('اكتب ردّك'); a.status = 'replied'; a.reply = t }
      else if (a.kind === 'missing' && choice === 'remove') { if (left(o.id, a.item_id) === 0) err('هاي آخر مادة — إذا ما تريد الطلب اتصل بالمحل'); const it = db.order_items.find(i => i.id === a.item_id); it.removed = true; it.checked = false; a.status = 'removed' }
      else if (a.kind === 'missing' && choice === 'accept') { if (!a.prod_name) err('ماكو بديل'); const it = db.order_items.find(i => i.id === a.item_id); it.removed = true; it.checked = false; add('shop'); a.status = 'accepted' }
      else if (a.kind === 'add' && choice === 'accept') { add('shop'); a.status = 'accepted' }
      else if (a.kind === 'add' && choice === 'decline') a.status = 'declined';
      else err('اختيار غلط');
      a.answered_at = now(); recalc(o); return clone(a);
    },
    async custAdd(orderId, prod, qty, opts) {
      const o = guard(orderId, 'customer'); if (!(qty >= 1 && qty <= 20)) err('عدد غلط');
      const p = db.products.find(x => x.id === prod && x.shop_id === o.shop_id); if (!p || p.hidden) err('المادة مو موجودة'); if (!p.available) err('«' + p.name + '» خلصانة هسه');
      const u = unitOf(p, opts); db.order_items.push({ id: uid(), order_id: o.id, product_id: p.id, name: p.name, price: u.unit, qty, note: null, options: u.label, checked: false, removed: false, added_by: 'customer', custom: false });
      recalc(o);
    },
    async myOrders() { return db.orders.filter(o => o.customer_id === db.session).map(withItems) },
    async orderById(id) { const o = db.orders.find(o => o.id === id); return o ? withItems(o) : null },
    async cancelOrder(id) { const o = db.orders.find(o => o.id === id && o.customer_id === db.session && o.status === 'pending'); if (!o) err('ما يصير تلغيه هسه'); return upd(o, { status: 'cancelled', cancelled_at: now() }) },
    async rate(id, n) { const o = db.orders.find(o => o.id === id && o.customer_id === db.session && o.status === 'delivered' && !o.rating); if (!o) err('ما يصير'); o.rating = n; const s = db.shops.find(s => s.id === o.shop_id); s.rating_sum += n; s.rating_count++; save() },
    async contacts(id) { const o = db.orders.find(o => o.id === id); const s = db.shops.find(s => s.id === o.shop_id); const d = db.drivers.find(d => d.id === o.driver_id); const dp = d && db.profiles.find(p => p.id === d.id); return { shop_name: s.name, shop_phone: s.phone, shop_lat: s.lat, shop_lng: s.lng, driver_name: d && d.full_name, driver_vehicle: d && d.vehicle, driver_phone: dp && dp.phone, driver_lat: d && d.last_lat, driver_lng: d && d.last_lng, driver_box_ok: !!(d && (db.boxes || []).some(b => b.driver_id === d.id && b.status === 'ok' && new Date(b.created_at).toDateString() === new Date().toDateString())) } },
    async myShop() { const s = db.shops.find(s => s.owner_id === db.session); return s ? clone(s) : null },
    async createShop(d) { const s = Object.assign({ id: uid(), owner_id: db.session, status: 'pending', is_open: false, prep_minutes: 15, open_time: '10:00', close_time: '23:00', open_days: [0, 1, 2, 3, 4, 5, 6], sort: 0, rating_sum: 0, rating_count: 0, created_at: now() }, d, { status: 'pending' }); db.shops.push(s); save(); return clone(s) },
    async shopSetLocation(id, lat, lng) { const s = db.shops.find(s => s.id === id); if (!ownsShop(id)) err('بس صاحب المحل أو المدير'); if (App.distM(34.3684, 41.9829, lat, lng) > 5000) err('هذا المكان برّا عانة'); s.lat = lat; s.lng = lng; audit(id, 'shop', 'غيّر مكان المحل على الخريطة'); save() },
    async updateShop(id, patch) { const s = db.shops.find(s => s.id === id); if (!ownsShop(id)) err('مو محلك'); if ('is_open' in patch && patch.is_open !== s.is_open) audit(id, 'shop', patch.is_open ? 'فتح المحل' : 'سدّ المحل'); if ('open_time' in patch && (patch.open_time !== s.open_time || patch.close_time !== s.close_time || (patch.open2 || null) !== (s.open2 || null))) audit(id, 'shop', 'غيّر الدوام'); ['status', 'sort', 'owner_id'].forEach(k => delete patch[k]); Object.assign(s, patch); save(); return clone(s) },
    async shopOrders(shopId) { return db.orders.filter(o => o.shop_id === shopId).map(withItems) },
    async shopMoneyOrders(shopId) { return clone(db.orders.filter(o => o.shop_id === shopId && o.status === 'delivered')) },
    async respond(id, accept, prep, reason) {
      const o = db.orders.find(o => o.id === id && o.status === 'pending' && shopCan(o.shop_id, 'orders')); if (!o) err('الطلب مو موجود أو انرد عليه');
      if (accept && o.scheduled_for && Date.now() < new Date(o.scheduled_for).getTime() - ((db.shops.find(s => s.id === o.shop_id).prep_minutes || 15) + 15) * 6e4) err('هذا طلب محجوز — تگدر تقبله من يقرب وقته');
      return accept ? upd(o, { status: 'accepted', accepted_at: now(), prep_minutes: prep || db.shops.find(s => s.id === o.shop_id).prep_minutes }) : upd(o, { status: 'rejected', cancelled_at: now(), reject_reason: reason || null });
    },
    async ready(id) { const o = db.orders.find(o => o.id === id && o.status === 'accepted' && shopCan(o.shop_id, 'orders')); if (!o) err('ما يصير هسه'); return upd(o, { status: 'ready', ready_at: now() }) },
    async confirmCash(shopId, driverId) { let n = 0; db.orders.forEach(o => { if (o.shop_id === shopId && o.driver_id === driverId && o.status === 'delivered' && !o.shop_cash_paid) { o.shop_cash_paid = true; o.shop_cash_at = now(); n++ } }); save(); return n },
    async saveCategory(c) { if (c.id) { Object.assign(db.categories.find(x => x.id === c.id), c) } else { c = Object.assign({ id: uid(), sort: 0 }, c); db.categories.push(c) } save(); return clone(c) },
    async deleteCategory(id) { db.categories = db.categories.filter(c => c.id !== id); db.products.forEach(p => { if (p.category_id === id) p.category_id = null }); save() },
    async saveProduct(p) { { const ex = p.id && db.products.find(x => x.id === p.id), sid = ex ? ex.shop_id : p.shop_id; if (!shopCan(sid, ex ? 'menu' : 'price')) err('ما عندك صلاحية'); if (ex && !shopCan(sid, 'price') && (Number(p.price) !== Number(ex.price) || JSON.stringify(p.options || []) !== JSON.stringify(ex.options || []))) err('ما عندك صلاحية تغيّر الأسعار'); if (ex && Number(p.price) !== Number(ex.price)) audit(sid, 'product', 'غيّر سعر «' + ex.name + '» من ' + fmtN(ex.price) + ' إلى ' + fmtN(p.price)); if (!ex) audit(sid, 'product', 'ضاف «' + p.name + '» بسعر ' + fmtN(p.price)) } p = cleanOpts(Object.assign({}, p)); delete p._k; if (p.was_price && (p.was_price <= p.price || (p.options || []).some(g => g.t === 'size'))) p.was_price = null; const stf = can('shops'); delete p.review; delete p.review_note;
      if (p.id) { const ex = db.products.find(x => x.id === p.id); if (!stf && ex.review === 'rejected' && (ex.name !== p.name || ex.price !== p.price || (ex.image_url || '') !== (p.image_url || '') || (ex.description || '') !== (p.description || ''))) p.review = 'pending'; Object.assign(ex, p) }
      else { const sh = db.shops.find(x => x.id === p.shop_id) || {}; p = Object.assign({ id: uid(), sort: 0, available: true, created_at: now(), review: !stf && db.settings.prod_review !== false && !sh.auto_approve ? 'pending' : 'ok' }, p); db.products.push(p) } save(); return clone(p) },
    async setAvailable(id, v) { const p = db.products.find(p => p.id === id); if (p.available !== v) audit(p.shop_id, 'product', (v ? 'رجّع «' + p.name + '» متوفر' : 'خلّص «' + p.name + '»')); p.available = v; save() },
    async deleteProduct(id) { db.products = db.products.filter(p => p.id !== id); save() },
    async myDriver() { const d = db.drivers.find(d => d.id === db.session); return d ? clone(d) : null },
    async createDriver(d) { const r = Object.assign({ id: db.session, created_at: now() }, d, { status: 'pending', deposit_paid: false, online: false }); db.drivers.push(r); save(); return clone(r) },
    async setOnline(b) { if (b && !activeDriver()) err('حسابك مو مفعّل'); if (b && ['need', 'rejected'].includes((await M.boxState()).state)) err('📦 صوّر صندوقك أول — فحص الصندوق اليومي'); db.drivers.find(d => d.id === db.session).online = b; save() },
    async ping(lat, lng) { const d = db.drivers.find(d => d.id === db.session); if (d) { d.last_lat = lat; d.last_lng = lng; save() } },
    async offers() { return activeDriver() ? clone(db.offers.filter(f => { const h = holder(f); return !h || h === db.session })) : [] },
    async claim(id) {
      await wait(300); if (!activeDriver()) err('حسابك مو مفعّل');
      if (erBusy()) err('كمّل مشوارك أول');
      const f = db.offers.find(f => f.order_id === id), h = f && holder(f); if (h && h !== db.session) err('هذا الطلب بدور سائق ثاني هسه');
      const o = db.orders.find(o => o.id === id && !o.driver_id && ['accepted', 'ready'].includes(o.status)); if (!o) err('سائق ثاني أخذه');
      return upd(o, { driver_id: db.session, assigned_at: now() });
    },
    async pickup(id) { const o = db.orders.find(o => o.id === id && o.driver_id === db.session && ['accepted', 'ready'].includes(o.status)); if (!o) err('ما يصير هسه'); return upd(o, { status: 'picked', picked_at: now(), ready_at: o.ready_at || now() }) },
    async deliver(id, photo) { if (!photo) err('صوّر الطلب أول'); const o = db.orders.find(o => o.id === id && o.driver_id === db.session && o.status === 'picked'); if (!o) err('ما يصير هسه'); const r = upd(o, { status: 'delivered', delivered_at: now(), delivery_photo: photo }); const d = db.drivers.find(d => d.id === db.session); if (d) { d.level = statsFor(d.id).level; save() } return r },
    async driverOrders() { return db.orders.filter(o => o.driver_id === db.session).map(withItems) },
    async queuePass(id) {
      const f = db.offers.find(f => f.order_id === id); if (!f || holder(f) !== db.session) return;
      const u = new Date(f.q_until).getTime(), t = Date.now(), ep = t < u ? f.q_pos : f.q_pos + 1 + Math.floor((t - u) / 20000);
      f.q_pos = ep + 1; f.q_until = new Date(t + 20000).toISOString(); save();
    },
    async rateDriver(id, n, why) {
      if (n < 1 || n > 5) err('تقييم غلط'); if (n < 5 && !why) err('اختار السبب أول');
      const o = db.orders.find(o => o.id === id && o.customer_id === db.session && o.status === 'delivered' && !o.driver_rating && o.driver_id); if (!o) err('ما يصير');
      o.driver_rating = n; o.driver_rate_reason = n < 5 ? why : null;
      const d = db.drivers.find(d => d.id === o.driver_id); if (d) d.level = statsFor(d.id).level; save();
    },
    async driverStats(id) { id = id || db.session; if (id !== db.session && !isAdmin()) err('ما يصير'); return statsFor(id) },
    async adminShops() { if (!isAdmin()) err('للإدارة بس'); return clone(db.shops) },
    async adminDrivers() { if (!isAdmin()) err('للإدارة بس'); return db.drivers.map(d => Object.assign(clone(d), { profiles: clone(db.profiles.find(p => p.id === d.id) || {}) })) },
    async adminShopOrders(id) { if (!isAdmin()) err('للإدارة بس'); return clone(db.orders.filter(o => o.shop_id === id)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))) },
    async adminOrders() { if (!isAdmin()) err('للإدارة بس'); return db.orders.map(withItems).map(o => Object.assign(o, { drivers: o.driver_id ? { full_name: (db.drivers.find(d => d.id === o.driver_id) || {}).full_name } : null })) },
    async adminMoney() { return db.orders.filter(o => o.status === 'delivered').map(o => Object.assign(clone(o), { shops: { name: (db.shops.find(s => s.id === o.shop_id) || {}).name } })) },
    async setShop(id, status, sort) { if (!isAdmin()) err('للإدارة بس'); const s = db.shops.find(s => s.id === id); s.status = status; if (sort != null) s.sort = sort; if (status !== 'active') s.is_open = false; save(); return clone(s) },
    async setDriver(id, status, deposit) { if (!isAdmin()) err('للإدارة بس'); const d = db.drivers.find(d => d.id === id); d.status = status; if (deposit != null) d.deposit_paid = deposit; if (status !== 'active') d.online = false; save(); return clone(d) },
    async settleShop(id) { if (!can('money')) err('للإدارة بس'); let n = 0, a = 0; db.orders.forEach(o => { if (o.shop_id === id && o.status === 'delivered' && !o.commission_settled) { o.commission_settled = true; n++; a += o.commission } }); if (n) db.payments.unshift({ id: uid(), no: ++db.payNo, party: 'shop', party_id: id, party_name: (db.shops.find(s => s.id === id) || {}).name, kind: 'commission', amount: a, orders_n: n, by_user: db.session, by_name: me().name, created_at: now() }); save(); return n },
    async settleDriver(id) { if (!can('money')) err('للإدارة بس'); let n = 0, a = 0; db.orders.forEach(o => { if (o.driver_id === id && o.status === 'delivered' && !o.service_settled) { o.service_settled = true; n++; a += (o.app_cash ?? o.service_fee) } }); db.errands.forEach(e => { if (e.driver_id === id && e.status === 'delivered' && !e.service_settled) { e.service_settled = true; n++; a += e.service_fee } }); if (n) db.payments.unshift({ id: uid(), no: ++db.payNo, party: 'driver', party_id: id, party_name: (db.drivers.find(d => d.id === id) || {}).full_name, kind: 'service', amount: a, orders_n: n, by_user: db.session, by_name: me().name, created_at: now() }); save(); return n },
    // ── الإدارة مثل واصل ──
    async driverBoard() {
      if (!can('drivers') && !can('orders')) err('للإدارة بس');
      const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      return db.drivers.map(d => {
        const p = db.profiles.find(x => x.id === d.id) || {}, mine = db.orders.filter(o => o.driver_id === d.id);
        const del = mine.filter(o => o.status === 'delivered'), td = del.filter(o => new Date(o.delivered_at) >= d0);
        const rt = mine.filter(o => o.driver_rating && o.driver_rate_reason !== 'shop').slice(-29);
        const tr = mine.find(o => ['accepted', 'ready', 'picked'].includes(o.status));
        return { id: d.id, name: d.full_name, phone: p.phone, vehicle: d.vehicle, status: d.status, online: d.online, last_seen: d.last_seen || (d.online ? now() : null), last_lat: d.last_lat, last_lng: d.last_lng, level: d.level || 'bronze', photo_url: d.photo_url, created_at: d.created_at, deposit_paid: d.deposit_paid, blocked: !!p.blocked,
          today: td.length, today_fees: td.reduce((a, o) => a + o.delivery_fee, 0), owes: del.filter(o => !o.service_settled).reduce((a, o) => a + (o.app_cash ?? o.service_fee), 0), total: del.length,
          rating: rt.length ? Math.round(rt.reduce((a, o) => a + o.driver_rating, 0) / rt.length * 10) / 10 : null,
          trip: tr ? { id: tr.id, number: tr.number, status: tr.status, shop: (db.shops.find(s => s.id === tr.shop_id) || {}).name, addr: tr.addr_label, at: tr.assigned_at } : null };
      });
    },
    async assignDriver(oid, did) {
      if (!can('orders') && !can('drivers')) err('للإدارة بس');
      const d = db.drivers.find(x => x.id === did); if (!d || d.status !== 'active') err('السائق مو مفعّل');
      if (db.orders.some(o => o.driver_id === did && o.id !== oid && ['accepted', 'ready', 'picked'].includes(o.status))) err('هذا السائق عنده مشوار هسه');
      const o = db.orders.find(o => o.id === oid && ['accepted', 'ready'].includes(o.status)); if (!o) err('ما يصير: لازم المحل قابل الطلب، والسائق بعده ما استلمه');
      return upd(o, { driver_id: did, assigned_at: now() });
    },
    async adminCustomers(text) {
      if (!can('orders')) err('للإدارة بس');
      const q = (text || '').trim().replace(/^0/, '');
      return db.profiles.filter(p => !q || (p.name || '').includes(q) || (p.phone || '').includes(q)).map(p => {
        const os = db.orders.filter(o => o.customer_id === p.id), del = os.filter(o => o.status === 'delivered');
        return { id: p.id, name: p.name, phone: p.phone, blocked: p.blocked, created_at: p.created_at, is_admin: p.is_admin, staff: (p.staff_perms || []).length > 0, has_shop: db.shops.some(s => s.owner_id === p.id), is_driver: db.drivers.some(d => d.id === p.id), orders: os.length, delivered: del.length, spent: del.reduce((a, o) => a + o.total, 0), last_order: os.map(o => o.created_at).sort().pop() || null };
      }).sort((a, b) => String(b.last_order || '').localeCompare(String(a.last_order || '')));
    },
    async customerOrders(id) { if (!isAdmin()) err('للإدارة بس'); return clone(db.orders.filter(o => o.customer_id === id).map(o => Object.assign({}, o, { shops: { name: (db.shops.find(s => s.id === o.shop_id) || {}).name } }))).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))) },
    async setBlocked(id, b) { if (!can('orders')) err('للإدارة بس'); const p = db.profiles.find(x => x.id === id); if (p && !p.is_admin && (isOwner() || !(p.staff_perms || []).length)) p.blocked = b; save() },
    async adminDues() {
      if (!can('money')) err('للإدارة بس');
      const del = db.orders.filter(o => o.status === 'delivered'), m0 = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const grp = (f, key, amt, info) => { const g = {}; del.filter(f).forEach(o => { const k = o[key]; g[k] = g[k] || Object.assign({ id: k, amount: 0, n: 0, oldest: o.delivered_at }, info(k)); g[k].amount += o[amt]; g[k].n++; if (o.delivered_at < g[k].oldest) g[k].oldest = o.delivered_at }); return Object.values(g).sort((a, b) => String(a.oldest).localeCompare(String(b.oldest))) };
      const pm = db.payments.filter(x => new Date(x.created_at) >= m0), em = del.filter(o => new Date(o.delivered_at) >= m0);
      return { shops: grp(o => !o.commission_settled && o.commission > 0, 'shop_id', 'commission', k => { const s = db.shops.find(x => x.id === k) || {}; return { name: s.name, phone: s.phone } }),
        drivers: (g => { db.errands.filter(e => e.status === 'delivered' && !e.service_settled && e.driver_id).forEach(e => { let x = g.find(y => y.id === e.driver_id); if (!x) { x = { id: e.driver_id, amount: 0, n: 0, oldest: e.delivered_at, name: (db.drivers.find(d => d.id === e.driver_id) || {}).full_name, phone: (db.profiles.find(d => d.id === e.driver_id) || {}).phone }; g.push(x) } x.amount += e.service_fee; x.n++ }); return g })(grp(o => !o.service_settled && o.driver_id && (o.app_cash ?? o.service_fee) !== 0, 'driver_id', 'app_cash', k => ({ name: (db.drivers.find(x => x.id === k) || {}).full_name, phone: (db.profiles.find(x => x.id === k) || {}).phone }))),
        paid_month: { commission: pm.filter(x => x.kind === 'commission').reduce((a, x) => a + x.amount, 0), service: pm.filter(x => x.kind === 'service').reduce((a, x) => a + x.amount, 0) },
        earned_month: { commission: em.reduce((a, o) => a + o.commission, 0), service: em.reduce((a, o) => a + o.service_fee, 0), orders: em.length, discount_app: em.reduce((a, o) => a + (o.discount || 0) - (o.disc_shop || 0), 0), errands: db.errands.filter(e => e.status === 'delivered' && new Date(e.delivered_at) >= m0).length, errand_service: db.errands.filter(e => e.status === 'delivered' && new Date(e.delivered_at) >= m0).reduce((a, e) => a + e.service_fee, 0) } };
    },
    async payments() { if (!can('money')) err('للإدارة بس'); return clone(db.payments) },
    async adminReport(from, to) {
      if (!can('money')) err('للإدارة بس');
      const os = db.orders.filter(o => o.created_at >= from && o.created_at < to), dl = os.filter(o => o.status === 'delivered'), sum = (l, k) => l.reduce((a, o) => a + (o[k] || 0), 0);
      const days = {}; os.forEach(o => { const d = o.created_at.slice(0, 10); days[d] = days[d] || { d, orders: 0, sales: 0 }; days[d].orders++; if (o.status === 'delivered') days[d].sales += o.items_total });
      const shops = {}; os.forEach(o => { const s = shops[o.shop_id] = shops[o.shop_id] || { id: o.shop_id, name: (db.shops.find(x => x.id === o.shop_id) || {}).name, orders: 0, delivered: 0, cancelled: 0, sales: 0, commission: 0 }; s.orders++; if (o.status === 'delivered') { s.delivered++; s.sales += o.items_total; s.commission += o.commission } if (['cancelled', 'rejected'].includes(o.status)) s.cancelled++ });
      const drv = {}; os.filter(o => o.driver_id).forEach(o => { const d = drv[o.driver_id] = drv[o.driver_id] || { id: o.driver_id, name: (db.drivers.find(x => x.id === o.driver_id) || {}).full_name, delivered: 0, fees: 0, r: [] }; if (o.status === 'delivered') { d.delivered++; d.fees += o.delivery_fee } if (o.driver_rating) d.r.push(o.driver_rating) });
      return { totals: { orders: os.length, delivered: dl.length, cancelled: os.filter(o => ['cancelled', 'rejected'].includes(o.status)).length, sales: sum(dl, 'items_total'), commission: sum(dl, 'commission'), service: sum(dl, 'service_fee'), delivery: sum(dl, 'delivery_fee'), discount: sum(dl, 'discount'), discount_app: dl.reduce((a, o) => a + (o.discount || 0) - (o.disc_shop || 0), 0), customers: new Set(os.map(o => o.customer_id)).size },
        days: Object.values(days).sort((a, b) => a.d.localeCompare(b.d)), shops: Object.values(shops).sort((a, b) => b.sales - a.sales || b.orders - a.orders),
        drivers: Object.values(drv).map(d => ({ id: d.id, name: d.name, delivered: d.delivered, fees: d.fees, rating: d.r.length ? Math.round(d.r.reduce((a, x) => a + x, 0) / d.r.length * 10) / 10 : null })).sort((a, b) => b.delivered - a.delivered) };
    },
    async banners() { return clone(db.banners.filter(b => b.visible || can('shops'))).sort((a, b) => a.sort - b.sort) },
    async saveBanner(b) { if (!can('shops')) err('للإدارة بس'); if (b.link_type === 'url' && !/^https:\/\//.test(b.link || '')) err('الرابط لازم يبدي بـ https://'); if (b.id) Object.assign(db.banners.find(x => x.id === b.id), b); else db.banners.push(Object.assign({ id: uid(), sort: 0, visible: true, created_at: now() }, b)); save() },
    async deleteBanner(id) { if (!can('shops')) err('للإدارة بس'); db.banners = db.banners.filter(b => b.id !== id); save() },
    async team() { if (!isOwner()) err('للمؤسس بس'); return db.profiles.filter(p => !p.is_admin && (p.staff_perms || []).length).map(p => ({ id: p.id, name: p.name, phone: p.phone, perms: p.staff_perms, blocked: p.blocked })) },
    async teamSet(phone, perms) {
      if (!isOwner()) err('للمؤسس بس');
      const ph = String(phone || '').replace(/\D/g, '').replace(/^(00)?964/, '').replace(/^0/, ''); if (ph.length !== 10) err('الرقم غلط');
      const p = db.profiles.find(x => x.phone === '964' + ph); if (!p) err('هذا الرقم ما دخل لفرات بعد — خلّيه يدخل مرة وحدة أول'); if (p.is_admin) err('هذا حساب المؤسس');
      const P = [...new Set(perms || [])].filter(x => ['orders', 'shops', 'drivers', 'money'].includes(x)); if (!P.length) err('اختار صلاحية وحدة على الأقل');
      p.staff_perms = P; save(); return { id: p.id, name: p.name, phone: p.phone, perms: P };
    },
    async teamRemove(id) { if (!isOwner()) err('للمؤسس بس'); const p = db.profiles.find(x => x.id === id); if (p && !p.is_admin) p.staff_perms = []; save() },
    async supportMine() { return clone(db.support.filter(m => m.user_id === db.session)) },
    async supportAll() { if (!can('orders')) err('للإدارة بس'); return clone(db.support.slice().reverse().map(m => Object.assign({}, m, { profiles: (p => ({ name: p.name, phone: p.phone }))(db.profiles.find(p => p.id === m.user_id) || {}) }))) },
    async supportThread(id) { if (!can('orders')) err('للإدارة بس'); return clone(db.support.filter(m => m.user_id === id)) },
    async supportSend(body, role, to) {
      body = String(body || '').trim().slice(0, 1000); if (!body) err('اكتب رسالتك');
      let m;
      if (!to || to === db.session) m = { id: uid(), user_id: db.session, role: ['shop', 'driver'].includes(role) ? role : 'customer', from_staff: false, sender: db.session, sender_name: me().name, body, created_at: now(), read_at: null };
      else { if (!can('orders')) err('للإدارة بس'); const last = db.support.filter(x => x.user_id === to).pop(); m = { id: uid(), user_id: to, role: last ? last.role : 'customer', from_staff: true, sender: db.session, sender_name: me().name, body, created_at: now(), read_at: null }; db.support.forEach(x => { if (x.user_id === to && !x.from_staff && !x.read_at) x.read_at = now() }) }
      db.support.push(m); save(); emit('support_msgs', m, 'INSERT'); return clone(m);
    },
    async supportRead(to) { db.support.forEach(x => { if (!to || to === db.session ? (x.user_id === db.session && x.from_staff) : (x.user_id === to && !x.from_staff)) { if (!x.read_at) x.read_at = now() } }); save() },
    async setSetting(k, v) { if (JSON.stringify(db.settings[k]) !== JSON.stringify(v)) audit(null, 'settings', 'غيّر ' + k + ' إلى ' + JSON.stringify(v)); db.settings[k] = v; save() },
    async auditList(shop, kind, before) {
      if (!shop && !isOwner()) err('للمؤسس بس'); if (shop && !(ownsShop(shop) || isOwner())) err('لصاحب المحل والمدير بس');
      const ks = kind ? kind.split(',') : null;
      return clone(db.audit.filter(a => (!shop || a.shop_id === shop) && (!ks || ks.includes(a.kind)) && (!before || a.id < before)).slice(0, 60)
        .map(a => Object.assign({}, a, { shop_name: (db.shops.find(x => x.id === a.shop_id) || {}).name, actor_name: !isOwner() && a.actor_role === 'الإدارة' ? 'إدارة فرات' : a.actor_name, actor_role: !isOwner() && a.actor_role === 'الإدارة' ? '' : a.actor_role }))) },
    async copyMenu(from, to) {
      if (!isAdmin()) err('للإدارة بس'); if (from === to) err('اختار محل ثاني');
      const F = db.shops.find(x => x.id === from), T = db.shops.find(x => x.id === to); let pc = 0, cc = 0, sk = 0;
      db.categories.filter(c => c.shop_id === from).forEach(c => {
        let nc = db.categories.find(x => x.shop_id === to && x.name === c.name); if (!nc) { nc = { id: uid(), shop_id: to, name: c.name, sort: c.sort }; db.categories.push(nc); cc++ }
        db.products.filter(p => p.shop_id === from && p.category_id === c.id).forEach(p => { if (db.products.some(x => x.shop_id === to && x.name === p.name)) { sk++; return } db.products.push(Object.assign(clone(p), { id: uid(), shop_id: to, category_id: nc.id })); pc++ });
      });
      if (pc + cc) audit(to, 'menu', 'نسخ المنيو من «' + F.name + '» إلى «' + T.name + '»: ' + pc + ' أكلة'); save();
      return { products: pc, cats: cc, skipped: sk };
    },
    async broadcast(target, title, body, url, dry) {
      if (!isAdmin()) err('للإدارة بس'); const n = { customers: 3, drivers: 1, shops: 2, all: 5 }[target] || 0;
      if (dry) return { n }; if ((title || '').trim().length < 2) err('اكتب عنوان الإشعار');
      if (db.broadcasts[0] && Date.now() - new Date(db.broadcasts[0].at) < 12e4) err('هسه انرسل إشعار — انتظر دقيقتين');
      db.broadcasts.unshift({ id: db.broadcasts.length + 1, at: now(), by_name: me().name, target, title, body, url, sent_n: n, ok_n: n });
      audit(null, 'broadcast', 'دز إشعار «' + title + '» لـ ' + n); save(); return { n };
    },
    async broadcasts() { return clone(db.broadcasts) },
    // فحص صندوق السائق
    async boxState(id) { if (db.settings.box_check === false) return { state: 'off' }; const uid = id || db.session, d = db.drivers.find(x => x.id === uid) || {}, today = new Date().toDateString(); const b = (db.boxes || []).filter(x => x.driver_id === uid && new Date(x.created_at).toDateString() === today).pop(); return { state: d.box_ask ? 'need' : b ? b.status : 'need', asked: !!d.box_ask, note: b && b.note, photo: b && b.photo } },
    async boxSubmit(photo) { if (!activeDriver()) err('حسابك مو مفعّل'); if (!photo) err('صوّر الصندوق'); db.boxes = db.boxes || []; const d = db.drivers.find(x => x.id === db.session); db.boxes.push({ id: uid(), driver_id: db.session, photo, status: 'pending', asked: !!d.box_ask, created_at: now() }); d.box_ask = false; save(); return M.boxState() },
    async adminBoxes(day) { if (!can('drivers')) err('للإدارة بس'); const dd = day ? new Date(day).toDateString() : new Date().toDateString(), bs = (db.boxes || []).filter(b => new Date(b.created_at).toDateString() === dd);
      return clone({ day, boxes: bs.map(b => { const d = db.drivers.find(x => x.id === b.driver_id) || {}; return Object.assign({}, b, { name: d.full_name, online: d.online }) }).sort((a, b) => (b.status === 'pending') - (a.status === 'pending')), missing: db.drivers.filter(d => d.status === 'active' && !bs.some(b => b.driver_id === d.id && b.status !== 'rejected')).map(d => ({ id: d.id, name: d.full_name, online: d.online, box_ask: !!d.box_ask })) }) },
    async boxDecide(id, ok, note) { if (!can('drivers')) err('للإدارة بس'); if (!ok && !note) err('اكتب السبب (يوصل للسائق)'); const b = (db.boxes || []).find(x => x.id === id); if (!b) err('الصورة مو موجودة'); b.status = ok ? 'ok' : 'rejected'; b.note = ok ? null : note; if (!ok) { const d = db.drivers.find(x => x.id === b.driver_id); if (d && !db.orders.some(o => o.driver_id === d.id && ['accepted', 'ready', 'picked'].includes(o.status))) d.online = false } save() },
    async boxAsk(id) { if (!can('drivers')) err('للإدارة بس'); const d = db.drivers.find(x => x.id === id); if (d) d.box_ask = true; save() },
    // الفواتير الشهرية
    async adminInvoices(party, month) {
      if (!can('money')) err('للإدارة بس'); const mk = String(month).slice(0, 7), inM = x => String(x || '').slice(0, 7) === mk;
      if (party === 'shop') { const g = {}; db.orders.filter(o => o.status === 'delivered' && inM(o.delivered_at)).forEach(o => { const s = db.shops.find(x => x.id === o.shop_id) || {}; const r = g[o.shop_id] = g[o.shop_id] || { id: o.shop_id, name: s.name, phone: s.phone, orders: 0, sales: 0, disc_shop: 0, due: 0, paid: 0, remaining: 0 }; r.orders++; r.sales += o.items_total; r.disc_shop += o.disc_shop || 0; r.due += o.commission; if (o.commission_settled) r.paid += o.commission; else r.remaining += o.commission }); return Object.values(g).sort((a, b) => b.remaining - a.remaining) }
      const g = {}; const add = (id, fee, amt, st) => { const d = db.drivers.find(x => x.id === id) || {}, p = db.profiles.find(x => x.id === id) || {}; const r = g[id] = g[id] || { id, name: d.full_name, phone: p.phone, orders: 0, fees: 0, due: 0, paid: 0, remaining: 0 }; r.orders++; r.fees += fee; r.due += amt; if (st) r.paid += amt; else r.remaining += amt };
      db.orders.filter(o => o.status === 'delivered' && o.driver_id && inM(o.delivered_at)).forEach(o => add(o.driver_id, o.delivery_fee, o.app_cash ?? o.service_fee, o.service_settled));
      db.errands.filter(e => e.status === 'delivered' && inM(e.delivered_at)).forEach(e => add(e.driver_id, e.delivery_fee, e.service_fee, e.service_settled));
      return Object.values(g).sort((a, b) => b.remaining - a.remaining);
    },
    async invoice(party, id, month) {
      const mk = String(month).slice(0, 7), inM = x => String(x || '').slice(0, 7) === mk, day = x => String(x).slice(0, 10), days = {};
      if (party === 'shop') {
        const os = db.orders.filter(o => o.shop_id === id && o.status === 'delivered' && inM(o.delivered_at)), sh = db.shops.find(x => x.id === id) || {};
        os.forEach(o => { const d = days[day(o.delivered_at)] = days[day(o.delivered_at)] || { d: day(o.delivered_at), n: 0, sales: 0, due: 0, paid: true }; d.n++; d.sales += o.items_total; d.due += o.commission; d.paid = d.paid && o.commission_settled });
        const sm = k => os.reduce((a, o) => a + (o[k] || 0), 0);
        return { party, id, month: mk + '-01', name: sh.name, phone: sh.phone, no: 'F-' + mk.slice(2).replace('-', '') + '-' + id.slice(0, 4).toUpperCase(), rate: db.settings.commission_rate, pay_days: db.settings.pay_days || 7,
          sum: { orders: os.length, sales: sm('items_total'), disc_shop: sm('disc_shop'), due: sm('commission'), paid: os.filter(o => o.commission_settled).reduce((a, o) => a + o.commission, 0), remaining: os.filter(o => !o.commission_settled).reduce((a, o) => a + o.commission, 0) },
          days: Object.values(days).sort((a, b) => a.d.localeCompare(b.d)), payments: db.payments.filter(p => p.party === 'shop' && p.party_id === id && inM(p.created_at)) };
      }
      const rows = db.orders.filter(o => o.driver_id === id && o.status === 'delivered' && inM(o.delivered_at)).map(o => ({ at: o.delivered_at, fee: o.delivery_fee, amt: o.app_cash ?? o.service_fee, st: o.service_settled, disc: (o.discount || 0) - (o.disc_shop || 0) }))
        .concat(db.errands.filter(e => e.driver_id === id && e.status === 'delivered' && inM(e.delivered_at)).map(e => ({ at: e.delivered_at, fee: e.delivery_fee, amt: e.service_fee, st: e.service_settled, disc: 0 })));
      rows.forEach(o => { const d = days[day(o.at)] = days[day(o.at)] || { d: day(o.at), n: 0, fees: 0, due: 0, paid: true }; d.n++; d.fees += o.fee; d.due += o.amt; d.paid = d.paid && o.st });
      const dr = db.drivers.find(x => x.id === id) || {}, pr = db.profiles.find(x => x.id === id) || {};
      return { party, id, month: mk + '-01', name: dr.full_name, phone: pr.phone, no: 'D-' + mk.slice(2).replace('-', '') + '-' + id.slice(0, 4).toUpperCase(), pay_days: db.settings.pay_days || 7,
        sum: { orders: rows.length, fees: rows.reduce((a, o) => a + o.fee, 0), disc_app: rows.reduce((a, o) => a + o.disc, 0), due: rows.reduce((a, o) => a + o.amt, 0), paid: rows.filter(o => o.st).reduce((a, o) => a + o.amt, 0), remaining: rows.filter(o => !o.st).reduce((a, o) => a + o.amt, 0) },
        days: Object.values(days).sort((a, b) => a.d.localeCompare(b.d)), payments: db.payments.filter(p => p.party === 'driver' && p.party_id === id && inM(p.created_at)) };
    },
    async myInvoices(party, id) {
      const ms = new Set((party === 'shop' ? db.orders.filter(o => o.shop_id === id && o.status === 'delivered') : db.orders.filter(o => o.driver_id === id && o.status === 'delivered').concat(db.errands.filter(e => e.driver_id === id && e.status === 'delivered'))).map(o => String(o.delivered_at).slice(0, 7)));
      const out = []; for (const m of [...ms].sort().reverse()) { const v = await M.invoice(party, id, m + '-01'); out.push(Object.assign({ month: m + '-01' }, v.sum)) } return out;
    },
    async reviewList() { if (!can('shops')) err('للإدارة بس'); return clone(db.products.filter(p => p.review === 'pending' || p.review === 'rejected').map(p => { const sh = db.shops.find(x => x.id === p.shop_id) || {}, c = db.categories.find(x => x.id === p.category_id); return Object.assign({}, p, { shop_name: sh.name, shop_logo: sh.logo_url, auto_approve: !!sh.auto_approve, category: c ? c.name : null }) })) },
    async reviewDecide(ids, ok, note) { if (!can('shops')) err('للإدارة بس'); if (!ok && !String(note || '').trim()) err('اكتب سبب الرفض (يوصل للمحل)'); let n = 0; db.products.filter(p => ids.includes(p.id)).forEach(p => { p.review = ok ? 'ok' : 'rejected'; p.review_note = ok ? null : note; n++; audit(p.shop_id, 'product', (ok ? 'وافق على «' : 'رفض «') + p.name + '»') }); save(); return n },
    async setAutoApprove(shop, on) { if (!can('shops')) err('للإدارة بس'); const sh = db.shops.find(x => x.id === shop); if (sh) sh.auto_approve = !!on; save() },
    async stuck() {
      if (!can('orders') && !can('drivers')) err('للإدارة بس'); const t = Date.now(), m = x => Math.round((t - new Date(x).getTime()) / 6e4), out = [];
      db.orders.filter(o => ['pending', 'accepted', 'ready', 'picked'].includes(o.status)).forEach(o => { const s = db.shops.find(x => x.id === o.shop_id) || {}, d = db.drivers.find(x => x.id === o.driver_id), base = { id: o.id, number: o.number, kind: 'order', shop: s.name, shop_phone: s.phone, customer_phone: o.customer_phone, status: o.status };
        if (o.status === 'pending' && m(o.created_at) > 5) out.push(Object.assign(base, { stage: 'pending', mins: m(o.created_at), title: 'المحل ما قبل الطلب', text: s.name + ' · طلب ' + o.number + ' ينتظر القبول' }));
        else if (['accepted', 'ready'].includes(o.status) && !o.driver_id && m(o.ready_at || o.accepted_at) > 10) out.push(Object.assign(base, { stage: 'nodriver', mins: m(o.ready_at || o.accepted_at), title: 'ماكو سائق أخذ الطلب', text: s.name + ' · طلب ' + o.number + ' بلا سائق' }));
        else if (o.status === 'picked' && m(o.picked_at) > 35) out.push(Object.assign(base, { stage: 'road', mins: m(o.picked_at), title: 'طوّل بالطريق', text: s.name + ' · طلب ' + o.number + (d ? ' · ' + d.full_name : '') })) });
      db.errands.filter(e => e.status === 'pending' && m(e.created_at) > 10).forEach(e => out.push({ id: e.id, number: e.no, kind: 'errand', shop: 'اطلب أي شي', customer_phone: e.customer_phone, stage: 'nodriver', mins: m(e.created_at), title: 'ماكو سائق أخذ «' + (e.kind === 'buy' ? 'اطلب أي شي' : 'وصّل غرض') + '»', text: 'رقم ' + e.no + ' · ' + (e.customer_name || '') }));
      return out.sort((a, b) => b.mins - a.mins);
    },
    async track(kind, ref) { const u = me(); if (!u) return; db.usage = db.usage || []; const day = new Date().toISOString().slice(0, 10), k = db.usage.find(x => x.day === day && x.user_id === u.id && x.kind === kind && x.ref === (ref || '')); if (k) k.n++; else db.usage.push({ day, user_id: u.id, kind, ref: ref || '', n: 1 }); save() },
    async usage(days) {
      if (!isAdmin()) err('للإدارة بس'); const U = db.usage || [], n = days || 14, D = [];
      for (let i = n - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); D.push({ d, users: new Set(U.filter(x => x.day === d).map(x => x.user_id)).size + (i ? Math.round(3 + Math.sin(i) * 2) : 0), new_users: i % 3 ? 1 : 0, orders: db.orders.filter(o => o.created_at.slice(0, 10) === d).length }) }
      const du = k => new Set(U.filter(x => !k || x.kind === k).map(x => x.user_id)).size;
      const pl = {}; U.filter(x => x.kind === 'open').forEach(x => { pl[x.ref] = (pl[x.ref] || 0) + 1 });
      const shops = db.shops.filter(s => s.status === 'active').map(s => ({ id: s.id, name: s.name, views: new Set(U.filter(x => x.kind === 'shop' && x.ref === s.id).map(x => x.user_id)).size, orders: db.orders.filter(o => o.shop_id === s.id).length, buyers: new Set(db.orders.filter(o => o.shop_id === s.id).map(o => o.customer_id)).size })).filter(s => s.views).sort((a, b) => b.views - a.views);
      const sq = {}; U.filter(x => x.kind === 'search' || x.kind === 'search0').forEach(x => { sq[x.ref] = sq[x.ref] || { q: x.ref, n: 0, empty: false }; sq[x.ref].n++; if (x.kind === 'search0') sq[x.ref].empty = true });
      return { days: D, funnel: { open: du('open'), shop: du('shop'), cart: du('cart'), checkout: du('checkout'), order: new Set(db.orders.map(o => o.customer_id)).size }, platforms: pl, shops, searches: Object.values(sq).sort((a, b) => b.n - a.n).slice(0, 20), roles: { customers: du('open'), drivers: 0, shops: 0 }, total_users: db.profiles.length };
    },
    // «اطلب أي شي» و«وصّل غرض»
    async errandQuote(fl, fg, tl, tg) { return { delivery_fee: Math.max(fee(tl, tg), fl == null ? 0 : fee(fl, fg)), service_fee: db.settings.service_fee, open: db.settings.errands_open !== false } },
    async errandCreate(p) {
      await wait(300); const u = me(); if (!u) err('لازم تسجّل دخول'); if (db.settings.errands_open === false || !db.settings.ordering_open) err('هاي الخدمة مسدودة هسه');
      if (!['buy', 'send'].includes(p.kind)) err('اختار نوع الطلب'); if (p.addr_lat == null) err('حدّد مكان التوصيل');
      if (db.errands.filter(e => e.customer_id === u.id && ['pending', 'accepted', 'picked'].includes(e.status)).length >= 2) err('عندك طلبين ماشيات — انتظر واحد يخلص');
      const items = (p.items || []).map(t => String(typeof t === 'string' ? t : (t && t.t) || '').trim().slice(0, 120)).filter(Boolean).map(t => ({ t }));
      const ph = String(p.to_phone || '').replace(/\D/g, '');
      if (p.kind === 'buy') { if (!items.length && !p.photo) err('اكتب شنو تريد (أو صوّر القائمة)'); if (items.length > 40) err('القائمة طويلة هواية — 40 سطر أكثر شي') }
      else { if (p.from_lat == null) err('حدّد منين ياخذ الغرض'); if (!String(p.details || '').trim()) err('اكتب شنو الغرض'); if (ph.length < 10) err('اكتب رقم المستلم') }
      const q = await M.errandQuote(p.from_lat, p.from_lng, p.addr_lat, p.addr_lng);
      const e = erTot({ id: uid(), no: ++db.errNo, kind: p.kind, customer_id: u.id, customer_name: u.name, customer_phone: u.phone, driver_id: null, status: 'pending', items, details: String(p.details || '').trim() || null, photo: p.photo || null,
        from_label: p.from_label || null, from_lat: p.from_lat == null ? null : p.from_lat, from_lng: p.from_lng == null ? null : p.from_lng, from_phone: p.from_phone || null, addr_lat: p.addr_lat, addr_lng: p.addr_lng, addr_label: p.addr_label || null, addr_landmark: p.addr_landmark || null,
        to_name: p.kind === 'send' ? p.to_name || null : null, to_phone: p.kind === 'send' ? ph : null, payer: p.kind === 'send' && p.payer === 'recipient' ? 'recipient' : 'me', budget: p.kind === 'buy' ? Number(p.budget) || null : null,
        bill: null, delivery_fee: q.delivery_fee, service_fee: q.service_fee, created_at: now(), service_settled: false });
      db.errands.unshift(e); save(); emit('errands', e, 'INSERT'); return clone(e);
    },
    async myErrands() { const u = me(); return u ? clone(db.errands.filter(e => e.customer_id === u.id)) : [] },
    async errandById(id) { const e = db.errands.find(x => x.id === id && (x.customer_id === db.session || x.driver_id === db.session || isAdmin())); return e ? clone(e) : null },
    async errandContacts(id) { const e = db.errands.find(x => x.id === id), d = e && db.drivers.find(x => x.id === e.driver_id), p = d && db.profiles.find(x => x.id === d.id); return d ? { driver_name: d.full_name, driver_phone: p && p.phone, driver_vehicle: d.vehicle, driver_level: d.level } : null },
    async errandOffers() { if (!activeDriver()) return []; return clone(db.errands.filter(e => e.status === 'pending' && !e.driver_id && e.customer_id !== db.session).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).map(e => { const x = Object.assign({}, e, { has_photo: !!e.photo }); delete x.customer_phone; delete x.customer_name; delete x.to_phone; return x })) },
    async driverErrands() { return clone(db.errands.filter(e => e.driver_id === db.session)) },
    async errandClaim(id) {
      await wait(300); if (!activeDriver()) err('حسابك مو مفعّل'); if (erBusy()) err('كمّل مشوارك أول');
      const e = db.errands.find(x => x.id === id && x.status === 'pending' && !x.driver_id); if (!e) err('سائق ثاني أخذه'); if (e.customer_id === db.session) err('ما تگدر تاخذ طلبك');
      Object.assign(e, { driver_id: db.session, status: 'accepted', accepted_at: now() }); return erEmit(e);
    },
    async errandRelease(id, why) { const e = erDrv(id); if (e.status !== 'accepted') err('ما يصير تتركه هسه'); if (!String(why || '').trim()) err('اكتب السبب'); Object.assign(e, { driver_id: null, status: 'pending', accepted_at: null }); e.items.forEach(i => delete i.ok); return erEmit(e) },
    async errandItems(id, items) { const e = erDrv(id); if (e.kind !== 'buy' || e.status !== 'accepted') err('ما يصير هسه'); if (items.length !== e.items.length) err('القائمة تغيّرت — حدّث'); e.items.forEach((x, i) => { const ok = items[i] && items[i].ok; if (typeof ok === 'boolean') x.ok = ok; else delete x.ok }); return erEmit(e) },
    async errandBought(id, bill, photo) { const e = erDrv(id); if (e.kind !== 'buy' || e.status !== 'accepted') err('ما يصير هسه'); if (!(bill >= 0) || bill > 5e6) err('اكتب مبلغ الفاتورة'); if (bill % 250) err('المبلغ لازم يكون من مضاعفات 250'); Object.assign(e, { bill, bill_photo: photo || null, status: 'picked', picked_at: now() }); erTot(e); return erEmit(e) },
    async errandPickup(id) { const e = erDrv(id); if (e.kind !== 'send' || e.status !== 'accepted') err('ما يصير هسه'); Object.assign(e, { status: 'picked', picked_at: now() }); return erEmit(e) },
    async errandDeliver(id, photo) { const e = erDrv(id); if (e.status !== 'picked') err('بعدك ما استلمت'); if (!photo) err('صوّر قبل ما تسلّم'); Object.assign(e, { status: 'delivered', delivered_at: now(), delivery_photo: photo }); return erEmit(e) },
    async errandCancel(id, why) {
      const e = erMine(id);
      if (can('orders') && e.customer_id !== db.session) { if (['delivered', 'cancelled'].includes(e.status)) err('الطلب خلص'); if (!String(why || '').trim()) err('اكتب السبب'); Object.assign(e, { status: 'cancelled', cancelled_at: now(), cancelled_by: 'admin', cancel_reason: why }); return erEmit(e) }
      if (e.customer_id !== db.session) err('ما يصير'); if (e.status !== 'pending') err('السائق أخذه — احجي ويّاه أو ويّا الدعم');
      Object.assign(e, { status: 'cancelled', cancelled_at: now(), cancelled_by: 'customer', cancel_reason: why || null }); return erEmit(e);
    },
    async errandRate(id, n) { const e = erMine(id); if (e.customer_id === db.session && e.status === 'delivered' && !e.rating) { e.rating = n; save() } },
    async adminErrands() { if (!can('orders')) err('للإدارة بس'); return clone(db.errands.map(e => { const d = db.drivers.find(x => x.id === e.driver_id), p = d && db.profiles.find(x => x.id === d.id); return Object.assign({}, e, { driver_name: d ? d.full_name : null, driver_phone: p ? p.phone : null }) })) },
    async adminCoupons() {
      if (!can('shops')) err('للإدارة بس');
      return clone(db.coupons.map(c => { const os = db.orders.filter(o => o.coupon_id === c.id), dl = os.filter(o => o.status === 'delivered'), s = db.shops.find(x => x.id === c.shop_id), pu = db.profiles.find(x => x.id === c.for_user);
        return Object.assign({}, c, { text: cpText(c), shop_name: s ? s.name : null, user_name: pu ? pu.name : null, used: cpUsed(c), delivered: dl.length, given: dl.reduce((a, o) => a + o.discount, 0), on_shop: dl.reduce((a, o) => a + o.disc_shop, 0), last_at: os.map(o => o.created_at).sort().pop() || null }) })
        .sort((a, b) => (b.active - a.active) || String(b.created_at).localeCompare(String(a.created_at))));
    },
    async saveCoupon(p) {
      if (!can('shops')) err('للإدارة بس'); await wait();
      const code = String(p.code || '').trim().toUpperCase() || null, v = Number(p.value) || 0;
      if (!String(p.title || '').trim()) err('اكتب اسم للكوبون'); if (!['pct', 'amt', 'free'].includes(p.kind)) err('اختار نوع الخصم');
      if (p.kind === 'pct' && (v < 1 || v > 90)) err('النسبة من 1 لـ 90'); if (p.kind === 'amt' && v < 250) err('المبلغ لازم 250 أو أكثر');
      if (code && !/^[A-Z0-9]{3,16}$/.test(code)) err('الكود حروف إنكليزي وأرقام، من 3 لـ 16');
      if (code && db.coupons.some(c => c.code && c.code.toUpperCase() === code && c.id !== p.id)) err('هذا الكود موجود قبل');
      if (p.starts_at && p.ends_at && new Date(p.ends_at) <= new Date(p.starts_at)) err('تاريخ النهاية لازم بعد البداية');
      let c = db.coupons.find(x => x.id === p.id), isNew = !c; if (!c) { c = { id: uid(), created_at: now() }; db.coupons.unshift(c) }
      Object.assign(c, { code, title: String(p.title).trim().slice(0, 60), kind: p.kind, value: p.kind === 'free' ? 0 : v, max_off: p.kind === 'pct' && Number(p.max_off) ? Number(p.max_off) : null, min_order: Math.max(0, Number(p.min_order) || 0),
        shop_id: p.shop_id || null, shop_type: p.shop_id ? null : (p.shop_type || null), shop_pct: Math.min(100, Math.max(0, Number(p.shop_pct) || 0)), uses_limit: Number(p.uses_limit) || null, per_user: Math.max(1, Number(p.per_user) || 1),
        first_only: !!p.first_only, for_user: p.for_user || null, listed: p.listed !== false, starts_at: p.starts_at || null, ends_at: p.ends_at || null, active: p.active !== false });
      audit(c.shop_id, 'coupon', (isNew ? 'كوبون جديد: ' : 'تعديل كوبون: ') + c.title + ' — ' + cpText(c) + (c.code ? ' · الكود ' + c.code : ' · يتطبّق وحده'));
      save(); return clone(c);
    },
    async couponActive(id, on) { if (!can('shops')) err('للإدارة بس'); const c = db.coupons.find(x => x.id === id); if (!c) err('الكوبون مو موجود'); c.active = !!on; audit(c.shop_id, 'coupon', (on ? 'شغّل كوبون: ' : 'وقّف كوبون: ') + c.title); save() },
    async deleteCoupon(id) { if (!can('shops')) err('للإدارة بس'); const c = db.coupons.find(x => x.id === id); if (!c) return; if (cpUsed(c)) err('هذا الكوبون انستعمل — وقّفه بدل ما تمسحه'); db.coupons = db.coupons.filter(x => x.id !== id); audit(c.shop_id, 'coupon', 'مسح كوبون: ' + c.title); save() },
    async adminCancel(id, reason) { const o = db.orders.find(o => o.id === id); return upd(o, { status: 'cancelled', cancelled_at: now(), reject_reason: reason }) },
    async savePromo(p) { if (p.id) Object.assign(db.promos.find(x => x.id === p.id), p); else db.promos.push(Object.assign({ id: uid(), active: true, sort: 0 }, p)); save() },
    async deletePromo(id) { db.promos = db.promos.filter(p => p.id !== id); save() },
    async signed(path) { return path && path.length > 3 ? path : '' },
    async upload(bucket, blob) { await wait(200); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob) }) },
    async savePushToken() { },
    async dropPushToken() { },
    // ── موظفين المحل ──
    async myShops() {
      const own = db.shops.filter(s => s.owner_id === db.session).map(s => ({ id: s.id, name: s.name, logo_url: s.logo_url, status: s.status, owner: true, manager: true, orders: true, menu: true, price: true, money: true, cats: [] }));
      const st = db.shop_staff.filter(x => x.user_id === db.session && x.active).map(x => { const s = db.shops.find(y => y.id === x.shop_id); return s && { id: s.id, name: s.name, logo_url: s.logo_url, status: s.status, owner: false, manager: x.is_manager, orders: x.is_manager || x.can_orders, menu: x.is_manager || x.can_menu, price: x.is_manager || (x.can_menu && x.can_price), money: x.is_manager || x.can_money, cats: x.is_manager ? [] : (x.cats || []) } }).filter(Boolean);
      return clone(own.concat(st));
    },
    async staffList(shopId) { if (!ownsShop(shopId)) err('بس صاحب المحل أو المدير'); return clone(db.shop_staff.filter(x => x.shop_id === shopId).map(x => { const p = db.profiles.find(y => y.id === x.user_id) || {}; return Object.assign({}, x, { name: p.name, phone: p.phone }) })) },
    async staffSet(shopId, phone, d) {
      if (!ownsShop(shopId)) err('بس صاحب المحل أو المدير'); const isOwn = !!db.shops.find(s => s.id === shopId && s.owner_id === db.session);
      const ph = App.normPhone(phone); if (!ph) err('اكتب رقم صحيح'); const p = db.profiles.find(x => x.phone === ph); if (!p) err('هذا الرقم ما دخل لفرات بعد — خلّيه يدخل مرة وحدة أول');
      if (db.shops.find(s => s.id === shopId).owner_id === p.id) err('هذا صاحب المحل');
      let m = db.shop_staff.find(x => x.shop_id === shopId && x.user_id === p.id);
      if (!isOwn && (d.is_manager || (m && m.is_manager))) err('بس صاحب المحل يضيف أو يعدّل مدير');
      if (!m) { m = { id: uid(), shop_id: shopId, user_id: p.id, created_at: now() }; db.shop_staff.push(m) }
      Object.assign(m, { is_manager: !!d.is_manager, can_orders: d.can_orders !== false, can_menu: !!d.can_menu, can_price: !!d.can_price, can_money: !!d.can_money, cats: d.cats || [], ord_from: d.ord_from || null, ord_to: d.ord_to || null, active: d.active !== false });
      save(); return clone(m);
    },
    async staffRemove(shopId, id) { if (!ownsShop(shopId)) err('ما يصير'); const m = db.shop_staff.find(x => x.id === id); const isOwn = !!db.shops.find(s => s.id === shopId && s.owner_id === db.session); if (m && m.is_manager && !isOwn) err('بس صاحب المحل يشيل مدير'); db.shop_staff = db.shop_staff.filter(x => x.id !== id); save() },
    // ── شفتات السواق ──
    async shiftBoard(week) {
      const today = bgNow().ymd, wk = wkStart(week || today), staff = isAdmin(); const d = db.drivers.find(x => x.id === db.session);
      if (!staff && !d) err('ما يصير');
      const nx = ymdAdd(wkStart(today), 7), op = (dd, h) => atBg(ymdAdd(nx, dd), h).toISOString();
      return clone({ week: wk, today, now: now(), level: d && (d.level || 'bronze'), open_at: { gold: op(-3, '18:00'), silver: op(-2, '10:00'), bronze: op(-2, '16:00') },
        slots: db.shift_slots.filter(s => s.active || staff).sort((a, b) => a.dow - b.dow || a.starts.localeCompare(b.starts)),
        bookings: db.shift_bookings.filter(b => b.status === 'booked' && b.day >= wk && b.day < ymdAdd(wk, 7)).map(b => { const dv = db.drivers.find(x => x.id === b.driver_id) || {}; return { id: b.id, slot_id: b.slot_id, day: b.day, starts_at: b.starts_at, ends_at: b.ends_at, started_at: b.started_at, ended_at: b.ended_at, mine: b.driver_id === db.session, name: staff ? dv.full_name : null, level: staff ? (dv.level || 'bronze') : null } }),
        mine: db.shift_bookings.filter(b => b.driver_id === db.session && b.status === 'booked' && new Date(b.ends_at) > Date.now() - 36e5).sort((a, b) => a.starts_at.localeCompare(b.starts_at)) });
    },
    async shiftBook(slotId, day) {
      const d = db.drivers.find(x => x.id === db.session && x.status === 'active'); if (!d) err('بس السواق'); const s = db.shift_slots.find(x => x.id === slotId && x.active); if (!s) err('الشفت مو موجود');
      const today = bgNow().ymd; if (day < today || day >= ymdAdd(wkStart(today), 14)) err('ما يصير هذا اليوم');
      if (new Date(day + 'T12:00:00Z').getUTCDay() !== s.dow) err('اليوم غلط');
      if (day >= ymdAdd(wkStart(today), 7)) { const b = await M.shiftBoard(); if (Date.now() < new Date(b.open_at[d.level || 'bronze']).getTime()) err('حجز الأسبوع الجاي بعده ما انفتح إلك') }
      const st = atBg(day, s.starts), en = s.ends > s.starts ? atBg(day, s.ends) : atBg(ymdAdd(day, 1), s.ends); if (en <= Date.now()) err('هذا الشفت خلص');
      if (db.shift_bookings.some(b => b.driver_id === db.session && b.day === day && b.status === 'booked')) err('عندك شفت بهذا اليوم');
      if (db.shift_bookings.filter(b => b.slot_id === slotId && b.day === day && b.status === 'booked').length >= s.capacity) err('الشفت تعبّى');
      const b = { id: uid(), slot_id: slotId, driver_id: db.session, day, starts_at: st.toISOString(), ends_at: en.toISOString(), status: 'booked', started_at: null, ended_at: null, created_at: now() };
      db.shift_bookings.push(b); save(); return clone(b);
    },
    async shiftCancel(id, reason) { const b = db.shift_bookings.find(x => x.id === id && x.driver_id === db.session && x.status === 'booked'); if (!b) err('الحجز مو موجود'); if (b.started_at) err('بديت الشفت'); if (new Date(b.starts_at) - Date.now() < 864e5 && !reason) err('باقي أقل من يوم — لازم سبب'); b.status = 'cancelled'; b.cancel_reason = reason || null; save() },
    async shiftStart(id, lat, lng) { const b = db.shift_bookings.find(x => x.id === id && x.driver_id === db.session && x.status === 'booked'); if (!b) err('الحجز مو موجود'); if (Date.now() < new Date(b.starts_at) - 15 * 6e4) err('بعد ما وصل وقت الشفت'); b.started_at = now(); const d = db.drivers.find(x => x.id === db.session); d.online = true; save(); return clone(b) },
    async shiftEnd(id) { const b = db.shift_bookings.find(x => x.id === id && x.driver_id === db.session); if (!b || !b.started_at) err('ما يصير'); b.ended_at = now(); save(); return clone(b) },
    async shiftPoints() { const mine = db.shift_bookings.filter(b => b.driver_id === db.session); const late = mine.filter(b => b.started_at && new Date(b.started_at) - new Date(b.starts_at) > 20 * 6e4).length; return { points: 100 - late * 5, late, early: 0, noshow: 0, done: mine.filter(b => b.ended_at).length } },
    async slotSave(d) { if (!isAdmin()) err('للإدارة بس'); let s = d.id && db.shift_slots.find(x => x.id === d.id); if (!s) { s = { id: uid() }; db.shift_slots.push(s) } Object.assign(s, { dow: d.dow, starts: d.starts, ends: d.ends, capacity: d.capacity, active: d.active !== false }); save(); return clone(s) },
    async slotDelete(id) { db.shift_slots = db.shift_slots.filter(x => x.id !== id); save() },
    // ── الإشعارات (بالتجربة ما تشتغل) ──
    async pushStatus() { if (!isOwner()) err('للمؤسس بس'); return { key: !!db.fcmKey, tokens: 0, last: null } },
    async pushTest() { },
    async uploadFcmKey() { db.fcmKey = true; save() },
    watch(table, filter, cb) { const s = { table, filter, cb }; subs.push(s); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1) } },
    // للتجربة: ترجيع كلشي من الأول
    PREVIEW_PW: PREVIEW,
    reset() { db = seed(); if (PREVIEW) { db.profiles.forEach(p => { if (/^964770000000[0-9]$/.test(p.phone)) p.pw = '123456' }); db.pwSeed = true } save() }
  };
  window.MockAPI = M;
})();
