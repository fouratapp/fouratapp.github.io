// فرات — «اطلب أي شي» (السائق يشتري من أي محل) و«وصّل غرض» (من مكان لمكان): الزبون، السائق، الإدارة
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  const LIVE = ['pending', 'accepted', 'picked'];
  const nav = (lat, lng) => 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
  const tel = p => 'tel:' + esc(A.showPhone(p));
  const KIND = { buy: ['اطلب أي شي', 'bag'], send: ['وصّل غرض', 'scooter'] };
  const stText = e => ({ pending: 'ندوّر سائق', accepted: e.kind === 'buy' ? 'يتسوّق' : 'رايح ياخذه', picked: 'بالطريق', delivered: 'وصل', cancelled: 'ملغي' })[e.status];
  const stPill = e => '<span class="pill ' + (e.status === 'delivered' ? 'mint' : e.status === 'cancelled' ? 'orange' : 'tq') + '">' + stText(e) + '</span>';
  const head = (title, sub, back) => '<div class="hdr-navy" style="padding-bottom:26px"><div class="row between"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button>' + (back || '') + '</div>' +
    '<h1 class="t t1 mt">' + title + '</h1>' + (sub ? '<p class="muted" style="margin:2px 0 0">' + sub + '</p>' : '') + '</div>';
  const photoBtn = (id, path, label) => '<button type="button" class="card flat row" id="' + id + '" style="width:100%;border:0;text-align:right;gap:12px">' +
    (path ? '<span class="photo" data-ph="' + esc(path) + '" style="flex:none;width:54px;height:54px;border-radius:14px;background:#ECE6DA"></span>' : '<span class="ico" style="background:#fff">' + I('cam', 22, '#0A7874') + '</span>') +
    '<span class="grow"><b>' + (path ? 'انضافت الصورة ✓' : label) + '</b><br><span class="small muted">' + (path ? 'دوس حتى تبدّلها' : 'اختياري') + '</span></span></button>';
  // الصور الخاصة: نجيب رابط مؤقت ونحطه
  const fillPhotos = root => A.$$('[data-ph]', root).forEach(async x => { try { const u = await A.api.signed(x.dataset.ph); if (u) x.style.backgroundImage = 'url("' + u + '")' } catch (e) { } });
  const viewPhoto = async path => { const u = await A.api.signed(path).catch(() => ''); if (!u) return A.toast('ما انفتحت الصورة', true); A.sheet('<img src="' + esc(u) + '" alt="" style="width:100%;border-radius:18px;display:block">') };
  const bindPhotoView = root => A.$$('[data-view]', root).forEach(b => b.onclick = () => viewPhoto(b.dataset.view));

  // ═════════ الرئيسية: مربعين كبار ═════════
  A.errandTiles = el => {
    if (!el || (S.settings && S.settings.errands_open === false)) return;
    el.innerHTML = '<p class="lbl" style="margin-top:14px">شنو نجيبلك اليوم؟</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
      '<a href="#/errand/new/buy" style="position:relative;overflow:hidden;height:116px;border-radius:24px;background:#1BB5B0;color:#0F2A44;text-decoration:none;padding:14px;display:flex;flex-direction:column;justify-content:flex-end">' +
      '<span style="position:absolute;top:12px;left:12px;width:46px;height:46px;border-radius:16px;background:rgba(15,42,68,.12);display:flex;align-items:center;justify-content:center">' + I('bag', 26, '#0F2A44') + '</span>' +
      '<b class="t" style="font-size:18px">اطلب أي شي</b><span class="tiny" style="font-weight:600">نشتريلك من أي محل</span></a>' +
      '<a href="#/errand/new/send" style="position:relative;overflow:hidden;height:116px;border-radius:24px;background:#0F2A44;color:#fff;text-decoration:none;padding:14px;display:flex;flex-direction:column;justify-content:flex-end">' +
      '<span style="position:absolute;top:12px;left:12px;width:46px;height:46px;border-radius:16px;background:rgba(27,181,176,.18);display:flex;align-items:center;justify-content:center">' + I('scooter', 26, '#1BB5B0') + '</span>' +
      '<b class="t" style="font-size:18px">وصّل غرض</b><span class="tiny" style="color:#B9CCDB;font-weight:600">من مكان لمكان</span></a></div>';
  };

  // ═════════ طلباتي: «اطلب أي شي» فوك ═════════
  A.errandsInOrders = async (el, tab) => {
    if (!el) return;
    let list = []; try { list = await A.api.myErrands() } catch (e) { return }
    const rows = list.filter(e => tab === 'now' ? LIVE.includes(e.status) : !LIVE.includes(e.status)).slice(0, tab === 'now' ? 10 : 15);
    el.innerHTML = rows.map(e => '<a href="#/errand/' + e.id + '" class="card" style="text-decoration:none;color:inherit;' + (LIVE.includes(e.status) ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : '') + '"><div class="row">' +
      '<span class="ico" style="width:48px;height:48px;border-radius:14px;background:' + (e.kind === 'buy' ? '#1BB5B0' : '#0F2A44') + '">' + I(KIND[e.kind][1], 24, e.kind === 'buy' ? '#0F2A44' : '#1BB5B0') + '</span>' +
      '<span class="grow"><b>' + KIND[e.kind][0] + '</b><br><span class="small muted">' + A.dayLabel(e.created_at) + ' · ' + A.hm(e.created_at) + ' · ' + esc(e.kind === 'buy' ? (e.items || []).map(i => i.t).slice(0, 2).join('، ') || 'بالصورة' : e.details || '') + '</span></span>' + stPill(e) + '</div></a>').join('');
  };

  // ═════════ طلب جديد ═════════
  A.route('/errand/new/:kind', async ({ kind }) => {
    if (!['buy', 'send'].includes(kind)) return A.go('/home', true);
    A.view('<div class="spin"></div>', false);
    let addr = S.address; if (!addr) { try { const ads = await A.api.addresses(); addr = ads[0] || null } catch (e) { } }
    const d = kind === 'buy' ? { items: ['', '', ''], from_label: '', budget: '', details: '', photo: null }
      : { details: '', photo: null, from: null, from_label: '', from_phone: '', to_name: '', to_phone: '', payer: 'me' };
    let to = addr ? { lat: addr.lat, lng: addr.lng, label: addr.label, landmark: addr.landmark || '' } : null, q = null, busy = false;
    const quote = async () => { if (!to) return; try { q = await A.api.errandQuote(d.from ? d.from[0] : null, d.from ? d.from[1] : null, to.lat, to.lng) } catch (e) { } paintSum() };
    const sumHTML = () => !to ? '<p class="small muted">حدّد مكان التوصيل حتى نحسب الأجرة</p>' : !q ? '<div class="spin"></div>' :
      '<div class="col" style="gap:8px">' + (kind === 'buy' ? '<div class="row between"><span class="muted">الأغراض</span><b class="small">حسب فاتورة المحل</b></div>' : '') +
      '<div class="row between"><span class="muted">التوصيل</span><b>' + money(q.delivery_fee) + '</b></div><div class="row between"><span class="muted">رسوم الخدمة</span><b>' + (q.service_fee ? money(q.service_fee) : '<span style="color:#0A7874">ببلاش</span>') + '</b></div>' +
      '<div style="height:1px;background:var(--line)"></div><div class="row between"><b>' + (kind === 'buy' ? 'تدفع للسائق' : 'المجموع (كاش)') + '</b><b class="t t3">' + (kind === 'buy' ? 'الفاتورة + ' : '') + money(q.delivery_fee + q.service_fee) + '</b></div></div>';
    const paintSum = () => { const x = A.$('#sum'); if (x) x.innerHTML = sumHTML() };
    const placeCard = (id, title, p, empty) => '<button type="button" id="' + id + '" class="card row" style="width:100%;border:0;text-align:right"><span class="ico">' + I('pin', 20, '#0A7874') + '</span><span class="grow"><b>' + (p ? esc(p.label || title) : empty) + '</b><br><span class="small muted">' + (p ? esc(p.landmark || 'دوس حتى تغيّر') : 'دوس وحدّد على الخريطة') + '</span></span><span class="small" style="color:#0A7874;font-weight:600">' + (p ? 'غيّر' : 'حدّد') + '</span></button>';
    const draw = () => {
      A.$('#app').innerHTML = '<div class="page nonav">' + head(KIND[kind][0], kind === 'buy' ? 'اكتب شنو تريد، والسائق يشتريه من أي محل ويجيبه' : 'السائق ياخذ الغرض من مكان ويسلّمه بمكان ثاني') + '<div class="pad">' +
        (kind === 'buy' ?
          '<p class="lbl mt">شنو تريد؟ <span class="tiny muted">(كل شي بسطر)</span></p><div class="col" style="gap:8px" id="its">' + d.items.map((t, i) => '<div class="row" style="gap:8px"><span class="num muted" style="width:18px;text-align:center">' + (i + 1) + '</span><label class="field grow" style="height:50px"><input data-it="' + i + '" maxlength="120" value="' + esc(t) + '" placeholder="' + (['مثلاً: خبز صمون ×10', 'لبن كبير', 'طبقة بيض'][i] || 'غرض ثاني') + '"></label>' + (d.items.length > 1 ? '<button type="button" class="icon-btn" data-rm="' + i + '" aria-label="شيل" style="background:#F4F1EA">' + I('x', 16, '#7D8E9E', 2.6) + '</button>' : '') + '</div>').join('') + '</div>' +
          (d.items.length < 40 ? '<button type="button" class="link" id="add" style="padding:8px 0">+ سطر ثاني</button>' : '') +
          '<div class="mt">' + photoBtn('ph', d.photo, 'أو صوّر القائمة') + '</div>' +
          '<p class="lbl mt">منين؟</p><label class="field">' + I('shop', 20, '#4A5F74') + '<input id="fl" maxlength="80" value="' + esc(d.from_label) + '" placeholder="أي ماركت قريب، أو اسم محل"></label>' +
          '<p class="lbl mt">تقريباً شكد تطلع؟ <span class="tiny muted">(اختياري — حتى السائق يحضّر فلوس)</span></p><label class="field"><input id="bg" type="number" inputmode="numeric" step="250" value="' + esc(d.budget) + '" placeholder="مثلاً 10000"><span class="small muted">د.ع</span></label>' +
          '<p class="lbl mt">ملاحظة للسائق</p><textarea class="area" id="nt" maxlength="500" placeholder="مثلاً: إذا ماكو لبن كبير جيب صغيرين">' + esc(d.details) + '</textarea>' +
          '<p class="lbl mt">التوصيل إلى</p>' + placeCard('to', 'البيت', to, 'حدّد مكانك')
          :
          '<p class="lbl mt">شنو الغرض؟</p><label class="field">' + I('bag', 20, '#4A5F74') + '<input id="dt" maxlength="200" value="' + esc(d.details) + '" placeholder="مثلاً: كيس ملابس، مفاتيح، أوراق"></label>' +
          '<div class="mt">' + photoBtn('ph', d.photo, 'صوّر الغرض') + '</div>' +
          '<p class="small muted mt" style="margin-bottom:0">الغرض لازم يشيله ماطور</p>' +
          '<p class="lbl mt2">منين ياخذه؟</p>' + placeCard('fr', 'مكان الاستلام', d.from ? { label: d.from_label || 'مكان الاستلام', landmark: 'حدّدته على الخريطة' } : null, 'مكان الاستلام') +
          '<div class="row mt" style="gap:8px"><label class="field grow"><input id="fl" maxlength="80" value="' + esc(d.from_label) + '" placeholder="اسم المكان (بيت أهلي…)"></label><label class="field grow"><input id="fp" type="tel" inputmode="numeric" data-ph="0" value="' + esc(d.from_phone) + '" placeholder="رقم اللي يسلّمه (اختياري)" dir="ltr"></label></div>' +
          '<p class="lbl mt2">لوين يوصّله؟</p>' + placeCard('to', 'مكان التسليم', to, 'مكان التسليم') +
          '<div class="row mt" style="gap:8px"><label class="field grow"><input id="tn" maxlength="60" value="' + esc(d.to_name) + '" placeholder="اسم المستلم"></label><label class="field grow"><input id="tp" type="tel" inputmode="numeric" data-ph="0" value="' + esc(d.to_phone) + '" placeholder="رقم المستلم" dir="ltr"></label></div>' +
          '<p class="lbl mt2">منو يدفع للسائق؟</p><div class="row" style="gap:8px">' + [['me', 'أنا'], ['recipient', 'المستلم']].map(([k, t]) => '<button type="button" class="chip' + (d.payer === k ? ' on' : '') + '" data-py="' + k + '" style="flex:1;justify-content:center">' + t + '</button>').join('') + '</div>') +
        '<p class="lbl mt2">الحساب</p><div class="card" id="sum">' + sumHTML() + '</div>' +
        '<button class="btn mt2" id="go" style="height:62px">' + I('scooter', 22, '#fff') + (kind === 'buy' ? 'اطلب — السائق يشتريه' : 'اطلب سائق') + '</button>' +
        '<p class="tiny muted" style="text-align:center;margin:6px 0 0">تدفع كاش للسائق من يوصل' + (kind === 'buy' ? ' (الفاتورة يكتبها ويصوّرها)' : '') + '</p></div></div>';
      bind(); fillPhotos(A.$('#app'));
    };
    const read = () => {
      const v = id => { const x = A.$('#' + id); return x ? x.value : null };
      if (kind === 'buy') { A.$$('[data-it]').forEach(x => { d.items[+x.dataset.it] = x.value }); d.from_label = v('fl') || ''; d.budget = v('bg') || ''; d.details = v('nt') || '' }
      else { d.details = v('dt') || ''; d.from_label = v('fl') || ''; d.from_phone = v('fp') || ''; d.to_name = v('tn') || ''; d.to_phone = v('tp') || '' }
    };
    const bind = () => {
      const R = A.$('#app');
      A.$('#bk', R).onclick = () => history.length > 1 ? history.back() : A.go('/home');
      const ad = A.$('#add', R); if (ad) ad.onclick = () => { read(); d.items.push(''); draw(); const l = A.$$('[data-it]'); l[l.length - 1].focus() };
      A.$$('[data-rm]', R).forEach(b => b.onclick = () => { read(); d.items.splice(+b.dataset.rm, 1); draw() });
      A.$('#ph', R).onclick = async () => { read(); try { const p = await A.uploadPhoto('proof', { max: 1200, q: 0.78 }); if (p) { d.photo = p; draw() } } catch (e) { A.fail(e) } };
      A.$('#to', R).onclick = async () => { read(); const p = await A.pickLocation(to && to.lat, to && to.lng, kind === 'buy' ? 'وين نوصّل؟' : 'وين يسلّمه؟'); if (p) { to = { lat: p[0], lng: p[1], label: kind === 'buy' ? 'مكان التوصيل' : 'مكان التسليم', landmark: 'حدّدته على الخريطة' }; q = null; draw(); quote() } };
      const fr = A.$('#fr', R); if (fr) fr.onclick = async () => { read(); const p = await A.pickLocation(d.from ? d.from[0] : to && to.lat, d.from ? d.from[1] : to && to.lng, 'منين ياخذ الغرض؟'); if (p) { d.from = p; q = null; draw(); quote() } };
      A.$$('[data-py]', R).forEach(b => b.onclick = () => { read(); d.payer = b.dataset.py; draw() });
      A.$('#go', R).onclick = async () => {
        read(); if (busy) return;
        if (!to) return A.toast(kind === 'buy' ? 'حدّد مكان التوصيل' : 'حدّد مكان التسليم', true);
        const items = kind === 'buy' ? d.items.map(t => t.trim()).filter(Boolean) : [];
        if (kind === 'buy' && !items.length && !d.photo) return A.toast('اكتب شنو تريد (أو صوّر القائمة)', true);
        if (kind === 'send') { if (!d.details.trim()) return A.toast('اكتب شنو الغرض', true); if (!d.from) return A.toast('حدّد منين ياخذ الغرض', true); if (!A.normPhone(d.to_phone)) return A.toast('اكتب رقم المستلم صح — 11 رقم يبدي بـ 07', true); if (d.from_phone && !A.normPhone(d.from_phone)) return A.toast('رقم اللي يسلّم الغرض مو صحيح — 11 رقم يبدي بـ 07', true) }
        busy = true; const b = A.$('#go'); b.disabled = true;
        try {
          const e = await A.api.errandCreate({ kind, items, details: d.details, photo: d.photo, from_label: d.from_label, budget: d.budget ? Number(d.budget) : null,
            from_lat: d.from ? d.from[0] : null, from_lng: d.from ? d.from[1] : null, from_phone: d.from_phone ? A.normPhone(d.from_phone) : null,
            addr_lat: to.lat, addr_lng: to.lng, addr_label: to.label, addr_landmark: to.landmark, to_name: d.to_name, to_phone: d.to_phone ? A.normPhone(d.to_phone) : null, payer: d.payer });
          A.track('errand', kind); A.go('/errand/' + e.id, true);
        } catch (err) { A.fail(err); busy = false; b.disabled = false }
      };
    };
    draw(); quote();
  });

  // ═════════ تتبّع الطلب (الزبون) ═════════
  A.route('/errand/:id', async ({ id }) => {
    A.view('<div class="spin"></div>', false);
    let e = await A.api.errandById(id).catch(() => null), ct = null;
    if (!e) { A.toast('الطلب مو موجود', true); return A.go('/orders', true) }
    const draw = async () => {
      if (e.driver_id && !ct) { try { ct = await A.api.errandContacts(e.id) } catch (x) { } }
      const dead = e.status === 'cancelled', done = e.status === 'delivered', buy = e.kind === 'buy';
      const headT = { pending: ['ندوّرلك سائق…', 'من ياخذه سائق نخبرك'], accepted: buy ? ['السائق يتسوّق هسه', 'يأشّر على كل غرض يلگاه'] : ['السائق رايح ياخذ الغرض', esc(e.from_label || 'لمكان الاستلام')], picked: buy ? ['اشترى أغراضك وجاي', 'حضّر المبلغ'] : ['الغرض بالطريق', 'لـ' + esc(e.to_name || 'المستلم')], delivered: ['وصل ✓', buy ? 'بالعافية عليك' : 'الغرض وصل للمستلم'], cancelled: ['انلغى الطلب', esc(e.cancel_reason || 'ما راح تدفع شي')] }[e.status];
      const steps = [['accepted', 'سائق أخذه', e.accepted_at], ['picked', buy ? 'اشترى الأغراض' : 'استلم الغرض', e.picked_at], ['delivered', 'وصل', e.delivered_at]];
      const ord = ['pending', 'accepted', 'picked', 'delivered'], idx = ord.indexOf(e.status);
      const tl = dead ? '' : '<div class="card col mt" style="gap:4px">' + steps.map(([st, label, ts], i) => { const ok = idx >= ord.indexOf(st), now = !ok && idx === ord.indexOf(st) - 1;
        return '<div class="row" style="align-items:flex-start;gap:14px;position:relative;min-height:50px">' + (i < 2 ? '<span style="position:absolute;top:30px;right:13px;width:2px;bottom:-4px;background:' + (ok ? '#0A7874' : '#E4DCCB') + '"></span>' : '') +
          (ok ? '<span style="flex:none;width:28px;height:28px;border-radius:50%;background:#0A7874;display:flex;align-items:center;justify-content:center">' + I('check', 16, '#fff', 3) + '</span>' : now ? '<span class="pulse" style="flex:none;width:28px;height:28px;border-radius:50%;background:#1BB5B0"></span>' : '<span style="flex:none;width:28px;height:28px;border-radius:50%;border:3px solid #E4DCCB"></span>') +
          '<span class="grow"><b style="' + (ok || now ? '' : 'color:#7D8E9E') + '">' + label + '</b>' + (ts ? '<br><span class="small muted">' + A.hm(ts) + '</span>' : '') + '</span></div>' }).join('') + '</div>';
      const itemsBox = buy && (e.items || []).length ? '<div class="card mt"><p class="lbl" style="margin-top:0">الأغراض</p>' + e.items.map(i => '<div class="row" style="gap:10px;padding:6px 0;border-bottom:1px solid #ECE6DA">' +
        (i.ok === true ? I('check', 18, '#0A7874', 3) : i.ok === false ? I('x', 18, '#C2410C', 3) : '<span style="width:18px;height:18px;border-radius:50%;border:2px solid #D8D0BF;flex:none"></span>') +
        '<span class="grow" style="' + (i.ok === false ? 'text-decoration:line-through;color:#7D8E9E' : '') + '">' + esc(i.t) + '</span>' + (i.ok === false ? '<span class="tiny" style="color:#C2410C">ما لگاها</span>' : '') + '</div>').join('') + (e.details ? '<p class="small muted" style="margin:8px 0 0">ملاحظتك: ' + esc(e.details) + '</p>' : '') + '</div>' : '';
      const sendBox = !buy ? '<div class="card mt col" style="gap:10px"><div class="row" style="gap:10px"><span class="ico" style="background:#E3F6F4">' + I('pin', 18, '#0A7874') + '</span><span class="grow"><span class="tiny muted">منين</span><br><b>' + esc(e.from_label || 'مكان الاستلام') + '</b></span></div>' +
        '<div class="row" style="gap:10px"><span class="ico" style="background:#0F2A44">' + I('pin', 18, '#1BB5B0') + '</span><span class="grow"><span class="tiny muted">لوين</span><br><b>' + esc(e.to_name || 'المستلم') + '</b> <span class="small muted num" dir="ltr">' + esc(A.showPhone(e.to_phone || '')) + '</span></span></div>' +
        '<p class="small" style="margin:0"><b>الغرض:</b> ' + esc(e.details || '') + ' · يدفع: <b>' + (e.payer === 'recipient' ? 'المستلم' : 'انت') + '</b></p></div>' : '';
      const photos = [e.photo && ['صورتك', e.photo], e.bill_photo && ['الفاتورة', e.bill_photo], e.delivery_photo && ['من وصل', e.delivery_photo]].filter(Boolean);
      A.$('#app').innerHTML = '<div class="page nonav"><div class="hdr-navy" style="padding-bottom:30px;text-align:center"><div class="row between"><button class="icon-btn glass" id="bk" aria-label="رجوع">' + I('back', 20, '#fff', 2.6) + '</button><span class="small muted">' + KIND[e.kind][0] + ' · رقم <span class="num">' + e.no + '</span></span><span style="width:44px"></span></div>' +
        '<div style="width:96px;height:96px;border-radius:50%;margin:16px auto 8px;background:' + (done ? '#1BB5B0' : dead ? 'rgba(255,255,255,.08)' : 'rgba(27,181,176,.16)') + ';display:flex;align-items:center;justify-content:center"' + (LIVE.includes(e.status) ? ' class="pulse"' : '') + '>' + I(done ? 'check' : dead ? 'x' : KIND[e.kind][1], 46, done ? '#0F2A44' : '#1BB5B0', 2.4) + '</div>' +
        '<h1 class="t t2">' + headT[0] + '</h1><p class="muted" style="margin:4px 0 0">' + headT[1] + '</p></div><div class="pad" style="margin-top:-14px;position:relative">' +
        (A.push.ok() && !A.push.on() && LIVE.includes(e.status) ? A.push.card('pe', 'حتى نخبرك من ياخذه سائق ومن يوصل') : '') + tl +
        (ct && ct.driver_name && LIVE.includes(e.status) ? '<div class="card row mt"><span class="ico" style="width:52px;height:52px;border-radius:50%;background:#0F2A44">' + I(ct.driver_vehicle === 'car' ? 'car' : 'moto', 26, '#1BB5B0') + '</span><span class="grow"><b>' + esc(ct.driver_name) + '</b><br><span class="small muted">سائقك</span>' + (ct.driver_box_ok ? '<br><span class="tiny" style="color:#0A7874;font-weight:700">' + I('sparkle', 13, '#0A7874') + ' صندوقه مفحوص اليوم</span>' : '') + '</span>' + (ct.driver_phone ? '<a class="icon-btn" style="background:#0A7874" href="' + tel(ct.driver_phone) + '" aria-label="اتصل">' + I('phone', 22, '#fff') + '</a>' : '') + '</div>' : '') +
        itemsBox + sendBox +
        (photos.length ? '<div class="row mt" style="gap:10px">' + photos.map(([t, p]) => '<button type="button" data-view="' + esc(p) + '" style="border:0;background:none;padding:0;text-align:center"><span class="photo" data-ph="' + esc(p) + '" style="display:block;width:76px;height:76px;border-radius:16px;background-color:#ECE6DA"></span><span class="tiny muted">' + t + '</span></button>').join('') + '</div>' : '') +
        '<div class="card mt col" style="gap:8px">' + (buy ? '<div class="row between"><span class="muted">الأغراض</span><b>' + (e.bill != null ? money(e.bill) : '<span class="small muted">' + (e.budget ? 'تقريباً ' + fmt(e.budget) + ' — ' : '') + 'بعد ما يشتري</span>') + '</b></div>' : '') +
        '<div class="row between"><span class="muted">التوصيل</span><b>' + money(e.delivery_fee) + '</b></div><div class="row between"><span class="muted">رسوم الخدمة</span><b>' + (e.service_fee ? money(e.service_fee) : '<span style="color:#0A7874">ببلاش</span>') + '</b></div>' +
        '<div style="height:1px;background:var(--line)"></div><div class="row between"><b>' + (buy && e.bill == null ? 'تدفع (بلا الأغراض)' : 'المجموع (كاش)') + '</b><b class="t t3">' + money(e.total) + '</b></div></div>' +
        (e.status === 'pending' ? '<button class="btn red mt" id="cn">ألغِ الطلب</button>' : '') +
        (done && !e.rating && e.driver_id ? '<div class="card mt" style="text-align:center"><b>شلون كان السائق؟</b><div class="row" style="justify-content:center;gap:6px;margin-top:10px" dir="ltr">' + [1, 2, 3, 4, 5].map(n => '<button data-r="' + n + '" aria-label="' + n + ' نجوم" style="border:0;background:none;padding:4px">' + I('star', 34, '#1BB5B0', 1.8) + '</button>').join('') + '</div></div>' : '') +
        (done || dead ? '<a href="#/errand/new/' + e.kind + '" class="btn line mt" style="text-decoration:none">' + (e.kind === 'buy' ? 'اطلب مرة ثانية' : 'وصّل غرض ثاني') + '</a>' : '') + '</div></div>';
      const root = A.$('#app');
      A.$('#bk', root).onclick = () => A.go('/orders');
      A.push.bind(root, 'pe', 'customer'); fillPhotos(root); bindPhotoView(root);
      const cn = A.$('#cn', root); if (cn) cn.onclick = async () => { if (!(await A.ask('تلغي الطلب؟', 'ما راح تدفع شي', 'إي، ألغيه', true))) return; try { e = await A.api.errandCancel(e.id); draw() } catch (x) { A.fail(x) } };
      A.$$('[data-r]', root).forEach(b => b.onclick = async () => { try { await A.api.errandRate(e.id, +b.dataset.r); e.rating = +b.dataset.r; A.toast('وصلنا تقييمك، تسلم'); draw() } catch (x) { A.fail(x) } });
    };
    await draw();
    const t = setInterval(async () => { if (!LIVE.includes(e.status)) return; try { const n = await A.api.errandById(e.id); if (n && (n.status !== e.status || JSON.stringify(n.items) !== JSON.stringify(e.items) || n.bill !== e.bill)) { if (n.driver_id !== e.driver_id) ct = null; e = n; draw() } } catch (x) { } }, 8000);
    A.onLeave(() => clearInterval(t));
  });

  // ═════════ السائق: بالرئيسية ═════════
  A.drvErrands = async (el, online) => {
    if (!el) return;
    let mine = [], offers = [];
    try { [mine, offers] = await Promise.all([A.api.driverErrands(), online ? A.api.errandOffers() : Promise.resolve([])]) } catch (e) { return }
    const act = mine.find(e => ['accepted', 'picked'].includes(e.status));
    if (act) { el.innerHTML = '<a href="#/d/errand/' + act.id + '" class="card row mt" style="background:#1BB5B0;text-decoration:none;color:#0F2A44;box-shadow:0 12px 26px rgba(15,42,68,.2)"><span class="ico" style="background:#0F2A44;width:52px;height:52px">' + I(KIND[act.kind][1], 26, '#1BB5B0') + '</span><span class="grow"><b class="t t3">مشوارك: ' + KIND[act.kind][0] + '</b><br><span class="small" style="font-weight:600">' + stText(act) + ' · رقم <span class="num">' + act.no + '</span></span></span>' + I('chev', 22, '#0F2A44', 2.6) + '</a>'; return }
    if (!offers.length) { el.innerHTML = ''; return }
    el.innerHTML = '<h2 class="t t3 mt2">«اطلب أي شي» و«وصّل غرض»</h2><div class="col mt" style="gap:12px">' + offers.map(f => '<div class="card" style="box-shadow:inset 0 0 0 2px ' + (f.kind === 'buy' ? '#1BB5B0' : '#0F2A44') + ',var(--shadow)">' +
      '<div class="row between"><span class="row" style="gap:10px"><span class="ico" style="background:' + (f.kind === 'buy' ? '#1BB5B0' : '#0F2A44') + '">' + I(KIND[f.kind][1], 20, f.kind === 'buy' ? '#0F2A44' : '#1BB5B0') + '</span><span><b>' + KIND[f.kind][0] + '</b><br><span class="small muted">' + A.hm(f.created_at) + (f.from_label ? ' · من ' + esc(f.from_label) : '') + '</span></span></span><span class="t" style="font-size:22px;color:#0A7874">' + fmt(f.delivery_fee) + '</span></div>' +
      '<p class="small" style="margin:8px 0 0">' + (f.kind === 'buy' ? esc((f.items || []).map(i => i.t).slice(0, 4).join('، ') || 'القائمة بالصورة') + ((f.items || []).length > 4 ? ' …' : '') : esc(f.details || '')) + '</p>' +
      '<div class="row mt" style="gap:8px;flex-wrap:wrap">' + (f.kind === 'buy' ? '<span class="pill sand"><span class="num">' + (f.items || []).length + '</span> غرض</span>' + (f.budget ? '<span class="pill sand">تقريباً <span class="num">' + fmt(f.budget) + '</span></span>' : '') : '<span class="pill sand">' + (f.payer === 'recipient' ? 'يدفع المستلم' : 'يدفع المرسل') + '</span>') +
      '<span class="pill sand">لـ ' + esc(f.addr_label || 'الزبون') + '</span></div>' +
      '<button class="btn mt" data-etake="' + f.id + '">آخذه</button></div>').join('') + '</div>';
    A.$$('[data-etake]', el).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.errandClaim(b.dataset.etake); A.go('/d/errand/' + b.dataset.etake) } catch (e) { A.fail(e); b.disabled = false; if (A.drvRefresh) A.drvRefresh() } });
  };

  // ═════════ السائق: المشوار ═════════
  A.route('/d/errand/:id', async ({ id }) => {
    A.view('<div class="spin"></div>', false);
    let e = await A.api.errandById(id).catch(() => null), billIn = '', billPh = null;
    if (!e || e.driver_id !== S.profile.id) { A.toast('المشوار مو موجود', true); return A.go('/d/home', true) }
    const draw = () => {
      if (e.status === 'delivered') { A.toast('وصّلته، عاشت إيدك'); return A.go('/d/home', true) }
      if (e.status === 'cancelled' || e.driver_id !== S.profile.id) { A.toast('المشوار انلغى', true); return A.go('/d/home', true) }
      const buy = e.kind === 'buy', picked = e.status === 'picked';
      const card = (on, ok, n, title, sub, phone, lat, lng) => '<div class="card" style="' + (on ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : ok ? 'opacity:.6' : '') + '"><div class="row"><span style="flex:none;width:34px;height:34px;border-radius:50%;background:' + (ok ? '#0A7874' : on ? '#1BB5B0' : '#ECE6DA') + ';display:flex;align-items:center;justify-content:center;font-weight:800">' + (ok ? I('check', 18, '#fff', 3) : n) + '</span>' +
        '<span class="grow"><b>' + title + '</b><br><span class="small muted">' + sub + '</span></span>' + (on && phone ? '<a class="icon-btn" href="' + tel(phone) + '" aria-label="اتصل">' + I('phone', 20, '#0A7874') + '</a>' : '') +
        (on && lat ? '<a class="icon-btn" style="background:#0F2A44" href="' + nav(lat, lng) + '" target="_blank" rel="noopener" aria-label="الطريق">' + I('map', 20, '#fff') + '</a>' : '') + '</div></div>';
      const collect = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="tile" style="background:#0F2A44;color:#fff"><span class="small" style="color:#B9CCDB">تستلم ' + (!buy && e.payer === 'recipient' ? 'من المستلم' : 'من الزبون') + '</span><b class="num">' + (buy && e.bill == null ? 'الفاتورة + ' + fmt(e.delivery_fee + e.service_fee) : fmt(e.total)) + '</b></div><div class="tile" style="background:#1BB5B0"><span class="small">أجرتك</span><b class="num">' + fmt(e.delivery_fee) + '</b></div></div>';
      const list = buy ? '<div class="card"><div class="row between"><p class="lbl" style="margin:0">القائمة</p><span class="tiny muted">دوس: ✓ لگيتها · ✗ ما متوفرة</span></div>' + (e.items || []).map((i, ix) => '<button type="button" data-ok="' + ix + '" ' + (picked ? 'disabled ' : '') + 'class="row" style="width:100%;border:0;background:none;text-align:right;color:inherit;gap:10px;padding:10px 0;border-bottom:1px solid #ECE6DA">' +
        '<span style="flex:none;width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:' + (i.ok === true ? '#0A7874' : i.ok === false ? '#FDEEE6' : '#F4F1EA') + '">' + (i.ok === true ? I('check', 18, '#fff', 3) : i.ok === false ? I('x', 18, '#C2410C', 3) : '') + '</span>' +
        '<b class="grow" style="' + (i.ok === false ? 'text-decoration:line-through;color:#7D8E9E' : '') + '">' + esc(i.t) + '</b></button>').join('') +
        (e.photo ? '<button type="button" class="link mt" data-view="' + esc(e.photo) + '">' + I('cam', 16, '#0A7874') + ' شوف صورة القائمة</button>' : '') + (e.details ? '<p class="small" style="background:#FBF3D9;padding:8px 10px;border-radius:10px;margin:8px 0 0">' + esc(e.details) + '</p>' : '') +
        (e.budget ? '<p class="small muted" style="margin:6px 0 0">الزبون يگول تطلع تقريباً <b class="num">' + fmt(e.budget) + '</b></p>' : '') + '</div>'
        : '<div class="card"><p class="lbl" style="margin-top:0">الغرض</p><b>' + esc(e.details || '') + '</b>' + (e.photo ? '<br><button type="button" class="link mt" data-view="' + esc(e.photo) + '">' + I('cam', 16, '#0A7874') + ' شوف الصورة</button>' : '') + '</div>';
      A.$('#app').innerHTML = '<div class="page nonav">' + head(KIND[e.kind][0] + ' · <span class="num">' + e.no + '</span>', stText(e)) + '<div class="pad col" style="gap:12px;margin-top:14px">' +
        card(!picked, picked, 1, buy ? 'اشتري من ' + esc(e.from_label || 'أي محل قريب') : 'استلم من ' + esc(e.from_label || 'مكان الاستلام'), buy ? 'الزبون: ' + esc(e.customer_name || '') : 'رقم اللي يسلّمه: ' + (e.from_phone ? '<span class="num" dir="ltr">' + esc(A.showPhone(e.from_phone)) + '</span>' : 'ماكو — اتصل بالزبون'), buy ? e.customer_phone : e.from_phone || e.customer_phone, e.from_lat, e.from_lng) +
        card(picked, false, 2, buy ? 'وصّل لـ ' + esc(e.customer_name || 'الزبون') : 'سلّم لـ ' + esc(e.to_name || 'المستلم'), esc(e.addr_landmark || e.addr_label || ''), buy ? e.customer_phone : e.to_phone, e.addr_lat, e.addr_lng) +
        collect + list +
        (!picked && buy ? '<div class="card"><p class="lbl" style="margin-top:0">خلصت الشراء؟</p><div class="row" style="gap:8px"><label class="field grow"><input id="bl" type="number" inputmode="numeric" step="250" value="' + esc(billIn) + '" placeholder="مبلغ الفاتورة"><span class="small muted">د.ع</span></label>' +
          '<button type="button" class="icon-btn" id="bp" aria-label="صوّر الفاتورة" style="width:52px;height:52px;background:' + (billPh ? '#0A7874' : '#F4F1EA') + '">' + I(billPh ? 'check' : 'cam', 22, billPh ? '#fff' : '#0A7874', 2.4) + '</button></div><p class="tiny muted" style="margin:4px 2px 0">صوّر الفاتورة حتى الزبون يشوفها (أحسن)</p>' +
          '<button class="btn navy mt" id="bt" style="height:60px">' + I('bag', 22, '#1BB5B0') + 'اشتريت — طالع للزبون</button></div>' : '') +
        (!picked && !buy ? '<button class="btn navy" id="pk" style="height:62px">' + I('bag', 22, '#1BB5B0') + 'استلمت الغرض</button>' : '') +
        (picked ? '<button class="btn" id="dv" style="height:64px">' + I('cam', 22, '#fff') + 'وصلت — صوّر وسلّم</button><p class="tiny muted" style="text-align:center;margin:0">صوّر الغرض عند الباب بس، بدون أشخاص</p>' : '') +
        (!picked ? '<button class="link" id="rl" style="align-self:center;color:#C2410C">ما أگدر أكمّل المشوار</button>' : '') + '</div></div>';
      bindT();
    };
    const bindT = () => {
      const R = A.$('#app'); A.$('#bk', R).onclick = () => A.go('/d/home'); bindPhotoView(R);
      A.$$('[data-ok]', R).forEach(b => b.onclick = async () => {
        const ix = +b.dataset.ok, items = e.items.map(i => ({ ok: i.ok }));
        items[ix].ok = items[ix].ok === true ? false : items[ix].ok === false ? null : true;
        try { e = await A.api.errandItems(e.id, items); draw() } catch (x) { A.fail(x) }
      });
      const bl = A.$('#bl', R); if (bl) bl.oninput = () => { billIn = bl.value };
      const bp = A.$('#bp', R); if (bp) bp.onclick = async () => { try { const p = await A.uploadPhoto('proof', { camera: true, max: 1400, q: 0.8 }); if (p) { billPh = p; draw() } } catch (x) { A.fail(x) } };
      const bt = A.$('#bt', R); if (bt) bt.onclick = async () => {
        const v = Number(billIn); if (!(v >= 0) || billIn === '') return A.toast('اكتب مبلغ الفاتورة', true); if (v % 250) return A.toast('المبلغ لازم يكون من مضاعفات 250', true);
        if ((e.items || []).some(i => i.ok == null) && !(await A.ask('أكو أغراض ما أشّرت عليها', 'تكمّل؟ الزبون يشوف شنو لگيت وشنو ما لگيت', 'إي، كمّل'))) return;
        bt.disabled = true; try { e = await A.api.errandBought(e.id, v, billPh); draw() } catch (x) { A.fail(x); bt.disabled = false }
      };
      const pk = A.$('#pk', R); if (pk) pk.onclick = async () => { pk.disabled = true; try { e = await A.api.errandPickup(e.id); draw() } catch (x) { A.fail(x); pk.disabled = false } };
      const dv = A.$('#dv', R); if (dv) dv.onclick = async () => { try { const ph = await A.uploadPhoto('proof', { camera: true, max: 1000, q: 0.75 }); if (!ph) return; dv.disabled = true; e = await A.api.errandDeliver(e.id, ph); draw() } catch (x) { A.fail(x); dv.disabled = false } };
      const rl = A.$('#rl', R); if (rl) rl.onclick = () => A.sheet('<h2 class="t t2">ما تگدر تكمّل؟</h2><p class="muted">يرجع المشوار للسواق الثانيين، والزبون يوصله السبب</p><textarea class="area" id="why" maxlength="200" placeholder="مثلاً: الماطور عطل، ما لگيت المحل"></textarea><button class="btn red mt" id="ok">اترك المشوار</button>', (el, close) => {
        A.$('#ok', el).onclick = async () => { const w = A.$('#why', el).value.trim(); if (!w) return A.toast('اكتب السبب', true); try { await A.api.errandRelease(e.id, w); close(); A.toast('رجع للسواق'); A.go('/d/home', true) } catch (x) { A.fail(x) } };
      });
    };
    draw();
    const t = setInterval(async () => { try { const n = await A.api.errandById(e.id); if (!n || n.status === 'cancelled' || n.driver_id !== S.profile.id) { e = n || Object.assign(e, { status: 'cancelled' }); draw() } } catch (x) { } }, 10000);
    A.onLeave(() => clearInterval(t));
  });

  // ═════════ الإدارة ═════════
  A.route('/a/errands', async () => {
    if (!A.admEnsure('orders')) return;
    A.view('<div class="spin"></div>', 'admin');
    let list = [];
    const load = async () => { try { list = await A.api.adminErrands(2) } catch (e) { A.fail(e) } draw() };
    const card = e => '<div class="card" style="' + (e.status === 'pending' && Date.now() - new Date(e.created_at).getTime() > 5 * 6e4 ? 'box-shadow:inset 0 0 0 2px #C2410C,var(--shadow)' : '') + '">' +
      '<div class="row between"><span class="row" style="gap:10px"><span class="ico" style="background:' + (e.kind === 'buy' ? '#1BB5B0' : '#0F2A44') + '">' + I(KIND[e.kind][1], 20, e.kind === 'buy' ? '#0F2A44' : '#1BB5B0') + '</span><span><b>' + KIND[e.kind][0] + ' · <span class="num">' + e.no + '</span></b><br><span class="small muted">' + A.dayLabel(e.created_at) + ' ' + A.hm(e.created_at) + '</span></span></span>' + stPill(e) + '</div>' +
      '<p class="small" style="margin:10px 0 0"><b>' + esc(e.customer_name || 'زبون') + '</b> <span class="num muted" dir="ltr">' + esc(A.showPhone(e.customer_phone || '')) + '</span></p>' +
      '<p class="small" style="margin:4px 0 0">' + (e.kind === 'buy' ? esc((e.items || []).map(i => (i.ok === false ? '✗ ' : i.ok ? '✓ ' : '') + i.t).join('، ') || 'القائمة بالصورة') + (e.from_label ? ' — من ' + esc(e.from_label) : '') : esc(e.details || '') + ' — من ' + esc(e.from_label || 'مكان') + ' لـ ' + esc(e.to_name || 'المستلم')) + '</p>' +
      '<div class="row mt" style="gap:6px;flex-wrap:wrap"><span class="pill sand">أجرة <span class="num">' + fmt(e.delivery_fee) + '</span></span>' + (e.bill != null ? '<span class="pill sand">فاتورة <span class="num">' + fmt(e.bill) + '</span></span>' : '') + (e.driver_name ? '<span class="pill tq">' + I('moto', 14, '#0F2A44') + esc(e.driver_name) + '</span>' : '') + (e.cancel_reason ? '<span class="pill orange">' + esc(e.cancel_reason) + '</span>' : '') + '</div>' +
      '<div class="row mt" style="gap:8px">' + (e.customer_phone ? '<a class="btn ghost sm grow" href="' + tel(e.customer_phone) + '">' + I('phone', 16) + 'الزبون</a>' : '') + (e.driver_phone && LIVE.includes(e.status) ? '<a class="btn ghost sm grow" href="' + tel(e.driver_phone) + '">' + I('phone', 16) + 'السائق</a>' : '') +
      (LIVE.includes(e.status) ? '<button class="btn sm red grow" data-cx="' + e.id + '">ألغِ</button>' : '') + '</div></div>';
    const draw = () => {
      const G = [['pending', 'ندوّر سائق', '#C2410C'], ['accepted', 'يتسوّق أو رايح ياخذ', '#0A7874'], ['picked', 'بالطريق', '#0F2A44'], ['done', 'خلصت (آخر يومين)', '#7D8E9E']];
      const of = g => list.filter(e => g === 'done' ? !LIVE.includes(e.status) : e.status === g);
      A.$('#app .page').innerHTML = A.admHead('اطلب أي شي', '<p class="small muted" style="position:relative;margin:8px 0 0"><span class="num">' + list.filter(e => LIVE.includes(e.status)).length + '</span> ماشي هسه · طلبات الشراء ووصّل غرض</p>') +
        '<div class="pad">' + (list.length ? G.map(([g, t, c]) => of(g).length ? '<h2 class="t t3 mt2 row" style="gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:' + c + '"></span>' + t + ' <span class="num muted small">' + of(g).length + '</span></h2><div class="col mt" style="gap:12px">' + of(g).map(card).join('') + '</div>' : '').join('')
          : '<div class="empty">' + I('bag', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو طلبات بعد</p><p class="small">من يطلب زبون «اطلب أي شي» أو «وصّل غرض» يطلع هنا</p></div>') + '</div>';
      A.$$('[data-cx]').forEach(b => b.onclick = () => A.sheet('<h2 class="t t2">تلغي الطلب؟</h2><textarea class="area mt" id="why" maxlength="200" placeholder="السبب (يوصل للزبون)"></textarea><button class="btn red mt" id="ok">ألغِ</button>', (el, close) => {
        A.$('#ok', el).onclick = async () => { const w = A.$('#why', el).value.trim(); if (!w) return A.toast('اكتب السبب', true); try { await A.api.errandCancel(b.dataset.cx, w); close(); load() } catch (x) { A.fail(x) } };
      }));
    };
    load();
    const t = setInterval(load, 20000); A.onLeave(() => clearInterval(t));
  });
})();
