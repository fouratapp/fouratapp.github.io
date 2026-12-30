// فرات — فحص صندوق السائق: أول ما يشتغل باليوم يصوّر صندوقه، والإدارة توافق أو ترفض
(function () {
  const A = App, S = A.S, esc = A.esc;
  const REASONS = ['الصندوق وصخ', 'مكسور أو ما يتسكّر', 'مو صندوق توصيل', 'الصورة مو واضحة'];

  // ورقة «صوّر صندوقك»
  A.boxSheet = (onDone, why) => A.sheet('<div style="text-align:center"><div style="width:88px;height:88px;border-radius:28px;background:#E3F6F4;margin:4px auto 10px;display:flex;align-items:center;justify-content:center">' + I('box', 48, '#0A7874', 1.8) + '</div>' +
    '<h2 class="t t2" style="margin:0">صوّر صندوقك من جوّا</h2><p class="muted" style="margin:6px 0 0">' + (why || 'مرة وحدة باليوم، قبل ما تشتغل — حتى الأكل يوصل نظيف') + '</p></div>' +
    '<div class="card flat mt" style="text-align:right"><p class="small" style="margin:0;line-height:1.9">' + I('check', 16, '#0A7874', 2.6) + ' افتح الصندوق وصوّر جوّاه<br>' + I('check', 16, '#0A7874', 2.6) + ' خلي الصورة واضحة بالضوء<br>' + I('x', 16, '#C2410C', 2.6) + ' لا تصوّر وجهك أو ناس</p></div>' +
    '<button class="btn mt" id="snap" style="height:62px">' + I('cam', 22, '#fff') + 'صوّر هسه</button>', (el, close) => {
      A.$('#snap', el).onclick = async () => {
        const b = A.$('#snap', el);
        try { const ph = await A.uploadPhoto('proof', { camera: true, max: 1200, q: 0.78 }); if (!ph) return; b.disabled = true; await A.api.boxSubmit(ph); close(); A.toast('انرسلت ✓ — تگدر تشتغل'); onDone && onDone() } catch (e) { A.fail(e); b.disabled = false }
      };
    });
  // إذا السيرفر گال «صوّر صندوقك»: نفتح الورقة وبعدها نعيد
  A.boxErr = (e, retry) => { const m = A.errMsg ? A.errMsg(e) : String(e && e.message || e); if (!/صندوقك/.test(m)) return false; A.boxSheet(retry); return true };

  // كارت حالة الصندوق برئيسية السائق
  A.drvBoxCard = async el => {
    if (!el) return; let b = null; try { b = await A.api.boxState() } catch (e) { return }
    const st = b && b.state;
    el.innerHTML = st === 'rejected' ? '<div class="card row mt" style="background:#FDEEE6;box-shadow:none;gap:12px"><span style="display:flex">' + I('box', 26, '#C2410C') + '</span><span class="grow"><b style="color:#C2410C">صندوقك ما انقبل</b><br><span class="small">' + esc(b.note || '') + ' — نظّفه وصوّره مرة ثانية</span></span><button class="btn sm" data-box style="width:auto">صوّر</button></div>'
      : st === 'need' && b.asked ? '<div class="card row mt" style="background:#FBF3D9;box-shadow:none;gap:12px"><span style="display:flex">' + I('box', 26, '#8A6A10') + '</span><span class="grow"><b>الإدارة تطلب صورة صندوقك</b><br><span class="small muted">صوّره هسه من جوّا</span></span><button class="btn sm" data-box style="width:auto">صوّر</button></div>'
        : st === 'need' ? '<div class="card row mt" style="box-shadow:none;background:#E8EEF4;gap:12px"><span style="display:flex">' + I('box', 26, '#0F2A44') + '</span><span class="grow"><b>فحص الصندوق اليومي</b><br><span class="small muted">صوّره قبل ما تشتغل</span></span><button class="btn sm" data-box style="width:auto">صوّر</button></div>'
          : st === 'pending' ? '<p class="small muted mt" style="margin-bottom:0">' + I('box', 14) + ' صورة صندوقك تنتظر الإدارة — تگدر تشتغل</p>'
            : st === 'ok' ? '<p class="small mt" style="margin-bottom:0;color:#0A7874;font-weight:700">' + I('sparkle', 14, '#0A7874') + ' صندوقك مفحوص اليوم ✓</p>' : '';
    const bt = A.$('[data-box]', el); if (bt) bt.onclick = () => A.boxSheet(() => A.drvRefresh && A.drvRefresh());
  };

  // ═════════ الإدارة: صناديق اليوم ═════════
  A.route('/a/boxes', async () => {
    if (!A.admEnsure('drivers')) return;
    A.view('<div class="spin"></div>', 'admin');
    let day = 0, v = null, urls = {};
    const dayKey = () => { const d = new Date(Date.now() - day * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
    const load = async () => { try { v = await A.api.adminBoxes(dayKey()) } catch (e) { A.fail(e) } draw(); for (const b of (v && v.boxes) || []) { if (!urls[b.photo]) { urls[b.photo] = await A.api.signed(b.photo).catch(() => ''); const x = A.$('[data-ph="' + b.id + '"]'); if (x && urls[b.photo]) x.style.backgroundImage = 'url("' + urls[b.photo] + '")' } } };
    const card = b => '<div class="card" style="padding:0;overflow:hidden;' + (b.status === 'pending' ? 'box-shadow:inset 0 0 0 2px #1BB5B0,var(--shadow)' : '') + '">' +
      '<button type="button" data-view="' + b.id + '" data-ph="' + b.id + '" style="display:block;width:100%;aspect-ratio:4/3;border:0;padding:0;background:#ECE6DA center/cover' + (urls[b.photo] ? ' url(&quot;' + esc(urls[b.photo]) + '&quot;)' : '') + '"></button>' +
      '<div style="padding:10px 12px"><div class="row between" style="gap:6px"><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(b.name || '') + '</b><span class="tiny muted num">' + A.hm(b.created_at) + '</span></div>' +
      (b.asked ? '<span class="tiny" style="color:#8A6A10">بطلبك</span>' : '') +
      (b.status === 'pending' ? '<div class="row mt" style="gap:6px"><button class="btn sm" data-ok="' + b.id + '" style="flex:1">' + I('check', 16, '#fff', 3) + 'تمام</button><button class="btn sm ghost" data-no="' + b.id + '" style="flex:1;color:#C2410C">ارفض</button></div>'
        : '<span class="pill ' + (b.status === 'ok' ? 'mint' : 'orange') + ' mt" style="height:24px;font-size:12px">' + (b.status === 'ok' ? '✓ مقبول' : '✗ ' + esc(b.note || 'مرفوض')) + '</span>') + '</div></div>';
    const draw = () => {
      if (!v) return;
      const pend = v.boxes.filter(b => b.status === 'pending'), done = v.boxes.filter(b => b.status !== 'pending');
      A.$('#app .page').innerHTML = A.admHead('صناديق السواق', '<p class="small muted" style="position:relative;margin:8px 0 0">كل سائق يصوّر صندوقه أول ما يشتغل باليوم</p>') +
        '<div class="row" style="gap:8px;padding:14px 20px 0"><button class="chip' + (day === 0 ? ' on' : '') + '" data-d="0">اليوم</button><button class="chip' + (day === 1 ? ' on' : '') + '" data-d="1">أمس</button></div>' +
        '<div class="pad">' + (pend.length ? '<h2 class="t t3 mt2">تنتظرك <span class="num muted small">' + pend.length + '</span></h2><div class="mt" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + pend.map(card).join('') + '</div>' : '') +
        (done.length ? '<h2 class="t t3 mt2">شفتها</h2><div class="mt" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + done.map(card).join('') + '</div>' : '') +
        (!v.boxes.length ? '<div class="empty">' + I('cam', 54, '#9FB3C4', 1.6) + '<p class="t t3">ماكو صور بعد</p><p class="small">من يشتغل سائق ويصوّر صندوقه تطلع هنا</p></div>' : '') +
        ((v.missing || []).length && day === 0 ? '<h2 class="t t3 mt2">ما صوّروا اليوم</h2><div class="card mt" style="padding:2px 14px">' + v.missing.map(d => '<div class="row" style="padding:10px 0;border-bottom:1px solid #ECE6DA;gap:10px"><span style="width:10px;height:10px;border-radius:50%;flex:none;background:' + (d.online ? '#1BB5B0' : '#B9CCDB') + '"></span><b class="grow">' + esc(d.name || '') + '</b>' + (d.box_ask ? '<span class="tiny muted">طلبت منه</span>' : '<button class="btn sm ghost" data-ask="' + d.id + '" style="width:auto">اطلب صورة</button>') + '</div>').join('') + '</div>' : '') + '</div>';
      bind();
    };
    const bind = () => {
      const R = A.$('#app .page');
      A.$$('[data-d]', R).forEach(b => b.onclick = () => { day = +b.dataset.d; load() });
      A.$$('[data-view]', R).forEach(b => b.onclick = () => { const x = v.boxes.find(y => y.id === b.dataset.view); if (x && urls[x.photo]) A.sheet('<img src="' + esc(urls[x.photo]) + '" alt="" style="width:100%;border-radius:18px;display:block"><p class="small muted" style="text-align:center">' + esc(x.name || '') + ' · ' + A.hm(x.created_at) + '</p>') });
      A.$$('[data-ok]', R).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.boxDecide(b.dataset.ok, true); load() } catch (e) { A.fail(e); b.disabled = false } });
      A.$$('[data-no]', R).forEach(b => b.onclick = () => A.sheet('<h2 class="t t2">ليش ترفضه؟</h2><p class="muted">السائق يطفى لحد ما يصوّره مرة ثانية (إذا ما عنده مشوار)</p><div class="row" style="gap:8px;flex-wrap:wrap">' + REASONS.map(t => '<button type="button" class="chip" data-why="' + t + '">' + t + '</button>').join('') + '</div><button class="btn red mt" id="ok" disabled>ارفض</button>', (el, close) => {
        let why = ''; A.$$('[data-why]', el).forEach(c => c.onclick = () => { why = c.dataset.why; A.$$('[data-why]', el).forEach(x => x.classList.toggle('on', x === c)); A.$('#ok', el).disabled = false });
        A.$('#ok', el).onclick = async () => { try { await A.api.boxDecide(b.dataset.no, false, why); close(); A.toast('انرفض — وصله إشعار'); load() } catch (e) { A.fail(e) } };
      }));
      A.$$('[data-ask]', R).forEach(b => b.onclick = async () => { b.disabled = true; try { await A.api.boxAsk(b.dataset.ask); A.toast('انرسله تنبيه حتى يصوّر'); load() } catch (e) { A.fail(e); b.disabled = false } });
    };
    load();
  });
})();
