/* Nâng cấp mở rộng (nạp SAU features.js):
   - Kỹ năng thú linh: mỗi thú linh có 1 kỹ năng, 6 phẩm chất; đổi kỹ năng bằng Sách Kỹ Năng, nâng phẩm có tỉ lệ.
   - Cường hóa Cánh: cấp 1–20, ép sao 0–5★, nâng phẩm (5★ → bậc kế).
   - Cường hóa Thú linh: cấp (Linh Thạch), ép sao 0–5★, nâng phẩm.
   - 2 Tháp Boss: Tháp Thiên Không (rơi Lông Vũ Thần) và Tháp Vạn Thú (rơi Hồn Thú, Sách Kỹ Năng); mốc 5 tầng rơi Tinh Hoa Tiến Giai. */
'use strict';
// ================== NGUYÊN LIỆU ==================
const MATS = { feather: ['🪶', 'Lông Vũ Thần'], psoul: ['🔮', 'Hồn Thú'], sbook: ['📜', 'Sách Kỹ Năng'], essence: ['✨', 'Tinh Hoa Tiến Giai'] };
const TW_TRIES = 5;
function ensureUp() {
  ensureFeat(); for (const k in MATS) if (S[k] == null) S[k] = 0;
  if (!S.tw) S.tw = { wing: 0, pet: 0 };
  const d = dayKey(); if (!S.twd || S.twd.day !== d) S.twd = { day: d, wing: TW_TRIES, pet: TW_TRIES };
}
const UP_RATE = [90, 75, 60, 45, 30]; // tỉ lệ ép sao 1★..5★
const SQ_RATE = [80, 65, 50, 35, 20]; // tỉ lệ nâng phẩm kỹ năng
const SQ_MAX = 5;
const has = (o) => Object.keys(o).every(k => (k === 'gold' ? S.gold : k === 'pstone' ? S.pstone : S[k]) >= o[k]);
const pay = (o) => { for (const k in o) { if (k === 'gold') S.gold -= o[k]; else if (k === 'pstone') S.pstone -= o[k]; else S[k] -= o[k]; } };
const costStr = (o) => Object.keys(o).map(k => k === 'gold' ? `🪙${fmt(o[k])}` : k === 'pstone' ? `💠${fmt(o[k])}` : `${MATS[k][0]}${fmt(o[k])}`).join(' ');
const stars = (n, max) => `<span class="upstar">${'★'.repeat(n)}<i>${'★'.repeat(Math.max(0, max - n))}</i></span>`;

// ================== KỸ NĂNG THÚ LINH ==================
const PSK = {
  cuong: { n: 'Cuồng Nộ', ic: '💥', d: v => `Cầu năng lượng +${v}% sát thương`, v: [15, 25, 40, 60, 85, 120] },
  hut: { n: 'Hút Hồn', ic: '🩸', d: v => `Hồi máu chủ nhân ${v}% sát thương thú linh gây ra`, v: [15, 25, 35, 50, 70, 100] },
  choang: { n: 'Chấn Hồn', ic: '💫', d: v => `${v}% làm choáng đối thủ (mất 1 lượt)`, v: [8, 12, 17, 23, 30, 40] },
  dot: { n: 'Hỏa Ấn', ic: '🔥', d: v => `Thiêu đốt 3 lượt, mỗi lượt ${v}% công, cộng dồn tối đa 3 lần`, v: [20, 30, 45, 60, 80, 110] },
  lien: { n: 'Liên Kích', ic: '⚡', d: v => `${v}% bắn thêm 1 phát`, v: [10, 16, 23, 31, 40, 55] },
  nhanh: { n: 'Nhanh Nhẹn', ic: '🌀', d: v => `${v}% mỗi lượt tích thêm nhịp, bắn dày hơn`, v: [10, 16, 23, 31, 40, 55] },
  pha: { n: 'Phá Quân', ic: '⚔', d: v => `Chủ nhân +${v}% công`, v: [3, 5, 8, 11, 15, 20] },
  giap: { n: 'Kiên Giáp', ic: '🛡', d: v => `Chủ nhân +${v}% máu`, v: [4, 7, 10, 14, 19, 25] },
};
const PSK_IDS = Object.keys(PSK);
let petSkill = function (p) { if (!p) return null; if (!p.sk || !PSK[p.sk.id]) p.sk = { id: pick(PSK_IDS), q: p.sp ? 2 : 0 }; return p.sk; };
function petSkVal(p, id) { const k = petSkill(p); return k && k.id === id ? PSK[id].v[k.q] : 0; }
const skHTML = (k) => `<b style="color:${PET_RCOL[k.q]}">${PSK[k.id].ic} ${PSK[k.id].n}</b> <small class="t${[0, 2, 3, 4, 6, 7][k.q]}">${PET_RAR[k.q]}</small>`;

// ================== CƯỜNG HÓA CÁNH ==================
const WING_LV_MAX = 20;
const wingMul = (w) => (1 + 0.08 * ((w.lv || 1) - 1)) * (1 + 0.15 * (w.star || 0));
const wingLvCost = (w) => ({ feather: (w.lv || 1) * (4 + w.r * 2), gold: (w.lv || 1) * 300 * (w.r + 1) });
const wingStarCost = (w) => ({ feather: ((w.star || 0) + 1) * 25, essence: (w.star || 0) + 1 });
const wingRankCost = (w) => ({ feather: (w.r + 1) * 60, essence: (w.r + 1) * 6 });
// ================== CƯỜNG HÓA THÚ LINH ==================
const petStarCost = (p) => ({ psoul: ((p.star || 0) + 1) * 20, essence: (p.star || 0) + 1 });
const petRankCost = (p) => ({ psoul: (p.r + 1) * 60, essence: (p.r + 1) * 6 });
const skRollCost = () => ({ sbook: 1 });
const skUpCost = (k) => ({ sbook: (k.q + 1) * 2, psoul: (k.q + 1) * 10 });

// cộng chỉ số: kỹ năng bị động của thú linh + phần tăng thêm của cánh theo cấp/sao
const _abU = applyBonuses;
applyBonuses = function (st) {
  st = _abU(st); if (!S) return st;
  const p = curPet(); if (p) { const pa = petSkVal(p, 'pha'), gi = petSkVal(p, 'giap'); if (pa) st.atk = Math.round(st.atk * (1 + pa / 100)); if (gi) st.hp = Math.round(st.hp * (1 + gi / 100)); }
  const w = curWing(); if (w) { const b = WING_BONUS[w.r], m = wingMul(w); if (m > 1) { const f = (1 + b * m) / (1 + b); st.atk = Math.round(st.atk * f); st.hp = Math.round(st.hp * f); } }
  return st;
};

