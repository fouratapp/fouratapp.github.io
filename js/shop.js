// فرات — المحل
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  let watchOff = null, pollT = null, ringing = null;
  const seen = new Set(JSON.parse(sessionStorage.getItem('fourat.seen') || '[]'));
  const remember = id => { seen.add(id); sessionStorage.setItem('fourat.seen', JSON.stringify(Array.from(seen).slice(-200))) };

  // المحل: صاحبه أو موظف بيه (S.shopPerm = صلاحياتي)
  async function loadShop() {
    const list = await A.api.myShops();
    const want = A.store.get('shopId', '');
    const pick = list.find(x => x.id === want) || list.find(x => x.owner) || list[0];
    if (!pick) { S.shop = null; S.shopPerm = null; return null }
    S.shopPerm = pick; S.shopList = list;
    S.shop = await A.api.shopById(pick.id); A.store.set('shopId', pick.id);
    return S.shop;
  }
  A.loadShop = loadShop;
  const FIRST = () => { const p = S.shopPerm || {}; return p.orders ? '/s/orders' : p.menu ? '/s/menu' : p.money ? '/s/money' : '/s/settings' };
  A.shopFirst = FIRST;
  async function ensureShop(need) {
    if (S.role !== 'shop') A.setRole('shop');
    if (!S.shop || !S.shopPerm) await loadShop();
    if (!S.shop) { A.go('/join-shop', true); return null }
    if (S.shop.status !== 'active') { A.go('/pending', true); return null }
    if (need && !S.shopPerm[need]) { A.go(FIRST(), true); return null }
    if (S.shopPerm.orders) startWatch();
    A.push.refresh('shop');
    return S.shop;
  }
  A.ensureShop = ensureShop;
  // الطلب المحجوز يصير «جديد» من يقرب وقته
  const due = o => !o.scheduled_for || Date.now() >= new Date(o.scheduled_for).getTime() - ((o.prep_minutes || (S.shop && S.shop.prep_minutes) || 15) + 15) * 6e4;
  A.orderDue = due;

  // ───────── يرن من يجي طلب ─────────
  function startWatch() {
    if (watchOff) return;
    const sid = S.shop.id;
    watchOff = A.api.watch('orders', 'shop_id=eq.' + sid, p => {
      const o = p.new || {};
      if (o.status === 'pending' && !seen.has(o.id) && due(o)) showRing(o.id);
      if (A.shopRefresh) A.shopRefresh();
    });
    const poll = async () => {
      if (S.role !== 'shop' || !S.shop) return;
      try {
        const list = await A.api.shopOrders(sid, 1);
        const p = list.find(o => o.status === 'pending' && !seen.has(o.id) && due(o));
        if (p && !ringing) showRing(p.id, p);
      } catch (e) { }
    };
    poll(); pollT = setInterval(poll, 20000);
  }
  A.stopShopWatch = () => { if (watchOff) watchOff(); watchOff = null; clearInterval(pollT) };

  async function showRing(id, o) {
    if (ringing || !S.shop || S.role !== 'shop') return;
    ringing = id;
    try { o = o && o.order_items ? o : await A.api.orderById(id) } catch (e) { ringing = null; return }
    if (!o || o.status !== 'pending') { ringing = null; return }
    let prep = S.shop.prep_minutes || 15, left = 45, muted = false;
    A.Ring.start();
    const zig = '<svg viewBox="0 0 340 14" width="100%" height="14" preserveAspectRatio="none" aria-hidden="true"><path d="' + Array.from({ length: 17 }, (_, i) => (i ? 'L' : 'M') + (i * 20) + ' 14 L' + (i * 20 + 10) + ' 0').join(' ') + ' L340 14Z" fill="#fff"/></svg>';
    const ov = A.overlay(
      '<div style="min-height:100%;background:#1BB5B0;padding:16px 20px calc(24px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px">' +
      '<div class="row between"><button class="icon-btn" id="mu" style="background:rgba(15,42,68,.12)" aria-label="سكّت الرنة">' + I('mute', 22, '#0F2A44') + '</button><span class="pill navy" style="height:36px;font-size:14px">' + I('bell', 16, '#1BB5B0') + 'طلب جديد</span></div>' +
      '<div><p class="t" style="font-size:72px;line-height:1">طلب <span class="num">' + o.number + '</span></p><p style="margin:4px 0 0;font-weight:600">' + esc(o.customer_name || 'زبون') + ' · ' + A.hm(o.created_at) + '</p></div>' +
      '<div><div class="row between small" style="font-weight:600"><span id="lt">ردّ خلال <span class="num">45</span> ثانية</span></div><div style="height:8px;border-radius:4px;background:rgba(15,42,68,.15);margin-top:6px;overflow:hidden"><div id="lb" style="height:100%;width:100%;background:#0F2A44;transition:width 1s linear"></div></div></div>' +
      '<div style="filter:drop-shadow(0 10px 20px rgba(15,42,68,.2))"><div style="background:#fff;border-radius:20px 20px 0 0;padding:18px 18px 10px">' +
      (o.order_items || []).map(i => '<div class="row" style="gap:12px;padding:6px 0"><span class="num" style="flex:none;width:40px;height:40px;border-radius:12px;background:#0F2A44;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px">' + i.qty + '</span><span class="t grow" style="font-size:22px">' + esc(i.name) + (i.options ? '<span style="display:block;font-size:15px;font-weight:600;color:#0A7874;margin-top:2px">' + esc(i.options) + '</span>' : '') + '</span></div>').join('') +
      (o.note ? '<div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:#FBF3D9;font-weight:600">' + I('chat', 16, '#C2410C') + ' ' + esc(o.note) + '</div>' : '') +
      '<div class="row between" style="margin-top:12px;padding-top:12px;border-top:2px dashed #ECE6DA"><span class="muted">حساب الأكل</span><b class="t t3">' + money(o.items_total) + '</b></div>' +
      (o.disc_shop ? '<div class="row between" style="color:#C2410C"><span>خصم عليك (' + esc(o.coupon_title || 'كوبون') + ')</span><b>−' + money(o.disc_shop) + '</b></div>' : '') + '</div>' + zig + '</div>' +
      '<div><p class="lbl">يجهز خلال</p><div class="row" style="gap:8px" id="pr">' + [10, 15, 20, 30].map(m => '<button class="chip" data-m="' + m + '" style="flex:1;justify-content:center">' + m + ' د</button>').join('') + '</div></div>' +
      '<div style="margin-top:auto">' + A.swipeHTML('اسحب حتى تقبل').replace('class="swipe"', 'class="swipe" style="background:#0F2A44"').replace('color:var(--navy)', 'color:#fff') +
      '<button class="link" id="no" style="display:block;margin:10px auto 0;color:#0F2A44">ما أگدر أسويه</button></div></div>');
    const paint = () => A.$$('[data-m]', ov).forEach(b => { const on = Number(b.dataset.m) === prep; b.classList.toggle('on', on) });
    A.$$('[data-m]', ov).forEach(b => b.onclick = () => { prep = Number(b.dataset.m); paint() }); paint();
    // نص الشريط أبيض على كحلي
    const sw = A.$('.swipe', ov); A.$('.lab', sw).style.color = '#fff'; A.$('.lab svg', sw) && (A.$('.lab svg', sw).style.stroke = '#fff');
    A.$('.knob', sw).style.background = '#1BB5B0'; A.$('.knob', sw).innerHTML = LOGO(40, '#fff', '#0F2A44', '#0F2A44');
    const t = setInterval(() => {
      left = Math.max(0, left - 1);
      A.$('#lt', ov).innerHTML = left ? 'ردّ خلال <span class="num">' + left + '</span> ثانية' : 'الزبون ينتظر، ردّ هسه';
      A.$('#lb', ov).style.width = (left / 45 * 100) + '%';
    }, 1000);
    const done = () => { clearInterval(t); A.Ring.stop(); ov.remove(); remember(o.id); ringing = null; A.shopRefresh && A.shopRefresh() };
    A.$('#mu', ov).onclick = () => { muted = !muted; if (muted) A.Ring.stop(); else A.Ring.start(); A.$('#mu', ov).innerHTML = I(muted ? 'sound' : 'mute', 22, '#0F2A44') };
    A.swipe(sw, async () => { await A.api.respond(o.id, true, prep); done(); A.toast('قبلت الطلب ' + o.number + ' ✓') });
    A.$('#no', ov).onclick = () => rejectSheet(o, () => done());
    // إذا انلغى من الزبون أو انرد عليه من موبايل ثاني
    const un = A.api.watch('orders', 'id=eq.' + o.id, p => { if (p.new && p.new.status !== 'pending') { un(); if (ringing === o.id) done() } });
  }
  function rejectSheet(o, after) {
    const rs = ['خلص الأكل', 'مزدحمين هسه', 'مسدودين', 'سبب ثاني'];
    A.sheet('<h2 class="t t2">ليش ما تگدر؟</h2><p class="muted">الزبون يشوف السبب</p><div class="col mt">' + rs.map(r => '<button class="btn ghost" data-r="' + esc(r) + '">' + esc(r) + '</button>').join('') + '</div>', (el, close) => {
      A.$$('[data-r]', el).forEach(b => b.onclick = async () => { try { await A.api.respond(o.id, false, null, b.dataset.r); close(); after && after(); A.toast('رفضت الطلب') } catch (e) { A.fail(e) } });
    });
  }

  function shopNav() { return 'shop' }
  function header(sub, extra) {
    const s = S.shop;
    return '<div class="hdr-navy" style="padding-bottom:' + (extra ? '24px' : '70px') + '"><div class="watermark" style="top:-60px;left:-90px">' + LOGO(260, '#fff', '#fff', '#fff') + '</div>' +
      '<div class="row between" style="position:relative"><div class="row">' + A.logoBox(s, 48, 14) + '<span><span class="t t3" style="display:block;color:#fff">' + esc(s.name) + '</span><span class="small muted">' + sub + '</span></span></div>' +
      '<button id="op" class="pill" style="border:0;height:38px;padding:0 14px;font-size:14px;' + (s.is_open ? 'background:#1BB5B0;color:#0F2A44' : 'background:rgba(255,255,255,.12);color:#fff') + '">' + (s.is_open ? '● مفتوح' : '○ مسدود') + '</button></div>' + (extra || '') + '</div>';
  }
  function bindOpen(root) {
    const b = A.$('#op', root); if (!b) return;
    b.onclick = async () => {
      if (!(S.shopPerm && S.shopPerm.manager)) return A.toast('يفتح ويسد المحل صاحبه أو المدير بس', true);
      const v = !S.shop.is_open;
      if (!v && !(await A.ask('تسدّ المحل؟', 'ما توصلك طلبات لحد ما تفتحه', 'إي، سدّه'))) return;
      try { S.shop = await A.api.updateShop(S.shop.id, { is_open: v }); A.toast(v ? 'المحل مفتوح، توصلك الطلبات' : 'سدّيت المحل'); A.render() } catch (e) { A.fail(e) }
    };
  }

  // ───────── الطلبات ─────────
  // «خلصت؟» — يكتب للزبون، ويضيف بديل، أو يشيلها/ينقّص بنفسه
  function missingSheet(o, i, done) {
    const a0 = (o.order_asks || []).filter(a => a.item_id === i.id).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0];
    let alt = null;
    A.sheet('<p class="small muted" style="margin:0">طلب <span class="num">' + o.number + '</span></p><h2 class="t t2" style="margin-top:2px">«' + esc(i.name) + '» <span class="num">×' + i.qty + '</span></h2>' +
      (a0 && a0.status === 'replied' ? '<div class="card flat mt"><span class="small muted">الزبون كتب</span><br><b>«' + esc(a0.reply) + '»</b></div>' : '') +
      '<p class="muted" style="margin:8px 0 0">خلصت؟ اكتب للزبون، وإذا عندك بديل ضيفه. الزبون عنده 5 دقايق يجاوب</p>' +
      '<textarea class="area mt" id="msg" maxlength="300" placeholder="مثلاً: خلص، تريد بداله …؟"></textarea>' +
      '<div id="alt"></div><button type="button" class="btn line mt" id="pick">' + I('plus', 18, '#0A7874', 2.6) + 'ضيف بديل</button>' +
      '<button class="btn mt" id="send">دز للزبون</button>' +
      '<div class="row between mt"><button type="button" id="rm" style="border:0;background:none;color:#C2410C;font-weight:700;padding:8px 0">شيلها من الطلب</button>' + (i.qty > 1 ? '<button type="button" id="qt" style="border:0;background:none;color:#0A7874;font-weight:700;padding:8px 0">نقّص العدد</button>' : '') + '</div>', (el, close) => {
        const paintAlt = () => {
          A.$('#alt', el).innerHTML = alt ? '<div class="row mt" style="padding:10px 12px;border-radius:16px;background:#E3F6F4"><span class="grow"><span class="small muted">البديل</span><br><b>' + esc(alt.p.name) + '</b>' + (alt.v.label ? ' <span class="small muted">(' + esc(alt.v.label) + ')</span>' : '') + ' <span class="num">×' + alt.n + '</span> · ' + money(alt.v.unit * alt.n) + '</span><button type="button" class="icon-btn" id="ax" aria-label="شيل البديل" style="background:#fff">' + I('x', 16, '#7D8E9E', 2.4) + '</button></div>' : '';
          A.$('#pick', el).style.display = alt ? 'none' : '';
          const ax = A.$('#ax', el); if (ax) ax.onclick = () => { alt = null; paintAlt() };
        };
        A.$('#pick', el).onclick = () => A.pickProduct(S.shop.id, 'اختار البديل', { btn: 'هذا البديل', max: 20, onDone: (n, sel, v, p) => { alt = { p, n, sel, v }; paintAlt() } });
        A.$('#send', el).onclick = async () => {
          const msg = A.$('#msg', el).value.trim();
          if (!msg && !alt) return A.toast('اكتب للزبون أو ضيف بديل', true);
          const b = A.$('#send', el); b.disabled = true;
          try { await A.api.itemAsk(i.id, msg, alt && alt.p.id, alt && alt.n, alt && alt.sel); close(); A.toast('وصل للزبون'); done && done() } catch (e) { A.fail(e); b.disabled = false }
        };
        A.$('#rm', el).onclick = async () => { if (!(await A.ask('تشيل «' + i.name + '» من الطلب؟', 'ينقص سعرها من المبلغ', 'إي، شيلها', true))) return; try { await A.api.itemQty(i.id, 0); close(); A.toast('انشالت'); done && done() } catch (e) { A.fail(e) } };
        const qt = A.$('#qt', el); if (qt) qt.onclick = () => {
          let n = i.qty - 1;
          A.sheet('<h2 class="t t2">كم يبقى من «' + esc(i.name) + '»؟</h2><div class="row mt" style="justify-content:center"><div class="ctr" style="height:58px"><button data-q="-1" aria-label="نقّص">' + I('minus', 18, '#fff', 2.6) + '</button><span class="num" id="qv" style="min-width:26px;text-align:center">' + n + '</span><button data-q="1" aria-label="زيد">' + I('plus', 18, '#fff', 2.6) + '</button></div></div><button class="btn mt2" id="ok">خلّيها <span class="num" id="qb">' + n + '</span></button>', (e2, c2) => {
            A.$$('[data-q]', e2).forEach(b => b.onclick = () => { n = Math.max(1, Math.min(i.qty - 1, n + Number(b.dataset.q))); A.$('#qv', e2).textContent = n; A.$('#qb', e2).textContent = n });
            A.$('#ok', e2).onclick = async () => { try { await A.api.itemQty(i.id, n); c2(); close(); A.toast('تحدّث العدد'); done && done() } catch (e) { A.fail(e) } };
          });
        };
      });
  }
  // المحل يضيف مادة للطلب: يكتبها باسمها وسعرها، أو يختارها من المنيو — والزبون يوافق
  function addSheet(o, done) {
    let q = 1;
    const num = v => Number(String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, ''));
    A.sheet('<h2 class="t t2">ضيف مادة لطلب <span class="num">' + o.number + '</span></h2><p class="muted" style="margin:2px 0 0">الزبون يوافق أول، وبعدين تنحسب بالمبلغ</p>' +
      '<div class="row mt" style="gap:8px"><label class="field grow"><input id="nm" placeholder="اسم المادة" maxlength="60"></label><label class="field" style="width:120px;flex:none"><input id="pr" inputmode="numeric" placeholder="السعر" style="text-align:center"></label></div>' +
      '<div class="row mt between"><span class="muted">العدد</span><div class="ctr"><button data-q="-1" aria-label="نقّص">' + I('minus', 18, '#fff', 2.6) + '</button><span class="num" id="qv" style="min-width:20px;text-align:center">1</span><button data-q="1" aria-label="زيد">' + I('plus', 18, '#fff', 2.6) + '</button></div></div>' +
      '<label class="field mt"><input id="ms" placeholder="رسالة للزبون (مو ضروري)" maxlength="300"></label>' +
      '<button class="btn mt" id="send">دز للزبون يوافق</button>' +
      '<p class="small muted" style="text-align:center;margin:14px 0 6px">أو</p><button type="button" class="btn line" id="menu">' + I('menu', 18, '#0A7874') + 'اختار من المنيو</button>', (el, close) => {
        A.$$('[data-q]', el).forEach(b => b.onclick = () => { q = Math.max(1, Math.min(20, q + Number(b.dataset.q))); A.$('#qv', el).textContent = q });
        A.$('#send', el).onclick = async () => {
          const name = A.$('#nm', el).value.trim(), price = num(A.$('#pr', el).value);
          if (name.length < 2) return A.toast('اكتب اسم المادة', true);
          if (!(price >= 250)) return A.toast('اكتب السعر', true);
          try { await A.api.addPropose(o.id, { name, price, qty: q, msg: A.$('#ms', el).value.trim() }); close(); A.toast('وصل للزبون، ننتظر يوافق'); done && done() } catch (e) { A.fail(e) }
        };
        A.$('#menu', el).onclick = () => A.pickProduct(S.shop.id, 'اختار المادة', { btn: 'دز للزبون يوافق', max: 20, onDone: async (n, sel, v, p) => { try { await A.api.addPropose(o.id, { prod: p.id, qty: n, opts: sel, msg: A.$('#ms', el).value.trim() }); close(); A.toast('وصل للزبون، ننتظر يوافق'); done && done() } catch (e) { A.fail(e) } } });
      });
  }

  A.route('/s/orders', async () => {
    if (!(await ensureShop('orders'))) return;
    A.view('<div class="spin"></div>', 'shop');
    let lastSig = {};
    const draw = async () => {
      const list = await A.api.shopOrders(S.shop.id, 1);
      const today = list.filter(o => A.dayLabel(o.created_at) === 'اليوم' && o.status !== 'rejected' && o.status !== 'cancelled');
      const sales = today.reduce((a, o) => a + o.items_total, 0);
      const g = st => list.filter(o => st.includes(o.status));
      // كل مادة: ✓ جهّزتها، و«خلصت؟» تسأل الزبون. وتحت: اقتراحات الإضافة، و«زيد شي على طلب الزبون»
      const editable = o => ['pending', 'accepted', 'ready'].includes(o.status);
      const exp = a => a.status === 'pending' && new Date(a.expires_at).getTime() < Date.now();
      const askOf = (o, it) => (o.order_asks || []).filter(a => a.item_id === it.id).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0];
      const itemLine = (o, i) => {
        const a = askOf(o, i), ed = editable(o) && !i.removed;
        let st = '';
        if (a && !i.removed) {
          if (a.status === 'pending' && !exp(a)) st = '<span style="color:#0A7874">سألت الزبون · ننتظر <span class="num" data-exp="' + esc(a.expires_at) + '"></span></span>';
          else if (a.status === 'pending') st = '<span style="color:#C2410C">الزبون ما جاوب — اتصل بيه أو قرر انت</span>';
          else if (a.status === 'replied') st = '<span style="color:#C2410C">الزبون كتب: «' + esc(a.reply) + '» — اضغط وقرر</span>';
        } else if (a && i.removed) st = a.status === 'accepted' ? 'الزبون قبل البديل' : a.status === 'removed' ? 'الزبون رفضها' : '';
        return '<div class="row" style="gap:10px;padding:9px 0;border-bottom:1px solid #ECE6DA;align-items:center;' + (i.removed ? 'opacity:.45' : '') + '">' +
          '<span class="num" style="flex:none;width:30px;height:30px;border-radius:10px;background:' + (i.checked && !i.removed ? '#0A7874;color:#fff' : '#0F2A44;color:#fff') + ';display:flex;align-items:center;justify-content:center;font-weight:800">' + i.qty + '</span>' +
          '<span class="grow"' + (ed ? ' data-ms="' + o.id + ':' + i.id + '"' : '') + '><b style="' + (i.removed ? 'text-decoration:line-through' : '') + '">' + A.itemName(i) + '</b>' +
          (i.added_by === 'customer' ? '<br><span class="tiny" style="color:#0A7874;font-weight:600">أضافها الزبون بعد الطلب</span>' : i.added_by === 'shop' && !i.removed ? '<br><span class="tiny" style="color:#0A7874;font-weight:600">انضافت بموافقة الزبون</span>' : '') +
          (i.removed ? '<br><span class="tiny">انشالت' + (st ? ' · ' + st : '') + '</span>' : st ? '<br><span class="tiny" style="font-weight:600">' + st + '</span>' : '') + '</span>' +
          (ed && !i.checked ? '<button type="button" data-ms="' + o.id + ':' + i.id + '" style="flex:none;height:34px;padding:0 10px;border:0;border-radius:12px;background:#FDEEE6;color:#C2410C;font-weight:700;font-size:12px">خلصت؟</button>' : '') +
          (ed ? '<button type="button" data-ck="' + i.id + '" data-on="' + (i.checked ? 0 : 1) + '" aria-pressed="' + !!i.checked + '" aria-label="جهّزتها" style="flex:none;width:36px;height:36px;border-radius:50%;border:2px solid ' + (i.checked ? '#0A7874' : '#9FB3C4') + ';background:' + (i.checked ? '#0A7874' : '#fff') + ';display:flex;align-items:center;justify-content:center">' + (i.checked ? I('check', 18, '#fff', 3) : '') + '</button>' : '') + '</div>';
      };
      const addsHTML = o => (o.order_asks || []).filter(a => a.kind === 'add' && (a.status === 'pending' || (a.status === 'declined' && Date.now() - new Date(a.answered_at).getTime() < 15 * 6e4))).map(a =>
        '<div class="row" style="gap:8px;padding:9px 0;border-bottom:1px dashed #E4DCCB"><span class="grow small"><b>' + (a.status === 'declined' ? 'الزبون ما يريد: ' : 'اقتراح: ') + esc(a.prod_name) + (a.prod_options ? ' (' + esc(a.prod_options) + ')' : '') + ' <span class="num">×' + a.prod_qty + '</span></b> · ' + money(a.prod_price * a.prod_qty) +
        (a.status === 'pending' ? '<br>' + (exp(a) ? '<span style="color:#C2410C">الزبون ما جاوب — ما انضافت</span>' : '<span style="color:#0A7874">ننتظر الزبون يوافق <span class="num" data-exp="' + esc(a.expires_at) + '"></span></span>') : '') + '</span>' +
        (a.status === 'pending' && !exp(a) ? '<button type="button" data-ac="' + a.id + '" style="border:0;background:none;color:#C2410C;font-weight:700;padding:6px">إلغاء</button>' : '') + '</div>').join('');
      const itemsBox = o => '<div style="background:#fff;color:var(--navy);border-radius:18px;padding:2px 12px;margin-top:10px">' + (o.order_items || []).map(i => itemLine(o, i)).join('') + addsHTML(o) +
        (editable(o) ? '<button type="button" data-ad="' + o.id + '" class="row" style="border:0;background:none;padding:12px 0;font-weight:700;color:#0A7874;gap:6px">' + I('plus', 18, '#0A7874', 2.6) + 'زيد شي على طلب الزبون</button>' : '') + '</div>' +
        '<p class="small" style="margin:8px 2px 0;opacity:.8">مبلغ الأكل: <b>' + money(o.items_total) + '</b>' + (o.disc_shop ? ' · خصم عليك −<b class="num">' + fmt(o.disc_shop) + '</b> · تستلم <b class="num">' + fmt(o.items_total - o.disc_shop) + '</b>' : o.discount ? ' · <span style="color:#0A7874">بيه خصم على فرات</span>' : '') + '</p>';
      const card = (o, kind) => {
        const items = itemsBox(o);
        const leftMin = o.accepted_at ? Math.max(0, Math.round((new Date(o.accepted_at).getTime() + (o.prep_minutes || 15) * 6e4 - Date.now()) / 6e4)) : 0;
        if (kind === 'new') return '<div class="card" style="box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)"><div class="row between"><b class="t t3">طلب <span class="num">' + o.number + '</span></b><span class="small muted">' + A.hm(o.created_at) + '</span></div><div class="mt">' + items + '</div>' + (o.note ? '<p class="small" style="background:#FBF3D9;padding:8px 10px;border-radius:10px;margin:8px 0 0">' + esc(o.note) + '</p>' : '') +
          '<div class="row mt" style="gap:8px"><button class="btn" data-acc="' + o.id + '">اقبل الطلب</button><button class="btn ghost" data-rej="' + o.id + '" style="width:auto;flex:none;white-space:nowrap;padding:0 18px">ما أگدر</button></div></div>';
        if (kind === 'prep') return '<div class="card" style="background:#0F2A44;color:#fff"><div class="row between"><b class="t t3">طلب <span class="num">' + o.number + '</span></b><span class="pill tq">باقي <span class="num">' + leftMin + '</span> د</span></div><div class="mt">' + items + '</div>' +
          '<button class="btn tq mt" data-rdy="' + o.id + '">خلص، صار جاهز ' + I('check', 20, '#0F2A44', 2.6) + '</button>' + (o.driver_id ? '<p class="small" style="margin:8px 0 0;color:#B9CCDB">' + I('moto', 16, '#1BB5B0') + ' السائق جاي ياخذه</p>' : '<p class="small" style="margin:8px 0 0;color:#B9CCDB">ندوّر سائق…</p>') + '</div>';
        if (kind === 'ready') return '<div class="card flat"><div class="row"><span class="ico">' + I('bag', 20, '#0A7874') + '</span><span class="grow"><b>طلب <span class="num">' + o.number + '</span> جاهز</b><br><span class="small muted">' + (o.driver_id ? 'السائق جاي ياخذه' : 'ندوّر سائق…') + '</span></span></div>' + items + '</div>';
        return '<div class="row between" style="padding:10px 0;border-bottom:1px solid #ECE6DA"><span>طلب <span class="num">' + o.number + '</span> · ' + A.hm(o.created_at) + '</span><span class="pill ' + (o.status === 'delivered' ? 'mint' : o.status === 'picked' ? 'tq' : 'orange') + '">' + A.STATUS[o.status] + '</span></div>';
      };
      const sec = (title, arr, kind, color) => arr.length ? '<h2 class="t t3 mt2 row" style="gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:' + color + '"></span>' + title + ' <span class="num muted" style="font-size:15px">(' + arr.length + ')</span></h2><div class="col" style="gap:12px;margin-top:10px">' + arr.map(o => card(o, kind)).join('') + '</div>' : '';
      const later = list.filter(o => o.status === 'pending' && !due(o)).sort((a, b) => String(a.scheduled_for).localeCompare(String(b.scheduled_for)));
      const nw = g(['pending']).filter(due), pr = g(['accepted']), rd = g(['ready']), done = list.filter(o => A.dayLabel(o.created_at) === 'اليوم' && ['picked', 'delivered', 'rejected', 'cancelled'].includes(o.status));
      const root = A.$('#app .page');
      root.innerHTML = header('الطلبات', '<div class="row mt" style="position:relative;gap:10px"><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">طلبات اليوم</span><b class="num">' + today.length + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">مبيعات اليوم</span><b class="num">' + fmt(sales) + '</b></div></div>') +
        '<div class="pad">' + (!S.shop.is_open ? '<div class="card mt" style="background:#FDEEE6;color:#C2410C;box-shadow:none"><b>المحل مسدود</b> — ما توصلك طلبات. افتحه من الزر فوك.</div>' : '') +
        A.push.card('pe', 'حتى ترن الطلبات حتى لو التطبيق مسدود') +
        sec('طلبات جديدة', nw, 'new', '#1BB5B0') + sec('تتجهّز هسه', pr, 'prep', '#0F2A44') + sec('جاهزة تنتظر السائق', rd, 'ready', '#0A7874') +
        (later.length ? '<h2 class="t t3 mt2 row" style="gap:8px"><span style="display:flex">' + I('cal', 18, '#8A6A10') + '</span>محجوزة لوقت <span class="small muted num">' + later.length + '</span></h2><div class="col mt" style="gap:10px">' + later.map(o => '<div class="card" style="background:#FBF3D9;box-shadow:none"><div class="row between"><b class="t t3">طلب <span class="num">' + o.number + '</span></b><span class="pill" style="background:#C9A227;color:#0F2A44">' + A.whenText(new Date(o.scheduled_for)) + '</span></div>' + '<div class="col mt" style="gap:4px;background:#fff;border-radius:16px;padding:10px 12px">' + (o.order_items || []).filter(i => !i.removed).map(i => '<div class="row" style="gap:8px"><span class="num" style="min-width:24px;height:24px;border-radius:8px;background:#0F2A44;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px">' + i.qty + '</span><span class="grow">' + esc(i.name) + (i.options ? ' <span class="tiny muted">' + esc(i.options) + '</span>' : '') + '</span></div>').join('') + (o.note ? '<p class="small" style="margin:6px 0 0;color:#8A6A10">' + I('note', 14, '#8A6A10') + ' ' + esc(o.note) + '</p>' : '') + '</div>' + '<p class="small" style="margin:8px 0 0">تگدر تقبله من الساعة <b>' + A.whenText(new Date(new Date(o.scheduled_for).getTime() - ((o.prep_minutes || S.shop.prep_minutes || 15) + 15) * 6e4)).replace(/^اليوم /, '') + '</b> — يرن وقتها</p><button class="btn ghost sm mt" data-rej="' + o.id + '" style="background:#fff">ما أگدر أسويه</button></div>').join('') + '</div>' : '') +
        (!nw.length && !pr.length && !rd.length && !later.length ? '<div class="empty">' + LOGO(80, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t3">ماكو طلبات هسه</p><p class="small">من يجي طلب، الموبايل يرن</p></div>' : '') +
        (done.length ? '<h2 class="t t3 mt2">طلبات اليوم</h2><div class="card mt" style="padding:4px 16px">' + done.map(o => card(o, 'done')).join('') + '</div>' : '') + '</div>';
      bindOpen(root); A.push.bind(root, 'pe', 'shop');
      A.$$('[data-acc]', root).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.respond(b.dataset.acc, true, S.shop.prep_minutes); remember(b.dataset.acc); draw() } catch (e) { A.fail(e); b.disabled = false } });
      A.$$('[data-rej]', root).forEach(b => b.onclick = () => rejectSheet(list.find(o => o.id === b.dataset.rej), () => { remember(b.dataset.rej); draw() }));
      A.$$('[data-ck]', root).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.itemCheck(b.dataset.ck, b.dataset.on === '1'); draw() } catch (e) { A.fail(e); draw() } });
      A.$$('[data-ms]', root).forEach(b => b.onclick = () => { const [oid, iid] = b.dataset.ms.split(':'); const o = list.find(x => x.id === oid); missingSheet(o, (o.order_items || []).find(x => x.id === iid), () => draw().catch(() => { })) });
      A.$$('[data-ad]', root).forEach(b => b.onclick = () => addSheet(list.find(x => x.id === b.dataset.ad), () => draw().catch(() => { })));
      A.$$('[data-ac]', root).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.askCancel(b.dataset.ac); draw() } catch (e) { A.fail(e); draw() } });
      // الزبون رد؟ نبّه المحل
      const sig = {}; list.forEach(o => (o.order_asks || []).forEach(a => { sig[a.id] = a.status }));
      const changed = Object.keys(sig).filter(k => lastSig[k] && lastSig[k] === 'pending' && sig[k] !== 'pending' && sig[k] !== 'cancelled');
      if (changed.length) { A.toast('الزبون رد ✓'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { } }
      lastSig = sig;
      A.$$('[data-rdy]', root).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.ready(b.dataset.rdy); A.toast('صار جاهز، السائق جاي'); draw() } catch (e) { A.fail(e); b.disabled = false } });
    };
    A.shopRefresh = () => { if ((location.hash || '').startsWith('#/s/orders')) draw().catch(() => { }) };
    await draw();
    const t = setInterval(() => draw().catch(() => { }), 30000);
    const tk = setInterval(() => {
      let gone = false;
      A.$$('[data-exp]').forEach(x => { const ms = new Date(x.dataset.exp).getTime() - Date.now(); if (ms <= 0) gone = true; const s2 = Math.max(0, Math.floor(ms / 1000)); x.textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0') });
      if (gone) draw().catch(() => { });
    }, 1000);
    A.onLeave(() => { clearInterval(t); clearInterval(tk) });
  });

  // ───────── المنيو ─────────
  A.route('/s/menu', async () => {
    if (!(await ensureShop('menu'))) return;
    A.view('<div class="spin"></div>', 'shop');
    let { cats, prods } = await A.api.menu(S.shop.id);
    const PM = S.shopPerm || {};
    // الموظف بأقسام معيّنة: يشوف بس أقسامه
    const scope = () => { if (!PM.manager && (PM.cats || []).length) { cats = cats.filter(c => PM.cats.includes(c.name)); prods = prods.filter(p => cats.some(c => c.id === p.category_id)) } };
    scope();
    let cat = 'all', qt = '';
    const draw = () => {
      const rows = prods.filter(p => (cat === 'all' || p.category_id === cat) && (!qt || p.name.includes(qt)));
      const optLine = p => (p.options || []).length ? '<br><span class="tiny muted">' + p.options.map(g => esc(g.name) + ' <span class="num">' + g.items.length + '</span>').join(' · ') + '</span>' : '';
      const row = p => '<div class="row" style="padding:10px;border-radius:20px;background:' + (p.available ? 'var(--sand2)' : '#F4F1EA') + ';' + (p.available ? '' : 'opacity:.7') + '">' +
          '<span class="photo" style="width:60px;height:60px;border-radius:16px;flex:none;' + (p.image_url ? 'background-image:url(\'' + esc(p.image_url) + '\')' : '') + '">' + (p.image_url ? '' : I('menu', 24, '#0A7874')) + '</span>' +
          '<span class="grow"><b>' + esc(p.name) + '</b>' + (p.hidden ? ' <span class="pill sand" style="height:22px;font-size:11px">مخفية</span>' : '') +
          (p.review === 'pending' ? ' <span class="pill" style="height:22px;font-size:11px;background:#FBF3D9;color:#8A6A10">تنتظر موافقة الإدارة</span>' : p.review === 'rejected' ? '<br><span class="tiny" style="color:#C2410C;font-weight:700">ما وافقت الإدارة: ' + esc(p.review_note || '') + ' — عدّلها وترجع تنرسل</span>' : '') + '<br><span class="small" style="color:#0A7874;font-weight:700">' + ((p.options || []).some(g => g.t === 'size') ? 'من ' : '') + money(p.price) + '</span>' + (p.was_price > p.price ? ' <s class="tiny muted num">' + fmt(p.was_price) + '</s> <span class="pill orange" style="height:20px;padding:0 6px;font-size:11px"><span dir="ltr" class="num">-' + Math.round((p.was_price - p.price) / p.was_price * 100) + '%</span></span>' : '') + optLine(p) + (p.available ? '' : '<br><span class="tiny" style="color:#C2410C">خلصانة — ما تطلع للزبون</span>') + '</span>' +
          '<span class="col" style="gap:6px;align-items:center"><button class="sw sm' + (p.available ? ' on' : '') + '" data-av="' + p.id + '" aria-label="متوفر" aria-pressed="' + p.available + '"><i></i></button><span class="tiny">' + (p.available ? 'متوفر' : 'خلصان') + '</span></span>' +
          '<button class="icon-btn" data-ed="' + p.id + '" aria-label="عدّل" style="background:#fff">' + I('edit', 18, '#0A7874') + '</button></div>';
      const grouped = cat === 'all' && !qt && cats.length
        ? cats.map(c => [c.name, rows.filter(p => p.category_id === c.id)]).concat([['بدون قسم', rows.filter(p => !cats.some(c => c.id === p.category_id))]]).filter(g => g[1].length)
          .map(([n, ps]) => '<h2 class="t t3" style="margin:8px 0 0">' + esc(n) + ' <span class="small muted num">' + ps.length + '</span></h2>' + ps.map(row).join('')).join('')
        : rows.map(row).join('');
      const root = A.$('#app .page');
      root.innerHTML = '<div class="hdr-navy" style="padding-bottom:22px"><div class="row between"><h1 class="t t1">المنيو</h1><button class="btn tq sm" id="add">' + I('plus', 18, '#0F2A44', 2.6) + 'أضف أكلة</button></div>' +
        '<label class="field mt" style="background:rgba(255,255,255,.1);color:#fff">' + I('search', 20, '#B9CCDB') + '<input id="q" placeholder="ابحث بالمنيو" value="' + esc(qt) + '" style="color:#fff"></label></div>' +
        '<div class="scroll-x" style="padding-top:14px">' + '<button class="chip' + (cat === 'all' ? ' on' : '') + '" data-c="all">الكل <span class="num">' + prods.length + '</span></button>' +
        cats.map(c => '<button class="chip' + (cat === c.id ? ' on' : '') + '" data-c="' + c.id + '">' + esc(c.name) + ' <span class="num">' + prods.filter(p => p.category_id === c.id).length + '</span></button>').join('') +
        '<button class="chip" id="cats">' + I('edit', 16) + 'الأقسام</button></div>' +
        (!cats.length ? '<div class="pad"><button class="card row mt" id="cats2" style="width:100%;border:0;text-align:right;background:var(--mint);box-shadow:none"><span class="ico" style="background:#fff">' + I('grid', 20, '#0A7874') + '</span><span class="grow"><b>رتّب المنيو بأقسام</b><br><span class="small muted">مثل: مشويات، سندويچات، مشروبات</span></span>' + I('plus', 20, '#0A7874', 2.6) + '</button></div>' : '') +
        '<div class="pad col" style="gap:10px;margin-top:12px">' + (rows.length ? grouped
          : '<div class="empty">' + LOGO(70, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t3">ماكو أكلات بعد</p><p class="small">دوس «أضف أكلة» وابدي</p></div>') + '</div>';
      A.$('#q', root).oninput = e => { qt = e.target.value.trim(); const pos = e.target.selectionStart; draw(); const q = A.$('#q'); q.focus(); q.setSelectionRange(pos, pos) };
      A.$$('[data-c]', root).forEach(b => b.onclick = () => { cat = b.dataset.c; draw() });
      A.$('#cats', root).onclick = catSheet;
      const c2 = A.$('#cats2', root); if (c2) c2.onclick = catSheet;
      if (S._openCats) { S._openCats = false; if (PM.manager) setTimeout(catSheet, 60) }
      if (!PM.manager) { [A.$('#cats', root), A.$('#cats2', root)].forEach(x => x && x.remove()) }
      if (!PM.price) A.$('#add', root).remove(); else
      A.$('#add', root).onclick = () => editProduct(null);
      A.$$('[data-ed]', root).forEach(b => b.onclick = () => editProduct(prods.find(p => p.id === b.dataset.ed)));
      A.$$('[data-av]', root).forEach(b => b.onclick = async () => { const p = prods.find(x => x.id === b.dataset.av); try { await A.api.setAvailable(p.id, !p.available); p.available = !p.available; draw() } catch (e) { A.fail(e) } });
    };
    const reload = async () => { const m = await A.api.menu(S.shop.id); cats = m.cats; prods = m.prods; scope(); draw() };
    function catSheet() {
      A.sheet('<h2 class="t t2">الأقسام</h2><p class="muted small">مثل: مشويات، سندويچات، مشروبات</p><div class="col mt" id="cl">' + cats.map(c => '<div class="row"><label class="field grow" style="height:50px"><input data-cn="' + c.id + '" value="' + esc(c.name) + '"></label><button class="icon-btn" data-cd="' + c.id + '" aria-label="امسح" style="background:#FDEEE6">' + I('trash', 18, '#C2410C') + '</button></div>').join('') +
        '<div class="row"><label class="field grow" style="height:50px">' + I('plus', 18, '#0A7874') + '<input id="nc" placeholder="قسم جديد"></label></div><button class="btn" id="sv">احفظ</button></div>', (el, close) => {
          A.$$('[data-cd]', el).forEach(b => b.onclick = async () => { if (!(await A.ask('تمسح القسم؟', 'الأكلات اللي بيه تبقى بدون قسم', 'امسحه', true))) return; try { await A.api.deleteCategory(b.dataset.cd); close(); reload() } catch (e) { A.fail(e) } });
          A.$('#sv', el).onclick = async () => {
            try {
              for (const i of A.$$('[data-cn]', el)) { const c = cats.find(x => x.id === i.dataset.cn); if (c && i.value.trim() && i.value.trim() !== c.name) await A.api.saveCategory({ id: c.id, name: i.value.trim(), sort: c.sort }) }
              const n = A.$('#nc', el).value.trim(); if (n) await A.api.saveCategory({ shop_id: S.shop.id, name: n, sort: cats.length + 1 });
              close(); reload();
            } catch (e) { A.fail(e) }
          };
        });
    }
    // أنواع الخيارات: الأحجام (سعر كامل)، النكهات والأنواع (يختار واحد، سعر زيادة)، الإضافات (أكثر من وحدة)
    const KINDS = {
      size: { t: 'size', name: 'الحجم', btn: 'أحجام', hint: 'الزبون يختار حجم واحد، وسعر الحجم هو سعر الأكلة', ph: ['صغير', 'وسط', 'كبير'], pp: 'السعر' },
      flavor: { t: 'pick', name: 'النكهة', btn: 'نكهات', hint: 'الزبون يختار نكهة وحدة. إذا تزيد بالسعر اكتب الزيادة، وإذا لا اتركها فارغة', ph: ['سبايسي', 'عادي'], pp: '+ زيادة' },
      type: { t: 'pick', name: 'النوع', btn: 'أنواع', hint: 'الزبون يختار نوع واحد. إذا يزيد بالسعر اكتب الزيادة، وإذا لا اتركها فارغة', ph: ['دجاج', 'لحم'], pp: '+ زيادة' },
      extra: { t: 'extra', name: 'الإضافات', btn: 'إضافات', hint: 'الزبون يگدر يختار أكثر من وحدة، وكل وحدة تزيد على السعر', ph: ['جبن', 'صوص'], pp: '+ زيادة' }
    };
    const kindOf = g => g._k || (g.t === 'size' ? 'size' : g.t === 'extra' ? 'extra' : /نوع/.test(g.name || '') ? 'type' : 'flavor');
    function editProduct(p) {
      const d = Object.assign({ name: '', price: '', description: '', category_id: cat !== 'all' ? cat : (cats[0] && cats[0].id) || null, image_url: null, available: true }, p || {});
      d.options = JSON.parse(JSON.stringify((p && p.options) || []));
      // 1.18.1: شكل فرات نفسه (عبد: «يشبه الإضافات مالاتنه») — عنوان صغير فوك كل كارت (بلا أرقام)،
      // اللي يختار وحدة = كارت بدوائر، والإضافات = ورقة وصل بحافة مشرشرة ونقاط لحد السعر
      const box = (t, inner, sub) => '<div><div class="row" style="gap:8px;margin:0 6px 8px;align-items:baseline"><b style="font-size:15px">' + t + '</b>' + (sub ? '<span class="tiny muted">' + sub + '</span>' : '') + '</div>' +
        '<div style="background:#fff;border-radius:22px;padding:14px;box-shadow:inset 0 0 0 1.5px #ECE6DA">' + inner + '</div></div>';
      const fl = (lbl, ic, html) => '<p class="lbl" style="margin:10px 2px 6px">' + lbl + '</p><label class="field" style="gap:10px"><span style="width:34px;height:34px;border-radius:12px;background:#E3F6F4;display:flex;align-items:center;justify-content:center;flex:none">' + I(ic, 18, '#0A7874') + '</span>' + html + '</label>';
      A.sheet('<h2 class="t t2">' + (p ? 'عدّل الأكلة' : 'أكلة جديدة') + '</h2><p class="small muted" style="margin:2px 0 0">' + (p ? 'غيّر اللي تريده واحفظ' : 'صورة، اسم وسعر — وتطلع بالمنيو') + '</p>' +
        '<div class="col mt" style="gap:16px">' +
        box('الصورة',
          '<button type="button" id="im" class="photo" style="width:100%;height:160px;border-radius:18px;border:2px dashed #1BB5B0;background-color:#E3F6F4;flex-direction:column;gap:6px;font-weight:700;color:#0A7874;' + (d.image_url ? 'background-image:url(\'' + esc(d.image_url) + '\');border-style:solid' : '') + '">' + (d.image_url ? '' : '<span style="width:56px;height:56px;border-radius:18px;background:#0A7874;display:flex;align-items:center;justify-content:center">' + I('cam', 28, '#fff') + '</span>دوس وصوّر الأكلة<span class="tiny muted" style="font-weight:500">أو اختار صورة من الموبايل</span>') + '</button>' +
          '<p class="tiny muted row" style="gap:6px;margin:10px 2px 0">' + I('sun', 15, '#B8860B') + 'الضو الطبيعي يبيّن الأكلة أطيب — صوّرها قرب الشباك</p>') +
        box('المعلومات',
          fl('اسم الأكلة', 'tag', '<input id="n" placeholder="مثلاً: لفة كص دجاج" value="' + esc(d.name) + '">') +
          '<div id="prw">' + fl('السعر', 'wallet', '<input id="pr" type="number" inputmode="numeric" placeholder="السعر بالدينار" value="' + esc(d.price) + '"><span class="muted">د.ع</span>') + '</div>' +
          '<p class="small" id="prn" style="display:none;margin:8px 4px 0;color:#0A7874;font-weight:600">السعر ينحسب من الأحجام (الأرخص يطلع بالمنيو)</p>' +
          '<div id="wsw">' + fl('السعر قبل الخصم <span class="tiny muted">مو ضروري</span>', 'tag', '<input id="ws" type="number" inputmode="numeric" placeholder="إذا عندك خصم" value="' + esc(d.was_price || '') + '"><span class="muted">د.ع</span>') + '<p class="small" id="wsp" style="margin:4px 4px 0"></p></div>' +
          fl('وصف قصير <span class="tiny muted">مو ضروري</span>', 'doc', '<input id="ds" placeholder="مثلاً: ويّا خضرة وصوص ثوم" value="' + esc(d.description || '') + '">') +
          '<p class="lbl" style="margin:10px 2px 6px">القسم</p><div class="row" style="gap:8px"><label class="field grow"><select id="ct"><option value="">بدون قسم</option>' + cats.map(c => '<option value="' + c.id + '"' + (c.id === d.category_id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label>' +
          '<button type="button" class="btn line sm" id="nct" style="height:56px;width:auto;padding:0 14px;flex:none">' + I('plus', 18, '#0A7874', 2.6) + 'قسم</button></div>' +
          '<p class="tiny muted" style="margin:6px 4px 0">الأقسام تطلع للزبون فوك المنيو</p>') +
        box('الحجم والإضافات', '<div id="og" class="col" style="gap:12px"></div>', 'مو ضروري') +
        // تطلع للزبائن + الحفظ
        '<div class="row" style="gap:12px;background:#fff;border-radius:22px;padding:14px;box-shadow:inset 0 0 0 1.5px #ECE6DA"><span class="grow"><b>تطلع للزبائن</b><br><span class="small muted" id="hdt"></span></span><button type="button" class="sw" id="hd" aria-label="تطلع للزبائن"><i></i></button></div>' +
        '<button class="btn" id="sv">احفظ</button>' + (p ? '<button class="btn red" id="dl">امسح الأكلة</button>' : '') + '</div>', (el, close) => {
          const og = A.$('#og', el);
          // موظف بلا «تغيير الأسعار»: السعر والخيارات للقراءة بس
          if (!PM.price) {
            const lock = () => { ['#pr', '#ws'].forEach(s2 => { const x = A.$(s2, el); if (x) { x.readOnly = true; x.style.opacity = '.6' } }); A.$$('input', og).forEach(x => { x.readOnly = true }); A.$$('button', og).forEach(x => { x.style.display = 'none' }) };
            setTimeout(() => { lock(); new MutationObserver(lock).observe(og, { childList: true, subtree: true }); const n = document.createElement('p'); n.className = 'small'; n.style.cssText = 'color:#C2410C;margin:0'; n.textContent = 'ما عندك صلاحية تغيّر الأسعار'; const pw = A.$('#prw', el); if (pw) pw.after(n) }, 0);
          }
          if (!PM.manager) setTimeout(() => { ['#nct', '#dl'].forEach(s2 => { const x = A.$(s2, el); if (x) x.remove() }) }, 0);
          // الخصم: يطلع للزبون السعر مشطوب ويّا النسبة
          const wasPrev = () => {
            const pr = Number(A.$('#pr', el).value), w = Number(A.$('#ws', el).value), x = A.$('#wsp', el);
            x.innerHTML = !w ? '<span class="muted">عندك خصم؟ اكتب السعر قبل الخصم</span>' : pr > 0 && w > pr ? 'يطلع للزبون: <b>' + money(pr) + '</b> <s class="muted num">' + fmt(w) + '</s> <span class="pill orange" style="height:22px;padding:0 7px;font-size:11px"><span dir="ltr" class="num">-' + Math.round((w - pr) / w * 100) + '%</span></span>' : '<span style="color:#C2410C">لازم يصير أعلى من السعر</span>';
          };
          A.$('#pr', el).addEventListener('input', wasPrev); A.$('#ws', el).oninput = wasPrev; wasPrev();
          const paintHd = () => { const b = A.$('#hd', el); b.classList.toggle('on', !d.hidden); b.setAttribute('aria-pressed', String(!d.hidden)); A.$('#hdt', el).textContent = d.hidden ? 'مخفية — الزبون ما يشوفها' : 'الزبون يشوفها بالمنيو' };
          A.$('#hd', el).onclick = () => { d.hidden = !d.hidden; paintHd() }; paintHd();
          const ZIG = '<svg viewBox="0 0 340 10" width="100%" height="10" preserveAspectRatio="none" aria-hidden="true"><path d="' + Array.from({ length: 34 }, (_, i) => (i ? 'L' : 'M') + (i * 10) + ' 10 L' + (i * 10 + 5) + ' 1').join(' ') + ' L340 10Z" fill="#F7EFE0"/></svg>';
          const KTXT = { size: ['حجم', 'حجم ثاني', 'سعر الحجم = سعر الأكلة'], flavor: ['نكهة', 'نكهة ثانية', 'ما تزيد بالسعر؟ خلّي السعر فارغ'], type: ['نوع', 'نوع ثاني', 'ما يزيد بالسعر؟ خلّي السعر فارغ'] };
          const QUICK = [['جبن', 500], ['صوص', 250], ['خبز زيادة', 250], ['بطاطا', 1000]];
          const drawOpts = () => {
            const hasSize = d.options.some(g => g.t === 'size');
            A.$('#prw', el).style.display = hasSize ? 'none' : '';
            A.$('#prn', el).style.display = hasSize ? '' : 'none';
            A.$('#wsw', el).style.display = hasSize ? 'none' : '';
            // دائرة = يختار وحدة، مربع = يأشّر على أكثر من وحدة (نفس اللي يشوفه الزبون)
            const mark = (sq, c) => '<span class="omark" aria-hidden="true" style="border-radius:' + (sq ? '6px' : '50%') + ';border-color:' + c + '"></span>';
            const row = (g, gi, it, ii, k) => '<div class="orow">' + mark(g.t === 'extra', g.t === 'extra' ? '#E08A2E' : g.t === 'size' ? '#0A7874' : '#0F2A44') +
              '<input class="obare grow" data-in="' + gi + ':' + ii + '" value="' + esc(it.n) + '" placeholder="' + esc(k.ph[ii % k.ph.length]) + '" aria-label="الاسم">' +
              '<span class="' + (g.t === 'extra' ? 'olead' : 'osep') + '" aria-hidden="true"></span>' +
              '<span class="oprice">' + (g.t === 'size' ? '' : '<b>+</b>') + '<input class="obare num" data-ip="' + gi + ':' + ii + '" type="number" inputmode="numeric" value="' + esc(it.p || '') + '" placeholder="' + (g.t === 'size' ? 'السعر' : '0') + '" aria-label="السعر"></span>' +
              '<button type="button" class="ox" data-id="' + gi + ':' + ii + '" aria-label="امسح">' + I('x', 14, '#7D8E9E', 2.6) + '</button></div>';
            const head = (g, gi, label, cls) => '<div class="row" style="gap:8px;margin-bottom:6px"><input class="obare grow" data-gn="' + gi + '" value="' + esc(g.name) + '" placeholder="اسم المجموعة" aria-label="اسم المجموعة" style="font-weight:800;height:36px">' +
              '<span class="pill ' + cls + '" style="height:26px;font-size:12px;flex:none">' + label + '</span><button type="button" class="ox" data-gd="' + gi + '" aria-label="امسح المجموعة" style="background:#FDEEE6">' + I('trash', 15, '#C2410C') + '</button></div>';
            const rcpt = inner => '<div class="rcpt">' + ZIG + '<div class="rcpt-b">' + inner + '</div><div style="transform:scaleY(-1)">' + ZIG + '</div></div>';
            const idx = d.options.map((g, gi) => [g, gi]);
            const one = idx.filter(([g]) => g.t !== 'extra'), many = idx.filter(([g]) => g.t === 'extra');
            const have = new Set(many.flatMap(([g]) => g.items.map(i => String(i.n || '').trim())));
            const quick = QUICK.filter(([n]) => !have.has(n));
            og.innerHTML =
              '<div class="row small muted" style="gap:16px;flex-wrap:wrap">' + '<span class="row" style="gap:6px">' + mark(false, '#0A7874') + 'يختار وحدة</span><span class="row" style="gap:6px">' + mark(true, '#E08A2E') + 'يأشّر على هواية</span></div>' +
              one.map(([g, gi]) => { const kk = kindOf(g), k = KINDS[kk], tx = KTXT[kk];
                return '<div class="ogrp ' + (g.t === 'size' ? 'sz' : 'pk') + '">' + head(g, gi, tx[0], g.t === 'size' ? 'tq' : 'navy') +
                  '<div class="col" style="gap:6px">' + g.items.map((it, ii) => row(g, gi, it, ii, k)).join('') + '</div>' +
                  '<div class="row between" style="gap:8px;margin-top:8px"><button type="button" class="link" data-ia="' + gi + '" style="border:0;background:none;font-weight:700;padding:6px 2px;white-space:nowrap">+ ' + tx[1] + '</button><span class="tiny muted">' + tx[2] + '</span></div></div>' }).join('') +
              (many.length ? many.map(([g, gi]) => rcpt(head(g, gi, 'إضافات', 'sand') + '<div class="col">' + g.items.map((it, ii) => row(g, gi, it, ii, KINDS.extra)).join('') + '</div>' +
                '<button type="button" class="link" data-ia="' + gi + '" style="border:0;background:none;font-weight:700;padding:10px 2px 2px;color:#B25E12">+ إضافة</button>')).join('') :
                rcpt('<div class="row" style="gap:10px">' + mark(true, '#E08A2E') + '<span class="grow"><b>ورقة الإضافات</b><br><span class="tiny muted">جبن، صوص، خبز… الزبون يأشّر على اللي يريده</span></span>' +
                  '<button type="button" class="chip" data-ag="extra" style="background:#fff;flex:none">' + I('plus', 16, '#E08A2E', 2.6) + 'إضافة</button></div>')) +
              (quick.length ? '<div class="row wrap" style="gap:6px;align-items:center"><span class="tiny muted">بسرعة:</span>' + quick.map(([n, pr]) => '<button type="button" class="chip" data-qx="' + esc(n) + ':' + pr + '" style="background:#fff;height:36px">' + esc(n) + ' <b class="num" style="color:#B25E12">+' + fmt(pr) + '</b></button>').join('') + '</div>' : '') +
              '<div class="row wrap" style="gap:6px;align-items:center;border-top:1.5px dashed #ECE6DA;padding-top:12px"><span class="small" style="font-weight:700">ضيف للأكلة:</span>' +
              Object.keys(KTXT).filter(kk => !(kk === 'size' && hasSize)).map(kk => '<button type="button" class="chip" data-ag="' + kk + '" style="background:#fff;height:36px">' + I('plus', 15, '#0A7874', 2.6) + KTXT[kk][0] + '</button>').join('') +
              (many.length ? '<button type="button" class="chip" data-ag="extra" style="background:#fff;height:36px">' + I('plus', 15, '#E08A2E', 2.6) + 'ورقة إضافات ثانية</button>' : '') + '</div>';
            A.$$('[data-qx]', og).forEach(x => x.onclick = () => {
              const [n, pr] = x.dataset.qx.split(':');
              let g = d.options.find(o => o.t === 'extra');
              if (!g) { if (d.options.length >= 8) return A.toast('أكثر شي 8 مجموعات', true); g = { t: 'extra', name: KINDS.extra.name, _k: 'extra', items: [] }; d.options.push(g) }
              const blank = g.items.find(i => !String(i.n || '').trim());
              if (blank) { blank.n = n; blank.p = pr } else if (g.items.length < 30) g.items.push({ n, p: pr });
              drawOpts();
            });
            A.$$('[data-gn]', og).forEach(x => x.oninput = () => { d.options[+x.dataset.gn].name = x.value });
            A.$$('[data-in]', og).forEach(x => x.oninput = () => { const [a, b] = x.dataset.in.split(':').map(Number); d.options[a].items[b].n = x.value });
            A.$$('[data-ip]', og).forEach(x => x.oninput = () => { const [a, b] = x.dataset.ip.split(':').map(Number); d.options[a].items[b].p = x.value });
            A.$$('[data-gd]', og).forEach(x => x.onclick = () => { d.options.splice(+x.dataset.gd, 1); drawOpts() });
            A.$$('[data-id]', og).forEach(x => x.onclick = () => { const [a, b] = x.dataset.id.split(':').map(Number); d.options[a].items.splice(b, 1); if (!d.options[a].items.length) d.options[a].items.push({ n: '', p: '' }); drawOpts() });
            A.$$('[data-ia]', og).forEach(x => x.onclick = () => { const g = d.options[+x.dataset.ia]; if (g.items.length >= 30) return; g.items.push({ n: '', p: '' }); drawOpts(); const ins = A.$$('[data-in^="' + x.dataset.ia + ':"]', og); ins[ins.length - 1].focus() });
            A.$$('[data-ag]', og).forEach(x => x.onclick = () => {
              if (d.options.length >= 8) return A.toast('أكثر شي 8 مجموعات', true);
              const k = KINDS[x.dataset.ag];
              const g = { t: k.t, name: k.name, _k: x.dataset.ag, items: k.ph.map(() => ({ n: '', p: '' })) };
              if (k.t === 'size') d.options.unshift(g); else d.options.push(g);
              drawOpts();
              const ins = A.$$('[data-in^="' + d.options.indexOf(g) + ':"]', og); if (ins[0]) ins[0].focus();
            });
          };
          drawOpts();
          A.$('#nct', el).onclick = () => A.sheet('<h2 class="t t2">قسم جديد</h2><p class="muted small">مثل: مشويات، سندويچات، مشروبات</p><label class="field mt"><input id="cn" placeholder="اسم القسم"></label><button class="btn mt" id="ok">أضف القسم</button>', (e2, c2) => {
            A.$('#cn', e2).focus();
            A.$('#ok', e2).onclick = async () => {
              const n = A.$('#cn', e2).value.trim(); if (n.length < 2) return A.toast('اكتب اسم القسم', true);
              try {
                const c = await A.api.saveCategory({ shop_id: S.shop.id, name: n, sort: cats.length + 1 });
                cats.push(c); d.category_id = c.id;
                const sel = A.$('#ct', el); sel.insertAdjacentHTML('beforeend', '<option value="' + c.id + '">' + esc(c.name) + '</option>'); sel.value = c.id;
                c2(); A.toast('انضاف القسم');
              } catch (e) { A.fail(e) }
            };
          });
          A.$('#im', el).onclick = async () => { try { const u = await A.uploadPhoto('pics', { max: 900 }); if (u) { d.image_url = u; const b = A.$('#im', el); b.style.backgroundImage = 'url("' + u + '")'; b.innerHTML = ''; b.style.borderStyle = 'solid' } } catch (e) { A.fail(e) } };
          A.$('#sv', el).onclick = async () => {
            const name = A.$('#n', el).value.trim();
            if (name.length < 2) return A.toast('اكتب اسم الأكلة', true);
            const opts = [];
            for (const g of d.options) {
              const items = g.items.filter(i => String(i.n || '').trim()).map(i => ({ n: String(i.n).trim(), p: Math.max(0, Math.round(Number(i.p) || 0)) }));
              if (!items.length) continue;
              if (!String(g.name || '').trim()) return A.toast('اكتب اسم المجموعة', true);
              if (g.t === 'size' && items.some(i => !(i.p > 0))) return A.toast('اكتب سعر كل حجم', true);
              opts.push({ t: g.t, name: String(g.name).trim(), items });
            }
            opts.sort((a, b) => (a.t === 'extra') - (b.t === 'extra')); // الزبون يشوفها بنفس الترتيب: اللي يختار وحدة أول، بعدين الإضافات
            const sizes = (opts.find(g => g.t === 'size') || { items: [] }).items;
            const price = sizes.length ? Math.min(...sizes.map(i => i.p)) : Math.round(Number(A.$('#pr', el).value));
            if (!(price > 0)) return A.toast('اكتب السعر', true);
            const sv = A.$('#sv', el); sv.disabled = true;
            const was = sizes.length ? null : Math.round(Number(A.$('#ws', el).value)) || null;
            if (was && was <= price && PM.price) { sv.disabled = false; return A.toast('السعر قبل الخصم لازم يصير أعلى من السعر', true) }
            const keep = !PM.price && p; // بلا صلاحية الأسعار: الأسعار والخيارات تبقى مثل ما هي
            try { await A.api.saveProduct(Object.assign(d, { shop_id: S.shop.id, name, price: keep ? p.price : price, was_price: keep ? (p.was_price || null) : was, description: A.$('#ds', el).value.trim(), category_id: A.$('#ct', el).value || null, options: keep ? (p.options || []) : opts })); close(); A.toast(!d.id && S.settings && S.settings.prod_review !== false && !(S.shop && S.shop.auto_approve) ? 'انضافت ✓ — تبين للزبائن أول ما توافق الإدارة' : 'انحفظت'); reload() } catch (e) { A.fail(e); sv.disabled = false }
          };
          const dl = A.$('#dl', el); if (dl) dl.onclick = async () => { if (!(await A.ask('تمسح «' + d.name + '»؟', '', 'امسحها', true))) return; try { await A.api.deleteProduct(d.id); close(); reload() } catch (e) { A.fail(e) } };
        });
    }
    draw();
  });

  // ───────── الحساب ─────────
  A.route('/s/money', async () => {
    if (!(await ensureShop('money'))) return;
    A.view('<div class="spin"></div>', 'shop');
    const all = await A.api.shopMoneyOrders(S.shop.id);
    let range = 'month';
    const draw = () => {
      const now = new Date(), start = range === 'day' ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : range === 'week' ? new Date(Date.now() - 7 * 864e5) : new Date(now.getFullYear(), now.getMonth(), 1);
      const rows = all.filter(o => new Date(o.delivered_at || o.created_at) >= start);
      const sales = rows.reduce((a, o) => a + o.items_total, 0);
      const owe = all.filter(o => !o.commission_settled).reduce((a, o) => a + o.commission, 0);
      const byDrv = {}; all.filter(o => !o.shop_cash_paid && o.driver_id).forEach(o => { byDrv[o.driver_id] = byDrv[o.driver_id] || { n: 0, sum: 0 }; byDrv[o.driver_id].n++; byDrv[o.driver_id].sum += (o.shop_cash != null ? o.shop_cash : o.items_total) });
      const bars = Array.from({ length: 7 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i); const s = all.filter(o => { const x = new Date(o.delivered_at || o.created_at); return x >= d && x < new Date(d.getTime() + 864e5) }).reduce((a, o) => a + o.items_total, 0); return { d, s } });
      const mx = Math.max(1, ...bars.map(b => b.s));
      const root = A.$('#app .page');
      root.innerHTML = header('الحساب', '<div style="position:relative;margin-top:18px"><span class="small muted">مبيعاتك ' + ({ day: 'اليوم', week: 'هذا الأسبوع', month: 'هذا الشهر' })[range] + '</span><p class="t" style="font-size:40px;margin:2px 0 0">' + money(sales) + '</p>' +
        '<div class="row mt" style="gap:8px">' + [['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر']].map(([k, t]) => '<button class="chip" data-r="' + k + '" style="' + (range === k ? 'background:#1BB5B0;color:#0F2A44;box-shadow:none' : 'background:rgba(255,255,255,.1);color:#fff;box-shadow:none') + '">' + t + '</button>').join('') + '</div></div>') +
        '<div class="pad">' + (A.invLink ? A.invLink('/s/invoices') : '') +
        '<div class="card mt"><p class="lbl">آخر 7 أيام</p><div class="row" style="align-items:flex-end;gap:8px;height:110px" dir="ltr">' + bars.map(b => '<div class="grow col" style="gap:4px;align-items:center;justify-content:flex-end;height:100%"><div style="width:100%;border-radius:8px;background:' + (b.s ? '#1BB5B0' : '#ECE6DA') + ';height:' + Math.max(6, b.s / mx * 86) + 'px"></div><span class="tiny muted num">' + b.d.getDate() + '</span></div>').join('') + '</div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px" class="mt"><div class="tile" style="background:#0F2A44;color:#fff"><span class="small" style="color:#B9CCDB">عليك لفرات (عمولة)</span><b>' + fmt(owe) + '</b><span class="tiny" style="color:#B9CCDB">' + (S.settings.pay_master ? 'تحوّلها على الماستر' : 'تدفعها للإدارة') + '</span></div>' +
        '<div class="tile" style="background:#1BB5B0"><span class="small">عند السواق إلك</span><b>' + fmt(Object.values(byDrv).reduce((a, x) => a + x.sum, 0)) + '</b><span class="tiny">فلوس الأكل</span></div></div>' + (A.payCard ? A.payCard() : '') +
        (Object.keys(byDrv).length ? '<h2 class="t t3 mt2">فلوس عند السواق</h2><p class="small muted" style="margin:2px 0 0">من يسلّمك السائق فلوس الأكل، دوس «استلمت»</p><div class="col mt" style="gap:10px">' + Object.entries(byDrv).map(([d, x]) => '<div class="card row"><span class="ico">' + I('moto', 20, '#0A7874') + '</span><span class="grow"><b>' + money(x.sum) + '</b><br><span class="small muted"><span class="num">' + x.n + '</span> طلب</span></span><button class="btn sm" data-cash="' + d + '">استلمت</button></div>').join('') + '</div>' : '') +
        '<h2 class="t t3 mt2">آخر الطلبات</h2><div class="card mt" style="padding:4px 16px">' + (rows.slice(0, 30).map(o => '<div class="row between" style="padding:10px 0;border-bottom:1px solid #ECE6DA"><span>طلب <span class="num">' + o.number + '</span><br><span class="tiny muted">' + A.dayLabel(o.delivered_at) + ' ' + A.hm(o.delivered_at) + '</span>' + (o.disc_shop ? '<br><span class="tiny" style="color:#C2410C">خصم عليك −<span class="num">' + fmt(o.disc_shop) + '</span></span>' : '') + '</span><span style="text-align:left"><b>' + money(o.items_total) + '</b><br><span class="tiny muted">عمولة <span class="num">' + fmt(o.commission) + '</span>' + (o.commission_settled ? ' ✓' : '') + '</span></span></div>').join('') || '<p class="muted small">ماكو طلبات بهاي الفترة</p>') + '</div></div>';
      bindOpen(root);
      A.$$('[data-r]', root).forEach(b => b.onclick = () => { range = b.dataset.r; draw() });
      A.$$('[data-cash]', root).forEach(b => b.onclick = async () => {
        if (!(await A.ask('استلمت الفلوس من السائق؟', 'نسجّلها واصلة، وما ترجع تنحسب', 'إي، استلمت'))) return;
        try { await A.api.confirmCash(S.shop.id, b.dataset.cash); all.forEach(o => { if (o.driver_id === b.dataset.cash) o.shop_cash_paid = true }); draw() } catch (e) { A.fail(e) }
      });
    };
    draw();
  });

  // ───────── الإعدادات ─────────
  A.route('/s/settings', async () => {
    if (!(await ensureShop())) return;
    const s = S.shop, PM = S.shopPerm || {};
    const rowBtn = (id, ic, t, sub, extra) => '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-bottom:1px solid #ECE6DA;background:none;text-align:right"><span class="ico">' + I(ic, 20, '#0A7874') + '</span><span class="grow"><b>' + t + '</b>' + (sub ? '<br><span class="small muted">' + sub + '</span>' : '') + '</span>' + (extra || I('chev', 18, '#9FB3C4', 2.4)) + '</button>';
    const tail = '<div class="card" style="padding:4px 18px">' +
      (PM.manager ? rowBtn('info', 'shop', 'معلومات المحل', 'الاسم، الشعار، الغلاف') + rowBtn('stf', 'people', 'الموظفين', 'ضيف موظف، وحدد شنو يگدر يسوي') + rowBtn('lg', 'doc', 'سجل التعديلات', 'منو غيّر سعر أو خلّص أكلة، وشوكت') : '') +
      ((S.shopList || []).length > 1 ? rowBtn('sw', 'grid', 'بدّل المحل', (S.shopList || []).length + ' محلات') : '') +
      A.supportRow('sup') + A.passRow('pwr') +
      rowBtn('cust', 'bag', PM.owner ? 'اطلب كزبون' : 'رجوع للتطبيق', '') +
      '<button class="list-row" id="out" style="width:100%;border:0;background:none;text-align:right;color:#C2410C"><span class="ico" style="background:#FDEEE6">' + I('out', 20, '#C2410C') + '</span><span class="grow"><b>اطلع من الحساب</b></span></button>' + A.deleteRow('dlr') + '</div>';
    // الموظف العادي: بس اللي يخصه
    if (!PM.manager) {
      const root = A.view('<div class="hdr-navy" style="padding-bottom:30px"><h1 class="t t1">الإعدادات</h1><p class="muted" style="margin:2px 0 0">' + esc(s.name) + ' · موظف</p></div>' +
        '<div class="pad col" style="gap:14px;margin-top:14px"><div class="card"><b>صلاحياتك</b><div class="row mt" style="gap:6px;flex-wrap:wrap">' + [['orders', 'الطلبات'], ['menu', 'المنيو'], ['price', 'الأسعار'], ['money', 'الحساب']].filter(([k]) => PM[k]).map(([k, t]) => '<span class="pill mint">' + t + '</span>').join('') + ((PM.cats || []).length ? '<span class="pill sand">أقسام: ' + esc(PM.cats.join('، ')) + '</span>' : '') + '</div></div>' +
        A.push.card('pe', 'حتى توصلك الطلبات بدوامك') + tail + '</div>', 'shop');
      bindTail(root); return;
    }
    const DAYS = [['س', 6], ['ح', 0], ['ن', 1], ['ث', 2], ['ر', 3], ['خ', 4], ['ج', 5]];
    let two = !!(s.open2 && s.close2);
    const tf = (id, lbl, v) => '<label class="field grow" style="height:62px;flex-direction:column;align-items:stretch;justify-content:center;gap:0;padding:4px 12px;min-width:0"><span class="tiny muted">' + lbl + '</span><input id="' + id + '" type="time" value="' + esc(String(v || '').slice(0, 5)) + '" style="height:30px;padding:0;font-size:17px;font-weight:700;direction:ltr;text-align:right"></label>';
    const sw = (id, on) => '<button type="button" class="sw sm' + (on ? ' on' : '') + '" id="' + id + '" role="switch" aria-checked="' + !!on + '"><i></i></button>';
    const head = (ic, t, sub) => '<div class="row" style="gap:10px"><span class="ico" style="width:34px;height:34px;border-radius:12px">' + I(ic, 18, '#0A7874') + '</span><b class="grow" style="font-size:17px">' + t + '</b></div>' + (sub ? '<p class="small muted" style="margin:6px 0 0">' + sub + '</p>' : '');
    const kv = (k, v, id, more) => '<' + (id ? 'button type="button" id="' + id + '"' : 'div') + ' class="row between" style="width:100%;min-height:52px;border:0;border-bottom:1px solid #ECE6DA;background:none;padding:0;color:inherit;text-align:right;gap:10px"><span class="muted">' + k + '</span><span class="row" style="gap:6px;font-weight:700;min-width:0"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + v + '</span>' + (id ? I('chev', 16, '#9FB3C4', 2.4) : '') + (more || '') + '</span></' + (id ? 'button' : 'div') + '>';
    const rate = s.rating_count ? I('starf', 13, '#B8860B') + ' <span class="num">' + (s.rating_sum / s.rating_count).toFixed(1) + '</span> <span class="tiny muted">(' + s.rating_count + ')</span>' : '<span class="muted" style="font-weight:600">محد قيّم بعد</span>';
    const stat = (id, lbl) => '<div class="col" style="align-items:center;gap:2px;min-width:0"><b class="t num" id="' + id + '" style="font-size:22px;color:#0F2A44">…</b><span class="tiny muted" style="text-align:center">' + lbl + '</span></div>';
    const quick = (id, ic, t, bg) => '<button type="button" id="' + id + '" class="col" style="align-items:center;gap:8px;border:0;background:#fff;border-radius:20px;padding:14px 4px;box-shadow:var(--shadow);color:#0F2A44;font-weight:700;font-size:14px"><span style="width:46px;height:46px;border-radius:16px;background:' + bg + ';display:flex;align-items:center;justify-content:center">' + I(ic, 22, '#0F2A44') + '</span>' + t + '</button>';
    const pic = (id, w, h, url, ic, t, sub) => '<button type="button" id="' + id + '" class="photo" style="width:' + w + ';height:' + h + 'px;border-radius:20px;flex-direction:column;gap:4px;font-weight:700;color:#0A7874;flex:none;' + (url ? 'background-image:url(\'' + esc(url) + '\');border:0' : 'border:2px dashed #1BB5B0;background-color:#E3F6F4') + '">' + (url ? '' : I(ic, 24, '#0A7874') + '<span>' + t + '</span><span class="tiny muted" style="font-weight:500">' + sub + '</span>') + '</button>';
    const preTxt = () => 'ويوصله أول ما تفتح — يرنّلك وقتها';
    const root = A.view(
      '<div class="hdr-navy" style="padding-bottom:96px"><div class="row" style="gap:14px;position:relative">' +
        '<span style="border-radius:22px;box-shadow:0 0 0 4px rgba(255,255,255,.12);display:inline-flex;flex:none">' + A.logoBox(s, 62, 20) + '</span>' +
        '<span class="grow" style="min-width:0"><h1 class="t t2" style="margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(s.name) + '</h1><span class="small" style="color:#B9CCDB">' + esc(A.TYPES[s.type] || 'محل') + ' · محلي</span></span>' +
        '<span class="pill" style="flex:none;background:' + (s.is_open ? '#1BB5B0;color:#0F2A44' : '#C2410C;color:#fff') + '">' + (s.is_open ? 'مفتوح' : 'مسدود') + '</span></div>' +
        '<svg viewBox="0 0 400 40" preserveAspectRatio="none" style="position:absolute;left:0;right:0;bottom:0;width:100%;height:40px;opacity:.18"><path d="M0 20q50-16 100 0t100 0t100 0t100 0" fill="none" stroke="#1BB5B0" stroke-width="6"/></svg></div>' +
      '<div class="pad overlap col" style="gap:14px;margin-top:-74px">' +
      // الأرقام
      '<div class="card" style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:16px 8px">' + stat('st1', 'طلبات اليوم') + stat('st2', 'مبيعات اليوم') + stat('st3', 'الأكلات') + '<div class="col" style="align-items:center;gap:2px"><b class="t" style="font-size:22px;color:#B8860B">' + (s.rating_count ? '★' + (s.rating_sum / s.rating_count).toFixed(1) : '—') + '</b><span class="tiny muted">تقييمك</span></div></div>' +
      // أزرار سريعة
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + quick('qo', 'receipt', 'الطلبات', '#E3F6F4') + quick('qm', 'fork', 'المنيو', '#FBF3D9') + quick('qc', 'grid', 'الأقسام', '#E8EEF4') + quick('qs', 'people', 'الموظفين', '#FDEEE6') + '</div>' +
      // بيانات المحل
      '<div class="card" style="padding:16px 18px 6px">' + head('shop', 'بيانات المحل') +
        '<div class="mt">' + kv('اسم المحل', esc(s.name), 'nmE') + kv('النوع', esc(A.TYPES[s.type] || 'محل')) + kv('تقييم الزبائن', rate) + kv('رقم المحل', s.phone ? '<span class="num">' + esc(A.showPhone(s.phone)) + '</span>' : '—') +
        kv('المكان', s.lat ? '<span style="color:#0A7874">تحدّد ✓</span>' : '<span style="color:#C2410C">ما تحدّد</span>', 'locE') +
        '<div class="row between" style="min-height:58px;gap:10px"><span><b>يستقبل طلبات</b><br><span class="tiny muted">' + (s.is_open ? 'المحل مفتوح للزبائن هسه' : 'الزبائن يشوفوه مسدود') + '</span></span>' + sw('op2', s.is_open) + '</div></div></div>' +
      // الإشعارات والرنة
      A.alertsCard('حتى ترن الطلبات حتى لو التطبيق مسدود') +
      // الدوام
      '<div class="card">' + head('clock', 'الدوام') +
        '<div class="row mt" style="gap:8px"><button type="button" class="chip' + (!two ? ' on' : '') + '" data-two="0">دوام واحد</button><button type="button" class="chip' + (two ? ' on' : '') + '" data-two="1">دوامين — استراحة ظهر</button></div>' +
        '<p class="lbl" id="l1" style="margin:12px 0 0">' + (two ? I('sun', 15, '#8A6A10') + ' دوام الصبح' : '') + '</p><div class="row" style="gap:8px">' + tf('ot', 'يفتح', s.open_time || '10:00') + tf('ct', 'يسكّر', s.close_time || '23:00') + '</div>' +
        '<div id="sh2" style="' + (two ? '' : 'display:none') + '"><p class="lbl" style="margin:10px 0 0">' + I('moon', 15, '#0F2A44') + ' دوام العصر</p><div class="row" style="gap:8px">' + tf('ot2', 'يرجع يفتح', s.open2 || '16:00') + tf('ct2', 'يسكّر', s.close2 || '23:00') + '</div></div>' +
        '<p class="lbl" style="margin:12px 0 6px">أيام الدوام — دوس اليوم حتى تشغّله أو تطفيه</p><div class="row between">' + DAYS.map(([t, d]) => '<button class="dy" data-d="' + d + '" style="width:38px;height:38px;border-radius:50%;border:0;font-weight:700;' + ((s.open_days || []).includes(d) ? 'background:#0F2A44;color:#fff' : 'background:#F4F1EA;color:#7D8E9E') + '">' + t + '</button>').join('') + '</div>' +
        '<div class="row mt" style="gap:10px;border-top:1px solid #ECE6DA;padding-top:12px"><span class="grow"><b>وقت التجهيز</b><br><span class="tiny muted">الزبون يشوفه قبل ما يطلب</span></span><button class="icon-btn" id="pm" aria-label="نقّص">' + I('minus', 18, '#0F2A44', 2.6) + '</button><span style="min-width:48px;text-align:center"><b class="t num" id="pv" style="font-size:24px">' + s.prep_minutes + '</b><br><span class="tiny muted">دقيقة</span></span><button class="icon-btn" id="pp" aria-label="زيد">' + I('plus', 18, '#0F2A44', 2.6) + '</button></div>' +
        '<button class="btn mt" id="sv">احفظ الدوام</button>' +
        '<p class="tiny muted" style="margin:8px 0 0">برّا هالأوقات المحل يطلع «مسدود» للزبون وحده. ومفتاح «يستقبل طلبات» فوك يسدّه بأي وقت.</p></div>' +
      // الطلب المسبق
      '<div class="card">' + head('doc', 'الطلب المسبق', 'الزبون يطلب منك لوقت ثاني — شغّل اللي يناسبك') +
        '<div class="row mt" style="gap:12px;background:#F4F1EA;border-radius:18px;padding:12px"><span style="display:flex">' + I('moon', 24, '#0F2A44') + '</span><span class="grow"><b>يطلب والمحل مسدود</b><br><span class="tiny muted">' + preTxt() + '</span></span>' + sw('pc', s.pre_closed !== false) + '</div>' +
        '<div class="row mt" style="gap:12px;background:#F4F1EA;border-radius:18px;padding:12px"><span style="display:flex">' + I('cal', 24, '#8A6A10') + '</span><span class="grow"><b>حجز بيوم وساعة</b><br><span class="tiny muted">يختار الوقت من دوامك، لحد يومين</span></span>' + sw('ps', s.pre_sched !== false) + '</div>' +
        '<p class="tiny muted" style="margin:10px 0 0">الطلب المحجوز يرنّلك قبل وقته بـ (وقت التجهيز + 15 دقيقة).</p></div>' +
      // المكان على الخريطة
      '<div class="card">' + head('map', 'مكان المحل على الخريطة') +
        (s.lat ? '' : '<div class="row mt" style="gap:8px;background:#FDEEE6;border-radius:14px;padding:10px 12px;color:#C2410C">' + I('info', 18, '#C2410C') + '<span class="small" style="font-weight:600">ما حددت مكان محلك — السائق راح يتأخر يلگاك</span></div>') +
        '<div id="mp" class="mt" style="height:170px;border-radius:18px;overflow:hidden;background:#E3F6F4;display:flex;align-items:center;justify-content:center">' + I('shop', 30, '#0A7874') + '</div>' +
        '<button class="btn mt" id="locB">' + I('pin', 18, '#fff') + (s.lat ? 'غيّر مكان المحل' : 'حدّد مكان محلك') + '</button></div>' +
      // الصور
      '<div class="card">' + head('cam', 'صور المحل', 'تنحفظ وحدها من تختارها') +
        '<div class="row mt" style="gap:12px;align-items:stretch">' + pic('lgP', '96px', 96, s.logo_url, 'shop', 'الشعار', '') + '<span class="grow col" style="justify-content:center"><b>الشعار</b><span class="small muted">يطلع للزبائن بقائمة المحلات</span></span></div>' +
        '<div class="mt">' + pic('cvP', '100%', 130, s.cover_url, 'cam', 'صورة الغلاف', 'تطلع فوك صفحة محلك — غير عن الشعار') + '</div></div>' +
      // اطلب لنفسك
      '<button type="button" id="cust" class="row" style="width:100%;border:0;border-radius:22px;padding:16px;gap:14px;text-align:right;background:#0F2A44;color:#fff;box-shadow:var(--shadow)"><span style="width:48px;height:48px;border-radius:16px;background:#1BB5B0;display:flex;align-items:center;justify-content:center;flex:none">' + I('bag', 24, '#0F2A44') + '</span><span class="grow"><b style="font-size:17px">' + (PM.owner ? 'اطلب لنفسك' : 'رجوع للتطبيق') + '</b><br><span class="small" style="color:#B9CCDB">' + (PM.owner ? 'نفس حسابك يطلب أكل من أي محل' : 'تطلب كزبون بنفس حسابك') + '</span></span>' + I('chev', 20, '#B9CCDB', 2.4) + '</button>' +
      // الباقي
      '<div class="card" style="padding:4px 18px">' +
        rowBtn('lg', 'doc', 'سجل التعديلات', 'منو غيّر سعر أو خلّص أكلة، وشوكت') +
        ((S.shopList || []).length > 1 ? rowBtn('sw', 'grid', 'بدّل المحل', (S.shopList || []).length + ' محلات') : '') +
        A.supportRow('sup') + A.passRow('pwr') +
        '<button class="list-row" id="out" style="width:100%;border:0;background:none;text-align:right;color:#C2410C"><span class="ico" style="background:#FDEEE6">' + I('out', 20, '#C2410C') + '</span><span class="grow"><b>اطلع من الحساب</b></span></button>' + A.deleteRow('dlr') + '</div>' +
      '<p class="tiny muted" style="text-align:center;margin:4px 0 10px">فرات · نسخة <span class="num">' + esc(window.FOURAT.VERSION || '') + '</span></p></div>', 'shop');
    // الأرقام: طلبات ومبيعات اليوم + عدد الأكلات
    (async () => {
      try {
        const [os, mn] = await Promise.all([A.api.shopOrders(s.id, 1).catch(() => []), A.api.menu(s.id).catch(() => null)]);
        const day = new Date(); day.setHours(0, 0, 0, 0);
        const today = (os || []).filter(o => new Date(o.created_at) >= day && !['cancelled', 'rejected'].includes(o.status));
        const set = (id, v) => { const e = A.$('#' + id, root); if (e) e.textContent = v };
        set('st1', today.length); set('st2', today.reduce((a, o) => a + (o.items_total || 0), 0) >= 1000 ? fmt(Math.round(today.reduce((a, o) => a + (o.items_total || 0), 0) / 1000)) + 'k' : fmt(today.reduce((a, o) => a + (o.items_total || 0), 0)));
        set('st3', mn && mn.prods ? mn.prods.length : '—');
      } catch (e) { }
    })();
    // الخريطة الصغيرة
    if (s.lat) A.makeMap(A.$('#mp', root), s.lat, s.lng, 16).then(m => { try { m.dragging.disable(); m.touchZoom.disable(); m.scrollWheelZoom.disable(); m.doubleClickZoom.disable(); window.L.marker([s.lat, s.lng]).addTo(m) } catch (e) { } }).catch(() => { });
    let prep = s.prep_minutes, days = (s.open_days || []).slice();
    const flip = async (id, key) => { const b = A.$('#' + id, root); const v = !b.classList.contains('on'); b.classList.toggle('on', v); try { S.shop = await A.api.updateShop(s.id, { [key]: v }); Object.assign(s, S.shop); A.toast(v ? 'تشغّل ✓' : 'انطفى') } catch (e) { b.classList.toggle('on', !v); A.fail(e) } };
    A.$('#pc', root).onclick = () => flip('pc', 'pre_closed');
    A.$('#ps', root).onclick = () => flip('ps', 'pre_sched');
    A.$('#op2', root).onclick = async () => { try { S.shop = await A.api.updateShop(s.id, { is_open: !s.is_open }); A.render() } catch (e) { A.fail(e) } };
    A.$('#qo', root).onclick = () => A.go('/s/orders');
    A.$('#qm', root).onclick = () => A.go('/s/menu');
    A.$('#qc', root).onclick = () => { S._openCats = true; A.go('/s/menu') };
    A.$('#qs', root).onclick = () => A.go('/s/staff');
    A.$('#nmE', root).onclick = () => A.sheet('<h2 class="t t2">اسم المحل</h2><label class="field mt"><input id="nm" maxlength="60" value="' + esc(s.name) + '"></label><button class="btn mt" id="sv2">احفظ</button>', (el, close) => {
      A.$('#sv2', el).onclick = async () => { const n = A.$('#nm', el).value.trim(); if (n.length < 2) return A.toast('اكتب اسم المحل', true); try { S.shop = await A.api.updateShop(s.id, { name: n }); close(); A.render() } catch (e) { A.fail(e) } };
    });
    const pickLoc = async () => { const p = await A.pickLocation(s.lat, s.lng, 'حط الدبوس على باب المحل'); if (!p) return; try { await A.api.shopSetLocation(s.id, p[0], p[1]); S.shop = Object.assign({}, s, { lat: p[0], lng: p[1] }); A.toast('انحفظ المكان ✓'); A.render() } catch (e) { A.fail(e) } };
    A.$('#locE', root).onclick = pickLoc; A.$('#locB', root).onclick = pickLoc;
    const upPic = (id, key, max) => A.$('#' + id, root).onclick = async () => { try { const u = await A.uploadPhoto('pics', { max }); if (!u) return; S.shop = await A.api.updateShop(s.id, { [key]: u }); A.toast('انحفظت ✓'); A.render() } catch (e) { A.fail(e) } };
    upPic('lgP', 'logo_url', 600); upPic('cvP', 'cover_url', 1400);
    A.$$('[data-two]', root).forEach(b => b.onclick = () => { two = b.dataset.two === '1'; A.$$('[data-two]', root).forEach(x => x.classList.toggle('on', x === b)); A.$('#sh2', root).style.display = two ? '' : 'none'; A.$('#l1', root).innerHTML = two ? I('sun', 15, '#8A6A10') + ' دوام الصبح' : '' });
    A.$('#pm', root).onclick = () => { prep = Math.max(5, prep - 5); A.$('#pv', root).textContent = prep };
    A.$('#pp', root).onclick = () => { prep = Math.min(120, prep + 5); A.$('#pv', root).textContent = prep };
    A.$$('.dy', root).forEach(b => b.onclick = () => { const d = Number(b.dataset.d); days = days.includes(d) ? days.filter(x => x !== d) : days.concat(d); b.style.background = days.includes(d) ? '#0F2A44' : '#F4F1EA'; b.style.color = days.includes(d) ? '#fff' : '#7D8E9E' });
    A.$('#sv', root).onclick = async () => {
      const v = id => A.$(id, root).value, o1 = v('#ot'), c1 = v('#ct'), o2 = v('#ot2'), c2 = v('#ct2');
      if (!o1 || !c1) return A.toast('اكتب وقت الفتح والتسكير', true);
      if (two) {
        if (!o2 || !c2) return A.toast('اكتب دوام العصر', true);
        const m = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
        if (m(c1) <= m(o1)) return A.toast('وقت السد لازم يصير بعد وقت الفتح', true);
        if (m(o2) < m(c1)) return A.toast('دوام العصر لازم يبدي بعد ما يخلص الصبح', true);
      }
      if (!days.length) return A.toast('اختار يوم واحد على الأقل', true);
      try { S.shop = await A.api.updateShop(s.id, { prep_minutes: prep, open_time: o1, close_time: c1, open2: two ? o2 : null, close2: two ? c2 : null, open_days: days }); A.toast('انحفظ الدوام ✓') } catch (e) { A.fail(e) }
    };
    A.$('#lg', root).onclick = () => A.go('/s/log');
    A.bindAlertsCard(root, 'shop');
    bindTail(root);
  });
  function bindTail(root) {
    A.bindSupportRow(root, 'sup', 'shop'); A.bindPassRow(root, 'pwr'); A.bindDeleteRow(root, 'dlr');
    A.push.bind(root, 'pe', 'shop');
    const sw = A.$('#sw', root);
    if (sw) sw.onclick = () => A.sheet('<h2 class="t t2">بدّل المحل</h2><div class="col mt" style="gap:8px">' + S.shopList.map(x => '<button class="card row" data-sh="' + x.id + '" style="border:0;text-align:right;gap:12px;' + (x.id === S.shop.id ? 'box-shadow:inset 0 0 0 2px #1BB5B0' : '') + '">' + A.logoBox(x, 44, 12) + '<span class="grow"><b>' + esc(x.name) + '</b><br><span class="tiny muted">' + (x.owner ? 'محلك' : x.manager ? 'مدير' : 'موظف') + '</span></span></button>').join('') + '</div>', (el, close) => {
      A.$$('[data-sh]', el).forEach(b => b.onclick = async () => { close(); A.stopShopWatch(); A.store.set('shopId', b.dataset.sh); S.shop = S.shopPerm = null; await loadShop(); A.go(FIRST(), true) });
    });
    A.$('#cust', root).onclick = () => { A.stopShopWatch(); A.setRole('customer'); A.afterLogin() };
    A.$('#out', root).onclick = () => { A.stopShopWatch(); A.logout() };
  }
})();
