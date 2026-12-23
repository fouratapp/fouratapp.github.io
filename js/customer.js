// فرات — الزبون
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  const CATS = [['all', 'الكل', 'grid'], ['restaurant', 'مطاعم', 'fork'], ['market', 'ماركتات', 'basket'], ['cosmetics', 'كوزمتك', 'lip'], ['other', 'محلات', 'shop']];

  function feeFor(lat, lng) {
    const st = S.settings || {}; const c = st.city_center || { lat: window.FOURAT.CENTER[0], lng: window.FOURAT.CENTER[1] };
    const base = Number(st.delivery_base || 1000), r = Number(st.city_radius_m || 3000), sm = Number(st.delivery_step_m || 500), sf = Number(st.delivery_step_fee || 250), mx = Number(st.delivery_max || 3000);
    if (lat == null) return base;
    const d = A.distM(c.lat, c.lng, lat, lng); if (d <= r) return base;
    return Math.min(mx, base + Math.ceil((d - r) / sm) * sf);
  }
  A.feeFor = feeFor;
  const rating = s => s.rating_count ? (s.rating_sum / s.rating_count).toFixed(1) : null;
  const logoBox = (s, size, r) => '<span class="photo" style="width:' + size + 'px;height:' + size + 'px;border-radius:' + (r || 18) + 'px;flex:none;' + (s.logo_url ? 'background-image:url(\'' + esc(s.logo_url) + '\')' : 'background:#0F2A44') + '">' + (s.logo_url ? '' : LOGO(size * 0.62, '#1BB5B0', '#fff', '#1BB5B0')) + '</span>';
  A.logoBox = logoBox;
  function isOpenNow(s) { return A.shopOpenNow(s) }
  A.orderDueC = o => !o.scheduled_for || Date.now() >= new Date(o.scheduled_for).getTime() - ((o.prep_minutes || 15) + 15) * 6e4;

  async function ensureAddress() {
    if (S.address) return S.address;
    const ads = await A.api.addresses(); if (ads.length) { S.address = ads[0]; A.store.set('address', S.address) }
    return S.address;
  }

  // ───────── الرئيسية ─────────
  A.route('/home', async () => {
    if (S.role !== 'customer') A.setRole('customer');
    A.view('<div class="pad" style="padding-top:16px"><div class="skel" style="height:48px"></div><div class="skel mt" style="height:52px"></div><div class="skel mt" style="height:168px"></div></div>', 'customer');
    const addr = await ensureAddress();
    const [shops, promos, banners] = await Promise.all([A.api.shops(), A.api.promos().catch(() => []), A.api.banners().catch(() => [])]);
    let cat = A.store.get('homeCat', 'all'), qtxt = '', root = null;
    const card = s => {
      const rt = rating(s), open = isOpenNow(s);
      return '<a href="#/shop/' + s.id + '" class="row" style="gap:12px;padding:10px;border-radius:22px;background:#fff;box-shadow:var(--shadow);text-decoration:none;color:inherit;' + (open ? '' : 'opacity:.6') + '">' +
        logoBox(s, 72, 20) + '<span class="grow"><span class="t" style="display:block;font-size:19px">' + esc(s.name) + '</span>' +
        '<span class="small muted">' + A.TYPES[s.type] + (rt ? ' · ' + I('star', 13, '#C9A227', 2.4) + ' <span class="num">' + rt + '</span>' : '') + '</span>' +
        '<span class="row" style="gap:6px;margin-top:4px">' + (open ? '<span class="pill mint">' + I('clock', 14, '#0B7F7B') + '<span class="num">' + (s.prep_minutes + 8) + '</span> د</span>' : '<span class="pill sand">' + esc(A.closedText(s)) + '</span>') +
        '<span class="pill sand">' + I('scooter', 14) + '<span class="num">' + fmt(feeFor(addr && addr.lat, addr && addr.lng)) + '</span></span></span></span>' + I('chev', 20, '#9FB3C4', 2.4) + '</a>';
    };
    const nz = t => String(t || '').toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652\u0640]/g, '');
    let sTimer = null;
    const runSearch = async () => {
      const box = A.$('#sr', root); if (!box) return;
      if (qtxt.length < 2) { box.innerHTML = ''; return }
      const t = qtxt; let r = null; try { r = await A.api.search(t) } catch (e) { }
      if (t !== qtxt || !r) return;
      const ps = r.products || [];
      clearTimeout(A._trkS); A._trkS = setTimeout(() => { if (t === qtxt) A.track(ps.length || (r.shops || []).length ? 'search' : 'search0', t) }, 1500);
      box.innerHTML = ps.length ? '<p class="lbl" style="margin-top:14px">مواد بالمحلات <span class="num">' + ps.length + '</span></p><div class="card" style="padding:2px 14px">' + ps.map(p => '<button type="button" data-sp="' + p.id + '" data-ss="' + p.shop_id + '" class="row" style="width:100%;border:0;background:none;text-align:right;color:inherit;gap:12px;padding:10px 0;border-bottom:1px solid #F0EBE1;' + (p.available ? '' : 'opacity:.55') + '">' +
        (p.image_url ? '<span class="photo" style="flex:none;width:54px;height:54px;border-radius:14px;background-image:url(\'' + esc(p.image_url) + '\')"></span>' : '<span class="ico" style="flex:none;width:54px;height:54px;border-radius:14px">' + I('bag', 24, '#0B7F7B') + '</span>') +
        '<span class="grow" style="min-width:0"><b style="display:block">' + esc(p.name) + '</b><span class="small muted">' + esc(p.shop_name || '') + '</span>' + (p.available ? '' : ' <span class="pill sand" style="height:22px;font-size:11px">خلصانة</span>') + '</span><b class="small" style="color:#0B7F7B;white-space:nowrap">' + money(p.price) + '</b></button>').join('') + '</div>'
        : (!(r.shops || []).length ? '<p class="small muted" style="margin:12px 2px 0">ما لگينا «' + esc(t) + '» — جرّب كلمة ثانية</p>' : '');
    };
    const draw = () => {
      const nq = nz(qtxt);
      const list = shops.filter(s => (cat === 'all' || s.type === cat) && (!nq || nz(s.name).includes(nq)))
        .sort((a, b) => (isOpenNow(b) - isOpenNow(a)) || (a.sort - b.sort));
      A.$('#list', root).innerHTML = list.length ? list.map(card).join('') : '<div class="empty">' + LOGO(70, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t3">ماكو محلات هنا بعد</p><p class="small">قريباً تنضاف محلات أكثر</p></div>';
      A.$$('[data-cat]', root).forEach(b => b.querySelector('span').style.background = b.dataset.cat === cat ? '#1BB5B0' : '#0F2A44');
    };
    const feat = promos.filter(p => p.featured)[0];
    root = A.view(
      '<div style="padding:16px 20px 0" class="col">' +
      '<div class="row between"><button id="addr" class="row" style="border:0;background:none;padding:0;text-align:right"><span class="ico" style="width:48px;height:48px;border-radius:16px">' + I('pin', 24, '#0B7F7B') + '</span>' +
      '<span class="col" style="gap:0"><span class="small muted">التوصيل إلى</span><span class="t row" style="font-size:21px;gap:4px">' + esc(addr ? addr.label : 'حدّد مكانك') + I('down', 18) + '</span></span></button>' +
      '<a href="#/orders" class="ico" style="width:48px;height:48px;border-radius:16px" aria-label="طلباتي">' + I('receipt', 24, '#0B7F7B') + '</a></div>' +
      '<label class="field" style="height:52px;border-radius:18px">' + I('search', 22, '#4A5F74') + '<input id="q" type="search" placeholder="ابحث عن محل أو أكلة أو غرض"></label><div id="sr"></div><div id="erh"></div></div>' +
      '<div class="scroll-x" style="gap:12px;padding-top:16px;padding-bottom:4px">' + CATS.map(([k, t, ic]) => '<button type="button" data-cat="' + k + '" style="flex:none;width:72px;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;font-weight:600"><span style="width:72px;height:72px;border-radius:22px;background:#0F2A44;display:flex;align-items:center;justify-content:center">' + I(ic, 30, '#fff') + '</span>' + t + '</button>').join('') + '</div>' +
      (banners.length ? '<div class="pad mt"><div id="bn" style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:26px">' + banners.map(b => {
        const inner = '<span style="position:absolute;inset:0;background:#0F2A44 url(\'' + esc(b.image_url) + '\') center/cover"></span>' + (b.title || b.sub ? '<span style="position:absolute;inset:auto 0 0 0;padding:16px 18px;background:linear-gradient(transparent,rgba(15,42,68,.86));text-align:right">' + (b.title ? '<b class="t" style="display:block;font-size:22px">' + esc(b.title) + '</b>' : '') + (b.sub ? '<span class="small" style="color:#CFEFEC">' + esc(b.sub) + '</span>' : '') + '</span>' : '');
        const st = 'flex:none;width:100%;aspect-ratio:2/1;scroll-snap-align:center;border-radius:26px;position:relative;overflow:hidden;display:block;color:#fff;text-decoration:none;border:0;padding:0';
        return b.link_type === 'shop' ? '<a href="#/shop/' + esc(b.link) + '" style="' + st + '">' + inner + '</a>' : b.link_type === 'url' ? '<a href="' + esc(b.link) + '" target="_blank" rel="noopener" style="' + st + '">' + inner + '</a>' : b.link_type === 'type' ? '<button type="button" data-btype="' + esc(b.link) + '" style="' + st + '">' + inner + '</button>' : '<div style="' + st + '">' + inner + '</div>';
      }).join('') + '</div>' + (banners.length > 1 ? '<div class="row" style="justify-content:center;gap:6px;margin-top:8px">' + banners.map((b, i) => '<span data-bd="' + i + '" style="width:' + (i ? 7 : 18) + 'px;height:7px;border-radius:9px;background:' + (i ? '#CFD8DF' : '#1BB5B0') + ';transition:all .2s"></span>').join('') + '</div>' : '') + '</div>' :
      '<div class="pad mt"><div style="position:relative;overflow:hidden;height:150px;border-radius:26px;background:#0F2A44;padding:22px;display:flex;flex-direction:column;justify-content:center;gap:10px;color:#fff">' +
      '<div class="watermark" style="left:-40px;top:-30px;opacity:.14">' + LOGO(190, '#1BB5B0', '#1BB5B0', '#1BB5B0') + '</div>' +
      (feat ? '<p class="t" style="font-size:24px;position:relative">' + esc(feat.badge) + ' · ' + esc(feat.shops && feat.shops.name || '') + '</p><p class="small" style="margin:0;color:#CFEFEC;position:relative">' + esc(feat.line || '') + '</p><a href="#/shop/' + feat.shop_id + '" class="btn tq sm" style="position:relative;align-self:flex-start;height:38px;border-radius:999px;text-decoration:none">اطلب هسه ' + I('fwd', 16, '#0F2A44', 2.4) + '</a>'
        : '<p class="t" style="font-size:24px;position:relative">مسواگ البيت كله هنا</p><p class="small" style="margin:0;color:#CFEFEC;position:relative">من محلات عانة، لباب بيتك</p>') + '</div></div>') +
      (promos.length ? '<div style="margin-top:20px;padding:18px 0 18px;background:var(--mint);border-radius:30px 30px 0 0"><div class="pad row between"><div><h2 class="t t2">عروض الأسبوع</h2><p class="small" style="margin:0;color:#2B4257">خصومات من محلات عانة</p></div><a href="#/offers" class="ico" style="background:#fff;border-radius:999px" aria-label="كل العروض">' + I('chev', 20, '#0F2A44', 2.4) + '</a></div>' +
        '<div class="scroll-x" style="gap:12px;margin-top:12px">' + promos.map(p => '<a href="#/shop/' + p.shop_id + '" class="row" style="flex:none;width:280px;height:96px;border-radius:22px;background:#fff;padding:8px;text-decoration:none;color:inherit">' + logoBox(p.shops || {}, 80, 16) + '<span class="grow"><span class="pill navy" style="color:#1BB5B0">' + esc(p.badge) + '</span><span class="t" style="display:block;font-size:17px;margin-top:4px">' + esc(p.shops && p.shops.name || '') + '</span><span class="tiny muted">' + esc(p.line || '') + '</span></span></a>').join('') + '</div></div>' : '') +
      '<div class="pad" style="padding:18px 20px 20px;' + (promos.length ? 'background:var(--mint);' : '') + '"><h2 class="t t2">كل المحلات</h2><div id="list" class="col" style="gap:12px;margin-top:12px"></div></div>', 'customer');
    A.errandTiles && A.errandTiles(A.$('#erh', root));
    root.addEventListener('click', e => { const b = e.target.closest('[data-sp]'); if (!b) return; A.store.set('openProd', b.dataset.sp); A.go('/shop/' + b.dataset.ss) });
    const R = sel => A.$(sel, root);
    A.$$('[data-cat]', root).forEach(b => b.onclick = () => { cat = b.dataset.cat; A.store.set('homeCat', cat); draw() });
    R('#q').oninput = e => { qtxt = e.target.value.trim(); draw(); clearTimeout(sTimer); sTimer = setTimeout(runSearch, 300) };
    R('#addr').onclick = () => addressSheet().then(() => A.render());
    A.$$('[data-btype]', root).forEach(b => b.onclick = () => { cat = b.dataset.btype; A.store.set('homeCat', cat); draw(); const l = A.$('#list', root); if (l) l.scrollIntoView({ behavior: 'smooth', block: 'start' }) });
    const bn = R('#bn');
    if (bn && banners.length > 1) {
      const idx = () => Math.round(Math.abs(bn.scrollLeft) / bn.clientWidth);
      const dots = () => { const k = idx(); A.$$('[data-bd]', root).forEach((d, i) => { d.style.width = i === k ? '18px' : '7px'; d.style.background = i === k ? '#1BB5B0' : '#CFD8DF' }) };
      bn.addEventListener('scroll', () => dots(), { passive: true });
      const t = setInterval(() => { if (!document.body.contains(bn)) return clearInterval(t); const k = (idx() + 1) % banners.length; const w = bn.clientWidth + 12; bn.scrollTo({ left: (getComputedStyle(bn).direction === 'rtl' ? -1 : 1) * k * w, behavior: 'smooth' }) }, 4500);
      A.onLeave(() => clearInterval(t));
    }
    draw();
  });

  // ───────── العناوين ─────────
  async function addressSheet() {
    const ads = await A.api.addresses();
    return new Promise(res => {
      A.sheet('<h2 class="t t2">وين نوصّلك؟</h2><div class="col mt">' + ads.map(a => '<button class="card row" data-a="' + a.id + '" style="border:0;text-align:right;box-shadow:inset 0 0 0 ' + (S.address && S.address.id === a.id ? '2px #0B7F7B' : '1.5px #ECE6DA') + '"><span class="ico">' + I('pin', 20, '#0B7F7B') + '</span><span class="grow"><b>' + esc(a.label) + '</b><br><span class="small muted">' + esc(a.landmark || '') + '</span></span>' + (S.address && S.address.id === a.id ? I('check', 20, '#0B7F7B', 2.6) : '') + '</button>').join('') +
        '<button class="btn line" data-new>' + I('plus', 20, '#0B7F7B') + 'عنوان جديد</button></div>', (el, close) => {
          A.$$('[data-a]', el).forEach(b => b.onclick = () => { S.address = ads.find(a => a.id === b.dataset.a); A.store.set('address', S.address); close(); res(S.address) });
          A.$('[data-new]', el).onclick = async () => {
            close();
            const p = await A.pickLocation(S.address && S.address.lat, S.address && S.address.lng, 'حط الدبوس على البيت');
            if (!p) return res(null);
            A.sheet('<h2 class="t t2">شنو اسمه؟</h2><div class="col mt"><label class="field">' + I('tag', 20, '#0B7F7B') + '<input id="lb" placeholder="مثلاً: بيت أهلي، الشغل" value="البيت"></label><label class="field">' + I('flag', 20, '#0B7F7B') + '<input id="lm" placeholder="علامة قريبة"></label><button class="btn" id="sv">احفظ</button></div>', (e2, c2) => {
              A.$('#sv', e2).onclick = async () => {
                try { const a = await A.api.addAddress({ label: A.$('#lb', e2).value.trim() || 'البيت', landmark: A.$('#lm', e2).value.trim() || null, lat: p[0], lng: p[1] }); S.address = a; A.store.set('address', a); c2(); res(a) } catch (e) { A.fail(e) }
              };
            });
          };
        });
    });
  }
  A.addressSheet = addressSheet;

  // ───────── صفحة المحل ─────────
  A.route('/shop/:id', async ({ id }) => {
    A.view('<div class="skel" style="height:250px;border-radius:0"></div><div class="pad mt"><div class="skel" style="height:60px"></div><div class="skel mt" style="height:300px"></div></div>', false);
    const shop = await A.api.shopById(id);
    if (!shop) { A.toast('المحل مو موجود', true); return A.go('/home', true) }
    const addr = await ensureAddress();
    const { cats, prods } = await A.api.menu(id);
    const promos = (await A.api.promos().catch(() => [])).filter(p => p.shop_id === id);
    A.track('shop', id);
    const [cpsAll, stAll] = await Promise.all([A.api.myCoupons(id).catch(() => []), A.api.myStamps(id).catch(() => null)]);
    const shopCps = (cpsAll || []).sort((a, b) => (b.shop_id === id) - (a.shop_id === id)).slice(0, 4);
    const shopStamp = stAll && stAll.every && stAll.shops && stAll.shops[0] ? Object.assign({ every: stAll.every }, stAll.shops[0]) : null;
    const groups = cats.map(c => ({ c, items: prods.filter(p => p.category_id === c.id) })).filter(g => g.items.length);
    const loose = prods.filter(p => !p.category_id || !cats.find(c => c.id === p.category_id));
    if (loose.length) groups.push({ c: { id: 'x', name: 'ثانية' }, items: loose });
    let curCat = groups.length ? groups[0].c.id : null;
    const qty = pid => S.cart.shopId === id ? A.cartQtyOf(pid) : 0;
    const ctl = p => {
      if (!p.available) return '<span class="pill sand">خلصانة</span>';
      const n = qty(p.id);
      if (A.hasOpts(p)) return '<button class="add" data-o="' + p.id + '" aria-label="اختار وأضف" style="' + (n ? 'width:auto;padding:0 12px;gap:4px' : '') + '">' + (n ? '<span class="num" style="font-weight:800">' + n + '</span>' : '') + I('plus', 20, '#fff', 2.6) + '</button>';
      return n ? '<div class="ctr"><button data-m="' + p.id + '" aria-label="نقّص">' + I('minus', 18, '#fff', 2.6) + '</button><span class="num" style="min-width:18px;text-align:center">' + n + '</span><button data-p="' + p.id + '" aria-label="زيد">' + I('plus', 18, '#fff', 2.6) + '</button></div>'
        : '<button class="add" data-p="' + p.id + '" aria-label="أضف">' + I('plus', 20, '#fff', 2.6) + '</button>';
    };
    const prodCard = p => '<div class="card" style="padding:0;overflow:hidden;' + (p.available ? '' : 'opacity:.55') + '">' +
      (p.image_url ? '<div class="photo" data-open="' + p.id + '" style="height:120px;background-image:url(\'' + esc(p.image_url) + '\')"></div>' : '') +
      '<div class="row between" style="padding:12px"><div class="grow" data-open="' + p.id + '"><p style="margin:0;font-size:15px;font-weight:600">' + esc(p.name) + '</p>' + (p.description ? '<p class="tiny muted" style="margin:2px 0">' + esc(p.description) + '</p>' : '') +
      '<p style="margin:0;font-size:14px;font-weight:700;color:#0B7F7B">' + ((p.options || []).some(g => g.t === 'size') ? 'من ' : '') + money(p.price) + (p.was_price > p.price ? ' <s class="tiny muted num" style="font-weight:500">' + fmt(p.was_price) + '</s> <span class="pill orange" style="height:22px;padding:0 7px;font-size:11px;vertical-align:middle"><span dir="ltr" class="num">-' + Math.round((p.was_price - p.price) / p.was_price * 100) + '%</span></span>' : '') + '</p>' + (A.hasOpts(p) ? '<p class="tiny muted" style="margin:2px 0 0">' + p.options.map(g => esc(g.name)).join(' · ') + '</p>' : '') + '</div><span data-ctl="' + p.id + '">' + ctl(p) + '</span></div></div>';
    const open = isOpenNow(shop), rt = rating(shop);
    const el = A.view(
      '<div style="position:relative;height:230px;' + (shop.cover_url ? 'background:#0F2A44 url(\'' + esc(shop.cover_url) + '\') center/cover' : 'background:#0F2A44') + ';overflow:hidden">' +
      (shop.cover_url ? '' : '<div class="watermark" style="right:-60px;top:-40px;opacity:.12">' + LOGO(300, '#1BB5B0', '#1BB5B0', '#1BB5B0') + '</div>') +
      '<div class="row between" style="position:absolute;top:14px;left:16px;right:16px"><button class="icon-btn white" id="bk" aria-label="رجوع">' + I('back', 20) + '</button></div></div>' +
      '<div style="position:relative;margin-top:-34px;background:#fff;border-radius:30px 30px 0 0;padding:14px 16px 0">' +
      '<div style="position:absolute;top:-38px;right:18px;border:4px solid #fff;border-radius:24px;box-shadow:0 6px 16px rgba(15,42,68,.15)">' + logoBox(shop, 72, 20) + '</div>' +
      '<div style="padding-right:94px;min-height:50px"><h1 class="t t2">' + esc(shop.name) + '</h1><p class="small muted" style="margin:0">' + A.TYPES[shop.type] + (rt ? ' · ★ <span class="num">' + rt + '</span>' : '') + '</p></div>' +
      '<div class="row wrap mt" style="gap:6px">' + (open ? '<span class="pill mint" style="height:36px;border-radius:12px;font-size:13px"><span style="width:8px;height:8px;border-radius:50%;background:#1BB5B0"></span>مفتوح</span>' : '<span class="pill orange" style="height:36px;border-radius:12px;font-size:13px">' + esc(A.closedText(shop)) + '</span>') +
      (shop.open_time ? '<span class="pill sand" style="height:36px;border-radius:12px;font-size:13px">' + esc(A.hoursText(shop)) + '</span>' : '') +
      '<span class="pill sand" style="height:36px;border-radius:12px;font-size:13px">' + I('clock', 16) + '<span class="num">' + (shop.prep_minutes + 8) + '</span> دقيقة</span>' +
      '<span class="pill sand" style="height:36px;border-radius:12px;font-size:13px">' + I('scooter', 16) + 'التوصيل <span class="num">' + fmt(feeFor(addr && addr.lat, addr && addr.lng)) + '</span></span></div>' +
      (promos.length ? '<div class="row between mt" style="height:52px;border-radius:16px;background:#1BB5B0;padding:0 14px 0 8px"><span class="row" style="font-weight:600">' + I('tag', 20, '#0F2A44') + esc(promos[0].badge) + (promos[0].line ? ' · ' + esc(promos[0].line) : '') + '</span></div>' : '') +
      (shopCps.length ? '<div class="scroll-x" style="gap:8px;margin:10px -20px 0;padding:0 20px">' + shopCps.map(c => '<span class="row" style="flex:none;gap:8px;height:44px;padding:0 14px;border-radius:14px;background:#0F2A44;color:#fff;font-weight:600;font-size:14px">' + (c.kind === 'free' ? '🛵' : '🎟') + ' ' + esc(c.text) + (c.min_order ? ' <span class="tiny" style="color:#B9CCDB">من ' + fmt(c.min_order) + '</span>' : '') + (c.code ? ' <b class="num" dir="ltr" style="color:#1BB5B0">' + esc(c.code) + '</b>' : ' <span class="tiny" style="color:#1BB5B0">يتطبّق وحده</span>') + '</span>').join('') + '</div>' : '') +
      (shopStamp ? A.stampCard(shopStamp) : '') +
      '</div>' +
      (groups.length ? '<div class="row" style="align-items:flex-start;margin-top:14px;gap:14px">' +
        '<div id="rail" style="position:sticky;top:8px;width:84px;flex:none;padding:8px 6px;border-radius:24px 0 0 24px;background:#0F2A44;display:flex;flex-direction:column;gap:4px;max-height:calc(100vh - 120px);overflow:auto">' +
        groups.map(g => '<button type="button" data-cat="' + g.c.id + '" style="min-height:58px;border:0;border-radius:16px;padding:6px 4px;font-size:12px;font-weight:600;line-height:1.3;color:#fff;background:none">' + esc(g.c.name) + '</button>').join('') + '</div>' +
        '<div class="grow col" style="padding-left:16px;gap:12px">' + groups.map(g => '<h2 class="t t3" id="g-' + g.c.id + '" style="scroll-margin-top:12px">' + esc(g.c.name) + '</h2>' + g.items.map(prodCard).join('')).join('') + '</div></div>'
        : '<div class="empty">' + LOGO(70, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t3">المنيو بعده فارغ</p></div>') +
      '<div id="bar"></div>', false);
    A.$('#bk', el).onclick = () => history.length > 1 ? history.back() : A.go('/home');
    const paintRail = () => A.$$('[data-cat]', el).forEach(b => { const on = b.dataset.cat === curCat; b.style.background = on ? '#1BB5B0' : 'none'; b.style.color = on ? '#0F2A44' : '#fff' });
    A.$$('[data-cat]', el).forEach(b => b.onclick = () => { curCat = b.dataset.cat; paintRail(); const h = A.$('#g-' + curCat, el); h && h.scrollIntoView({ behavior: 'smooth', block: 'start' }) });
    paintRail();
    const bar = () => {
      const n = S.cart.shopId === id ? A.cartCount() : 0;
      const tot = n ? Object.values(S.cart.items).reduce((a, it) => a + it.price * it.qty, 0) : 0;
      A.$('#bar', el).innerHTML = n ? '<a href="#/cart" class="row between" style="position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:calc(min(480px,100%) - 28px);height:64px;border-radius:22px;background:#0F2A44;color:#fff;padding:0 10px 0 18px;text-decoration:none;z-index:40;box-shadow:0 10px 24px rgba(15,42,68,.3)">' +
        '<span class="row"><span class="num" style="width:36px;height:36px;border-radius:12px;background:#1BB5B0;color:#0F2A44;display:flex;align-items:center;justify-content:center;font-weight:700">' + n + '</span><b>شوف السلة</b></span><b>' + money(tot) + '</b></a>' : '';
      el.style.paddingBottom = n ? '100px' : '';
    };
    const change = async (pid, d, sel) => {
      const p = prods.find(x => x.id === pid);
      if (!shop.is_open) return A.toast('المحل مسدود هسه', true);
      if (!open && d > 0 && !A.cartCount()) A.toast('المحل مسدود هسه — تگدر تحجز طلبك لوقت يفتح');
      if (!A.cartAdd(shop, p, d, sel)) {
        if (!(await A.ask('السلة بيها من محل ثاني', 'نفرّغها ونبدي من «' + shop.name + '»؟', 'إي، فرّغها'))) return;
        A.cartClear(); A.cartAdd(shop, p, d, sel);
      }
      if (sel) A.toast('انضافت للسلة ✓');
      A.$$('[data-ctl="' + pid + '"]', el).forEach(x => x.innerHTML = ctl(p)); bind(); bar();
    };
    // الأكلة اللي بيها أحجام/نكهات/أنواع/إضافات: ورقة يختار منها الزبون
    const optSheet = p => {
      if (!shop.is_open) return A.toast('المحل مسدود هسه', true);
      A.optionSheet(p, { btn: 'أضف للسلة', onDone: (n, sel) => change(p.id, n, sel) });
    };
    const bind = () => {
      A.$$('[data-p]', el).forEach(b => b.onclick = () => change(b.dataset.p, 1));
      A.$$('[data-m]', el).forEach(b => b.onclick = () => change(b.dataset.m, -1));
      A.$$('[data-o]', el).forEach(b => b.onclick = () => optSheet(prods.find(x => x.id === b.dataset.o)));
    };
    A.$$('[data-open]', el).forEach(x => x.onclick = () => {
      const p = prods.find(y => y.id === x.dataset.open);
      if (A.hasOpts(p) && p.available) return optSheet(p);
      A.sheet((p.image_url ? '<div class="photo" style="height:200px;border-radius:20px;background-image:url(\'' + esc(p.image_url) + '\')"></div>' : '') + '<h2 class="t t2 mt">' + esc(p.name) + '</h2>' + (p.description ? '<p class="muted">' + esc(p.description) + '</p>' : '') + '<p class="t t3" style="color:#0B7F7B">' + money(p.price) + '</p>' +
        (p.available ? '<button class="btn mt" data-add>أضف للسلة</button>' : '<p class="pill sand">خلصانة هسه</p>'), (e2, c2) => { const b = A.$('[data-add]', e2); if (b) b.onclick = () => { c2(); change(p.id, 1) } });
    });
    bind(); bar();
    // جاي من البحث: افتح المادة
    const op = A.store.get('openProd', null);
    if (op) { A.store.del('openProd'); const x = A.$('[data-open="' + op + '"]', el); if (x) { x.scrollIntoView({ block: 'center' }); setTimeout(() => x.click(), 350) } }
  });

  // ───────── السلة ─────────
  A.route('/cart', async () => {
    const items = Object.values(S.cart.items || {});
    if (!items.length) {
      A.view('<div class="pad" style="padding-top:20px"><h1 class="t t1">السلة</h1></div><div class="empty">' + LOGO(90, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t2">السلة فارغة</p><p>اختار محل وأضف اللي يعجبك</p><a href="#/home" class="btn" style="width:auto;display:inline-flex;margin-top:12px;text-decoration:none">روح للمحلات</a></div>', 'customer');
      return;
    }
    const addr = await ensureAddress();
    const shop = await A.api.shopById(S.cart.shopId);
    let note = A.store.get('cartNote', '');
    // وقت الطلب: هسه (null) أو حجز لوقت
    let when = (() => { const t = A.store.get('cartWhen', 0); return t && t > Date.now() + 20 * 6e4 && shop && A.shopOpenAt(shop, new Date(t)) ? new Date(t) : null })();
    const openNow = shop && A.shopOpenNow(shop);
    const el = A.view('<div class="spin"></div>', false);
    A.track('checkout', S.cart.shopId);
    // كوبون الخصم: الكود ينحفظ ويّا السلة، والكوبونات المتاحة لهذا المحل
    let code = A.store.get('cartCode', ''), cpMsg = '', cps = [];
    try { cps = (await A.api.myCoupons(S.cart.shopId)) || [] } catch (e) { }
    const draw = async () => {
      const its = Object.values(S.cart.items || {});
      if (!its.length) return A.render();
      const ql = its.map(i => ({ product_id: i.id, qty: i.qty, opts: i.opts || [] }));
      let q = null; try { q = addr ? await A.api.quote(S.cart.shopId, ql, addr.lat, addr.lng, code) : null } catch (e) { }
      if (q && q.coupon_err && code) { cpMsg = q.coupon_err; code = ''; A.store.del('cartCode'); try { q = await A.api.quote(S.cart.shopId, ql, addr.lat, addr.lng) } catch (e) { } }
      const sub = its.reduce((a, i) => a + i.price * i.qty, 0);
      const fee = q ? q.delivery_fee : feeFor(addr && addr.lat, addr && addr.lng);
      const svc = q ? q.service_fee : Number(S.settings.service_fee || 250);
      const disc = q ? q.discount || 0 : 0, cpn = q && q.coupon, sOff = q ? q.stamp_off || 0 : 0, cOff = disc - sOff, stp = q && q.stamp;
      const total = sub + fee + svc - disc;
      const cpChips = cps.filter(c => c.code && (!cpn || cpn.code !== c.code));
      const cpBox = '<p class="lbl mt">كوبون الخصم</p>' +
        (cpn && cpn.auto ? '<div class="row" style="gap:10px;padding:12px 14px;border-radius:18px;background:#E3F6F4;margin-bottom:8px"><span style="font-size:20px">🎉</span><span class="grow small"><b>' + esc(cpn.title) + '</b><br>وفّرت ' + money(cOff) + '</span></div>' : '') +
        (cpn && !cpn.auto ? '<div class="card flat row" style="background:#E3F6F4"><span class="ico" style="background:#fff">' + I('tag', 20, '#0B7F7B') + '</span><span class="grow"><b class="num" dir="ltr">' + esc(cpn.code) + '</b><br><span class="small" style="color:#0B7F7B;font-weight:600">' + esc(cpn.title) + ' — وفّرت ' + money(cOff) + '</span></span><button type="button" class="link" id="cprm" style="color:#C2410C">شيله</button></div>'
          : '<div class="row" style="gap:8px"><label class="field grow" style="height:52px">' + I('tag', 20, '#4A5F74') + '<input id="cpi" placeholder="اكتب الكود" maxlength="16" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase"></label><button type="button" class="btn sm" id="cpa" style="width:auto;height:52px;padding:0 20px">طبّق</button></div>' +
            (cpMsg ? '<p class="small" style="color:#C2410C;margin:6px 2px 0;font-weight:600">' + esc(cpMsg) + '</p>' : '') +
            (cpChips.length ? '<div class="scroll-x" style="gap:8px;margin:8px -20px 0;padding:0 20px 2px">' + cpChips.map(c => '<button type="button" class="chip" data-cp="' + esc(c.code) + '" style="flex:none">' + I('tag', 14, '#0B7F7B') + ' <b class="num" dir="ltr">' + esc(c.code) + '</b> · ' + esc(c.text) + (c.min_order ? ' <span class="tiny muted">(من ' + fmt(c.min_order) + ')</span>' : '') + '</button>').join('') + '</div>' : ''));
      A.$('#app').innerHTML = '<div class="page nonav">' +
        '<div class="hdr-navy" style="padding-bottom:28px"><div class="row between"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button><span class="small muted">' + esc(S.cart.shopName) + '</span></div>' +
        '<h1 class="t t1 mt">سلتك</h1><p class="muted" style="margin:2px 0 0"><span class="num">' + A.cartCount() + '</span> غرض</p></div>' +
        '<div class="pad col" style="gap:10px;margin-top:16px">' + its.map((i, ix) => '<div class="row" style="padding:10px;border-radius:20px;background:var(--sand2)">' +
          (i.image ? '<span class="photo" style="width:56px;height:56px;border-radius:16px;flex:none;background-image:url(\'' + esc(i.image) + '\')"></span>' : '<span class="ico" style="width:56px;height:56px;border-radius:16px">' + I('bag', 24, '#0B7F7B') + '</span>') +
          '<span class="grow"><b>' + esc(i.name) + '</b>' + (i.label ? '<br><span class="tiny muted">' + esc(i.label) + '</span>' : '') + '<br><span class="small" style="color:#0B7F7B;font-weight:700">' + money(i.price * i.qty) + '</span></span>' +
          '<div class="ctr"><button data-m="' + ix + '" aria-label="نقّص">' + I('minus', 18, '#fff', 2.6) + '</button><span class="num" style="min-width:18px;text-align:center">' + i.qty + '</span><button data-p="' + ix + '" aria-label="زيد">' + I('plus', 18, '#fff', 2.6) + '</button></div></div>').join('') +
        '<a href="#/shop/' + S.cart.shopId + '" class="link" style="align-self:flex-start;padding:4px 0">+ أضف أكثر من ' + esc(S.cart.shopName) + '</a></div>' +
        '<div class="pad mt"><p class="lbl">التوصيل إلى</p><button id="adr" class="card row" style="width:100%;border:0;text-align:right"><span class="ico">' + I('pin', 20, '#0B7F7B') + '</span><span class="grow"><b>' + esc(addr ? addr.label : 'حدّد مكانك') + '</b><br><span class="small muted">' + esc(addr && addr.landmark || 'اضغط حتى تغيّر') + '</span></span><span class="small" style="color:#0B7F7B;font-weight:600">غيّر</span></button>' +
        '<p class="lbl mt">ملاحظة للمحل</p><textarea class="area" id="nt" placeholder="مثلاً: بلا بصل، زيد صلصة" maxlength="200">' + esc(note) + '</textarea>' +
        '<p class="lbl mt">الدفع</p><div class="card flat row"><span class="ico" style="background:#fff">' + I('wallet', 20, '#0B7F7B') + '</span><span class="grow"><b>كاش</b><br><span class="small muted">تدفع للسائق من يوصلك</span></span>' + I('check', 20, '#0B7F7B', 2.6) + '</div>' + cpBox +
        (stp && stp.free ? '<div class="row mt" style="gap:10px;padding:12px 14px;border-radius:18px;background:#0F2A44;color:#fff"><span style="font-size:22px">🎟</span><span class="grow small"><b style="color:#1BB5B0">كارت الختم مكتمل!</b><br>هذا الطلب توصيله ببلاش — وفّرت ' + money(sOff) + '</span></div>'
          : stp && stp.every ? '<p class="tiny muted" style="margin:10px 2px 0">🎟 كارت الختم: <span class="num">' + stp.n + '</span>/<span class="num">' + stp.every + '</span> — ' + A.stampLeftText(stp.every, stp.n, false) + '</p>' : '') +
        '<div class="card mt col" style="gap:8px"><div class="row between"><span class="muted">الأكل</span><b>' + money(sub) + '</b></div><div class="row between"><span class="muted">التوصيل' + (sOff ? ' <span class="tiny" style="color:#0B7F7B;font-weight:700">🎟 كارت الختم</span>' : '') + '</span>' + (sOff ? '<b><s class="muted num" style="font-weight:500">' + fmt(fee) + '</s> <span style="color:#0B7F7B">ببلاش</span></b>' : '<b>' + money(fee) + '</b>') + '</div><div class="row between"><span class="muted">رسوم الخدمة</span><b>' + money(svc) + '</b></div>' +
        (cOff ? '<div class="row between" style="color:#0B7F7B"><span style="font-weight:600">' + (cpn && cpn.auto ? esc(cpn.title) : 'خصم الكوبون') + '</span><b>−' + money(cOff) + '</b></div>' : '') +
        '<div style="height:1px;background:var(--line)"></div><div class="row between"><b>المجموع</b><b class="t" style="font-size:22px">' + money(total) + '</b></div></div>' +
        (shop && shop.is_open ? '<p class="lbl mt">شوكت يوصلك؟</p><button id="wh" class="card row" style="width:100%;border:0;text-align:right;' + (!when && !openNow ? 'box-shadow:inset 0 0 0 2px #E08A2E' : '') + '"><span class="ico" style="' + (when ? 'background:#FBF3D9' : '') + '">' + (when ? '<span style="font-size:20px">📅</span>' : I('scooter', 20, '#0B7F7B')) + '</span><span class="grow"><b>' + (when ? esc(A.whenText(when)) : openNow ? 'هسه، بأسرع وقت' : 'المحل مسدود هسه') + '</b><br><span class="small muted">' + (when ? 'طلب محجوز — المحل يجهزه على الوقت' : openNow ? 'تگدر تحجز لوقت ثاني' : 'دوس واختار وقت يكون مفتوح') + '</span></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</button>' : '') +
        (shop && !shop.is_open ? '<p class="pill orange mt" style="height:auto;padding:10px 14px;font-size:14px">المحل مسدود هسه، ما يگدر ياخذ طلبات</p>' : '') +
        '<button class="btn mt2" id="go" style="height:64px;justify-content:space-between;padding:0 22px"' + (shop && !shop.is_open ? ' disabled' : '') + '><span>' + (when ? 'احجز الطلب' : 'أكّد الطلب') + '</span><span class="num">' + fmt(total) + ' د.ع</span></button></div></div>';
      const root = A.$('#app');
      A.$('#bk', root).onclick = () => history.length > 1 ? history.back() : A.go('/home');
      const keyOf = i => Object.keys(S.cart.items).find(k => S.cart.items[k] === i);
      A.$$('[data-p]', root).forEach(b => b.onclick = () => { const it = its[+b.dataset.p]; it.qty = Math.min(99, it.qty + 1); A.cartSave(); draw() });
      A.$$('[data-m]', root).forEach(b => b.onclick = () => { const it = its[+b.dataset.m]; it.qty--; if (it.qty <= 0) delete S.cart.items[keyOf(it)]; if (!Object.keys(S.cart.items).length) A.cartClear(); else A.cartSave(); draw() });
      A.$('#nt', root).oninput = e => { note = e.target.value; A.store.set('cartNote', note) };
      const useCode = c => { c = String(c || '').trim().toUpperCase(); if (!c) return A.toast('اكتب الكود', true); code = c; cpMsg = ''; A.store.set('cartCode', c); draw() };
      const cpa = A.$('#cpa', root); if (cpa) cpa.onclick = () => useCode(A.$('#cpi', root).value);
      const cpi = A.$('#cpi', root); if (cpi) cpi.onkeydown = e => { if (e.key === 'Enter') useCode(cpi.value) };
      A.$$('[data-cp]', root).forEach(b => b.onclick = () => useCode(b.dataset.cp));
      const cprm = A.$('#cprm', root); if (cprm) cprm.onclick = () => { code = ''; cpMsg = ''; A.store.del('cartCode'); draw() };
      A.$('#adr', root).onclick = async () => { const a = await addressSheet(); if (a) A.render() };
      const pickW = async () => { when = await A.pickWhen(shop, when); A.store.set('cartWhen', when ? when.getTime() : 0); draw() };
      if (A.$('#wh', root)) A.$('#wh', root).onclick = pickW;
      A.$('#go', root).onclick = async () => {
        if (!addr) return A.toast('حدّد مكان التوصيل', true);
        if (!when && !A.shopOpenNow(shop)) { A.toast('المحل مسدود هسه — اختار وقت', true); return pickW() }
        const btn = A.$('#go', root); btn.disabled = true;
        try {
          const o = await A.api.placeOrder(S.cart.shopId, ql, { lat: addr.lat, lng: addr.lng, label: addr.label, landmark: addr.landmark }, note, when ? when.toISOString() : null, code || null);
          A.cartClear(); A.store.del('cartNote'); A.store.del('cartWhen'); A.store.del('cartCode'); A.go('/track/' + o.id, true);
        } catch (e) { A.fail(e); btn.disabled = false }
      };
    };
    draw();
  });

  // ───────── تتبّع الطلب ─────────
  const STEPS = [['accepted', 'المحل قبل طلبك'], ['ready', 'الطلب جاهز'], ['picked', 'السائق بالطريق لبيتك'], ['delivered', 'وصل']];
  const ORDER = ['pending', 'accepted', 'ready', 'picked', 'delivered'];
  A.route('/track/:id', async ({ id }) => {
    A.view('<div class="spin"></div>', false);
    let o = await A.api.orderById(id);
    if (!o) { A.toast('الطلب مو موجود', true); return A.go('/orders', true) }
    let ct = null, stc = null;
    const draw = async () => {
      if (o.driver_id && (!ct || !ct.driver_name)) { try { ct = await A.api.contacts(o.id) } catch (e) { } }
      if (o.status === 'delivered' && !stc && stc !== false) { try { const r = await A.api.myStamps(o.shop_id); stc = r && r.every && r.shops && r.shops[0] ? Object.assign({ every: r.every }, r.shops[0]) : false } catch (e) { stc = false } }
      const idx = ORDER.indexOf(o.status), dead = o.status === 'rejected' || o.status === 'cancelled';
      const t0 = new Date(o.accepted_at || o.created_at).getTime();
      const eta = o.status === 'picked' ? new Date(o.picked_at).getTime() + 8 * 6e4 : t0 + ((o.prep_minutes || 15) + 8) * 6e4;
      const left = Math.max(1, Math.round((eta - Date.now()) / 6e4));
      const total = (o.prep_minutes || 15) + 8, frac = o.status === 'delivered' ? 1 : Math.min(1, Math.max(0.05, 1 - left / total));
      const C = 2 * Math.PI * 70;
      const sched = o.status === 'pending' && o.scheduled_for && !A.orderDueC(o);
      const head = sched ? ['طلبك محجوز 📅', 'يوصلك ' + A.whenText(new Date(o.scheduled_for))] : o.status === 'pending' ? ['ننتظر المحل يقبل', o.scheduled_for ? 'محجوز لـ ' + A.whenText(new Date(o.scheduled_for)) : 'عادةً خلال دقيقة'] : o.status === 'delivered' ? ['وصل طلبك', 'بالعافية عليك'] : dead ? [o.status === 'rejected' ? 'المحل ما گدر ياخذ الطلب' : 'انلغى الطلب', o.reject_reason || 'ما راح تدفع شي'] : ['يوصلك بعد', ''];
      const ang = frac * 2 * Math.PI - Math.PI / 2, mx = 80 + 70 * Math.cos(ang), my = 80 + 70 * Math.sin(ang);
      const ring = '<svg viewBox="0 0 160 160" width="170" height="170" aria-hidden="true"><circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="12"/>' +
        '<circle cx="80" cy="80" r="70" fill="none" stroke="#1BB5B0" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - frac)) + '" transform="rotate(-90 80 80)"/>' +
        (o.status === 'delivered' || dead ? '' : '<g transform="translate(' + (mx - 14) + ' ' + (my - 14) + ')"><circle cx="14" cy="14" r="15" fill="#fff"/><g transform="translate(2 1) scale(.2)">' + LOGO(120, '#1BB5B0', '#0F2A44', '#1BB5B0').replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g></g>') + '</svg>';
      const center = o.status === 'delivered' ? I('check', 54, '#1BB5B0', 3) : dead ? I('x', 50, '#F6EEDF', 3) : o.status === 'pending' ? LOGO(70, '#1BB5B0', '#fff', '#1BB5B0') : '<span class="t num" style="font-size:52px;line-height:1">' + left + '</span><span class="small" style="color:#B9CCDB">دقيقة</span>';
      const tl = dead ? '' : STEPS.map(([st, label], i) => {
        const done = idx >= ORDER.indexOf(st), now = !done && idx === ORDER.indexOf(st) - 1;
        const ts = { accepted: o.accepted_at, ready: o.ready_at, picked: o.picked_at, delivered: o.delivered_at }[st];
        return '<div class="row" style="align-items:flex-start;gap:14px;position:relative;min-height:56px">' + (i < STEPS.length - 1 ? '<span style="position:absolute;top:30px;right:13px;width:2px;bottom:-4px;background:' + (done ? '#0B7F7B' : '#E4DCCB') + '"></span>' : '') +
          (done ? '<span style="flex:none;width:28px;height:28px;border-radius:50%;background:#0B7F7B;display:flex;align-items:center;justify-content:center">' + I('check', 16, '#fff', 3) + '</span>'
            : now ? '<span class="pulse" style="flex:none;width:28px;height:28px;border-radius:50%;background:#1BB5B0;display:flex;align-items:center;justify-content:center"><span style="width:10px;height:10px;border-radius:50%;background:#0F2A44"></span></span>'
              : '<span style="flex:none;width:28px;height:28px;border-radius:50%;border:3px solid #E4DCCB"></span>') +
          '<span class="grow"><b style="' + (done || now ? '' : 'color:#7D8E9E') + '">' + label + '</b>' + (ts ? '<br><span class="small muted">' + A.hm(ts) + '</span>' : '') + '</span></div>';
      }).join('');
      const editable = ['pending', 'accepted', 'ready'].includes(o.status);
      const expd = a => a.status === 'pending' && new Date(a.expires_at).getTime() < Date.now();
      const asks = editable ? (o.order_asks || []).filter(a => (a.status === 'pending' && !expd(a)) || (a.status === 'replied' && a.kind === 'missing')) : [];
      const itemOf = id => (o.order_items || []).find(i => i.id === id) || {};
      const timer = a => '<span class="pill sand num" style="height:28px;font-size:13px" data-exp="' + esc(a.expires_at) + '"></span>';
      const askCards = asks.map(a => {
        if (a.status === 'replied') return '<div class="card mt" style="background:#E3F6F4;box-shadow:none"><b>' + I('check', 18, '#0B7F7B', 3) + ' وصل ردّك للمحل</b><p class="small muted" style="margin:4px 0 0">عن «' + esc(itemOf(a.item_id).name) + '»: «' + esc(a.reply) + '»</p></div>';
        const alt = a.prod_name ? '<div class="row" style="padding:10px 12px;border-radius:16px;background:#fff;margin-top:10px"><span class="grow"><span class="small muted">' + (a.kind === 'add' ? 'المادة' : 'البديل') + '</span><br><b>' + esc(a.prod_name) + '</b>' + (a.prod_options ? ' <span class="small muted">(' + esc(a.prod_options) + ')</span>' : '') + ' <span class="num">×' + a.prod_qty + '</span>' + (a.custom ? '<br><span class="tiny muted">مو بالقائمة — السعر كتبه المحل</span>' : '') + '</span><b style="color:#0B7F7B">' + money(a.prod_price * a.prod_qty) + '</b></div>' : '';
        const reply = '<div class="row mt" style="gap:8px"><label class="field grow" style="background:#fff;height:50px"><input data-rt="' + a.id + '" placeholder="اكتب للمحل" maxlength="300"></label><button class="btn sm" data-rs="' + a.id + '" style="width:auto;height:50px">دز</button></div>';
        if (a.kind === 'missing') return '<div class="card mt" style="box-shadow:inset 0 0 0 2px #C2410C,var(--shadow)"><div class="row between"><span class="pill orange" style="height:28px">خلصت؟</span>' + timer(a) + '</div>' +
          '<p class="t t3" style="margin:10px 0 0">«' + esc(itemOf(a.item_id).name) + '» خلصانة بالمحل</p>' + (a.message ? '<p style="margin:4px 0 0">المحل يگول: «' + esc(a.message) + '»</p>' : '') + alt +
          '<div class="col mt" style="gap:8px">' + (a.prod_name ? '<button class="btn" data-aa="' + a.id + '">موافق على البديل</button>' : '') + '<button class="btn ghost" data-ar="' + a.id + '">شيلها من الطلب</button></div>' + reply + '</div>';
        return '<div class="card mt" style="box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)"><div class="row between"><span class="pill tq" style="height:28px">المحل يريد يضيف لطلبك</span>' + timer(a) + '</div>' + (a.message ? '<p style="margin:8px 0 0">المحل يگول: «' + esc(a.message) + '»</p>' : '') + alt +
          '<div class="mt" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-aa="' + a.id + '">موافق، ضيفها</button><button class="btn ghost" data-ad="' + a.id + '">لا، ما أريد</button></div></div>';
      }).join('');
      A.$('#app').innerHTML = '<div class="page nonav">' +
        '<div class="hdr-navy" style="padding-bottom:40px;text-align:center"><div class="row between"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button><span class="small muted">طلب رقم <span class="num">' + o.number + '</span> · ' + esc(o.shops && o.shops.name || '') + '</span><span style="width:44px"></span></div>' +
        '<div style="position:relative;width:170px;height:170px;margin:14px auto 6px">' + ring + '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">' + center + '</div></div>' +
        '<h1 class="t t2">' + esc(head[0]) + '</h1>' + (head[1] ? '<p class="muted" style="margin:4px 0 0">' + esc(head[1]) + '</p>' : '') + '</div>' +
        '<div class="pad" style="margin-top:-20px;position:relative">' + (A.push.ok() && !A.push.on() && !dead && o.status !== 'delivered' ? A.push.card('pe', 'حتى نخبرك من يقبل المحل ويطلع السائق') : '') + askCards +
        (tl ? '<div class="card col' + (askCards ? ' mt' : '') + '" style="gap:4px">' + tl + '</div>' : '') +
        (o.stamp_off && !dead && o.status !== 'delivered' ? '<div class="row mt" style="gap:10px;padding:12px 14px;border-radius:18px;background:#E3F6F4"><span style="font-size:20px">🎟</span><span class="grow small"><b>كارت الختم</b> — توصيل هذا الطلب ببلاش</span></div>' : '') +
        (ct && ct.driver_name && !dead && o.status !== 'delivered' ? '<div class="card row mt"><span class="ico" style="width:52px;height:52px;border-radius:50%;background:#0F2A44">' + I(ct.driver_vehicle === 'car' ? 'car' : 'moto', 26, '#1BB5B0') + '</span><span class="grow"><b>' + esc(ct.driver_name) + '</b><br><span class="small muted">سائقك · ' + (ct.driver_vehicle === 'car' ? 'سيارة' : 'ماطور') + '</span>' + (ct.driver_box_ok ? '<br><span class="tiny" style="color:#0B7F7B;font-weight:700">🧼 صندوقه مفحوص اليوم</span>' : '') + '</span>' +
          (ct.driver_phone ? '<a class="icon-btn" style="background:#0B7F7B" href="tel:' + esc(A.showPhone(ct.driver_phone)) + '" aria-label="اتصل">' + I('phone', 22, '#fff') + '</a>' : '') + '</div>' : '') +
        '<div class="row mt" style="gap:10px"><button class="btn ghost" id="det">' + I('receipt', 20) + 'تفاصيل الطلب</button>' + (o.driver_id && o.status === 'picked' ? '<button class="btn ghost" id="mp">' + I('map', 20) + 'الخريطة</button>' : '') + '</div>' +
        (editable ? '<button class="btn line mt" id="add">' + I('plus', 20, '#0B7F7B', 2.6) + 'ضيف شي للطلب</button><p class="tiny muted" style="text-align:center;margin:4px 0 0">ينحسب بالمبلغ وحده، قبل ما يطلع الطلب</p>' : '') +
        (o.status === 'pending' ? '<button class="btn red mt" id="cn">ألغِ الطلب</button>' : '') +
        (o.status === 'delivered' && !o.rating ? '<div class="card mt" style="text-align:center"><b>شلون كان الأكل؟</b><div class="row" style="justify-content:center;gap:6px;margin-top:10px" dir="ltr">' + [1, 2, 3, 4, 5].map(n => '<button data-r="' + n + '" aria-label="' + n + ' نجوم" style="border:0;background:none;padding:4px">' + I('star', 34, '#C9A227', 1.8) + '</button>').join('') + '</div></div>' : '') +
        (o.status === 'delivered' && o.driver_id && !o.driver_rating ? '<div class="card mt" style="text-align:center"><b>شلون كان السائق' + (ct && ct.driver_name ? ' ' + esc(ct.driver_name.split(' ')[0]) : '') + '؟</b><div class="row" style="justify-content:center;gap:6px;margin-top:10px" dir="ltr">' + [1, 2, 3, 4, 5].map(n => '<button data-dr="' + n + '" aria-label="' + n + ' نجوم" style="border:0;background:none;padding:4px">' + I('star', 34, '#1BB5B0', 1.8) + '</button>').join('') + '</div></div>' : '') +
        (o.status === 'delivered' && stc ? A.stampCard(stc, 'ختمنا كارتك' + (o.shops && o.shops.name ? ' بـ' + o.shops.name : '')) : '') +
        (o.status === 'delivered' ? '<a href="#/shop/' + o.shop_id + '" class="btn line mt" style="text-decoration:none">اطلب مرة ثانية</a>' : '') +
        '</div></div>';
      const root = A.$('#app');
      A.$('#bk', root).onclick = () => A.go('/orders');
      A.push.bind(root, 'pe', 'customer');
      A.$('#det', root).onclick = () => A.sheet('<h2 class="t t2">طلب رقم <span class="num">' + o.number + '</span></h2><div class="col mt" style="gap:8px">' + (o.order_items || []).map(i => '<div class="row between" style="' + (i.removed ? 'opacity:.5' : '') + '"><span>' + (i.checked && !i.removed ? I('check', 16, '#0B7F7B', 3) + ' ' : '') + '<span class="num">' + i.qty + '×</span> <span style="' + (i.removed ? 'text-decoration:line-through' : '') + '">' + A.itemName(i) + '</span>' + (i.removed ? ' <span class="tiny" style="color:#C2410C">انشالت</span>' : i.added_by ? ' <span class="tiny" style="color:#0B7F7B">انضافت</span>' : '') + '</span><b>' + (i.removed ? '' : money(i.price * i.qty)) + '</b></div>').join('') +
        '<div class="row between"><span class="muted">الأكل</span><b>' + money(o.items_total) + '</b></div>' +
        '<div style="height:1px;background:var(--line)"></div><div class="row between"><span class="muted">التوصيل' + (o.stamp_off ? ' <span class="tiny" style="color:#0B7F7B;font-weight:700">🎟 كارت الختم</span>' : '') + '</span>' + (o.stamp_off ? '<b><s class="muted num" style="font-weight:500">' + fmt(o.delivery_fee) + '</s> <span style="color:#0B7F7B">ببلاش</span></b>' : '<b>' + money(o.delivery_fee) + '</b>') + '</div><div class="row between"><span class="muted">رسوم الخدمة</span><b>' + money(o.service_fee) + '</b></div>' + (o.discount - (o.stamp_off || 0) > 0 ? '<div class="row between" style="color:#0B7F7B"><span style="font-weight:600">' + esc(o.coupon_title || 'خصم') + (o.coupon_code ? ' <span class="num" dir="ltr">(' + esc(o.coupon_code) + ')</span>' : '') + '</span><b>−' + money(o.discount - (o.stamp_off || 0)) + '</b></div>' : '') + '<div class="row between"><b>المجموع (كاش)</b><b class="t t3">' + money(o.total) + '</b></div>' + (o.note ? '<p class="small muted">ملاحظتك: ' + esc(o.note) + '</p>' : '') + '</div>');
      const mp = A.$('#mp', root); if (mp) mp.onclick = () => showMap(o, ct);
      const cn = A.$('#cn', root); if (cn) cn.onclick = async () => { if (await A.ask('تلغي الطلب؟', 'ما راح تدفع شي', 'إي، ألغيه', true)) { try { o = Object.assign(o, await A.api.cancelOrder(o.id)); draw() } catch (e) { A.fail(e) } } };
      const ans = async (id, choice, reply, msg) => { try { await A.api.askAnswer(id, choice, reply); if (msg) A.toast(msg); o = (await A.api.orderById(o.id)) || o; draw() } catch (e) { A.fail(e); o = (await A.api.orderById(o.id).catch(() => null)) || o; draw() } };
      A.$$('[data-aa]', root).forEach(b => b.onclick = () => { b.disabled = true; ans(b.dataset.aa, 'accept', null, 'تمام ✓') });
      A.$$('[data-ad]', root).forEach(b => b.onclick = () => { b.disabled = true; ans(b.dataset.ad, 'decline') });
      A.$$('[data-ar]', root).forEach(b => b.onclick = async () => { if (!(await A.ask('تشيلها من الطلب؟', 'ينقص سعرها من المبلغ', 'إي، شيلها'))) return; ans(b.dataset.ar, 'remove', null, 'انشالت من الطلب') });
      A.$$('[data-rs]', root).forEach(b => b.onclick = () => { const t = A.$('[data-rt="' + b.dataset.rs + '"]', root).value.trim(); if (!t) return A.toast('اكتب ردّك', true); b.disabled = true; ans(b.dataset.rs, 'reply', t, 'وصل للمحل') });
      const ad = A.$('#add', root); if (ad) ad.onclick = () => A.pickProduct(o.shop_id, 'ضيف شي للطلب', { btn: 'ضيف للطلب', max: 20, onDone: async (n, sel, v, p) => { try { await A.api.custAdd(o.id, p.id, n, sel); A.toast('انضافت لطلبك ✓'); o = (await A.api.orderById(o.id)) || o; draw() } catch (e) { A.fail(e) } } });
      A.$$('[data-r]', root).forEach(b => b.onclick = async () => { try { await A.api.rate(o.id, Number(b.dataset.r)); o.rating = Number(b.dataset.r); A.toast('شكراً على تقييمك'); draw() } catch (e) { A.fail(e) } });
      const sendDr = async (n, why) => { try { await A.api.rateDriver(o.id, n, why); o.driver_rating = n; A.toast('شكراً على تقييمك'); draw() } catch (e) { A.fail(e) } };
      A.$$('[data-dr]', root).forEach(b => b.onclick = () => {
        const n = Number(b.dataset.dr); if (n === 5) return sendDr(5);
        const WHY = [['late', '⏰ تأخّر'], ['nocall', '📞 ما اتصل'], ['rude', '😠 تعامله مو زين'], ['mixed', '📦 الطلب وصل متبهدل'], ['lost', '📍 ضيّع البيت'], ['shop', '🍔 المشكلة من المحل، مو منه']];
        let why = null;
        A.sheet('<h2 class="t t2">شنو صار؟</h2><p class="small muted">اختار سبب واحد</p><div class="col mt" style="gap:8px">' + WHY.map(([k, t]) => '<button class="btn ghost" data-w="' + k + '" style="justify-content:flex-start">' + t + '</button>').join('') + '</div><p class="small" id="ws" style="display:none;margin:10px 0 0;padding:10px 12px;border-radius:14px;background:#E3F6F4;color:#0B7F7B">✓ هذا التقييم ما ينحسب على السائق</p><button class="btn mt" id="wg" disabled>اختار السبب أول</button>', (sh, close) => {
          A.$$('[data-w]', sh).forEach(w => w.onclick = () => { why = w.dataset.w; A.$$('[data-w]', sh).forEach(x => x.style.boxShadow = x === w ? 'inset 0 0 0 2px #1BB5B0' : ''); A.$('#ws', sh).style.display = why === 'shop' ? 'block' : 'none'; const g = A.$('#wg', sh); g.disabled = false; g.textContent = 'دز التقييم' });
          A.$('#wg', sh).onclick = () => { if (!why) return; close(); sendDr(n, why) };
        });
      });
    };
    await draw();
    const refetch = async () => { const prev = o.status, pa = (o.order_asks || []).filter(a => a.status === 'pending').length; const n = await A.api.orderById(id); if (!n) return; o = n; if ((o.status !== prev && o.status === 'delivered') || o.order_asks && o.order_asks.filter(a => a.status === 'pending').length > pa) try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { } draw() };
    const un = A.api.watch('orders', 'id=eq.' + id, () => refetch().catch(() => { }));
    const t = setInterval(() => refetch().catch(() => { }), 20000);
    // عدّاد الـ5 دقايق بكروت «خلصت؟» و«يريد يضيف»
    const tk = setInterval(() => {
      let gone = false;
      A.$$('[data-exp]').forEach(x => { const ms = new Date(x.dataset.exp).getTime() - Date.now(); if (ms <= 0) gone = true; const s2 = Math.max(0, Math.floor(ms / 1000)); x.textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0') });
      if (gone) draw();
    }, 1000);
    A.onLeave(() => { un(); clearInterval(t); clearInterval(tk) });
  });
  async function showMap(o, ct) {
    const ov = A.overlay('<div style="position:relative;height:100%"><div class="map" id="tmap" style="position:absolute;inset:0"></div><button class="icon-btn white" id="x" style="position:absolute;top:16px;right:16px;z-index:500" aria-label="سد">' + I('x', 20) + '</button></div>', 'temp');
    ov.querySelector('#x').onclick = () => ov.remove();
    try {
      const m = await A.makeMap(ov.querySelector('#tmap'), o.addr_lat, o.addr_lng, 15);
      const L = window.L;
      L.circleMarker([o.addr_lat, o.addr_lng], { radius: 10, color: '#fff', weight: 3, fillColor: '#0B7F7B', fillOpacity: 1 }).addTo(m).bindTooltip('بيتك', { permanent: true, direction: 'top' });
      if (ct && ct.driver_lat) { L.circleMarker([ct.driver_lat, ct.driver_lng], { radius: 10, color: '#fff', weight: 3, fillColor: '#0F2A44', fillOpacity: 1 }).addTo(m).bindTooltip('السائق', { permanent: true, direction: 'top' }); m.fitBounds([[o.addr_lat, o.addr_lng], [ct.driver_lat, ct.driver_lng]], { padding: [60, 60] }) }
    } catch (e) { A.fail(e) }
  }

  // ───────── طلباتي ─────────
  A.route('/orders', async () => {
    const el = A.view('<div class="spin"></div>', 'customer');
    const list = await A.api.myOrders();
    let tab = 'now';
    const live = o => ['pending', 'accepted', 'ready', 'picked'].includes(o.status);
    const draw = () => {
      const rows = list.filter(o => tab === 'now' ? live(o) : !live(o));
      A.$('#app .page').innerHTML =
        '<div class="hdr-navy" style="padding-bottom:20px"><h1 class="t t1">طلباتي</h1><div class="row mt" style="gap:8px">' +
        ['now:الحالية', 'old:السابقة'].map(x => { const [k, t] = x.split(':'); return '<button class="chip' + (tab === k ? ' on' : '') + '" data-t="' + k + '" style="' + (tab === k ? 'background:#1BB5B0;color:#0F2A44' : 'background:rgba(255,255,255,.1);color:#fff;box-shadow:none') + '">' + t + '</button>' }).join('') + '</div></div>' +
        '<div class="pad col" style="gap:12px;margin-top:16px"><div id="ero" class="col" style="gap:12px"></div>' + (rows.length ? rows.map(o => '<a href="#/track/' + o.id + '" class="card" style="text-decoration:none;color:inherit;' + (live(o) ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : '') + '">' +
          '<div class="row">' + logoBox(o.shops || {}, 48, 14) + '<span class="grow"><b>' + esc(o.shops && o.shops.name || '') + '</b><br><span class="small muted">' + A.dayLabel(o.created_at) + ' · ' + A.hm(o.created_at) + ' · رقم <span class="num">' + o.number + '</span></span></span>' +
          '<span class="pill ' + (live(o) ? 'tq' : o.status === 'delivered' ? 'mint' : 'orange') + '">' + A.STATUS[o.status] + '</span></div>' +
          '<div class="row between mt"><span class="small muted">' + A.liveItems(o).map(i => i.qty + '× ' + esc(i.name)).join('، ').slice(0, 60) + '</span><b>' + money(o.total) + '</b></div></a>').join('')
          : '<div class="empty">' + LOGO(80, '#E3F6F4', '#9FB3C4', '#E3F6F4') + '<p class="t t3">' + (tab === 'now' ? 'ماكو طلب هسه' : 'ماكو طلبات قبل') + '</p><a href="#/home" class="link">روح للمحلات</a></div>') + '</div>';
      A.$$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw() });
      if (A.errandsInOrders) A.errandsInOrders(A.$('#ero'), tab).then(() => { const ero = A.$('#ero'); if (ero && ero.children.length) A.$$('#app .empty').forEach(x => x.style.display = 'none') });
    };
    const ers = A.api.myErrands ? await A.api.myErrands().catch(() => []) : [];
    if (!list.some(live) && !ers.some(e => ['pending', 'accepted', 'picked'].includes(e.status))) tab = 'old';
    draw();
  });

  // ───────── العروض ─────────
  A.route('/offers', async () => {
    const el = A.view('<div class="spin"></div>', 'customer');
    const [promos, cps, sts] = await Promise.all([A.api.promos(), A.api.myCoupons().catch(() => []), A.api.myStamps().catch(() => null)]);
    let cat = 'all';
    const tileBg = ['#F6EEDF', '#E3F6F4', '#0F2A44', '#1BB5B0'];
    const ticket = c => '<div class="row" style="align-items:stretch;border-radius:22px;background:#fff;box-shadow:var(--shadow);overflow:hidden">' +
      '<span style="flex:none;width:96px;background:' + (c.kind === 'free' ? '#1BB5B0' : '#0F2A44') + ';color:' + (c.kind === 'free' ? '#0F2A44' : '#fff') + ';display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:10px 6px;border-left:3px dashed #F4F1EA">' +
      '<b class="t" style="font-size:' + (c.kind === 'pct' ? 26 : 16) + 'px;line-height:1.15">' + (c.kind === 'pct' ? '<span class="num">' + c.value + '%</span>' : c.kind === 'amt' ? '<span class="num">' + fmt(c.value) + '</span><br><span class="tiny">د.ع</span>' : 'توصيل<br>مجاني') + '</b></span>' +
      '<span class="grow col" style="gap:4px;padding:12px 14px;min-width:0"><b>' + esc(c.title) + '</b><span class="tiny muted">' + [c.shop_name ? 'من ' + esc(c.shop_name) : c.shop_type ? ({ restaurant: 'كل المطاعم', market: 'كل الماركتات', cosmetics: 'محلات التجميل' }[c.shop_type] || 'محلات ثانية') : 'كل المحلات', c.min_order ? 'لطلب من ' + fmt(c.min_order) : '', c.max_off ? 'لحد ' + fmt(c.max_off) : '', c.first_only ? 'لأول طلب' : '', c.ends_at ? 'لحد ' + A.dayLabel(c.ends_at) : ''].filter(Boolean).join(' · ') + '</span>' +
      (c.auto ? '<span class="small" style="color:#0B7F7B;font-weight:700">' + I('check', 14, '#0B7F7B', 3) + ' يتطبّق وحده بالسلة</span>'
        : '<span class="row" style="gap:8px;margin-top:2px"><b class="num" dir="ltr" style="padding:4px 12px;border-radius:10px;background:#F4F1EA;letter-spacing:1px">' + esc(c.code) + '</b><button type="button" class="btn sm" data-use="' + esc(c.code) + '" style="width:auto;height:34px;padding:0 14px">استعمله</button></span>') + '</span></div>';
    const draw = () => {
      const rows = promos.filter(p => cat === 'all' || (p.shops && p.shops.type === cat));
      const feat = promos.find(p => p.featured);
      A.$('#app .page').innerHTML =
        '<div style="position:relative;background:#1BB5B0;border-radius:0 0 32px 32px;padding:40px 20px 110px;overflow:hidden"><div class="watermark" style="top:-50px;left:-80px;opacity:.12">' + LOGO(240, '#0F2A44', '#0F2A44', '#0F2A44') + '</div><h1 class="t t1" style="position:relative">العروض</h1><p class="small" style="margin:2px 0 0;font-weight:500;position:relative">خصومات من محلات عانة</p></div>' +
        (feat ? '<a href="#/shop/' + feat.shop_id + '" style="position:relative;display:block;margin:-90px 20px 0;height:150px;border-radius:26px;background:#0F2A44;overflow:hidden;color:#fff;text-decoration:none;box-shadow:0 12px 28px rgba(15,42,68,.25)">' +
          '<span style="position:absolute;top:22px;left:22px;width:104px;height:104px;border-radius:50%;background:#1BB5B0;transform:rotate(-10deg);display:flex;align-items:center;justify-content:center;text-align:center;color:#0F2A44;padding:8px" class="t" >' + esc(feat.badge) + '</span>' +
          '<span class="pill" style="position:absolute;top:18px;right:20px;background:rgba(255,255,255,.14);color:#fff">عرض الأسبوع</span><span class="t" style="position:absolute;top:54px;right:20px;font-size:24px">' + esc(feat.shops && feat.shops.name || '') + '</span>' +
          '<span class="small" style="position:absolute;top:88px;right:20px;color:#B9CCDB">' + esc(feat.line || '') + '</span><span class="pill" style="position:absolute;bottom:16px;right:20px;background:#fff;color:#0F2A44;height:32px">اطلب هسه</span></a>' : '<div style="height:20px"></div>') +
        (cps.length ? '<div class="pad mt"><h2 class="t t3">كوبونات الخصم</h2><p class="small muted" style="margin:0">دوس «استعمله» وينحط بالسلة وحده</p><div class="col mt" style="gap:10px">' + cps.map(ticket).join('') + '</div></div>' : '') +
        A.stampsSection(sts) +
        '<div class="scroll-x mt">' + CATS.map(([k, t]) => '<button class="chip' + (cat === k ? ' on' : '') + '" data-c="' + k + '">' + t + '</button>').join('') + '</div>' +
        '<div class="pad mt" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + (rows.length ? rows.map((p, i) => {
          const bg = tileBg[i % 4], dark = bg === '#0F2A44';
          return '<a href="#/shop/' + p.shop_id + '" style="position:relative;display:block;height:170px;border-radius:22px;background:#fff;box-shadow:var(--shadow);overflow:hidden;text-decoration:none;color:inherit">' +
            '<span style="display:flex;height:92px;background:' + bg + ';align-items:center;justify-content:center">' + I(A.TYPE_ICON[p.shops && p.shops.type] || 'shop', 46, dark ? '#1BB5B0' : '#0F2A44', 1.6) + '</span>' +
            '<span class="pill ' + (i % 2 ? 'navy' : 'tq') + '" style="position:absolute;top:10px;right:10px;' + (i % 2 ? 'color:#1BB5B0' : '') + '">' + esc(p.badge) + '</span>' +
            '<span style="display:block;padding:12px 12px 0;font-weight:700">' + esc(p.shops && p.shops.name || '') + '</span><span class="tiny muted" style="display:block;padding:2px 12px 0">' + esc(p.line || '') + '</span></a>';
        }).join('') : '<div class="empty" style="grid-column:1/-1">ماكو عروض هنا هسه</div>') + '</div>';
      A.$$('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; draw() });
      A.$$('[data-use]').forEach(b => b.onclick = () => { const c = b.dataset.use; A.store.set('cartCode', c); try { navigator.clipboard && navigator.clipboard.writeText(c).catch(() => { }) } catch (e) { } A.toast('الكود ' + c + ' ينحط بالسلة وحده ✓') });
    };
    draw();
  });

  // ───────── حسابي ─────────
  A.route('/account', async () => {
    A.view('<div class="spin"></div>', 'customer');
    const [orders, ads, myShops] = await Promise.all([A.api.myOrders().catch(() => []), A.api.addresses().catch(() => []), A.api.myShops().catch(() => [])]);
    const work = myShops.filter(x => !x.owner);
    const p = S.profile || {};
    const row = (ic, t, id, danger) => '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-bottom:1px solid #F0EBE1;background:none;text-align:right' + (danger ? ';color:#C2410C' : '') + '"><span class="ico"' + (danger ? ' style="background:#FDEEE6"' : '') + '>' + I(ic, 20, danger ? '#C2410C' : '#0B7F7B') + '</span><span class="grow" style="font-size:15px;font-weight:600">' + t + '</span>' + (danger ? '' : I('chev', 18, '#9FB3C4', 2.4)) + '</button>';
    A.$('#app .page').innerHTML =
      '<div class="hdr-navy"><div class="watermark" style="top:-60px;left:-90px">' + LOGO(260, '#fff', '#fff', '#fff') + '</div><div class="row" style="position:relative;gap:14px">' +
      '<span style="width:68px;height:68px;border-radius:50%;background:#1BB5B0;border:3px solid #fff;display:flex;align-items:center;justify-content:center;color:#0F2A44" class="t t1">' + esc((p.name || 'ف').trim()[0]) + '</span>' +
      '<span><span class="t t2" style="display:block">' + esc(p.name || '') + '</span><span class="num muted" style="direction:ltr">' + esc(A.showPhone(p.phone)) + '</span></span></div></div>' +
      '<div class="pad overlap"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div class="card" style="text-align:center"><b class="t" style="font-size:28px">' + orders.length + '</b><br><span class="small muted">طلب</span></div><div class="card" style="text-align:center"><b class="t" style="font-size:28px">' + ads.length + '</b><br><span class="small muted">عنوان</span></div></div>' +
      (A.isStaff() ? '<button class="card row mt" id="r-adm" style="width:100%;border:0;text-align:right;background:#0F2A44;color:#fff;gap:12px"><span class="ico" style="background:#1BB5B0">' + I('lock', 20, '#0F2A44') + '</span><span class="grow"><b>' + (p.is_admin ? 'لوحة الإدارة' : 'لوحة الفريق') + '</b><br><span class="small" style="color:#B9CCDB">' + (p.is_admin ? 'المؤسس — كل الصلاحيات' : esc(A.permTxt ? A.permTxt(p.staff_perms) : '')) + '</span></span>' + I('chev', 18, '#1BB5B0', 2.4) + '</button>' : '') +
      (work.length ? '<button class="card row mt" id="r-wk" style="width:100%;border:0;text-align:right;background:#E3F6F4;box-shadow:none;gap:12px">' + A.logoBox(work[0], 44, 14) + '<span class="grow"><b>شغلك ب' + esc(work[0].name) + (work.length > 1 ? ' <span class="small muted">+' + (work.length - 1) + '</span>' : '') + '</b><br><span class="small muted">' + (work[0].manager ? 'مدير' : 'موظف') + ' — دوس وادخل للمحل</span></span>' + I('chev', 18, '#0B7F7B', 2.4) + '</button>' : '') +
      '<div class="card mt" style="padding:4px 18px">' + row('pin', 'عناويني', 'r-ad') + row('edit', 'غيّر اسمك', 'r-nm') + A.passRow('r-pw') + A.supportRow('r-sup') + row('info', 'الشروط والخصوصية', 'r-tr') + '</div>' +
      '<div class="card mt" style="padding:4px 18px">' + row('shop', 'عندك محل؟ سجّله بفرات', 'r-sh') + row('moto', 'تريد تصير سائق؟', 'r-dr') + row('out', 'اطلع من الحساب', 'r-out', true) + A.deleteRow('r-del') + '</div>' +
      '<p class="tiny muted" style="text-align:center;margin-top:16px">فرات <span class="num">' + window.FOURAT.VERSION + '</span></p></div>';
    const R = id => A.$('#' + id);
    R('r-ad').onclick = () => addressSheet();
    R('r-nm').onclick = () => A.sheet('<h2 class="t t2">اسمك</h2><label class="field mt">' + I('user', 20, '#0B7F7B') + '<input id="nn" value="' + esc(p.name || '') + '"></label><button class="btn mt" id="sv">احفظ</button>', (e, c) => { A.$('#sv', e).onclick = async () => { const v = A.$('#nn', e).value.trim(); if (v.length < 2) return; try { await A.api.setName(v); await A.loadMe(); c(); A.render() } catch (x) { A.fail(x) } } });
    R('r-tr').onclick = () => A.go('/terms');
    if (R('r-adm')) R('r-adm').onclick = () => { A.setRole('admin'); A.go('/a/home') };
    A.bindSupportRow(A.$('#app'), 'r-sup', 'customer'); A.bindPassRow(A.$('#app'), 'r-pw');
    R('r-sh').onclick = () => { A.store.del('shopId'); A.setRole('shop'); if (myShops.length && !myShops.some(x => x.owner)) A.go('/join-shop'); else A.afterLogin() };
    if (R('r-wk')) R('r-wk').onclick = () => { A.store.set('shopId', work[0].id); A.setRole('shop'); A.afterLogin() };
    R('r-dr').onclick = () => { A.setRole('driver'); A.afterLogin() };
    R('r-out').onclick = () => A.logout();
    A.bindDeleteRow(A.$('#app'), 'r-del');
  });
})();
