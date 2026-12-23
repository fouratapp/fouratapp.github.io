// فرات — كارت الختم (1.12.0): كل كم طلب يوصل من نفس المحل، الطلب اللي بعده توصيله ببلاش
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt;

  // «طلب واحد / طلبين / 3 طلبات / 11 طلب»
  const orders = n => n === 1 ? 'طلب واحد' : n === 2 ? 'طلبين' : '<span class="num">' + n + '</span> ' + (n <= 10 ? 'طلبات' : 'طلب');
  A.stampLeftText = (every, n, free) => free ? 'كارتك مكتمل — طلبك هسه من هنا توصيله ببلاش'
    : n ? 'باقيلك ' + orders(every - n) + '، وبعدها التوصيل ببلاش'
      : 'اطلب ' + orders(every) + ' من هنا، والطلب اللي بعدها توصيله ببلاش';

  // صف الأختام: كل ختم ناعورة، والأخير هدية
  const dots = (every, n, free, size, dark) => {
    const sz = size || (every <= 6 ? 36 : every <= 8 ? 30 : 24);
    let h = '';
    for (let i = 0; i < every; i++) {
      const on = i < n;
      h += '<span style="flex:none;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;display:flex;align-items:center;justify-content:center;' +
        (on ? 'background:#1BB5B0;transform:rotate(' + ((i * 37) % 30 - 15) + 'deg)' : 'border:2px dashed ' + (dark ? 'rgba(255,255,255,.35)' : '#C9D6E0')) + '">' +
        (on ? LOGO(Math.round(sz * .7), '#fff', '#0F2A44', '#fff') : '<span class="tiny num" style="color:' + (dark ? 'rgba(255,255,255,.45)' : '#9FB3C4') + '">' + (i + 1) + '</span>') + '</span>';
    }
    h += '<span style="flex:none;width:' + (sz + 8) + 'px;height:' + (sz + 8) + 'px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:' + Math.round(sz * .5) + 'px;' +
      (free ? 'background:#F6EEDF;box-shadow:0 0 0 3px #1BB5B0' : 'background:' + (dark ? 'rgba(246,238,223,.14)' : '#F6EEDF')) + '">🛵</span>';
    return '<div class="row" style="gap:' + (sz > 30 ? 7 : 5) + 'px;flex-wrap:wrap" dir="rtl">' + h + '</div>';
  };
  A.stampDots = dots;

  // الكارت الكبير (صفحة المحل، وبعد ما يوصل الطلب)
  A.stampCard = (st, title) => {
    if (!st || !st.every) return '';
    const n = Math.min(st.n || 0, st.every), free = !!st.free;
    return '<div class="mt" style="position:relative;border-radius:22px;background:#0F2A44;color:#fff;padding:14px 16px 16px;overflow:hidden">' +
      '<div class="watermark" style="left:-34px;top:-30px;opacity:.08">' + LOGO(130, '#1BB5B0', '#1BB5B0', '#1BB5B0') + '</div>' +
      '<div class="row between" style="position:relative"><b class="t" style="font-size:17px">🎟 ' + esc(title || 'كارت الختم') + '</b>' +
      '<span class="pill" style="height:26px;font-size:12px;background:' + (free ? '#1BB5B0' : 'rgba(255,255,255,.12)') + ';color:' + (free ? '#0F2A44' : '#B9CCDB') + '"><span class="num">' + n + '</span>/<span class="num">' + st.every + '</span></span></div>' +
      '<div style="position:relative;margin-top:12px">' + dots(st.every, n, free, null, true) + '</div>' +
      '<p class="small" style="position:relative;margin:10px 0 0;color:' + (free ? '#1BB5B0' : '#B9CCDB') + ';font-weight:' + (free ? 700 : 500) + '">' + (free ? '🎉 ' : '') + A.stampLeftText(st.every, n, free) + '</p></div>';
  };

  // «كروت الختم مالتك» بالعروض
  A.stampsSection = data => {
    if (!data || !data.every || !(data.shops || []).length) return '';
    return '<div class="pad mt"><h2 class="t t3">كروت الختم مالتك</h2><p class="small muted" style="margin:0">كل <span class="num">' + data.every + '</span> طلبات توصل من نفس المحل، اللي بعدها توصيله ببلاش</p><div class="col mt" style="gap:10px">' +
      data.shops.map(s => '<a href="#/shop/' + s.shop_id + '" class="card row" style="text-decoration:none;color:inherit;gap:12px;' + (s.free ? 'box-shadow:inset 0 0 0 2px #1BB5B0' : '') + '">' +
        (s.logo_url ? '<span class="photo" style="flex:none;width:48px;height:48px;border-radius:14px;background-image:url(\'' + esc(s.logo_url) + '\')"></span>' : '<span class="ico" style="width:48px;height:48px;border-radius:14px">' + I(A.TYPE_ICON[s.type] || 'shop', 22, '#0B7F7B') + '</span>') +
        '<span class="grow col" style="gap:6px;min-width:0"><b>' + esc(s.name) + '</b>' + dots(data.every, s.n, s.free, 16) +
        '<span class="tiny" style="color:' + (s.free ? '#0B7F7B' : '#4A5F74') + ';font-weight:' + (s.free ? 700 : 500) + '">' + (s.free ? '🎉 طلبك الجاي من هنا توصيله ببلاش' : 'باقيلك ' + orders(data.every - s.n)) + '</span></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</a>').join('') + '</div></div>';
  };

  // الإدارة ← المزيد: تشغيل الكارت، كل كم طلب، ومنو يدفع أجرة السائق
  const EVERY = [3, 4, 5, 6, 8, 10];
  const PAY = [[0, 'فرات'], [50, 'نص بنص'], [100, 'المحل']];
  A.stampAdminCard = st => {
    const on = st.stamp_on !== false, ev = Number(st.stamp_every == null ? 5 : st.stamp_every), pay = Number(st.stamp_shop_pct || 0);
    return '<div class="card mt" style="gap:12px"><div class="row" style="gap:12px"><span class="grow"><b>🎟 كارت الختم</b><br><span class="small muted">' +
      (on ? 'كل <span class="num">' + ev + '</span> طلبات توصل من نفس المحل، اللي بعدها توصيله ببلاش' : 'طافي — ما يطلع للزبائن') + '</span></span><button class="sw' + (on ? ' on' : '') + '" id="stp" aria-label="كارت الختم"><i></i></button></div>' +
      (on ? '<p class="lbl mt">كل كم طلب؟</p><div class="row wrap" style="gap:8px">' + EVERY.map(n => '<button type="button" class="chip' + (n === ev ? ' on' : '') + '" data-sev="' + n + '"><span class="num">' + n + '</span></button>').join('') + '</div>' +
        '<p class="lbl mt">منو يدفع أجرة السائق بالطلب المجاني؟</p><div class="row wrap" style="gap:8px">' + PAY.map(([v, t]) => '<button type="button" class="chip' + (v === pay ? ' on' : '') + '" data-spy="' + v + '">' + t + '</button>').join('') + '</div>' +
        '<p class="tiny muted" style="margin:8px 2px 0">السائق ياخذ أجرته كاملة دائماً. ' + (pay >= 100 ? 'المحل يستلم من السائق أقل بقدر الأجرة.' : pay > 0 ? 'نصها من فرات ونصها من المحل.' : 'فرات تدفعها وتنحسب بحساب السائق.') + '</p>' : '') + '</div>';
  };
  A.bindStampAdmin = (root, st) => {
    const save = async (k, v) => { try { await A.api.setSetting(k, v); S.settings = await A.api.settings(); A.render() } catch (e) { A.fail(e) } };
    const sw = A.$('#stp', root); if (sw) sw.onclick = () => save('stamp_on', st.stamp_on === false);
    A.$$('[data-sev]', root).forEach(b => b.onclick = () => save('stamp_every', Number(b.dataset.sev)));
    A.$$('[data-spy]', root).forEach(b => b.onclick = () => save('stamp_shop_pct', Number(b.dataset.spy)));
  };
})();
