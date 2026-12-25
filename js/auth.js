// فرات — الدخول والتسجيل
(function () {
  // الدخول بالإيميل (FOURAT.AUTH = 'email'): من 1.16.0 إيميل + كلمة مرور؛ حساب جديد = اسم + رقم + إيميل + كلمة، والإيميل يتأكّد برمز مرة وحدة.
  // فحوصات المتصفح (?mock=1 بدون &email=1) تبقى تدخل بالرقم مثل قبل.
  const F = window.FOURAT || {};
  const TEST = /[?&]mock=1/.test(location.search) && !/[?&]email=1/.test(location.search);
  const EMAIL = F.AUTH === 'email' && !TEST;
  const NO_OTP = !EMAIL && (!!F.NO_OTP || TEST);
  const OTP_LEN = Number(F.OTP_LEN) || 6;
  const A = App, S = A.S, esc = A.esc;
  A.EMAIL_LOGIN = EMAIL;
  const needPhone = () => EMAIL && S.user && S.profile && !S.profile.phone;

  // ───────── بعد الدخول: لوين يروح ─────────
  A.afterLogin = async function () {
    await A.loadMe();
    if (needPhone()) return A.go('/phone', true);
    if (A.NATIVE && S.user) A.push.refresh(S.role === 'admin' ? 'admin' : S.role || 'customer');
    if (NO_OTP && S.user) { let ok = true; try { ok = await A.api.myPwSet() } catch (e) { } if (!ok) return A.go('/set-pass', true) }
    const r = S.role;
    if (r === 'admin' && A.isStaff()) return A.go('/a/home', true);
    if (r === 'shop') {
      S.shop = S.shopPerm = null;
      await A.loadShop();
      if (!S.shop) return A.go('/join-shop', true);
      return A.go(S.shop.status === 'active' ? A.shopFirst() : '/pending', true);
    }
    if (r === 'driver') {
      S.driver = await A.api.myDriver();
      if (!S.driver) return A.go('/join-driver', true);
      return A.go(S.driver.status === 'active' ? '/d/home' : '/pending', true);
    }
    A.setRole('customer');
    const ads = await A.api.addresses();
    if (ads.length && !S.address) { S.address = ads[0]; A.store.set('address', S.address) }
    if (!S.profile || !S.profile.name || !ads.length) return A.go('/setup', true);
    A.go('/home', true);
  };
  A.logout = async function () {
    if (!(await A.ask('تطلع من الحساب؟', '', 'إي، اطلع', true))) return;
    // هذا الموبايل ما يوصله إشعارات الحساب بعد ما يطلع
    try { const t = A.store.get('pushTok', ''); if (t) await A.api.dropPushToken(t) } catch (e) { }
    A.store.del('pushTok'); A.store.del('natFor'); A.store.del('pushAt');
    try { await A.api.signOut() } catch (e) { }
    try { A.stopShopWatch && A.stopShopWatch(); A.stopDriverWatch && A.stopDriverWatch(); A.stopDriverMine && A.stopDriverMine(); A.Ring && A.Ring.stop && A.Ring.stop() } catch (e) { }
    A.$$('.ring').forEach(x => x.remove());
    S.user = S.profile = S.shop = S.driver = S.shopPerm = S.shopList = null; S.address = null; A.store.del('shopId'); A.store.del('address'); A.cartClear();
    A.go('/login', true);
  };

  // ───────── مكان على الخريطة ─────────
  A.pickLocation = function (lat, lng, title) {
    return new Promise(async res => {
      const o = A.overlay(
        '<div style="position:relative;height:100%;background:#ECE6DA"><div class="map" id="pickmap" style="position:absolute;inset:0"></div>' +
        '<div style="position:absolute;top:16px;right:16px;left:16px;z-index:500;display:flex;gap:10px;align-items:center">' +
        '<button class="icon-btn white" data-x aria-label="رجوع">' + I('back', 20) + '</button>' +
        '<span class="pill" style="background:#fff;height:42px;padding:0 16px;font-size:14px;box-shadow:0 6px 18px rgba(15,42,68,.15)">' + I('pin', 18, '#0A7874') + esc(title || 'حرّك الخريطة وحط الدبوس بالمكان') + '</span></div>' +
        pinHTML() +
        '<button class="icon-btn white" data-me aria-label="موقعي" style="position:absolute;bottom:110px;left:20px;z-index:500;width:54px;height:54px">' + I('target', 24, '#0A7874') + '</button>' +
        '<div style="position:absolute;bottom:0;left:0;right:0;z-index:500;padding:16px 20px calc(24px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,rgba(255,255,255,.95) 30%)">' +
        '<button class="btn" data-ok>هنا المكان ' + I('check', 20, '#fff', 2.6) + '</button></div></div>', 'pick temp');
      let map = null;
      const close = v => { o.remove(); res(v) };
      o.querySelector('[data-x]').onclick = () => close(null);
      try {
        const c = (lat && lng) ? [lat, lng] : A.FOURAT_CENTER();
        map = await A.makeMap(o.querySelector('#pickmap'), c[0], c[1], 16);
      } catch (e) { A.fail(e) }
      o.querySelector('[data-ok]').onclick = () => { if (!map) return close(null); const c = map.getCenter(); close([c.lat, c.lng]) };
      o.querySelector('[data-me]').onclick = async () => { try { const p = await A.myLocation(); map && map.setView(p, 17) } catch (e) { A.fail(e) } };
    });
  };
  A.FOURAT_CENTER = () => window.FOURAT.CENTER;
  function pinHTML(label) {
    return '<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-100%);z-index:450;display:flex;flex-direction:column;align-items:center;pointer-events:none">' +
      (label ? '<span class="pill navy" style="height:36px;font-size:14px;margin-bottom:6px">' + esc(label) + '</span>' : '') +
      '<svg viewBox="0 0 56 72" width="50" height="64" aria-hidden="true"><path d="M28 70C28 70 3 42 3 27a25 25 0 0 1 50 0c0 15-25 43-25 43Z" fill="#0A7874" stroke="#fff" stroke-width="4"/><circle cx="28" cy="27" r="13" fill="#fff"/><path d="M28 18l9 8v9H19v-9Z" fill="#0F2A44"/></svg></div>';
  }
  A.pinHTML = pinHTML;

  // ───────── شاشة الدخول ─────────
  A.route('/login', () => {
    if (S.user) return A.afterLogin();
    let role = S.role === 'admin' ? 'customer' : (S.role || 'customer');
    const tile = (k, label, ic) => '<button type="button" class="rt" data-r="' + k + '" aria-pressed="' + (role === k) + '">' + I(ic, 30, '#0A7874') + label + '</button>';
    const el = A.view(
      '<style>.rt{position:relative;height:88px;border:0;border-radius:20px;background:var(--sand);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:16px;font-weight:600}' +
      '.rt[aria-pressed=true]{background:var(--navy);color:#fff}.rt[aria-pressed=true] svg{stroke:#1BB5B0}' +
      '.rt[aria-pressed=true]::after{content:"";position:absolute;top:8px;left:8px;width:20px;height:20px;border-radius:50%;background:#1BB5B0 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M5 12.5l4.5 4.5L19 7.5%27 fill=%27none%27 stroke=%27%230F2A44%27 stroke-width=%273.4%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") center/13px no-repeat}</style>' +
      '<div style="position:relative;height:440px;overflow:hidden;background:#1BB5B0"><div style="position:absolute;top:-30px;left:0;right:0">' + SCENES.river + '</div>' +
      '<div style="position:absolute;top:40px;left:0;right:0;display:flex;flex-direction:column;align-items:center">' +
      '<div class="row" style="gap:8px"><span class="t" style="font-size:52px">فرات</span>' + LOGO(52) + '</div><span style="font-size:15px;font-weight:600">خير الفرات لبيتك</span></div></div>' +
      '<div style="position:relative;margin-top:-30px;background:#fff;border-radius:32px 32px 0 0;padding:24px 20px 30px">' +
      '<h1 class="t t1">هلا بيك</h1><p class="muted" style="margin:4px 0 14px">اختار انت منو، واكتب رقمك</p>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px" role="group" aria-label="انت منو">' + tile('customer', 'زبون', 'bag') + tile('shop', 'محل', 'shop') + tile('driver', 'سائق', 'moto') + '</div>' +
      (EMAIL ? '<div id="sgx" style="display:none">' +
          '<label class="field mt" style="height:60px;border-radius:20px">' + I('user', 20, '#0A7874') + '<input id="snm" autocomplete="name" placeholder="اسمك" aria-label="اسمك" style="font-size:18px"></label>' +
          phoneField().replace('id="pn"', 'id="spn"') + '<p class="tiny muted" style="margin:6px 6px 0">رقم موبايلك ضروري — المحل والسائق يتصلون بيك عليه</p></div>' +
        '<label class="field mt" dir="ltr" style="height:60px;border-radius:20px">' + I('chat', 20, '#0A7874') +
        '<input id="em" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="name@email.com" aria-label="الإيميل" style="font-size:18px;font-weight:600"></label>' +
        '<label class="field mt" style="height:60px;border-radius:20px">' + I('lock', 20, '#0A7874') + '<input id="epw" type="password" autocomplete="current-password" placeholder="كلمة المرور" aria-label="كلمة المرور" style="font-size:18px"><button type="button" id="eye2" class="icon-btn" aria-label="اظهر كلمة المرور" style="width:40px;height:40px;background:none">' + I('info', 18, '#7D8E9E') + '</button></label>' +
        '<div class="row between" id="fgw" style="padding:8px 4px 0"><span></span><button type="button" id="fgt" class="link" style="background:none;border:0;font-size:14px">نسيت كلمة المرور؟</button></div>'
      : '<label class="field mt" dir="ltr" style="height:60px;border-radius:20px;padding:0 8px 0 16px"><span style="height:44px;padding:0 12px;border-radius:14px;background:#fff;display:flex;align-items:center;font-weight:600">+964</span>' +
      '<input id="ph" type="tel" inputmode="numeric" autocomplete="tel" data-ph="964" placeholder="770 000 0000" aria-label="رقم الموبايل" style="font-size:20px;font-weight:600;letter-spacing:1px"></label>') +
      (NO_OTP ? '<div id="pww" style="display:none"><label class="field mt" style="height:60px;border-radius:20px">' + I('lock', 20, '#0A7874') + '<input id="pw" type="password" autocomplete="current-password" placeholder="كلمة المرور" aria-label="كلمة المرور" style="font-size:18px"><button type="button" id="eye" class="icon-btn" aria-label="اظهر كلمة المرور" style="background:none;width:40px;height:40px">' + I('info', 18, '#7D8E9E') + '</button></label>' +
        '<button type="button" id="forgot" class="link" style="background:none;border:0;padding:8px 4px 0;font-size:14px">نسيت كلمة المرور؟</button></div>' : '') +
      '<button class="btn mt" id="send" style="height:60px;border-radius:20px"><span id="sendT">' + (EMAIL ? 'ادخل' : NO_OTP ? 'ادخل' : 'أرسل الرمز على الواتساب') + '</span> ' + I('fwd', 20, '#fff', 2.6) + '</button>' +
      (EMAIL ? '<button type="button" id="swm" class="btn ghost mt" style="height:54px;border-radius:20px">ما عندك حساب؟ <b style="color:#0A7874">سجّل هسه</b></button>' : '') +
      '<p class="tiny muted" style="text-align:center;margin:12px 0 0">من تدخل، يعني موافق على <a href="#/terms">الشروط</a> و<a href="#/privacy">الخصوصية</a></p>' +
      (A.MOCK && EMAIL ? '<p class="tiny" style="text-align:center;color:#C2410C;line-height:1.7">نسخة تجربة: «سجّل هسه» بأي إيميل وكلمة مرور، والرمز <b class="num">123456</b><br>والرقم: 0770 000 0001 إدارة · 0002 زبون · 0003 محل · 0004 سائق</p>' : '') +
      (A.MOCK && !EMAIL ? '<p class="tiny" style="text-align:center;color:#C2410C;line-height:1.7">' + (window.MockAPI && MockAPI.PREVIEW_PW ? 'نسخة تجربة: 0770 000 0001 إدارة · 0002 زبون · 0003 محل · 0004 سائق<br>كلمة المرور لكلهم: <b class="num">123456</b>' : 'وضع التجربة: اكتب أي رقم وادخل') + '</p>' : '') + '</div>', false);
    A.$$('.rt', el).forEach(b => b.onclick = () => { role = b.dataset.r; A.$$('.rt', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))) });
    if (EMAIL) {
      // الدخول: إيميل + كلمة مرور. حساب جديد: اسم + رقم + إيميل + كلمة مرور، والإيميل يتأكّد برمز مرة وحدة
      const em = A.$('#em', el), pw = A.$('#epw', el), sendE = A.$('#send', el);
      let mode = sessionStorage.getItem('fourat.signMode') === 'new' ? 'new' : 'in';
      em.value = A.store.get('lastEmail', '');
      const paint = () => {
        A.$('#sgx', el).style.display = mode === 'new' ? '' : 'none';
        A.$('#fgw', el).style.display = mode === 'new' ? 'none' : '';
        A.$('#sendT', el).textContent = mode === 'new' ? 'سوّي حسابي' : 'ادخل';
        pw.placeholder = mode === 'new' ? 'اختار كلمة مرور (6 أو أكثر)' : 'كلمة المرور';
        pw.autocomplete = mode === 'new' ? 'new-password' : 'current-password';
        A.$('#swm', el).innerHTML = mode === 'new' ? 'عندك حساب؟ <b style="color:#0A7874">ادخل</b>' : 'ما عندك حساب؟ <b style="color:#0A7874">سجّل هسه</b>';
        el.querySelector('h1').textContent = mode === 'new' ? 'حساب جديد' : 'هلا بيك';
        el.querySelector('h1 + p').textContent = mode === 'new' ? 'اختار انت منو، واكتب معلوماتك' : 'اختار انت منو، وادخل بإيميلك';
      };
      paint();
      A.$('#swm', el).onclick = () => { mode = mode === 'new' ? 'in' : 'new'; sessionStorage.setItem('fourat.signMode', mode); paint() };
      A.$('#eye2', el).onclick = () => { pw.type = pw.type === 'password' ? 'text' : 'password' };
      const mailOk = () => { const m = em.value.trim().toLowerCase().replace(/\s+/g, ''); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(m)) { A.toast('اكتب الإيميل صحيح، مثل ali@gmail.com أو ali@icloud.com', true); return null } return m };
      const toCode = (m, kind) => {
        sessionStorage.setItem('fourat.mailFor', m); sessionStorage.setItem('fourat.mailKind', kind); sessionStorage.setItem('fourat.codeAt', String(Date.now()));
        A.setRole(role); A.store.set('lastEmail', m); A.go('/mail-code');
      };
      // نسيت كلمة المرور (أو حساب قديم بلا كلمة): رمز على الإيميل ← يختار كلمة جديدة
      A.$('#fgt', el).onclick = async () => {
        const m = mailOk(); if (!m) return;
        if (!(await A.ask('ندزلك رمز على الإيميل؟', m + '\nبعدها تختار كلمة مرور جديدة', 'إي، دز'))) return;
        try { const r = await A.api.emailCode(m, false); if (r && r.test_code) A.toast('رمز التجربة: ' + r.test_code); toCode(m, 'reset') } catch (e) { A.fail(e) }
      };
      const goE = async () => {
        const m = mailOk(); if (!m) return;
        const p = pw.value;
        if (mode === 'in') {
          if (!p) return A.toast('اكتب كلمة المرور', true);
          sendE.disabled = true;
          try { await A.api.emailLogin(m, p); A.setRole(role); A.store.set('lastEmail', m); sessionStorage.removeItem('fourat.signMode'); await A.afterLogin() }
          catch (e) { A.fail(e) } finally { sendE.disabled = false }
          return;
        }
        const nm = A.$('#snm', el).value.trim(), ph = A.$('#spn', el).value;
        if (nm.length < 2) return A.toast('اكتب اسمك', true);
        if (!A.normPhone(ph)) return A.toast('اكتب رقم موبايلك صحيح، مثل 0770 123 4567', true);
        if (p.length < 6) return A.toast('كلمة المرور لازم 6 حروف أو أرقام على الأقل', true);
        sendE.disabled = true;
        try {
          const r = await A.api.emailSignUp(m, p, nm);
          sessionStorage.setItem('fourat.signName', nm); sessionStorage.setItem('fourat.signPhone', ph);
          if (r && r.test_code) A.toast('رمز التجربة: ' + r.test_code);
          toCode(m, 'signup');
        } catch (e) { A.fail(e) } finally { sendE.disabled = false }
      };
      sendE.onclick = goE; [em, pw].forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') goE() }));
      return;
    }
    const ph = A.$('#ph', el); ph.value = A.store.get('lastPhone', '') ? A.showPhone(A.store.get('lastPhone', '')).slice(1) : '';
    const send = A.$('#send', el);
    const go = async () => {
      const p = A.normPhone(ph.value);
      if (!p) return A.toast('اكتب رقم موبايل عراقي صحيح، مثل 0770 123 4567', true);
      send.disabled = true;
      if (NO_OTP) {
        try {
          const pw = A.$('#pw', el), pww = A.$('#pww', el);
          if (pww.style.display !== 'none') {
            if (!pw.value) { send.disabled = false; return A.toast('اكتب كلمة المرور', true) }
            await A.api.passLogin(p, pw.value);
          } else {
            const st = await A.api.loginState(p);
            if (st === 'set') { pww.style.display = ''; pw.focus(); send.disabled = false; return }
            await A.api.quickLogin(p);   // جديد أو بعده ما اختار كلمة: يدخل ويختار وحدة هسه
          }
          A.setRole(role); A.store.set('lastPhone', p); await A.afterLogin();
        } catch (e) { A.fail(e) } finally { send.disabled = false }
        return;
      }
      try {
        const r = await A.api.sendCode(p);
        A.setRole(role); A.store.set('lastPhone', p);
        sessionStorage.setItem('fourat.codeFor', p); sessionStorage.setItem('fourat.codeAt', String(Date.now()));
        if (r && r.test_code) A.toast('رمز التجربة: ' + r.test_code);
        A.go('/code');
      } catch (e) { A.fail(e) } finally { send.disabled = false }
    };
    send.onclick = go; ph.addEventListener('keydown', e => { if (e.key === 'Enter') go() });
    if (NO_OTP) {
      // من يغيّر الرقم، نرجع نسأل من جديد
      ph.addEventListener('input', () => { A.$('#pww', el).style.display = 'none'; A.$('#pw', el).value = '' });
      A.$('#pw', el).addEventListener('keydown', e => { if (e.key === 'Enter') go() });
      A.$('#eye', el).onclick = () => { const x = A.$('#pw', el); x.type = x.type === 'password' ? 'text' : 'password' };
      A.$('#forgot', el).onclick = () => A.sheet('<h2 class="t t2">نسيت كلمة المرور؟</h2><p style="line-height:1.8">احجي ويّا إدارة فرات وگلّهم رقمك. يصفّرون كلمة المرور، وبعدها تدخل برقمك وتختار كلمة جديدة.</p><button class="btn mt" data-ok>زين</button>', (e2, c) => { e2.querySelector('[data-ok]').onclick = c });
    }
  }, { public: true });

  // ───────── اختار كلمة مرور (أول دخول، أو بعد ما الإدارة صفّرتها) ─────────
  A.route('/set-pass', async () => {
    if (!S.user) return A.go('/login', true);
    const el = A.view('<div class="hdr-navy" style="padding-bottom:30px;text-align:center"><div style="display:flex;justify-content:center;margin-top:10px">' + LOGO(64, '#1BB5B0', '#fff', '#1BB5B0') + '</div>' +
      '<h1 class="t t1" style="margin:12px 0 4px">اختار كلمة مرور</h1><p class="muted" style="margin:0">حتى محد يگدر يدخل بحسابك غيرك</p></div>' +
      '<div class="pad col" style="gap:12px;margin-top:18px">' +
      '<div class="card flat row" style="gap:10px"><span style="display:flex">' + I('lock', 22, '#0A7874') + '</span><span class="small">كل مرة تدخل لفرات، تكتب ' + (EMAIL ? 'إيميلك' : 'رقمك') + ' وهاي الكلمة. <b>احفظها زين</b>.</span></div>' +
      '<label class="field" style="height:58px">' + I('lock', 20, '#0A7874') + '<input id="p1" type="password" autocomplete="new-password" placeholder="كلمة المرور (6 أو أكثر)" style="font-size:18px"></label>' +
      '<label class="field" style="height:58px">' + I('lock', 20, '#0A7874') + '<input id="p2" type="password" autocomplete="new-password" placeholder="اكتبها مرة ثانية" style="font-size:18px"></label>' +
      '<label class="row small" style="gap:8px"><input type="checkbox" id="sh"> اظهر الكلمة</label>' +
      '<button class="btn mt" id="sv" style="height:60px">احفظ وادخل</button>' +
      '<button class="btn ghost" id="out">اطلع</button></div>', false);
    A.$('#sh', el).onchange = e => { A.$('#p1', el).type = A.$('#p2', el).type = e.target.checked ? 'text' : 'password' };
    A.$('#out', el).onclick = () => A.logout();
    const sv = A.$('#sv', el);
    sv.onclick = async () => {
      const a = A.$('#p1', el).value, b = A.$('#p2', el).value;
      if (a.length < 6) return A.toast('كلمة المرور لازم 6 حروف أو أرقام على الأقل', true);
      if (a !== b) return A.toast('الكلمتين مو نفس الشي', true);
      sv.disabled = true;
      try { await A.api.setPassword(a); A.toast('انحفظت كلمة المرور ✓'); await A.afterLogin() } catch (e) { A.fail(e) } finally { sv.disabled = false }
    };
  });

  // «غيّر كلمة المرور» من الحساب
  A.passRow = id => EMAIL ? A.passRowPw(id + 'k') + '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-bottom:1px solid #ECE6DA;background:none;text-align:right"><span class="ico">' + I('phone', 20, '#0A7874') + '</span><span class="grow"><b>رقم موبايلك</b><br><span class="small muted num" dir="ltr" style="display:inline-block">' + esc(S.profile && S.profile.phone ? A.showPhone(S.profile.phone) : 'ما مكتوب') + '</span></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</button>' : NO_OTP ? '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-bottom:1px solid #ECE6DA;background:none;text-align:right"><span class="ico">' + I('lock', 20, '#0A7874') + '</span><span class="grow"><b>كلمة المرور</b><br><span class="small muted">غيّرها</span></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</button>' : '';
  A.passRowPw = id => '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-bottom:1px solid #ECE6DA;background:none;text-align:right"><span class="ico">' + I('lock', 20, '#0A7874') + '</span><span class="grow"><b>كلمة المرور</b><br><span class="small muted">غيّرها</span></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</button>';
  const pwSheet = () => A.sheet('<h2 class="t t2">غيّر كلمة المرور</h2><div class="col mt" style="gap:10px"><label class="field">' + I('lock', 20, '#0A7874') + '<input id="p1" type="password" autocomplete="new-password" placeholder="الكلمة الجديدة (6 أو أكثر)"></label><label class="field">' + I('lock', 20, '#0A7874') + '<input id="p2" type="password" autocomplete="new-password" placeholder="اكتبها مرة ثانية"></label><button class="btn" id="sv">احفظ</button></div>', (e2, close) => {
    A.$('#sv', e2).onclick = async () => {
      const a = A.$('#p1', e2).value, c = A.$('#p2', e2).value;
      if (a.length < 6) return A.toast('كلمة المرور لازم 6 حروف أو أرقام على الأقل', true);
      if (a !== c) return A.toast('الكلمتين مو نفس الشي', true);
      try { await A.api.setPassword(a); close(); A.toast('تغيّرت كلمة المرور ✓') } catch (e) { A.fail(e) }
    };
  });
  A.bindPassRow = (root, id) => {
    const b = A.$('#' + id, root); if (!b) return;
    if (EMAIL) {
      const k = A.$('#' + id + 'k', root); if (k) k.onclick = pwSheet;
      b.onclick = () => A.sheet('<h2 class="t t2">غيّر رقم موبايلك</h2><p class="small muted" style="margin:4px 0 0">المحل والسائق يتصلون عليه</p>' + phoneField(S.profile && S.profile.phone) + '<button class="btn mt" id="sv">احفظ</button>', (e2, close) => {
        A.$('#sv', e2).onclick = async () => {
          try { S.profile = await A.api.setMyPhone(A.$('#pn', e2).value); close(); A.toast('انحفظ رقمك ✓'); A.render() } catch (e) { A.fail(e) }
        };
      });
      return;
    }
    b.onclick = () => A.sheet('<h2 class="t t2">غيّر كلمة المرور</h2><div class="col mt" style="gap:10px"><label class="field">' + I('lock', 20, '#0A7874') + '<input id="p1" type="password" autocomplete="new-password" placeholder="الكلمة الجديدة (6 أو أكثر)"></label><label class="field">' + I('lock', 20, '#0A7874') + '<input id="p2" type="password" autocomplete="new-password" placeholder="اكتبها مرة ثانية"></label><button class="btn" id="sv">احفظ</button></div>', (e2, close) => {
      A.$('#sv', e2).onclick = async () => {
        const a = A.$('#p1', e2).value, c = A.$('#p2', e2).value;
        if (a.length < 6) return A.toast('كلمة المرور لازم 6 حروف أو أرقام على الأقل', true);
        if (a !== c) return A.toast('الكلمتين مو نفس الشي', true);
        try { await A.api.setPassword(a); close(); A.toast('تغيّرت كلمة المرور ✓') } catch (e) { A.fail(e) }
      };
    });
  };
  // ───────── احذف حسابي ─────────
  A.deleteRow = id => '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-top:1px solid #ECE6DA;background:none;text-align:right;color:#C2410C"><span class="ico" style="background:#FDEEE6">' + I('trash', 20, '#C2410C') + '</span><span class="grow"><b>احذف حسابي</b></span>' + I('chev', 18, '#E8B9A0', 2.4) + '</button>';
  A.bindDeleteRow = (root, id) => {
    const b = A.$('#' + id, root); if (!b) return;
    b.onclick = () => A.sheet('<h2 class="t t2" style="color:#C2410C">احذف حسابي</h2>' +
      '<ul style="margin:8px 0 0;padding-inline-start:20px;line-height:1.9"><li>ينمسح اسمك ورقمك وعناوينك</li><li>ما تگدر تدخل بهذا الحساب بعد</li><li>طلباتك القديمة تبقى للحسابات بس بدون اسمك ورقمك</li><li>تگدر تسجّل بنفس الرقم من جديد كحساب جديد</li></ul>' +
      '<p class="small" style="margin:12px 0 6px">حتى نتأكد، اكتب كلمة <b>احذف</b>:</p><label class="field"><input id="cf" placeholder="احذف" autocomplete="off"></label>' +
      '<button class="btn red mt" id="go" disabled>احذف حسابي نهائياً</button><button class="btn ghost mt" id="no">لا، رجوع</button>', (el, close) => {
        const cf = A.$('#cf', el), go = A.$('#go', el);
        cf.oninput = () => { go.disabled = cf.value.trim() !== 'احذف' };
        A.$('#no', el).onclick = close;
        go.onclick = async () => {
          go.disabled = true;
          try {
            await A.api.deleteMyAccount();
            close();
            try { A.stopShopWatch && A.stopShopWatch(); A.stopDriverWatch && A.stopDriverWatch(); A.stopDriverMine && A.stopDriverMine(); A.Ring && A.Ring.stop && A.Ring.stop() } catch (e) { }
            A.$$('.ring').forEach(x => x.remove());
            S.user = S.profile = S.shop = S.driver = S.shopPerm = S.shopList = null; S.address = null;
            ['address', 'shopId', 'lastPhone', 'pushTok', 'pushAt'].forEach(k => A.store.del(k)); A.cartClear();
            A.go('/login', true); A.toast('انحذف حسابك');
          } catch (e) { A.fail(e); go.disabled = false }
        };
      });
  };

  // اللي داخل من قبل بدون كلمة مرور: نخليه يختار وحدة
  const _start = A.start;
  A.start = async function () {
    await _start();
    if (A.NATIVE && S.user && S.profile && S.profile.phone) A.push.refresh(S.role || 'customer');
    if (needPhone() && !/^#\/(phone|login|mail-code|set-pass|terms|privacy)/.test(location.hash)) return A.go('/phone', true);
    if (NO_OTP && S.user && !/^#\/(set-pass|login|terms|privacy)/.test(location.hash)) {
      try { if (!(await A.api.myPwSet())) A.go('/set-pass', true) } catch (e) { }
    }
  };

  // ───────── شاشة الرمز ─────────
  A.route('/code', () => {
    const phone = sessionStorage.getItem('fourat.codeFor');
    if (!phone) return A.go('/login', true);
    let code = '';
    const boxes = () => [0, 1, 2, 3].map(i => i < code.length
      ? '<span class="bx f">' + code[i] + '</span>'
      : (i === code.length ? '<span class="bx c"><i class="cr"></i></span>' : '<span class="bx"></span>')).join('');
    const key = k => '<button type="button" class="key" data-k="' + k + '">' + k + '</button>';
    const el = A.view(
      '<style>.bx{height:82px;border-radius:22px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-family:var(--f-title);font-weight:800;font-size:40px}' +
      '.bx.f{background:#1BB5B0;color:#0F2A44}.bx.c{box-shadow:inset 0 0 0 3px #1BB5B0;background:rgba(27,181,176,.12)}.bx i{display:block;width:3px;height:34px;border-radius:2px;background:#1BB5B0}' +
      '.key{height:62px;border:0;border-radius:18px;background:var(--sand);font-family:var(--f-title);font-weight:700;font-size:28px}.key:active{background:var(--mint)}</style>' +
      '<div style="min-height:100vh;background:#0F2A44;color:#fff;position:relative;overflow:hidden;display:flex;flex-direction:column">' +
      '<div class="watermark" style="top:-120px;left:-150px;opacity:.07">' + LOGO(440, '#fff', '#fff', '#fff') + '</div>' +
      '<div style="padding:16px"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button></div>' +
      '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:14px;padding:10px 20px 30px;position:relative">' +
      '<span style="width:76px;height:76px;border-radius:26px;background:#1BB5B0;display:flex;align-items:center;justify-content:center">' + I('chat', 38, '#0F2A44') + '</span>' +
      '<div style="text-align:center"><h1 class="t" style="font-size:32px">اكتب الرمز</h1><p style="margin:6px 0 0;color:#B9CCDB">دزيناه على الواتساب لـ <b class="num" style="color:#fff">' + esc(A.showPhone(phone)) + '</b></p></div>' +
      '<div id="bx" dir="ltr" style="margin-top:10px;display:grid;grid-template-columns:repeat(4,70px);gap:12px">' + boxes() + '</div>' +
      '<p id="rs" style="margin:6px 0 0;color:#B9CCDB;font-size:14px"></p></div>' +
      '<div style="background:#fff;border-radius:32px 32px 0 0;padding:22px 20px calc(26px + env(safe-area-inset-bottom,0px));color:#0F2A44">' +
      '<div dir="ltr" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(key).join('') +
      '<button type="button" class="link" id="wrong" dir="rtl" style="font-size:13px;line-height:1.3">الرقم<br>غلط؟</button>' + key(0) +
      '<button type="button" class="key" data-k="del" aria-label="امسح" style="background:#fff">' + I('del', 28) + '</button></div></div></div>', false);
    const redraw = () => A.$('#bx', el).innerHTML = boxes();
    let busy = false;
    const verify = async () => {
      busy = true;
      try { await A.api.verifyCode(phone, code); sessionStorage.removeItem('fourat.codeFor'); await A.afterLogin() }
      catch (e) { A.fail(e); code = ''; redraw(); try { navigator.vibrate && navigator.vibrate(200) } catch (x) { } }
      busy = false;
    };
    const press = k => {
      if (busy) return;
      if (k === 'del') code = code.slice(0, -1); else if (code.length < 4) code += k;
      redraw(); if (code.length === 4) verify();
    };
    A.$$('[data-k]', el).forEach(b => b.onclick = () => press(b.dataset.k));
    const onKey = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del') };
    document.addEventListener('keydown', onKey); A.onLeave(() => document.removeEventListener('keydown', onKey));
    A.$('#bk', el).onclick = A.$('#wrong', el).onclick = () => A.go('/login');
    const rs = A.$('#rs', el);
    const tick = () => {
      const left = 60 - Math.floor((Date.now() - Number(sessionStorage.getItem('fourat.codeAt') || 0)) / 1000);
      if (left > 0) rs.innerHTML = 'تگدر تطلبه مرة ثانية بعد <b class="num" style="color:#fff">0:' + String(left).padStart(2, '0') + '</b>';
      else rs.innerHTML = '<button class="link" id="again" style="color:#1BB5B0">ما وصلك؟ دزه مرة ثانية</button>';
      const ag = A.$('#again', el); if (ag) ag.onclick = async () => {
        try { const r = await A.api.sendCode(phone); sessionStorage.setItem('fourat.codeAt', String(Date.now())); if (r && r.test_code) A.toast('رمز التجربة: ' + r.test_code); else A.toast('دزيناه مرة ثانية') } catch (e) { A.fail(e) }
      };
    };
    tick(); const t = setInterval(tick, 1000); A.onLeave(() => clearInterval(t));
  }, { public: true });

  // ───────── رقم الموبايل (خانة) ─────────
  function phoneField(v) {
    return '<label class="field mt" dir="ltr" style="height:60px;border-radius:20px;padding:0 8px 0 16px"><span style="height:44px;padding:0 12px;border-radius:14px;background:#fff;display:flex;align-items:center;font-weight:600">+964</span>' +
      '<input id="pn" type="tel" inputmode="numeric" autocomplete="tel" data-ph="964" placeholder="770 000 0000" aria-label="رقم الموبايل" value="' + esc(v ? A.showPhone(v).slice(1) : '') + '" style="font-size:20px;font-weight:600;letter-spacing:1px"></label>';
  }

  // ───────── رمز الإيميل ─────────
  A.route('/mail-code', () => {
    const mail = sessionStorage.getItem('fourat.mailFor');
    if (!mail) return A.go('/login', true);
    if (S.user) return A.afterLogin();
    let code = '';
    const W = OTP_LEN > 6 ? 36 : 46;
    const boxes = () => Array.from({ length: OTP_LEN }, (_, i) => i < code.length
      ? '<span class="bx f">' + code[i] + '</span>'
      : (i === code.length ? '<span class="bx c"><i class="cr"></i></span>' : '<span class="bx"></span>')).join('');
    const key = k => '<button type="button" class="key" data-k="' + k + '">' + k + '</button>';
    const el = A.view(
      '<style>.bx{height:64px;border-radius:18px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-family:var(--f-title);font-weight:800;font-size:28px}' +
      '.bx.f{background:#1BB5B0;color:#0F2A44}.bx.c{box-shadow:inset 0 0 0 3px #1BB5B0;background:rgba(27,181,176,.12)}.bx i{display:block;width:3px;height:28px;border-radius:2px;background:#1BB5B0}' +
      '.key{height:58px;border:0;border-radius:18px;background:var(--sand);font-family:var(--f-title);font-weight:700;font-size:28px}.key:active{background:var(--mint)}</style>' +
      '<div style="min-height:100vh;background:#0F2A44;color:#fff;position:relative;overflow:hidden;display:flex;flex-direction:column">' +
      '<div class="watermark" style="top:-120px;left:-150px;opacity:.07">' + LOGO(440, '#fff', '#fff', '#fff') + '</div>' +
      '<div style="padding:16px"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button></div>' +
      '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:12px;padding:0 16px 24px;position:relative">' +
      '<span style="width:72px;height:72px;border-radius:24px;background:#1BB5B0;display:flex;align-items:center;justify-content:center">' + I('mail', 38, '#fff') + '</span>' +
      '<div style="text-align:center"><h1 class="t" style="font-size:28px">' + (sessionStorage.getItem('fourat.mailKind') === 'signup' ? 'أكّد إيميلك' : 'اكتب الرمز') + '</h1><p style="margin:6px 0 0;color:#B9CCDB">' + (sessionStorage.getItem('fourat.mailKind') === 'signup' ? 'مرة وحدة بس — بعدها تدخل بكلمة المرور<br>' : '') + 'دزينا رمز على الإيميل<br><b dir="ltr" style="color:#fff;word-break:break-all">' + esc(mail) + '</b></p></div>' +
      '<div style="position:relative;margin-top:8px"><div id="bx" dir="ltr" style="display:grid;grid-template-columns:repeat(' + OTP_LEN + ',' + W + 'px);gap:8px">' + boxes() + '</div>' +
      // خانة حقيقية شفافة فوك المربعات: حتى يگدر يدوس مطوّل ويلصق، والكيبورد يقترح الرمز
      '<input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="' + OTP_LEN + '" aria-label="الرمز" style="position:absolute;inset:0;width:100%;height:100%;opacity:.01;border:0;background:transparent;color:transparent;caret-color:transparent;font-size:16px;text-align:center"></div>' +
      '<button type="button" id="pst" class="pill" style="height:40px;border:0;background:rgba(27,181,176,.18);color:#1BB5B0;font-weight:700;font-size:15px;display:inline-flex;align-items:center;gap:6px">' + I('paste', 18, '#1BB5B0') + ' الصق الرمز</button>' +
      '<p class="small" style="margin:2px 0 0;color:#B9CCDB;text-align:center">ما لگيته؟ شوف «الرسائل غير المرغوب فيها» (Spam)</p>' +
      '<p id="rs" style="margin:0;color:#B9CCDB;font-size:14px"></p></div>' +
      '<div style="background:#fff;border-radius:32px 32px 0 0;padding:20px 20px calc(24px + env(safe-area-inset-bottom,0px));color:#0F2A44">' +
      '<div dir="ltr" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(key).join('') +
      '<button type="button" class="link" id="wrong" dir="rtl" style="font-size:13px;line-height:1.3">الإيميل<br>غلط؟</button>' + key(0) +
      '<button type="button" class="key" data-k="del" aria-label="امسح" style="background:#fff">' + I('del', 28) + '</button></div></div></div>', false);
    const otp = A.$('#otp', el);
    const redraw = () => { A.$('#bx', el).innerHTML = boxes(); if (otp.value !== code) otp.value = code };
    let busy = false;
    const verify = async () => {
      busy = true;
      try {
        const kind = sessionStorage.getItem('fourat.mailKind') || 'email';
        await A.api.verifyEmail(mail, code, kind);
        sessionStorage.removeItem('fourat.mailFor'); sessionStorage.removeItem('fourat.signMode');
        if (kind === 'signup') {
          // الاسم والرقم اللي كتبهم بالتسجيل
          const ph = sessionStorage.getItem('fourat.signPhone'), nm = sessionStorage.getItem('fourat.signName');
          sessionStorage.removeItem('fourat.signPhone'); sessionStorage.removeItem('fourat.signName');
          await A.loadMe();
          if (ph && !(S.profile && S.profile.phone)) { try { S.profile = await A.api.setMyPhone(ph, nm) } catch (e) { A.fail(e) } }
          return A.afterLogin();
        }
        if (kind === 'reset') { await A.loadMe(); return A.go('/set-pass', true) }
        await A.afterLogin();
      }
      catch (e) { A.fail(e); code = ''; redraw(); try { navigator.vibrate && navigator.vibrate(200) } catch (x) { } }
      busy = false;
    };
    const press = k => {
      if (busy) return;
      if (k === 'del') code = code.slice(0, -1); else if (code.length < OTP_LEN) code += k;
      redraw(); if (code.length === OTP_LEN) verify();
    };
    A.$$('[data-k]', el).forEach(b => b.onclick = () => press(b.dataset.k));
    // لصق الرمز من الإيميل
    const onKey = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del') };
    const take = t => { t = String(t || '').replace(/\D/g, '').slice(0, OTP_LEN); if (!t || busy) return false; code = t; redraw(); if (code.length === OTP_LEN) verify(); return true };
    const onPaste = e => { if (take((e.clipboardData || window.clipboardData).getData('text'))) e.preventDefault() };
    otp.addEventListener('input', () => { if (!take(otp.value)) { code = otp.value.replace(/\D/g, '').slice(0, OTP_LEN); redraw() } });
    otp.addEventListener('keydown', e => e.stopPropagation());
    A.$('#pst', el).onclick = async () => {
      try { const t = await navigator.clipboard.readText(); if (take(t)) return; A.toast('ما لگيت رمز بالنسخ — انسخ الرمز من الإيميل أول', true) }
      catch (e) { otp.focus(); A.toast('دوس مطوّل على المربعات واختار «لصق»') }
    };
    document.addEventListener('keydown', onKey); document.addEventListener('paste', onPaste);
    A.onLeave(() => { document.removeEventListener('keydown', onKey); document.removeEventListener('paste', onPaste) });
    A.$('#bk', el).onclick = A.$('#wrong', el).onclick = () => A.go('/login');
    const rs = A.$('#rs', el);
    const tick = () => {
      const left = 60 - Math.floor((Date.now() - Number(sessionStorage.getItem('fourat.codeAt') || 0)) / 1000);
      if (left > 0) rs.innerHTML = 'تگدر تطلبه مرة ثانية بعد <b class="num" style="color:#fff">0:' + String(left).padStart(2, '0') + '</b>';
      else rs.innerHTML = '<button class="link" id="again" style="color:#1BB5B0">ما وصلك؟ دزه مرة ثانية</button>';
      const ag = A.$('#again', el); if (ag) ag.onclick = async () => {
        try { const kind = sessionStorage.getItem('fourat.mailKind'); const r = kind === 'signup' ? await A.api.resendSignup(mail) : await A.api.emailCode(mail, false); sessionStorage.setItem('fourat.codeAt', String(Date.now())); A.toast(r && r.test_code ? 'رمز التجربة: ' + r.test_code : 'دزيناه مرة ثانية') } catch (e) { A.fail(e) }
      };
    };
    tick(); const t = setInterval(tick, 1000); A.onLeave(() => clearInterval(t));
  }, { public: true });

  // ───────── رقم الموبايل: بعد أول دخول بالإيميل ─────────
  A.route('/phone', () => {
    if (!S.user) return A.go('/login', true);
    if (S.profile && S.profile.phone) return A.afterLogin();
    const el = A.view('<div class="hdr-navy" style="padding-bottom:30px;text-align:center"><div style="display:flex;justify-content:center;margin-top:10px">' + LOGO(64, '#1BB5B0', '#fff', '#1BB5B0') + '</div>' +
      '<h1 class="t t1" style="margin:12px 0 4px">خطوة أخيرة</h1><p class="muted" style="margin:0">اكتب رقم موبايلك، حتى المحل والسائق يگدرون يتصلون بيك</p></div>' +
      '<div class="pad col" style="gap:4px;margin-top:14px">' +
      (S.profile && S.profile.name ? '' : '<label class="field" style="height:58px">' + I('user', 20, '#0A7874') + '<input id="nm" placeholder="اسمك" autocomplete="name" style="font-size:18px"></label>') +
      phoneField() +
      '<p class="tiny muted" style="margin:8px 4px 0">رقمك ما يطلع لأحد غير المحل والسائق اللي يوصّلون طلبك.</p>' +
      '<button class="btn mt" id="sv" style="height:60px">يلا ' + I('fwd', 20, '#fff', 2.6) + '</button>' +
      '<button class="btn ghost" id="out">اطلع</button></div>', false);
    A.$('#out', el).onclick = () => A.logout();
    const sv = A.$('#sv', el), nm = A.$('#nm', el), pn = A.$('#pn', el);
    pn.addEventListener('keydown', e => { if (e.key === 'Enter') sv.click() });
    sv.onclick = async () => {
      if (nm && nm.value.trim().length < 2) return A.toast('اكتب اسمك', true);
      if (!A.normPhone(pn.value)) return A.toast('اكتب رقم موبايل عراقي صحيح، مثل 0770 123 4567', true);
      sv.disabled = true;
      try { S.profile = await A.api.setMyPhone(pn.value, nm ? nm.value.trim() : null); await A.afterLogin() } catch (e) { A.fail(e) } finally { sv.disabled = false }
    };
  });

  // ───────── الزبون: أول مرة ─────────
  A.route('/setup', async () => {
    const el = A.view(
      '<div style="position:relative;height:100vh;overflow:hidden">' +
      '<div class="map" id="smap" style="position:absolute;inset:0"></div>' +
      '<span class="pill" style="position:absolute;top:16px;left:50%;transform:translateX(-50%);z-index:500;background:#fff;height:42px;padding:0 16px;font-size:14px;box-shadow:0 6px 18px rgba(15,42,68,.15)">' + I('pin', 18, '#0A7874') + 'حرّك الخريطة، وحط الدبوس على بيتك</span>' +
      '<div style="position:absolute;left:0;right:0;top:0;height:calc(100% - 330px)">' + pinHTML('بيتك هنا؟') + '</div>' +
      '<button class="icon-btn white" id="me" aria-label="موقعي" style="position:absolute;bottom:350px;left:20px;z-index:500;width:54px;height:54px">' + I('target', 24, '#0A7874') + '</button>' +
      '<div style="position:absolute;bottom:0;left:0;right:0;z-index:600;background:#fff;border-radius:32px 32px 0 0;box-shadow:0 -8px 30px rgba(15,42,68,.12);padding:24px 20px calc(24px + env(safe-area-inset-bottom,0px))">' +
      '<h1 class="t t1">هلا بيك بفرات</h1><p class="muted" style="margin:4px 0 0">اكتب اسمك، وعلامة قريبة على بيتك</p>' +
      '<div class="col mt"><label class="field">' + I('user', 20, '#0A7874') + '<input id="nm" placeholder="اسمك" autocomplete="name" value="' + esc(S.profile && S.profile.name || '') + '"></label>' +
      '<label class="field">' + I('flag', 20, '#0A7874') + '<input id="lm" placeholder="علامة قريبة: يم المدرسة، باب أخضر"></label>' +
      '<button class="btn" id="ok">هنا بيتي، يلا نبدي ' + I('fwd', 20, '#fff', 2.6) + '</button></div></div></div>', false);
    let map = null;
    try {
      // الخريطة تبدي من مكانه إذا سمح، وإلا من مركز عانة
      map = await A.makeMap(A.$('#smap', el), window.FOURAT.CENTER[0], window.FOURAT.CENTER[1], 15);
      setTimeout(() => map.invalidateSize(), 200);
      map.panBy([0, 165], { animate: false });
      A.myLocation().then(p => { map.setView(p, 17, { animate: false }); map.panBy([0, 165], { animate: false }) }).catch(() => { });
    } catch (e) { A.fail(e) }
    A.$('#me', el).onclick = async () => { try { const p = await A.myLocation(); if (map) { map.setView(p, 17, { animate: false }); map.panBy([0, 165], { animate: false }) } } catch (e) { A.fail(e) } };
    A.$('#ok', el).onclick = async () => {
      const name = A.$('#nm', el).value.trim();
      if (name.length < 2) return A.toast('اكتب اسمك', true);
      if (!map) return A.toast('ما انفتحت الخريطة، جرّب مرة ثانية', true);
      // نحسب المكان تحت الدبوس (فوك الورقة البيضاء)
      const mEl = A.$('#smap', el), h = mEl.clientHeight, pinY = (h - 330) / 2;
      const pt = map.containerPointToLatLng([mEl.clientWidth / 2, pinY]);
      const btn = A.$('#ok', el); btn.disabled = true;
      try {
        await A.api.setName(name);
        const ad = await A.api.addAddress({ label: 'البيت', lat: pt.lat, lng: pt.lng, landmark: A.$('#lm', el).value.trim() || null });
        S.address = ad; A.store.set('address', ad);
        await A.loadMe(); A.go('/home', true);
      } catch (e) { A.fail(e) } finally { btn.disabled = false }
    };
  });

  // ───────── سجّل محلك ─────────
  A.route('/join-shop', async () => {
    const d = { type: 'restaurant', logo_url: null, lat: null, lng: null };
    const chip = (k, label, ic) => '<button type="button" class="tch" data-t="' + k + '" aria-pressed="' + (d.type === k) + '">' + I(ic, 20) + label + '</button>';
    const el = A.view(
      '<style>.tch{height:56px;border:0;border-radius:16px;background:var(--sand);display:flex;align-items:center;justify-content:center;gap:6px;font-weight:600}.tch svg{stroke:#0A7874}.tch[aria-pressed=true]{background:var(--navy);color:#fff}.tch[aria-pressed=true] svg{stroke:#1BB5B0}</style>' +
      '<div style="position:relative;height:260px;overflow:hidden">' + SCENES.shop +
      '<span style="position:absolute;top:66px;left:50%;transform:translateX(-50%);width:200px;height:28px;display:flex;align-items:center;justify-content:center;gap:6px;color:#fff;font-family:var(--f-title);font-weight:800;font-size:20px">محلك' + LOGO(20, '#1BB5B0', '#fff', '#1BB5B0') + '</span>' +
      '<div style="position:absolute;top:112px;left:16px;width:82px;height:82px;border-radius:50%;background:#0F2A44;border:3px solid #F6EEDF;transform:rotate(-10deg);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;box-shadow:0 6px 16px rgba(15,42,68,.25)"><span style="font-size:11px;font-weight:600;color:#fff">عمولة</span><span class="t" style="font-size:28px;color:#1BB5B0">' + Math.round((Number(S.settings.commission_rate) || 0.05) * 100) + '%</span><span style="font-size:12px;font-weight:600;color:#fff">بس</span></div>' +
      '<button class="icon-btn" id="bk" aria-label="رجوع" style="position:absolute;top:16px;right:16px;background:rgba(15,42,68,.12)">' + I('back', 20, '#0F2A44', 2.6) + '</button></div>' +
      '<div style="position:relative;margin-top:-24px;background:#fff;border-radius:32px 32px 0 0;padding:24px 20px 30px;box-shadow:0 -8px 30px rgba(15,42,68,.12)">' +
      '<h1 class="t t1">سجّل محلك بفرات</h1>' +
      '<div class="row mt"><button type="button" id="logo" class="photo" style="width:78px;height:78px;border-radius:22px;border:2px dashed #0A7874;flex:none;flex-direction:column;font-size:11px;font-weight:600">' + I('cam', 24, '#0A7874') + 'الشعار</button>' +
      '<label class="field grow">' + I('shop', 20, '#0A7874') + '<input id="nm" placeholder="اسم المحل"></label></div>' +
      '<p class="lbl mt">شنو محلك؟</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + chip('restaurant', 'مطعم', 'fork') + chip('market', 'ماركت', 'basket') + chip('cosmetics', 'كوزمتك', 'lip') + chip('other', 'محل ثاني', 'shop') + '</div>' +
      '<div class="col mt"><label class="field">' + I('user', 20, '#0A7874') + '<input id="ow" placeholder="اسم صاحب المحل" value="' + esc(S.profile && S.profile.name || '') + '"></label>' +
      '<button type="button" id="loc" class="field" style="border:0;background:var(--mint);height:60px;text-align:right"><span class="ico" style="background:#0A7874;width:38px;height:38px">' + I('pin', 20, '#fff') + '</span><span class="grow" id="locT" style="font-weight:600">حدّد مكانه على الخريطة</span>' + I('chev', 20, '#0A7874', 2.4) + '</button></div>' +
      '<button class="btn mt2" id="ok">أرسل للمراجعة ' + I('fwd', 20, '#fff', 2.6) + '</button>' +
      '<button class="link" id="out" style="display:block;margin:14px auto 0">اطلع من الحساب</button></div>', false);
    A.$$('.tch', el).forEach(b => b.onclick = () => { d.type = b.dataset.t; A.$$('.tch', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))) });
    A.$('#bk', el).onclick = A.$('#out', el).onclick = () => A.logout();
    A.$('#logo', el).onclick = async () => { try { const u = await A.uploadPhoto('pics', { max: 600 }); if (u) { d.logo_url = u; const b = A.$('#logo', el); b.style.backgroundImage = 'url("' + u + '")'; b.innerHTML = ''; b.style.borderStyle = 'solid' } } catch (e) { A.fail(e) } };
    A.$('#loc', el).onclick = async () => {
      const p = await A.pickLocation(d.lat, d.lng, 'حط الدبوس على باب المحل');
      if (p) { d.lat = p[0]; d.lng = p[1]; A.$('#locT', el).innerHTML = 'تحدّد المكان ✓'; }
    };
    A.$('#ok', el).onclick = async () => {
      const name = A.$('#nm', el).value.trim(), owner = A.$('#ow', el).value.trim();
      if (name.length < 2) return A.toast('اكتب اسم المحل', true);
      if (owner.length < 2) return A.toast('اكتب اسم صاحب المحل', true);
      if (!d.lat) return A.toast('حدّد مكان المحل على الخريطة', true);
      const btn = A.$('#ok', el); btn.disabled = true;
      try {
        S.shop = await A.api.createShop({ name, type: d.type, owner_name: owner, phone: S.profile.phone, logo_url: d.logo_url, lat: d.lat, lng: d.lng });
        if (!S.profile.name) await A.api.setName(owner);
        A.go('/pending', true);
      } catch (e) { A.fail(e) } finally { btn.disabled = false }
    };
  });

  // ───────── صير سائق ─────────
  A.route('/join-driver', async () => {
    const d = { vehicle: 'motorbike', photo_url: null, id_card_url: null, residence_url: null, vehicle_url: null };
    const vcard = (k, label, ic) => '<button type="button" class="vc" data-v="' + k + '" aria-pressed="' + (d.vehicle === k) + '"><span>' + I(ic, 28) + '</span>' + label + '</button>';
    const doc = (k, label) => '<button type="button" class="dc" data-d="' + k + '">' + I('cam', 26, '#0A7874') + '<span>' + label + '</span></button>';
    const el = A.view(
      '<style>.vc{position:relative;height:96px;border:0;border-radius:20px;background:var(--sand);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:600}.vc span{width:48px;height:48px;border-radius:16px;background:#fff;display:flex;align-items:center;justify-content:center}.vc svg{stroke:#0A7874}' +
      '.vc[aria-pressed=true]{background:var(--navy);color:#fff}.vc[aria-pressed=true] span{background:#1BB5B0}.vc[aria-pressed=true] svg{stroke:#0F2A44}' +
      '.dc{height:96px;border-radius:18px;border:2px dashed #9FB3C4;background:var(--sand);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:600;background-size:cover;background-position:center}.dc.ok{border:0;background-color:var(--navy);color:#fff}.dc.ok svg{stroke:#1BB5B0}</style>' +
      '<div style="position:relative;height:260px;overflow:hidden">' + SCENES.driver +
      '<span style="position:absolute;top:30px;left:18px;height:40px;padding:0 14px;border-radius:14px;background:#0F2A44;color:#fff;transform:rotate(-4deg);display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;box-shadow:0 6px 16px rgba(15,42,68,.25)">أجرة التوصيل <b style="color:#1BB5B0">كلها إلك</b></span>' +
      '<button class="icon-btn" id="bk" aria-label="رجوع" style="position:absolute;top:16px;right:16px;background:rgba(15,42,68,.12)">' + I('back', 20, '#0F2A44', 2.6) + '</button></div>' +
      '<div style="position:relative;margin-top:-24px;background:#fff;border-radius:32px 32px 0 0;padding:24px 20px 30px;box-shadow:0 -8px 30px rgba(15,42,68,.12)">' +
      '<h1 class="t t1">صير سائق بفرات</h1>' +
      '<div class="row mt"><button type="button" id="ph" class="photo" style="width:78px;height:78px;border-radius:50%;border:2px dashed #0A7874;flex:none;flex-direction:column;font-size:11px;font-weight:600">' + I('cam', 24, '#0A7874') + 'صورتك</button>' +
      '<label class="field grow">' + I('user', 20, '#0A7874') + '<input id="nm" placeholder="اسمك الثلاثي" value="' + esc(S.profile && S.profile.name || '') + '"></label></div>' +
      '<p class="lbl mt">شنو تسوق؟</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + vcard('motorbike', 'ماطور', 'moto') + vcard('car', 'سيارة', 'car') + '</div>' +
      '<p class="lbl mt">صوّر أوراقك</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' + doc('id_card_url', 'الهوية') + doc('residence_url', 'بطاقة السكن') + doc('vehicle_url', '<span id="vlab">صورة الماطور</span>') + '</div>' +
      '<div class="row mt" style="padding:12px 14px;border-radius:16px;background:var(--sand2);font-size:14px"><span class="ico" style="background:var(--sand3);width:34px;height:34px">' + I('info', 20, '#0A7874') + '</span>بعد ما نوافق، تدفع التأمينات وتتفعّل</div>' +
      '<button class="btn mt2" id="ok">أرسل للمراجعة ' + I('fwd', 20, '#fff', 2.6) + '</button>' +
      '<button class="link" id="out" style="display:block;margin:14px auto 0">اطلع من الحساب</button></div>', false);
    A.$$('.vc', el).forEach(b => b.onclick = () => { d.vehicle = b.dataset.v; A.$$('.vc', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); A.$('#vlab', el).textContent = d.vehicle === 'car' ? 'صورة السيارة' : 'صورة الماطور' });
    A.$('#bk', el).onclick = A.$('#out', el).onclick = () => A.logout();
    A.$('#ph', el).onclick = async () => { try { const u = await A.uploadPhoto('pics', { max: 500 }); if (u) { d.photo_url = u; const b = A.$('#ph', el); b.style.backgroundImage = 'url("' + u + '")'; b.innerHTML = ''; b.style.borderStyle = 'solid' } } catch (e) { A.fail(e) } };
    A.$$('.dc', el).forEach(b => b.onclick = async () => {
      try { const u = await A.uploadPhoto('docs', { max: 1400, q: 0.85 }); if (u) { d[b.dataset.d] = u; b.classList.add('ok'); b.firstChild.outerHTML = '<span style="width:36px;height:36px;border-radius:50%;background:#1BB5B0;display:flex;align-items:center;justify-content:center">' + I('check', 20, '#0F2A44', 3) + '</span>' } } catch (e) { A.fail(e) }
    });
    A.$('#ok', el).onclick = async () => {
      const name = A.$('#nm', el).value.trim();
      if (name.split(/\s+/).length < 2) return A.toast('اكتب اسمك الثلاثي', true);
      if (!d.photo_url) return A.toast('حط صورتك', true);
      if (!d.id_card_url || !d.residence_url || !d.vehicle_url) return A.toast('صوّر الأوراق الثلاثة', true);
      const btn = A.$('#ok', el); btn.disabled = true;
      try {
        S.driver = await A.api.createDriver({ full_name: name, vehicle: d.vehicle, photo_url: d.photo_url, id_card_url: d.id_card_url, residence_url: d.residence_url, vehicle_url: d.vehicle_url });
        if (!S.profile.name) await A.api.setName(name);
        A.go('/pending', true);
      } catch (e) { A.fail(e) } finally { btn.disabled = false }
    };
  });

  // ───────── ننتظر الموافقة ─────────
  A.route('/pending', async () => {
    const isShop = S.role === 'shop';
    const rec = isShop ? (S.shop = S.shopPerm = null, await A.loadShop()) : (S.driver = await A.api.myDriver());
    if (!rec) return A.go(isShop ? '/join-shop' : '/join-driver', true);
    if (rec.status === 'active') return A.go(isShop ? A.shopFirst() : '/d/home', true);
    const rejected = rec.status === 'rejected' || rec.status === 'suspended';
    const st = (state, title, sub, last) => {
      const dot = state === 'done' ? '<span style="flex:none;width:32px;height:32px;border-radius:50%;background:#0A7874;display:flex;align-items:center;justify-content:center">' + I('check', 18, '#fff', 3) + '</span>'
        : state === 'now' ? '<span class="pulse" style="flex:none;width:32px;height:32px;border-radius:50%;background:#1BB5B0;display:flex;align-items:center;justify-content:center"><span style="width:12px;height:12px;border-radius:50%;background:#0F2A44"></span></span>'
          : '<span style="flex:none;width:32px;height:32px;border-radius:50%;border:3px solid #E4DCCB;background:#fff"></span>';
      return '<div style="position:relative;display:flex;align-items:center;gap:12px;min-height:34px">' + (last ? '' : '<span style="position:absolute;top:34px;right:15px;width:2px;height:18px;background:' + (state === 'done' ? '#0A7874' : '#E4DCCB') + '"></span>') + dot +
        '<span style="font-size:16px;font-weight:600;' + (state === 'later' ? 'color:#7D8E9E' : '') + '">' + title + '</span><span class="small muted" style="margin-right:auto">' + (sub || '') + '</span></div>';
    };
    const el = A.view(
      '<div style="position:relative;height:400px;overflow:hidden;background:#1BB5B0"><div style="position:absolute;top:-80px;left:0;right:0">' + SCENES.river + '</div>' +
      '<span class="pill navy" style="position:absolute;top:40px;left:50%;transform:translateX(-50%);height:40px;padding:0 16px;font-size:15px">' + I('clock', 20, '#1BB5B0', 2.4) + (rejected ? 'الطلب ما انقبل' : 'نراجع أوراقك هسه') + '</span></div>' +
      '<div style="position:relative;margin-top:-30px;background:#fff;border-radius:32px 32px 0 0;padding:24px 20px 30px;min-height:470px">' +
      (rejected
        ? '<h1 class="t t1">ما انقبل الطلب</h1><p class="muted">احجي ويّا إدارة فرات حتى تعرف السبب.</p>'
        : '<h1 class="t t1">وصلنا طلبك</h1><p class="muted" style="margin:4px 0 0">نتصل بيك على <b class="num" style="color:#0F2A44">' + esc(A.showPhone(S.profile && S.profile.phone)) + '</b></p>' +
        '<div style="margin-top:20px;padding:16px;border-radius:20px;background:var(--sand2);display:flex;flex-direction:column;gap:18px">' +
        st('done', 'سجّلت', A.dayLabel(rec.created_at) + ' ' + A.hm(rec.created_at)) + st('now', 'نراجع أوراقك', 'هسه') + st('later', 'نتصل بيك') + st('later', 'تتفعّل وتبدي', '', true) + '</div>') +
      '<button class="btn line mt2" id="re">' + I('refresh', 20, '#0A7874') + 'شوف إذا انقبلت</button>' +
      '<button class="link" id="out" style="display:block;margin:14px auto 0">اطلع من الحساب</button></div>', false);
    A.$('#re', el).onclick = () => A.render();
    A.$('#out', el).onclick = () => A.logout();
  });

  // ───────── الشروط والخصوصية ─────────
  const sec = (t, items) => '<h2 class="t t3" style="margin:22px 0 6px">' + t + '</h2>' + (Array.isArray(items) ? '<ul style="margin:0;padding-inline-start:20px">' + items.map(x => '<li style="margin:4px 0">' + x + '</li>').join('') + '</ul>' : '<p style="margin:0">' + items + '</p>');
  const legal = (title, intro, body) => () => {
    const el = A.view('<div class="hdr-navy" style="padding-bottom:26px"><div class="row" style="gap:12px;position:relative"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button><span><span class="small muted">فرات</span><h1 class="t t1" style="margin:0">' + title + '</h1></span></div></div>' +
      '<div class="pad" style="font-size:15px;line-height:1.9;color:#2B4257;padding-bottom:40px"><p class="small muted" style="margin:14px 0 0">آخر تحديث: 23 كانون الأول 2026</p><p style="margin:10px 0 0">' + intro + '</p>' + body +
      '<div class="card flat mt2"><b>تحتاج شي؟</b><p class="small" style="margin:4px 0 0">احجي ويّانا من داخل التطبيق («احجي ويّانا» بحسابي)، أو راسلنا على <span dir="ltr">fouratsupport@gmail.com</span></p></div></div>', false);
    A.$('#bk', el).onclick = () => history.length > 1 ? history.back() : A.go('/login');
  };
  A.route('/terms', legal('الشروط', 'فرات تطبيق يوصل الأكل والمسواگ من محلات عانة لبيتك. من تستعمل فرات، يعني موافق على هاي الشروط.',
    sec('شنو يسوي فرات', 'فرات يربط بين الزبون والمحل والسائق. المحل هو اللي يبيع ويجهّز الطلب، والسائق يوصله، وفرات ينظّم الطلب والحساب. الخدمة بس داخل عانة وحواليها القريبة.') +
    sec('حسابك', [EMAIL ? 'تدخل بالإيميل مالتك وكلمة مرور تختارها. أول مرة (وإذا نسيت كلمة المرور) يوصلك رمز على الإيميل. لا تنطي كلمة المرور أو الرمز لأي أحد، ولا حتى للي يگول هو من فرات.' : 'تسجّل برقم موبايلك، وتختار كلمة مرور. لا تنطي كلمة مرورك لأي أحد.', 'المعلومات اللي تكتبها (الاسم، رقم الموبايل، العنوان، العلامة القريبة) لازم تكون صحيحة حتى يوصلك الطلب.', EMAIL ? 'إذا تغيّر رقمك، غيّره من حسابك.' : 'إذا نسيت كلمة المرور، احجي ويّانا ونصفّرها إلك.', 'فرات يگدر يوقف أي حساب يستعمل التطبيق بغش أو يأذي غيره.']) +
    sec('الطلب والسعر', ['السعر اللي يطلع بالسلة قبل ما تأكد هو اللي تدفعه: سعر الأكل + أجرة التوصيل + رسوم الخدمة (إذا أكو).', 'أجرة التوصيل تعتمد على بعد بيتك، وتطلعلك قبل التأكيد.', 'الدفع كاش للسائق من يوصلك.', 'تگدر تحجز طلب لوقت يكون المحل مفتوح بيه، لحد يومين.']) +
    sec('التغيير والإلغاء', ['تگدر تلغي الطلب ببلاش قبل ما يقبله المحل.', 'إذا خلصت مادة بالمحل، يسألك المحل: تاخذ بديل، لو تشيلها. وإذا المحل يريد يضيف شي، ما ينضاف إلا بموافقتك.', 'الحساب ينعاد تلقائياً على أي تغيير، والسائق يشوف المبلغ الجديد.', 'إذا المحل ما گدر ياخذ الطلب، ينلغى وما تدفع شي.']) +
    sec('المحلات', ['المحل مسؤول عن نوعية الأكل والمواد وأسعارها، وعن تجهيز الطلب بالوقت.', 'فرات ياخذ عمولة من المحل على كل طلب يوصل، وتنحسب من سعر الأكل.', 'المحل يسدّد اللي عليه لفرات بالموعد، وإذا تأخر يطلع «متأخر» ويگدر فرات يوقفه.']) +
    sec('السواق', ['السائق يستلم الطلب من المحل ويوصله، ويستلم المبلغ كاش من الزبون ويسلّم المحل سعر الأكل.', 'أجرة التوصيل كلها للسائق، ورسوم الخدمة يسدّدها لفرات.', 'السائق لازم يدفع التأمينات قبل ما يتفعّل، ويلتزم بالشفتات اللي يحجزها.']) +
    sec('التقييم', 'بعد ما يوصلك الطلب تگدر تقيّم المحل والسائق. التقييم لازم يكون صادق ومحترم.') +
    sec('حدود المسؤولية', 'فرات يحاول يخلّي كلشي يوصل بوقته وصحيح، بس ما يضمن عدم التأخير بسبب الطريق أو الزحمة أو شي برّا إيده. أي مشكلة بالطلب احجي ويّانا ونحلّها ويّا المحل والسائق.') +
    sec('التغييرات', 'ممكن نحدّث هاي الشروط. من نغيّر شي مهم نخبرك داخل التطبيق.')), { public: true });
  A.route('/privacy', legal('الخصوصية', 'خصوصيتك تهمّنا. هنا نوضّح شنو ناخذ منك، وليش، ومنو يشوفه.',
    sec('شنو ناخذ', [...(EMAIL ? ['<b>إيميلك</b>: حتى تدخل لحسابك، ويوصلك عليه رمز التأكيد. ما يشوفه المحل ولا السائق.'] : []), EMAIL ? '<b>رقم موبايلك واسمك</b>: حتى يعرفك المحل والسائق ويتصلون بيك.' : '<b>رقم موبايلك واسمك</b>: حتى تدخل لحسابك، ويعرفك المحل والسائق.', '<b>عنوانك ومكانه على الخريطة</b>: حتى يوصلك الطلب.', '<b>طلباتك</b>: حتى تتابعها وتشوف طلباتك القديمة.', '<b>للمحلات</b>: اسم المحل، صاحبه، رقمه، مكانه، صوره والمنيو.', '<b>للسواق</b>: الاسم، الصورة، صور الهوية وبطاقة السكن والمركبة، ومكانك وانت شغّال فقط.', '<b>إشعارات</b>: رمز الإشعارات بموبايلك إذا سمحت بيها.']) +
    sec('منو يشوف معلوماتك', ['المحل والسائق يشوفون اسمك ورقمك ومكانك <b>لهذا الطلب بس</b>.', 'السائق ما يشوف رقمك قبل ما ياخذ الطلب.', 'إدارة فرات تشوف المعلومات حتى تحل المشاكل وتراجع أوراق السواق والمحلات.', '<b>ما نبيع معلوماتك</b> ولا ننطيها لأي جهة إعلانات.']) +
    sec('وين تنحفظ', 'المعلومات تنحفظ بسيرفرات مؤمّنة (Supabase)، والإشعارات توصل عن طريق Google Firebase. أوراق السواق محفوظة بمكان خاص ما يشوفه غير الإدارة.') +
    sec('الموقع', 'نسأل عن موقعك بس حتى تحدّد عنوانك على الخريطة. السائق يرسل موقعه بس وهو مشغّل «شغّال»، حتى يوصله أقرب طلب، والزبون يشوف السائق وهو جاي.') +
    sec('حقوقك', ['تگدر تعدّل اسمك وعناوينك من «حسابي».', 'تگدر تطفّي الإشعارات من إعدادات الموبايل.', 'تگدر تطلب حذف حسابك ومعلوماتك من «احجي ويّانا»، ونحذفها خلال 30 يوم (إلا اللي لازم نحتفظ بيه للحسابات).']) +
    sec('الأطفال', 'فرات للكبار. إذا عمرك أقل من 18، اطلب بمساعدة أهلك.') +
    sec('التغييرات', 'إذا غيّرنا شي مهم بهاي الصفحة، نخبرك داخل التطبيق.')), { public: true });
})();
