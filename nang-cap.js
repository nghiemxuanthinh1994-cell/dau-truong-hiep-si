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
function petSkill(p) { if (!p) return null; if (!p.sk || !PSK[p.sk.id]) p.sk = { id: pick(PSK_IDS), q: p.sp ? 2 : 0 }; return p.sk; }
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
    if (act === 'roll') { const c = skRollCost(), k = petSkill(p); if (!has(c)) return; pay(c); const old = k.id; k.id = pick(PSK_IDS.filter(x => x !== old)); sfx('chest'); toast(`Kỹ năng mới: ${PSK[k.id].ic} ${PSK[k.id].n}`); }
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
    <p class="hint">Mỗi sao +10% sức mạnh thú linh. Tiến giai cần 5★: lên bậc kế tiếp (giữ cấp và kỹ năng, sao về 0). Đổi kỹ năng ra ngẫu nhiên kỹ năng khác, giữ nguyên phẩm.</p>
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
