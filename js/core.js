// فرات — النواة: الحالة، التنقل، الاتصال بالسيرفر، وأدوات الشاشات
(function () {
  const C = window.FOURAT;
  const MOCK = /[?&]mock=1/.test(location.search) || !!(window.FOURAT && window.FOURAT.MOCK);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const money = n => '<span class="num">' + fmt(n) + '</span> د.ع';
  const store = {
    get(k, d) { try { const v = localStorage.getItem('fourat.' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem('fourat.' + k, JSON.stringify(v)) } catch (e) { } },
    del(k) { try { localStorage.removeItem('fourat.' + k) } catch (e) { } }
  };

  // ───────── الحالة ─────────
  const S = {
    user: null, profile: null,
    role: store.get('role', 'customer'),
    shop: null, driver: null, settings: {},
    cart: store.get('cart', { shopId: null, shopName: '', items: {} }),
    address: store.get('address', null)
  };

  // ───────── أدوات ─────────
  function toast(msg, err) {
    const box = $('#toast'); box.innerHTML = ''; const d = document.createElement('div');
    d.className = err ? 'err' : ''; d.textContent = msg; box.appendChild(d);
    setTimeout(() => d.remove(), err ? 4200 : 2600);
  }
  function errMsg(e) {
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
    if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return 'ماكو إنترنت، جرّب مرة ثانية';
    if (/JWT|token|session/i.test(m)) return 'انتهت الجلسة، ادخل مرة ثانية';
    if (/[\u0600-\u06FF]/.test(m)) return m.replace(/^.*?ERROR:\s*/, '');
    return 'صار خطأ، جرّب مرة ثانية';
  }
  function fail(e) { console.error(e); toast(errMsg(e), true) }
  function hm(ts) {
    if (!ts) return '';
    const d = new Date(ts); let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return h + ':' + m + ' ' + ap;
  }
  function dayLabel(ts) {
    const d = new Date(ts), n = new Date();
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    const diff = Math.round((b - a) / 864e5);
    if (diff === 0) return 'اليوم'; if (diff === 1) return 'البارحة';
    return d.getDate() + '/' + (d.getMonth() + 1);
  }
  function distM(a, b, c, d) {
    const R = 6371000, t = x => x * Math.PI / 180;
    const h = Math.sin(t(c - a) / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(t(d - b) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const km = m => (m < 1000 ? Math.round(m / 50) * 50 + ' م' : (m / 1000).toFixed(1) + ' كم');
  const STATUS = {
    pending: 'ينتظر المحل', accepted: 'يتجهّز', ready: 'جاهز', picked: 'بالطريق',
    delivered: 'وصل', rejected: 'انرفض', cancelled: 'انلغى'
  };
  const TYPES = { restaurant: 'مطعم', market: 'ماركت', cosmetics: 'كوزمتك', other: 'محل' };
  const TYPE_ICON = { restaurant: 'fork', market: 'basket', cosmetics: 'lip', other: 'shop' };

  function normPhone(v) {
    let d = String(v || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
    if (d.startsWith('00964')) d = d.slice(5); else if (d.startsWith('964')) d = d.slice(3);
    if (d.startsWith('0')) d = d.slice(1);
    return /^7\d{9}$/.test(d) ? '964' + d : null;
  }
  const showPhone = p => p ? '0' + String(p).replace(/^964/, '') : '';
  // رقم الموبايل العراقي بالخانات (data-ph): بس 10 أرقام بعد الصفر، يبدي بـ 7 — ما ينكتب رقم زايد،
  // وتحت الخانة يبين «باقي 3 أرقام» أو «✓ الرقم كامل». data-ph="0" يبيّن الصفر (0770…)، و"964" بلا صفر (جنب +964)
  function phoneDigits(v) {
    let d = String(v || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
    if (d.startsWith('00964')) d = d.slice(5); else if (d.startsWith('964') && d.length > 10) d = d.slice(3);
    if (d.startsWith('0')) d = d.slice(1);
    return d.slice(0, 10);
  }
  function fmtPhoneInput(t) {
    const d = phoneDigits(t.value);
    const f = (t.dataset.ph === '0' && d ? '0' : '') + [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ');
    if (t.value !== f) { t.value = f; try { t.setSelectionRange(f.length, f.length) } catch (e) { } }
    const lb = t.closest('label') || t;
    let h = lb.nextElementSibling;
    if (!h || !h.classList.contains('ph-hint')) { h = document.createElement('p'); h.className = 'ph-hint tiny'; h.style.cssText = 'margin:6px 8px 0;font-weight:600'; lb.after(h) }
    if (!d.length) { h.textContent = ''; return }
    if (d[0] !== '7') { h.style.color = '#C2410C'; h.textContent = 'رقم الموبايل العراقي يبدي بـ 07'; return }
    const left = 10 - d.length;
    if (left > 0) { h.style.color = '#7D8E9E'; h.textContent = 'باقي ' + left + (left === 1 ? ' رقم' : left === 2 ? ' رقمين' : ' أرقام'); return }
    h.style.color = '#0A7874'; h.textContent = '✓ الرقم كامل';
  }
  document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('input[data-ph]')) fmtPhoneInput(t) }, true);

  // ───────── الاتصال بالسيرفر ─────────
  let sb = null;
  if (!MOCK && window.supabase) {
    sb = supabase.createClient(C.SB_URL, C.SB_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'fourat-auth', detectSessionInUrl: false }
    });
  }
  async function q(p) { const r = await p; if (r.error) throw r.error; return r.data }
  // أخطاء الإيميل بالعراقي
  function mailErr(e) {
    const m = (e && (e.message || e.msg)) || '', c = e && (e.code || e.error_code) || '';
    if (/expired|invalid/i.test(m) || /otp_expired/.test(c)) return new Error('الرمز غلط أو انتهى — اطلب رمز جديد');
    if (/only request this after|security purposes/i.test(m)) return new Error('انتظر دقيقة وبعدين اطلب رمز جديد');
    if (/rate limit/i.test(m) || /over_email_send_rate_limit/.test(c)) return new Error('هواية طلبات هسه، جرّب بعد شوية');
    if (/not authorized/i.test(m)) return new Error('الإيميلات بعدها ما مفعّلة بالسيرفر');
    if (/valid email|invalid format|unable to validate/i.test(m)) return new Error('اكتب الإيميل صحيح، مثل ali@gmail.com أو ali@icloud.com');
    if (/signups? not allowed/i.test(m)) return new Error('هذا الإيميل ما مسجّل — دوس «سجّل هسه» وسوّي حساب');
    if (/password.*(at least|short)|at least.*characters/i.test(m)) return new Error('كلمة المرور لازم 6 حروف أو أرقام على الأقل');
    if (/weak|pwned|easy to guess/i.test(m)) return new Error('هاي الكلمة سهلة هواية، اختار غيرها');
    if (/already registered|already been registered/i.test(m)) return new Error('هذا الإيميل مسجّل من قبل — ادخل بكلمة المرور، أو دوس «نسيت كلمة المرور؟»');
    return new Error(m || 'ما صار، جرّب مرة ثانية');
  }

  const Real = {
    async sendCode(phone) {
      const r = await sb.functions.invoke('auth-otp', { body: { action: 'send', phone } });
      if (r.error) throw await fnErr(r.error);
      return r.data || {};
    },
    async verifyCode(phone, code) {
      const r = await sb.functions.invoke('auth-otp', { body: { action: 'verify', phone, code } });
      if (r.error) throw await fnErr(r.error);
      let v = await sb.auth.verifyOtp({ token_hash: r.data.token_hash, type: 'magiclink' });
      if (v.error) v = await sb.auth.verifyOtp({ token_hash: r.data.token_hash, type: 'email' });
      if (v.error) throw v.error;
      return true;
    },
    // الدخول بالإيميل (1.13.0): رمز يوصل للإيميل (Supabase Auth)
    // create=false: «نسيت كلمة المرور» — بس لحساب موجود
    async emailCode(email, create) {
      const r = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: create !== false } });
      if (r.error) throw mailErr(r.error);
      return {};
    },
    // kind: signup (تأكيد الإيميل بالتسجيل) أو email (رمز الدخول / نسيت كلمة المرور)
    async verifyEmail(email, token, kind) {
      let r = await sb.auth.verifyOtp({ email, token, type: kind === 'signup' ? 'signup' : 'email' });
      if (r.error && kind === 'signup') r = await sb.auth.verifyOtp({ email, token, type: 'email' });
      if (r.error) throw mailErr(r.error);
      return true;
    },
    // 1.16.0: الدخول بالإيميل + كلمة المرور
    async emailLogin(email, password) {
      const r = await sb.auth.signInWithPassword({ email, password });
      if (r.error) {
        const m = r.error.message || '';
        if (/invalid login credentials/i.test(m)) throw new Error('الإيميل أو كلمة المرور غلط — إذا دخلت قبل بالرمز، دوس «نسيت كلمة المرور؟»');
        if (/not confirmed/i.test(m)) throw new Error('إيميلك بعده ما تأكّد — دوس «سجّل هسه» حتى يوصلك الرمز');
        throw mailErr(r.error);
      }
      return true;
    },
    async emailSignUp(email, password, name) {
      const r = await sb.auth.signUp({ email, password, options: { data: { name } } });
      if (r.error) throw mailErr(r.error);
      const u = r.data && r.data.user;
      // الإيميل مسجّل ومأكّد من قبل: Supabase ما يبيّن، بس يرجّع مستخدم بلا هويات
      if (u && Array.isArray(u.identities) && u.identities.length === 0) throw new Error('هذا الإيميل مسجّل من قبل — ادخل بكلمة المرور، أو دوس «نسيت كلمة المرور؟»');
      if (r.data && r.data.session) await sb.auth.signOut();   // ما لازم يصير — التأكيد شغّال
      return {};
    },
    async resendSignup(email) {
      const r = await sb.auth.resend({ type: 'signup', email });
      if (r.error) throw mailErr(r.error);
      return {};
    },
    async setMyPhone(phone, name) { return q(sb.rpc('set_my_phone', { p_phone: phone, p_name: name || null })) },
    // مؤقت (بدون رمز): الحساب = الرقم. لازم ينشال من يرجع رمز الواتساب
    async quickLogin(phone) {
      const email = phone + '@users.fourat.app', password = 'Fourat#' + phone + '#tmp';
      let r = await sb.auth.signInWithPassword({ email, password });
      if (!r.error) return true;
      if (!/invalid login credentials/i.test(r.error.message || '')) throw r.error;
      let auto = null;
      try { const st = await (await fetch(C.SB_URL + '/auth/v1/settings', { headers: { apikey: C.SB_KEY } })).json(); auto = st.mailer_autoconfirm } catch (e) { }
      if (auto === false) throw new Error('التسجيل مو مفعّل بعد بالسيرفر');
      r = await sb.auth.signUp({ email, password, options: { data: { phone } } });
      if (r.error) throw r.error;
      if (!r.data.session) throw new Error('التسجيل مو مفعّل بعد بالسيرفر');
      return true;
    },
    // كلمة المرور: new = ما مسجّل، none = بعده ما اختار، set = عنده كلمة
    async loginState(phone) { return q(sb.rpc('login_state', { p_phone: phone })) },
    async passLogin(phone, pw) {
      const r = await sb.auth.signInWithPassword({ email: phone + '@users.fourat.app', password: pw });
      if (r.error) throw new Error(/invalid login credentials/i.test(r.error.message || '') ? 'كلمة المرور غلط' : r.error.message);
      return true;
    },
    async setPassword(pw) {
      const r = await sb.auth.updateUser({ password: pw });
      if (r.error) {
        const m = r.error.message || '';
        throw new Error(/at least|short/i.test(m) ? 'كلمة المرور لازم 6 حروف أو أرقام على الأقل' : /different/i.test(m) ? 'اختار كلمة غير هاي' : /weak|pwned|easy/i.test(m) ? 'هاي الكلمة سهلة هواية، اختار غيرها' : m);
      }
      return true;
    },
    async myPwSet() { return q(sb.rpc('my_pw_set')) },
    async deleteMyAccount() { await q(sb.rpc('delete_my_account')); try { await sb.auth.signOut() } catch (e) { } },
    async resetPassword(userId) { return q(sb.rpc('admin_reset_password', { p_user: userId })) },
    async session() { const r = await sb.auth.getSession(); return r.data.session ? r.data.session.user : null },
    async signOut() { await sb.auth.signOut() },
    async profile() { const u = await Real.session(); if (!u) return null; return q(sb.from('profiles').select('*').eq('id', u.id).maybeSingle()) },
    async setName(name) { const u = await Real.session(); return q(sb.from('profiles').update({ name }).eq('id', u.id)) },
    async settings() { const rows = await q(sb.from('settings').select('key,value')); const o = {}; rows.forEach(r => o[r.key] = r.value); return o },
    async addresses() { return q(sb.from('addresses').select('*').order('created_at', { ascending: false })) },
    async addAddress(a) { const u = await Real.session(); return q(sb.from('addresses').insert(Object.assign({ user_id: u.id }, a)).select().single()) },
    async shops() { return q(sb.from('shops').select('*').eq('status', 'active').order('sort').order('created_at')) },
    async shopById(id) { return q(sb.from('shops').select('*').eq('id', id).maybeSingle()) },
    async menu(shopId) {
      const [cats, prods] = await Promise.all([
        q(sb.from('categories').select('*').eq('shop_id', shopId).order('sort').order('name')),
        q(sb.from('products').select('*').eq('shop_id', shopId).order('sort').order('created_at'))]);
      return { cats, prods };
    },
    async promos() { return q(sb.from('promos').select('*, shops(name,logo_url,type)').eq('active', true).order('featured', { ascending: false }).order('sort')) },
    async quote(shopId, items, lat, lng, code) { return q(sb.rpc('quote_order', { p_shop: shopId, p_items: items, p_lat: lat, p_lng: lng, p_code: code || null })) },
    async placeOrder(shopId, items, addr, note, when, code) { return q(sb.rpc('place_order', { p_shop: shopId, p_items: items, p_address: addr, p_note: note || null, p_when: when || null, p_code: code || null })) },
    async myCoupons(shopId) { return q(sb.rpc('my_coupons', { p_shop: shopId || null })) },
    async search(text) { return q(sb.rpc('search_all', { p_q: text })) },
    async topProducts(shopId, n) { return q(sb.rpc('top_products', { p_shop: shopId || null, p_limit: n || 12 })) },
    async myOrders() { const u = await Real.session(); return q(sb.from('orders').select('*, shops(name,logo_url), order_items(*)').eq('customer_id', u.id).order('created_at', { ascending: false }).limit(60)) },
    async orderById(id) { return q(sb.from('orders').select('*, shops(name,logo_url,phone,lat,lng), order_items(*), order_asks(*)').eq('id', id).maybeSingle()) },
    async cancelOrder(id) { return q(sb.rpc('customer_cancel', { p_order: id })) },
    async rate(id, n) { return q(sb.rpc('rate_order', { p_order: id, p_stars: n })) },
    async contacts(id) { return q(sb.rpc('order_contacts', { p_order: id })) },
    // تعديل الطلب قبل ما يطلع: «خلصت؟» والبديل والإضافة
    async itemCheck(id, on) { return q(sb.rpc('shop_item_check', { p_item: id, p_on: on })) },
    async itemQty(id, qty) { return q(sb.rpc('shop_item_qty', { p_item: id, p_qty: qty })) },
    async itemAsk(id, msg, alt, qty, opts) { return q(sb.rpc('shop_item_ask', { p_item: id, p_msg: msg || null, p_alt: alt || null, p_alt_qty: qty || 1, p_alt_opts: opts || [] })) },
    async addPropose(orderId, d) { return q(sb.rpc('shop_add_propose', { p_order: orderId, p_prod: d.prod || null, p_qty: d.qty || 1, p_opts: d.opts || [], p_msg: d.msg || null, p_name: d.name || null, p_price: d.price || null })) },
    async askCancel(id) { return q(sb.rpc('shop_ask_cancel', { p_ask: id })) },
    async askAnswer(id, choice, reply) { return q(sb.rpc('cust_ask_answer', { p_ask: id, p_choice: choice, p_reply: reply || null })) },
    async custAdd(orderId, prod, qty, opts) { return q(sb.rpc('cust_item_add', { p_order: orderId, p_prod: prod, p_qty: qty, p_opts: opts || [] })) },
    // المحل
    async myShop() { const u = await Real.session(); return q(sb.from('shops').select('*').eq('owner_id', u.id).order('created_at').limit(1).maybeSingle()) },
    async createShop(d) { const u = await Real.session(); return q(sb.from('shops').insert(Object.assign({ owner_id: u.id }, d)).select().single()) },
    async shopSetLocation(id, lat, lng) { return q(sb.rpc('shop_set_location', { p_shop: id, p_lat: lat, p_lng: lng })) },
    async updateShop(id, patch) { return q(sb.from('shops').update(patch).eq('id', id).select().single()) },
    async shopOrders(shopId, days) {
      const since = new Date(Date.now() - (days || 2) * 864e5).toISOString();
      return q(sb.from('orders').select('*, order_items(*), order_asks(*)').eq('shop_id', shopId).gte('created_at', since).order('created_at', { ascending: false }));
    },
    async shopMoneyOrders(shopId) { return q(sb.from('orders').select('id,number,items_total,discount,disc_shop,shop_cash,coupon_title,commission,commission_settled,shop_cash_paid,driver_id,delivered_at,created_at,status').eq('shop_id', shopId).eq('status', 'delivered').order('delivered_at', { ascending: false }).limit(500)) },
    async respond(id, accept, prep, reason) { return q(sb.rpc('shop_respond', { p_order: id, p_accept: accept, p_prep: prep || null, p_reason: reason || null })) },
    async ready(id) { return q(sb.rpc('shop_ready', { p_order: id })) },
    async confirmCash(shopId, driverId) { return q(sb.rpc('shop_confirm_cash', { p_shop: shopId, p_driver: driverId })) },
    async saveCategory(c) { return c.id ? q(sb.from('categories').update({ name: c.name, sort: c.sort || 0 }).eq('id', c.id).select().single()) : q(sb.from('categories').insert(c).select().single()) },
    async deleteCategory(id) { return q(sb.from('categories').delete().eq('id', id)) },
    async saveProduct(p) {
      const row = { name: p.name, price: p.price, description: p.description || null, category_id: p.category_id || null, image_url: p.image_url || null, available: p.available !== false, options: p.options || [], hidden: !!p.hidden, was_price: p.was_price || null };
      return p.id ? q(sb.from('products').update(row).eq('id', p.id).select().single()) : q(sb.from('products').insert(Object.assign({ shop_id: p.shop_id }, row)).select().single());
    },
    async setAvailable(id, v) { return q(sb.from('products').update({ available: v }).eq('id', id)) },
    async deleteProduct(id) { return q(sb.from('products').delete().eq('id', id)) },
    // السائق
    async myDriver() { const u = await Real.session(); return q(sb.from('drivers').select('*').eq('id', u.id).maybeSingle()) },
    async createDriver(d) { const u = await Real.session(); return q(sb.from('drivers').insert(Object.assign({ id: u.id }, d)).select().single()) },
    async setOnline(b) { return q(sb.rpc('driver_set_online', { p_online: b })) },
    async ping(lat, lng) { return q(sb.rpc('driver_ping', { p_lat: lat, p_lng: lng })) },
    async offers() { return q(sb.from('order_offers').select('*').order('created_at')) },
    async claim(id) { return q(sb.rpc('driver_claim', { p_order: id })) },
    async queuePass(id) { return q(sb.rpc('driver_queue_pass', { p_order: id })) },
    async driverStats(id) { return q(sb.rpc('driver_stats', id ? { p_driver: id } : {})) },
    async rateDriver(id, n, why) { return q(sb.rpc('rate_driver', { p_order: id, p_stars: n, p_reason: why || null })) },
    async pickup(id) { return q(sb.rpc('driver_pickup', { p_order: id })) },
    async deliver(id, photo) { return q(sb.rpc('driver_deliver', { p_order: id, p_photo: photo })) },
    async driverOrders() { const u = await Real.session(); return q(sb.from('orders').select('*, shops(name,phone,lat,lng,logo_url), order_items(*)').eq('driver_id', u.id).order('created_at', { ascending: false }).limit(300)) },
    // الإدارة
    async adminShops() { return q(sb.from('shops').select('*').order('created_at', { ascending: false })) },
    async adminDrivers() { return q(sb.from('drivers').select('*, profiles(phone,blocked)').order('created_at', { ascending: false })) },
    async adminShopOrders(id) { return q(sb.from('orders').select('id,number,status,items_total,commission,commission_settled,created_at,delivered_at').eq('shop_id', id).order('created_at', { ascending: false }).limit(1000)) },
    async adminOrders(days) {
      const since = new Date(Date.now() - (days || 1) * 864e5).toISOString();
      return q(sb.from('orders').select('*, shops(name), drivers(full_name), order_items(*)').gte('created_at', since).order('created_at', { ascending: false }));
    },
    async adminMoney() { return q(sb.from('orders').select('id,shop_id,driver_id,items_total,delivery_fee,service_fee,commission,commission_settled,service_settled,delivered_at,shops(name)').eq('status', 'delivered').order('delivered_at', { ascending: false }).limit(3000)) },
    async setShop(id, status, sort) { return q(sb.rpc('admin_set_shop', { p_shop: id, p_status: status, p_sort: sort == null ? null : sort })) },
    async setDriver(id, status, deposit) { return q(sb.rpc('admin_set_driver', { p_driver: id, p_status: status, p_deposit: deposit == null ? null : deposit })) },
    async settleShop(id) { return q(sb.rpc('admin_settle_shop', { p_shop: id })) },
    async settleDriver(id) { return q(sb.rpc('admin_settle_driver', { p_driver: id })) },
    async setSetting(k, v) { return q(sb.rpc('admin_set_setting', { p_key: k, p_value: v })) },
    async adminCancel(id, reason) { return q(sb.rpc('admin_cancel_order', { p_order: id, p_reason: reason })) },
    async savePromo(p) { return p.id ? q(sb.from('promos').update(p).eq('id', p.id)) : q(sb.from('promos').insert(p)) },
    async deletePromo(id) { return q(sb.from('promos').delete().eq('id', id)) },
    // ── الإدارة مثل واصل ──
    async driverBoard() { return q(sb.rpc('admin_driver_board')) },
    async assignDriver(order, driver) { return q(sb.rpc('admin_assign_driver', { p_order: order, p_driver: driver })) },
    async adminCustomers(text) { return q(sb.rpc('admin_customers', { p_q: text || null })) },
    async customerOrders(uid) { return q(sb.from('orders').select('id,number,status,total,created_at,shops(name)').eq('customer_id', uid).order('created_at', { ascending: false }).limit(30)) },
    async setBlocked(uid, b) { return q(sb.rpc('admin_set_blocked', { p_user: uid, p_blocked: b })) },
    async adminDues() { return q(sb.rpc('admin_dues')) },
    async payments() { return q(sb.from('payments').select('*').order('created_at', { ascending: false }).limit(300)) },
    async adminReport(from, to) { return q(sb.rpc('admin_report', { p_from: from, p_to: to })) },
    async banners() { return q(sb.from('banners').select('*').order('sort').order('created_at', { ascending: false })) },
    async saveBanner(b) { return b.id ? q(sb.from('banners').update(b).eq('id', b.id)) : q(sb.from('banners').insert(b)) },
    async deleteBanner(id) { return q(sb.from('banners').delete().eq('id', id)) },
    async team() { return q(sb.rpc('admin_team')) },
    async teamSet(phone, perms) { return q(sb.rpc('admin_team_set', { p_phone: phone, p_perms: perms })) },
    async teamRemove(uid) { return q(sb.rpc('admin_team_remove', { p_user: uid })) },
    async supportMine() { const u = await Real.session(); return q(sb.from('support_msgs').select('*').eq('user_id', u.id).order('created_at').limit(300)) },
    async supportAll() { return q(sb.from('support_msgs').select('*, profiles(name,phone)').order('created_at', { ascending: false }).limit(1000)) },
    async supportThread(uid) { return q(sb.from('support_msgs').select('*').eq('user_id', uid).order('created_at').limit(300)) },
    async supportSend(body, role, uid) { return q(sb.rpc('support_send', { p_body: body, p_role: role || 'customer', p_user: uid || null })) },
    async supportRead(uid) { return q(sb.rpc('support_read', { p_user: uid || null })) },
    // ── موظفين المحل ──
    async myShops() { return q(sb.rpc('my_shops')) },
    async shopById(id) { return q(sb.from('shops').select('*').eq('id', id).maybeSingle()) },
    async staffList(shop) { return q(sb.rpc('shop_staff_list', { p_shop: shop })) },
    async staffSet(shop, phone, p) { return q(sb.rpc('shop_staff_set', { p_shop: shop, p_phone: phone, p })) },
    async staffRemove(shop, id) { return q(sb.rpc('shop_staff_remove', { p_shop: shop, p_id: id })) },
    // ── شفتات السواق ──
    async shiftBoard(week) { return q(sb.rpc('shift_board', { p_week: week || null })) },
    async shiftBook(slot, day) { return q(sb.rpc('driver_shift_book', { p_slot: slot, p_day: day })) },
    async shiftCancel(id, reason) { return q(sb.rpc('driver_shift_cancel', { p_id: id, p_reason: reason || null })) },
    async shiftStart(id, lat, lng) { return q(sb.rpc('driver_shift_start', { p_id: id, p_lat: lat, p_lng: lng })) },
    async shiftEnd(id) { return q(sb.rpc('driver_shift_end', { p_id: id })) },
    async shiftPoints(driver) { return q(sb.rpc('shift_points', driver ? { p_driver: driver } : {})) },
    async slotSave(s) { return q(sb.rpc('shift_slot_save', { p_id: s.id || null, p_dow: s.dow, p_starts: s.starts, p_ends: s.ends, p_capacity: s.capacity, p_active: s.active !== false })) },
    async slotDelete(id) { return q(sb.rpc('shift_slot_delete', { p_id: id })) },
    // ── الإشعارات ──
    async pushStatus() { return q(sb.rpc('push_status')) },
    // سجل التعديلات، نسخ المنيو، إشعار للزبائن
    async auditList(shop, kind, before) { return q(sb.rpc('audit_list', { p_shop: shop || null, p_kind: kind || null, p_before: before || null, p_limit: 60 })) },
    async copyMenu(from, to) { return q(sb.rpc('admin_copy_menu', { p_from: from, p_to: to })) },
    async broadcast(target, title, body, url, dry) { return q(sb.rpc('admin_broadcast', { p_target: target, p_title: title || '', p_body: body || '', p_url: url || null, p_dry: !!dry })) },
    async broadcasts() { return q(sb.rpc('admin_broadcasts')) },
    // «اطلب أي شي» و«وصّل غرض»
    async errandQuote(fl, fg, tl, tg) { return q(sb.rpc('errand_quote', { p_from_lat: fl == null ? null : fl, p_from_lng: fg == null ? null : fg, p_to_lat: tl, p_to_lng: tg })) },
    async errandCreate(p) { return q(sb.rpc('errand_create', { p })) },
    async myErrands() { const u = await Real.session(); return q(sb.from('errands').select('*').eq('customer_id', u.id).order('created_at', { ascending: false }).limit(40)) },
    async errandById(id) { return q(sb.from('errands').select('*').eq('id', id).maybeSingle()) },
    async errandContacts(id) { return q(sb.rpc('errand_contacts', { p_id: id })) },
    async errandOffers() { return q(sb.rpc('errand_offers')) },
    async driverErrands() { const u = await Real.session(); return q(sb.from('errands').select('*').eq('driver_id', u.id).order('created_at', { ascending: false }).limit(200)) },
    async errandClaim(id) { return q(sb.rpc('errand_claim', { p_id: id })) },
    async errandRelease(id, why) { return q(sb.rpc('errand_release', { p_id: id, p_reason: why || '' })) },
    async errandItems(id, items) { return q(sb.rpc('errand_items', { p_id: id, p_items: items })) },
    async errandBought(id, bill, photo) { return q(sb.rpc('errand_bought', { p_id: id, p_bill: bill, p_photo: photo || null })) },
    async errandPickup(id) { return q(sb.rpc('errand_pickup', { p_id: id })) },
    async errandDeliver(id, photo) { return q(sb.rpc('errand_deliver', { p_id: id, p_photo: photo })) },
    async errandCancel(id, why) { return q(sb.rpc('errand_cancel', { p_id: id, p_reason: why || null })) },
    async errandRate(id, n) { return q(sb.rpc('errand_rate', { p_id: id, p_stars: n })) },
    async adminErrands(days) { return q(sb.rpc('admin_errands', { p_days: days || 3 })) },
    // فحص صندوق السائق
    async boxState() { return q(sb.rpc('box_state', { p_driver: null })) },
    async boxSubmit(photo) { return q(sb.rpc('box_submit', { p_photo: photo })) },
    async adminBoxes(day) { return q(sb.rpc('admin_boxes', { p_day: day || null })) },
    async boxDecide(id, ok, note) { return q(sb.rpc('admin_box_decide', { p_id: id, p_ok: ok, p_note: note || null })) },
    async boxAsk(driver) { return q(sb.rpc('admin_box_ask', { p_driver: driver })) },
    // الفواتير الشهرية
    async adminInvoices(party, month) { return q(sb.rpc('admin_invoices', { p_party: party, p_month: month })) },
    async invoice(party, id, month) { return q(sb.rpc('invoice', { p_party: party, p_id: id, p_month: month })) },
    async myInvoices(party, id) { return q(sb.rpc('my_invoices', { p_party: party, p_id: id })) },
    // موافقة المواد، الواكفة، الاستعمال
    async reviewList() { return q(sb.rpc('admin_review_list')) },
    async reviewDecide(ids, ok, note) { return q(sb.rpc('admin_review_decide', { p_ids: ids, p_ok: ok, p_note: note || null })) },
    async setAutoApprove(shop, on) { return q(sb.rpc('admin_set_auto_approve', { p_shop: shop, p_on: on })) },
    async stuck() { return q(sb.rpc('admin_stuck')) },
    async track(kind, ref) { try { await sb.rpc('track', { p_kind: kind, p_ref: ref || null }) } catch (e) { } },
    async usage(days) { return q(sb.rpc('admin_usage', { p_days: days || 14 })) },
    // كوبونات الخصم
    async adminCoupons() { return q(sb.rpc('admin_coupons')) },
    async saveCoupon(c) { return q(sb.rpc('admin_coupon_save', { p: c })) },
    async couponActive(id, on) { return q(sb.rpc('admin_coupon_active', { p_id: id, p_on: on })) },
    async deleteCoupon(id) { return q(sb.rpc('admin_coupon_hide', { p_id: id })) },
    async pushTest() { return q(sb.rpc('push_test')) },
    async uploadFcmKey(text) {
      const name = 'fcm-' + Date.now() + '.json';
      const { error } = await sb.storage.from('secrets').upload(name, new Blob([text], { type: 'application/json' }), { contentType: 'application/json', upsert: false });
      if (error) throw error; return name;
    },
    async signed(path) { if (!path) return ''; if (/^https?:/.test(path)) return path; const b = path.split(':')[0], p = path.slice(b.length + 1); const r = await sb.storage.from(b).createSignedUrl(p, 3600); return r.data ? r.data.signedUrl : '' },
    async upload(bucket, blob) {
      const u = await Real.session();
      const path = u.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
      await q(sb.storage.from(bucket).upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
      if (bucket === 'pics') return sb.storage.from('pics').getPublicUrl(path).data.publicUrl;
      return bucket + ':' + path;
    },
    async dropPushToken(token) { return q(sb.from('push_tokens').delete().eq('token', token)) },
    async savePushToken(token, role) { return q(sb.rpc('save_push_token', { p_token: token, p_role: role || 'customer' })) },
    watch(table, filter, cb) {
      const opt = { event: '*', schema: 'public', table }; if (filter) opt.filter = filter;
      const ch = sb.channel(table + '-' + Math.random().toString(36).slice(2)).on('postgres_changes', opt, p => cb(p)).subscribe();
      return () => { try { sb.removeChannel(ch) } catch (e) { } };
    }
  };
  async function fnErr(e) {
    try { if (e && e.context && e.context.json) { const j = await e.context.json(); if (j && j.error) return new Error(j.error) } } catch (x) { }
    return e;
  }

  // ───────── صور: تصغير قبل الرفع ─────────
  function shrink(file, max, qual) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(1, (max || 1100) / Math.max(w, h));
        w = Math.round(w * k); h = Math.round(h * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
        c.toBlob(b => b ? res(b) : rej(new Error('صورة غلط')), 'image/jpeg', qual || 0.82);
      };
      img.onerror = () => rej(new Error('ما گدرت أفتح الصورة'));
      img.src = url;
    });
  }
  function pickPhoto(opts) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      if (opts && opts.camera) i.capture = 'environment';
      i.onchange = () => res(i.files && i.files[0] ? i.files[0] : null);
      i.click();
    });
  }
  async function uploadPhoto(bucket, opts) {
    const f = await pickPhoto(opts); if (!f) return null;
    toast('ديرفع الصورة…');
    const blob = await shrink(f, opts && opts.max, opts && opts.q);
    return App.api.upload(bucket, blob);
  }

  // ───────── الرنة ─────────
  const Ring = {
    a: null, on: false, unlocked: false,
    init() {
      const un = () => {
        if (Ring.unlocked) return; Ring.unlocked = true;
        try { Ring.a = Ring.a || new Audio('ring.mp3'); Ring.a.muted = true; const p = Ring.a.play(); if (p && p.then) p.then(() => { if (!Ring.on) { Ring.a.pause(); Ring.a.currentTime = 0 } Ring.a.muted = false }).catch(() => { Ring.a.muted = false }) } catch (e) { }
      };
      ['touchstart', 'pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, un, { capture: true, passive: true, once: true }));
    },
    start() {
      Ring.on = true;
      // «رنّة داخل التطبيق» طافية من الإعدادات: بس يهتز
      if (store.get('ringMute', false)) { try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]) } catch (e) { } return }
      try { Ring.a = Ring.a || new Audio('ring.mp3'); Ring.a.loop = true; Ring.a.muted = false; Ring.a.currentTime = 0; const p = Ring.a.play(); if (p && p.catch) p.catch(() => { }) } catch (e) { }
      try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]) } catch (e) { }
    },
    stop() { Ring.on = false; try { Ring.a && Ring.a.pause() } catch (e) { } try { navigator.vibrate && navigator.vibrate(0) } catch (e) { } }
  };

  // ───────── الخريطة ─────────
  let leafletP = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletP) return leafletP;
    leafletP = new Promise((res, rej) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';
      s.onload = () => res(window.L); s.onerror = () => { leafletP = null; rej(new Error('ما انفتحت الخريطة')) };
      document.head.appendChild(s);
    });
    return leafletP;
  }
  async function makeMap(el, lat, lng, zoom) {
    const L = await loadLeaflet();
    const m = L.map(el, { zoomControl: false, attributionControl: true }).setView([lat, lng], zoom || 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    m.attributionControl.setPrefix('');
    return m;
  }
  function myLocation() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('الموبايل ما يدعم الموقع'));
      navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]),
        () => rej(new Error('شغّل الموقع (GPS) واسمح لفرات')), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
    });
  }

  // ───────── شاشات منبثقة ─────────
  function sheet(html, onMount) {
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    const close = () => { s.remove() };
    s.addEventListener('click', e => { if (e.target === s) close() });
    document.body.appendChild(s);
    nameSwitches(s);
    if (onMount) onMount(s.firstChild, close);
    return close;
  }
  function ask(title, body, yes, danger) {
    return new Promise(res => {
      sheet('<h2 class="t t2">' + esc(title) + '</h2>' + (body ? '<p class="muted">' + esc(body) + '</p>' : '') +
        '<div class="col mt"><button class="btn ' + (danger ? 'red' : '') + '" data-y>' + esc(yes || 'إي') + '</button><button class="btn ghost" data-n>لا</button></div>',
        (el, close) => {
          el.querySelector('[data-y]').onclick = () => { close(); res(true) };
          el.querySelector('[data-n]').onclick = () => { close(); res(false) };
        });
    });
  }
  function overlay(html, cls) {
    const o = document.createElement('div'); o.className = 'ring ' + (cls || '');
    o.innerHTML = '<div>' + html + '</div>'; document.body.appendChild(o);
    return o;
  }

  // ───────── زر السحب ─────────
  function swipe(el, onDone) {
    const knob = el.querySelector('.knob'); let x0 = null, dx = 0, max = 0, busy = false;
    const set = v => { knob.style.transform = 'translateX(' + (-v) + 'px)'; el.querySelector('.lab').style.opacity = String(1 - v / max * 0.9) };
    const reset = () => { knob.style.transition = 'transform .2s'; set(0); dx = 0; setTimeout(() => knob.style.transition = '', 220) };
    knob.addEventListener('pointerdown', e => { if (busy) return; x0 = e.clientX; max = el.clientWidth - knob.clientWidth - 12; knob.setPointerCapture(e.pointerId) });
    knob.addEventListener('pointermove', e => { if (x0 == null) return; dx = Math.max(0, Math.min(max, x0 - e.clientX)); set(dx) });
    const up = async () => {
      if (x0 == null) return; x0 = null;
      if (dx > max * 0.72) {
        busy = true; set(max); el.classList.add('done'); feel(null, 15);
        try { await onDone() } catch (e) { fail(e) }
        busy = false; el.classList.remove('done'); reset();
      } else reset();
    };
    knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
    // للأمان: دوسة مطوّلة على الشريط كله
    el.addEventListener('keydown', async e => { if (e.key === 'Enter' && !busy) { busy = true; try { await onDone() } catch (x) { fail(x) } busy = false } });
  }
  function swipeHTML(label, knobIcon) {
    return '<div class="swipe" tabindex="0" role="button" aria-label="' + esc(label) + '"><div class="lab">' + esc(label) + ' ' + I('fwd', 22, '#0F2A44', 2.6) +
      '</div><div class="knob">' + (knobIcon || LOGO(40, '#1BB5B0', '#fff', '#1BB5B0')) + '</div></div>';
  }

  // ───────── التنقل ─────────
  const routes = [];
  function route(pattern, fn, opt) {
    const keys = []; const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (m, k) => { keys.push(k); return '([^/]+)' }) + '$');
    routes.push({ re, keys, fn, opt: opt || {} });
  }
  // التنقل بـ history (يشتغل حتى داخل الإطارات اللي تمنع تغيير الـ hash) + زر الرجوع يرجّع الشاشة السابقة
  function go(path, replace) {
    const h = '#' + path;
    if (location.hash === h && !replace) return render();
    try { history[replace ? 'replaceState' : 'pushState'](null, '', h) } catch (e) { if (replace) location.replace(h); else location.hash = path; return }
    render();
  }
  let cleanup = [];
  function onLeave(fn) { cleanup.push(fn) }
  // مكان كل صفحة: زر الرجوع يرجّعك لنفس المكان اللي جنت بي (مو لفوك القائمة)
  let lastPath = null, renderNo = 0, backNav = false;
  const scrollMem = {};
  try { history.scrollRestoration = 'manual' } catch (e) { }
  async function render() {
    cleanup.forEach(f => { try { f() } catch (e) { } }); cleanup = [];
    // الشاشات المؤقتة (خريطة، اختيار مكان، أوراق تحت) تنسد ويا التنقل — الرنّة تبقى
    $$('.ring.temp, .scrim').forEach(x => x.remove());
    const path = ((location.hash || '#/').slice(1) || '/').split('?')[0];
    for (const r of routes) {
      const m = path.match(r.re);
      if (!m) continue;
      if (!r.opt.public && !S.user) return go('/login', true);
      const p = {}; r.keys.forEach((k, i) => p[k] = decodeURIComponent(m[i + 1]));
      // نفس الصفحة تنرسم من جديد (مفتاح انطفى، شي انحفظ): تبقى بمكانها، ما ترجع للفوك
      const same = path === lastPath, back = backNav, no = ++renderNo;
      if (lastPath !== null) scrollMem[lastPath] = window.scrollY;
      backNav = false; lastPath = path;
      const y = same ? scrollMem[path] : back ? (scrollMem[path] || 0) : 0;
      if (!same) window.scrollTo(0, 0);
      try { await r.fn(p) } catch (e) { fail(e) }
      if (y > 0 && no === renderNo) { window.scrollTo(0, y); requestAnimationFrame(() => { if (no === renderNo) window.scrollTo(0, y) }) }
      return;
    }
    go(home(), true);
  }
  function view(html, navKey) {
    const app = $('#app');
    app.innerHTML = '<div class="page' + (navKey === false ? ' nonav' : '') + '">' + html + '</div>' + (navKey === false ? '' : nav(navKey));
    nameSwitches(app);
    $$('.nav [data-go]', app).forEach(b => b.onclick = () => { if (location.hash === '#' + b.dataset.go && window.scrollY > 0) { window.scrollTo({ top: 0, behavior: 'smooth' }); return } go(b.dataset.go) });
    return app.firstChild;
  }
  // المفاتيح بلا اسم: ناخذ اسمها من السطر اللي هي بي (لقارئ الشاشة)
  function nameSwitches(root) {
    $$('.sw:not([aria-label])', root).forEach(b => { const r = b.closest('.row'); const t = r && r.querySelector('b'); if (t) b.setAttribute('aria-label', t.textContent.trim().slice(0, 60)) });
  }
  const NAVS = {
    customer: [['/home', 'home', 'الرئيسية'], ['/offers', 'tag', 'العروض'], ['/cart', 'cart', 'السلة'], ['/orders', 'receipt', 'الطلبات'], ['/account', 'user', 'حسابي']],
    shop: [['/s/orders', 'receipt', 'الطلبات'], ['/s/menu', 'menu', 'المنيو'], ['/s/money', 'wallet', 'الحساب'], ['/s/settings', 'gear', 'الإعدادات']],
    driver: [['/d/home', 'scooter', 'الطلبات'], ['/d/shifts', 'clock', 'الشفتات'], ['/d/money', 'wallet', 'أرباحي'], ['/d/account', 'user', 'حسابي']],
    admin: [['/a/home', 'home', 'الرئيسية'], ['/a/orders', 'receipt', 'الطلبات'], ['/a/drivers', 'moto', 'السواق'], ['/a/people', 'people', 'الناس'], ['/a/money', 'wallet', 'الفلوس'], ['/a/settings', 'gear', 'المزيد']]
  };
  // الفريق: المؤسس كل شي، والموظف بس صلاحياته
  const isOwner = () => !!(S.profile && S.profile.is_admin);
  const perms = () => (S.profile && S.profile.staff_perms) || [];
  const can = p => isOwner() || perms().includes(p);
  const isStaff = () => isOwner() || perms().length > 0;
  const NAV_NEED = { '/a/orders': ['orders', 'money'], '/a/drivers': ['drivers'], '/a/people': ['shops', 'orders'], '/a/money': ['money'] };
  const canPath = p => !NAV_NEED[p] || NAV_NEED[p].some(can);
  function nav(key) {
    const role = (key || '').split(':')[0] || S.role;
    let items = NAVS[role] || NAVS.customer; const cur = (location.hash || '').slice(1);
    if (role === 'admin') items = items.filter(([p]) => canPath(p));
    if (role === 'shop' && S.shopPerm) { const SN = { '/s/orders': 'orders', '/s/menu': 'menu', '/s/money': 'money' }; items = items.filter(([p]) => !SN[p] || S.shopPerm[SN[p]]) }
    const badge = { '/cart': cartCount(), '/a/settings': S.supUnread || 0 };
    return '<nav class="nav" aria-label="القائمة">' + items.map(([p, ic, t]) => {
      const on = cur === p || cur.startsWith(p + '/');
      return '<button type="button" data-go="' + p + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '><span class="nb">' +
        I(ic, on ? 22 : 24, on ? '#fff' : '#4A5F74', on ? 2.2 : 2) + '</span><span class="nl">' + t + '</span>' + (badge[p] ? '<span class="dot num">' + badge[p] + '</span>' : '') + '</button>';
    }).join('') + '</nav>';
  }
  function home() {
    if (!S.user) return '/login';
    if (S.role === 'admin') return '/a/home';
    if (S.role === 'shop') return window.App && App.shopFirst ? App.shopFirst() : '/s/orders';
    if (S.role === 'driver') return '/d/home';
    return '/home';
  }
  function setRole(r) { S.role = r; store.set('role', r) }

  // ───────── السلة ─────────
  function cartCount() { return Object.values(S.cart.items || {}).reduce((a, it) => a + it.qty, 0) }
  function cartSave() { store.set('cart', S.cart) }
  // خيارات الأكلة (نفس حساب السيرفر item_unit): size = يختار واحد وسعره هو السعر، pick = واحد وسعره زيادة، extra = أي عدد
  function optUnit(p, sel) {
    sel = sel || []; let base = p.price, add = 0, missing = null; const parts = [];
    ((p && p.options) || []).forEach((g, gi) => {
      const picks = [...new Set(sel.filter(x => x[0] === gi).map(x => x[1]))].filter(i => g.items[i]).sort((a, b) => a - b);
      if (g.t === 'size' || g.t === 'pick') {
        if (picks.length !== 1) { missing = missing || g.name; return }
        const it = g.items[picks[0]];
        if (g.t === 'size') base = it.p; else add += it.p || 0;
        parts.push(it.n);
      } else picks.forEach(i => { add += g.items[i].p || 0; parts.push('+' + g.items[i].n) });
    });
    return { unit: base + add, label: parts.join(' · ') || null, missing };
  }
  const hasOpts = p => !!(p && p.options && p.options.length);
  function cartKey(pid, sel) { return pid + (sel && sel.length ? '|' + JSON.stringify(sel.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) : '') }
  function cartAdd(shop, p, d, sel) {
    if (S.cart.shopId && S.cart.shopId !== shop.id && cartCount() > 0) return false;
    if (S.cart.shopId !== shop.id) S.cart = { shopId: shop.id, shopName: shop.name, items: {} };
    if (!cartCount()) track('cart', shop.id);
    const k = cartKey(p.id, sel), u = optUnit(p, sel);
    const it = S.cart.items[k] || { key: k, id: p.id, name: p.name, qty: 0, image: p.image_url };
    Object.assign(it, { key: k, price: u.unit, label: u.label, opts: sel || [] });
    it.qty = Math.max(0, Math.min(99, it.qty + d));
    if (it.qty === 0) delete S.cart.items[k]; else S.cart.items[k] = it;
    if (!Object.keys(S.cart.items).length) S.cart = { shopId: null, shopName: '', items: {} };
    cartSave();
    if (d > 0) feel('#bar .num, .nav [data-go="/cart"] .dot');
    return true;
  }
  // إحساس صغير: هزّة خفيفة بالتلفون + نبضة على العدّاد
  function feel(sel, ms) {
    try { navigator.vibrate && navigator.vibrate(ms || 8) } catch (e) { }
    if (sel) requestAnimationFrame(() => { const t = document.querySelector(sel); if (t) { t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump') } });
  }
  function cartQtyOf(pid) { return Object.values(S.cart.items || {}).filter(i => i.id === pid).reduce((a, i) => a + i.qty, 0) }
  // ورقة اختيار الحجم/النكهة/الإضافات والعدد — للسلة، والإضافة للطلب، والبديل
  function optionSheet(p, o) {
    const sel = []; let n = 1; const max = o.max || 99;
    (p.options || []).forEach((g, gi) => { if (g.t !== 'extra' && g.items.length) sel.push([gi, 0]) });
    sheet('<div id="os"></div>', (sh, close) => {
      const box = sh.querySelector('#os');
      const paint = () => {
        const u = optUnit(p, sel);
        box.innerHTML = (p.image_url ? '<div class="photo" style="height:170px;border-radius:20px;background-image:url(\'' + esc(p.image_url) + '\')"></div>' : '') +
          (o.title ? '<p class="small muted" style="margin:10px 0 0">' + esc(o.title) + '</p>' : '') +
          '<h2 class="t t2" style="margin-top:' + (o.title ? '2px' : '12px') + '">' + esc(p.name) + '</h2>' + (p.description ? '<p class="muted" style="margin:2px 0 0">' + esc(p.description) + '</p>' : '') +
          (p.options || []).map((g, gi) => '<div class="mt2"><div class="row between"><b style="font-size:16px">' + esc(g.name) + '</b><span class="pill ' + (g.t === 'extra' ? 'sand' : 'mint') + '" style="height:28px;font-size:12px">' + (g.t === 'extra' ? 'اختياري' : 'اختار وحد') + '</span></div><div class="col" style="gap:8px;margin-top:8px">' +
            g.items.map((it, ii) => {
              const on = sel.some(x => x[0] === gi && x[1] === ii);
              return '<button type="button" class="row" data-g="' + gi + '" data-i="' + ii + '" aria-pressed="' + on + '" style="width:100%;min-height:54px;border:0;border-radius:16px;padding:0 14px;gap:12px;text-align:right;color:var(--navy);background:' + (on ? '#E3F6F4' : 'var(--sand2)') + ';box-shadow:inset 0 0 0 2px ' + (on ? '#1BB5B0' : 'transparent') + '">' +
                '<span style="width:24px;height:24px;flex:none;border-radius:' + (g.t === 'extra' ? '8px' : '50%') + ';border:2px solid ' + (on ? '#0A7874' : '#9FB3C4') + ';background:' + (on ? '#0A7874' : '#fff') + ';display:flex;align-items:center;justify-content:center">' + (on ? I('check', 14, '#fff', 3) : '') + '</span>' +
                '<span class="grow" style="font-weight:600;font-size:15px">' + esc(it.n) + '</span><span class="small" style="color:#0A7874;font-weight:700">' + (g.t === 'size' ? money(it.p) : it.p ? '+<span class="num">' + fmt(it.p) + '</span>' : '') + '</span></button>';
            }).join('') + '</div></div>').join('') +
          '<div class="row mt2" style="gap:10px;position:sticky;bottom:0;background:#fff;padding:10px 0 4px"><div class="ctr" style="height:58px"><button data-q="-1" aria-label="نقّص">' + I('minus', 18, '#fff', 2.6) + '</button><span class="num" style="min-width:22px;text-align:center">' + n + '</span><button data-q="1" aria-label="زيد">' + I('plus', 18, '#fff', 2.6) + '</button></div>' +
          '<button class="btn grow" id="ok" style="height:58px;justify-content:space-between;padding:0 18px"><span>' + esc(o.btn || 'أضف') + '</span><span class="num">' + fmt(u.unit * n) + ' د.ع</span></button></div>';
        box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
          const gi = +b.dataset.g, ii = +b.dataset.i, g = p.options[gi], at = sel.findIndex(x => x[0] === gi && x[1] === ii);
          if (g.t === 'extra') { if (at >= 0) sel.splice(at, 1); else sel.push([gi, ii]) }
          else { for (let k = sel.length - 1; k >= 0; k--) if (sel[k][0] === gi) sel.splice(k, 1); sel.push([gi, ii]) }
          paint();
        });
        box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { n = Math.max(1, Math.min(max, n + Number(b.dataset.q))); paint() });
        box.querySelector('#ok').onclick = () => { const v = optUnit(p, sel); if (v.missing) return toast('اختار ' + v.missing, true); close(); o.onDone(n, sel.slice(), v, p) };
      };
      paint();
    });
  }
  // قائمة أكلات المحل بالبحث، تختار وحدة وبعدين حجمها وعددها
  async function pickProduct(shopId, title, o) {
    let list;
    try { list = (await App.api.menu(shopId)).prods.filter(p => p.available && !p.hidden) } catch (e) { return fail(e) }
    sheet('<h2 class="t t2">' + esc(title) + '</h2><label class="field mt">' + I('search', 20, '#7D8E9E') + '<input id="pq" placeholder="ابحث"></label><div id="pl" class="col mt" style="gap:8px"></div>', (el, close) => {
      const pl = el.querySelector('#pl');
      const paint = q => {
        const rows = list.filter(p => !q || p.name.includes(q));
        pl.innerHTML = rows.map(p => '<button type="button" class="row" data-pp="' + p.id + '" style="width:100%;border:0;border-radius:16px;padding:8px;background:var(--sand2);text-align:right;color:var(--navy)">' +
          '<span class="photo" style="width:48px;height:48px;border-radius:12px;flex:none;' + (p.image_url ? 'background-image:url(\'' + esc(p.image_url) + '\')' : '') + '">' + (p.image_url ? '' : I('menu', 20, '#0A7874')) + '</span>' +
          '<span class="grow"><b>' + esc(p.name) + '</b><br><span class="small" style="color:#0A7874;font-weight:700">' + ((p.options || []).some(g => g.t === 'size') ? 'من ' : '') + money(p.price) + '</span></span>' + I('plus', 20, '#0A7874', 2.6) + '</button>').join('') || '<p class="muted small" style="text-align:center">ماكو شي بهالاسم</p>';
        pl.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => { const p = list.find(x => x.id === b.dataset.pp); close(); optionSheet(p, o) });
      };
      el.querySelector('#pq').oninput = e => paint(e.target.value.trim());
      paint('');
    });
  }
  // سطر الأكلة بالطلبات: «بيتزا» وتحتها «وسط · دجاج · +جبن»
  const liveItems = o => (o.order_items || []).filter(i => !i.removed);
  // مستويات السواق
  const LEVELS = {
    gold: { t: 'ذهبي', c: '#B8860B', bg: '#FBF3D9', e: I('medal', 15, '#B8860B') },
    silver: { t: 'فضي', c: '#5F6B78', bg: '#E8EEF4', e: I('medal', 15, '#5F6B78') },
    bronze: { t: 'برونزي', c: '#9A5B2E', bg: '#F6E9DE', e: I('medal', 15, '#9A5B2E') }
  };
  const levelPill = l => { const v = LEVELS[l] || LEVELS.bronze; return '<span class="pill" style="background:' + v.bg + ';color:' + v.c + '">' + v.e + ' ' + v.t + '</span>' };
  // الدور: هل الطلب إلي بس هسه؟ ولحد متى (نفس حساب السيرفر offer_holder)
  function offerTurn(f, me) {
    if (!f || !f.queue || !f.queue.length || !f.q_until) return null;
    const u = new Date(f.q_until).getTime(), now = Date.now();
    const ep = now < u ? f.q_pos : f.q_pos + 1 + Math.floor((now - u) / 20000);
    if (ep >= f.queue.length || f.queue[ep] !== me) return null;
    return { end: u + (ep - f.q_pos) * 20000 };
  }
  const itemName = i => esc(i.name) + (i.options ? ' <span class="small muted" style="font-weight:500">(' + esc(i.options) + ')</span>' : '');
  function cartClear() { S.cart = { shopId: null, shopName: '', items: {} }; cartSave() }

  // ───────── البداية ─────────
  async function loadMe() {
    S.user = await App.api.session();
    S.profile = S.user ? await App.api.profile() : null;
    try { S.settings = await App.api.settings() } catch (e) { }
    if (S.profile) track('open');
  }
  async function start() {
    if (MOCK) App.api = window.MockAPI;
    Ring.init();
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !MOCK) navigator.serviceWorker.register('sw.js').catch(() => { });
    try { await loadMe() } catch (e) { console.error(e) }
    if (S.profile && S.profile.blocked) { await App.api.signOut(); S.user = null; toast('حسابك موقوف، احجي ويّا الإدارة', true) }
    window.addEventListener('popstate', () => { backNav = true; render() }); // يجي ويّا زر الرجوع وويّا تغيير الـ hash
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey) return;
      e.preventDefault(); go(a.getAttribute('href').slice(1));
    });
    if (!location.hash || location.hash === '#/') go(home(), true); else render();
  }

  // إحصائيات الاستعمال (بدون انتظار، وما توقف شي إذا فشلت)
  function track(kind, ref) {
    try {
      if (!S.profile) return;
      if (kind === 'open') { const d = new Date().toDateString(); if (store.get('trkOpen', '') === d + S.profile.id) return; store.set('trkOpen', d + S.profile.id);
        const ua = navigator.userAgent || '', inst = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
        ref = (/android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) ? 'ios' : 'desktop') + '-' + (inst ? 'app' : 'web') }
      if (App.api.track) App.api.track(kind, ref);
    } catch (e) { }
  }
  window.App = {
    S, MOCK, api: Real, $, $$, esc, fmt, money, store, toast, fail, errMsg, hm, dayLabel, distM, km, STATUS, TYPES, TYPE_ICON,
    normPhone, showPhone, Ring, makeMap, loadLeaflet, myLocation, sheet, ask, overlay, swipe, swipeHTML, route, go, render, view,
    onLeave, home, setRole, cartCount, cartAdd, cartClear, cartSave, cartQtyOf, optUnit, hasOpts, itemName, optionSheet, pickProduct, liveItems, LEVELS, levelPill, offerTurn, isOwner, can, isStaff, canPath, uploadPhoto, pickPhoto, shrink, loadMe, start, track
  };
})();