function tryRoll(rate) { return Math.random() * 100 < rate; }
function upAct(kind, act) {
  ensureUp(); const w = curWing(), p = curPet();
  if (kind === 'wing' && w) {
    if (act === 'lv') { const c = wingLvCost(w); if ((w.lv || 1) >= WING_LV_MAX || !has(c)) return; pay(c); w.lv = (w.lv || 1) + 1; sfx('coin'); toast(`${wingName(w)} lên cấp ${w.lv}!`); }
    if (act === 'star') { const c = wingStarCost(w), s0 = w.star || 0; if (s0 >= 5 || !has(c)) return; pay(c);
      if (tryRoll(UP_RATE[s0])) { w.star = s0 + 1; sfx('chest'); toast(`Ép sao thành công! ${'★'.repeat(w.star)}`); } else { sfx('lose'); toast(`Ép sao thất bại (${UP_RATE[s0]}%) · mất nguyên liệu`); } }
    if (act === 'rank') { const c = wingRankCost(w); if ((w.star || 0) < 5 || w.r >= 4 || !has(c)) return;
      if (S.wings.some(q => q !== w && q.e === w.e && q.r === w.r + 1)) return toast('Bạn đã có đôi cánh bậc kế tiếp này rồi');
      pay(c); w.r++; w.star = 0; sfx('win'); toast(`Tiến giai: ${wingName(w)}!`); }
  }
  if (kind === 'pet' && p) {
    if (act === 'lv') { const c = { pstone: petLvCost(p) }; if ((p.lv || 1) >= PET_LV_MAX || !has(c)) return; pay(c); p.lv = (p.lv || 1) + 1; sfx('coin'); toast(`${petName(p)} lên cấp ${p.lv}!`); }
    if (act === 'star') { const c = petStarCost(p), s0 = p.star || 0; if (s0 >= 5 || !has(c)) return; pay(c);
      if (tryRoll(UP_RATE[s0])) { p.star = s0 + 1; sfx('chest'); toast(`Ép sao thành công! ${'★'.repeat(p.star)}`); } else { sfx('lose'); toast(`Ép sao thất bại (${UP_RATE[s0]}%) · mất nguyên liệu`); } }
    if (act === 'rank') { const c = petRankCost(p); if (p.sp || (p.star || 0) < 5 || p.r >= 4 || !has(c)) return;
      if (S.pets.some(q => q !== p && !q.sp && q.e === p.e && q.r === p.r + 1)) return toast('Bạn đã có thú linh bậc kế tiếp này rồi');
      pay(c); p.r++; p.star = 0; sfx('win'); toast(`Tiến giai: ${petName(p)}!`); }
    if (act === 'roll') { const c = skRollCost(), k = petSkill(p); if (!has(c)) return; pay(c); const old = k.id; k.id = (typeof pickSkill === 'function' ? pickSkill(p, old) : pick(PSK_IDS.filter(x => x !== old))); sfx('chest'); toast(`Tẩy luyện: ${PSK[k.id].ic} ${PSK[k.id].n}`); }
    if (act === 'skup') { const k = petSkill(p), c = skUpCost(k); if (k.q >= SQ_MAX || !has(c)) return; pay(c);
      if (tryRoll(SQ_RATE[k.q])) { k.q++; sfx('win'); toast(`Kỹ năng lên phẩm ${PET_RAR[k.q]}!`); } else { sfx('lose'); toast(`Nâng phẩm thất bại (${SQ_RATE[k.q]}%) · mất nguyên liệu`); } }
  }
  save(); render();
}

