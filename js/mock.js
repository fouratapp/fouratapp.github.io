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
      settings: { commission_rate: 0.05, service_fee: 250, delivery_base: 1000, delivery_step_m: 500, delivery_step_fee: 250, delivery_max: 3000, dispatch_queue: true, city_center: { lat: CENTER[0], lng: CENTER[1] }, city_radius_m: 3000, ordering_open: true },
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
  db.order_asks = db.order_asks || [];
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
  const isAdmin = () => !!(me() && me().is_admin);
  const ownsShop = id => !!db.shops.find(s => s.id === id && s.owner_id === db.session);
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
    o.items_total = its.reduce((a, i) => a + i.price * i.qty, 0); o.commission = Math.round(o.items_total * db.settings.commission_rate);
    o.total = o.items_total + o.delivery_fee + o.service_fee; sync(o); touch(o);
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
  function upd(o, patch) { Object.assign(o, patch); o.total = o.items_total + o.delivery_fee + o.service_fee; sync(o); save(); emit('orders', o, 'UPDATE'); return clone(o) }

  const M = {
    async sendCode(phone) { await wait(300); if (!phone) err('رقم غلط'); return { test_code: '1234' } },
    async quickLogin(phone) { return M.verifyCode(phone, '1234') },
    async verifyCode(phone, code) {
      await wait(300); if (code !== '1234') err('الرمز غلط');
      let p = db.profiles.find(x => x.phone === phone);
      if (!p) { p = { id: uid(), phone, name: null, is_admin: false, blocked: false, created_at: now() }; db.profiles.push(p) }
      db.session = p.id; save(); return true;
    },
    async session() { return db.session ? { id: db.session } : null },
    async signOut() { db.session = null; save() },
    async profile() { return me() ? clone(me()) : null },
    async setName(name) { me().name = name; save() },
    async settings() { return clone(db.settings) },
    async addresses() { return clone(db.addresses.filter(a => a.user_id === db.session)) },
    async addAddress(a) { const r = Object.assign({ id: uid(), user_id: db.session, created_at: now(), is_default: true }, a); db.addresses.unshift(r); save(); return clone(r) },
    async shops() { await wait(); return clone(db.shops.filter(s => s.status === 'active').sort((a, b) => a.sort - b.sort)) },
    async shopById(id) { const s = db.shops.find(s => s.id === id && (s.status === 'active' || s.owner_id === db.session || isAdmin())); return s ? clone(s) : null },
    async menu(shopId) { await wait(); const own = ownsShop(shopId) || isAdmin(); return { cats: clone(db.categories.filter(c => c.shop_id === shopId).sort((a, b) => a.sort - b.sort)), prods: clone(db.products.filter(p => p.shop_id === shopId && (own || !p.hidden)).sort((a, b) => a.sort - b.sort)) } },
    async promos() { return db.promos.filter(p => p.active).map(p => Object.assign(clone(p), { shops: clone(db.shops.find(s => s.id === p.shop_id)) })) },
    async quote(shopId, items, lat, lng) {
      const sub = items.reduce((a, it) => { const p = db.products.find(p => p.id === it.product_id && p.shop_id === shopId); return a + (p ? unitOf(p, it.opts).unit * it.qty : 0) }, 0);
      const f = fee(lat, lng); return { items_total: sub, delivery_fee: f, service_fee: db.settings.service_fee, total: sub + f + db.settings.service_fee };
    },
    async placeOrder(shopId, items, addr, note) {
      await wait(400); const u = me(); if (!u) err('لازم تسجّل دخول');
      if (!db.settings.ordering_open) err('الطلبات مسدودة هسه');
      const s = db.shops.find(s => s.id === shopId); if (!s || s.status !== 'active') err('المحل مو موجود');
      if (!s.is_open) err('المحل مسدود هسه'); if (s.owner_id === u.id) err('ما تگدر تطلب من محلك');
      let sub = 0; items.forEach(it => { const p = db.products.find(p => p.id === it.product_id && p.shop_id === shopId); if (!p || p.hidden) err('أكلة مو موجودة'); if (!p.available) err('«' + p.name + '» خلصانة هسه'); const u = unitOf(p, it.opts); sub += u.unit * it.qty });
      const num = db.orders.filter(o => o.shop_id === shopId).reduce((a, o) => Math.max(a, o.number), 0) + 1;
      const o = { id: uid(), number: num, customer_id: u.id, shop_id: shopId, driver_id: null, status: 'pending', customer_name: u.name, customer_phone: u.phone, addr_lat: addr.lat, addr_lng: addr.lng, addr_label: addr.label, addr_landmark: addr.landmark, note: note || null, items_total: sub, delivery_fee: fee(addr.lat, addr.lng), service_fee: db.settings.service_fee, commission: Math.round(sub * db.settings.commission_rate), prep_minutes: null, created_at: now(), shop_cash_paid: false, commission_settled: false, service_settled: false, rating: null };
      o.total = o.items_total + o.delivery_fee + o.service_fee;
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
    async contacts(id) { const o = db.orders.find(o => o.id === id); const s = db.shops.find(s => s.id === o.shop_id); const d = db.drivers.find(d => d.id === o.driver_id); const dp = d && db.profiles.find(p => p.id === d.id); return { shop_name: s.name, shop_phone: s.phone, shop_lat: s.lat, shop_lng: s.lng, driver_name: d && d.full_name, driver_vehicle: d && d.vehicle, driver_phone: dp && dp.phone, driver_lat: d && d.last_lat, driver_lng: d && d.last_lng } },
    async myShop() { const s = db.shops.find(s => s.owner_id === db.session); return s ? clone(s) : null },
    async createShop(d) { const s = Object.assign({ id: uid(), owner_id: db.session, status: 'pending', is_open: false, prep_minutes: 15, open_time: '10:00', close_time: '23:00', open_days: [0, 1, 2, 3, 4, 5, 6], sort: 0, rating_sum: 0, rating_count: 0, created_at: now() }, d, { status: 'pending' }); db.shops.push(s); save(); return clone(s) },
    async updateShop(id, patch) { const s = db.shops.find(s => s.id === id); if (!ownsShop(id)) err('مو محلك'); ['status', 'sort', 'owner_id'].forEach(k => delete patch[k]); Object.assign(s, patch); save(); return clone(s) },
    async shopOrders(shopId) { return db.orders.filter(o => o.shop_id === shopId).map(withItems) },
    async shopMoneyOrders(shopId) { return clone(db.orders.filter(o => o.shop_id === shopId && o.status === 'delivered')) },
    async respond(id, accept, prep, reason) {
      const o = db.orders.find(o => o.id === id && o.status === 'pending' && ownsShop(o.shop_id)); if (!o) err('الطلب مو موجود أو انرد عليه');
      return accept ? upd(o, { status: 'accepted', accepted_at: now(), prep_minutes: prep || db.shops.find(s => s.id === o.shop_id).prep_minutes }) : upd(o, { status: 'rejected', cancelled_at: now(), reject_reason: reason || null });
    },
    async ready(id) { const o = db.orders.find(o => o.id === id && o.status === 'accepted' && ownsShop(o.shop_id)); if (!o) err('ما يصير هسه'); return upd(o, { status: 'ready', ready_at: now() }) },
    async confirmCash(shopId, driverId) { let n = 0; db.orders.forEach(o => { if (o.shop_id === shopId && o.driver_id === driverId && o.status === 'delivered' && !o.shop_cash_paid) { o.shop_cash_paid = true; o.shop_cash_at = now(); n++ } }); save(); return n },
    async saveCategory(c) { if (c.id) { Object.assign(db.categories.find(x => x.id === c.id), c) } else { c = Object.assign({ id: uid(), sort: 0 }, c); db.categories.push(c) } save(); return clone(c) },
    async deleteCategory(id) { db.categories = db.categories.filter(c => c.id !== id); db.products.forEach(p => { if (p.category_id === id) p.category_id = null }); save() },
    async saveProduct(p) { p = cleanOpts(Object.assign({}, p)); delete p._k; if (p.was_price && (p.was_price <= p.price || (p.options || []).some(g => g.t === 'size'))) p.was_price = null; if (p.id) { Object.assign(db.products.find(x => x.id === p.id), p) } else { p = Object.assign({ id: uid(), sort: 0, available: true, created_at: now() }, p); db.products.push(p) } save(); return clone(p) },
    async setAvailable(id, v) { db.products.find(p => p.id === id).available = v; save() },
    async deleteProduct(id) { db.products = db.products.filter(p => p.id !== id); save() },
    async myDriver() { const d = db.drivers.find(d => d.id === db.session); return d ? clone(d) : null },
    async createDriver(d) { const r = Object.assign({ id: db.session, created_at: now() }, d, { status: 'pending', deposit_paid: false, online: false }); db.drivers.push(r); save(); return clone(r) },
    async setOnline(b) { if (b && !activeDriver()) err('حسابك مو مفعّل'); db.drivers.find(d => d.id === db.session).online = b; save() },
    async ping(lat, lng) { const d = db.drivers.find(d => d.id === db.session); if (d) { d.last_lat = lat; d.last_lng = lng; save() } },
    async offers() { return activeDriver() ? clone(db.offers.filter(f => { const h = holder(f); return !h || h === db.session })) : [] },
    async claim(id) {
      await wait(300); if (!activeDriver()) err('حسابك مو مفعّل');
      if (db.orders.some(o => o.driver_id === db.session && ['accepted', 'ready', 'picked'].includes(o.status))) err('كمّل مشوارك أول');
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
    async adminOrders() { if (!isAdmin()) err('للإدارة بس'); return db.orders.map(withItems) },
    async adminMoney() { return db.orders.filter(o => o.status === 'delivered').map(o => Object.assign(clone(o), { shops: { name: (db.shops.find(s => s.id === o.shop_id) || {}).name } })) },
    async setShop(id, status, sort) { if (!isAdmin()) err('للإدارة بس'); const s = db.shops.find(s => s.id === id); s.status = status; if (sort != null) s.sort = sort; if (status !== 'active') s.is_open = false; save(); return clone(s) },
    async setDriver(id, status, deposit) { if (!isAdmin()) err('للإدارة بس'); const d = db.drivers.find(d => d.id === id); d.status = status; if (deposit != null) d.deposit_paid = deposit; if (status !== 'active') d.online = false; save(); return clone(d) },
    async settleShop(id) { let n = 0; db.orders.forEach(o => { if (o.shop_id === id && o.status === 'delivered' && !o.commission_settled) { o.commission_settled = true; n++ } }); save(); return n },
    async settleDriver(id) { let n = 0; db.orders.forEach(o => { if (o.driver_id === id && o.status === 'delivered' && !o.service_settled) { o.service_settled = true; n++ } }); save(); return n },
    async setSetting(k, v) { db.settings[k] = v; save() },
    async adminCancel(id, reason) { const o = db.orders.find(o => o.id === id); return upd(o, { status: 'cancelled', cancelled_at: now(), reject_reason: reason }) },
    async savePromo(p) { if (p.id) Object.assign(db.promos.find(x => x.id === p.id), p); else db.promos.push(Object.assign({ id: uid(), active: true, sort: 0 }, p)); save() },
    async deletePromo(id) { db.promos = db.promos.filter(p => p.id !== id); save() },
    async signed(path) { return path && path.length > 3 ? path : '' },
    async upload(bucket, blob) { await wait(200); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob) }) },
    async savePushToken() { },
    watch(table, filter, cb) { const s = { table, filter, cb }; subs.push(s); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1) } },
    // للتجربة: ترجيع كلشي من الأول
    reset() { db = seed(); save() }
  };
  window.MockAPI = M;
})();
