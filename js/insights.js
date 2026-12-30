// فرات — الإدارة: موافقة المواد الجديدة، الطلبات الواكفة، إحصائيات الاستعمال
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  const tel = p => 'tel:' + esc(A.showPhone(p));

  // ═════════ الرئيسية: «واكفة تحتاجك» + «مواد تنتظر» ═════════
  A.homeExtras = async el => {
    if (!el) return;
    const [stuck, rev, bx] = await Promise.all([A.can('orders') || A.can('drivers') ? A.api.stuck().catch(() => []) : [], A.can('shops') ? A.api.reviewList().catch(() => []) : [], A.can('drivers') && A.api.adminBoxes ? A.api.adminBoxes().catch(() => null) : null]);
    const bxp = bx ? (bx.boxes || []).filter(b => b.status === 'pending') : [];
    const pend = rev.filter(p => p.review === 'pending');
    const card = x => '<div class="card" style="box-shadow:inset 0 0 0 2px #C2410C,var(--shadow)"><div class="row between" style="gap:10px"><span class="grow" style="min-width:0"><b style="color:#C2410C">' + esc(x.title) + '</b><br><span class="small">' + esc(x.text) + '</span></span>' +
      '<span class="pill orange" style="flex:none"><span class="num">' + (x.mins >= 120 ? Math.round(x.mins / 60) + ' س' : x.mins + ' د') + '</span></span></div>' +
      '<div class="row mt" style="gap:8px;flex-wrap:wrap">' + (x.shop_phone ? '<a class="btn ghost sm" style="width:auto" href="' + tel(x.shop_phone) + '">' + I('phone', 16) + 'المحل</a>' : '') +
      (x.driver_phone ? '<a class="btn ghost sm" style="width:auto" href="' + tel(x.driver_phone) + '">' + I('phone', 16) + 'السائق</a>' : '') +
      (x.customer_phone ? '<a class="btn ghost sm" style="width:auto" href="' + tel(x.customer_phone) + '">' + I('phone', 16) + 'الزبون</a>' : '') +
      '<a class="btn sm" style="width:auto;text-decoration:none" href="#' + (x.kind === 'errand' ? '/a/errands' : '/a/orders?f=late') + '">افتح</a></div></div>';
    el.innerHTML = (stuck.length ? '<h2 class="t t3 mt2 row" style="gap:8px"><span class="pulse" style="width:12px;height:12px;border-radius:50%;background:#C2410C"></span>واكفة تحتاجك <span class="num muted small">' + stuck.length + '</span></h2><div class="col mt" style="gap:10px">' + stuck.slice(0, 8).map(card).join('') + '</div>' : '') +
      (bxp.length ? '<a href="#/a/boxes" class="card row mt2" style="text-decoration:none;color:inherit;box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)"><span class="ico" style="background:#E3F6F4;">' + I('box', 20, '#0A7874') + '</span><span class="grow"><b>صور صناديق تنتظر قرارك</b><br><span class="small muted">' + esc(bxp.map(b => b.name).slice(0, 3).join('، ')) + '</span></span><span class="pill tq"><span class="num">' + bxp.length + '</span></span></a>' : '') +
      (pend.length ? '<a href="#/a/review" class="card row mt2" style="text-decoration:none;color:inherit;box-shadow:inset 0 0 0 2px #C9A227,var(--shadow)"><span class="ico" style="background:#FBF3D9">' + I('menu', 20, '#8A6A10') + '</span><span class="grow"><b>أكلات جديدة تنتظر موافقتك</b><br><span class="small muted">' + esc([...new Set(pend.map(p => p.shop_name))].slice(0, 3).join('، ')) + '</span></span><span class="pill" style="background:#C9A227;color:#0F2A44"><span class="num">' + pend.length + '</span></span></a>' : '');
  };

  // ═════════ موافقة المواد الجديدة ═════════
  A.route('/a/review', async () => {
    if (!A.admEnsure('shops')) return;
    A.view('<div class="spin"></div>', 'admin');
    let list = [], tab = 'pending', sel = new Set();
    const load = async () => { try { list = await A.api.reviewList() } catch (e) { A.fail(e) } sel = new Set(); draw() };
    const optTxt = p => (p.options || []).map(g => esc(g.name) + ': ' + g.items.map(i => esc(i.n) + (i.p ? ' ' + fmt(i.p) : '')).join('، ')).join(' · ');
    const item = p => '<div class="row" style="gap:12px;padding:12px 0;border-bottom:1px solid #ECE6DA;align-items:flex-start">' +
      (tab === 'pending' ? '<button type="button" data-sel="' + p.id + '" aria-label="اختار" style="flex:none;width:30px;height:30px;border-radius:10px;border:2px solid ' + (sel.has(p.id) ? '#0A7874' : '#D8D0BF') + ';background:' + (sel.has(p.id) ? '#0A7874' : '#fff') + ';display:flex;align-items:center;justify-content:center;margin-top:16px">' + (sel.has(p.id) ? I('check', 16, '#fff', 3) : '') + '</button>' : '') +
      '<span class="photo" style="flex:none;width:72px;height:72px;border-radius:18px;' + (p.image_url ? 'background-image:url(\'' + esc(p.image_url) + '\')' : 'display:flex;align-items:center;justify-content:center;background:#F4F1EA') + '">' + (p.image_url ? '' : I('menu', 26, '#9FB3C4')) + '</span>' +
      '<span class="grow" style="min-width:0"><b style="font-size:16px">' + esc(p.name) + '</b><br><b style="color:#0A7874">' + money(p.price) + '</b>' + (p.was_price ? ' <s class="small muted">' + fmt(p.was_price) + '</s>' : '') + (p.category ? ' <span class="pill sand" style="height:22px;font-size:11px">' + esc(p.category) + '</span>' : '') +
      (p.description ? '<br><span class="small muted">' + esc(p.description) + '</span>' : '') + ((p.options || []).length ? '<br><span class="tiny muted">' + optTxt(p) + '</span>' : '') +
      (p.review === 'rejected' ? '<br><span class="tiny" style="color:#C2410C;font-weight:700">رفضتها: ' + esc(p.review_note || '') + '</span>' : '') +
      '<span class="row" style="gap:8px;margin-top:8px">' + (p.review !== 'ok' ? '<button class="btn sm" data-ok="' + p.id + '" style="width:auto;padding:0 16px">' + I('check', 16, '#fff', 3) + 'وافق</button>' : '') + (p.review === 'pending' ? '<button class="btn sm ghost" data-no="' + p.id + '" style="width:auto;padding:0 16px;color:#C2410C">ارفض</button>' : '') + '</span></span></div>';
    const draw = () => {
      const rows = list.filter(p => p.review === tab);
      const shops = [...new Map(rows.map(p => [p.shop_id, p])).values()];
      A.$('#app .page').innerHTML = A.admHead('مواد تنتظر موافقتك', '<p class="small muted" style="position:relative;margin:8px 0 0">المادة الجديدة من المحل ما تطلع للزبائن لحد ما توافق</p>') +
        '<div class="row" style="gap:8px;padding:14px 20px 0"><button class="chip' + (tab === 'pending' ? ' on' : '') + '" data-t="pending">تنتظر <span class="num">' + list.filter(p => p.review === 'pending').length + '</span></button><button class="chip' + (tab === 'rejected' ? ' on' : '') + '" data-t="rejected">رفضتها <span class="num">' + list.filter(p => p.review === 'rejected').length + '</span></button></div>' +
        '<div class="pad">' + (shops.length ? shops.map(sh => { const its = rows.filter(p => p.shop_id === sh.shop_id);
          return '<div class="card mt" style="padding:4px 16px 12px"><div class="row between" style="padding:12px 0 6px;gap:10px"><span class="row" style="gap:10px;min-width:0"><span class="photo" style="flex:none;width:40px;height:40px;border-radius:12px;background-color:#0F2A44;' + (sh.shop_logo ? 'background-image:url(\'' + esc(sh.shop_logo) + '\')' : '') + '"></span><b>' + esc(sh.shop_name) + '</b> <span class="num muted small">' + its.length + '</span></span>' +
            (tab === 'pending' ? '<button class="btn sm" data-all="' + sh.shop_id + '" style="width:auto;padding:0 12px">وافق على الكل</button>' : '') + '</div>' + its.map(item).join('') +
            '<label class="row mt" style="gap:10px"><button type="button" class="sw sm' + (sh.auto_approve ? ' on' : '') + '" data-auto="' + sh.shop_id + '" aria-label="محل موثوق"><i></i></button><span class="small"><b>محل موثوق</b> — يضيف بدون موافقة</span></label></div>' }).join('')
          : '<div class="empty">' + I('check', 54, '#9FB3C4', 1.6) + '<p class="t t3">' + (tab === 'pending' ? 'ماكو مواد تنتظر' : 'ماكو مواد مرفوضة') + '</p><p class="small">من يضيف محل مادة جديدة تطلع هنا</p></div>') +
        (tab === 'pending' && sel.size ? '<div style="position:sticky;bottom:96px;margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn" id="bok">وافق على <span class="num">' + sel.size + '</span></button><button class="btn red" id="bno">ارفض <span class="num">' + sel.size + '</span></button></div>' : '') + '</div>';
      bind();
    };
    const decide = async (ids, ok) => {
      if (ok) { try { await A.api.reviewDecide(ids, true); A.toast('صارت بالمنيو للزبائن ✓'); load() } catch (e) { A.fail(e) } return }
      A.sheet('<h2 class="t t2">ليش ترفضها؟</h2><p class="muted">السبب يوصل للمحل، ومن يعدّلها ترجع لك</p><div class="row" style="gap:8px;flex-wrap:wrap">' + ['الصورة مو واضحة', 'السعر غلط', 'الاسم مو واضح', 'مو مسموح بالتطبيق'].map(t => '<button type="button" class="chip" data-why="' + t + '">' + t + '</button>').join('') + '</div>' +
        '<textarea class="area mt" id="why" maxlength="200" placeholder="أو اكتب السبب"></textarea><button class="btn red mt" id="ok">ارفض</button>', (el, close) => {
          A.$$('[data-why]', el).forEach(b => b.onclick = () => { A.$('#why', el).value = b.dataset.why });
          A.$('#ok', el).onclick = async () => { const w = A.$('#why', el).value.trim(); if (!w) return A.toast('اكتب السبب', true); try { await A.api.reviewDecide(ids, false, w); close(); A.toast('انرفضت — وصل للمحل'); load() } catch (e) { A.fail(e) } };
        });
    };
    const bind = () => {
      const R = A.$('#app .page');
      A.$$('[data-t]', R).forEach(b => b.onclick = () => { tab = b.dataset.t; sel = new Set(); draw() });
      A.$$('[data-sel]', R).forEach(b => b.onclick = () => { const id = b.dataset.sel; sel.has(id) ? sel.delete(id) : sel.add(id); draw() });
      A.$$('[data-ok]', R).forEach(b => b.onclick = () => decide([b.dataset.ok], true));
      A.$$('[data-no]', R).forEach(b => b.onclick = () => decide([b.dataset.no], false));
      A.$$('[data-all]', R).forEach(b => b.onclick = () => decide(list.filter(p => p.review === 'pending' && p.shop_id === b.dataset.all).map(p => p.id), true));
      A.$$('[data-auto]', R).forEach(b => b.onclick = async () => { const sh = list.find(p => p.shop_id === b.dataset.auto); try { await A.api.setAutoApprove(sh.shop_id, !sh.auto_approve); list.filter(p => p.shop_id === sh.shop_id).forEach(p => p.auto_approve = !sh.auto_approve); A.toast(sh.auto_approve ? 'صار موثوق — يضيف بدون موافقة' : 'رجع يحتاج موافقة'); draw() } catch (e) { A.fail(e) } });
      const bok = A.$('#bok', R); if (bok) bok.onclick = () => decide([...sel], true);
      const bno = A.$('#bno', R); if (bno) bno.onclick = () => decide([...sel], false);
    };
    load();
  });

  // ═════════ إحصائيات الاستعمال ═════════
  A.route('/a/usage', async () => {
    if (!A.admEnsure()) return;
    A.view('<div class="spin"></div>', 'admin');
    let days = 14, u = null;
    const PL = { android: 'أندرويد', ios: 'آيفون', desktop: 'كمبيوتر' };
    const load = async () => { try { u = await A.api.usage(days) } catch (e) { A.fail(e) } draw() };
    const draw = () => {
      if (!u) return;
      const D = u.days || [], td = D[D.length - 1] || {}, mx = Math.max(1, ...D.map(x => x.users));
      const F = u.funnel || {}, steps = [['open', 'فتحوا التطبيق', '#0F2A44'], ['shop', 'شافوا محل', '#0A7874'], ['cart', 'ضافوا للسلة', '#1BB5B0'], ['checkout', 'فتحوا السلة', '#8FD8D4'], ['order', 'طلبوا', '#C9A227']];
      const top = Math.max(1, F.open || 0);
      const plat = Object.entries(u.platforms || {}).reduce((m, [k, n]) => { const [os, how] = k.split('-'); m.os[os] = (m.os[os] || 0) + n; m.how[how] = (m.how[how] || 0) + n; return m }, { os: {}, how: {} });
      const R = u.roles || {};
      A.$('#app .page').innerHTML = A.admHead('إحصائيات الاستعمال', '<div class="row mt" style="position:relative;gap:10px"><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">فاتحين اليوم</span><b class="num">' + (td.users || 0) + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">جداد اليوم</span><b class="num">' + (td.new_users || 0) + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">كل الحسابات</span><b class="num">' + fmt(u.total_users || 0) + '</b></div></div>') +
        '<div class="row" style="gap:8px;padding:14px 20px 0">' + [[7, '7 أيام'], [14, '14 يوم'], [30, 'شهر']].map(([n, t]) => '<button class="chip' + (days === n ? ' on' : '') + '" data-d="' + n + '">' + t + '</button>').join('') + '</div>' +
        '<div class="pad">' +
        '<div class="card mt"><p class="lbl" style="margin-top:0">كم واحد فتح التطبيق كل يوم</p><div class="row" style="align-items:flex-end;gap:4px;height:120px" dir="ltr">' + D.map(x => '<div class="grow col" style="gap:4px;align-items:center;justify-content:flex-end;height:100%;min-width:0"><span class="tiny num" style="color:#0A7874">' + (x.users || '') + '</span><div style="width:100%;border-radius:8px;background:' + (x.users ? '#1BB5B0' : '#ECE6DA') + ';height:' + Math.max(4, x.users / mx * 84) + 'px"></div><span class="tiny muted num">' + new Date(x.d).getDate() + '</span></div>').join('') + '</div>' +
        '<p class="tiny muted" style="margin:8px 0 0">الطلبات بنفس الأيام: <span class="num">' + D.reduce((a, x) => a + x.orders, 0) + '</span> · حسابات جديدة: <span class="num">' + D.reduce((a, x) => a + x.new_users, 0) + '</span></p></div>' +
        '<h2 class="t t3 mt2">من يفتح لحد ما يطلب</h2><div class="card mt col" style="gap:10px">' + steps.map(([k, t, c]) => { const n = F[k] || 0, pc = Math.round(n / top * 100);
          return '<div><div class="row between small"><b>' + t + '</b><span><b class="num">' + n + '</b> <span class="muted num">' + pc + '%</span></span></div><div style="height:12px;border-radius:8px;background:#F4F1EA;margin-top:4px;overflow:hidden"><div style="height:100%;width:' + pc + '%;background:' + c + ';border-radius:8px"></div></div></div>' }).join('') +
        '<p class="tiny muted" style="margin:0">' + (F.cart && F.order < F.cart ? 'نص اللي ضافوا للسلة ما طلبوا؟ شوف السعر والتوصيل' : 'كل رقم = أشخاص مو مرات') + '</p></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px" class="mt2"><div class="card"><p class="lbl" style="margin-top:0">الموبايلات</p>' + Object.entries(plat.os).sort((a, b) => b[1] - a[1]).map(([k, n]) => '<div class="row between small" style="padding:3px 0"><span>' + (PL[k] || k) + '</span><b class="num">' + n + '</b></div>').join('') +
        '<div style="height:1px;background:var(--line);margin:6px 0"></div><div class="row between small"><span>منصّب التطبيق</span><b class="num">' + (plat.how.app || 0) + '</b></div><div class="row between small"><span>من المتصفح</span><b class="num">' + (plat.how.web || 0) + '</b></div></div>' +
        '<div class="card"><p class="lbl" style="margin-top:0">منو يستعمل</p><div class="row between small" style="padding:3px 0"><span>زبائن</span><b class="num">' + (R.customers || 0) + '</b></div><div class="row between small" style="padding:3px 0"><span>سواق</span><b class="num">' + (R.drivers || 0) + '</b></div><div class="row between small" style="padding:3px 0"><span>محلات</span><b class="num">' + (R.shops || 0) + '</b></div></div></div>' +
        '<h2 class="t t3 mt2">المحلات: شافوها وطلبوا</h2><div class="card mt" style="padding:4px 16px">' + ((u.shops || []).length ? u.shops.map(s => { const pc = s.views ? Math.round(s.buyers / s.views * 100) : 0;
          return '<div class="row" style="padding:10px 0;border-bottom:1px solid #ECE6DA;gap:10px"><span class="grow"><b>' + esc(s.name) + '</b><br><span class="tiny muted">شافوه <span class="num">' + s.views + '</span> · طلبوا <span class="num">' + s.buyers + '</span></span></span><span class="pill ' + (pc >= 30 ? 'mint' : pc >= 10 ? 'sand' : 'orange') + '"><span class="num">' + pc + '%</span></span></div>' }).join('') : '<p class="small muted">بعد ماكو</p>') + '</div>' +
        '<h2 class="t t3 mt2">شنو دوّروا</h2><div class="card mt">' + ((u.searches || []).length ? '<div class="row" style="gap:8px;flex-wrap:wrap">' + u.searches.map(x => '<span class="pill ' + (x.empty ? 'orange' : 'sand') + '">' + esc(x.q) + ' <span class="num">' + x.n + '</span></span>').join('') + '</div><p class="tiny muted" style="margin:8px 0 0">البرتقالي = دوّروا عليه وما لگوه — فرصة تضيفه لمحل</p>' : '<p class="small muted">بعد ماكو</p>') + '</div></div>';
      A.$$('[data-d]').forEach(b => b.onclick = () => { days = +b.dataset.d; load() });
    };
    load();
  });
})();