// ================== MÀN CƯỜNG HÓA: mục Cánh / Thú linh ==================
const matBar = (keys) => `<div class="upmats">${keys.map(k => k === 'pstone' ? `<span>💠 ${fmt(S.pstone)}</span>` : k === 'gold' ? `<span>🪙 ${fmt(S.gold)}</span>` : `<span title="${MATS[k][1]}">${MATS[k][0]} ${fmt(S[k])}</span>`).join('')}</div>`;
const upBtn = (act, label, cost, ok, extra) => `<button class="btn sm ${extra || 'green'}" data-ua="${act}" ${ok ? '' : 'disabled'}>${label}${cost ? `<br><small>${cost}</small>` : ''}</button>`;
function wingForgeHTML() {
  const w = curWing();
  const tw = `<button class="btn tower-go" data-tw="wing">🗼 Tháp Thiên Không · tầng ${(S.tw.wing || 0) + 1} <small>rơi 🪶 ✨</small></button>`;
  if ((S.lv || 1) < WING_UNLOCK_LV) return `<p class="hint">Đạt cấp ${WING_UNLOCK_LV} để mở Cánh và Tháp Thiên Không.</p>`;
  if (!w) return `${matBar(['feather', 'essence', 'gold'])}${tw}<div class="forge-soon"><p>Chưa mang cánh nào.</p><button class="btn" id="fWing">Mở bộ sưu tập Cánh</button></div>`;
  const lv = w.lv || 1, st = w.star || 0, m = wingMul(w), lc = wingLvCost(w), sc = wingStarCost(w), rc = wingRankCost(w);
  return `${matBar(['feather', 'essence', 'gold'])}${tw}
    <div class="upcard" style="--pc:${PET_RCOL[w.r]}"><canvas class="upcv" data-k="wing" width="120" height="96"></canvas>
      <div class="upinfo"><b style="color:${PET_RCOL[w.r]}">${wingName(w)}</b>${stars(st, 5)}<small>${PET_RAR[w.r]} · Cấp ${lv}/${WING_LV_MAX}</small>
      <small>+${Math.round(WING_BONUS[w.r] * m * 100)}% công/máu · +${WING_SPEED[w.r]} tốc</small></div></div>
    <div class="upbtns">
      ${upBtn('lv', lv >= WING_LV_MAX ? 'Cấp tối đa' : `Nâng cấp ${lv + 1}`, lv >= WING_LV_MAX ? '' : costStr(lc), lv < WING_LV_MAX && has(lc))}
      ${upBtn('star', st >= 5 ? '★ Tối đa' : `Ép sao ${st + 1}★ · ${UP_RATE[st]}%`, st >= 5 ? '' : costStr(sc), st < 5 && has(sc), 'star')}
      ${upBtn('rank', w.r >= 4 ? 'Phẩm tối đa' : `Tiến giai → ${PET_RAR[w.r + 1]}`, w.r >= 4 ? '' : `cần 5★ · ${costStr(rc)}`, w.r < 4 && st >= 5 && has(rc), 'ok')}
    </div>
    <p class="hint">Mỗi cấp +8% sức mạnh cánh, mỗi sao +15%. Ép sao thất bại mất nguyên liệu, không mất sao. Tiến giai cần 5★: lên bậc kế tiếp (giữ cấp, sao về 0).</p>
    <button class="btn" id="fWing">Đổi cánh khác (bộ sưu tập)</button>`;
}
function petForgeHTML() {
  const p = curPet();
  const tw = `<button class="btn tower-go" data-tw="pet">🗼 Tháp Vạn Thú · tầng ${(S.tw.pet || 0) + 1} <small>rơi 🔮 📜 ✨</small></button>`;
  if ((S.lv || 1) < PET_UNLOCK_LV) return `<p class="hint">Đạt cấp ${PET_UNLOCK_LV} để mở Thú linh và Tháp Vạn Thú.</p>`;
  if (!p) return `${matBar(['pstone', 'psoul', 'sbook', 'essence'])}${tw}<div class="forge-soon"><p>Chưa có thú linh theo bên mình.</p><button class="btn" id="fPet">Mở Thú Linh</button></div>`;
  const lv = p.lv || 1, st = p.star || 0, k = petSkill(p), lc = { pstone: petLvCost(p) }, sc = petStarCost(p), rc = petRankCost(p), uc = skUpCost(k), rk = skRollCost();
  return `${matBar(['pstone', 'psoul', 'sbook', 'essence'])}${tw}
    <div class="upcard" style="--pc:${PET_RCOL[p.r]}"><canvas class="upcv" data-k="pet" width="120" height="96"></canvas>
      <div class="upinfo"><b style="color:${PET_RCOL[p.r]}">${petName(p)}</b>${stars(st, 5)}<small>${PET_RAR[p.r]} · Cấp ${lv}/${PET_LV_MAX}</small>
      <small>+${Math.round(PET_BONUS[p.r] * petLvMul(p) * 100)}% công/máu · cầu năng lượng ${Math.round(PET_DMG[p.r] * petLvMul(p) * 100)}% công</small></div></div>
    <div class="upbtns">
      ${upBtn('lv', lv >= PET_LV_MAX ? 'Cấp tối đa' : `Nâng cấp ${lv + 1}`, lv >= PET_LV_MAX ? '' : costStr(lc), lv < PET_LV_MAX && has(lc))}
      ${upBtn('star', st >= 5 ? '★ Tối đa' : `Ép sao ${st + 1}★ · ${UP_RATE[st]}%`, st >= 5 ? '' : costStr(sc), st < 5 && has(sc), 'star')}
      ${p.sp ? '' : upBtn('rank', p.r >= 4 ? 'Phẩm tối đa' : `Tiến giai → ${PET_RAR[p.r + 1]}`, p.r >= 4 ? '' : `cần 5★ · ${costStr(rc)}`, p.r < 4 && st >= 5 && has(rc), 'ok')}
    </div>
    <h4 class="forge-h">Kỹ năng thú linh</h4>
    <div class="upskill" style="--pc:${PET_RCOL[k.q]}"><div>${skHTML(k)}<p>${PSK[k.id].d(PSK[k.id].v[k.q])}</p>${k.q < SQ_MAX ? `<small>Phẩm kế (${PET_RAR[k.q + 1]}): ${PSK[k.id].d(PSK[k.id].v[k.q + 1])}</small>` : ''}</div></div>
    <div class="upbtns">
      ${upBtn('roll', 'Đổi kỹ năng', costStr(rk) + ' · giữ phẩm', has(rk), '')}
      ${upBtn('skup', k.q >= SQ_MAX ? 'Phẩm tối đa' : `Nâng phẩm kỹ năng · ${SQ_RATE[k.q]}%`, k.q >= SQ_MAX ? '' : costStr(uc), k.q < SQ_MAX && has(uc), 'star')}
    </div>
    <details class="upall"><summary>Danh sách ${PSK_IDS.length} kỹ năng</summary>${PSK_IDS.map(id => `<p><b>${PSK[id].ic} ${PSK[id].n}</b>: ${PSK[id].d(`${PSK[id].v[0]}→${PSK[id].v[SQ_MAX]}`)}</p>`).join('')}</details>
    <p class="hint">Mỗi sao +10% sức mạnh thú linh. Tiến giai cần 5★: lên bậc kế tiếp (giữ cấp và kỹ năng, sao về 0). Tẩy luyện ra kỹ năng mới, giữ nguyên phẩm, ưu tiên kỹ năng hợp hệ và loài (dấu ✓ hợp loài). Phẩm càng cao hiệu ứng càng lớn, càng sáng.</p>
    <button class="btn" id="fPet">Đổi thú linh khác</button>`;
}
let upLoopOn = false;
function upPreviewLoop() {
  if (upLoopOn) return; upLoopOn = true;
  const loop = (now) => { const cvs = [...document.querySelectorAll('.upcv')]; if (!cvs.length) { upLoopOn = false; return; }
    for (const cv of cvs) { const x = hd(cv, 120, 96), t = now / 1000; x.clearRect(0, 0, 120, 96);
      if (cv.dataset.k === 'wing') { const w = curWing(); if (w) drawWings(x, w, 60, 48, 86, t); }
      else { const p = curPet(); if (p) drawPet(x, 60, 54, 22 + Math.min(p.r, 4) * 1.6, p, t, 1); } }
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
const _rFgU = renderForge;
renderForge = function () {
  if (forgeSub === 'gear') return _rFgU();
  const box = $('forgeBox'); if (!box) return; ensureUp();
  const tabs = [['gear', '🛡 Trang bị'], ['wing', '🪽 Cánh'], ['pet', '🐾 Thú linh']];
  box.innerHTML = `<div class="forge-tabs">${tabs.map(([k, n]) => `<button class="${forgeSub === k ? 'on' : ''}" data-fs="${k}">${n}</button>`).join('')}</div>${forgeSub === 'wing' ? wingForgeHTML() : petForgeHTML()}`;
  box.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { forgeSub = b.dataset.fs; sfx('tap'); renderForge(); });
  box.querySelectorAll('[data-ua]').forEach(b => b.onclick = () => upAct(forgeSub, b.dataset.ua));
  box.querySelectorAll('[data-tw]').forEach(b => b.onclick = () => { sfx('tap'); towerModal(b.dataset.tw); });
  const fw = box.querySelector('#fWing'); if (fw) fw.onclick = () => { sfx('tap'); wingModal(); };
  const fp = box.querySelector('#fPet'); if (fp) fp.onclick = () => { sfx('tap'); petModal(); };
  upPreviewLoop();
};

// ================== 2 THÁP BOSS ==================
const TOWER = {
  wing: { n: 'Tháp Thiên Không', ic: '🪽', unlock: WING_UNLOCK_LV, mat: 'feather', d: 'Boss canh giữ trời cao. Rơi 🪶 Lông Vũ Thần để nâng cấp, ép sao cánh; mốc 5 tầng rơi ✨ Tinh Hoa Tiến Giai.' },
  pet: { n: 'Tháp Vạn Thú', ic: '🐾', unlock: PET_UNLOCK_LV, mat: 'psoul', d: 'Thú vương các hệ trấn giữ. Rơi 🔮 Hồn Thú (ép sao, tiến giai thú linh), 📜 Sách Kỹ Năng; mốc 5 tầng rơi ✨.' },
};
function twReward(kind, fl, first) {
  const r = { gold: 150 + fl * 40 }; r[TOWER[kind].mat] = 6 + fl * 2;
  if (kind === 'pet') { if (first && fl % 3 === 0) r.sbook = 1 + Math.floor(fl / 15); else if (Math.random() < 0.18) r.sbook = 1; }
  if (first && fl % 5 === 0) r.essence = 1 + Math.floor(fl / 20); else if (Math.random() < 0.07) r.essence = 1;
  return r;
}
const twPreview = (kind, fl, first) => { const r = { gold: 150 + fl * 40 }; r[TOWER[kind].mat] = 6 + fl * 2; return costStr(r) + (kind === 'pet' && first && fl % 3 === 0 ? ' 📜' : '') + (first && fl % 5 === 0 ? ' ✨' : ''); };
function twBoss(kind, fl) {
  if (kind === 'pet') { const e = PET_ELEMS[(fl - 1) % PET_ELEMS.length], m = petBossMon(e, Math.min(25, fl)); m.n = `${ELEM[e].n} Thú Vương · Tầng ${fl}`; return m; }
  const mb = MON_BOSS[(fl - 1) % MON_BOSS.length]; return Object.assign({}, mb, { giant: true, n: `${mb.n} · Tầng ${fl}` });
}
const twPower = (fl) => powerOf(myStats()) * (0.6 + fl * 0.06);
function twFight(kind, fl, sweep) {
  ensureUp(); if (S.twd[kind] <= 0) return toast('Hết lượt tháp hôm nay');
  const T = TOWER[kind];
  const give = (first) => { const rw = twReward(kind, fl, first); S.gold += rw.gold; for (const k in MATS) if (rw[k]) S[k] += rw[k]; save(); render();
    resultModal(`<h3>${T.ic} ${sweep ? 'Càn quét' : 'Chinh phục'} ${T.n} · Tầng ${fl}</h3><div class="reward-line"><span>🪙 +${fmt(rw.gold)}</span>${Object.keys(MATS).filter(k => rw[k]).map(k => `<span>${MATS[k][0]} +${rw[k]}</span>`).join('')}</div>${first && fl % 5 === 0 ? '<p class="hint">Thưởng mốc 5 tầng: ✨ Tinh Hoa Tiến Giai</p>' : ''}`); };
  if (sweep) { S.twd[kind]--; return give(false); }
  const mon = twBoss(kind, fl);
  const op = genOpponent(twPower(fl), Math.round(avgIlvl()) + 1, { boss: true, mon, fill: 1 }); op.name = mon.n;
  vsScreen(op, { title: `${T.ic} ${T.n} · Tầng ${fl}`, arena: mon.e ? ZONE_OF_ELEM[mon.e] : undefined, note: `Thắng: ${twPreview(kind, fl, (S.tw[kind] || 0) < fl)}. Còn ${S.twd[kind]}/${TW_TRIES} lượt hôm nay.`,
    onEnd: (win) => { S.twd[kind]--; if (!win) { save(); return resultModal(`<h3 style="color:#ff6a5a">Boss tầng ${fl} quá mạnh!</h3><p class="hint">Cường hóa trang bị, cánh và thú linh rồi quay lại.</p>`); }
      const first = (S.tw[kind] || 0) < fl; if (first) S.tw[kind] = fl; give(first); } });
}
function towerModal(kind) {
  ensureUp(); kind = kind || 'wing'; const T = TOWER[kind], done = S.tw[kind] || 0, nx = done + 1, lock = (S.lv || 1) < T.unlock, left = S.twd[kind];
  const mon = twBoss(kind, nx);
  modal(`<h3>🗼 Tháp Boss</h3><div class="tabs2">${Object.keys(TOWER).map(k => `<button class="${k === kind ? 'on' : ''}" data-tk="${k}">${TOWER[k].ic} ${TOWER[k].n}</button>`).join('')}</div>
    <p class="hint">${T.d}</p>
    ${lock ? `<p class="hint" style="text-align:center">Đạt cấp ${T.unlock} để mở tháp này.</p>` : `
    <div class="farm tower"><canvas width="90" height="90" class="twcv"></canvas><div><b>Tầng ${nx} · ${mon.n.split(' · ')[0]}</b>
      <small>Đã qua ${done} tầng · lực chiến boss ~${fmt(Math.round(twPower(nx)))}</small><small>Thưởng: ${twPreview(kind, nx, true)}</small></div></div>
    <p class="hint" style="text-align:center">Lượt hôm nay: <b>${left}/${TW_TRIES}</b></p>${matBar(kind === 'wing' ? ['feather', 'essence'] : ['psoul', 'sbook', 'essence'])}`}
    <div class="btns">${lock ? '' : `<button class="btn ok" id="bTwGo" ${left > 0 ? '' : 'disabled'}>Khiêu chiến tầng ${nx}</button>${done ? `<button class="btn" id="bTwSw" ${left > 0 ? '' : 'disabled'}>Quét tầng ${done}</button>` : ''}`}<button class="btn" id="bClose">Đóng</button></div>`, root => {
    bindBtns(root, { '#bClose': closeModal, '#bTwGo': () => { closeModal(); twFight(kind, nx, false); }, '#bTwSw': () => { closeModal(); twFight(kind, done, true); } });
    root.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => towerModal(b.dataset.tk));
    const cv = root.querySelector('.twcv'); if (!cv) return; const t0 = performance.now();
    const loop = (now) => { if (!document.body.contains(cv)) return; const x = hd(cv, 90, 90); x.clearRect(0, 0, 90, 90);
      if (kind === 'pet') drawPet(x, 45, 50, 24, { e: mon.e, r: Math.min(4, 2 + Math.floor((Math.min(25, nx) - 1) / 5)) }, (now - t0) / 1000, 1);
      else drawFighter(x, 45, 88, 0.48, lookFromMonster(mon), -1, { still: true, maxW: 86, key: 'tw' + mon.id });
      if (kind === 'pet') requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
}
// nút Tháp ở màn chính (cạnh Ải Boss nếu có) + ở mục Thú Linh
(function hookTowers() {
  const ref = $('btnBoss') || $('btnFarm');
  if (ref && !$('btnTower')) { const b = document.createElement('button'); b.className = ref.className.includes('sm') ? ref.className : 'mode sm'; b.id = 'btnTower';
    b.innerHTML = '<span class="ic">🗼</span><b>Tháp Boss</b><small>Cánh · Thú linh</small>'; ref.parentNode.insertBefore(b, ref.nextSibling); b.onclick = () => { sfx('tap'); towerModal((S.lv || 1) >= PET_UNLOCK_LV && (S.tw && S.tw.pet || 0) < (S.tw && S.tw.wing || 0) ? 'pet' : 'wing'); }; }
})();
// bảng Thú Linh: hiện sao + kỹ năng của thú linh đang theo, nút sang mục Cường hóa
const _pmU = petModal;
petModal = function () {
  _pmU(); const c = curPet(), el = document.querySelector('#modal .pet-cur p'); if (!c || !el) return; ensureUp();
  el.insertAdjacentHTML('beforeend', `<br>${stars(c.star || 0, 5)} · Kỹ năng: ${skHTML(petSkill(c))}<br><button class="btn sm star" id="bGoUp" style="margin-top:4px">⚒ Cường hóa · Kỹ năng</button>`);
  const b = document.getElementById('bGoUp'); if (b) b.onclick = () => { closeModal(); forgeSub = 'pet'; showTab('forge'); };
};
// ===== Màn Trang bị: 2 ô nhỏ Thú linh và Cánh ở khoảng trống trên đầu nhân vật (giữa 2 cột ô đồ) =====
(function gearTopSlots() {
  const wrap = document.querySelector('#scr-gear .gear-wrap'); if (!wrap || $('gearTop')) return;
  const top = document.createElement('div'); top.id = 'gearTop'; top.className = 'gear-top';
  top.innerHTML = `<div class="slot gt" id="gtPet"><span class="nm">Thú linh</span><canvas width="72" height="72"></canvas><span class="lv"></span></div>
    <div class="slot gt" id="gtWing"><span class="nm">Cánh</span><canvas width="72" height="72"></canvas><span class="lv"></span></div>`;
  wrap.appendChild(top); // nằm đè khoảng trống trên đầu nhân vật, giữa 2 cột ô đồ; bố cục cũ giữ nguyên
  $('gtPet').onclick = () => { sfx('tap'); petModal(); }; $('gtWing').onclick = () => { sfx('tap'); wingModal(); };
  const RB = [0, 2, 3, 4, 6, 7];
  const label = () => { if (!S) return; ensureUp();
    const p = curPet(), w = curWing(), pe = $('gtPet'), we = $('gtWing');
    pe.className = `slot gt ${p ? 'r' + RB[p.r] + ' bg' + RB[p.r] : 'empty'}`; we.className = `slot gt ${w ? 'r' + RB[w.r] + ' bg' + RB[w.r] : 'empty'}`;
    pe.querySelector('.lv').textContent = (S.lv || 1) < PET_UNLOCK_LV ? `Cấp ${PET_UNLOCK_LV}` : p ? `Lv${p.lv || 1}${p.star ? ' ★' + p.star : ''}` : 'Trống';
    we.querySelector('.lv').textContent = (S.lv || 1) < WING_UNLOCK_LV ? `Cấp ${WING_UNLOCK_LV}` : w ? `Lv${w.lv || 1}${w.star ? ' ★' + w.star : ''}` : 'Trống'; };
  const _rG = render; render = function () { _rG(); if (curTab === 'gear') label(); };
  let last = 0;
  const loop = (ts) => { requestAnimationFrame(loop); if (curTab !== 'gear' || ts - last < 45 || !S) return; last = ts; const t = ts / 1000;
    const cp = $('gtPet').querySelector('canvas'), cw = $('gtWing').querySelector('canvas'), p = curPet(), w = curWing();
    let x = hd(cp, 72, 72); x.clearRect(0, 0, 72, 72); if (p) drawPet(x, 36, 40, 17 + Math.min(p.r, 4), p, t, 1); else { x.font = '30px serif'; x.textAlign = 'center'; x.globalAlpha = 0.35; x.fillText('🐾', 36, 48); x.globalAlpha = 1; }
    x = hd(cw, 72, 72); x.clearRect(0, 0, 72, 72); if (w) drawWings(x, w, 36, 38, 58, t); else { x.font = '30px serif'; x.textAlign = 'center'; x.globalAlpha = 0.35; x.fillText('🪽', 36, 48); x.globalAlpha = 1; } };
  requestAnimationFrame(loop);
})();
// ===== Sắp lại bố cục: Boss / Ải Boss / Tháp Boss sang tab Boss riêng; Xếp Hạng sang tab Danh vọng; Nhà chính chỉ giữ Thú Linh, Cánh =====
(function relayout() {
  const box = $('bossBox'), rank = document.querySelector('#scr-rank'), home2 = document.querySelector('#scr-home .modes2');
  if (box) for (const id of ['btnBoss', 'btnFarm', 'btnTower']) { const b = $(id); if (b) { b.classList.remove('sm'); b.classList.add('boss-card'); box.appendChild(b); } }
  const lb = $('btnLb'); if (lb && rank) { lb.classList.remove('sm'); lb.classList.add('rank-lb'); lb.querySelector('small').textContent = 'Lực chiến · Cúp · Cấp · Sát thương Boss · liên server'; rank.insertBefore(lb, rank.querySelector('#leaguePath')); }
  if (home2) home2.classList.add('two');
  const sub = { btnBoss: 'Boss Hẹn Giờ', btnFarm: 'Ải Boss', btnTower: 'Tháp Boss' };
  for (const id in sub) { const b = $(id); if (b) b.querySelector('b').textContent = sub[id]; }
  const tw = $('btnTower'); if (tw) tw.querySelector('small').textContent = 'Nguyên liệu Cánh & Thú linh';
  // dòng mô tả Ải Boss để rõ phần thưởng
  const fb = $('btnFarm'); if (fb && !fb.querySelector('.bdesc')) fb.insertAdjacentHTML('beforeend', '<i class="bdesc">Rơi trang bị theo ải</i>');
  const bb = $('btnBoss'); if (bb && !bb.querySelector('.bdesc')) bb.insertAdjacentHTML('beforeend', '<i class="bdesc">Mở theo khung giờ · thưởng lớn</i>');
  if (tw && !tw.querySelector('.bdesc')) tw.insertAdjacentHTML('beforeend', '<i class="bdesc">🪶 Lông Vũ · 🔮 Hồn Thú · 📜 Sách · ✨ Tinh Hoa</i>');
})();

// ================== TẨY LUYỆN: kỹ năng hợp hệ và loài ==================
// trọng số: mọi kỹ năng 1, hợp hệ +4, hợp loài +3 → tẩy luyện ra kỹ năng hợp con vật nhiều hơn
const PSK_EL = { hoa: ['dot', 'cuong', 'pha'], bang: ['choang', 'giap', 'nhanh'], loi: ['lien', 'choang', 'nhanh'], moc: ['hut', 'giap', 'pha'], am: ['hut', 'cuong', 'lien'], quang: ['giap', 'hut', 'pha'] };
const PSK_SP = { 0: ['cuong', 'lien'], 1: ['lien', 'nhanh'], 2: ['dot', 'nhanh'], 3: ['dot', 'hut'], 4: ['giap', 'pha', 'choang'], 'sieu-than': ['giap', 'hut', 'pha'], 'dia-nguc': ['dot', 'cuong', 'hut'] };
function pskWeights(p, except) {
  const el = PSK_EL[p.e] || [], spc = PSK_SP[p.sp || p.r] || [];
  return PSK_IDS.filter(id => id !== except).map(id => [id, 1 + (el.includes(id) ? 4 : 0) + (spc.includes(id) ? 3 : 0)]);
}
function pickSkill(p, except) { const w = pskWeights(p, except), tot = w.reduce((a, b) => a + b[1], 0); let r = Math.random() * tot; for (const [id, x] of w) { r -= x; if (r <= 0) return id; } return w[0][0]; }
const pskFits = (p, id) => (PSK_EL[p.e] || []).includes(id) || (PSK_SP[p.sp || p.r] || []).includes(id);
// kỹ năng mặc định của thú linh mới cũng theo hệ/loài
petSkill = function (p) { if (!p) return null; if (!p.sk || !PSK[p.sk.id]) p.sk = { id: pickSkill(p), q: p.sp ? 2 : 0 }; return p.sk; };

// ================== HIỆU ỨNG KỸ NĂNG THÚ LINH (phẩm càng cao càng đẹp, càng sáng) ==================
const PSK_COL = { cuong: '#ff4a2a', hut: '#ff3a7a', choang: '#ffe14a', dot: '#ff7a1a', lien: '#7ad8ff', nhanh: '#9affd0', pha: '#ffa040', giap: '#7ab8ff' };
const PSK_DUR = { cuong: 520, hut: 760, choang: 700, dot: 900, lien: 420, nhanh: 620, pha: 1300, giap: 1300 };
function pskFx(id, owner, tgt) { if (!B || !owner || !owner.pet) return; const k = petSkill(owner.pet); if (!k || k.id !== id) return; (B.pskFx = B.pskFx || []).push({ id, q: k.q, owner, tgt, t0: 0 }); }
const ease = (k) => 1 - Math.pow(1 - k, 3);
function glowDot(x, px, py, r, col, a) { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill(); }
// Ảnh hiệu ứng kỹ năng vẽ bằng Gemini: sk-<kỹ năng>-f0..f3. Phẩm càng cao: hình to hơn, thêm quầng màu phẩm, lớp phát sáng chồng, tia lấp lánh, ánh vàng Siêu Thần
const _skImg = (id, i) => { const k = `sk-${id}-f${i}`; if (!SPR[k]) { const im = new Image(); im.src = `${k}.webp`; SPR[k] = im; } const im = SPR[k]; return im.complete && im.naturalWidth ? im : null; };
for (const id of PSK_IDS) for (let i = 0; i < 4; i++) _skImg(id, i);
// P: { ox, oy: tâm chủ nhân · tx, ty: tâm mục tiêu · px, py: thú linh · fy: mặt đất · s: tỉ lệ · face: hướng }
function drawPskFx(x, id, k, q, P, t) {
  let n = 0; while (n < 4 && _skImg(id, n)) n++; if (!n) return;
  const im = _skImg(id, Math.min(n - 1, Math.floor(k * n))), rc = PET_RCOL[q], fade = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1;
  const base = { cuong: 120, hut: 110, choang: 115, dot: 125, lien: 95, nhanh: 105, pha: 100, giap: 150 }[id] * P.s * (0.78 + q * 0.11);
  let cx, cy, flip = id === 'lien' ? P.face > 0 : P.face < 0; // sao chổi Liên Kích vẽ đầu quay trái: lật để luôn bay về phía mục tiêu
  if (id === 'cuong' || id === 'choang') { cx = P.tx; cy = P.ty; }
  else if (id === 'dot') { cx = P.tx; cy = P.fy - base * 0.32; }
  else if (id === 'hut') { cx = P.ox; cy = P.oy; }
  else if (id === 'lien') { const u = Math.min(1, k * 1.25); cx = P.px + (P.tx - P.px) * u; cy = P.py + (P.ty - P.py) * u; }
  else if (id === 'nhanh') { cx = P.px; cy = P.py; }
  else if (id === 'pha') { cx = P.ox; cy = P.oy - 78 * P.s; }
  else { cx = P.ox; cy = P.oy; }
  x.save(); x.translate(cx, cy); if (flip) x.scale(-1, 1);
  if (q >= 1) { const R = base * (0.55 + q * 0.06), g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, rc); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * (0.12 + q * 0.07) * (0.85 + 0.15 * Math.sin(t * 6)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 6.2832); x.fill(); }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = fade; x.drawImage(im, -base / 2, -base / 2, base, base);
  if (q >= 2) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * (0.18 + q * 0.07); x.drawImage(im, -base / 2, -base / 2, base, base); } // phát sáng
  if (q >= 3) { const b2 = base * (1.12 + 0.03 * Math.sin(t * 7)); x.globalAlpha = fade * (0.14 + (q - 3) * 0.06); x.drawImage(im, -b2 / 2, -b2 / 2, b2, b2); } // quầng nở
  if (q >= 4 && typeof drawStar4 === 'function') for (let i = 0; i < 4 + (q - 4) * 4; i++) { const a = t * 1.6 + i * 2.39996, d = base * (0.32 + (i % 3) * 0.08), tw = Math.max(0, Math.sin(t * 7 + i * 1.9)); if (tw > 0.15) drawStar4(x, Math.cos(a) * d, Math.sin(a) * d * 0.8, (2.5 + q * 0.6) * P.s * 1.4, i % 2 ? rc : '#fff', tw * fade); }
  if (q >= 5) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * 0.5 * (0.6 + 0.4 * Math.sin(t * 9)); x.strokeStyle = '#ffe680'; x.lineWidth = 2.2 * P.s; x.beginPath(); x.arc(0, 0, base * (0.46 + 0.04 * Math.sin(t * 5)), 0, 6.2832); x.stroke(); } // Siêu Thần: vòng vàng
  x.restore(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
}
// vẽ trong trận (sau thú linh)
const _dbU = drawBattle;
drawBattle = function (now) {
  _dbU(now); if (!B || !B.pskFx || !B.pskFx.length) return;
  const ctx = bx, fsc = Math.pow(BH / 640, 0.7), t = now / 1000; ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.translate(0, Math.round((BH - 640) * 0.62));
  for (const e of B.pskFx) { if (!e.t0) e.t0 = now; const k = (now - e.t0) / PSK_DUR[e.id]; if (k >= 1) { e.done = true; continue; }
    const O = e.owner, T = e.tgt || (O === B.A ? B.O : B.A), pxr = Math.max(52 * fsc, Math.min(360 - 52 * fsc, O.x + (O.side < 0 ? -38 : 38) * fsc));
    drawPskFx(ctx, e.id, k, e.q, { ox: O.x, oy: 470 - 110 * fsc, tx: T.x, ty: 470 - 110 * fsc, px: pxr, py: 470 - 194 * fsc, fy: 470 - 6 * fsc, s: fsc, face: O.side < 0 ? 1 : -1 }, t); }
  B.pskFx = B.pskFx.filter(e => !e.done); ctx.restore();
};
// khởi trận: kỹ năng bị động (Phá Quân, Kiên Giáp) hiện ấn lên chủ nhân
const _sbU = startBattle;
startBattle = function (...a) { const r = _sbU(...a); setTimeout(() => { if (!B) return; for (const F of [B.A, B.O]) if (F && F.pet) { pskFx('pha', F); pskFx('giap', F); } }, 450); return r; };
// mục Cường hóa: khung xem trước hiệu ứng kỹ năng (lặp), nút đổi tên Tẩy luyện + dấu "hợp loài"
let pskPrevOn = false;
function pskPreviewLoop() {
  if (pskPrevOn) return; pskPrevOn = true;
  const loop = (now) => { const cv = document.querySelector('.pskcv'); if (!cv) { pskPrevOn = false; return; } const p = curPet(); if (!p) { pskPrevOn = false; return; }
    const k0 = petSkill(p), x = hd(cv, 300, 120), t = now / 1000, dur = PSK_DUR[k0.id] + 350, k = ((now % dur) / dur) / ((PSK_DUR[k0.id]) / dur); x.clearRect(0, 0, 300, 120);
    x.fillStyle = 'rgba(255,255,255,.06)'; x.beginPath(); x.ellipse(70, 104, 26, 6, 0, 0, 6.28); x.ellipse(230, 104, 26, 6, 0, 0, 6.28); x.fill();
    x.font = '30px serif'; x.textAlign = 'center'; x.globalAlpha = 0.85; x.fillText('🛡', 70, 92); x.fillText('👹', 230, 92); x.globalAlpha = 1;
    drawPet(x, 104, 40, 15, p, t, 1);
    if (k < 1) drawPskFx(x, k0.id, k, k0.q, { ox: 70, oy: 70, tx: 230, ty: 70, px: 104, py: 40, fy: 108, s: 0.62, face: 1 }, t);
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
const _rFgP = renderForge;
renderForge = function () {
  _rFgP(); if (forgeSub !== 'pet') return; const p = curPet(); const box = $('forgeBox'); if (!p || !box) return; const k = petSkill(p);
  const sk = box.querySelector('.upskill'); if (sk && !sk.querySelector('.pskcv')) sk.insertAdjacentHTML('afterbegin', `<canvas class="pskcv" width="300" height="120"></canvas>`);
  const b = sk && sk.querySelector('b'); if (b && pskFits(p, k.id)) b.insertAdjacentHTML('afterend', ' <small class="fit">✓ hợp loài</small>');
  const rb = box.querySelector('[data-ua="roll"]'); if (rb) rb.innerHTML = `Tẩy luyện<br><small>📜1 · giữ phẩm · ưu tiên kỹ năng hợp ${ELEM[p.e] ? ELEM[p.e].n : ''}</small>`;
  pskPreviewLoop();
};

// ================== ĐÒN ĐÁNH RIÊNG CỦA TỪNG THÚ LINH (5 hệ × 5 loài + 2 Siêu Thần) ==================
// m: hệ số sát thương · burn/poison: số lượt · burnStack: cộng dồn thiêu · slow: đẩy lùi lượt địch · stun: tỉ lệ mất lượt (choáng/đóng băng/trói)
// heal: hồi máu chủ theo % công · steal: hút % sát thương · hits: số lần đánh · charge: tích ngay nhịp · fx: hình hiệu ứng (Gemini) · at: chỗ hiện hiệu ứng
const PET_ATK = {
  hoa: [{ n: 'Hỏa Nhãn Côn', fx: 'fx-lua', m: 1.0, burn: 2, d: 'Côn lửa giáng xuống, thiêu đốt 2 lượt' },
    { n: 'Hỏa Vũ', fx: 'pa-long-vu-lua', m: 0.9, burn: 2, burnStack: 1, d: 'Mưa lông lửa, thiêu cộng dồn' },
    { n: 'Phong Hỏa Luân', fx: 'pa-hoa-luan', m: 1.0, burn: 1, slow: 0.4, dir: 1, d: 'Bánh xe lửa chém, làm chậm địch' },
    { n: 'Niết Bàn Hỏa', fx: 'sk-dot', m: 0.9, burn: 2, heal: 0.5, d: 'Ấn lửa thiêu địch, hồi máu chủ 50% công' },
    { n: 'Long Viêm', fx: 'pa-long-viem', at: 'line', m: 1.35, burn: 3, dir: 1, d: 'Rồng phun lửa, thiêu 3 lượt' }],
  bang: [{ n: 'Băng Côn', fx: 'fx-bang', m: 1.0, stun: 0.22, d: 'Côn băng, 22% đóng băng (mất lượt)' },
    { n: 'Băng Tiễn Vũ', fx: 'pa-mua-bang', m: 0.95, slow: 0.5, dir: 1, d: 'Mưa mũi băng, làm chậm mạnh' },
    { n: 'Hàn Luân', fx: 'pa-han-luan', m: 1.0, slow: 0.3, heal: 0.25, dir: 1, d: 'Bánh xe băng chém, chậm địch, hồi máu nhẹ' },
    { n: 'Hàn Phong', fx: 'fx-bang', sc: 1.15, m: 1.05, slow: 0.3, stun: 0.15, d: 'Gió lạnh: chậm địch, 15% đóng băng' },
    { n: 'Bạo Phong Tuyết', fx: 'pa-bao-tuyet', m: 1.3, stun: 0.35, d: 'Bão tuyết, 35% đóng băng' }],
  loi: [{ n: 'Lôi Côn', fx: 'fx-set', m: 1.05, stun: 0.2, d: 'Côn sét, 20% gây choáng' },
    { n: 'Lôi Vũ', fx: 'pa-loi-vu', m: 0.7, hits: 2, d: 'Lông sấm đánh 2 lần liên tiếp' },
    { n: 'Lôi Luân', fx: 'pa-loi-luan', m: 0.95, charge: 1, dir: 1, d: 'Bánh xe sét, tích ngay 1 nhịp, ra đòn dày hơn' },
    { n: 'Lôi Phượng', fx: 'sk-lien', at: 'line', m: 1.2, stun: 0.15, dir: -1, d: 'Sao chổi sấm, sát thương cao, 15% choáng' },
    { n: 'Cửu Thiên Lôi', fx: 'fx-set', sc: 1.35, m: 1.4, stun: 0.35, d: 'Sét chín tầng trời, 35% choáng' }],
  moc: [{ n: 'Mộc Côn', fx: 'fx-gio', m: 1.0, steal: 0.3, d: 'Côn gỗ, hút 30% sát thương thành máu' },
    { n: 'Diệp Phong', fx: 'pa-diep-phong', m: 0.6, hits: 2, heal: 0.15, d: 'Lốc lá chém 2 lần, hồi máu nhẹ' },
    { n: 'Đằng Phược', fx: 'pa-dang-phuoc', at: 'feet', m: 0.85, stun: 0.6, d: 'Cành cây trói chặt: 60% địch mất lượt' },
    { n: 'Sinh Mệnh Hoa', fx: 'pa-hoa-sinh-menh', at: 'owner', m: 0.6, heal: 1.0, d: 'Hoa sinh mệnh hồi máu chủ 100% công' },
    { n: 'Mộc Long Hồi Xuân', fx: 'fx-thanh-quang', at: 'owner', m: 1.1, heal: 0.6, poison: 2, d: 'Hồi máu chủ 60% công, gây độc địch 2 lượt' }],
  am: [{ n: 'Ám Côn', fx: 'fx-bong-toi', m: 1.0, steal: 0.35, d: 'Côn bóng tối, hút 35% sát thương' },
    { n: 'Nguyền Rủa', fx: 'pa-nguyen-rua', m: 0.8, poison: 3, d: 'Lời nguyền độc 3 lượt' },
    { n: 'Ám Luân', fx: 'pa-am-luan', m: 1.0, slow: 0.35, steal: 0.15, dir: 1, d: 'Bánh xe bóng chém, chậm địch, hút máu' },
    { n: 'U Hồn Phượng', fx: 'sk-hut', at: 'owner', m: 1.0, steal: 0.6, d: 'Hút hồn: 60% sát thương thành máu' },
    { n: 'Hắc Long Tức', fx: 'pa-am-long', at: 'line', m: 1.4, steal: 0.4, dir: 1, d: 'Rồng bóng phun, hút 40% sát thương' }],
};
const PET_ATK_SP = { 'sieu-than': { n: 'Thánh Long Quang', fx: 'fx-thanh-quang', at: 'owner', m: 1.3, heal: 0.8, stun: 0.2, d: 'Hào quang thánh long: hồi máu chủ 80% công, 20% choáng' },
  'dia-nguc': { n: 'Địa Ngục Hỏa', fx: 'pa-dia-nguc', at: 'feet', m: 1.5, burn: 3, burnStack: 1, d: 'Cột lửa địa ngục, thiêu cộng dồn 3 lượt' } };
const petAtk = (p) => p ? (p.sp ? PET_ATK_SP[p.sp] : (PET_ATK[p.e] || PET_ATK.hoa)[Math.min(4, p.r)]) : null;
function petAtkMul(p) { const A = petAtk(p); return A ? A.m : 1; }
function petAtkHit(p, actor, tgt, dmg, fast) {
  const A = petAtk(p); if (!A || !B) return; let total = dmg;
  if (A.hits > 1) { const ex = Math.round(dmg * (A.hits - 1)); tgt.hp -= ex; total += ex; }
  if (A.burn) { tgt.burnStk = A.burnStack && tgt.burn > 0 ? Math.min(3, (tgt.burnStk || 1) + 1) : (tgt.burnStk || 1); tgt.burnAtk = Math.max(tgt.burnAtk || 0, Math.round(actor.atk * 0.45)); tgt.burn = Math.max(tgt.burn, A.burn); }
  if (A.poison) tgt.poison = Math.max(tgt.poison || 0, A.poison);
  if (A.slow) tgt.next += tgt.interval * A.slow;
  const stunned = A.stun && Math.random() < A.stun; if (stunned) tgt.stun = true;
  let healed = 0; if (A.heal) healed += Math.round(actor.atk * A.heal); if (A.steal) healed += Math.round(total * A.steal);
  if (healed) actor.hp = Math.min(actor.maxHp, actor.hp + healed);
  if (A.charge) actor.petN = (actor.petN || 0) + A.charge;
  if (fast) return;
  const col = p.sp ? PET_SUPER[p.sp].c : ELEM[p.e].c;
  addText(actor, '✦ ' + A.n, col, false); if (healed) setTimeout(() => B && addText(actor, '+' + healed, '#5dff8a'), 220);
  if (stunned) setTimeout(() => B && addText(tgt, A.fx === 'pa-dang-phuoc' ? 'BỊ TRÓI!' : p.e === 'bang' ? 'ĐÓNG BĂNG!' : 'CHOÁNG!', '#ffe14a', true), 260);
  (B.paFx = B.paFx || []).push({ id: A.fx, sc: A.sc || 1, at: A.at || 'tgt', dir: A.dir || 0, owner: actor, tgt, q: (petSkill(p) || { q: 0 }).q, t0: 0 });
}
const _paImg = (id, i) => { const k = `${id}-f${i}`; if (!SPR[k]) { const im = new Image(); im.src = `${k}.webp`; SPR[k] = im; } const im = SPR[k]; return im.complete && im.naturalWidth ? im : null; };
for (const e in PET_ATK) for (const A of PET_ATK[e]) for (let i = 0; i < 4; i++) _paImg(A.fx, i);
for (const k in PET_ATK_SP) for (let i = 0; i < 4; i++) _paImg(PET_ATK_SP[k].fx, i);
const _dbPA = drawBattle;
drawBattle = function (now) {
  _dbPA(now); if (!B || !B.paFx || !B.paFx.length) return;
  const ctx = bx, fsc = Math.pow(BH / 640, 0.7); ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.translate(0, Math.round((BH - 640) * 0.62));
  for (const e of B.paFx) { if (!e.t0) e.t0 = now; const k = (now - e.t0) / 700; if (k >= 1) { e.done = true; continue; }
    let n = 0; while (n < 4 && _paImg(e.id, n)) n++; if (!n) continue; const im = _paImg(e.id, Math.min(n - 1, Math.floor(k * n)));
    const O = e.owner, T = e.tgt, cy = 470 - 110 * fsc, sz = 150 * fsc * e.sc * (0.92 + e.q * 0.04), fade = k < 0.1 ? k / 0.1 : k > 0.82 ? (1 - k) / 0.18 : 1;
    let x = T.x, y = cy; if (e.at === 'owner') x = O.x; else if (e.at === 'feet') y = 470 - sz * 0.36; else if (e.at === 'line') x = T.x + (O.x - T.x) * 0.35;
    x = Math.max(sz * 0.46, Math.min(360 - sz * 0.46, x)); const flip = e.dir ? (O.x > T.x ? e.dir > 0 : e.dir < 0) : false; // hình vẽ hướng phải: lật khi đánh sang trái
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.globalAlpha = fade; ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz);
    if (e.q >= 3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.15 + (e.q - 3) * 0.08); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); } ctx.restore(); }
  B.paFx = B.paFx.filter(e => !e.done); ctx.globalAlpha = 1; ctx.restore();
};
// hiện đòn đánh ở mục Cường hóa và bảng Thú Linh
const _rFgA = renderForge;
renderForge = function () { _rFgA(); if (forgeSub !== 'pet') return; const p = curPet(), box = $('forgeBox'); if (!p || !box) return; const A = petAtk(p), info = box.querySelector('.upinfo');
  if (A && info && !info.querySelector('.patk')) info.insertAdjacentHTML('beforeend', `<small class="patk">⚔ Đòn: <b>${A.n}</b> — ${A.d}</small>`); };
const _pmA = petModal;
petModal = function () { _pmA(); const c = curPet(), el = document.querySelector('#modal .pet-cur p'); if (!c || !el) return; const A = petAtk(c); if (A) el.insertAdjacentHTML('beforeend', `<br>⚔ Đòn: <b>${A.n}</b> — ${A.d}`); };
