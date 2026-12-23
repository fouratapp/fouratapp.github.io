// فرات — الدعم: محادثة كل حساب ويّا الإدارة
(function () {
  const A = App, S = A.S, esc = A.esc;
  const ROLE_T = { customer: 'زبون', shop: 'محل', driver: 'سائق' };
  A.SUP_ROLE = ROLE_T;

  const when = t => { const d = new Date(t); return (A.dayLabel(t) === 'اليوم' ? '' : A.dayLabel(t) + ' · ') + A.hm(t) };
  const bubble = (m, mineSide) => {
    const mine = mineSide(m);
    return '<div style="display:flex;justify-content:' + (mine ? 'flex-start' : 'flex-end') + ';margin:6px 0">' +
      '<div style="max-width:82%;padding:10px 14px;border-radius:20px;' + (mine ? 'border-top-right-radius:6px;background:#0B7F7B;color:#fff' : 'border-top-left-radius:6px;background:#fff;color:#0F2A44;box-shadow:var(--shadow)') + '">' +
      (!mine && m.from_staff ? '<span class="tiny" style="display:block;font-weight:700;color:#0B7F7B;margin-bottom:2px">دعم فرات</span>' : '') +
      '<span style="white-space:pre-wrap;word-break:break-word;font-size:15px;line-height:1.6">' + esc(m.body) + '</span>' +
      '<span class="tiny" style="display:block;margin-top:4px;opacity:.7;text-align:left" dir="ltr">' + when(m.created_at) + (mine && m.read_at ? ' ✓✓' : '') + '</span></div></div>';
  };

  // opts: { uid: صاحب المحادثة (للإدارة)، role: دور المرسل (للمستخدم)، title، sub، staff }
  A.supportChat = function (opts) {
    opts = opts || {};
    const staff = !!opts.staff, uid = staff ? opts.uid : (S.user && S.user.id);
    const ov = A.overlay('<div style="min-height:100%;display:flex;flex-direction:column;background:var(--sand2)">' +
      '<div class="hdr-navy" style="padding-bottom:18px;position:sticky;top:0;z-index:2"><div class="row" style="position:relative;gap:12px">' +
      '<button class="icon-btn" id="bk" aria-label="رجوع" style="background:rgba(255,255,255,.12)">' + I('back', 20, '#fff', 2.4) + '</button>' +
      '<span class="grow"><b class="t t3" style="display:block">' + esc(opts.title || 'احجي ويّانا') + '</b><span class="small muted">' + (opts.sub || 'دعم فرات — نرد عليك بأقرب وقت') + '</span></span>' +
      (opts.phone ? '<a class="icon-btn" style="background:#1BB5B0" href="tel:+' + esc(opts.phone) + '" aria-label="اتصل">' + I('phone', 20, '#0F2A44') + '</a>' : '') + '</div></div>' +
      '<div id="ms" class="pad" style="flex:1;padding-top:10px;padding-bottom:110px"><div class="spin"></div></div>' +
      '<div style="position:fixed;bottom:0;left:0;right:0;max-width:520px;margin:0 auto;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;box-shadow:0 -8px 24px rgba(15,42,68,.08);display:flex;gap:10px;align-items:flex-end;z-index:3">' +
      '<textarea id="tx" rows="1" maxlength="1000" placeholder="' + (staff ? 'اكتب ردّك…' : 'اكتب رسالتك…') + '" style="flex:1;resize:none;border:0;background:#F4F1EA;border-radius:22px;padding:12px 16px;font:inherit;font-size:15px;max-height:120px;color:#0F2A44"></textarea>' +
      '<button class="icon-btn" id="sd" aria-label="دز" style="background:#0B7F7B;width:48px;height:48px;flex:none">' + I('fwd', 22, '#fff', 2.4) + '</button></div></div>', 'temp');
    const box = A.$('#ms', ov), tx = A.$('#tx', ov);
    let msgs = [], gone = false;
    const mineSide = m => staff ? m.from_staff : !m.from_staff;
    const draw = (scroll) => {
      box.innerHTML = msgs.length ? msgs.map(m => bubble(m, mineSide)).join('')
        : '<div class="empty" style="padding-top:40px">' + I('chat', 54, '#9FB3C4', 1.6) + '<p class="t t3">' + (staff ? 'ماكو رسايل' : 'شنو تحتاج؟') + '</p><p class="small">' + (staff ? '' : 'اكتب سؤالك أو مشكلتك، والإدارة ترد عليك هنا') + '</p></div>';
      if (scroll) setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 30);
      ov.scrollTop = ov.scrollHeight;
    };
    const load = async (scroll) => {
      try {
        const l = staff ? await A.api.supportThread(uid) : await A.api.supportMine();
        const changed = l.length !== msgs.length || (l.length && msgs.length && l[l.length - 1].id !== msgs[msgs.length - 1].id) || l.some((m, i) => msgs[i] && !!m.read_at !== !!msgs[i].read_at);
        msgs = l; if (changed || scroll) draw(true);
        if (l.some(m => !m.read_at && (staff ? !m.from_staff : m.from_staff))) { await A.api.supportRead(staff ? uid : null).catch(() => { }); if (opts.onRead) opts.onRead() }
      } catch (e) { if (!msgs.length) box.innerHTML = '<p class="small muted" style="text-align:center">' + esc(A.errMsg(e)) + '</p>' }
    };
    const close = () => { gone = true; un(); clearInterval(t); ov.remove(); if (opts.onClose) opts.onClose() };
    A.$('#bk', ov).onclick = close;
    tx.oninput = () => { tx.style.height = 'auto'; tx.style.height = Math.min(120, tx.scrollHeight) + 'px' };
    A.$('#sd', ov).onclick = async () => {
      const v = tx.value.trim(); if (!v) return;
      const b = A.$('#sd', ov); b.disabled = true;
      try { const m = await A.api.supportSend(v, opts.role || S.role || 'customer', staff ? uid : null); tx.value = ''; tx.style.height = 'auto'; if (!msgs.some(x => x.id === m.id)) msgs.push(m); draw(true) }
      catch (e) { A.fail(e) }
      b.disabled = false;
    };
    const un = uid ? A.api.watch('support_msgs', 'user_id=eq.' + uid, () => { if (!gone) load(false) }) : () => { };
    const t = setInterval(() => { if (!gone) load(false) }, 15000);
    load(true);
    return close;
  };

  // كم رسالة من الإدارة ما انقرت (للمستخدم)
  A.supportUnreadMine = async function () {
    try { return (await A.api.supportMine()).filter(m => m.from_staff && !m.read_at).length } catch (e) { return 0 }
  };
  // صف «احجي ويّانا» بأي قائمة (الزبون/المحل/السائق)
  A.supportRow = function (id) {
    return '<button class="list-row" id="' + id + '" style="width:100%;border:0;border-bottom:1px solid #F0EBE1;background:none;text-align:right"><span class="ico">' + I('chat', 20, '#0B7F7B') + '</span><span class="grow"><b>احجي ويّانا</b><br><span class="tiny muted">أي سؤال أو مشكلة، الإدارة ترد عليك</span></span><span class="pill orange" data-sup-dot style="display:none"></span>' + I('chev', 18, '#9FB3C4', 2.4) + '</button>';
  };
  A.bindSupportRow = function (root, id, role) {
    const b = A.$('#' + id, root); if (!b) return;
    b.onclick = () => A.supportChat({ role, onClose: () => A.bindSupportRow(root, id, role) });
    A.supportUnreadMine().then(n => { const d = A.$('[data-sup-dot]', b); if (d) { d.style.display = n ? '' : 'none'; d.innerHTML = '<span class="num">' + n + '</span> جديدة' } });
  };

  // الإدارة: كم محادثة بيها رسايل ما انقرت (للشارة بالشريط)
  A.refreshSupUnread = async function () {
    if (!A.can('orders')) { S.supUnread = 0; return 0 }
    try {
      const l = await A.api.supportAll();
      S.supUnread = new Set(l.filter(m => !m.from_staff && !m.read_at).map(m => m.user_id)).size;
    } catch (e) { }
    const nb = document.querySelector('.nav [data-go="/a/settings"]');
    if (nb) { let d = nb.querySelector('.dot'); if (S.supUnread) { if (!d) { d = document.createElement('span'); d.className = 'dot num'; nb.appendChild(d) } d.textContent = S.supUnread } else if (d) d.remove() }
    return S.supUnread;
  };
})();
