// فرات — الفواتير الشهرية: فاتورة لكل محل (العمولة) ولكل سائق (رسوم الخدمة) بكل شهر
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const mName = d => { const x = new Date(d); return MONTHS[x.getMonth()] + ' ' + x.getFullYear() };
  const mKey = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-01' };
  const addM = (k, n) => { const [y, m] = k.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return mKey(d) };
  const thisM = () => mKey(new Date());
  // الحالة: مسدّدة · باقي · متأخرة (الشهر خلص وفاتت مهلة التسديد)
  const state = (x, month, days) => {
    if (x.remaining < 0) return ['owed', 'إلك عند فرات', '#0A7874', '#E3F6F4'];
    if (!x.due || x.remaining <= 0) return ['paid', 'مسدّدة', '#0A7874', '#E3F6F4'];
    const end = new Date(addM(month, 1)).getTime() + (days || 7) * 864e5;
    if (Date.now() > end) return ['late', 'متأخرة', '#C2410C', '#FDEEE6'];
    if (x.remaining < x.due) return ['part', 'جزء منها', '#8A6A10', '#FBF3D9'];
    return ['open', 'مفتوحة', '#0F2A44', '#E8EEF4'];
  };
  const wa = (ph, txt) => 'https://wa.me/' + esc(ph || '') + '?text=' + encodeURIComponent(txt);

  // زر «فواتيري» بصفحة الحساب
  A.invLink = href => '<a href="#' + href + '" class="card row mt" style="text-decoration:none;color:inherit;gap:12px"><span class="ico" style="background:#0F2A44">' + I('doc', 20, '#1BB5B0') + '</span><span class="grow"><b>فواتيري الشهرية</b><br><span class="small muted">فاتورة لكل شهر: شكد عليك وشكد سدّدت</span></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</a>';

  // كارت فاتورة صغير (تذكرة)
  const ticket = (x, month, days, title, sub, attrs) => {
    const st = state(x, month, days), pc = x.due ? Math.round((x.due - x.remaining) / x.due * 100) : 100;
    return '<button type="button" ' + attrs + ' style="border:0;padding:0;text-align:right;color:inherit;background:#fff;border-radius:22px;box-shadow:var(--shadow);overflow:hidden;display:flex;flex-direction:column">' +
      '<span style="height:6px;background:' + st[2] + '"></span><span style="padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;width:100%">' +
      '<span class="row between" style="gap:6px"><b style="font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + title + '</b><span class="pill" style="flex:none;height:22px;font-size:11px;background:' + st[3] + ';color:' + st[2] + '">' + st[1] + '</span></span>' +
      '<span class="tiny muted">' + sub + '</span><b class="t num" style="font-size:24px;line-height:1.1">' + fmt(x.due) + '</b>' +
      '<span style="height:6px;border-radius:4px;background:#ECE6DA;overflow:hidden"><span style="display:block;height:100%;width:' + pc + '%;background:' + st[2] + '"></span></span>' +
      '<span class="tiny" style="color:' + (x.remaining > 0 ? st[2] : '#0A7874') + ';font-weight:700">' + (x.remaining > 0 ? 'باقي <span class="num">' + fmt(x.remaining) + '</span>' : x.remaining < 0 ? 'إلك <span class="num">' + fmt(-x.remaining) + '</span> (خصومات)' : 'كلها مسدّدة ✓') + '</span></span></button>';
  };

  // الفاتورة نفسها: ورقة
  A.invoiceSheet = async (party, id, month) => {
    let v; try { v = await A.api.invoice(party, id, month) } catch (e) { return A.fail(e) }
    const s = v.sum || {}, st = state(s, v.month, v.pay_days), shop = party === 'shop';
    const mx = Math.max(1, ...(v.days || []).map(d => shop ? d.sales : d.fees));
    // كل أيام الشهر (حتى الفارغة) حتى الرسم يطلع صح
    const [yy, mm] = String(v.month).split('-').map(Number), nd = new Date(yy, mm, 0).getDate();
    const allDays = Array.from({ length: nd }, (_, i) => (v.days || []).find(d => Number(String(d.d).slice(8, 10)) === i + 1) || { d: '', empty: true });
    const line = (t, val, strong, color) => '<div class="row between" style="padding:7px 0;border-bottom:1px dashed #E4DCCB"><span class="' + (strong ? '' : 'muted') + '" style="' + (strong ? 'font-weight:800' : '') + '">' + t + '</span><b class="num" style="' + (color ? 'color:' + color : '') + (strong ? ';font-size:18px' : '') + '">' + val + '</b></div>';
    const txt = 'فرات — فاتورة ' + mName(v.month) + ' (' + v.no + ')\n' + (v.name || '') + '\n' +
      (shop ? 'المبيعات: ' + fmt(s.sales) + ' د.ع من ' + s.orders + ' طلب\nعمولة فرات: ' + fmt(s.due) : 'التوصيلات: ' + s.orders + ' · أجورك ' + fmt(s.fees) + ' د.ع\nرسوم الخدمة: ' + fmt(s.due)) +
      ' د.ع\nسدّدت: ' + fmt(s.paid) + ' د.ع\nالباقي: ' + fmt(s.remaining) + ' د.ع';
    const zig = '<svg viewBox="0 0 340 12" width="100%" height="12" preserveAspectRatio="none" aria-hidden="true" style="display:block"><path d="' + Array.from({ length: 17 }, (_, i) => (i ? 'L' : 'M') + (i * 20) + ' 0 L' + (i * 20 + 10) + ' 12').join(' ') + ' L340 0Z" fill="#fff"/></svg>';
    A.sheet('<div id="inv" style="background:#F4F1EA;margin:-6px -4px 0;padding:14px 12px;border-radius:24px">' +
      '<div style="background:#fff;border-radius:18px 18px 0 0;padding:18px 18px 8px;position:relative;overflow:hidden">' +
      '<div class="row between"><span class="row" style="gap:8px">' + LOGO(34, '#1BB5B0', '#0F2A44', '#1BB5B0') + '<span><b class="t" style="font-size:18px">فاتورة</b><br><span class="tiny muted num" dir="ltr">' + esc(v.no) + '</span></span></span>' +
      '<span style="text-align:left"><b>' + mName(v.month) + '</b><br><span class="tiny muted">' + (shop ? 'عمولة المحل' : 'رسوم الخدمة') + '</span></span></div>' +
      '<p style="margin:14px 0 4px"><span class="tiny muted">إلى</span><br><b style="font-size:17px">' + esc(v.name || '') + '</b></p>' +
      '<span style="position:absolute;top:70px;left:14px;transform:rotate(-14deg);border:3px solid ' + st[2] + ';color:' + st[2] + ';border-radius:12px;padding:2px 10px;font-weight:800;opacity:.85">' + st[1] + '</span>' +
      '<div class="mt">' + (shop ? line('الطلبات اللي وصلت', '<span class="num">' + s.orders + '</span>') + line('مبيعاتك', fmt(s.sales)) + (s.disc_shop ? line('خصومات كوبونات عليك', '−' + fmt(s.disc_shop), false, '#C2410C') : '') + line('عمولة فرات <span class="num">' + Math.round((v.rate || 0.05) * 1000) / 10 + '%</span>', fmt(s.due), true)
        : line('توصيلاتك', '<span class="num">' + s.orders + '</span>') + line('أجورك (كلها إلك)', fmt(s.fees), false, '#0A7874') + (s.disc_app ? line('خصومات تتحملها فرات', '−' + fmt(s.disc_app), false, '#0A7874') : '') + line('رسوم الخدمة لفرات', fmt(s.due), true)) +
      line('سدّدت', fmt(s.paid), false, '#0A7874') + '<div class="row between" style="padding:12px 0 4px"><b>' + (s.remaining < 0 ? 'إلك عند فرات' : 'الباقي') + '</b><b class="t num" style="font-size:24px;color:' + (s.remaining > 0 ? st[2] : '#0A7874') + '">' + fmt(Math.abs(s.remaining)) + '</b></div></div>' +
      ((v.days || []).length ? '<p class="lbl" style="margin:12px 0 6px">كل يوم</p><div class="row" style="align-items:flex-end;gap:3px;height:70px" dir="ltr">' + allDays.map(d => '<div class="grow" style="min-width:0;border-radius:3px 3px 0 0;background:' + (d.empty ? '#ECE6DA' : d.paid ? '#1BB5B0' : '#0F2A44') + ';height:' + (d.empty ? 3 : Math.max(6, (shop ? d.sales : d.fees) / mx * 66)) + 'px"></div>').join('') + '</div>' +
        '<p class="tiny muted" style="margin:6px 0 0"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#1BB5B0"></span> مسدّد &nbsp; <span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#0F2A44"></span> بعده</p>' : '') +
      ((v.payments || []).length ? '<p class="lbl" style="margin:12px 0 4px">الوصولات</p>' + v.payments.map(p => '<div class="row between small" style="padding:5px 0"><span>وصل <span class="num">#' + p.no + '</span> · ' + A.dayLabel(p.created_at) + '</span><b class="num">' + fmt(p.amount) + '</b></div>').join('') : '') +
      '<p class="tiny muted" style="text-align:center;margin:14px 0 2px">التسديد خلال <span class="num">' + (v.pay_days || 7) + '</span> ' + ((v.pay_days || 7) > 10 ? 'يوم' : 'أيام') + ' من آخر الشهر · فرات</p></div>' + zig + '</div>' +
      '<div class="row mt" style="gap:10px">' + (A.isStaff() && v.phone ? '<a class="btn ghost grow" target="_blank" rel="noopener" href="' + wa(v.phone, txt) + '">' + I('chat', 18) + 'دزها واتساب</a>' : '<button class="btn ghost grow" id="shr">' + I('chat', 18) + 'شاركها</button>') +
      '<button class="btn grow" id="prt">' + I('doc', 18, '#fff') + 'اطبعها</button></div>', el => {
        const shr = A.$('#shr', el); if (shr) shr.onclick = async () => { try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); A.toast('انسخت ✓') } } catch (e) { } };
        A.$('#prt', el).onclick = () => {
          const html = '<html dir="rtl"><head><meta charset="utf-8"><title>' + esc(v.no) + '</title><style>body{font-family:sans-serif;padding:24px;max-width:520px;margin:auto}.num{direction:ltr;unicode-bidi:isolate}</style></head><body>' + A.$('#inv', el).innerHTML + '</body></html>';
          if (A.NATIVE) return A.native('print', { title: 'فاتورة ' + v.no, html });
          const w = window.open('', '_blank'); if (!w) return A.toast('افتح النوافذ المنبثقة', true); w.document.write('<html dir="rtl"><head><meta charset="utf-8"><title>' + esc(v.no) + '</title><style>body{font-family:sans-serif;padding:24px;max-width:520px;margin:auto}.num{direction:ltr;unicode-bidi:isolate}</style></head><body>' + A.$('#inv', el).innerHTML + '</body></html>'); w.document.close(); w.focus(); setTimeout(() => w.print(), 300) };
      });
  };

  // ═════════ الإدارة: فواتير الشهر ═════════
  A.route('/a/invoices', async () => {
    if (!A.admEnsure('money')) return;
    A.view('<div class="spin"></div>', 'admin');
    let month = thisM(), party = 'shop', list = [];
    const load = async () => { list = null; draw(); try { list = await A.api.adminInvoices(party, month) } catch (e) { A.fail(e); list = [] } draw() };
    const draw = () => {
      const days = Number(S.settings.pay_days) || 7, due = (list || []).reduce((a, x) => a + x.due, 0), rem = (list || []).reduce((a, x) => a + x.remaining, 0), pc = due ? Math.round((due - rem) / due * 100) : 0;
      A.$('#app .page').innerHTML = A.admHead('الفواتير', '<div class="row between mt" style="position:relative"><button class="icon-btn glass" id="mp" aria-label="الشهر اللي قبله">' + I('fwd', 18, '#fff', 2.6) + '</button><b class="t t3">' + mName(month) + '</b><button class="icon-btn glass" id="mn" aria-label="الشهر اللي بعده"' + (month >= thisM() ? ' disabled style="opacity:.3"' : '') + '>' + I('back', 18, '#fff', 2.6) + '</button></div>') +
        '<div class="pad"><div class="row mt" style="gap:8px"><button class="chip' + (party === 'shop' ? ' on' : '') + '" data-p="shop" style="flex:1;justify-content:center">' + I('shop', 16, party === 'shop' ? '#fff' : '#0F2A44') + ' المحلات</button><button class="chip' + (party === 'driver' ? ' on' : '') + '" data-p="driver" style="flex:1;justify-content:center">' + I('moto', 16, party === 'driver' ? '#fff' : '#0F2A44') + ' السواق</button></div>' +
        (list == null ? '<div class="spin"></div>' :
          '<div class="card mt"><div class="row between"><span><span class="small muted">' + (party === 'shop' ? 'عمولة' : 'رسوم خدمة') + ' ' + mName(month) + '</span><br><b class="t num" style="font-size:28px">' + fmt(due) + '</b></span><span style="text-align:left"><span class="small muted">باقي</span><br><b class="t num" style="font-size:22px;color:' + (rem ? '#C2410C' : '#0A7874') + '">' + fmt(rem) + '</b></span></div>' +
          '<div style="height:10px;border-radius:8px;background:#ECE6DA;margin-top:10px;overflow:hidden"><div style="height:100%;width:' + pc + '%;background:#1BB5B0"></div></div><p class="tiny muted" style="margin:6px 0 0">وصل <span class="num">' + pc + '%</span> · <span class="num">' + list.length + '</span> ' + (party === 'shop' ? 'محل' : 'سائق') + '</p></div>' +
          (list.length ? '<div class="mt2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + list.map(x => ticket(x, month, days, esc(x.name || ''), '<span class="num">' + x.orders + '</span> طلب' + (party === 'shop' ? ' · مبيعات <span class="num">' + fmt(x.sales) + '</span>' : ' · أجور <span class="num">' + fmt(x.fees) + '</span>'), 'data-inv="' + x.id + '"')).join('') + '</div>'
            : '<div class="empty">' + I('doc', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو فواتير بهذا الشهر</p><p class="small">الفاتورة تنسوى من الطلبات اللي وصلت</p></div>')) + '</div>';
      const R = A.$('#app .page');
      A.$('#mp', R).onclick = () => { month = addM(month, -1); load() };
      A.$('#mn', R).onclick = () => { if (month < thisM()) { month = addM(month, 1); load() } };
      A.$$('[data-p]', R).forEach(b => b.onclick = () => { party = b.dataset.p; load() });
      A.$$('[data-inv]', R).forEach(b => b.onclick = () => A.invoiceSheet(party, b.dataset.inv, month));
    };
    load();
  });

  // ═════════ المحل والسائق: فواتيري ═════════
  const mine = (party) => async () => {
    const id = party === 'shop' ? S.shop && S.shop.id : S.profile && S.profile.id;
    if (!id) return A.go(party === 'shop' ? '/s/money' : '/d/money', true);
    A.view('<div class="spin"></div>', party === 'shop' ? 'shop' : 'driver');
    let list = []; try { list = await A.api.myInvoices(party, id) } catch (e) { A.fail(e) }
    const days = Number(S.settings && S.settings.pay_days) || 7, rem = list.reduce((a, x) => a + x.remaining, 0);
    A.$('#app .page').innerHTML = '<div class="hdr-navy" style="padding-bottom:24px"><div class="row between"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button></div><h1 class="t t1 mt">فواتيري</h1>' +
      '<p class="muted" style="margin:2px 0 0">' + (rem > 0 ? 'عليك لفرات <b class="num" style="color:#F2D9A6">' + fmt(rem) + '</b> د.ع' : rem < 0 ? 'إلك عند فرات <b class="num" style="color:#1BB5B0">' + fmt(-rem) + '</b> د.ع' : 'كلها مسدّدة ✓') + '</p></div>' +
      '<div class="pad">' + (A.payCard ? A.payCard() : '') + (list.length ? '<div class="mt" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + list.map(x => ticket(x, x.month, days, mName(x.month), '<span class="num">' + x.orders + '</span> طلب' + (party === 'shop' ? ' · مبيعات <span class="num">' + fmt(x.sales) + '</span>' : ' · أجورك <span class="num">' + fmt(x.fees) + '</span>'), 'data-m="' + x.month + '"')).join('') + '</div>'
        : '<div class="empty">' + I('doc', 54, '#9FB3C4', 1.6) + '<p class="t t3">بعد ماكو فواتير</p><p class="small">من يوصل أول طلب تنسوى فاتورة الشهر</p></div>') + '</div>';
    A.$('#bk').onclick = () => A.go(party === 'shop' ? '/s/money' : '/d/money');
    A.$$('[data-m]').forEach(b => b.onclick = () => A.invoiceSheet(party, id, b.dataset.m));
  };
  A.route('/s/invoices', mine('shop'));
  A.route('/d/invoices', mine('driver'));
})();
