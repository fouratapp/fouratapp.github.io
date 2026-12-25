// فرات — السائق
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  let offOff = null, pollT = null, pingT = null, ringOn = null, myPos = null;
  const skip = new Set(JSON.parse(sessionStorage.getItem('fourat.skip') || '[]'));
  const skipIt = id => { skip.add(id); sessionStorage.setItem('fourat.skip', JSON.stringify(Array.from(skip).slice(-200))) };
  const LIVE = ['accepted', 'ready', 'picked'];

  async function ensureDriver() {
    if (S.role !== 'driver') A.setRole('driver');
    S.driver = await A.api.myDriver();
    if (!S.driver) { A.go('/join-driver', true); return null }
    if (S.driver.status !== 'active') { A.go('/pending', true); return null }
    if (S.driver.online) startWatch(); else stopWatch();
    watchMine(); A.push.refresh('driver');
    return S.driver;
  }
  A.ensureDriver = ensureDriver;
  // الإدارة عطتك طلب (أو نقلته منك)
  const mine = new Set();
  let mineOff = null;
  function watchMine() {
    if (mineOff || !S.driver) return;
    activeTrip().then(t => { if (t) mine.add(t.id) }).catch(() => { });
    mineOff = A.api.watch('orders', 'driver_id=eq.' + S.driver.id, async p => {
      const n = p.new || {};
      if (S.role !== 'driver' || n.driver_id !== S.driver.id || !['accepted', 'ready'].includes(n.status) || mine.has(n.id)) return;
      mine.add(n.id);
      if (location.hash.indexOf('/d/trip/' + n.id) >= 0) return;
      let o = n; try { o = (await A.api.orderById(n.id)) || n } catch (e) { }
      A.Ring.start();
      const ov = A.overlay('<div style="min-height:100%;background:#0F2A44;color:#fff;padding:28px 22px calc(28px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:16px;justify-content:center;text-align:center">' +
        '<span class="pill" style="align-self:center;height:36px;background:#C9A227;color:#0F2A44">' + I('lock', 15, '#0F2A44') + ' الإدارة عطتك هذا الطلب</span>' +
        '<p class="small" style="margin:0;color:#B9CCDB">أجرتك</p><p class="t num" style="font-size:72px;line-height:1;color:#1BB5B0;margin:0">' + fmt(o.delivery_fee || 0) + '</p>' +
        '<p class="t t2" style="margin:0">' + esc(o.shops && o.shops.name || '') + ' <span class="num">#' + (o.number || '') + '</span></p><p class="small" style="margin:0;color:#B9CCDB">وصّل لـ ' + esc(o.addr_label || 'بيت الزبون') + '</p>' +
        '<button class="btn tq" id="go" style="margin-top:18px">افتح المشوار</button></div>');
      A.$('#go', ov).onclick = () => { A.Ring.stop(); ov.remove(); A.go('/d/trip/' + n.id) };
    });
  }
  A.stopDriverMine = () => { if (mineOff) mineOff(); mineOff = null };
  async function activeTrip() { const l = await A.api.driverOrders(); return l.find(o => LIVE.includes(o.status)) || null }

  // ───────── المشاوير توصل ─────────
  function startWatch() {
    if (offOff) return;
    offOff = A.api.watch('order_offers', null, p => { if (p.eventType !== 'DELETE' && p.new && p.new.order_id) consider(p.new); if (A.drvRefresh) A.drvRefresh() });
    const poll = async () => { try { const l = await A.api.offers(); const f = l.find(x => !skip.has(x.order_id)); if (f) consider(f); if (A.drvRefresh) A.drvRefresh() } catch (e) { } };
    poll(); pollT = setInterval(poll, 6000);
    const ping = async () => { try { myPos = await A.myLocation(); await A.api.ping(myPos[0], myPos[1]) } catch (e) { } };
    ping(); pingT = setInterval(ping, 60000);
  }
  function stopWatch() { if (offOff) offOff(); offOff = null; clearInterval(pollT); clearInterval(pingT) }
  A.stopDriverWatch = stopWatch;
  async function consider(f) {
    if (ringOn || skip.has(f.order_id) || S.role !== 'driver') return;
    if (/^#\/d\/trip/.test(location.hash)) return;
    try { if (await activeTrip()) return } catch (e) { return }
    showRing(f);
  }

  function showRing(f) {
    ringOn = f.order_id; A.Ring.start();
    const turn = A.offerTurn(f, S.driver && S.driver.id);
    const total = turn ? Math.max(1, Math.min(20, Math.ceil((turn.end - Date.now()) / 1000))) : 25;
    let left = total;
    const dShop = myPos && f.shop_lat ? A.distM(myPos[0], myPos[1], f.shop_lat, f.shop_lng) : null;
    const dCust = f.shop_lat ? A.distM(f.shop_lat, f.shop_lng, f.addr_lat, f.addr_lng) : null;
    const readyIn = f.ready_by ? Math.max(0, Math.round((new Date(f.ready_by).getTime() - Date.now()) / 6e4)) : null;
    const C = 2 * Math.PI * 30;
    const ov = A.overlay(
      '<div style="min-height:100%;background:#0F2A44;color:#fff;padding:16px 20px calc(24px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:16px;position:relative;overflow:hidden">' +
      '<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:.12" aria-hidden="true"><g stroke="#1BB5B0" stroke-width="2" fill="none"><path d="M-10 200C80 180 140 260 230 240S360 190 400 210"/><path d="M60 0L120 844M300 0L250 844M0 520H390M0 690H390"/></g></svg>' +
      '<div class="row between" style="position:relative"><button class="icon-btn glass" id="mu" aria-label="سكّت الرنة">' + I('mute', 22, '#fff') + '</button>' + (turn ? '<span class="pill" style="height:36px;font-size:14px;background:#C9A227;color:#0F2A44">' + I('lock', 15, '#0F2A44') + ' دورك — إلك انت بس</span>' : '<span class="pill tq" style="height:36px;font-size:14px">' + I('scooter', 16, '#0F2A44') + 'مشوار جديد</span>') + '</div>' +
      '<div class="row between" style="position:relative;align-items:flex-end"><div><p class="small" style="margin:0;color:#B9CCDB">أجرتك</p><p class="t num" style="font-size:72px;line-height:1;color:#1BB5B0;margin:0">' + fmt(f.delivery_fee) + '</p><p class="small" style="margin:4px 0 0;color:#B9CCDB">دينار · كلها إلك</p></div>' +
      '<div style="position:relative;width:74px;height:74px"><svg viewBox="0 0 70 70" width="74" height="74"><circle cx="35" cy="35" r="30" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/><circle id="rc" cx="35" cy="35" r="30" fill="none" stroke="#1BB5B0" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="0" transform="rotate(-90 35 35)" style="transition:stroke-dashoffset 1s linear"/></svg><span style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1"><b class="t num" id="sc" style="font-size:24px">' + total + '</b><span class="tiny" style="color:#B9CCDB">ثانية</span></span></div></div>' +
      '<div style="position:relative;border-radius:24px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);padding:18px">' +
      '<div class="row" style="align-items:flex-start"><span class="ico" style="background:#1BB5B0">' + I('shop', 22, '#0F2A44') + '</span><span class="grow"><span class="small" style="color:#B9CCDB">استلم من' + (dShop != null ? ' · <span class="num">' + A.km(dShop) + '</span> منك' : '') + '</span><br><b class="t" style="font-size:22px">' + esc(f.shop_name) + '</b>' + (readyIn != null ? '<br><span class="small" style="color:#B9CCDB">' + (readyIn ? 'يجهز بعد <span class="num">' + readyIn + '</span> دقايق' : 'جاهز هسه') + '</span>' : '') + '</span></div>' +
      '<div style="width:2px;height:22px;margin:4px 19px;background:repeating-linear-gradient(#1BB5B0 0 4px,transparent 4px 8px)"></div>' +
      '<div class="row" style="align-items:flex-start"><span class="ico" style="background:#fff">' + I('home', 22, '#0F2A44') + '</span><span class="grow"><span class="small" style="color:#B9CCDB">وصّل لـ' + (dCust != null ? ' · <span class="num">' + A.km(dCust) + '</span> من المحل' : '') + '</span><br><b class="t" style="font-size:22px">' + esc(f.addr_label || 'بيت الزبون') + ' · عانة</b></span></div></div>' +
      '<div style="position:relative;display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="tile" style="background:#fff;color:#0F2A44"><span class="small muted">تستلم من الزبون</span><b class="num">' + fmt(f.total) + '</b><span class="tiny muted">كاش</span></div>' +
      '<div class="tile" style="background:#fff;color:#0F2A44"><span class="small muted">الطلب</span><b><span class="num">' + f.items_count + '</span> أغراض</b></div></div>' +
      '<div style="position:relative;margin-top:auto">' + A.swipeHTML('اسحب حتى تاخذه', I('scooter', 28, '#1BB5B0', 2.2)) + '<button class="link" id="no" style="display:block;margin:10px auto 0;color:#B9CCDB">مو هسه</button></div></div>');
    A.$('.knob', ov).style.background = '#0F2A44';
    let muted = false;
    const close = () => { clearInterval(t); A.Ring.stop(); ov.remove(); ringOn = null };
    const t = setInterval(() => {
      left--; A.$('#sc', ov).textContent = Math.max(0, left);
      A.$('#rc', ov).setAttribute('stroke-dashoffset', String(C * (1 - left / total)));
      if (left <= 0) { skipIt(f.order_id); close() }
    }, 1000);
    A.$('#mu', ov).onclick = () => { muted = !muted; if (muted) A.Ring.stop(); else A.Ring.start(); A.$('#mu', ov).innerHTML = I(muted ? 'sound' : 'mute', 22, '#fff') };
    A.$('#no', ov).onclick = () => { skipIt(f.order_id); close(); if (turn) A.api.queuePass(f.order_id).catch(() => { }) };
    A.swipe(A.$('.swipe', ov), async () => {
      try { mine.add(f.order_id); await A.api.claim(f.order_id); close(); A.go('/d/trip/' + f.order_id) }
      catch (e) { skipIt(f.order_id); close(); throw e }
    });
    const un = A.api.watch('order_offers', null, p => { if (p.eventType === 'DELETE' && p.old && p.old.order_id === f.order_id && ringOn === f.order_id) { un(); close(); A.toast('سائق ثاني أخذه') } });
  }

  function hdr(title, extra) {
    const d = S.driver;
    return '<div class="hdr-navy" style="padding-bottom:' + (extra ? '24px' : '70px') + '"><svg viewBox="0 0 390 236" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:.16" aria-hidden="true"><g stroke="#1BB5B0" stroke-width="2" fill="none"><path d="M-10 80C80 60 140 130 230 110S360 60 400 80"/><path d="M40 0L100 236M320 0L250 236M0 180H390"/></g></svg>' +
      '<div class="row between" style="position:relative"><span><span class="small muted">' + title + '</span><span class="t t2" style="display:block">هلا ' + esc((d.full_name || '').split(' ')[0]) + ' <span style="font-size:18px">' + (A.LEVELS[d.level] || A.LEVELS.bronze).e + '</span></span></span>' +
      '<button id="on" class="pill" style="border:0;height:40px;padding:0 16px;font-size:15px;' + (d.online ? 'background:#1BB5B0;color:#0F2A44' : 'background:rgba(255,255,255,.12);color:#fff') + '">' + (d.online ? '● شغّال' : '○ طافي') + '</button></div>' + (extra || '') + '</div>';
  }
  A.drvHeader = (t, x) => hdr(t, x);
  A.drvBindOn = r => bindOn(r);
  function bindOn(root) {
    const b = A.$('#on', root); if (!b) return;
    b.onclick = async () => {
      const v = !S.driver.online;
      try { await A.api.setOnline(v); S.driver.online = v; if (v) { startWatch(); A.toast('شغّال، تنتظر المشاوير') } else { stopWatch(); A.toast('طفيت، ما توصلك مشاوير') } A.render() } catch (e) { if (A.boxErr && A.boxErr(e, () => b.click())) return; A.fail(e) }
    };
  }

  // ───────── الرئيسية ─────────
  A.route('/d/home', async () => {
    if (!(await ensureDriver())) return;
    A.view('<div class="spin"></div>', 'driver');
    let shb = null, shAt = 0;
    const draw = async () => {
      if (Date.now() - shAt > 12e4) { shAt = Date.now(); shb = await A.api.shiftBoard().catch(() => null) }
      const [mine, offers] = await Promise.all([A.api.driverOrders(), S.driver.online ? A.api.offers() : Promise.resolve([])]);
      // الشفت: شغّال بيه، أو القادم خلال 12 ساعة
      const myB = ((shb && shb.mine) || []).filter(b => !b.ended_at && new Date(b.ends_at).getTime() > Date.now());
      const onSh = myB.find(b => b.started_at), nextSh = !onSh && myB.find(b => new Date(b.starts_at).getTime() - Date.now() < 12 * 36e5);
      const shLine = onSh ? '<a href="#/d/shifts" class="card row mt" style="text-decoration:none;color:inherit;background:#E3F6F4;box-shadow:none;gap:10px"><span style="width:10px;height:10px;border-radius:50%;background:#1BB5B0;flex:none"></span><span class="grow"><b>انت بشفتك هسه</b><br><span class="small muted">المشاوير توصلك قبل غيرك · يخلص ' + A.hm(onSh.ends_at) + '</span></span>' + I('chev', 18, '#0A7874', 2.4) + '</a>'
        : nextSh ? '<a href="#/d/shifts" class="card row mt" style="text-decoration:none;color:inherit;background:#FBF3D9;box-shadow:none;gap:10px"><span style="display:flex">' + I('clock', 20, '#8A6A10') + '</span><span class="grow"><b>شفتك ' + esc(A.whenText(new Date(nextSh.starts_at))) + '</b><br><span class="small muted">' + (Date.now() >= new Date(nextSh.starts_at).getTime() - 15 * 6e4 ? 'دوس «بدّيت الشفت» من تكون بالمدينة' : 'لا تتأخر — التأخير ينقّص نقاطك') + '</span></span>' + I('chev', 18, '#8A6A10', 2.4) + '</a>' : '';
      const trip = mine.find(o => LIVE.includes(o.status));
      const today = mine.filter(o => o.status === 'delivered' && A.dayLabel(o.delivered_at) === 'اليوم');
      const root = A.$('#app .page');
      root.innerHTML = hdr('الطلبات', '<div class="row mt" style="position:relative;gap:10px"><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">توصيلات اليوم</span><b class="num">' + today.length + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">أجورك اليوم</span><b class="num">' + fmt(today.reduce((a, o) => a + o.delivery_fee, 0)) + '</b></div></div>') +
        '<div class="pad">' + A.push.card('pe', 'حتى يرن الموبايل بالمشاوير حتى لو التطبيق مسدود') + '<div id="bx">' + (A._bxLast || '') + '</div>' + shLine + '<div id="erof">' + (A._erofLast || '') + '</div>' +
        (trip ? '<a href="#/d/trip/' + trip.id + '" class="card row mt" style="background:#1BB5B0;text-decoration:none;color:#0F2A44;box-shadow:0 12px 26px rgba(15,42,68,.2)"><span class="ico" style="background:#0F2A44;width:52px;height:52px">' + I('scooter', 26, '#1BB5B0') + '</span><span class="grow"><b class="t t3">مشوارك الحالي</b><br><span class="small">' + esc(trip.shops && trip.shops.name || '') + ' · ' + A.STATUS[trip.status] + '</span></span>' + I('chev', 22, '#0F2A44', 2.6) + '</a>' : '') +
        (!S.driver.online ? '<div class="empty">' + I('moto', 60, '#9FB3C4', 1.6) + '<p class="t t3">انت طافي</p><p class="small">شغّل حتى توصلك المشاوير</p><button class="btn" id="on2" style="width:auto;display:inline-flex;margin-top:10px">شغّلني</button></div>'
          : '<h2 class="t t3 mt2">مشاوير متاحة</h2>' + (offers.length ? '<div class="col mt" style="gap:12px">' + offers.map(f => '<div class="card"><div class="row between"><span><b class="t t3">' + esc(f.shop_name) + '</b><br><span class="small muted">لـ ' + esc(f.addr_label || 'بيت الزبون') + (f.shop_lat ? ' · <span class="num">' + A.km(A.distM(f.shop_lat, f.shop_lng, f.addr_lat, f.addr_lng)) + '</span>' : '') + '</span></span><span style="text-align:left"><span class="small muted">أجرتك</span><br><b class="t num" style="font-size:24px;color:#0A7874">' + fmt(f.delivery_fee) + '</b></span></div>' +
            '<div class="row mt" style="gap:8px;flex-wrap:wrap"><span class="pill sand">تستلم <span class="num">' + fmt(f.total) + '</span></span><span class="pill sand"><span class="num">' + f.items_count + '</span> أغراض</span>' + (A.offerTurn(f, S.driver.id) ? '<span class="pill" style="background:#FBF3D9;color:#8A6A10">' + I('lock', 13, '#8A6A10') + ' دورك</span>' : '') + '</div>' + (trip ? '' : '<button class="btn navy mt" data-take="' + f.order_id + '">آخذه</button>') + '</div>').join('') + '</div>'
            : '<div class="empty">' + LOGO(70, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t3">ماكو مشاوير هسه</p><p class="small">من يجي مشوار، الموبايل يرن</p></div>')) + '</div>';
      bindOn(root); A.push.bind(root, 'pe', 'driver');
      if (A.drvBoxCard) A.drvBoxCard(A.$('#bx', root)).then(() => { const x = A.$('#bx', root); if (x) A._bxLast = x.innerHTML });
      if (A.drvErrands) A.drvErrands(A.$('#erof', root), S.driver.online && !trip).then(() => { const x = A.$('#erof', root); if (x) A._erofLast = x.innerHTML });
      const on2 = A.$('#on2', root); if (on2) on2.onclick = () => A.$('#on', root).click();
      A.$$('[data-take]', root).forEach(b => b.onclick = async () => { b.disabled = true; mine.add(b.dataset.take); try { await A.api.claim(b.dataset.take); A.go('/d/trip/' + b.dataset.take) } catch (e) { A.fail(e); draw() } });
    };
    A.drvRefresh = () => { if ((location.hash || '').startsWith('#/d/home')) draw().catch(() => { }) };
    await draw();
    const t = setInterval(() => draw().catch(() => { }), 30000); A.onLeave(() => clearInterval(t));
  });

  // ───────── المشوار ─────────
  A.route('/d/trip/:id', async ({ id }) => {
    if (!(await ensureDriver())) return;
    A.view('<div class="spin"></div>', false);
    let o = await A.api.orderById(id);
    if (!o || o.driver_id !== S.driver.id) { A.toast('المشوار مو إلك', true); return A.go('/d/home', true) }
    let map = null;
    const nav = (lat, lng) => 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
    const moved = setInterval(async () => { try { const n = await A.api.orderById(id); if (!n || n.driver_id !== S.driver.id) { clearInterval(moved); A.toast('الإدارة نقلت هذا الطلب لسائق ثاني', true); A.go('/d/home', true) } } catch (e) { } }, 20000);
    A.onLeave(() => clearInterval(moved));
    const draw = async () => {
      const sh = o.shops || {};
      const picked = o.status === 'picked', done = o.status === 'delivered';
      if (done) { A.toast('وصّلت الطلب، عاشت إيدك'); return A.go('/d/home', true) }
      const step = (n, on, ok, title, sub, phone, lat, lng) => '<div class="card" style="' + (on ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : 'opacity:' + (ok ? '.6' : '1')) + '"><div class="row"><span style="flex:none;width:34px;height:34px;border-radius:50%;background:' + (ok ? '#0A7874' : on ? '#1BB5B0' : '#ECE6DA') + ';display:flex;align-items:center;justify-content:center;font-weight:800">' + (ok ? I('check', 18, '#fff', 3) : n) + '</span>' +
        '<span class="grow"><b>' + title + '</b><br><span class="small muted">' + sub + '</span></span>' +
        (on && phone ? '<a class="icon-btn" href="tel:' + esc(A.showPhone(phone)) + '" aria-label="اتصل">' + I('phone', 20, '#0A7874') + '</a>' : '') +
        (on && lat ? '<a class="icon-btn" style="background:#0F2A44" href="' + nav(lat, lng) + '" target="_blank" rel="noopener" aria-label="الطريق">' + I('map', 20, '#fff') + '</a>' : '') + '</div></div>';
      A.$('#app').innerHTML = '<div class="page nonav">' +
        '<div style="position:relative;height:300px"><div class="map" id="tm" style="position:absolute;inset:0"></div><button class="icon-btn white" id="bk" style="position:absolute;top:14px;right:14px;z-index:500" aria-label="رجوع">' + I('back', 20) + '</button>' +
        '<span class="pill navy" style="position:absolute;top:18px;left:14px;z-index:500;height:36px">طلب <span class="num">' + o.number + '</span> · ' + A.STATUS[o.status] + '</span></div>' +
        '<div class="pad col" style="gap:12px;margin-top:-24px;position:relative;z-index:10">' +
        step(1, !picked, picked, 'استلم من ' + esc(sh.name || 'المحل'), o.status === 'accepted' ? 'بعده يتجهّز' : o.status === 'ready' ? 'جاهز، تگدر تستلمه' : 'استلمته', sh.phone, sh.lat, sh.lng) +
        step(2, picked, false, 'وصّل لـ ' + esc(o.customer_name || 'الزبون'), esc(o.addr_landmark || o.addr_label || ''), o.customer_phone, o.addr_lat, o.addr_lng) +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="tile" style="background:#0F2A44;color:#fff"><span class="small" style="color:#B9CCDB">استلم من الزبون (كاش)</span><b class="num">' + fmt(o.total) + '</b></div><div class="tile" style="background:#1BB5B0"><span class="small">أجرتك</span><b class="num">' + fmt(o.delivery_fee) + '</b></div></div>' +
        (o.discount ? '<div class="card row" style="background:#FBF3D9;box-shadow:none;gap:10px"><span style="display:flex">' + I('ticket', 20, '#8A6A10') + '</span><span class="grow small"><b>بيه خصم ' + money(o.discount) + '</b><br>الزبون يدفع <span class="num">' + fmt(o.total) + '</span> بس · سلّم المحل <span class="num">' + fmt(o.shop_cash != null ? o.shop_cash : o.items_total) + '</span>' + (o.discount - (o.disc_shop || 0) > 0 ? ' · الفرق تتحمله فرات وينحسب بحسابك' : '') + '</span></div>' : '') +
        '<div class="card"><p class="lbl">الأغراض</p>' + A.liveItems(o).map(i => '<div class="row" style="padding:3px 0"><span class="num" style="flex:none;width:26px;height:26px;border-radius:8px;background:#F4F1EA;display:flex;align-items:center;justify-content:center;font-weight:800">' + i.qty + '</span>' + A.itemName(i) + '</div>').join('') + (o.note ? '<p class="small muted" style="margin:6px 0 0">ملاحظة: ' + esc(o.note) + '</p>' : '') + '</div>' +
        (picked ? '<button class="btn" id="dv" style="height:64px">' + I('cam', 22, '#fff') + 'وصلت — صوّر الطلب وسلّمه</button><p class="tiny muted" style="text-align:center;margin:0">صوّر الطلب عند الباب بس، بدون أشخاص</p>'
          : '<button class="btn navy" id="pk" style="height:64px">' + I('bag', 22, '#1BB5B0') + 'استلمت الطلب من المحل</button>') + '</div></div>';
      const root = A.$('#app');
      A.$('#bk', root).onclick = () => A.go('/d/home');
      const pk = A.$('#pk', root); if (pk) pk.onclick = async () => {
        if (o.status === 'accepted' && !(await A.ask('المحل بعده ما گال جاهز', 'استلمته فعلاً؟', 'إي، استلمته'))) return;
        pk.disabled = true; try { o = Object.assign(o, await A.api.pickup(o.id)); draw() } catch (e) { A.fail(e); pk.disabled = false }
      };
      const dv = A.$('#dv', root); if (dv) dv.onclick = async () => {
        try { const ph = await A.uploadPhoto('proof', { camera: true, max: 1000, q: 0.75 }); if (!ph) return; dv.disabled = true; o = Object.assign(o, await A.api.deliver(o.id, ph)); draw() } catch (e) { A.fail(e); dv.disabled = false }
      };
      try {
        map = await A.makeMap(A.$('#tm', root), o.addr_lat, o.addr_lng, 14);
        const L = window.L, pts = [];
        if (sh.lat) { L.circleMarker([sh.lat, sh.lng], { radius: 11, color: '#fff', weight: 3, fillColor: '#1BB5B0', fillOpacity: 1 }).addTo(map).bindTooltip(esc(sh.name || 'المحل'), { permanent: true, direction: 'top' }); pts.push([sh.lat, sh.lng]) }
        L.circleMarker([o.addr_lat, o.addr_lng], { radius: 11, color: '#fff', weight: 3, fillColor: '#0F2A44', fillOpacity: 1 }).addTo(map).bindTooltip('الزبون', { permanent: true, direction: 'top' }); pts.push([o.addr_lat, o.addr_lng]);
        if (myPos) { L.circleMarker(myPos, { radius: 8, color: '#fff', weight: 3, fillColor: '#C2410C', fillOpacity: 1 }).addTo(map); pts.push(myPos) }
        if (pts.length > 1) { L.polyline(pts.slice(0, 2), { color: '#0A7874', weight: 4, dashArray: '8 8' }).addTo(map); map.fitBounds(pts, { padding: [50, 50] }) }
      } catch (e) { }
    };
    await draw();
    A.myLocation().then(p => { myPos = p; A.api.ping(p[0], p[1]).catch(() => { }) }).catch(() => { });
    const un = A.api.watch('orders', 'id=eq.' + id, async p => {
      const prev = o.status, pc = o.changed_at;
      if (p.new && p.new.changed_at && p.new.changed_at !== pc) {
        try { const n = await A.api.orderById(id); if (n) o = Object.assign(o, n) } catch (e) { o = Object.assign(o, p.new) }
        A.toast('المحل عدّل الطلب — المبلغ صار ' + A.fmt(o.total)); try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { }
        return draw();
      }
      o = Object.assign(o, p.new); if (prev !== o.status) draw();
    });
    A.onLeave(un);
  });

  // ───────── أرباحي ─────────
  A.route('/d/money', async () => {
    if (!(await ensureDriver())) return;
    A.view('<div class="spin"></div>', 'driver');
    const [ordAll, errAll] = await Promise.all([A.api.driverOrders(), A.api.driverErrands().catch(() => [])]);
    // «اطلب أي شي» تنحسب ويّا الطلبات: الأجرة إله، ورسوم الخدمة عليه، وما بيها فلوس للمحل
    const all = ordAll.filter(o => o.status === 'delivered').concat(errAll.filter(e => e.status === 'delivered').map(e => Object.assign({}, e, { errand: true, items_total: 0, shop_cash: 0, shop_cash_paid: true, app_cash: e.service_fee, shops: { name: e.kind === 'buy' ? 'اطلب أي شي' : 'وصّل غرض' } }))).sort((a, b) => String(b.delivered_at).localeCompare(String(a.delivered_at)));
    let range = 'week';
    const draw = () => {
      const now = new Date(), start = range === 'day' ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : range === 'week' ? new Date(Date.now() - 7 * 864e5) : new Date(now.getFullYear(), now.getMonth(), 1);
      const rows = all.filter(o => new Date(o.delivered_at) >= start);
      const today = all.filter(o => A.dayLabel(o.delivered_at) === 'اليوم');
      const pocket = all.filter(o => !o.shop_cash_paid).reduce((a, o) => a + (o.shop_cash != null ? o.shop_cash : o.items_total), 0);
      const owe = all.filter(o => !o.service_settled).reduce((a, o) => a + (o.app_cash != null ? o.app_cash : o.service_fee), 0);
      const root = A.$('#app .page');
      root.innerHTML = hdr('أرباحي', '<div style="position:relative;margin-top:18px"><span class="small muted">أجورك ' + ({ day: 'اليوم', week: 'هذا الأسبوع', month: 'هذا الشهر' })[range] + '</span><p class="t" style="font-size:40px;margin:2px 0 0">' + money(rows.reduce((a, o) => a + o.delivery_fee, 0)) + '</p><p class="small" style="margin:0;color:#1BB5B0">والإكراميات كلها إلك</p>' +
        '<div class="row mt" style="gap:8px">' + [['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر']].map(([k, t]) => '<button class="chip" data-r="' + k + '" style="' + (range === k ? 'background:#1BB5B0;color:#0F2A44;box-shadow:none' : 'background:rgba(255,255,255,.1);color:#fff;box-shadow:none') + '">' + t + '</button>').join('') + '</div></div>') +
        '<div class="pad">' + (A.invLink ? A.invLink('/d/invoices') : '') + '<div class="card mt"><div class="row between"><b>وصّلت اليوم</b><b class="t num" style="font-size:24px">' + today.length + ' <span class="small muted">طلب</span></b></div><div class="row wrap mt" style="gap:6px">' + (today.length ? today.map(() => '<span style="width:22px;height:22px;border-radius:8px;background:#1BB5B0"></span>').join('') : '<span class="small muted">بعد ما وصّلت شي اليوم</span>') + '</div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px" class="mt"><div class="tile" style="background:#F4F1EA"><span class="small muted">بجيبك للمحلات</span><b class="num">' + fmt(pocket) + '</b><span class="tiny muted">سلّمها للمحل</span></div>' +
        '<div class="tile" style="background:#0F2A44;color:#fff"><span class="small" style="color:#B9CCDB">' + (owe < 0 ? 'إلك عند فرات' : 'عليك لفرات') + '</span><b class="num">' + fmt(Math.abs(owe)) + '</b><span class="tiny" style="color:#B9CCDB">' + (owe < 0 ? 'خصومات الكوبونات' : 'رسوم الخدمة') + '</span></div></div>' + (A.payCard ? A.payCard() : '') +
        '<h2 class="t t3 mt2">آخر توصيلاتك</h2><div class="card mt" style="padding:4px 16px">' + (rows.slice(0, 40).map(o => '<div class="row between" style="padding:10px 0;border-bottom:1px solid #ECE6DA"><span>' + esc(o.shops && o.shops.name || '') + '<br><span class="tiny muted">' + A.dayLabel(o.delivered_at) + ' ' + A.hm(o.delivered_at) + '</span></span><b style="color:#0A7874">+<span class="num">' + fmt(o.delivery_fee) + '</span></b></div>').join('') || '<p class="small muted">ماكو توصيلات بهاي الفترة</p>') + '</div></div>';
      bindOn(root);
      A.$$('[data-r]', root).forEach(b => b.onclick = () => { range = b.dataset.r; draw() });
    };
    draw();
  });

  // ───────── المستوى ─────────
  function levelCard(k) {
    const v = A.LEVELS[k.level] || A.LEVELS.bronze;
    const next = k.level === 'gold' ? 'انت بأعلى مستوى — الطلب يوصلك قبل غيرك'
      : k.level === 'silver' ? 'حتى تصير ذهبي: <span class="num">10</span> توصيلات بالشهر، وتكمّل طلباتك، وتقييمك <span class="num">4.5</span> أو أكثر'
      : 'حتى تصير فضي: <span class="num">3</span> توصيلات بالشهر، وتقييمك <span class="num">4</span> أو أكثر';
    const tile = (val, t) => '<div style="flex:1;text-align:center;background:#fff;border-radius:16px;padding:10px 4px"><b class="t num" style="font-size:22px">' + val + '</b><br><span class="tiny muted">' + t + '</span></div>';
    return '<div class="card" style="background:' + v.bg + ';box-shadow:none"><div class="row"><span style="font-size:32px;line-height:1">' + v.e + '</span><span class="grow"><span class="small muted">مستواك</span><br><b class="t t2" style="color:' + v.c + '">' + v.t + '</b></span></div>' +
      '<div class="row mt" style="gap:8px">' + tile(k.ratings ? String(k.rating) : '—', 'تقييمك' + (k.ratings ? ' (<span class="num">' + k.ratings + '</span>)' : '')) + tile(k.deliveries30, 'توصيلة بالشهر') + tile(k.completion + '%', 'كمّلتها') + '</div>' +
      '<p class="small mt" style="margin-bottom:0">' + next + '</p><p class="tiny muted" style="margin:4px 0 0">الطلب الجديد يروح أول للذهبي، بعدين الفضي، بعدين البرونزي</p></div>';
  }

  // ───────── حسابي ─────────
  A.route('/d/account', async () => {
    if (!(await ensureDriver())) return;
    const d = S.driver, p = S.profile || {};
    const all = (await A.api.driverOrders()).filter(o => o.status === 'delivered');
    const month = all.filter(o => new Date(o.delivered_at).getMonth() === new Date().getMonth());
    const days = new Set(month.map(o => new Date(o.delivered_at).toDateString())).size;
    const kv = (k, v) => '<div class="row between" style="min-height:50px;border-bottom:1px solid #ECE6DA;gap:10px"><span class="muted">' + k + '</span><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + v + '</b></div>';
    const mail = S.user && S.user.email && !/@users\.fourat\.app$/.test(S.user.email) ? S.user.email : '';
    const root = A.view('<div class="hdr-navy" style="padding-bottom:84px"><div class="row" style="position:relative;gap:14px"><span class="photo" style="width:72px;height:72px;border-radius:50%;border:3px solid #fff;flex:none;' + (d.photo_url ? 'background-image:url(\'' + esc(d.photo_url) + '\')' : 'background:#1BB5B0') + '">' + (d.photo_url ? '' : '<span class="t t1" style="color:#0F2A44">' + esc((d.full_name || 'س')[0]) + '</span>') + '</span>' +
      '<span class="grow"><span class="t t2" style="display:block">' + esc(d.full_name) + '</span><span class="num muted">' + esc(A.showPhone(p.phone)) + '</span></span><span class="pill" style="background:rgba(255,255,255,.12);color:#fff;height:34px">' + I(d.vehicle === 'car' ? 'car' : 'moto', 18, '#1BB5B0') + (d.vehicle === 'car' ? 'سيارة' : 'ماطور') + '</span></div></div>' +
      '<div class="pad col" style="gap:14px;margin-top:-62px;position:relative">' +
      '<div class="row" style="height:100px;border-radius:26px;background:' + (d.online ? '#1BB5B0' : '#F4F1EA') + ';padding:0 20px;box-shadow:0 12px 26px rgba(15,42,68,.2)"><span class="grow"><span class="t t2" style="display:block">' + (d.online ? 'شغّال' : 'طافي') + '</span><span class="small" style="font-weight:500">' + (d.online ? 'المشاوير توصلك هسه' : 'ما توصلك مشاوير') + '</span></span><button class="sw' + (d.online ? ' on' : '') + '" id="on" aria-label="شغّال" aria-pressed="' + d.online + '"><i>' + (d.online ? I('check', 18, '#0A7874', 3) : '') + '</i></button></div>' +
      '<div id="lvl"></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div class="card" style="text-align:center"><b class="t num" style="font-size:28px">' + month.length + '</b><br><span class="small muted">توصيلة هذا الشهر</span></div><div class="card" style="text-align:center"><b class="t num" style="font-size:28px">' + days + '</b><br><span class="small muted">يوم شغل</span></div></div>' +
      '<div class="card"><div class="row">' + I('doc', 20, '#0A7874') + '<b class="grow">أوراقي</b><span class="pill tq">كلها تمام</span></div>' + ['الهوية', 'بطاقة السكن', d.vehicle === 'car' ? 'صورة السيارة' : 'صورة الماطور'].map(t => '<div class="row" style="height:40px;border-bottom:1px solid #ECE6DA"><span style="width:26px;height:26px;border-radius:50%;background:#E3F6F4;display:flex;align-items:center;justify-content:center">' + I('check', 14, '#0A7874', 3) + '</span><span class="grow">' + t + '</span><span class="small" style="color:#0A7874;font-weight:600">مقبولة</span></div>').join('') + '</div>' +
      // حسابي (مثل واصل): الاسم، الرقم، المركبة، النسخة
      '<div class="card" style="padding:16px 18px 6px"><div class="row" style="gap:10px"><span class="ico" style="width:34px;height:34px;border-radius:12px">' + I('user', 18, '#0A7874') + '</span><b class="grow" style="font-size:17px">حسابي</b></div><div class="mt">' +
        kv('الاسم', esc(d.full_name || '—')) + kv('رقم الموبايل', p.phone ? '<span class="num">' + esc(A.showPhone(p.phone)) + '</span>' : '—') + (mail ? kv('الإيميل', '<span class="num" style="font-weight:600">' + esc(mail) + '</span>') : '') +
        kv('المركبة', d.vehicle === 'car' ? I('car', 16) + ' سيارة' : I('moto', 16) + ' ماطور') + '<div class="row between" style="min-height:50px;gap:10px"><span class="muted">النسخة</span><b class="num">' + esc(window.FOURAT.VERSION || '') + '</b></div></div></div>' +
      // اطلب لنفسك
      '<button type="button" id="cust" class="row" style="width:100%;border:0;border-radius:22px;padding:16px;gap:14px;text-align:right;background:#0F2A44;color:#fff;box-shadow:var(--shadow)"><span style="width:48px;height:48px;border-radius:16px;background:#1BB5B0;display:flex;align-items:center;justify-content:center;flex:none">' + I('bag', 24, '#0F2A44') + '</span><span class="grow"><b style="font-size:17px">اطلب لنفسك</b><br><span class="small" style="color:#B9CCDB">تگدر تطلب أكل من أي محل بنفس حسابك</span></span>' + I('chev', 20, '#B9CCDB', 2.4) + '</button>' +
      // الإشعارات والرنة
      A.alertsCard('حتى يرن الموبايل بالمشاوير حتى لو التطبيق مسدود') +
      '<div class="card" style="padding:4px 18px">' + A.supportRow('sup') + A.passRow('pwr') +
      '<button class="list-row" id="out" style="width:100%;border:0;background:none;text-align:right;color:#C2410C"><span class="ico" style="background:#FDEEE6">' + I('out', 20, '#C2410C') + '</span><b class="grow">اطلع من الحساب</b></button>' + A.deleteRow('dlr') + '</div></div>', 'driver');
    A.$('#on', root).onclick = async () => { try { await A.api.setOnline(!d.online); d.online = !d.online; d.online ? startWatch() : stopWatch(); A.render() } catch (e) { if (A.boxErr && A.boxErr(e, () => A.$('#on', root).click())) return; A.fail(e) } };
    A.api.driverStats().then(k => { S.driver.level = k.level; const box = A.$('#lvl', root); if (box) box.innerHTML = levelCard(k) }).catch(() => { });
    A.bindSupportRow(root, 'sup', 'driver'); A.bindPassRow(root, 'pwr'); A.bindDeleteRow(root, 'dlr');
    A.bindAlertsCard(root, 'driver');
    A.$('#cust', root).onclick = () => { stopWatch(); A.setRole('customer'); A.afterLogin() };
    A.$('#out', root).onclick = async () => { try { if (d.online) await A.api.setOnline(false) } catch (e) { } stopWatch(); A.logout() };
  });
})();
