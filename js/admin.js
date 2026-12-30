// فرات — الإدارة
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  // الإدارة: المؤسس كل شي، والفريق بس صلاحياته (need = صلاحية وحدة من هذني تكفي)
  function ensureAdmin(need) {
    if (!A.isStaff()) { A.setRole('customer'); A.go('/home', true); return false }
    if (S.role !== 'admin') A.setRole('admin');
    A.push.refresh('admin');
    if (need && ![].concat(need).some(A.can)) { A.toast('ما عندك صلاحية لهاي الصفحة', true); A.go('/a/home', true); return false }
    if (!S._supT && A.refreshSupUnread) { S._supT = 1; A.refreshSupUnread(); setInterval(() => { if (S.role === 'admin') A.refreshSupUnread() }, 60000) }
    return true;
  }
  A.admEnsure = ensureAdmin;
  const late = o => {
    const t = Date.now(), c = new Date(o.created_at).getTime();
    if (o.status === 'pending') return t - Math.max(c, o.scheduled_for ? new Date(o.scheduled_for).getTime() - ((o.prep_minutes || 15) + 15) * 6e4 : 0) > 5 * 6e4;
    if (o.status === 'accepted') return t - new Date(o.accepted_at).getTime() > ((o.prep_minutes || 15) + 10) * 6e4;
    if (o.status === 'ready') return t - new Date(o.ready_at).getTime() > 15 * 6e4;
    if (o.status === 'picked') return t - new Date(o.picked_at).getTime() > 30 * 6e4;
    return false;
  };
  const LIVE = ['pending', 'accepted', 'ready', 'picked'];
  function head(title, extra) {
    return '<div class="hdr-navy" style="padding-bottom:' + (extra ? '24px' : '20px') + '"><div class="watermark" style="top:-60px;left:-90px">' + LOGO(260, '#fff', '#fff', '#fff') + '</div><div class="row between" style="position:relative"><span><span class="small muted">' + (A.isOwner() ? 'إدارة فرات' : 'لوحة الفريق') + '</span><h1 class="t t1">' + title + '</h1></span>' + LOGO(44, '#1BB5B0', '#fff', '#1BB5B0') + '</div>' + (extra || '') + '</div>';
  }
  A.admHead = head;

  // ───────── الرئيسية ─────────
  A.route('/a/home', async () => {
    if (!ensureAdmin()) return;
    A.view('<div class="spin"></div>', 'admin');
    const draw = async () => {
      const [orders, shops, drivers, sup] = await Promise.all([A.can('orders') || A.can('money') ? A.api.adminOrders(1) : [], A.api.adminShops(), A.api.adminDrivers(), A.refreshSupUnread ? A.refreshSupUnread() : 0]);
      const today = orders.filter(o => A.dayLabel(o.created_at) === 'اليوم');
      const del = today.filter(o => o.status === 'delivered');
      const g = st => orders.filter(o => st.includes(o.status));
      const lt = orders.filter(o => LIVE.includes(o.status) && late(o));
      const pendS = A.can('shops') ? shops.filter(s => s.status === 'pending') : [], pendD = A.can('drivers') ? drivers.filter(d => d.status === 'pending') : [];
      const QA = [['/a/orders', 'receipt', 'الطلبات', ['orders', 'money']], ['/a/drivers', 'moto', 'السواق', ['drivers']], ['/a/people?t=shops', 'shop', 'المحلات', ['shops']], ['/a/people?t=customers', 'people', 'الزبائن', ['orders']], ['/a/support', 'chat', 'الدعم', ['orders']], ['/a/money', 'wallet', 'المالية', ['money']], ['/a/reports', 'chart', 'التقارير', ['money']], ['/a/banners', 'grid', 'البانرات', ['shops']]].filter(x => x[3].some(A.can));
      const tile = (t, n, bg, fg, key) => '<a href="#/a/orders?f=' + key + '" class="tile" style="background:' + bg + ';color:' + fg + ';text-decoration:none;min-height:96px"><span class="small" style="font-weight:600">' + t + '</span><b class="num" style="font-size:32px">' + n + '</b></a>';
      A.$('#app .page').innerHTML = head('الرئيسية', '<div class="row mt" style="position:relative;gap:10px"><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">طلبات اليوم</span><b class="num">' + today.length + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">مبيعات اليوم</span><b class="num">' + fmt(del.reduce((a, o) => a + o.items_total, 0)) + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">سواق شغّالين</span><b class="num">' + drivers.filter(d => d.online).length + '</b></div></div>') +
        '<div class="pad"><div id="hx">' + (A._hxLast || '') + '</div><h2 class="t t3 mt2">الطلبات هسه</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px" class="mt">' +
        tile('جديدة', g(['pending']).length, '#1BB5B0', '#0F2A44', 'pending') + tile('تتجهّز', g(['accepted', 'ready']).length, '#0F2A44', '#fff', 'prep') + tile('بالطريق', g(['picked']).length, '#0A7874', '#fff', 'picked') + tile('متأخرة', lt.length, lt.length ? '#C2410C' : '#F4F1EA', lt.length ? '#fff' : '#0F2A44', 'late') + '</div>' +
        ((pendS.length || pendD.length) ? '<h2 class="t t3 mt2">يحتاج موافقتك</h2><div class="col mt" style="gap:10px">' + pendS.map(s => '<a href="#/a/people?t=shops" class="card row" style="text-decoration:none;color:inherit"><span class="ico">' + I('shop', 20, '#0A7874') + '</span><span class="grow"><b>' + esc(s.name) + '</b><br><span class="small muted">محل · ' + A.TYPES[s.type] + '</span></span><span class="pill tq">راجع</span></a>').join('') +
          pendD.map(d => '<a href="#/a/drivers" class="card row" style="text-decoration:none;color:inherit"><span class="ico">' + I('moto', 20, '#0A7874') + '</span><span class="grow"><b>' + esc(d.full_name) + '</b><br><span class="small muted">سائق · ' + (d.vehicle === 'car' ? 'سيارة' : 'ماطور') + '</span></span><span class="pill tq">راجع</span></a>').join('') + '</div>' : '') +
        (sup ? '<a href="#/a/support" class="card row mt2" style="text-decoration:none;color:inherit;box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)"><span class="ico" style="background:#1BB5B0">' + I('chat', 20, '#0F2A44') + '</span><span class="grow"><b>رسايل تنتظر ردّك</b><br><span class="small muted">من <span class="num">' + sup + '</span> ' + (sup > 1 ? 'أشخاص' : 'شخص') + '</span></span><span class="pill tq">ردّ</span></a>' : '') +
        '<h2 class="t t3 mt2">إجراءات سريعة</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px" class="mt">' + QA.map(([h, ic, t]) => '<a href="#' + h + '" style="display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:var(--navy);font-weight:600;font-size:13px"><span style="width:58px;height:58px;border-radius:20px;background:#fff;box-shadow:var(--shadow);display:flex;align-items:center;justify-content:center">' + I(ic, 24, '#0A7874') + '</span>' + t + '</a>').join('') + '</div>' +
        (S.settings.ordering_open === false ? '<div class="card mt2" style="background:#FDEEE6;color:#C2410C;box-shadow:none"><b>الطلبات مسدودة لكل الزبائن</b>' + (A.isOwner() ? ' — افتحها من «المزيد»' : '') + '</div>' : '') + '</div>';
      const hx = A.$('#hx'); if (hx && A.homeExtras) { await A.homeExtras(hx); A._hxLast = hx.innerHTML }
    };
    await draw();
    const un = A.api.watch('orders', null, () => draw().catch(() => { }));
    const t = setInterval(() => draw().catch(() => { }), 30000);
    A.onLeave(() => { un(); clearInterval(t) });
  });

  // ───────── الطلبات ─────────
  A.route('/a/orders', async () => {
    if (!ensureAdmin(['orders', 'money'])) return;
    let f = (location.hash.split('?f=')[1] || 'live');
    A.view('<div class="spin"></div>', 'admin');
    let days = 1;
    const draw = async () => {
      const orders = await A.api.adminOrders(days);
      const pick = { live: o => LIVE.includes(o.status), pending: o => o.status === 'pending', prep: o => ['accepted', 'ready'].includes(o.status), picked: o => o.status === 'picked', late: o => LIVE.includes(o.status) && late(o), done: o => !LIVE.includes(o.status) };
      const rows = orders.filter(pick[f] || pick.live);
      const color = o => late(o) && LIVE.includes(o.status) ? '#C2410C' : { pending: '#1BB5B0', accepted: '#0F2A44', ready: '#0F2A44', picked: '#0A7874', delivered: '#9FB3C4' }[o.status] || '#C2410C';
      A.$('#app .page').innerHTML = head('الطلبات') +
        '<div class="scroll-x" style="padding-top:14px">' + [['live', 'الشغّالة'], ['pending', 'جديدة'], ['prep', 'تتجهّز'], ['picked', 'بالطريق'], ['late', 'متأخرة'], ['done', 'خلصت']].map(([k, t]) => '<button class="chip' + (f === k ? ' on' : '') + '" data-f="' + k + '">' + t + '</button>').join('') +
        '<button class="chip" id="dd">' + (days === 1 ? 'آخر يوم' : 'آخر أسبوع') + '</button></div>' +
        '<div class="pad col" style="gap:12px;margin-top:12px">' + (rows.length ? rows.map(o => '<div class="card" style="border-right:0;box-shadow:inset 0 0 0 2px ' + color(o) + '22,var(--shadow)">' +
          '<div class="row between"><span class="row" style="gap:8px"><span style="width:36px;height:36px;border-radius:12px;background:' + color(o) + ';display:flex;align-items:center;justify-content:center">' + I(o.status === 'picked' ? 'scooter' : o.status === 'pending' ? 'bell' : 'receipt', 18, '#fff') + '</span><b>' + esc(o.shops && o.shops.name || '') + ' · <span class="num">' + o.number + '</span></b></span><span class="pill ' + (late(o) && LIVE.includes(o.status) ? 'orange' : 'sand') + '">' + (late(o) && LIVE.includes(o.status) ? 'متأخر · ' : '') + A.STATUS[o.status] + '</span></div>' +
          '<div class="small muted mt">' + esc(o.customer_name || '') + ' · <span class="num">' + esc(A.showPhone(o.customer_phone)) + '</span> · ' + A.hm(o.created_at) + '</div>' +
          '<div class="small" style="margin-top:4px">' + A.liveItems(o).map(i => i.qty + '× ' + A.itemName(i)).join('، ') + '</div>' +
          '<div class="row between mt"><span class="small">' + (o.driver_id ? I('moto', 16, '#0A7874') + ' ' + esc(o.drivers && o.drivers.full_name || 'عنده سائق') : (o.status === 'accepted' || o.status === 'ready' ? '<span style="color:#C2410C">بلا سائق</span>' : '')) + '</span><b>' + money(o.total) + '</b></div>' +
          (LIVE.includes(o.status) && A.can('orders') ? '<div class="row mt" style="gap:8px;flex-wrap:wrap"><a class="btn ghost sm" href="tel:' + esc(A.showPhone(o.customer_phone)) + '">' + I('phone', 16) + 'الزبون</a>' + (['accepted', 'ready'].includes(o.status) ? '<button class="btn sm" data-as="' + o.id + '">' + I('moto', 16, '#fff') + (o.driver_id ? 'بدّل السائق' : 'دز لسائق') + '</button>' : '') + '<button class="btn red sm" data-cx="' + o.id + '">ألغِ</button></div>' : '') + '</div>').join('')
          : '<div class="empty">ماكو طلبات هنا</div>') + '</div>';
      A.$$('[data-f]').forEach(b => b.onclick = () => { f = b.dataset.f; draw() });
      A.$('#dd').onclick = () => { days = days === 1 ? 7 : 1; draw() };
      A.$$('[data-as]').forEach(b => b.onclick = () => A.assignSheet(orders.find(o => o.id === b.dataset.as), () => draw().catch(() => { })));
      A.$$('[data-cx]').forEach(b => b.onclick = () => {
        A.sheet('<h2 class="t t2">تلغي الطلب؟</h2><label class="field mt"><input id="rs" placeholder="السبب (الزبون يشوفه)"></label><button class="btn red mt" id="ok">إي، ألغيه</button>', (el, close) => {
          A.$('#ok', el).onclick = async () => { try { await A.api.adminCancel(b.dataset.cx, A.$('#rs', el).value.trim() || 'الإدارة لغته'); close(); draw() } catch (e) { A.fail(e) } };
        });
      });
    };
    await draw();
    const un = A.api.watch('orders', null, () => draw().catch(() => { }));
    A.onLeave(un);
  });

  // ───────── تفاصيل المحل (الإدارة تضغط على أي محل) ─────────
  const DAY_T = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  const t12 = t => { if (!t) return '—'; const [h, m] = String(t).split(':').map(Number); return (((h + 11) % 12) + 1) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' ص' : ' م') };
  const SHOP_ST = { active: ['مفعّل', '#1BB5B0', '#0F2A44'], pending: ['ينتظر موافقتك', '#F6EEDF', '#0F2A44'], suspended: ['موقوف', '#C2410C', '#fff'], rejected: ['مرفوض', '#C2410C', '#fff'] };
  async function shopDetails(id, onChange) {
    const ov = A.overlay('<div class="asd" style="min-height:100%;background:var(--sand2);padding-bottom:40px"><div class="spin" style="margin:40vh auto 0"></div></div>', 'temp');
    const close = () => ov.remove();
    const box = ov.firstChild; box.style.background = 'var(--sand2)'; box.style.paddingBottom = '40px';
    const draw = async () => {
      let s, m, ords;
      try { [s, m, ords] = await Promise.all([A.api.adminShops().then(l => l.find(x => x.id === id)), A.api.menu(id), A.api.adminShopOrders(id)]) }
      catch (e) { A.fail(e); return close() }
      if (!s) { A.toast('المحل مو موجود', true); return close() }
      const st = SHOP_ST[s.status] || SHOP_ST.pending;
      const del = ords.filter(o => o.status === 'delivered');
      const sales = del.reduce((a, o) => a + (o.items_total || 0), 0);
      const owe = del.filter(o => !o.commission_settled).reduce((a, o) => a + (o.commission || 0), 0);
      const rate = s.rating_count > 0 ? (s.rating_sum / s.rating_count).toFixed(1) : '';
      const ph = s.phone ? A.showPhone(s.phone) : '';
      const cats = m.cats || [], prods = m.prods || [];
      const na = prods.filter(p => p.available === false).length;
      const groups = cats.map(c => [c.name, prods.filter(p => p.category_id === c.id)]);
      const loose = prods.filter(p => !cats.some(c => c.id === p.category_id));
      if (loose.length) groups.push(['بدون قسم', loose]);
      const row = (ic, lbl, val) => '<div class="row" style="padding:12px 0;border-bottom:1px solid var(--line)"><span class="ico">' + I(ic, 19, '#0A7874') + '</span><span class="grow small muted">' + lbl + '</span><b style="text-align:left">' + val + '</b></div>';
      const qa = (href, ic, t, ext) => '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + ' style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:var(--navy);font-weight:600;font-size:13px"><span style="width:56px;height:56px;border-radius:50%;background:#fff;box-shadow:var(--shadow);display:flex;align-items:center;justify-content:center">' + I(ic, 22, '#0A7874') + '</span>' + t + '</a>';
      const tile = (n, t, bg, fg) => '<div class="tile" style="background:' + bg + ';color:' + fg + '"><b class="num" style="font-size:24px">' + n + '</b><span class="small" style="opacity:.85">' + t + '</span></div>';
      box.innerHTML =
        '<div style="position:relative;height:190px;background:#0F2A44 ' + (s.cover_url ? 'url(\'' + esc(s.cover_url) + '\') center/cover' : '') + ';overflow:hidden">' +
        (s.cover_url ? '' : '<div class="watermark" style="top:-50px;left:-70px;opacity:.18">' + LOGO(260, '#1BB5B0', '#fff', '#1BB5B0') + '</div>') +
        '<button class="icon-btn" id="x" aria-label="رجوع" style="position:absolute;top:16px;right:16px;background:rgba(255,255,255,.92)">' + I('back', 20, '#0F2A44', 2.4) + '</button>' +
        '<span class="pill" style="position:absolute;top:22px;left:16px;background:' + st[1] + ';color:' + st[2] + '">' + st[0] + '</span></div>' +
        '<div class="pad" style="margin-top:-44px;position:relative">' +
        '<div class="row" style="align-items:flex-start;gap:14px">' + '<span style="border-radius:24px;box-shadow:0 0 0 5px var(--sand2);display:inline-flex;flex:none">' + A.logoBox(s, 88, 24) + '</span>' +
        '<span class="grow" style="margin-top:52px"><h1 class="t t2" style="margin:0">' + esc(s.name) + '</h1><span class="small muted">' + (A.TYPES[s.type] || '') + ' · من ' + A.dayLabel(s.created_at) + (rate ? ' · ' + I('star', 14, '#C2410C') + ' <span class="num">' + rate + '</span>' : '') + '</span></span></div>' +
        '<div class="row mt2" style="gap:8px">' + (ph ? qa('tel:+' + s.phone, 'phone', 'اتصال') + qa('https://wa.me/' + s.phone, 'chat', 'واتساب', true) : '') + (s.lat ? qa('https://www.google.com/maps?q=' + s.lat + ',' + s.lng, 'map', 'مكانه', true) : '') + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px" class="mt2">' + tile(fmt(ords.length), 'طلب كله', '#1BB5B0', '#0F2A44') + tile(fmt(del.length), 'انسلّم', '#0F2A44', '#fff') + tile(fmt(sales), 'مبيعات (د.ع)', '#fff', '#0F2A44') + tile(fmt(owe), 'عليه عمولة (د.ع)', owe ? '#FDEEE6' : '#fff', owe ? '#C2410C' : '#0F2A44') + '</div>' +
        '<h2 class="t t3 mt2">معلومات المحل</h2><div class="card mt" style="padding:2px 16px">' +
        row('user', 'صاحب المحل', esc(s.owner_name || '—')) +
        row('phone', 'الهاتف', ph ? '<span class="num" dir="ltr">' + esc(ph) + '</span>' : '—') +
        row('clock', 'الدوام', s.open_time ? t12(s.open_time) + ' إلى ' + t12(s.close_time) + (s.open2 && s.close2 ? '<br>و ' + t12(s.open2) + ' إلى ' + t12(s.close2) : '') : '—') +
        row('check', 'الأيام', (s.open_days || []).length === 7 ? 'كل يوم' : ((s.open_days || []).slice().sort().map(d => DAY_T[d]).join(' ') || '—')) +
        row('fork', 'وقت التجهيز', '<span class="num">' + (s.prep_minutes || 15) + '</span> دقيقة') +
        row('target', 'هسه', s.is_open ? '<span style="color:#0A7874">مفتوح</span>' : '<span style="color:#C2410C">مسدود</span>') +
        row('pin', 'الموقع', s.lat ? '<span style="color:#0A7874">محدد ✓</span>' : '<span style="color:#C2410C">ما محدد</span>') +
        '<label class="row" style="padding:12px 0"><span class="ico">' + I('grid', 19, '#0A7874') + '</span><span class="grow small muted">الترتيب بالرئيسية<br><span class="tiny">أصغر رقم يطلع أول</span></span><span class="field" style="height:44px;width:90px"><input id="so" type="number" inputmode="numeric" value="' + (s.sort || 0) + '" style="text-align:center"></span></label></div>' +
        '<div class="col mt" style="gap:8px">' + (s.status === 'pending' ? '<button class="btn" data-s="active">وافق وفعّل المحل</button><button class="btn ghost" data-s="rejected">ارفض</button>'
          : s.status === 'active' ? '<button class="btn red" data-s="suspended">أوقف المحل</button>' : '<button class="btn" data-s="active">فعّل المحل</button>') + '</div>' +
        '<h2 class="t t3 mt2 row between"><span>المنيو</span><span class="small muted"><span class="num">' + prods.length + '</span> أكلة' + (na ? ' · <span class="num">' + na + '</span> خلصان' : '') + '</span></h2>' +
        (prods.length && A.can('shops') ? '<button class="btn ghost sm mt" id="cpm" style="width:auto">' + I('grid', 16, '#0A7874') + 'انسخ المنيو لمحل ثاني</button>' : '') +
        (prods.length ? groups.filter(g => g[1].length).map(([cn, ps]) => '<p class="lbl mt" style="font-weight:700;color:var(--navy)">' + esc(cn) + ' <span class="muted num">' + ps.length + '</span></p><div class="card" style="padding:2px 14px">' +
          ps.map(p => '<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line);' + (p.available === false ? 'opacity:.5' : '') + '"><span class="photo" style="width:52px;height:52px;border-radius:14px;flex:none;' + (p.image_url ? 'background-image:url(\'' + esc(p.image_url) + '\')' : '') + '">' + (p.image_url ? '' : I('menu', 20, '#0A7874')) + '</span>' +
            '<span class="grow"><b>' + esc(p.name) + '</b>' + (p.description ? '<br><span class="tiny muted">' + esc(String(p.description).slice(0, 70)) + '</span>' : '') + (p.available === false ? '<br><span class="tiny" style="color:#C2410C">خلصان</span>' : '') + '</span><b class="num" style="white-space:nowrap">' + fmt(p.price) + '</b></div>').join('') + '</div>').join('')
          : '<div class="card mt" style="text-align:center"><p class="muted">المنيو فارغ — المحل ما نزّل أكلاته بعد</p></div>') +
        '</div>';
      A.$('#x', box).onclick = close;
      const cp = A.$('#cpm', box); if (cp) cp.onclick = async () => { const all = await A.api.adminShops().catch(() => []); A.copyMenuSheet(s, all, () => onChange && onChange()) };
      A.$('#so', box).onchange = async e => { try { await A.api.setShop(s.id, s.status, Number(e.target.value) || 0); A.toast('انحفظ الترتيب'); onChange && onChange() } catch (er) { A.fail(er) } };
      A.$$('[data-s]', box).forEach(b => b.onclick = async () => {
        const to = b.dataset.s;
        if (to !== 'active' && !(await A.ask(to === 'rejected' ? 'ترفض المحل؟' : 'توقف المحل؟', 'ما يطلع للزبائن', to === 'rejected' ? 'ارفض' : 'أوقفه', true))) return;
        try { await A.api.setShop(s.id, to); A.toast(to === 'active' ? 'تفعّل المحل' : 'انحفظ'); onChange && onChange(); draw() } catch (e) { A.fail(e) }
      });
    };
    await draw();
  }

  // ───────── الناس: المحلات والزبائن (السواق صار إلهم تبويب) ─────────
  A.route('/a/people', async () => {
    if (!ensureAdmin(['shops', 'orders'])) return;
    let tab = /t=customers/.test(location.hash) || !A.can('shops') ? 'customers' : 'shops';
    if (tab === 'customers' && !A.can('orders')) tab = 'shops';
    let cq = '';
    A.view('<div class="spin"></div>', 'admin');
    const draw = async (q, keepFocus) => {
      if (q != null) cq = q;
      const shops = A.can('shops') ? await A.api.adminShops() : [];
      const pendS = shops.filter(s => s.status === 'pending');
      let body = '';
      if (tab === 'shops') {
        body = (pendS.length ? '<h2 class="t t3 mt2">ينتظر موافقتك</h2>' + pendS.map(s => '<div class="card mt"><button type="button" class="row" data-sd="' + s.id + '" style="width:100%;border:0;background:none;padding:0;text-align:right;color:inherit">' + A.logoBox(s, 56, 16) + '<span class="grow"><b>' + esc(s.name) + '</b><br><span class="small muted">' + A.TYPES[s.type] + ' · ' + esc(s.owner_name || '') + ' · <span class="num">' + esc(A.showPhone(s.phone)) + '</span></span></span>' + I('chev', 20, '#9FB3C4', 2.4) + '</button>' +
          (s.lat ? '<a class="btn ghost sm mt" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + s.lat + ',' + s.lng + '">' + I('map', 16) + 'مكانه على الخريطة</a>' : '') +
          '<div class="col mt" style="gap:8px"><button class="btn" data-acs="' + s.id + '">وافق وفعّل المحل</button><button class="btn ghost" data-rjs="' + s.id + '">ارفض</button></div></div>').join('') : '') +
          '<h2 class="t t3 mt2">كل المحلات</h2><div class="card mt" style="padding:4px 16px">' + (shops.filter(s => s.status !== 'pending').map(s => '<button type="button" class="row" data-sd="' + s.id + '" style="width:100%;border:0;background:none;text-align:right;color:inherit;padding:10px 0;border-bottom:1px solid #ECE6DA">' + A.logoBox(s, 44, 12) + '<span class="grow"><b>' + esc(s.name) + '</b><br><span class="tiny muted">' + ({ active: 'مفعّل', rejected: 'مرفوض', suspended: 'موقوف' })[s.status] + ' · الترتيب <span class="num">' + s.sort + '</span></span></span><span class="pill ' + (s.is_open ? 'tq' : 'sand') + '">' + (s.is_open ? 'مفتوح' : 'مسدود') + '</span>' + I('chev', 20, '#9FB3C4', 2.4) + '</button>').join('') || '<p class="small muted">ماكو محلات بعد</p>') + '</div>';
      } else body = await A.customersBody(null, cq);
      const tabs = (A.can('shops') ? '<button class="chip' + (tab === 'shops' ? ' on' : '') + '" data-t="shops">المحلات <span class="num">' + shops.length + '</span>' + (pendS.length ? ' · <span class="num">' + pendS.length + '</span> جديد' : '') + '</button>' : '') + (A.can('orders') ? '<button class="chip' + (tab === 'customers' ? ' on' : '') + '" data-t="customers">الزبائن</button>' : '');
      const root = A.$('#app .page');
      root.innerHTML = head('الناس') + '<div class="row pad" style="gap:8px;margin-top:14px">' + tabs + '</div><div class="pad">' + body + '</div>';
      A.$$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw() });
      A.$$('[data-acs]').forEach(b => b.onclick = async () => { try { await A.api.setShop(b.dataset.acs, 'active'); A.toast('تفعّل المحل'); draw() } catch (e) { A.fail(e) } });
      A.$$('[data-rjs]').forEach(b => b.onclick = async () => { if (!(await A.ask('ترفض المحل؟', '', 'ارفض', true))) return; try { await A.api.setShop(b.dataset.rjs, 'rejected'); draw() } catch (e) { A.fail(e) } });
      A.$$('[data-sd]').forEach(b => b.onclick = () => shopDetails(b.dataset.sd, () => draw().catch(() => { })));
      if (tab === 'customers') {
        A.bindCustomers(root, (q, f) => draw(q, f).catch(A.fail));
        if (keepFocus) { const i = A.$('#cq', root); if (i) { i.focus(); const n = i.value.length; try { i.setSelectionRange(n, n) } catch (e) { } } }
      }
    };
    await draw();
  });

  // ───────── المزيد: الدعم، التقارير، البانرات، الفريق، العروض، والإعدادات (المؤسس) ─────────
  A.route('/a/settings', async () => {
    if (!ensureAdmin()) return;
    A.view('<div class="spin"></div>', 'admin');
    S.settings = await A.api.settings();
    const own = A.isOwner();
    const [promos, shops] = await Promise.all([A.can('shops') ? A.api.promos() : [], A.can('shops') ? A.api.adminShops() : []]);
    const st = S.settings;
    const num = (k, label, unit, mul) => '<label class="row" style="padding:8px 0;border-bottom:1px solid #ECE6DA"><span class="grow">' + label + '</span><span class="field" style="height:44px;width:130px"><input data-k="' + k + '" data-mul="' + (mul || 1) + '" type="number" inputmode="decimal" value="' + (Number(st[k] == null ? (k === 'pay_days' ? 7 : 0) : st[k]) * (mul || 1)) + '" style="text-align:center"><span class="small muted">' + unit + '</span></span></label>';
    const item = (href, ic, t, sub, badge) => '<a href="#' + href + '" class="list-row" style="text-decoration:none;color:inherit;border-bottom:1px solid #ECE6DA"><span class="ico">' + I(ic, 20, '#0A7874') + '</span><span class="grow"><b>' + t + '</b><br><span class="tiny muted">' + sub + '</span></span>' + (badge ? '<span class="pill tq"><span class="num">' + badge + '</span></span>' : '') + I('chev', 18, '#9FB3C4', 2.4) + '</a>';
    const menu = [A.can('orders') ? item('/a/support', 'chat', 'الدعم', 'رسايل المحلات والسواق والزبائن', S.supUnread) : '', A.can('money') ? item('/a/reports', 'chart', 'التقارير', 'الطلبات والمبيعات لكل محل وسائق') : '', A.can('shops') ? item('/a/banners', 'grid', 'البانرات', 'صور الرئيسية للزبائن') : '', A.can('drivers') ? item('/a/shifts', 'clock', 'شفتات السواق', 'الأوقات والحجوزات — الذهبي يحجز أول') : '', A.can('shops') ? item('/a/broadcast', 'bell', 'إشعار للزبائن', 'عرض أو خبر يوصل لكل الموبايلات') : '', A.can('orders') ? item('/a/errands', 'bag', 'اطلب أي شي', 'طلبات الشراء من أي محل، ووصّل غرض') : '', A.can('shops') ? item('/a/review', 'check', 'مواد تنتظر موافقتك', 'المواد الجديدة من المحلات قبل ما تطلع للزبائن') : '', item('/a/usage', 'chart', 'إحصائيات الاستعمال', 'منو يفتح التطبيق، ومنين يطلع بلا طلب'), A.can('money') ? item('/a/invoices', 'doc', 'الفواتير', 'فاتورة كل محل وسائق بكل شهر') : '', A.can('drivers') ? item('/a/boxes', 'cam', 'صناديق السواق', 'صورة الصندوق اليومية — توافق أو ترفض') : '', A.can('shops') ? item('/a/coupons', 'tag', 'كوبونات الخصم', 'أكواد خصم وتوصيل مجاني للزبائن') : '', own ? item('/a/log', 'doc', 'سجل التعديلات', 'منو غيّر سعر أو خلّص أكلة، وشوكت') : '', own ? item('/a/team', 'people', 'الفريق', 'ناس يساعدوك بصلاحيات') : ''].join('');
    const root = A.view(head('المزيد', '<p class="small muted" style="position:relative;margin:8px 0 0">' + (own ? 'المؤسس — كل الصلاحيات' : 'فريق — ' + esc(A.permTxt ? A.permTxt(S.profile.staff_perms) : '')) + '</p>') + '<div class="pad">' +
      (menu ? '<div class="card mt" style="padding:4px 18px">' + menu + '</div>' : '') +
      (own ? '<div id="pushbox"></div>' : A.push.card('pe', 'حتى توصلك رسايل الدعم على هذا الموبايل')) +
      (own ? '<div class="row mt2" style="height:92px;border-radius:24px;background:' + (st.ordering_open !== false ? '#1BB5B0' : '#FDEEE6') + ';padding:0 20px"><span class="grow"><b class="t t3">' + (st.ordering_open !== false ? 'الطلبات مفتوحة' : 'الطلبات مسدودة') + '</b><br><span class="small">لكل الزبائن</span></span><button class="sw' + (st.ordering_open !== false ? ' on' : '') + '" id="oo" aria-label="الطلبات مفتوحة"><i></i></button></div>' +
        '<div class="card row mt" style="gap:12px"><span class="grow"><b>الدور بين السواق</b><br><span class="small muted">' + (st.dispatch_queue !== false ? 'الطلب يروح لسائق واحد <span class="num">20</span> ثانية: الذهبي أول، واللي ينتظر أكثر' : 'الطلب يرن لكل السواق سوية') + '</span></span><button class="sw' + (st.dispatch_queue !== false ? ' on' : '') + '" id="dq" aria-label="الدور بين السواق"><i></i></button></div>' +
        '<div class="card row mt" style="gap:12px"><span class="grow"><b>فحص صندوق السائق</b><br><span class="small muted">' + (st.box_check !== false ? 'السائق يصوّر صندوقه أول ما يشتغل باليوم' : 'طافي — السواق يشتغلون بدون صورة') + '</span></span><button class="sw' + (st.box_check !== false ? ' on' : '') + '" id="bxc" aria-label="فحص صندوق السائق"><i></i></button></div>' +
        '<div class="card row mt" style="gap:12px"><span class="grow"><b>موافقة المواد الجديدة</b><br><span class="small muted">' + (st.prod_review !== false ? 'المادة الجديدة من المحل تنتظر موافقتك' : 'طافية — المحلات تضيف مباشرة') + '</span></span><button class="sw' + (st.prod_review !== false ? ' on' : '') + '" id="prv" aria-label="موافقة المواد الجديدة"><i></i></button></div>' +
        '<div class="card row mt" style="gap:12px"><span class="grow"><b>«اطلب أي شي» و«وصّل غرض»</b><br><span class="small muted">' + (st.errands_open !== false ? 'الزبون يشوف المربعين بالرئيسية' : 'مسدودة — ما تطلع للزبائن') + '</span></span><button class="sw' + (st.errands_open !== false ? ' on' : '') + '" id="eo" aria-label="اطلب أي شي"><i></i></button></div>' +
        '<h2 class="t t3 mt2">الأجور</h2><div class="card mt">' + num('commission_rate', 'عمولة المحل', '%', 100) + num('service_fee', 'رسوم الخدمة', 'د.ع') + num('delivery_base', 'التوصيل داخل المدينة', 'د.ع') + num('delivery_step_fee', 'زيادة برّا المدينة', 'د.ع') + num('delivery_step_m', 'كل', 'متر') + num('delivery_max', 'أعلى أجرة', 'د.ع') + num('city_radius_m', 'نصف قطر المدينة', 'متر') + num('pay_days', 'مهلة التسديد', 'يوم') +
        '<label class="row" style="padding:8px 0"><span class="grow">رقم الماستر للتسديد<br><span class="tiny muted">يطلع للمحلات والسواق بصفحة الحساب</span></span><span class="field" style="height:44px;width:160px"><input data-t="pay_master" inputmode="numeric" dir="ltr" value="' + esc(String(st.pay_master || '')) + '" style="text-align:center"></span></label>' +
        '<button class="btn ghost mt" id="cc">' + I('pin', 18) + 'حدّد مركز المدينة على الخريطة</button><button class="btn mt" id="sv">احفظ الأجور</button></div>' : '') +
      (A.can('shops') ? '<h2 class="t t3 mt2 row between">العروض <button class="btn sm" id="ap">' + I('plus', 16, '#fff', 2.6) + 'عرض</button></h2><div class="card mt" style="padding:4px 16px">' + (promos.map(p => '<div class="row" style="padding:10px 0;border-bottom:1px solid #ECE6DA"><span class="pill ' + (p.featured ? 'tq' : 'navy') + '">' + esc(p.badge) + '</span><span class="grow"><b>' + esc(p.shops && p.shops.name || '') + '</b><br><span class="tiny muted">' + esc(p.line || '') + (p.featured ? ' · عرض الأسبوع' : '') + '</span></span><button class="icon-btn" aria-label="عدّل" data-pe="' + p.id + '">' + I('edit', 18, '#0A7874') + '</button></div>').join('') || '<p class="small muted">ماكو عروض</p>') + '</div>' : '') +
      '<div class="card mt2" style="padding:4px 18px">' + A.passRow('pwr') + '<button class="list-row" id="cust" style="width:100%;border:0;border-bottom:1px solid #ECE6DA;background:none;text-align:right"><span class="ico">' + I('bag', 20, '#0A7874') + '</span><b class="grow">' + (own ? 'شوف التطبيق كزبون' : 'رجوع للتطبيق') + '</b>' + I('chev', 18, '#9FB3C4', 2.4) + '</button>' +
      '<button class="list-row" id="out" style="width:100%;border:0;background:none;text-align:right;color:#C2410C"><span class="ico" style="background:#FDEEE6">' + I('out', 20, '#C2410C') + '</span><b class="grow">اطلع من الحساب</b></button></div>' +
      '<p class="tiny muted" style="text-align:center;margin-top:16px">فرات <span class="num">' + window.FOURAT.VERSION + '</span></p></div>', 'admin');
    if (own) {
      A.$('#bxc', root).onclick = async () => { try { await A.api.setSetting('box_check', st.box_check === false); S.settings = await A.api.settings(); A.render() } catch (e) { A.fail(e) } };
      A.$('#prv', root).onclick = async () => { try { await A.api.setSetting('prod_review', st.prod_review === false); S.settings = await A.api.settings(); A.render() } catch (e) { A.fail(e) } };
      A.$('#eo', root).onclick = async () => { try { await A.api.setSetting('errands_open', st.errands_open === false); S.settings = await A.api.settings(); A.render() } catch (e) { A.fail(e) } };
      A.$('#dq', root).onclick = async () => { try { await A.api.setSetting('dispatch_queue', st.dispatch_queue === false); S.settings = await A.api.settings(); A.render() } catch (e) { A.fail(e) } };
      A.$('#oo', root).onclick = async () => { try { await A.api.setSetting('ordering_open', st.ordering_open === false); S.settings = await A.api.settings(); A.render() } catch (e) { A.fail(e) } };
      A.$('#sv', root).onclick = async () => {
        try { for (const i of A.$$('[data-k]', root)) { const v = Number(i.value) / Number(i.dataset.mul); if (!(v >= 0)) return A.toast('رقم غلط', true); if (v !== Number(st[i.dataset.k])) await A.api.setSetting(i.dataset.k, v) }
          for (const i of A.$$('[data-t]', root)) { const v = i.value.replace(/\D/g, ''); if (v && (v.length < 6 || v.length > 24)) return A.toast('رقم الماستر غلط', true); if (v !== String(st[i.dataset.t] || '')) await A.api.setSetting(i.dataset.t, v) }
          S.settings = await A.api.settings(); A.toast('انحفظت') } catch (e) { A.fail(e) }
      };
      A.$('#cc', root).onclick = async () => { const c = st.city_center || {}; const p = await A.pickLocation(c.lat, c.lng, 'حط الدبوس بنص عانة'); if (p) { try { await A.api.setSetting('city_center', { lat: +p[0].toFixed(5), lng: +p[1].toFixed(5) }); S.settings = await A.api.settings(); A.toast('انحفظ المركز') } catch (e) { A.fail(e) } } };
    }
    const promoSheet = p => {
      const d = Object.assign({ shop_id: (shops.find(s => s.status === 'active') || {}).id, badge: '', line: '', featured: false, active: true }, p || {});
      A.sheet('<h2 class="t t2">' + (p ? 'عدّل العرض' : 'عرض جديد') + '</h2><div class="col mt"><label class="field"><select id="sh">' + shops.filter(s => s.status === 'active').map(s => '<option value="' + s.id + '"' + (s.id === d.shop_id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label>' +
        '<label class="field"><input id="bd" placeholder="الشارة: خصم 20% / توصيل مجاني" value="' + esc(d.badge) + '"></label><label class="field"><input id="ln" placeholder="سطر: على كل المشويات" value="' + esc(d.line || '') + '"></label>' +
        '<label class="row"><input type="checkbox" id="ft"' + (d.featured ? ' checked' : '') + '> عرض الأسبوع (يطلع كبير)</label><button class="btn" id="sv">احفظ</button>' + (p ? '<button class="btn red" id="dl">امسح العرض</button>' : '') + '</div>', (el, close) => {
          A.$('#sv', el).onclick = async () => { const b = A.$('#bd', el).value.trim(); if (!b) return A.toast('اكتب الشارة', true); try { await A.api.savePromo({ id: d.id, shop_id: A.$('#sh', el).value, badge: b, line: A.$('#ln', el).value.trim() || null, featured: A.$('#ft', el).checked, active: true }); close(); A.render() } catch (e) { A.fail(e) } };
          const dl = A.$('#dl', el); if (dl) dl.onclick = async () => { try { await A.api.deletePromo(d.id); close(); A.render() } catch (e) { A.fail(e) } };
        });
    };
    const ap = A.$('#ap', root); if (ap) ap.onclick = () => promoSheet(null);
    A.$$('[data-pe]', root).forEach(b => b.onclick = () => promoSheet(promos.find(p => p.id === b.dataset.pe)));
    A.$('#cust', root).onclick = () => { A.setRole('customer'); A.afterLogin() };
    A.$('#out', root).onclick = () => A.logout();
    if (own) A.pushAdminCard(A.$('#pushbox', root)); else A.push.bind(root, 'pe', 'admin');
    A.bindPassRow(root, 'pwr');
  });
})();
