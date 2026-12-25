// فرات — كوبونات الخصم (الإدارة): نسبة أو مبلغ أو توصيل مجاني · بكود أو تتطبّق وحدها · ومنو يتحمّلها
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt;

  const KINDS = [['pct', 'نسبة %'], ['amt', 'مبلغ'], ['free', 'توصيل مجاني']];
  const PAYERS = [[0, 'فرات'], [50, 'نص بنص'], [100, 'المحل']];
  const TYPE_ALL = { restaurant: 'كل المطاعم', market: 'كل الماركتات', cosmetics: 'محلات التجميل', other: 'المحلات الثانية' };
  const kindText = c => c.kind === 'pct' ? 'خصم ' + (c.value || 0) + '%' + (c.max_off ? ' لحد ' + fmt(c.max_off) : '') : c.kind === 'amt' ? 'خصم ' + fmt(c.value || 0) + ' د.ع' : 'توصيل مجاني';
  const scopeText = (c, shops) => c.shop_id ? ((shops.find(s => s.id === c.shop_id) || {}).name || c.shop_name || 'محل') : c.shop_type ? TYPE_ALL[c.shop_type] : 'كل المحلات';
  const payerText = p => p >= 100 ? 'على المحل' : p > 0 ? 'نص بنص ويّا المحل' : 'على فرات';
  const day = iso => iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Baghdad' }) : '';
  const state = c => !c.active ? 'off' : c.ends_at && new Date(c.ends_at) < Date.now() ? 'ended' : c.uses_limit && c.used >= c.uses_limit ? 'full' : c.starts_at && new Date(c.starts_at) > Date.now() ? 'soon' : 'on';
  const ST = { on: ['شغّال', '#0A7874', '#E3F6F4'], soon: ['ما بدا بعد', '#8A6A10', '#FBF3D9'], off: ['موقوف', '#7D8E9E', '#ECE6DA'], ended: ['خلص وقته', '#C2410C', '#FDEEE6'], full: ['انستعمل كله', '#C2410C', '#FDEEE6'] };
  const randCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return s };

  // ورقة الكوبون (جديد أو تعديل) — تنفتح من الكوبونات أو من «كوبون هدية» للزبون
  A.couponSheet = (preset, shops, onDone) => {
    const d = Object.assign({ kind: 'pct', value: 10, max_off: null, min_order: 0, shop_id: null, shop_type: null, shop_pct: 0, uses_limit: null, per_user: 1, first_only: false, listed: true, active: true, code: randCode(), title: '' }, preset || {});
    let auto = !!(d.id && !d.code);
    const scopeVal = () => d.shop_id || (d.shop_type ? 'type:' + d.shop_type : '');
    A.sheet('<div id="cpf"></div>', (el, close) => {
      el.closest('.scrim') && (el.closest('.scrim').style.zIndex = 130);
      const box = A.$('#cpf', el);
      const preview = () => '<div style="border-radius:20px;background:' + (d.kind === 'free' ? '#1BB5B0' : '#0F2A44') + ';color:' + (d.kind === 'free' ? '#0F2A44' : '#fff') + ';padding:14px 16px"><b class="t" style="font-size:22px">' + esc(kindText(d)) + '</b><br><span class="small" style="opacity:.85">' +
        [scopeText(d, shops), d.min_order ? 'لطلب من ' + fmt(d.min_order) : '', d.first_only ? 'لأول طلب' : '', d.for_user ? 'هدية لـ' + esc(d.user_name || 'زبون') : ''].filter(Boolean).join(' · ') + '</span></div>';
      const paint = () => {
        box.innerHTML = '<h2 class="t t2">' + (d.id ? 'عدّل الكوبون' : d.for_user ? 'كوبون هدية' : 'كوبون جديد') + '</h2><div id="pv" class="mt">' + preview() + '</div>' +
          '<p class="lbl mt">اسم الكوبون <span class="tiny muted">(يشوفه الزبون)</span></p><label class="field"><input id="ti" maxlength="60" placeholder="مثلاً: خصم الافتتاح" value="' + esc(d.title) + '"></label>' +
          '<p class="lbl mt">نوع الخصم</p><div class="row" style="gap:8px">' + KINDS.map(([k, t]) => '<button type="button" class="chip' + (d.kind === k ? ' on' : '') + '" data-kd="' + k + '" style="flex:1;justify-content:center">' + t + '</button>').join('') + '</div>' +
          (d.kind === 'pct' ? '<div class="row mt" style="gap:8px"><label class="field grow"><input id="vl" type="number" inputmode="numeric" min="1" max="90" value="' + (d.value || '') + '" placeholder="10"><span class="small muted">%</span></label><label class="field grow"><input id="mx" type="number" inputmode="numeric" value="' + (d.max_off || '') + '" placeholder="سقف الخصم"><span class="small muted">د.ع</span></label></div><p class="tiny muted" style="margin:4px 2px 0">السقف فارغ = بلا حد · الخصم ينزل لأقرب 250</p>'
            : d.kind === 'amt' ? '<label class="field mt"><input id="vl" type="number" inputmode="numeric" min="250" step="250" value="' + (d.value || '') + '" placeholder="2000"><span class="small muted">د.ع</span></label>'
              : '<p class="small muted" style="margin:8px 2px 0">الزبون ما يدفع أجرة التوصيل، والسائق ياخذ أجرته كاملة</p>') +
          '<p class="lbl mt">أقل مبلغ للطلب <span class="tiny muted">(بلا التوصيل)</span></p><label class="field"><input id="mn" type="number" inputmode="numeric" step="250" value="' + (d.min_order || '') + '" placeholder="0 = أي طلب"><span class="small muted">د.ع</span></label>' +
          '<p class="lbl mt">على أي محلات؟</p><label class="field"><select id="sc"><option value="">كل المحلات</option>' + Object.entries(TYPE_ALL).map(([k, t]) => '<option value="type:' + k + '"' + (scopeVal() === 'type:' + k ? ' selected' : '') + '>' + t + '</option>').join('') +
          '<optgroup label="محل واحد">' + shops.map(s => '<option value="' + s.id + '"' + (scopeVal() === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</optgroup></select></label>' +
          '<p class="lbl mt">منو يتحمّل الخصم؟</p><div class="row" style="gap:8px">' + PAYERS.map(([k, t]) => '<button type="button" class="chip' + (Number(d.shop_pct) === k ? ' on' : '') + '" data-py="' + k + '" style="flex:1;justify-content:center">' + t + '</button>').join('') + '</div>' +
          '<p class="tiny muted" style="margin:4px 2px 0">' + (Number(d.shop_pct) > 0 ? 'حصة المحل تنقص من فلوس الأكل اللي يسلّمها السائق، والعمولة تنحسب على الباقي — اتفق ويّا المحل قبل' : 'فرات تدفع الفرق: ينقص من رسوم الخدمة اللي على السائق، وإذا زاد فرات تدفعله') + '</p>' +
          (d.for_user ? '' : '<p class="lbl mt">الكود</p>' +
            (auto ? '' : '<div class="row" style="gap:8px"><label class="field grow"><input id="cd" maxlength="16" autocapitalize="characters" autocomplete="off" dir="ltr" style="text-transform:uppercase;text-align:left;letter-spacing:1px" value="' + esc(d.code || '') + '"></label><button type="button" class="icon-btn" id="rnd" aria-label="كود عشوائي" style="background:#F4F1EA">' + I('refresh', 20) + '</button></div>') +
            '<label class="row mt" style="gap:10px"><input type="checkbox" id="au"' + (auto ? ' checked' : '') + '> <span><b>بلا كود</b><br><span class="tiny muted">يتطبّق وحده على كل طلب يمشي عليه (مثل: توصيل مجاني من محل)</span></span></label>') +
          '<div class="row mt" style="gap:8px"><span class="grow"><span class="lbl">كل الاستعمالات</span><label class="field"><input id="ul" type="number" inputmode="numeric" value="' + (d.uses_limit || '') + '" placeholder="بلا حد"></label></span><span class="grow"><span class="lbl">لكل زبون</span><label class="field"><input id="pu" type="number" inputmode="numeric" min="1" value="' + (d.per_user || 1) + '"></label></span></div>' +
          '<div class="row mt" style="gap:8px"><span class="grow"><span class="lbl">يبدي من</span><label class="field"><input id="sa" type="date" value="' + day(d.starts_at) + '"></label></span><span class="grow"><span class="lbl">ينتهي</span><label class="field"><input id="ea" type="date" value="' + day(d.ends_at) + '"></label></span></div>' +
          (d.for_user ? '' : '<label class="row mt" style="gap:10px"><input type="checkbox" id="fo"' + (d.first_only ? ' checked' : '') + '> <span><b>لأول طلب بس</b><br><span class="tiny muted">للزبائن الجدد اللي ما وصلهم طلب قبل</span></span></label>' +
            '<label class="row mt" style="gap:10px"><input type="checkbox" id="ls"' + (d.listed !== false ? ' checked' : '') + '> <span><b>يطلع بصفحة العروض والسلة</b><br><span class="tiny muted">إذا شلته: بس اللي يعرف الكود يستعمله</span></span></label>') +
          '<button class="btn mt2" id="sv">' + (d.id ? 'احفظ التعديل' : d.for_user ? 'أهدِ الكوبون' : 'سوّي الكوبون') + '</button>' +
          (d.id && !d.used ? '<button class="btn ghost mt" id="dl" style="color:#C2410C">امسح الكوبون</button>' : '');
        bind();
      };
      const read = () => {
        const v = id => { const x = A.$('#' + id, box); return x ? x.value.trim() : '' };
        d.title = v('ti'); if (A.$('#vl', box)) d.value = Number(v('vl')) || 0; if (A.$('#mx', box)) d.max_off = Number(v('mx')) || null;
        d.min_order = Number(v('mn')) || 0; d.uses_limit = Number(v('ul')) || null; d.per_user = Math.max(1, Number(v('pu')) || 1);
        if (A.$('#cd', box)) d.code = v('cd').toUpperCase();
        const sc = v('sc'); d.shop_id = sc && !sc.startsWith('type:') ? sc : null; d.shop_type = sc.startsWith('type:') ? sc.slice(5) : null;
        d.starts_at = v('sa') ? v('sa') + 'T00:00:00+03:00' : null; d.ends_at = v('ea') ? v('ea') + 'T23:59:59+03:00' : null;
        if (A.$('#fo', box)) d.first_only = A.$('#fo', box).checked; if (A.$('#ls', box)) d.listed = A.$('#ls', box).checked;
      };
      const bind = () => {
        A.$$('[data-kd]', box).forEach(b => b.onclick = () => { read(); d.kind = b.dataset.kd; if (d.kind === 'pct' && !(d.value >= 1 && d.value <= 90)) d.value = 10; if (d.kind === 'amt' && d.value < 250) d.value = 1000; paint() });
        A.$$('[data-py]', box).forEach(b => b.onclick = () => { read(); d.shop_pct = Number(b.dataset.py); paint() });
        const au = A.$('#au', box); if (au) au.onchange = () => { read(); auto = au.checked; if (!auto && !d.code) d.code = randCode(); paint() };
        const rnd = A.$('#rnd', box); if (rnd) rnd.onclick = () => { A.$('#cd', box).value = randCode() };
        A.$$('input,select', box).forEach(i => i.addEventListener('input', () => { read(); A.$('#pv', box).innerHTML = preview() }));
        A.$('#sv', box).onclick = async () => {
          read();
          if (!d.title) return A.toast('اكتب اسم للكوبون', true);
          const btn = A.$('#sv', box); btn.disabled = true;
          try {
            await A.api.saveCoupon({ id: d.id || null, code: auto || d.for_user ? null : d.code, title: d.title, kind: d.kind, value: d.kind === 'free' ? 0 : d.value, max_off: d.max_off, min_order: d.min_order,
              shop_id: d.shop_id, shop_type: d.shop_type, shop_pct: d.shop_pct, uses_limit: d.for_user ? 1 : d.uses_limit, per_user: d.for_user ? 1 : d.per_user, first_only: !d.for_user && d.first_only,
              for_user: d.for_user || null, listed: d.for_user ? false : d.listed, starts_at: d.starts_at, ends_at: d.ends_at, active: d.active !== false });
            close(); A.toast(d.for_user ? 'وصلته الهدية — تنخصم وحدها من طلبه الجاي ✓' : 'انحفظ ✓'); onDone && onDone();
          } catch (e) { A.fail(e); btn.disabled = false }
        };
        const dl = A.$('#dl', box); if (dl) dl.onclick = async () => {
          if (!(await A.ask('تمسح «' + d.title + '»؟', 'ما انستعمل بعد، فيختفي من القائمة', 'امسحه', true))) return;
          try { await A.api.deleteCoupon(d.id); close(); A.toast('انمسح'); onDone && onDone() } catch (e) { A.fail(e) }
        };
      };
      paint();
    });
  };

  A.route('/a/coupons', async () => {
    if (!A.admEnsure('shops')) return;
    A.view('<div class="spin"></div>', 'admin');
    let list = [], shops = [];
    const load = async () => { try { [list, shops] = await Promise.all([A.api.adminCoupons(), A.api.adminShops().then(l => l.filter(s => s.status === 'active'))]) } catch (e) { A.fail(e) } draw() };
    const card = c => {
      const st = ST[state(c)], pct = c.uses_limit ? Math.min(100, Math.round(c.used / c.uses_limit * 100)) : 0;
      return '<div class="card" data-cp="' + c.id + '" style="padding:0;overflow:hidden;cursor:pointer;' + (state(c) === 'on' ? '' : 'opacity:.8') + '">' +
        '<div class="row" style="align-items:stretch">' +
        '<span style="flex:none;width:92px;background:' + (c.kind === 'free' ? '#1BB5B0' : '#0F2A44') + ';color:' + (c.kind === 'free' ? '#0F2A44' : '#fff') + ';display:flex;align-items:center;justify-content:center;text-align:center;padding:12px 6px;border-left:3px dashed #F4F1EA">' +
        '<b class="t" style="font-size:' + (c.kind === 'pct' ? 26 : 15) + 'px;line-height:1.2">' + (c.kind === 'pct' ? '<span class="num">' + c.value + '%</span>' : c.kind === 'amt' ? '<span class="num">' + fmt(c.value) + '</span><br><span class="tiny">د.ع</span>' : 'توصيل<br>مجاني') + '</b></span>' +
        '<span class="grow col" style="gap:5px;padding:12px 14px;min-width:0">' +
        '<span class="row between" style="gap:8px"><b style="min-width:0">' + esc(c.title) + '</b><span class="pill" style="height:24px;font-size:11px;flex:none;background:' + st[2] + ';color:' + st[1] + '">' + st[0] + '</span></span>' +
        '<span class="row" style="gap:6px;flex-wrap:wrap">' + (c.code ? '<b class="num" dir="ltr" style="padding:2px 10px;border-radius:8px;background:#F4F1EA;letter-spacing:1px;font-size:13px">' + esc(c.code) + '</b>' : '<span class="pill mint" style="height:24px;font-size:11px">يتطبّق وحده</span>') +
        (c.for_user ? '<span class="pill sand" style="height:24px;font-size:11px">' + I('gift', 12) + ' ' + esc(c.user_name || 'زبون') + '</span>' : '') + (c.first_only ? '<span class="pill sand" style="height:24px;font-size:11px">أول طلب</span>' : '') + (c.listed === false && !c.for_user ? '<span class="pill sand" style="height:24px;font-size:11px">مخفي</span>' : '') + '</span>' +
        '<span class="tiny muted">' + [scopeText(c, shops), c.min_order ? 'من ' + fmt(c.min_order) : '', payerText(c.shop_pct), c.ends_at ? 'لحد ' + A.dayLabel(c.ends_at) : ''].filter(Boolean).join(' · ') + '</span>' +
        '<span class="row between small" style="margin-top:2px"><span>استعمل <b class="num">' + c.used + '</b>' + (c.uses_limit ? ' من <span class="num">' + c.uses_limit + '</span>' : '') + '</span><span style="color:#0A7874">وفّر <b class="num">' + fmt(c.given || 0) + '</b></span></span>' +
        (c.uses_limit ? '<span style="height:6px;border-radius:4px;background:#ECE6DA;overflow:hidden"><span style="display:block;height:100%;width:' + pct + '%;background:' + (pct >= 100 ? '#C2410C' : '#1BB5B0') + '"></span></span>' : '') +
        '</span></div>' +
        '<div class="row between" style="padding:8px 14px;border-top:1px solid #ECE6DA;background:#FBF7F0"><span class="small muted">' + (c.on_shop ? 'منه على المحلات <span class="num">' + fmt(c.on_shop) + '</span>' : c.last_at ? 'آخر استعمال ' + A.dayLabel(c.last_at) : 'بعد ما انستعمل') + '</span>' +
        '<button class="sw' + (c.active ? ' on' : '') + '" data-on="' + c.id + '" aria-label="شغّال"><i></i></button></div></div>';
    };
    const draw = () => {
      const groups = [['on', 'شغّالة هسه'], ['soon', 'تبدي بعدين'], ['rest', 'موقوفة أو خلصت']];
      const of = g => list.filter(c => g === 'rest' ? ['off', 'ended', 'full'].includes(state(c)) : state(c) === g);
      const given = list.reduce((a, c) => a + (c.given || 0), 0), live = of('on').length;
      A.$('#app .page').innerHTML = A.admHead('كوبونات الخصم', '<p class="small muted" style="position:relative;margin:8px 0 0"><span class="num">' + live + '</span> شغّال · وفّرت للزبائن <span class="num">' + fmt(given) + '</span> د.ع</p>') +
        '<div class="pad"><button class="btn mt" id="nw">' + I('plus', 20, '#fff', 2.6) + 'كوبون جديد</button>' +
        (list.length ? groups.map(([g, t]) => of(g).length ? '<h2 class="t t3 mt2">' + t + ' <span class="num muted small">' + of(g).length + '</span></h2><div class="col mt" style="gap:12px">' + of(g).map(card).join('') + '</div>' : '').join('')
          : '<div class="empty">' + I('tag', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو كوبونات بعد</p><p class="small">سوّي كود خصم، أو توصيل مجاني من محل يتطبّق وحده</p></div>') + '</div>';
      const root = A.$('#app .page');
      A.$('#nw', root).onclick = () => A.couponSheet(null, shops, load);
      A.$$('[data-cp]', root).forEach(x => x.onclick = e => { if (e.target.closest('[data-on]')) return; A.couponSheet(list.find(c => c.id === x.dataset.cp), shops, load) });
      A.$$('[data-on]', root).forEach(b => b.onclick = async e => { e.stopPropagation(); const c = list.find(x => x.id === b.dataset.on); try { await A.api.couponActive(c.id, !c.active); c.active = !c.active; draw() } catch (err) { A.fail(err) } });
    };
    load();
  });
})();
