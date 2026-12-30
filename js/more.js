// فرات — مثل واصل (3): الدوام والدوامين، اختيار وقت الطلب، الإشعارات، موظفين المحل، شفتات السواق
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt;
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  A.DAY_NAMES = DAYS;

  // ═════════ الوقت بتوقيت بغداد ═════════
  const fmtParts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Baghdad', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' });
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  function bg(date) {
    const o = {}; fmtParts.formatToParts(date).forEach(p => { o[p.type] = p.value });
    const h = (+o.hour) % 24;
    return { dow: WD[o.weekday], min: h * 60 + (+o.minute), ymd: o.year + '-' + o.month + '-' + o.day };
  }
  A.bgParts = bg;
  const toMin = t => { if (!t) return null; const [h, m] = String(t).split(':'); return (+h) * 60 + (+m || 0) };
  const span = (a, b, tm, d, pd, days) => a < b ? days.includes(d) && tm >= a && tm < b : (days.includes(d) && tm >= a) || (days.includes(pd) && tm < b);
  // نفس حساب السيرفر shop_open_at
  A.shopOpenAt = function (s, date) {
    if (!s || !s.open_time || !s.close_time) return true;
    const p = bg(date), d = p.dow, pd = (d + 6) % 7, days = (s.open_days || []).map(Number);
    return span(toMin(s.open_time), toMin(s.close_time), p.min, d, pd, days) ||
      (!!(s.open2 && s.close2) && span(toMin(s.open2), toMin(s.close2), p.min, d, pd, days));
  };
  A.shopOpenNow = s => !!(s && s.is_open && A.shopOpenAt(s, new Date()));
  A.nextOpen = function (s, from) {
    let t = new Date(Math.ceil(((from || new Date()).getTime() + 6e4) / 9e5) * 9e5);
    for (let i = 0; i < 4 * 24 * 3; i++, t = new Date(t.getTime() + 9e5)) if (A.shopOpenAt(s, t)) return t;
    return null;
  };
  const t12 = t => { const m = toMin(t); if (m == null) return ''; let h = Math.floor(m / 60), mm = m % 60; const pm = h >= 12; h = h % 12 || 12; return h + ':' + String(mm).padStart(2, '0') + (pm ? ' م' : ' ص') };
  A.t12 = t12;
  A.hoursText = s => !s || !s.open_time ? '' : t12(s.open_time) + ' – ' + t12(s.close_time) + (s.open2 && s.close2 ? ' و ' + t12(s.open2) + ' – ' + t12(s.close2) : '');
  const whenText = d => { const p = bg(d), today = bg(new Date()).ymd, tmr = bg(new Date(Date.now() + 864e5)).ymd; return (p.ymd === today ? 'اليوم' : p.ymd === tmr ? 'باچر' : DAYS[p.dow]) + ' ' + t12(Math.floor(p.min / 60) + ':' + (p.min % 60)) };
  A.whenText = whenText;
  // «مسدود — يفتح 4:00 م» (للزبون)
  A.closedText = s => {
    if (!s.is_open) return 'مسدود هسه';
    const n = A.nextOpen(s); return n ? 'يفتح ' + whenText(n).replace('اليوم ', '') : 'مسدود هسه';
  };

  // ═════════ اختيار وقت الطلب (الحجز المسبق) ═════════
  A.pickWhen = function (shop, cur) {
    return new Promise(res => {
      const slots = [], start = Date.now() + 30 * 6e4;
      for (let t = Math.ceil(start / 18e5) * 18e5; t < Date.now() + 2 * 864e5 - 18e5; t += 18e5) { const d = new Date(t); if (A.shopOpenAt(shop, d)) slots.push(d) }
      const openNow = A.shopOpenNow(shop);
      // إعدادات المحل (الطلب المسبق): «يطلب والمحل مسدود» = بس أول وقت يفتح بيه · «حجز بيوم وساعة» = كل الأوقات
      const preC = shop.pre_closed !== false, preS = shop.pre_sched !== false;
      if (!preC && !preS) { A.toast('هذا المحل ما ياخذ طلبات محجوزة', true); return res(null) }
      if (!preS && openNow) { A.toast('هذا المحل ما ياخذ حجز بموعد — اطلب هسه', true); return res(null) }
      if (!preS) slots.splice(1);
      const byDay = {}; slots.forEach(d => { const k = bg(d).ymd; (byDay[k] = byDay[k] || []).push(d) });
      const keys = Object.keys(byDay);
      if (!keys.length) { A.toast('ماكو وقت مفتوح بآخر يومين', true); return res(cur || null) }
      let day = keys[0], done = false;
      const close = A.sheet('<h2 class="t t2">شوكت يوصلك؟</h2><p class="small muted">' + esc(shop.name) + ' · ' + esc(A.hoursText(shop)) + '</p>' +
        (openNow ? '<button type="button" class="card row mt" data-now style="width:100%;border:0;text-align:right;gap:12px;box-shadow:inset 0 0 0 2px ' + (!cur ? '#1BB5B0' : 'var(--line)') + '"><span class="ico">' + I('scooter', 20, '#0A7874') + '</span><b class="grow">هسه، بأسرع وقت</b></button>' : '<div class="card mt" style="background:#FDEEE6;color:#C2410C;box-shadow:none"><b>المحل مسدود هسه</b> — اختار وقت يكون مفتوح بيه</div>') +
        '<p class="lbl mt">' + (!preS ? 'المحل مسدود هسه — يوصلك أول ما يفتح:' : openNow ? 'أو احجز لوقت:' : 'احجز لوقت:') + '</p><div class="row" id="dys" style="gap:8px;flex-wrap:wrap"></div><div id="tms" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;max-height:40vh;overflow:auto"></div>', (el, cl) => {
          const paint = () => {
            A.$('#dys', el).innerHTML = keys.map(k => { const d = byDay[k][0], p = bg(d), lbl = p.ymd === bg(new Date()).ymd ? 'اليوم' : p.ymd === bg(new Date(Date.now() + 864e5)).ymd ? 'باچر' : DAYS[p.dow]; return '<button type="button" class="chip' + (k === day ? ' on' : '') + '" data-dy="' + k + '">' + lbl + '</button>' }).join('');
            A.$('#tms', el).innerHTML = byDay[day].map(d => { const on = cur && Math.abs(cur - d) < 6e4; const p = bg(d); return '<button type="button" data-t="' + d.getTime() + '" style="height:46px;border:0;border-radius:14px;font-weight:700;background:' + (on ? '#0F2A44;color:#fff' : '#F4F1EA;color:#0F2A44') + '">' + t12(Math.floor(p.min / 60) + ':' + (p.min % 60)).replace(' ', '<br><span class="tiny">') + '</span></button>' }).join('');
            A.$$('[data-dy]', el).forEach(b => b.onclick = () => { day = b.dataset.dy; paint() });
            A.$$('[data-t]', el).forEach(b => b.onclick = () => { done = true; cl(); res(new Date(+b.dataset.t)) });
          };
          paint();
          const nw = A.$('[data-now]', el); if (nw) nw.onclick = () => { done = true; cl(); res(null) };
        });
      // إذا سكّر الورقة بلا اختيار، يبقى الاختيار القديم
      const iv = setInterval(() => { if (!document.querySelector('.sheet')) { clearInterval(iv); if (!done) res(cur === undefined ? null : cur) } }, 300);
      void close;
    });
  };

  // ═════════ الإشعارات (Firebase) ═════════
  const loadScript = src => new Promise((ok, no) => { if (document.querySelector('script[src="' + src + '"]')) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('ما انفتح ' + src.split('/').pop())); document.head.appendChild(s) });
  const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  // تطبيق الأندرويد: الصفحة داخل التطبيق (User-Agent بيه «Fourat/»)، والرمز يجي من التطبيق نفسه
  A.NATIVE = /\bFourat\//.test(navigator.userAgent);
  A.native = (type, extra) => { try { window.FouratNative && window.FouratNative.postMessage(JSON.stringify(Object.assign({ type }, extra || {}))) } catch (e) { } };
  const natSave = async (role) => {
    const tok = window.__fouratTok; if (!tok || !S.user) return false;
    const key = S.user.id + ':' + (role || S.role || 'customer');
    if (A.store.get('pushTok', '') === tok && A.store.get('natFor', '') === key && Date.now() - (A.store.get('pushAt', 0) || 0) < 864e5) return true;
    await A.api.savePushToken(tok, role || S.role || 'customer');
    A.store.set('pushTok', tok); A.store.set('natFor', key); A.store.set('pushAt', Date.now());
    return true;
  };
  // التطبيق يدز الرمز أول ما الصفحة تنفتح (وكل مرة ينفتح)
  window.__fouratNativeFcm = tok => { if (!/^[\w:-]{20,}$/.test(String(tok || ''))) return; window.__fouratTok = tok; natSave().catch(() => { }) };
  A.push = {
    ok: () => !A.MOCK && (A.NATIVE || ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)),
    on: () => A.NATIVE ? !!window.__fouratTok : (A.push.ok() && Notification.permission === 'granted' && !!A.store.get('pushTok', '')),
    async token() {
      await loadScript(FB + 'firebase-app-compat.js'); await loadScript(FB + 'firebase-messaging-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(window.FOURAT.FIREBASE);
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register('sw.js'));
      return firebase.messaging().getToken({ vapidKey: window.FOURAT.VAPID, serviceWorkerRegistration: reg });
    },
    async enable(role) {
      if (A.NATIVE) {
        for (let i = 0; i < 20 && !window.__fouratTok; i++) await new Promise(r => setTimeout(r, 250));
        if (!(await natSave(role))) throw new Error('الإشعارات مقفولة — افتحها من ' + (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'الإعدادات ← فرات ← الإشعارات' : 'إعدادات التلفون ← التطبيقات ← فرات ← الإشعارات'));
        return window.__fouratTok;
      }
      if (!A.push.ok()) throw new Error('هذا المتصفح ما يدعم الإشعارات — افتح فرات من كروم');
      if (Notification.permission === 'denied') throw new Error('الإشعارات مقفولة — افتحها من إعدادات الموقع بالمتصفح (القفل جنب الرابط)');
      if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') throw new Error('ما سمحت بالإشعارات');
      const tok = await A.push.token();
      if (!tok) throw new Error('ما گدرنا نشغّلها، جرّب مرة ثانية');
      await A.api.savePushToken(tok, role || S.role || 'customer');
      A.store.set('pushTok', tok); A.store.set('pushAt', Date.now());
      return tok;
    },
    // كل يوم نجدّد الرمز بصمت إذا مسموح
    async refresh(role) {
      if (A.NATIVE) { try { await natSave(role) } catch (e) { } if (role === 'shop' || role === 'driver' || role === 'admin') A.native('alerts_init'); return }
      try { if (!A.push.ok() || Notification.permission !== 'granted' || !S.user) return; if (Date.now() - (A.store.get('pushAt', 0) || 0) < 864e5 && A.store.get('pushTok', '')) return; await A.push.enable(role) } catch (e) { }
    },
    // كارت «شغّل الإشعارات»
    card(id, txt) {
      if (!A.push.ok() || A.push.on()) return '';
      return '<button type="button" id="' + id + '" class="card row mt" style="width:100%;border:0;text-align:right;gap:12px;background:#FBF3D9;box-shadow:none"><span style="display:flex">' + I('bell', 28, '#8A6A10') + '</span><span class="grow"><b>شغّل الإشعارات</b><br><span class="small muted">' + txt + '</span></span><span class="pill" style="background:#C9A227;color:#0F2A44">شغّل</span></button>';
    },
    bind(root, id, role) {
      const b = A.$('#' + id, root); if (!b) return;
      b.onclick = async () => { b.disabled = true; try { await A.push.enable(role); A.toast('الإشعارات شغّالة ✓'); b.remove() } catch (e) { A.fail(e); b.disabled = false } };
    }
  };

  // كارت «الإشعارات والرنة» (إعدادات المحل وحساب السائق — مثل واصل بشكل فرات)
  // رقم الماستر: المحل والسائق يحوّلون عليه عمولة فرات، وفرات تحوّلهم منه
  A.payCard = function () {
    const n = String((S.settings && S.settings.pay_master) || '').replace(/\D/g, '');
    if (!n) return '';
    return '<div class="card row mt" style="gap:12px"><span class="ico">' + I('wallet', 20, '#0A7874') + '</span><span class="grow" style="min-width:0"><b>التسديد على الماستر</b><br><span class="tiny muted">تحوّل عمولة فرات على هذا الرقم، وإذا إلك فلوس تنحوّلك</span><br><b class="num" dir="ltr" style="font-size:20px;letter-spacing:1px">' + n + '</b></span><button type="button" class="btn sm ghost" data-copy="' + n + '">انسخ</button></div>';
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); A.toast('انسخ ✓') } catch (err) { A.toast(b.dataset.copy) }
  });
  A.alertsCard = function (txt) {
    const on = !A.store.get('ringMute', false);
    return '<div class="card"><div class="row" style="gap:10px"><span class="ico" style="width:34px;height:34px;border-radius:12px">' + I('bell', 18, '#0A7874') + '</span><b class="grow" style="font-size:17px">الإشعارات والرنة</b></div>' +
      (A.push.ok() ? (A.push.on() ? '<div class="row mt" style="gap:8px;background:#E3F6F4;border-radius:14px;padding:10px 12px">' + I('check', 18, '#0A7874', 2.6) + '<span class="small" style="font-weight:600;color:#0A7874">الإشعارات شغّالة بهذا الموبايل</span></div>' : '<div class="mt">' + A.push.card('pe', txt) + '</div>') : '') +
      '<div class="row between mt" style="gap:10px"><span><b>رنّة داخل التطبيق</b><br><span class="tiny muted">ترن من يوصل طلب والتطبيق مفتوح</span></span><button type="button" aria-label="رنّة داخل التطبيق" class="sw sm' + (on ? ' on' : '') + '" id="rgS" role="switch" aria-checked="' + on + '"><i></i></button></div>' +
      '<button type="button" class="btn ghost mt" id="rgT" style="height:48px">' + I('sound', 18, '#0A7874') + 'جرّب الرنّة</button></div>';
  };
  A.bindAlertsCard = function (root, role) {
    A.push.bind(root, 'pe', role);
    const s = A.$('#rgS', root); if (s) s.onclick = () => { const on = !s.classList.contains('on'); s.classList.toggle('on', on); s.setAttribute('aria-checked', String(on)); A.store.set('ringMute', !on); A.toast(on ? 'الرنّة شغّالة' : 'الرنّة طافية — بس يهتز') };
    const t = A.$('#rgT', root); if (t) t.onclick = () => { if (A.store.get('ringMute', false)) A.toast('الرنّة طافية — شغّلها فوك حتى تسمعها'); A.Ring.start(); setTimeout(() => A.Ring.stop(), 4000) };
  };

  // كارت الإشعارات بإعدادات المؤسس: ملف Firebase، والتجربة
  A.pushAdminCard = async function (box) {
    if (!box) return;
    let st = null; try { st = await A.api.pushStatus() } catch (e) { box.innerHTML = ''; return }
    const okKey = st && st.key;
    box.innerHTML = '<h2 class="t t3 mt2">الإشعارات</h2><div class="card mt">' +
      '<div class="row" style="gap:10px"><span class="pill ' + (okKey ? 'tq' : 'orange') + '">' + (okKey ? '✓ ملف Firebase مرفوع' : 'ملف Firebase ما مرفوع') + '</span><span class="pill sand"><span class="num">' + (st ? st.tokens : 0) + '</span> جهاز</span></div>' +
      (st && st.last ? '<p class="tiny muted" style="margin:8px 0 0">آخر إشعار: ' + A.dayLabel(st.last.at) + ' ' + A.hm(st.last.at) + ' · ' + esc(st.last.result || '') + '</p>' : '') +
      (!okKey ? '<p class="small" style="margin:10px 0 0">بدون هذا الملف الإشعارات ما توصل. نزّله من Firebase وارفعه هنا (الملف يروح للسيرفر بس، محد يشوفه)</p>' : '') +
      '<label class="btn ' + (okKey ? 'ghost' : '') + ' mt" style="cursor:pointer">' + I('doc', 18, okKey ? '#0A7874' : '#fff') + (okKey ? 'بدّل ملف Firebase' : 'ارفع ملف Firebase') + '<input type="file" id="fk" accept=".json,application/json" style="display:none"></label>' +
      (A.push.on() ? '<button class="btn ghost mt" id="pt">' + I('bell', 18) + 'جرّب إشعار على موبايلي</button>' : A.push.card('pe', 'حتى توصلك رسايل الدعم والتنبيهات على هذا الموبايل')) + '</div>';
    const fk = A.$('#fk', box);
    if (fk) fk.onchange = async () => {
      const f = fk.files && fk.files[0]; if (!f) return;
      try {
        const txt = await f.text(); let j; try { j = JSON.parse(txt) } catch (e) { throw new Error('هذا مو ملف Firebase (لازم ينتهي بـ .json)') }
        if (j.type !== 'service_account' || !j.private_key || !j.client_email) throw new Error('هذا مو ملف «Service account» مال Firebase');
        if (j.project_id !== 'fourat-53025') throw new Error('هذا الملف مال مشروع ثاني (' + j.project_id + ') — لازم مال fourat');
        await A.api.uploadFcmKey(txt); A.toast('انرفع ✓'); A.pushAdminCard(box);
      } catch (e) { A.fail(e) }
    };
    const pt = A.$('#pt', box); if (pt) pt.onclick = async () => { try { await A.api.pushTest(); A.toast('انرسل — ينتظر ثواني') } catch (e) { A.fail(e) } };
    A.push.bind(box, 'pe', 'admin');
  };

  // ═════════ رأس صفحة فرعية ═════════
  const subHead = (title, sub, back) => '<div class="hdr-navy" style="padding-bottom:22px"><div class="watermark" style="top:-60px;left:-90px">' + LOGO(240, '#fff', '#fff', '#fff') + '</div>' +
    '<div class="row" style="position:relative;gap:12px">' + (back ? '<a class="icon-btn" href="#' + back + '" aria-label="رجوع" style="background:rgba(255,255,255,.12)">' + I('back', 20, '#fff', 2.4) + '</a>' : '') +
    '<span class="grow"><b class="t t2" style="display:block;color:#fff">' + title + '</b>' + (sub ? '<span class="small muted">' + sub + '</span>' : '') + '</span></div></div>';
  A.subHead = subHead;

  // ═════════ موظفين المحل ═════════
  const PERM_T = [['can_orders', 'box', 'يستقبل الطلبات', 'يقبل ويجهّز، وتوصله رنة الطلب'], ['can_menu', 'fork', 'يعدّل المنيو', 'متوفر/خلصان والأسماء والصور'], ['can_price', 'tag', 'يغيّر الأسعار ويضيف أكلات', 'يحتاج «يعدّل المنيو»'], ['can_money', 'wallet', 'يشوف الحساب', 'المبيعات والفلوس']];
  const staffTags = m => m.is_manager ? '<span class="pill navy">مدير — كل شي</span>' : PERM_T.filter(([k]) => m[k]).map(([k, e, t]) => '<span class="pill mint">' + I(e, 14) + ' ' + t + '</span>').join('') + ((m.cats || []).length ? '<span class="pill sand">أقسام: ' + esc(m.cats.join('، ')) + '</span>' : '') + (m.ord_from ? '<span class="pill sand">دوام ' + t12(m.ord_from) + ' – ' + t12(m.ord_to) + '</span>' : '');
  A.route('/s/staff', async () => {
    if (!(await A.ensureShop())) return;
    if (!(S.shopPerm && S.shopPerm.manager)) { A.go('/s/settings', true); return }
    A.view('<div class="spin"></div>', 'shop');
    const draw = async () => {
      const [l, cats] = await Promise.all([A.api.staffList(S.shop.id), A.api.menu(S.shop.id).then(m => m.cats).catch(() => [])]);
      const root = A.$('#app .page');
      root.innerHTML = subHead('الموظفين', esc(S.shop.name) + ' · كل واحد بس بالشي اللي تسمحله بيه', '/s/settings') +
        '<div class="pad"><button class="btn mt" id="ad">' + I('plus', 18, '#fff', 2.6) + 'ضيف موظف</button>' +
        (l.length ? '<div class="col mt" style="gap:10px">' + l.map(m => '<div class="card"' + (m.active ? '' : ' style="opacity:.55"') + '><div class="row" style="gap:12px"><span class="photo" style="width:46px;height:46px;border-radius:50%;background:#E3F6F4;display:flex;align-items:center;justify-content:center;flex:none"><b>' + esc((m.name || 'م')[0]) + '</b></span><span class="grow"><b>' + esc(m.name || 'بلا اسم') + '</b>' + (m.active ? '' : ' <span class="pill sand">موقوف</span>') + '<br><span class="tiny muted num" dir="ltr">' + esc(A.showPhone(m.phone)) + '</span></span><button class="icon-btn" data-ed="' + m.id + '" aria-label="عدّل">' + I('edit', 18, '#0A7874') + '</button></div><div class="row mt" style="gap:6px;flex-wrap:wrap">' + staffTags(m) + '</div></div>').join('') + '</div>'
          : '<div class="empty">' + I('people', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو موظفين بعد</p><p class="small">الموظف لازم يدخل لفرات برقمه مرة وحدة أول، بعدين تضيفه</p></div>') +
        '<p class="tiny muted mt">الموظف يفتح فرات برقمه، ومن «حسابي» يلگى «شغلك ب' + esc(S.shop.name) + '»، ويشوف بس اللي سمحتله بيه</p></div>';
      A.$('#ad', root).onclick = () => staffSheet(null, cats, () => draw().catch(() => { }));
      A.$$('[data-ed]', root).forEach(b => b.onclick = () => staffSheet(l.find(m => m.id === b.dataset.ed), cats, () => draw().catch(() => { })));
    };
    await draw();
  });
  function staffSheet(m, cats, onDone) {
    const d = Object.assign({ is_manager: false, can_orders: true, can_menu: false, can_price: false, can_money: false, cats: [], ord_from: '', ord_to: '', active: true }, m || {});
    const owner = S.shopPerm && S.shopPerm.owner;
    const catNames = (cats || []).map(c => c.name);
    const tgl = (k, e, t, sub) => '<button type="button" class="card row" data-k="' + k + '" style="border:0;text-align:right;gap:12px;box-shadow:inset 0 0 0 2px ' + (d[k] ? '#1BB5B0' : 'var(--line)') + '"><span style="display:flex">' + I(e, 24, '#0A7874') + '</span><span class="grow"><b>' + t + '</b><br><span class="tiny muted">' + sub + '</span></span><span class="ck" style="width:28px;height:28px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:' + (d[k] ? '#1BB5B0' : '#F4F1EA') + '">' + (d[k] ? I('check', 16, '#0F2A44', 3) : '') + '</span></button>';
    A.sheet('<h2 class="t t2">' + (m ? esc(m.name || '') : 'ضيف موظف') + '</h2>' + (m ? '<p class="small muted num" dir="ltr" style="text-align:right;margin:0">' + esc(A.showPhone(m.phone)) + '</p>' : '<label class="field mt">' + I('phone', 20, '#0A7874') + '<input id="ph" type="tel" inputmode="numeric" data-ph="0" dir="ltr" placeholder="07XX XXX XXXX" style="text-align:right"></label>') +
      '<div class="col mt" style="gap:8px">' + (owner ? tgl('is_manager', 'star', 'مدير', 'مثلك: الطلبات والمنيو والحساب والإعدادات والموظفين') : '') + '<div id="pp" class="col" style="gap:8px">' + PERM_T.map(p => tgl(...p)).join('') + '</div></div>' +
      (catNames.length ? '<div id="cs"><p class="lbl mt">أقسامه بالمنيو <span class="tiny muted">(ولا وحدة = كلها)</span></p><div class="row" style="gap:6px;flex-wrap:wrap">' + catNames.map(c => '<button type="button" class="chip' + (d.cats.includes(c) ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>' : '') +
      '<p class="lbl mt">دوامه <span class="tiny muted">(رنة الطلبات توصله بس بدوامه — فاضي = دايماً)</span></p><div class="row" style="gap:8px"><label class="field grow" style="height:48px">من <input id="f1" type="time" value="' + esc((d.ord_from || '').slice(0, 5)) + '"></label><label class="field grow" style="height:48px">إلى <input id="f2" type="time" value="' + esc((d.ord_to || '').slice(0, 5)) + '"></label></div>' +
      (m ? '<label class="row between mt"><b>شغّال</b><button type="button" class="sw' + (d.active ? ' on' : '') + '" id="ac"><i></i></button></label>' : '') +
      '<button class="btn mt" id="sv">احفظ</button>' + (m ? '<button class="btn red mt" id="rm">شيله</button>' : ''), (el, close) => {
        const sync = () => { const pp = A.$('#pp', el), cs = A.$('#cs', el); if (pp) pp.style.display = d.is_manager ? 'none' : ''; if (cs) cs.style.display = d.is_manager || !d.can_menu ? 'none' : '' };
        A.$$('[data-k]', el).forEach(b => b.onclick = () => {
          const k = b.dataset.k; d[k] = !d[k];
          if (k === 'can_price' && d.can_price) d.can_menu = true; if (k === 'can_menu' && !d.can_menu) d.can_price = false;
          A.$$('[data-k]', el).forEach(x => { const on = !!d[x.dataset.k]; x.style.boxShadow = 'inset 0 0 0 2px ' + (on ? '#1BB5B0' : 'var(--line)'); const c = A.$('.ck', x); c.style.background = on ? '#1BB5B0' : '#F4F1EA'; c.innerHTML = on ? I('check', 16, '#0F2A44', 3) : '' });
          sync();
        });
        A.$$('[data-c]', el).forEach(b => b.onclick = () => { const c = b.dataset.c; d.cats = d.cats.includes(c) ? d.cats.filter(x => x !== c) : d.cats.concat(c); b.classList.toggle('on') });
        const ac = A.$('#ac', el); if (ac) ac.onclick = () => { d.active = !d.active; ac.classList.toggle('on', d.active) };
        sync();
        A.$('#sv', el).onclick = async () => {
          const f1 = A.$('#f1', el).value, f2 = A.$('#f2', el).value;
          if (!!f1 !== !!f2) return A.toast('اكتب بداية ونهاية الدوام، أو خليهم فاضيين', true);
          if (!d.is_manager && !d.can_orders && !d.can_menu && !d.can_money) return A.toast('أشّر على وحدة أقل شي', true);
          try { await A.api.staffSet(S.shop.id, m ? m.phone : A.$('#ph', el).value, { is_manager: d.is_manager, can_orders: d.can_orders, can_menu: d.can_menu, can_price: d.can_price, can_money: d.can_money, cats: d.can_menu && !d.is_manager ? d.cats : [], ord_from: f1, ord_to: f2, active: d.active }); close(); A.toast('انحفظ ✓'); onDone && onDone() } catch (e) { A.fail(e) }
        };
        const rm = A.$('#rm', el); if (rm) rm.onclick = async () => { close(); if (!(await A.ask('تشيل ' + (m.name || '') + '؟', 'ما يگدر يدخل للمحل بعد', 'شيله', true))) return; try { await A.api.staffRemove(S.shop.id, m.id); onDone && onDone() } catch (e) { A.fail(e) } };
      });
  }

  // ═════════ شفتات السواق ═════════
  const LV_OPEN = { gold: 'الخميس 6:00 م', silver: 'الجمعة 10:00 ص', bronze: 'الجمعة 4:00 م' };
  const ymdAdd = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) };
  const dowOf = ymd => new Date(ymd + 'T12:00:00Z').getUTCDay();
  const dayLbl = (ymd, today) => ymd === today ? 'اليوم' : ymd === ymdAdd(today, 1) ? 'باچر' : DAYS[dowOf(ymd)];
  const hmOf = iso => { const p = bg(new Date(iso)); return t12(Math.floor(p.min / 60) + ':' + (p.min % 60)) };

  A.route('/d/shifts', async () => {
    if (!(await A.ensureDriver())) return;
    A.view('<div class="spin"></div>', 'driver');
    let wkOff = 0, sel = null;
    const draw = async () => {
      const base = await A.api.shiftBoard(null);
      const today = base.today, wk0 = base.week, wk = ymdAdd(wk0, wkOff * 7);
      const b = wkOff ? await A.api.shiftBoard(wk) : base;
      const pts = await A.api.shiftPoints(null).catch(() => null);
      const lv = base.level || 'bronze', openAt = new Date(base.open_at[lv]), nextOpen = Date.now() >= openAt.getTime();
      const days = Array.from({ length: 7 }, (_, i) => ymdAdd(wk, i)).filter(d => d >= today);
      if (!sel || !days.includes(sel)) sel = days[0];
      const mine = base.mine || [];
      const myDay = new Set(mine.map(x => x.day));
      const canWeek = wkOff === 0 || nextOpen;
      const slotsOf = ymd => (b.slots || []).filter(s => s.active && s.dow === dowOf(ymd));
      const taken = (slot, ymd) => (b.bookings || []).filter(x => x.slot_id === slot && x.day === ymd).length;
      const now = Date.now();
      const myCard = x => {
        const st = new Date(x.starts_at).getTime(), en = new Date(x.ends_at).getTime();
        const live = x.started_at && !x.ended_at, canStart = !x.started_at && now >= st - 15 * 6e4 && now <= en;
        return '<div class="card" style="' + (live ? 'background:#1BB5B0' : canStart ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : '') + '"><div class="row between"><b class="t t3">' + dayLbl(x.day, today) + '</b><span class="pill ' + (live ? 'navy' : x.ended_at ? 'sand' : 'mint') + '">' + (live ? '● بالشفت هسه' : x.ended_at ? 'خلص' : 'محجوز') + '</span></div>' +
          '<p class="t" style="font-size:24px;margin:6px 0 0">' + hmOf(x.starts_at) + ' – ' + hmOf(x.ends_at) + '</p>' +
          (canStart ? '<button class="btn mt" data-st="' + x.id + '">' + I('scooter', 20, '#fff') + 'بدء الشفت</button>' : live ? '<button class="btn ghost mt" data-en="' + x.id + '" style="background:#fff">خلّصت الشفت</button>' : !x.started_at && !x.ended_at && st > now ? '<button class="btn ghost sm mt" data-cx="' + x.id + '">' + (st - now < 864e5 ? 'طارئ؟ ألغيه' : 'ألغِ الحجز') + '</button>' : '') + '</div>';
      };
      const root = A.$('#app .page');
      root.innerHTML = A.drvHeader('شفتاتي', '<p class="small muted" style="position:relative;margin:8px 0 0">اللي بدوامه يسبق الكل بالطلبات</p>') + '<div class="pad">' +
        (pts ? '<div class="card mt row" style="gap:12px;' + (pts.points < 70 ? 'background:#FDEEE6;box-shadow:none' : '') + '"><span class="t num" style="font-size:32px;color:' + (pts.points < 70 ? '#C2410C' : '#0A7874') + '">' + pts.points + '</span><span class="grow"><b>نقاطك هذا الشهر</b><br><span class="tiny muted">تبدي 100 · ' + (pts.late + pts.early + pts.noshow ? 'تأخير <span class="num">' + pts.late + '</span> · طلعة قبل الوقت <span class="num">' + pts.early + '</span> · غياب <span class="num">' + pts.noshow + '</span>' : 'ما انخصم منك شي') + '</span></span></div>' : '') +
        (mine.length ? '<h2 class="t t3 mt2">حجوزاتي</h2><div class="col mt" style="gap:10px">' + mine.map(myCard).join('') + '</div>' : '') +
        '<div class="row mt2" style="gap:8px"><button class="chip' + (wkOff === 0 ? ' on' : '') + '" data-w="0">هالأسبوع</button><button class="chip' + (wkOff === 1 ? ' on' : '') + '" data-w="1">الأسبوع الجاي</button></div>' +
        (!canWeek ? '<div class="card mt" style="background:#FBF3D9;box-shadow:none"><b>حجوزات الأسبوع الجاي تنفتح إلك ' + LV_OPEN[lv] + '</b><br><span class="small">' + (A.LEVELS[lv] || A.LEVELS.bronze).e + ' اللي مستواه أعلى يحجز قبل، ويرن موبايلك لما يجي دورك</span></div>' :
          '<div class="scroll-x" style="padding:12px 0 0">' + days.map(d => '<button class="chip' + (d === sel ? ' on' : '') + '" data-d="' + d + '">' + dayLbl(d, today) + (myDay.has(d) ? ' ✓' : '') + '</button>').join('') + '</div>' +
          '<div class="col mt" style="gap:10px">' + (slotsOf(sel).length ? slotsOf(sel).map(s => {
            const n = taken(s.id, sel), full = n >= s.capacity, my = (b.bookings || []).some(x => x.slot_id === s.id && x.day === sel && x.mine), stTime = new Date(sel + 'T' + s.starts.slice(0, 5) + ':00+03:00').getTime();
            const past = stTime <= now;
            return '<div class="card row" style="gap:12px;' + (my ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : full || past ? 'opacity:.55' : '') + '"><span class="grow"><b style="font-size:18px">' + t12(s.starts) + ' – ' + t12(s.ends) + '</b><br><span class="tiny muted">' + (my ? 'محجوزلك ✓' : full ? 'ممتلئ' : 'باقي <span class="num">' + (s.capacity - n) + '</span> من <span class="num">' + s.capacity + '</span>') + '</span></span>' +
              (my || full || past ? '' : myDay.has(sel) ? '<span class="tiny muted">عندك شفت باليوم</span>' : '<button class="btn sm" data-bk="' + s.id + '">احجز</button>') + '</div>';
          }).join('') : '<p class="small muted">ماكو شفتات بهذا اليوم</p>') + '</div>') +
        '<div class="card flat mt2"><b>القواعد</b><p class="small" style="margin:6px 0 0;line-height:1.9">• تبدي الشفت من «بدء الشفت» وانت داخل عانة<br>• تتأخر أكثر من 20 دقيقة: تنقص <span class="num">5</span><br>• تطلع قبل ما يخلص: تنقص <span class="num">5</span><br>• الغياب بلا إلغاء: ناقص <span class="num">15</span><br>• تلغي قبل يوم عادي، وقبل ساعة بس بسبب (طارئ أو مرض)<br>• حجوزات الأسبوع الجاي: ' + A.LEVELS.gold.e + ' الخميس 6 المغرب · ' + A.LEVELS.silver.e + ' الجمعة 10 الصبح · ' + A.LEVELS.bronze.e + ' الجمعة 4 العصر</p></div></div>';
      A.drvBindOn(root);
      A.$$('[data-w]', root).forEach(x => x.onclick = () => { wkOff = +x.dataset.w; sel = null; draw().catch(A.fail) });
      A.$$('[data-d]', root).forEach(x => x.onclick = () => { sel = x.dataset.d; draw().catch(A.fail) });
      A.$$('[data-bk]', root).forEach(x => x.onclick = async () => {
        const s = (b.slots || []).find(y => y.id === x.dataset.bk);
        if (!(await A.ask('تحجز شفت ' + dayLbl(sel, today) + '؟', t12(s.starts) + ' – ' + t12(s.ends), 'إي، احجز'))) return;
        try { await A.api.shiftBook(s.id, sel); A.toast('انحجز ✓'); draw() } catch (e) { A.fail(e) }
      });
      A.$$('[data-cx]', root).forEach(x => x.onclick = async () => {
        const bk = mine.find(y => y.id === x.dataset.cx), soon = new Date(bk.starts_at).getTime() - Date.now() < 864e5;
        if (soon) {
          A.sheet('<h2 class="t t2">ليش تلغي؟</h2><p class="small muted">باقي أقل من يوم على الشفت</p><div class="col mt" style="gap:8px">' + ['طارئ', 'مريض', 'سيارتي/ماطوري عاطل'].map(r => '<button class="btn ghost" data-r="' + r + '">' + r + '</button>').join('') + '</div>', (el, close) => {
            A.$$('[data-r]', el).forEach(y => y.onclick = async () => { close(); try { await A.api.shiftCancel(bk.id, y.dataset.r); A.toast('انلغى'); draw() } catch (e) { A.fail(e) } });
          });
          return;
        }
        if (!(await A.ask('تلغي هذا الشفت؟', '', 'إي، ألغيه', true))) return;
        try { await A.api.shiftCancel(bk.id, null); A.toast('انلغى'); draw() } catch (e) { A.fail(e) }
      });
      A.$$('[data-st]', root).forEach(x => x.onclick = async () => {
        x.disabled = true;
        try { const p = await A.myLocation(); await A.api.shiftStart(x.dataset.st, p[0], p[1]); A.toast('بدا شفتك — بالتوفيق'); await A.ensureDriver(); draw() } catch (e) { if (A.boxErr && A.boxErr(e, () => x.click())) { x.disabled = false; return } A.fail(e); x.disabled = false }
      });
      A.$$('[data-en]', root).forEach(x => x.onclick = async () => { if (!(await A.ask('خلّصت الشفت؟', '', 'إي، خلّصت'))) return; try { await A.api.shiftEnd(x.dataset.en); draw() } catch (e) { A.fail(e) } });
    };
    await draw();
    const t = setInterval(() => draw().catch(() => { }), 60000);
    A.onLeave(() => clearInterval(t));
  });

  // ═════════ شفتات السواق: الإدارة ═════════
  A.route('/a/shifts', async () => {
    if (!A.admEnsure('drivers')) return;
    A.view('<div class="spin"></div>', 'admin');
    let wkOff = 0, sel = null;
    const draw = async () => {
      const base = await A.api.shiftBoard(null), wk = ymdAdd(base.week, wkOff * 7), b = wkOff ? await A.api.shiftBoard(wk) : base, today = base.today;
      const days = Array.from({ length: 7 }, (_, i) => ymdAdd(wk, i));
      if (!sel || !days.includes(sel)) sel = days.includes(today) ? today : days[0];
      const slotsOf = ymd => (b.slots || []).filter(s => s.dow === dowOf(ymd));
      const root = A.$('#app .page');
      root.innerHTML = A.admHead('الشفتات', '<p class="small muted" style="position:relative;margin:8px 0 0">السائق يحجز شفته، واللي بدوامه يسبق الكل بالطلبات</p>') +
        '<div class="scroll-x" style="margin-top:14px"><a class="chip" href="#/a/drivers">' + I('back', 14) + ' السواق</a><button class="chip' + (wkOff === 0 ? ' on' : '') + '" data-w="0">هالأسبوع</button><button class="chip' + (wkOff === 1 ? ' on' : '') + '" data-w="1">الأسبوع الجاي</button></div>' +
        '<div class="scroll-x" style="padding-top:10px">' + days.map(d => { const n = (b.bookings || []).filter(x => x.day === d).length; return '<button class="chip' + (d === sel ? ' on' : '') + '" data-d="' + d + '">' + dayLbl(d, today) + ' <span class="num">' + n + '</span></button>' }).join('') + '</div>' +
        '<div class="pad"><div class="col mt" style="gap:10px">' + (slotsOf(sel).length ? slotsOf(sel).map(s => {
          const bk = (b.bookings || []).filter(x => x.slot_id === s.id && x.day === sel);
          return '<div class="card" style="' + (s.active ? '' : 'opacity:.55') + '"><div class="row between"><b style="font-size:18px">' + t12(s.starts) + ' – ' + t12(s.ends) + '</b><span class="row" style="gap:6px"><span class="pill ' + (bk.length >= s.capacity ? 'tq' : 'sand') + '"><span class="num">' + bk.length + '/' + s.capacity + '</span></span><button class="icon-btn" data-es="' + s.id + '" aria-label="عدّل">' + I('edit', 18, '#0A7874') + '</button></span></div>' +
            (bk.length ? '<div class="col mt" style="gap:6px">' + bk.map(x => '<div class="row" style="gap:8px"><span style="font-size:16px">' + (A.LEVELS[x.level] || A.LEVELS.bronze).e + '</span><span class="grow small"><b>' + esc(x.name || '') + '</b></span><span class="pill ' + (x.started_at && !x.ended_at ? 'tq' : x.ended_at ? 'sand' : new Date(x.starts_at).getTime() < Date.now() ? 'orange' : 'mint') + '" style="height:24px;font-size:11px">' + (x.started_at && !x.ended_at ? 'بالشفت' : x.ended_at ? 'خلص' : new Date(x.starts_at).getTime() < Date.now() ? 'ما بدا' : 'محجوز') + '</span></div>').join('') + '</div>' : '<p class="tiny muted" style="margin:6px 0 0">محد حاجز بعد</p>') + '</div>';
        }).join('') : '<p class="small muted">ماكو شفتات بهذا اليوم</p>') + '</div>' +
        '<button class="btn mt" id="ns">' + I('plus', 18, '#fff', 2.6) + 'شفت جديد</button>' +
        '<div class="card flat mt"><b>كل الشفتات بالأسبوع</b><div class="col mt" style="gap:6px">' + ((b.slots || []).length ? DAYS.map((dn, i) => { const l = (b.slots || []).filter(s => s.dow === i); return l.length ? '<div class="row" style="gap:8px;align-items:flex-start"><b class="small" style="width:70px;flex:none">' + dn + '</b><span class="row grow" style="gap:6px;flex-wrap:wrap">' + l.map(s => '<span class="pill sand">' + t12(s.starts) + '–' + t12(s.ends) + ' · <span class="num">' + s.capacity + '</span></span>').join('') + '</span></div>' : '' }).join('') : '<p class="small muted">بعد ما سويت شفتات — اضغط «شفت جديد»</p>') + '</div></div>' +
        '<p class="tiny muted mt">حجوزات الأسبوع الجاي: ' + A.LEVELS.gold.e + ' الخميس 6 المغرب · ' + A.LEVELS.silver.e + ' الجمعة 10 الصبح · ' + A.LEVELS.bronze.e + ' الجمعة 4 العصر</p></div>';
      A.$$('[data-w]', root).forEach(x => x.onclick = () => { wkOff = +x.dataset.w; sel = null; draw().catch(A.fail) });
      A.$$('[data-d]', root).forEach(x => x.onclick = () => { sel = x.dataset.d; draw().catch(A.fail) });
      A.$('#ns', root).onclick = () => slotSheet(null, dowOf(sel), () => draw().catch(() => { }));
      A.$$('[data-es]', root).forEach(x => x.onclick = () => slotSheet((b.slots || []).find(s => s.id === x.dataset.es), null, () => draw().catch(() => { })));
    };
    await draw();
  });
  function slotSheet(s, dow, onDone) {
    const d = Object.assign({ starts: '10:00', ends: '16:00', capacity: 3, active: true }, s || {});
    const days = new Set(s ? [s.dow] : [dow]);
    A.sheet('<h2 class="t t2">' + (s ? 'عدّل الشفت' : 'شفت جديد') + '</h2><p class="lbl mt">' + (s ? 'اليوم' : 'الأيام') + '</p><div class="row" style="gap:6px;flex-wrap:wrap">' + DAYS.map((t, i) => '<button type="button" class="chip' + (days.has(i) ? ' on' : '') + '" data-dw="' + i + '">' + t + '</button>').join('') + '</div>' +
      '<div class="row mt" style="gap:8px"><label class="field grow" style="height:50px">من <input id="a1" type="time" value="' + esc(String(d.starts).slice(0, 5)) + '"></label><label class="field grow" style="height:50px">إلى <input id="a2" type="time" value="' + esc(String(d.ends).slice(0, 5)) + '"></label></div>' +
      '<label class="row between mt"><span>كم سائق؟</span><span class="field" style="height:48px;width:100px"><input id="cp" type="number" inputmode="numeric" min="1" max="50" value="' + d.capacity + '" style="text-align:center"></span></label>' +
      (s ? '<label class="row between mt"><b>شغّال</b><button type="button" class="sw' + (d.active ? ' on' : '') + '" id="ac"><i></i></button></label>' : '') +
      '<button class="btn mt" id="sv">احفظ</button>' + (s ? '<button class="btn red mt" id="dl">امسح الشفت</button>' : ''), (el, close) => {
        A.$$('[data-dw]', el).forEach(b => b.onclick = () => { const i = +b.dataset.dw; if (s) { days.clear(); days.add(i); A.$$('[data-dw]', el).forEach(x => x.classList.toggle('on', x === b)) } else { days.has(i) ? days.delete(i) : days.add(i); b.classList.toggle('on') } });
        const ac = A.$('#ac', el); if (ac) ac.onclick = () => { d.active = !d.active; ac.classList.toggle('on', d.active) };
        A.$('#sv', el).onclick = async () => {
          const a1 = A.$('#a1', el).value, a2 = A.$('#a2', el).value, cp = +A.$('#cp', el).value;
          if (!a1 || !a2 || a1 === a2) return A.toast('الوقت غلط', true); if (!(cp >= 1 && cp <= 50)) return A.toast('العدد غلط', true); if (!days.size) return A.toast('اختار يوم', true);
          try { for (const w of days) await A.api.slotSave({ id: s ? s.id : null, dow: w, starts: a1, ends: a2, capacity: cp, active: d.active }); close(); A.toast('انحفظ ✓'); onDone && onDone() } catch (e) { A.fail(e) }
        };
        const dl = A.$('#dl', el); if (dl) dl.onclick = async () => { close(); if (!(await A.ask('تمسح الشفت؟', 'الحجوزات اللي عليه تبقى', 'امسح', true))) return; try { await A.api.slotDelete(s.id); onDone && onDone() } catch (e) { A.fail(e) } };
      });
  }
})();
