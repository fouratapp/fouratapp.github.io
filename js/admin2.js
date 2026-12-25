// فرات — الإدارة (2): لوحة السواق، تحويل الطلب، الزبائن، الدعم، المالية، البانرات، التقارير، الفريق
(function () {
  const A = App, S = A.S, esc = A.esc, fmt = A.fmt, money = A.money;
  const ensure = need => A.admEnsure(need), head = (t, x) => A.admHead(t, x);
  const ago = t => {
    if (!t) return '—';
    const m = Math.round((Date.now() - new Date(t).getTime()) / 6e4);
    if (m < 1) return 'هسه'; if (m < 60) return '<span class="num">' + m + '</span> د'; if (m < 24 * 60) return '<span class="num">' + Math.round(m / 60) + '</span> س';
    return A.dayLabel(t);
  };
  const phoneBtn = (ph, bg) => ph ? '<a class="icon-btn" href="tel:+' + esc(ph) + '" aria-label="اتصل" style="background:' + (bg || 'var(--mint)') + ';flex:none" onclick="event.stopPropagation()">' + I('phone', 18, '#0A7874') + '</a>' : '';
  const wa = (ph, txt) => 'https://wa.me/' + esc(ph) + (txt ? '?text=' + encodeURIComponent(txt) : '');
  const initial = (name, photo, size, bg) => '<span class="photo" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;' + (photo ? 'background-image:url(\'' + esc(photo) + '\')' : 'background:' + (bg || '#E3F6F4')) + '">' + (photo ? '' : '<b style="color:#0F2A44">' + esc((name || 'س').trim()[0] || 'س') + '</b>') + '</span>';
  const lvlE = l => (A.LEVELS[l] || A.LEVELS.bronze).e;
  const live = d => d.online && d.last_seen && Date.now() - new Date(d.last_seen).getTime() < 3 * 6e4;
  const group = d => d.status === 'pending' ? 'pending' : (d.status !== 'active' || d.blocked) ? 'stop' : d.trip ? 'busy' : live(d) ? 'free' : 'off';
  const TRIP = { accepted: 'رايح للمحل', ready: 'الطلب جاهز', picked: 'بالطريق للزبون' };

  // ═════════ لوحة السواق ═════════
  const PANELS = [
    ['busy', 'يوصّلون هسه', '#1BB5B0', '#0F2A44', 'scooter'],
    ['free', 'فاضين', '#0F2A44', '#fff', 'check'],
    ['off', 'مطفيين', '#F4F1EA', '#0F2A44', 'mute'],
    ['stop', 'موقوفين', '#FDEEE6', '#C2410C', 'lock']
  ];
  A.route('/a/drivers', async () => {
    if (!ensure('drivers')) return;
    A.view('<div class="spin"></div>', 'admin');
    let mode = 'board', q = '', showAllOff = false, map = null, board = [], docs = [];
    const draw = async () => {
      [board, docs] = await Promise.all([A.api.driverBoard(), A.api.adminDrivers().catch(() => [])]);
      paint();
    };
    const card = d => {
      const g = group(d);
      return '<div class="card" data-dv="' + d.id + '" style="padding:14px;cursor:pointer;box-shadow:none">' +
        '<div class="row" style="gap:12px">' + initial(d.name, d.photo_url, 48) +
        '<span class="grow" style="min-width:0"><b style="font-size:16px">' + esc(d.name) + ' <span style="font-size:16px">' + lvlE(d.level) + '</span></b><br><span class="tiny muted">' + I(d.vehicle === 'car' ? 'car' : 'moto', 14, '#7D8E9E') + ' ' + (d.vehicle === 'car' ? 'سيارة' : 'ماطور') + ' · <span class="num" dir="ltr">' + esc(A.showPhone(d.phone)) + '</span></span></span>' + phoneBtn(d.phone) + '</div>' +
        (d.trip ? '<div class="row mt" style="gap:8px;background:#E3F6F4;border-radius:14px;padding:8px 12px"><span class="pill tq" style="height:26px">' + (TRIP[d.trip.status] || '') + '</span><span class="small grow">طلب <span class="num">' + d.trip.number + '</span> · ' + esc(d.trip.shop || '') + ' ← ' + esc(d.trip.addr || 'الزبون') + '</span></div>' : '') +
        '<div class="row mt" style="gap:6px;flex-wrap:wrap">' +
        '<span class="pill sand">اليوم <span class="num">' + d.today + '</span> · <span class="num">' + fmt(d.today_fees) + '</span></span>' +
        (d.rating ? '<span class="pill sand">' + I('starf', 13, '#B8860B') + ' <span class="num">' + d.rating + '</span></span>' : '<span class="pill sand">بلا تقييم</span>') +
        (d.owes ? '<span class="pill orange">عليه <span class="num">' + fmt(d.owes) + '</span></span>' : '<span class="pill mint">مسدّد</span>') +
        (g === 'off' || g === 'stop' ? '<span class="pill sand">آخر ظهور ' + ago(d.last_seen) + '</span>' : '') +
        '</div></div>';
    };
    const paint = () => {
      const all = board.filter(d => d.status !== 'pending');
      const f = board.filter(d => !q || (d.name || '').includes(q) || (d.phone || '').includes(q.replace(/^0/, '')));
      const pend = board.filter(d => d.status === 'pending');
      const working = all.filter(d => group(d) === 'busy' || group(d) === 'free').length;
      const root = A.$('#app .page');
      root.innerHTML = head('السواق', '<div class="row mt" style="position:relative;gap:10px"><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">شغّالين هسه</span><b class="num">' + working + ' <span class="small muted">من ' + all.length + '</span></b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">توصيلات اليوم</span><b class="num">' + all.reduce((a, d) => a + d.today, 0) + '</b></div><div class="tile grow" style="background:rgba(255,255,255,.08)"><span class="small muted">عليهم</span><b class="num">' + fmt(all.reduce((a, d) => a + d.owes, 0)) + '</b></div></div>') +
        '<div class="scroll-x" style="margin-top:14px"><button class="chip' + (mode === 'board' ? ' on' : '') + '" data-m="board">' + I('grid', 16, mode === 'board' ? '#fff' : '#0F2A44') + ' اللوحة</button><button class="chip' + (mode === 'map' ? ' on' : '') + '" data-m="map">' + I('map', 16, mode === 'map' ? '#fff' : '#0F2A44') + ' وينهم هسه</button><a class="chip" href="#/a/shifts" style="text-decoration:none">' + I('clock', 16, '#0F2A44') + ' الشفتات</a><button class="chip" id="rf" style="margin-inline-start:auto" aria-label="تحديث">' + I('refresh', 16) + '</button></div>' +
        (mode === 'board' ? '<div class="pad"><label class="field mt">' + I('search', 20, '#7D8E9E') + '<input id="q" placeholder="دوّر بالاسم أو الرقم" value="' + esc(q) + '"></label>' +
          (pend.length ? '<div class="mt2" style="border-radius:26px;background:#FBF3D9;padding:14px"><div class="row between"><b class="t t3" style="color:#8A6A10">ينتظرون موافقتك</b><span class="pill" style="background:#C9A227;color:#0F2A44"><span class="num">' + pend.length + '</span></span></div><div class="col mt" style="gap:10px">' + pend.map(d => { const x = docs.find(y => y.id === d.id) || {}; return '<div class="card" style="box-shadow:none"><div class="row" style="gap:12px">' + initial(d.name, d.photo_url, 52) + '<span class="grow"><b>' + esc(d.name) + '</b><br><span class="small muted">' + (d.vehicle === 'car' ? 'سيارة' : 'ماطور') + ' · <span class="num" dir="ltr">' + esc(A.showPhone(d.phone)) + '</span> · ' + A.dayLabel(d.created_at) + '</span></span>' + phoneBtn(d.phone) + '</div>' +
            '<div class="row mt" style="gap:8px">' + [['id_card_url', 'الهوية'], ['residence_url', 'بطاقة السكن'], ['vehicle_url', 'المركبة']].map(([k, t]) => '<button class="btn ghost sm grow" data-doc="' + esc(x[k] || '') + '">' + I('doc', 16) + t + '</button>').join('') + '</div>' +
            '<div class="row mt" style="gap:8px"><button class="btn grow" data-act="' + d.id + '">استلمت التأمينات، فعّله</button><button class="btn ghost" style="width:auto" data-rjd="' + d.id + '">ارفض</button></div></div>' }).join('') + '</div></div>' : '') +
          PANELS.map(([k, t, bg, fg, ic]) => {
            let l = f.filter(d => group(d) === k);
            if (!l.length) return '';
            const more = k === 'off' && !showAllOff && !q && l.length > 4; if (more) l = l.slice(0, 4);
            const n = f.filter(d => group(d) === k).length;
            return '<div class="mt2" style="border-radius:26px;background:' + bg + ';padding:14px"><div class="row between" style="color:' + fg + '"><span class="row" style="gap:8px">' + I(ic, 20, fg) + '<b class="t t3" style="color:' + fg + '">' + t + '</b></span><span class="pill" style="background:rgba(255,255,255,.9);color:#0F2A44"><span class="num">' + n + '</span></span></div>' +
              '<div class="col mt" style="gap:10px">' + l.map(card).join('') + '</div>' + (more ? '<button class="btn ghost mt" id="more" style="background:#fff">عرض الكل (<span class="num">' + n + '</span>)</button>' : '') + '</div>';
          }).join('') + (f.length ? '' : '<div class="empty">' + (q ? 'ماكو سائق بهذا الاسم أو الرقم' : 'ماكو سواق بعد') + '</div>') + '</div>'
          : '<div class="pad"><div id="dmap" class="mt" style="height:62vh;border-radius:24px;overflow:hidden;background:#E3F6F4"></div><div class="row mt" style="gap:8px;flex-wrap:wrap">' + PANELS.slice(0, 3).map(([k, t, bg]) => '<span class="pill sand"><span style="width:12px;height:12px;border-radius:50%;background:' + bg + ';border:2px solid #0F2A44;display:inline-block"></span> ' + t + '</span>').join('') + '</div><p class="tiny muted">آخر مكان وصل من تطبيق السائق</p></div>');
      A.$$('[data-m]', root).forEach(b => b.onclick = () => { mode = b.dataset.m; paint() });
      A.$('#rf', root).onclick = () => draw().catch(A.fail);
      const qi = A.$('#q', root); if (qi) qi.oninput = () => { q = qi.value.trim(); const pos = qi.selectionStart; paint(); const n = A.$('#q'); n.focus(); try { n.setSelectionRange(pos, pos) } catch (e) { } };
      const mo = A.$('#more', root); if (mo) mo.onclick = () => { showAllOff = true; paint() };
      A.$$('[data-dv]', root).forEach(c => c.onclick = () => driverSheet(board.find(d => d.id === c.dataset.dv), () => draw().catch(() => { })));
      A.$$('[data-doc]', root).forEach(b => b.onclick = async () => { if (!b.dataset.doc) return A.toast('ماكو صورة', true); try { const u = await A.api.signed(b.dataset.doc); A.sheet('<img src="' + esc(u) + '" alt="" style="width:100%;border-radius:16px">') } catch (e) { A.fail(e) } });
      A.$$('[data-act]', root).forEach(b => b.onclick = async () => { if (!(await A.ask('تفعّله؟', 'تأكد استلمت التأمينات', 'إي، فعّله'))) return; try { await A.api.setDriver(b.dataset.act, 'active', true); A.toast('تفعّل السائق'); draw() } catch (e) { A.fail(e) } });
      A.$$('[data-rjd]', root).forEach(b => b.onclick = async () => { if (!(await A.ask('ترفضه؟', '', 'ارفض', true))) return; try { await A.api.setDriver(b.dataset.rjd, 'rejected'); draw() } catch (e) { A.fail(e) } });
      if (mode === 'map') drawMap(all);
    };
    const drawMap = async all => {
      const el = A.$('#dmap'); if (!el) return;
      const c = S.settings.city_center || {};
      try {
        map = await A.makeMap(el, c.lat || 34.3684, c.lng || 41.9829, 14);
        const L = window.L, pts = [];
        all.filter(d => d.last_lat && d.status === 'active').forEach(d => {
          const g = group(d), p = PANELS.find(x => x[0] === g) || PANELS[2];
          const ic = L.divIcon({ className: '', iconSize: [40, 40], iconAnchor: [20, 20], html: '<div style="width:40px;height:40px;border-radius:50%;background:' + p[2] + ';border:3px solid #0F2A44;display:flex;align-items:center;justify-content:center;font-weight:800;color:' + p[3] + ';font-family:inherit">' + esc((d.name || 'س')[0]) + '</div>' });
          L.marker([d.last_lat, d.last_lng], { icon: ic }).addTo(map).bindPopup('<b>' + esc(d.name) + '</b><br>' + p[1] + (d.trip ? '<br>طلب ' + d.trip.number + ' · ' + esc(d.trip.shop || '') : '') + '<br>آخر ظهور ' + ago(d.last_seen).replace(/<[^>]+>/g, ''));
          pts.push([d.last_lat, d.last_lng]);
        });
        if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 16 });
      } catch (e) { el.innerHTML = '<p class="small muted" style="text-align:center;padding-top:30%">' + esc(A.errMsg(e)) + '</p>' }
    };
    await draw();
    const t = setInterval(() => { if (mode === 'board' && !q) draw().catch(() => { }) }, 30000);
    A.onLeave(() => clearInterval(t));
  });

  function driverSheet(d, onChange) {
    if (!d) return;
    const g = group(d);
    A.sheet('<div class="row" style="gap:12px">' + initial(d.name, d.photo_url, 60) + '<span class="grow"><h2 class="t t2" style="margin:0">' + esc(d.name) + '</h2><span class="small muted">' + (d.vehicle === 'car' ? 'سيارة' : 'ماطور') + ' · <span class="num" dir="ltr">' + esc(A.showPhone(d.phone)) + '</span></span></span></div>' +
      '<div id="ks" class="row mt" style="gap:6px;flex-wrap:wrap">' + A.levelPill(d.level) + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px" class="mt">' + [[d.today, 'اليوم'], [d.total, 'كل توصيلاته'], [fmt(d.owes), 'عليه']].map(([v, t]) => '<div class="tile" style="background:#F4F1EA;text-align:center"><b class="num" style="font-size:22px">' + v + '</b><span class="tiny muted">' + t + '</span></div>').join('') + '</div>' +
      (d.trip ? '<div class="card flat mt"><b>' + (TRIP[d.trip.status] || '') + '</b><br><span class="small">طلب <span class="num">' + d.trip.number + '</span> · ' + esc(d.trip.shop || '') + ' ← ' + esc(d.trip.addr || '') + '</span></div>' : '') +
      '<div class="row mt" style="gap:8px">' + (d.phone ? '<a class="btn ghost grow" href="tel:+' + esc(d.phone) + '">' + I('phone', 18) + 'اتصل</a><a class="btn ghost grow" target="_blank" rel="noopener" href="' + wa(d.phone) + '">' + I('chat', 18) + 'واتساب</a>' : '') + '</div>' +
      (d.last_lat ? '<a class="btn ghost mt" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + d.last_lat + ',' + d.last_lng + '">' + I('map', 18) + 'آخر مكانه · ' + ago(d.last_seen) + '</a>' : '') +
      '<div class="col mt">' + (g === 'stop' ? (d.status !== 'active' ? '<button class="btn" data-s="active">فعّله</button>' : '') : '<button class="btn red" data-s="suspended">أوقفه</button>') + '</div>', (el, close) => {
        A.api.driverStats(d.id).then(k => { const b = A.$('#ks', el); if (b) b.innerHTML = A.levelPill(k.level) + '<span class="pill sand">' + I('starf', 13, '#B8860B') + ' <span class="num">' + (k.ratings ? k.rating : '—') + '</span> من <span class="num">' + k.ratings + '</span></span><span class="pill sand"><span class="num">' + k.deliveries30 + '</span> توصيلة بالشهر</span><span class="pill sand">كمّل <span class="num">' + k.completion + '%</span></span>' }).catch(() => { });
        const b = A.$('[data-s]', el); if (b) b.onclick = async () => {
          const to = b.dataset.s;
          if (to === 'suspended' && !(await A.ask('توقف ' + d.name + '؟', 'ما توصله طلبات لحد ما تفعّله', 'أوقفه', true))) return;
          try { await A.api.setDriver(d.id, to); A.toast(to === 'active' ? 'تفعّل' : 'توقّف'); close(); onChange && onChange() } catch (e) { A.fail(e) }
        };
      });
  }

  // ═════════ تحويل طلب لسائق ═════════
  A.assignSheet = async function (o, onDone) {
    let board;
    try { board = await A.api.driverBoard() } catch (e) { return A.fail(e) }
    const act = board.filter(d => d.status === 'active' && !d.blocked);
    const rank = d => d.id === o.driver_id ? 3 : d.trip ? 2 : live(d) ? 0 : 1;
    act.sort((a, b) => rank(a) - rank(b) || a.today - b.today);
    A.sheet('<h2 class="t t2">مين ياخذ طلب <span class="num">' + o.number + '</span>؟</h2><p class="small muted">' + esc(o.shops && o.shops.name || '') + (o.driver_id ? ' · هسه عند <b>' + esc((board.find(d => d.id === o.driver_id) || {}).name || '') + '</b>' : '') + '</p>' +
      '<p class="tiny muted">الفاضين فوك. اللي عنده مشوار ما ينختار</p><div class="col mt" style="gap:8px;max-height:52vh;overflow:auto">' +
      (act.length ? act.map(d => {
        const busy = d.trip && d.id !== o.driver_id, cur = d.id === o.driver_id, on = live(d);
        return '<button class="card row" data-pk="' + d.id + '"' + (busy || cur ? ' disabled' : '') + ' style="border:0;text-align:right;gap:12px;box-shadow:inset 0 0 0 1.5px var(--line);' + (busy || cur ? 'opacity:.45' : '') + '">' + initial(d.name, d.photo_url, 44) +
          '<span class="grow"><b>' + esc(d.name) + ' ' + lvlE(d.level) + '</b><br><span class="tiny muted">' + (cur ? 'عنده هذا الطلب' : busy ? 'عنده مشوار هسه' : on ? '<span style="color:#0A7874">● فاضي</span>' : '○ تطبيقه مطفي') + ' · وصّل اليوم <span class="num">' + d.today + '</span></span></span>' + (busy || cur ? '' : I('chev', 18, '#9FB3C4', 2.4)) + '</button>';
      }).join('') : '<p class="small muted">ماكو سواق مفعّلين</p>') + '</div>', (el, close) => {
        A.$$('[data-pk]:not([disabled])', el).forEach(b => b.onclick = async () => {
          const d = board.find(x => x.id === b.dataset.pk);
          const warn = live(d) ? 'يوصله الطلب مباشرة' : 'تطبيقه مطفي هسه — اتصل بيه وتأكد';
          close();
          if (!(await A.ask((o.driver_id ? 'تنقل الطلب لـ ' : 'تعطي الطلب لـ ') + d.name + '؟', warn, o.driver_id ? 'إي، انقله' : 'إي، أعطيه'))) return;
          try { await A.api.assignDriver(o.id, d.id); A.toast('صار عند ' + d.name + ' ✓'); onDone && onDone() } catch (e) { A.fail(e) }
        });
      });
  };

  // ═════════ الزبائن (داخل «الناس») ═════════
  let custList = [];
  A.customersBody = async function (root, q, redraw) {
    const l = custList = await A.api.adminCustomers(q);
    const tag = c => c.is_admin ? '<span class="pill navy">المؤسس</span>' : c.staff ? '<span class="pill navy">فريق</span>' : c.has_shop ? '<span class="pill mint">صاحب محل</span>' : c.is_driver ? '<span class="pill mint">سائق</span>' : '';
    return '<label class="field mt">' + I('search', 20, '#7D8E9E') + '<input id="cq" placeholder="دوّر بالاسم أو الرقم" value="' + esc(q || '') + '"></label>' +
      '<div class="row mt" style="gap:8px"><span class="pill sand"><span class="num">' + l.length + '</span> حساب</span><span class="pill sand"><span class="num">' + l.filter(c => c.orders > 0).length + '</span> طلبوا</span>' + (l.some(c => c.blocked) ? '<span class="pill orange"><span class="num">' + l.filter(c => c.blocked).length + '</span> موقوف</span>' : '') + '</div>' +
      '<div class="card mt" style="padding:4px 16px">' + (l.length ? l.map(c => '<button type="button" class="row" data-cu="' + c.id + '" style="width:100%;border:0;background:none;text-align:right;color:inherit;padding:12px 0;border-bottom:1px solid #ECE6DA;gap:12px' + (c.blocked ? ';opacity:.55' : '') + '">' + initial(c.name, null, 44) +
        '<span class="grow" style="min-width:0"><b>' + esc(c.name || 'بلا اسم') + '</b> ' + tag(c) + (c.blocked ? ' <span class="pill orange">موقوف</span>' : '') + '<br><span class="tiny muted"><span class="num" dir="ltr">' + esc(A.showPhone(c.phone)) + '</span> · ' + (c.orders ? '<span class="num">' + c.orders + '</span> طلب · آخر واحد ' + A.dayLabel(c.last_order) : 'ما طلب بعد') + '</span></span>' +
        (c.spent ? '<b class="num small" style="white-space:nowrap">' + fmt(c.spent) + '</b>' : '') + '</button>').join('') : '<p class="small muted">ماكو أحد بهذا الاسم أو الرقم</p>') + '</div>';
  };
  A.bindCustomers = function (root, redraw) {
    const qi = A.$('#cq', root); let t = null;
    if (qi) qi.oninput = () => { clearTimeout(t); t = setTimeout(() => redraw(qi.value.trim(), true), 400) };
    const l = custList;
    A.$$('[data-cu]', root).forEach(b => b.onclick = () => customerSheet(l.find(c => c.id === b.dataset.cu), () => redraw(qi ? qi.value.trim() : '')));
  };
  async function customerSheet(c, onChange) {
    if (!c) return;
    A.sheet('<div class="row" style="gap:12px">' + initial(c.name, null, 60) + '<span class="grow"><h2 class="t t2" style="margin:0">' + esc(c.name || 'بلا اسم') + '</h2><span class="small muted"><span class="num" dir="ltr">' + esc(A.showPhone(c.phone)) + '</span> · من ' + A.dayLabel(c.created_at) + '</span></span></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px" class="mt">' + [[c.orders, 'طلب'], [c.delivered, 'وصله'], [fmt(c.spent), 'صرف']].map(([v, t]) => '<div class="tile" style="background:#F4F1EA;text-align:center"><b class="num" style="font-size:22px">' + v + '</b><span class="tiny muted">' + t + '</span></div>').join('') + '</div>' +
      '<div class="row mt" style="gap:8px"><a class="btn ghost grow" href="tel:+' + esc(c.phone) + '">' + I('phone', 18) + 'اتصل</a><a class="btn ghost grow" target="_blank" rel="noopener" href="' + wa(c.phone) + '">' + I('chat', 18) + 'واتساب</a></div>' +
      (A.can('orders') ? '<button class="btn ghost mt" id="msg">' + I('chat', 18) + 'رسالة من الدعم</button>' : '') +
      (A.can('shops') && !c.blocked ? '<button class="btn ghost mt" id="gift">' + I('gift', 20) + ' كوبون هدية (تعويض)</button>' : '') +
      '<p class="lbl mt">آخر طلباته</p><div id="co" class="card flat" style="padding:4px 14px"><div class="spin"></div></div>' +
      (A.isOwner() && !c.is_admin && window.FOURAT.NO_OTP ? '<button class="btn ghost mt" id="rp">' + I('lock', 18) + 'صفّر كلمة المرور</button>' : '') +
      (c.is_admin || (c.staff && !A.isOwner()) ? '' : '<button class="btn ' + (c.blocked ? '' : 'red') + ' mt" id="bl">' + (c.blocked ? 'رجّع الحساب' : 'أوقف الحساب') + '</button>'), (el, close) => {
        const rp = A.$('#rp', el); if (rp) rp.onclick = async () => {
          close();
          if (!(await A.ask('تصفّر كلمة مرور ' + (c.name || '') + '؟', 'من يدخل برقمه يختار كلمة جديدة. سوّيها بس إذا هو طلب منك.', 'صفّرها'))) return;
          try { await A.api.resetPassword(c.id); A.toast('انصفّرت — خلّيه يدخل برقمه ويختار كلمة جديدة') } catch (e) { A.fail(e) }
        };
        A.api.customerOrders(c.id).then(os => { A.$('#co', el).innerHTML = os.length ? os.map(o => '<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="small"><b>' + esc(o.shops && o.shops.name || '') + '</b> · <span class="num">' + o.number + '</span><br><span class="tiny muted">' + A.dayLabel(o.created_at) + ' ' + A.hm(o.created_at) + ' · ' + (A.STATUS[o.status] || '') + '</span></span><b class="num small">' + fmt(o.total) + '</b></div>').join('') : '<p class="small muted">ما طلب بعد</p>' }).catch(() => { A.$('#co', el).innerHTML = '' });
        const gf = A.$('#gift', el); if (gf) gf.onclick = async () => { close(); let shops = []; try { shops = (await A.api.adminShops()).filter(s => s.status === 'active') } catch (e) { } A.couponSheet({ for_user: c.id, user_name: c.name, title: 'هدية من فرات', kind: 'amt', value: 2000, listed: false, code: null }, shops) };
        const m = A.$('#msg', el); if (m) m.onclick = () => { close(); A.supportChat({ staff: true, uid: c.id, title: c.name || 'زبون', sub: A.showPhone(c.phone), phone: c.phone }) };
        const b = A.$('#bl', el); if (b) b.onclick = async () => {
          if (!c.blocked && !(await A.ask('توقف حساب ' + (c.name || '') + '؟', 'ما يگدر يطلب ولا يدخل للتطبيق', 'أوقفه', true))) return;
          try { await A.api.setBlocked(c.id, !c.blocked); A.toast(c.blocked ? 'رجع الحساب' : 'توقّف الحساب'); close(); onChange && onChange() } catch (e) { A.fail(e) }
        };
      });
  }

  // ═════════ الدعم ═════════
  A.route('/a/support', async () => {
    if (!ensure('orders')) return;
    A.view('<div class="spin"></div>', 'admin');
    let tab = 'all';
    const draw = async () => {
      const l = await A.api.supportAll();
      const th = {};
      l.forEach(m => { const t = th[m.user_id] = th[m.user_id] || { uid: m.user_id, name: m.profiles && m.profiles.name, phone: m.profiles && m.profiles.phone, role: m.role, last: m, unread: 0, n: 0 }; t.n++; if (!m.from_staff && !m.read_at) t.unread++ });
      let list = Object.values(th).sort((a, b) => (b.unread > 0) - (a.unread > 0) || String(b.last.created_at).localeCompare(String(a.last.created_at)));
      if (tab !== 'all') list = list.filter(t => t.role === tab);
      S.supUnread = Object.values(th).filter(t => t.unread).length;
      const cnt = r => Object.values(th).filter(t => r === 'all' || t.role === r).length;
      A.$('#app .page').innerHTML = head('الدعم', '<p class="small muted" style="position:relative;margin:8px 0 0">رسايل المحلات والسواق والزبائن · <span class="num">' + S.supUnread + '</span> تنتظر ردّك</p>') +
        '<div class="scroll-x" style="padding-top:14px">' + [['all', 'الكل'], ['shop', 'المحلات'], ['driver', 'السواق'], ['customer', 'الزبائن']].map(([k, t]) => '<button class="chip' + (tab === k ? ' on' : '') + '" data-t="' + k + '">' + t + ' <span class="num">' + cnt(k) + '</span></button>').join('') + '</div>' +
        '<div class="pad col" style="gap:10px;margin-top:12px">' + (list.length ? list.map(t => '<button class="card row" data-th="' + t.uid + '" style="border:0;text-align:right;gap:12px;' + (t.unread ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : '') + '">' + initial(t.name, null, 48, t.role === 'shop' ? '#F6EEDF' : t.role === 'driver' ? '#E3F6F4' : '#F4F1EA') +
          '<span class="grow" style="min-width:0"><span class="row between"><b>' + esc(t.name || 'بلا اسم') + ' <span class="pill sand" style="height:22px;font-size:11px">' + (A.SUP_ROLE[t.role] || '') + '</span></b><span class="tiny muted">' + ago(t.last.created_at) + '</span></span>' +
          '<span class="small muted" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (t.last.from_staff ? 'انت: ' : '') + esc(t.last.body) + '</span></span>' +
          (t.unread ? '<span class="pill tq" style="min-width:28px;justify-content:center"><span class="num">' + t.unread + '</span></span>' : '') + '</button>').join('')
          : '<div class="empty">' + I('chat', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو رسايل</p><p class="small">المحلات والسواق والزبائن يراسلوك من «احجي ويّانا»</p></div>') + '</div>';
      A.$$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw() });
      A.$$('[data-th]').forEach(b => b.onclick = () => { const t = th[b.dataset.th]; A.supportChat({ staff: true, uid: t.uid, title: t.name || 'بلا اسم', sub: (A.SUP_ROLE[t.role] || '') + ' · <span class="num" dir="ltr">' + esc(A.showPhone(t.phone)) + '</span>', phone: t.phone, onClose: () => draw().catch(() => { }) }) });
    };
    await draw();
    const un = A.api.watch('support_msgs', null, () => draw().catch(() => { }));
    A.onLeave(un);
  });

  // ═════════ المالية ═════════
  A.route('/a/money', async () => {
    if (!ensure('money')) return;
    A.view('<div class="spin"></div>', 'admin');
    let tab = 'due';
    const draw = async () => {
      const [d, pays] = await Promise.all([A.api.adminDues(), A.api.payments()]);
      const days = Number(S.settings.pay_days) || 7;
      const late = x => x.oldest && (Date.now() - new Date(x.oldest).getTime()) / 864e5 > days;
      const dueSum = d.shops.reduce((a, x) => a + x.amount, 0) + d.drivers.reduce((a, x) => a + x.amount, 0);
      const lateN = d.shops.filter(late).length + d.drivers.filter(late).length;
      const em = d.earned_month, pm = d.paid_month;
      const row = (x, kind) => '<div class="row" style="padding:12px 0;border-bottom:1px solid #ECE6DA;gap:10px">' +
        '<span class="grow" style="min-width:0"><b>' + esc(x.name || '') + '</b>' + (late(x) ? ' <span class="pill orange" style="height:22px;font-size:11px">متأخر</span>' : '') + '<br><span class="tiny muted"><span class="num">' + x.n + '</span> طلب · من ' + A.dayLabel(x.oldest) + '</span></span>' +
        (x.amount < 0 ? '<b style="white-space:nowrap;color:#0A7874"><span class="tiny">إله </span><span class="num">' + fmt(-x.amount) + '</span></b>' : '<b class="num" style="white-space:nowrap;' + (late(x) ? 'color:#C2410C' : '') + '">' + fmt(x.amount) + '</b>') +
        (x.phone && x.amount > 0 ? '<a class="icon-btn" target="_blank" rel="noopener" aria-label="ذكّره بالواتساب" href="' + wa(x.phone, 'هلا ' + (x.name || '') + '، عليك لفرات ' + fmt(x.amount) + ' دينار (' + (kind === 'shop' ? 'عمولة ' : 'رسوم خدمة ') + x.n + ' طلب). نرجو التسديد. شكراً') + '" style="background:#E3F6F4;flex:none">' + I('bell', 18, '#0A7874') + '</a>' : '') +
        '<button class="btn sm" data-pay="' + kind + ':' + x.id + '">' + (x.amount < 0 ? 'دفعتله' : 'سدّد') + '</button></div>';
      A.$('#app .page').innerHTML = head('الفلوس', '<div style="position:relative;margin-top:16px"><span class="small muted">ربح فرات هذا الشهر</span><p class="t" style="font-size:40px;margin:2px 0 0">' + money(em.commission + em.service + (em.errand_service || 0) - (em.discount_app || 0)) + '</p>' + (em.discount_app ? '<p class="small" style="margin:0;color:#F2D9A6">بعد خصومات الكوبونات −<span class="num">' + fmt(em.discount_app) + '</span></p>' : '') + '<p class="small muted" style="margin:0">من <span class="num">' + em.orders + '</span> طلب · وصلك منه <span class="num">' + fmt(pm.commission + pm.service) + '</span></p></div>') +
        '<div class="pad"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px" class="mt">' +
        '<div class="tile" style="background:#1BB5B0"><span class="small">عمولة المحلات</span><b class="num">' + fmt(em.commission) + '</b><span class="tiny">وصلك <span class="num">' + fmt(pm.commission) + '</span></span></div>' +
        '<div class="tile" style="background:#0F2A44;color:#fff"><span class="small" style="color:#B9CCDB">رسوم الخدمة</span><b class="num">' + fmt(em.service) + '</b><span class="tiny" style="color:#B9CCDB">وصلك <span class="num">' + fmt(pm.service) + '</span></span></div></div>' +
        '<div class="card mt row" style="' + (lateN ? 'box-shadow:inset 0 0 0 2px #C2410C33,var(--shadow)' : '') + '"><span class="grow"><b>لازم يجيك</b><br><span class="small muted">' + (lateN ? '<span style="color:#C2410C"><span class="num">' + lateN + '</span> متأخرين أكثر من <span class="num">' + days + '</span> أيام</span>' : 'من المحلات والسواق') + '</span></span><b class="t t2">' + money(dueSum) + '</b></div>' +
        '<div class="row mt2" style="gap:8px"><button class="chip' + (tab === 'due' ? ' on' : '') + '" data-t="due">عليهم</button><button class="chip' + (tab === 'pays' ? ' on' : '') + '" data-t="pays">الوصولات <span class="num">' + pays.length + '</span></button></div>' +
        (tab === 'due' ? '<h2 class="t t3 mt2">المحلات (عمولة)</h2><div class="card mt" style="padding:2px 16px">' + (d.shops.map(x => row(x, 'shop')).join('') || '<p class="small muted">كل المحلات مسدّدة ✓</p>') + '</div>' +
          '<h2 class="t t3 mt2">السواق (رسوم الخدمة)</h2><div class="card mt" style="padding:2px 16px">' + (d.drivers.map(x => row(x, 'driver')).join('') || '<p class="small muted">كل السواق مسدّدين ✓</p>') + '</div>' +
          '<p class="tiny muted mt">«متأخر» = أقدم طلب ما تسدّد صارله أكثر من <span class="num">' + days + '</span> ' + (days > 10 ? 'يوم' : 'أيام') + ' · ' + I('bell', 14) + ' يفتح الواتساب برسالة تذكير</p>'
          : '<div class="card mt" style="padding:2px 16px">' + (pays.length ? pays.map(p => '<button type="button" class="row" data-rc="' + p.id + '" style="width:100%;border:0;background:none;text-align:right;color:inherit;padding:12px 0;border-bottom:1px solid #ECE6DA;gap:10px"><span class="pill sand" style="min-width:52px;justify-content:center">#<span class="num">' + p.no + '</span></span><span class="grow"><b>' + esc(p.party_name || '') + '</b><br><span class="tiny muted">' + (p.kind === 'commission' ? 'عمولة' : 'رسوم خدمة') + ' · <span class="num">' + p.orders_n + '</span> طلب · ' + A.dayLabel(p.created_at) + ' ' + A.hm(p.created_at) + '</span></span><b class="num">' + fmt(p.amount) + '</b></button>').join('') : '<p class="small muted">ماكو وصولات بعد</p>') + '</div>') + '</div>';
      A.$$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw() });
      A.$$('[data-pay]').forEach(b => b.onclick = async () => {
        const [kind, id] = b.dataset.pay.split(':'), x = (kind === 'shop' ? d.shops : d.drivers).find(y => y.id === id);
        if (!(await A.ask(x.amount < 0 ? 'دفعت لـ' + (x.name || '') + ' ' + fmt(-x.amount) + ' دينار؟' : (x.name || '') + ' سدّد ' + fmt(x.amount) + ' دينار؟', x.amount < 0 ? 'خصومات الكوبونات اللي تتحملها فرات · كل ' + x.n + ' طلب تصير مسدّدة' : 'كل ' + x.n + ' طلب تصير مسدّدة وينطلع وصل', x.amount < 0 ? 'إي، دفعتله' : 'إي، سدّد'))) return;
        try { await (kind === 'shop' ? A.api.settleShop(id) : A.api.settleDriver(id)); const p = (await A.api.payments())[0]; A.toast('انسدّد ✓'); await draw(); if (p) receipt(p) } catch (e) { A.fail(e) }
      });
      A.$$('[data-rc]').forEach(b => b.onclick = () => receipt(pays.find(p => p.id === b.dataset.rc)));
    };
    await draw();
  });
  function receipt(p) {
    if (!p) return;
    const line = (k, v) => '<div class="row between" style="padding:8px 0;border-bottom:1px dashed #D8D0BF"><span class="small muted">' + k + '</span><b>' + v + '</b></div>';
    A.sheet('<div style="background:#fff;border-radius:22px;box-shadow:inset 0 0 0 1.5px var(--line);padding:18px;text-align:center"><div style="display:flex;justify-content:center">' + LOGO(54, '#1BB5B0', '#0F2A44', '#1BB5B0') + '</div><p class="t t3" style="margin:6px 0 0">وصل تسديد</p><p class="small muted" style="margin:0">رقم <span class="num">' + p.no + '</span></p>' +
      '<p class="t num" style="font-size:40px;margin:12px 0 4px">' + fmt(p.amount) + '</p><p class="small muted" style="margin:0 0 10px">دينار عراقي</p><div style="text-align:right">' +
      line(p.party === 'shop' ? 'المحل' : 'السائق', esc(p.party_name || '')) + line('عن', (p.kind === 'commission' ? 'عمولة فرات' : 'رسوم الخدمة') + ' · <span class="num">' + p.orders_n + '</span> طلب') +
      line('التاريخ', A.dayLabel(p.created_at) + ' ' + A.hm(p.created_at)) + line('استلمه', esc(p.by_name || '')) + '</div></div>' +
      '<p class="tiny muted" style="text-align:center">صوّر الشاشة ودزها لصاحبها</p>');
  }

  // ═════════ البانرات ═════════
  const LINK_T = { none: 'بدون رابط', shop: 'محل', type: 'قسم', url: 'رابط' };
  A.route('/a/banners', async () => {
    if (!ensure('shops')) return;
    A.view('<div class="spin"></div>', 'admin');
    const draw = async () => {
      const [bs, shops] = await Promise.all([A.api.banners(), A.api.adminShops()]);
      const root = A.$('#app .page');
      root.innerHTML = head('البانرات', '<p class="small muted" style="position:relative;margin:8px 0 0">صور كبيرة بأول الرئيسية للزبائن، تتقلّب وحدها</p>') +
        '<div class="pad"><button class="btn mt" id="nb">' + I('plus', 18, '#fff', 2.6) + 'بانر جديد</button>' +
        (bs.length ? bs.map(b => '<div class="card mt" style="padding:0;overflow:hidden;' + (b.visible ? '' : 'opacity:.55') + '"><div style="aspect-ratio:2/1;background:#0F2A44 url(\'' + esc(b.image_url) + '\') center/cover;position:relative">' +
          (b.title ? '<div style="position:absolute;inset:auto 0 0 0;padding:14px 16px;background:linear-gradient(transparent,rgba(15,42,68,.85));color:#fff"><b class="t t3">' + esc(b.title) + '</b>' + (b.sub ? '<br><span class="small">' + esc(b.sub) + '</span>' : '') + '</div>' : '') + '</div>' +
          '<div class="row" style="padding:12px 16px;gap:8px"><span class="pill ' + (b.visible ? 'tq' : 'sand') + '">' + (b.visible ? 'ظاهر' : 'مخفي') + '</span><span class="pill sand">' + LINK_T[b.link_type] + (b.link_type === 'shop' ? ': ' + esc((shops.find(s => s.id === b.link) || {}).name || '') : b.link_type === 'type' ? ': ' + esc(A.TYPES[b.link] || '') : '') + '</span><span class="pill sand">ترتيب <span class="num">' + b.sort + '</span></span><button class="icon-btn" data-eb="' + b.id + '" style="margin-inline-start:auto">' + I('edit', 18, '#0A7874') + '</button></div></div>').join('')
          : '<div class="empty">' + I('grid', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو بانرات</p><p class="small">لحد ما تضيف، الرئيسية تطلع البانر الكحلي العادي</p></div>') + '</div>';
      const edit = b => bannerSheet(b, shops, () => draw().catch(() => { }));
      A.$('#nb', root).onclick = () => edit(null);
      A.$$('[data-eb]', root).forEach(x => x.onclick = () => edit(bs.find(b => b.id === x.dataset.eb)));
    };
    await draw();
  });
  function bannerSheet(b, shops, onDone) {
    const d = Object.assign({ image_url: '', title: '', sub: '', link_type: 'none', link: '', sort: 0, visible: true }, b || {});
    const act = shops.filter(s => s.status === 'active');
    A.sheet('<h2 class="t t2">' + (b ? 'عدّل البانر' : 'بانر جديد') + '</h2>' +
      '<button type="button" id="im" style="display:block;width:100%;aspect-ratio:2/1;border:0;border-radius:22px;margin-top:10px;background:#E3F6F4 ' + (d.image_url ? 'url(\'' + esc(d.image_url) + '\') center/cover' : '') + ';box-shadow:inset 0 0 0 2px #1BB5B0">' + (d.image_url ? '' : I('cam', 30, '#0A7874') + '<br><b style="color:#0A7874">اختار صورة</b><br><span class="tiny muted">عريضة، مثل 1200×600</span>') + '</button>' +
      '<div class="col mt"><label class="field"><input id="tt" maxlength="40" placeholder="العنوان (اختياري): خصم 20%" value="' + esc(d.title || '') + '"></label><label class="field"><input id="sb" maxlength="60" placeholder="سطر صغير (اختياري)" value="' + esc(d.sub || '') + '"></label>' +
      '<p class="lbl" style="margin:4px 0 0">لما الزبون يضغط عليه، يفتح:</p><div class="row" style="gap:6px;flex-wrap:wrap">' + Object.entries(LINK_T).map(([k, t]) => '<button type="button" class="chip' + (d.link_type === k ? ' on' : '') + '" data-lt="' + k + '">' + t + '</button>').join('') + '</div><div id="lk"></div>' +
      '<label class="row between"><span>الترتيب <span class="tiny muted">(أصغر رقم أول)</span></span><span class="field" style="height:44px;width:90px"><input id="so" type="number" inputmode="numeric" value="' + (d.sort || 0) + '" style="text-align:center"></span></label>' +
      '<label class="row between"><b>يطلع للزبائن</b><button type="button" class="sw' + (d.visible ? ' on' : '') + '" id="vs" aria-pressed="' + d.visible + '"><i></i></button></label>' +
      '<button class="btn" id="sv">احفظ</button>' + (b ? '<button class="btn red" id="dl">امسح البانر</button>' : '') + '</div>', (el, close) => {
        const lk = () => {
          const box = A.$('#lk', el);
          box.innerHTML = d.link_type === 'shop' ? '<label class="field"><select id="ls">' + act.map(s => '<option value="' + s.id + '"' + (s.id === d.link ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label>'
            : d.link_type === 'type' ? '<label class="field"><select id="ls">' + Object.entries(A.TYPES).map(([k, t]) => '<option value="' + k + '"' + (k === d.link ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
              : d.link_type === 'url' ? '<label class="field"><input id="ls" dir="ltr" placeholder="https://…" value="' + esc(d.link || '') + '"></label>' : '';
        };
        lk();
        A.$$('[data-lt]', el).forEach(x => x.onclick = () => { d.link_type = x.dataset.lt; d.link = ''; A.$$('[data-lt]', el).forEach(y => y.classList.toggle('on', y === x)); lk() });
        A.$('#vs', el).onclick = e => { d.visible = !d.visible; e.currentTarget.classList.toggle('on', d.visible) };
        A.$('#im', el).onclick = async () => { try { const u = await A.uploadPhoto('pics', { max: 1400, q: 0.85 }); if (u) { d.image_url = u; const x = A.$('#im', el); x.style.background = '#E3F6F4 url(\'' + u + '\') center/cover'; x.innerHTML = '' } } catch (e) { A.fail(e) } };
        A.$('#sv', el).onclick = async () => {
          if (!d.image_url) return A.toast('اختار صورة أول', true);
          const ls = A.$('#ls', el), link = ls ? ls.value.trim() : null;
          if (d.link_type === 'url' && !/^https:\/\//.test(link || '')) return A.toast('الرابط لازم يبدي بـ https://', true);
          try {
            await A.api.saveBanner({ id: d.id, image_url: d.image_url, title: A.$('#tt', el).value.trim() || null, sub: A.$('#sb', el).value.trim() || null, link_type: d.link_type, link: d.link_type === 'none' ? null : link, sort: Number(A.$('#so', el).value) || 0, visible: d.visible });
            close(); A.toast('انحفظ ✓'); onDone && onDone();
          } catch (e) { A.fail(e) }
        };
        const dl = A.$('#dl', el); if (dl) dl.onclick = async () => { close(); if (!(await A.ask('تمسح البانر؟', '', 'امسح', true))) return; try { await A.api.deleteBanner(d.id); onDone && onDone() } catch (e) { A.fail(e) } };
      });
  }

  // ═════════ التقارير ═════════
  const PER = { today: 'اليوم', yday: 'أمس', week: 'آخر 7 أيام', month: 'هذا الشهر', last: 'الشهر الماضي' };
  const range = k => {
    const n = new Date(), d0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    if (k === 'today') return [d0, new Date(d0.getTime() + 864e5)];
    if (k === 'yday') return [new Date(d0.getTime() - 864e5), d0];
    if (k === 'week') return [new Date(d0.getTime() - 6 * 864e5), new Date(d0.getTime() + 864e5)];
    if (k === 'month') return [new Date(n.getFullYear(), n.getMonth(), 1), new Date(d0.getTime() + 864e5)];
    return [new Date(n.getFullYear(), n.getMonth() - 1, 1), new Date(n.getFullYear(), n.getMonth(), 1)];
  };
  A.route('/a/reports', async () => {
    if (!ensure('money')) return;
    A.view('<div class="spin"></div>', 'admin');
    let per = 'today', tab = 'shops';
    const draw = async () => {
      const [f, t] = range(per);
      const r = await A.api.adminReport(f.toISOString(), t.toISOString());
      const T = r.totals, mx = Math.max(1, ...r.days.map(x => x.sales));
      const tile = (v, t, bg, fg) => '<div class="tile" style="background:' + bg + ';color:' + fg + (bg === '#fff' ? ';box-shadow:var(--shadow)' : '') + '"><b class="num" style="font-size:24px">' + v + '</b><span class="small" style="opacity:.85">' + t + '</span></div>';
      A.$('#app .page').innerHTML = head('التقارير', '<div style="position:relative;margin-top:16px"><span class="small muted">مبيعات ' + PER[per] + '</span><p class="t" style="font-size:40px;margin:2px 0 0">' + money(T.sales) + '</p><p class="small muted" style="margin:0">ربح فرات <span class="num">' + fmt(T.commission + T.service + (T.errand_service || 0) - (T.discount_app || 0)) + '</span>' + (T.discount ? ' · خصومات <span class="num">' + fmt(T.discount) + '</span>' : '') + (T.errands ? ' · «اطلب أي شي» <span class="num">' + T.errands + '</span>' : '') + ' · أجور السواق <span class="num">' + fmt(T.delivery) + '</span></p></div>') +
        '<div class="scroll-x" style="padding-top:14px">' + Object.entries(PER).map(([k, t]) => '<button class="chip' + (per === k ? ' on' : '') + '" data-p="' + k + '">' + t + '</button>').join('') + '</div>' +
        '<div class="pad"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px" class="mt">' + tile(fmt(T.orders), 'طلب', '#1BB5B0', '#0F2A44') + tile(fmt(T.delivered), 'وصل', '#0F2A44', '#fff') + tile(fmt(T.cancelled), 'انلغى أو انرفض', T.cancelled ? '#FDEEE6' : '#fff', T.cancelled ? '#C2410C' : '#0F2A44') + tile(fmt(T.customers), 'زبون طلب', '#fff', '#0F2A44') + '</div>' +
        (r.days.length > 1 ? '<h2 class="t t3 mt2">المبيعات باليوم</h2><div class="card mt"><div style="display:flex;align-items:flex-end;gap:6px;height:130px">' + r.days.map(x => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end" title="' + esc(x.d) + '"><span class="tiny num">' + (x.sales >= 1000 ? Math.round(x.sales / 1000) + 'k' : x.sales) + '</span><div style="width:100%;max-width:28px;border-radius:8px 8px 3px 3px;background:#1BB5B0;height:' + Math.max(4, Math.round(x.sales / mx * 100)) + 'px"></div><span class="tiny muted num">' + String(x.d).slice(8, 10) + '</span></div>').join('') + '</div></div>' : '') +
        '<div class="row mt2" style="gap:8px"><button class="chip' + (tab === 'shops' ? ' on' : '') + '" data-t="shops">المحلات <span class="num">' + r.shops.length + '</span></button><button class="chip' + (tab === 'drivers' ? ' on' : '') + '" data-t="drivers">السواق <span class="num">' + r.drivers.length + '</span></button></div>' +
        (tab === 'shops' ? '<div class="card mt" style="padding:2px 16px">' + (r.shops.length ? r.shops.map((s, i) => '<div class="row" style="padding:12px 0;border-bottom:1px solid #ECE6DA;gap:10px"><span class="pill ' + (i < 3 ? 'tq' : 'sand') + '" style="min-width:30px;justify-content:center"><span class="num">' + (i + 1) + '</span></span><span class="grow"><b>' + esc(s.name || '') + '</b><br><span class="tiny muted"><span class="num">' + s.orders + '</span> طلب · وصل <span class="num">' + s.delivered + '</span>' + (s.cancelled ? ' · <span style="color:#C2410C">انلغى <span class="num">' + s.cancelled + '</span></span>' : '') + ' · عمولة <span class="num">' + fmt(s.commission) + '</span></span></span><b class="num">' + fmt(s.sales) + '</b></div>').join('') : '<p class="small muted">ماكو طلبات بهاي الفترة</p>') + '</div>'
          : '<div class="card mt" style="padding:2px 16px">' + (r.drivers.length ? r.drivers.map((d, i) => '<div class="row" style="padding:12px 0;border-bottom:1px solid #ECE6DA;gap:10px"><span class="pill ' + (i < 3 ? 'tq' : 'sand') + '" style="min-width:30px;justify-content:center"><span class="num">' + (i + 1) + '</span></span><span class="grow"><b>' + esc(d.name || '') + '</b><br><span class="tiny muted">أجوره <span class="num">' + fmt(d.fees) + '</span>' + (d.rating ? ' · ' + I('starf', 12, '#B8860B') + ' <span class="num">' + d.rating + '</span>' : '') + '</span></span><b class="num">' + d.delivered + ' <span class="tiny muted">توصيلة</span></b></div>').join('') : '<p class="small muted">ماكو توصيلات بهاي الفترة</p>') + '</div>') + '</div>';
      A.$$('[data-p]').forEach(b => b.onclick = () => { per = b.dataset.p; draw() });
      A.$$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw() });
    };
    await draw();
  });

  // ═════════ الفريق ═════════
  const PERMS = [['orders', 'box', 'الطلبات والزبائن', 'الطلبات، تحويلها لسائق، الزبائن، والدعم'], ['shops', 'shop', 'المحلات', 'الموافقة، العروض، والبانرات'], ['drivers', 'scooter', 'السواق', 'الموافقة، اللوحة، والإيقاف'], ['money', 'wallet', 'الفلوس', 'المالية، التسديد، والتقارير']];
  A.PERMS = PERMS;
  A.permTxt = P => (P || []).map(k => (PERMS.find(x => x[0] === k) || [])[2]).filter(Boolean).join('، ');
  A.route('/a/team', async () => {
    if (!ensure()) return;
    if (!A.isOwner()) { A.go('/a/home', true); return }
    A.view('<div class="spin"></div>', 'admin');
    const draw = async () => {
      const l = await A.api.team();
      const root = A.$('#app .page');
      root.innerHTML = head('الفريق', '<p class="small muted" style="position:relative;margin:8px 0 0">ناس يساعدوك بالإدارة، كل واحد بس بالصلاحيات اللي تختارها</p>') +
        '<div class="pad"><div class="card mt row" style="background:#0F2A44;color:#fff"><span class="ico" style="background:#1BB5B0">' + I('lock', 20, '#0F2A44') + '</span><span class="grow"><b>انت المؤسس</b><br><span class="small" style="color:#B9CCDB">كل الصلاحيات، والإعدادات والفريق بس إلك</span></span></div>' +
        '<button class="btn mt" id="ad">' + I('plus', 18, '#fff', 2.6) + 'ضيف واحد للفريق</button>' +
        (l.length ? '<div class="col mt" style="gap:10px">' + l.map(m => '<div class="card"><div class="row" style="gap:12px">' + initial(m.name, null, 48) + '<span class="grow"><b>' + esc(m.name || 'بلا اسم') + '</b><br><span class="tiny muted"><span class="num" dir="ltr">' + esc(A.showPhone(m.phone)) + '</span></span></span><button class="icon-btn" data-ed="' + m.id + '" aria-label="عدّل">' + I('edit', 18, '#0A7874') + '</button></div>' +
          '<div class="row mt" style="gap:6px;flex-wrap:wrap">' + m.perms.map(p => { const x = PERMS.find(y => y[0] === p) || []; return '<span class="pill mint">' + (x[1] ? I(x[1], 14) : '') + ' ' + x[2] + '</span>' }).join('') + '</div></div>').join('') + '</div>'
          : '<div class="empty">' + I('people', 54, '#9FB3C4', 1.6) + '<p class="t t3">بعد ماكو أحد</p><p class="small">الشخص لازم يدخل لفرات مرة وحدة أول، بعدين تضيفه برقمه</p></div>') +
        '<p class="tiny muted mt">الموظف يلگى «لوحة الفريق» بحسابه، ويشوف بس الصفحات اللي سمحتله بيها</p></div>';
      A.$('#ad', root).onclick = () => memberSheet(null, () => draw().catch(() => { }));
      A.$$('[data-ed]', root).forEach(b => b.onclick = () => memberSheet(l.find(m => m.id === b.dataset.ed), () => draw().catch(() => { })));
    };
    await draw();
  });
  function memberSheet(m, onDone) {
    const sel = new Set(m ? m.perms : []);
    A.sheet('<h2 class="t t2">' + (m ? esc(m.name || '') : 'ضيف للفريق') + '</h2>' + (m ? '<p class="small muted num" dir="ltr" style="text-align:right">' + esc(A.showPhone(m.phone)) + '</p>' : '<label class="field mt">' + I('phone', 20, '#0A7874') + '<input id="ph" type="tel" inputmode="numeric" data-ph="0" dir="ltr" placeholder="07XX XXX XXXX" style="text-align:right"></label>') +
      '<p class="lbl mt">شنو يگدر يسوي؟</p><div class="col" style="gap:8px">' + PERMS.map(([k, e, t, sub]) => '<button type="button" class="card row" data-pm="' + k + '" style="border:0;text-align:right;gap:12px;box-shadow:inset 0 0 0 2px ' + (sel.has(k) ? '#1BB5B0' : 'var(--line)') + '"><span style="display:flex">' + I(e, 26, '#0A7874') + '</span><span class="grow"><b>' + t + '</b><br><span class="tiny muted">' + sub + '</span></span><span class="ck" style="width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:' + (sel.has(k) ? '#1BB5B0' : '#F4F1EA') + '">' + (sel.has(k) ? I('check', 16, '#0F2A44', 3) : '') + '</span></button>').join('') + '</div>' +
      '<button class="btn mt" id="sv">احفظ</button>' + (m ? '<button class="btn red mt" id="rm">شيله من الفريق</button>' : ''), (el, close) => {
        A.$$('[data-pm]', el).forEach(b => b.onclick = () => {
          const k = b.dataset.pm; sel.has(k) ? sel.delete(k) : sel.add(k); const on = sel.has(k);
          b.style.boxShadow = 'inset 0 0 0 2px ' + (on ? '#1BB5B0' : 'var(--line)');
          const c = A.$('.ck', b); c.style.background = on ? '#1BB5B0' : '#F4F1EA'; c.innerHTML = on ? I('check', 16, '#0F2A44', 3) : '';
        });
        A.$('#sv', el).onclick = async () => {
          if (!sel.size) return A.toast('اختار صلاحية وحدة على الأقل', true);
          try { await A.api.teamSet(m ? m.phone : A.$('#ph', el).value, Array.from(sel)); close(); A.toast('انحفظ ✓'); onDone && onDone() } catch (e) { A.fail(e) }
        };
        const rm = A.$('#rm', el); if (rm) rm.onclick = async () => { close(); if (!(await A.ask('تشيل ' + (m.name || '') + ' من الفريق؟', 'ما يگدر يدخل للوحة بعد', 'شيله', true))) return; try { await A.api.teamRemove(m.id); onDone && onDone() } catch (e) { A.fail(e) } };
      });
  }
})();
