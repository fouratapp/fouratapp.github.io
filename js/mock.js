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
      settings: { commission_rate: 0.05, service_fee: 250, delivery_base: 1000, delivery_step_m: 500, delivery_step_fee: 250, delivery_max: 3000, city_center: { lat: CENTER[0], lng: CENTER[1] }, city_radius_m: 3000, ordering_open: true },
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
      orders: [], order_items: [], offers: [], session: null
    };
    return db;
  }
  let db; try { db = JSON.parse(localStorage.getItem(K)) || seed() } catch (e) { db = seed() }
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
  function withItems(o) { const x = clone(o); x.order_items = db.order_items.filter(i => i.order_id === o.id).map(clone); const s = db.shops.find(s => s.id === o.shop_id); x.shops = s ? clone(s) : null; return x }
  function sync(o) {
    db.offers = db.offers.filter(f => f.order_id !== o.id);
    if (!o.driver_id && (o.status === 'accepted' || o.status === 'ready')) {
      const s = db.shops.find(s => s.id === o.shop_id);
      const f = { order_id: o.id, shop_id: s.id, shop_name: s.name, shop_lat: s.lat, shop_lng: s.lng, addr_lat: o.addr_lat, addr_lng: o.addr_lng, addr_label: o.addr_label, delivery_fee: o.delivery_fee, total: o.total, items_count: db.order_items.filter(i => i.order_id === o.id).reduce((a, i) => a + i.qty, 0), ready_by: new Date(new Date(o.accepted_at || now()).getTime() + (o.prep_minutes || 15) * 60000).toISOString(), created_at: now() };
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
    async menu(shopId) { await wait(); return { cats: clone(db.categories.filter(c => c.shop_id === shopId).sort((a, b) => a.sort - b.sort)), prods: clone(db.products.filter(p => p.shop_id === shopId).sort((a, b) => a.sort - b.sort)) } },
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
      let sub = 0; items.forEach(it => { const p = db.products.find(p => p.id === it.product_id && p.shop_id === shopId); if (!p) err('أكلة مو موجودة'); if (!p.available) err('«' + p.name + '» خلصانة هسه'); const u = unitOf(p, it.opts); sub += u.unit * it.qty });
      const num = db.orders.filter(o => o.shop_id === shopId).reduce((a, o) => Math.max(a, o.number), 0) + 1;
      const o = { id: uid(), number: num, customer_id: u.id, shop_id: shopId, driver_id: null, status: 'pending', customer_name: u.name, customer_phone: u.phone, addr_lat: addr.lat, addr_lng: addr.lng, addr_label: addr.label, addr_landmark: addr.landmark, note: note || null, items_total: sub, delivery_fee: fee(addr.lat, addr.lng), service_fee: db.settings.service_fee, commission: Math.round(sub * db.settings.commission_rate), prep_minutes: null, created_at: now(), shop_cash_paid: false, commission_settled: false, service_settled: false, rating: null };
      o.total = o.items_total + o.delivery_fee + o.service_fee;
      db.orders.unshift(o);
      items.forEach(it => { const p = db.products.find(p => p.id === it.product_id); const u = unitOf(p, it.opts); db.order_items.push({ id: uid(), order_id: o.id, product_id: p.id, name: p.name, price: u.unit, qty: it.qty, note: it.note || null, options: u.label }) });
      save(); emit('orders', o, 'INSERT'); return clone(o);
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
    async saveProduct(p) { p = cleanOpts(Object.assign({}, p)); delete p._k; if (p.id) { Object.assign(db.products.find(x => x.id === p.id), p) } else { p = Object.assign({ id: uid(), sort: 0, available: true, created_at: now() }, p); db.products.push(p) } save(); return clone(p) },
    async setAvailable(id, v) { db.products.find(p => p.id === id).available = v; save() },
    async deleteProduct(id) { db.products = db.products.filter(p => p.id !== id); save() },
    async myDriver() { const d = db.drivers.find(d => d.id === db.session); return d ? clone(d) : null },
    async createDriver(d) { const r = Object.assign({ id: db.session, created_at: now() }, d, { status: 'pending', deposit_paid: false, online: false }); db.drivers.push(r); save(); return clone(r) },
    async setOnline(b) { if (b && !activeDriver()) err('حسابك مو مفعّل'); db.drivers.find(d => d.id === db.session).online = b; save() },
    async ping(lat, lng) { const d = db.drivers.find(d => d.id === db.session); if (d) { d.last_lat = lat; d.last_lng = lng; save() } },
    async offers() { return activeDriver() ? clone(db.offers) : [] },
    async claim(id) {
      await wait(300); if (!activeDriver()) err('حسابك مو مفعّل');
      if (db.orders.some(o => o.driver_id === db.session && ['accepted', 'ready', 'picked'].includes(o.status))) err('كمّل مشوارك أول');
      const o = db.orders.find(o => o.id === id && !o.driver_id && ['accepted', 'ready'].includes(o.status)); if (!o) err('سائق ثاني أخذه');
      return upd(o, { driver_id: db.session, assigned_at: now() });
    },
    async pickup(id) { const o = db.orders.find(o => o.id === id && o.driver_id === db.session && ['accepted', 'ready'].includes(o.status)); if (!o) err('ما يصير هسه'); return upd(o, { status: 'picked', picked_at: now(), ready_at: o.ready_at || now() }) },
    async deliver(id, photo) { if (!photo) err('صوّر الطلب أول'); const o = db.orders.find(o => o.id === id && o.driver_id === db.session && o.status === 'picked'); if (!o) err('ما يصير هسه'); return upd(o, { status: 'delivered', delivered_at: now(), delivery_photo: photo }) },
    async driverOrders() { return db.orders.filter(o => o.driver_id === db.session).map(withItems) },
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
