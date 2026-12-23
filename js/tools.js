// فرات — أدوات الإدارة: إشعار للزبائن، نسخ المنيو، سجل التعديلات
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt;

  // ═════════ إشعار للزبائن ═════════
  const TARGETS = [['customers', 'الزبائن', 'bag'], ['drivers', 'السواق', 'moto'], ['shops', 'المحلات', 'shop'], ['all', 'الكل', 'people']];
  const TG_T = { customers: 'موبايل', drivers: 'موبايل', shops: 'موبايل', all: 'موبايل' };

  A.route('/a/broadcast', async () => {
    if (!A.admEnsure('shops')) return;
    A.view('<div class="spin"></div>', 'admin');
    const d = { target: 'customers', title: '', body: '', url: '/home' };
    let shops = [], hist = [], count = null, busy = false;
    try { [shops, hist] = await Promise.all([A.api.adminShops().then(l => l.filter(s => s.status === 'active')), A.api.broadcasts()]) } catch (e) { A.fail(e) }
    const root = A.$('#app .page');
    const opens = () => d.target === 'customers' || d.target === 'all';
    const refreshCount = async () => {
      count = null; paintCount();
      try { const r = await A.api.broadcast(d.target, '', '', null, true); count = r.n } catch (e) { count = 0 }
      paintCount();
    };
    const paintCount = () => {
      const b = A.$('#send', root); if (!b) return;
      b.innerHTML = I('bell', 20, '#fff', 2.2) + (count == null ? 'نحسب الموبايلات…' : count ? 'دزّه لـ <span class="num">' + fmt(count) + '</span> ' + TG_T[d.target] : 'ماكو موبايل مشغّل الإشعارات');
      b.disabled = !count;
    };
    const preview = () => '<div style="border-radius:22px;background:#fff;box-shadow:0 10px 26px rgba(15,42,68,.14);padding:12px 14px;display:flex;gap:12px;align-items:flex-start">' +
      '<span style="width:38px;height:38px;border-radius:12px;background:#1BB5B0;display:flex;align-items:center;justify-content:center;flex:none">' + LOGO(26, '#0F2A44', '#fff', '#0F2A44') + '</span>' +
      '<span class="grow" style="min-width:0"><span class="tiny muted">فرات · هسه</span><b style="display:block;font-size:15px">' + esc(d.title || 'عنوان الإشعار') + '</b>' +
      '<span class="small muted" style="display:block">' + esc(d.body || 'الكلام اللي يطلع تحت العنوان') + '</span></span></div>';
    const draw = () => {
      root.innerHTML = A.admHead('إشعار للزبائن', '<p class="small muted" style="position:relative;margin:8px 0 0">يوصل لكل اللي مشغّلين الإشعارات، حتى لو التطبيق مسدود</p>') +
        '<div class="pad">' +
        '<p class="lbl mt">لمنو يروح؟</p><div class="row" style="gap:8px;flex-wrap:wrap">' + TARGETS.map(([k, t, ic]) => '<button type="button" class="chip' + (d.target === k ? ' on' : '') + '" data-t="' + k + '">' + I(ic, 16, d.target === k ? '#fff' : '#0F2A44') + ' ' + t + '</button>').join('') + '</div>' +
        '<p class="lbl mt2">العنوان <span class="tiny muted num" id="c1">' + d.title.length + '/60</span></p><label class="field"><input id="ti" maxlength="60" placeholder="مثلاً: خصم 20% على المشويات اليوم 🔥" value="' + esc(d.title) + '"></label>' +
        '<p class="lbl mt">الكلام <span class="tiny muted">(مو ضروري)</span> <span class="tiny muted num" id="c2">' + d.body.length + '/160</span></p><textarea class="area" id="bo" maxlength="160" placeholder="مثلاً: لحد الساعة 11 بالليل، من مشويات الديرة">' + esc(d.body) + '</textarea>' +
        (opens() ? '<p class="lbl mt">من يدوس عليه يفتح</p><div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="chip' + (d.url === '/home' ? ' on' : '') + '" data-u="/home">الرئيسية</button><button type="button" class="chip' + (d.url === '/offers' ? ' on' : '') + '" data-u="/offers">العروض</button>' +
          '<label class="field" style="height:44px;flex:1;min-width:150px;padding:0 10px' + (d.url.startsWith('/shop/') ? ';box-shadow:inset 0 0 0 2px #1BB5B0' : '') + '"><select id="us"><option value="">محل معيّن…</option>' + shops.map(s => '<option value="/shop/' + s.id + '"' + (d.url === '/shop/' + s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label></div>' : '') +
        '<p class="lbl mt2">شكله بالموبايل</p><div id="pv">' + preview() + '</div>' +
        '<button class="btn mt2" id="send" disabled></button>' +
        '<h2 class="t t3 mt2">اللي انرسل قبل</h2>' + (hist.length ? '<div class="col mt" style="gap:10px">' + hist.map(h => '<div class="card"><div class="row between"><b>' + esc(h.title) + '</b><span class="pill sand">' + (TARGETS.find(t => t[0] === h.target) || [0, ''])[1] + '</span></div>' +
          (h.body ? '<p class="small muted" style="margin:4px 0 0">' + esc(h.body) + '</p>' : '') +
          '<p class="tiny muted" style="margin:8px 0 0">' + A.dayLabel(h.at) + ' ' + A.hm(h.at) + ' · ' + esc(h.by_name || '') + ' · انرسل لـ <span class="num">' + fmt(h.sent_n) + '</span>' + (h.ok_n ? ' · وصل <span class="num">' + fmt(h.ok_n) + '</span>' : '') + '</p></div>').join('') + '</div>'
          : '<p class="small muted">بعد ما دزيت إشعار</p>') + '</div>';
      A.$$('[data-t]', root).forEach(b => b.onclick = () => { d.target = b.dataset.t; if (!opens()) d.url = ''; else if (!d.url) d.url = '/home'; draw(); refreshCount() });
      A.$$('[data-u]', root).forEach(b => b.onclick = () => { d.url = b.dataset.u; draw(); paintCount() });
      const us = A.$('#us', root); if (us) us.onchange = () => { d.url = us.value || '/home'; draw(); paintCount() };
      const pv = () => { A.$('#pv', root).innerHTML = preview(); A.$('#c1', root).textContent = d.title.length + '/60'; A.$('#c2', root).textContent = d.body.length + '/160' };
      A.$('#ti', root).oninput = e => { d.title = e.target.value; pv() };
      A.$('#bo', root).oninput = e => { d.body = e.target.value; pv() };
      paintCount();
      A.$('#send', root).onclick = async () => {
        if (busy) return;
        if (d.title.trim().length < 2) return A.toast('اكتب عنوان الإشعار', true);
        if (!(await A.ask('تدز الإشعار هسه؟', 'يوصل لـ ' + fmt(count) + ' ' + TG_T[d.target] + ' — وما ينسحب بعد ما يروح', 'إي، دزّه'))) return;
        busy = true;
        try {
          const r = await A.api.broadcast(d.target, d.title.trim(), d.body.trim(), opens() ? d.url : null, false);
          A.toast('انرسل لـ ' + fmt(r.n) + ' ' + TG_T[d.target] + ' ✓');
          d.title = ''; d.body = ''; hist = await A.api.broadcasts().catch(() => hist); draw(); refreshCount();
        } catch (e) { A.fail(e) } finally { busy = false }
      };
    };
    draw(); refreshCount();
  });

  // ═════════ نسخ المنيو لمحل ثاني ═════════
  A.copyMenuSheet = function (from, shops, onDone) {
    const list = (shops || []).filter(s => s.id !== from.id && s.status !== 'rejected');
    if (!list.length) return A.toast('ماكو محل ثاني', true);
    let to = null;
    A.sheet('<h2 class="t t2">انسخ المنيو</h2><p class="small muted">كل أقسام وأكلات «' + esc(from.name) + '» تنضاف للمحل اللي تختاره. الأكلات اللي اسمها موجود هناك ما تتكرر، وما ينمسح شي.</p>' +
      '<label class="field mt">' + I('search', 18, '#7D8E9E') + '<input id="q" placeholder="دوّر على المحل"></label>' +
      '<div class="col mt" id="ls" style="gap:8px;max-height:44vh;overflow:auto"></div><button class="btn mt" id="go" disabled>اختار محل</button>', (el, close) => {
        const paint = q => {
          A.$('#ls', el).innerHTML = list.filter(s => !q || s.name.includes(q)).map(s => '<button type="button" class="card row" data-s="' + s.id + '" style="border:0;text-align:right;gap:12px;box-shadow:' + (to && to.id === s.id ? 'inset 0 0 0 2px #1BB5B0' : 'var(--shadow)') + '">' + A.logoBox(s, 42, 12) + '<span class="grow"><b>' + esc(s.name) + '</b><br><span class="tiny muted">' + (A.TYPES[s.type] || '') + (s.status !== 'active' ? ' · ما مفعّل' : '') + '</span></span>' + (to && to.id === s.id ? I('check', 20, '#0B7F7B', 3) : '') + '</button>').join('') || '<p class="small muted">ماكو</p>';
          A.$$('[data-s]', el).forEach(b => b.onclick = () => { to = list.find(s => s.id === b.dataset.s); paint(A.$('#q', el).value.trim()); const g = A.$('#go', el); g.disabled = false; g.textContent = 'انسخه إلى «' + to.name + '»' });
        };
        paint('');
        A.$('#q', el).oninput = e => paint(e.target.value.trim());
        A.$('#go', el).onclick = async () => {
          if (!to) return;
          const g = A.$('#go', el); g.disabled = true;
          try {
            const r = await A.api.copyMenu(from.id, to.id);
            close();
            A.toast(r.products ? 'انسخت ' + r.products + ' أكلة' + (r.cats ? ' و ' + r.cats + ' قسم' : '') + (r.skipped ? ' (' + r.skipped + ' موجودة قبل)' : '') + ' ✓' : 'كل الأكلات موجودة هناك من قبل');
            onDone && onDone(r);
          } catch (e) { A.fail(e); g.disabled = false }
        };
      });
    // تنفتح فوك صفحة المحل (اللي هي overlay)
    const sc = document.querySelectorAll('.scrim'); if (sc.length) sc[sc.length - 1].style.zIndex = 130;
  };

  // ═════════ سجل التعديلات ═════════
  const K_IC = { product: ['menu', '#0B7F7B', '#E3F6F4'], category: ['grid', '#0B7F7B', '#E3F6F4'], menu: ['grid', '#0B7F7B', '#E3F6F4'], shop: ['shop', '#0F2A44', '#E8EEF4'],
    order: ['receipt', '#C2410C', '#FDEEE6'], money: ['wallet', '#8A6A10', '#FBF3D9'], settings: ['gear', '#0F2A44', '#E8EEF4'], broadcast: ['bell', '#8A6A10', '#FBF3D9'],
    driver: ['moto', '#0F2A44', '#E8EEF4'], person: ['user', '#0F2A44', '#E8EEF4'], coupon: ['tag', '#8A6A10', '#FBF3D9'] };
  const FILTERS_ADMIN = [['', 'الكل'], ['product,category,menu', 'المنيو'], ['shop', 'المحلات'], ['order', 'الطلبات'], ['money', 'الفلوس'], ['driver', 'السواق'], ['coupon', 'الكوبونات'], ['settings,broadcast,person', 'الإعدادات']];
  const FILTERS_SHOP = [['', 'الكل'], ['product,category,menu', 'المنيو'], ['shop', 'المحل'], ['order', 'الطلبات'], ['money', 'الحساب']];
  function logView(root, opts) {
    let kind = '', shop = opts.shop || '', rows = [], more = true, loading = false;
    const load = async reset => {
      if (loading) return; loading = true;
      try {
        const before = reset || !rows.length ? null : rows[rows.length - 1].id;
        const r = await A.api.auditList(shop || null, kind || null, before);
        rows = reset ? r : rows.concat(r); more = r.length >= 60;
      } catch (e) { A.fail(e) } finally { loading = false }
      paint();
    };
    const paint = () => {
      const days = []; rows.forEach(x => { const k = A.dayLabel(x.at); let g = days.find(d => d[0] === k); if (!g) days.push(g = [k, []]); g[1].push(x) });
      const filters = opts.admin ? FILTERS_ADMIN : FILTERS_SHOP;
      root.innerHTML = opts.head +
        '<div class="scroll-x" style="padding-top:14px">' + filters.map(([k, t]) => '<button class="chip' + (kind === k ? ' on' : '') + '" data-k="' + k + '">' + t + '</button>').join('') + '</div>' +
        (opts.admin ? '<div class="pad" style="padding-top:8px"><label class="field" style="height:48px"><select id="sh"><option value="">كل المحلات والإدارة</option>' + (opts.shops || []).map(s => '<option value="' + s.id + '"' + (shop === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label></div>' : '') +
        '<div class="pad">' + (rows.length ? days.map(([dl, xs]) => '<p class="lbl mt" style="font-weight:700;color:var(--navy)">' + dl + '</p><div class="card" style="padding:2px 14px">' + xs.map(x => {
          const ic = K_IC[x.kind] || ['info', '#0F2A44', '#E8EEF4'];
          return '<div class="row" style="align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)"><span class="ico" style="background:' + ic[2] + ';flex:none">' + I(ic[0], 18, ic[1]) + '</span>' +
            '<span class="grow" style="min-width:0"><span style="display:block;line-height:1.6">' + esc(x.summary) + '</span>' +
            '<span class="tiny muted">' + esc(x.actor_name || '') + (x.actor_role ? ' · ' + esc(x.actor_role) : '') + (opts.admin && x.shop_name && !shop ? ' · ' + esc(x.shop_name) : '') + ' · <span class="num">' + A.hm(x.at) + '</span></span></span></div>';
        }).join('') + '</div>').join('') + (more ? '<button class="btn ghost mt" id="mo">اعرض أكثر</button>' : '')
          : (loading ? '<div class="spin"></div>' : '<div class="empty">' + I('clock', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو تعديلات بعد</p><p class="small">من أحد يغيّر سعر، أو يخلّص أكلة، أو يغيّر الدوام، يطلع هنا</p></div>')) + '</div>';
      A.$$('[data-k]', root).forEach(b => b.onclick = () => { kind = b.dataset.k; rows = []; paint(); load(true) });
      const sh = A.$('#sh', root); if (sh) sh.onchange = () => { shop = sh.value; rows = []; paint(); load(true) };
      const mo = A.$('#mo', root); if (mo) mo.onclick = () => load(false);
    };
    paint(); load(true);
  }

  A.route('/a/log', async () => {
    if (!A.admEnsure()) return;
    if (!A.isOwner()) { A.toast('للمؤسس بس', true); return A.go('/a/home', true) }
    A.view('<div class="spin"></div>', 'admin');
    const shops = await A.api.adminShops().catch(() => []);
    logView(A.$('#app .page'), { admin: true, shops, head: A.admHead('سجل التعديلات', '<p class="small muted" style="position:relative;margin:8px 0 0">منو غيّر شنو، وشوكت — يبقى 4 أشهر</p>') });
  });

  A.route('/s/log', async () => {
    if (!(await A.ensureShop())) return;
    if (!(S.shopPerm && S.shopPerm.manager)) return A.go('/s/settings', true);
    A.view('<div class="spin"></div>', 'shop');
    logView(A.$('#app .page'), { shop: S.shop.id, head: A.subHead('سجل التعديلات', esc(S.shop.name) + ' · منو غيّر شنو، وشوكت', '/s/settings') });
  });
})();
