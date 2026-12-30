// 首頁故事（v0.9.97）：滑一次前進一段，不管滑多快，動畫都照時間完整播完
// 螢幕裡是照大屏軟體 1.5.0 的真實畫面重畫的（座標就是 1920×1080 的原尺寸，動作速度也照程式裡的數字）
(() => {
  const H = window.CONTENT.home, $ = (s) => document.querySelector(s), q = (s) => [...document.querySelectorAll(s)];
  const story = $("#story"); if (!story) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NAMES = "王小明 陳怡君 林志豪 張雅婷 李承恩 黃詩涵 吳宗翰 劉思妤 蔡明軒 楊子晴 許家豪 鄭佳玲 謝佳穎 郭思妤 郭柏翰 洪欣怡 曾國維 邱雅雯 廖俊傑 賴品妍 周冠宇 徐若瑄 蘇建宏 葉書涵 方彥廷 江宜蓁 何宇翔 高郁婷 蕭哲瑋 莊子涵".split(" ");
  const N = H.story.length, day = new Date(), md = `${day.getMonth() + 1}/${day.getDate()}`;
  const ICON = {
    dice: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M16 8h.01M8 8h.01M8 16h.01M16 16h.01M12 12h.01" stroke-width="2.6"/>',
    vote: '<path d="M9.5 15.5h5l5.4-6.6L13.6 3 5.6 12.4zM5 15l-2 2.5V21h18v-3.5L19 15"/>', book: '<path d="M12 6.5C10 5 7 4.5 2.5 4.5v14c4.500 0 7.500.5 9.500 2 2-1.500 5-2 9.500-2v-14c-4.500 0-7.500.5-9.500 2zM12 6.500v14M5.500 9h3.500M5.500 13h3.500M15 9h3.500M15 13h3.500"/>',
    more: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'
  };
  const svg = (p) => `<svg viewBox="0 0 24 24">${p}</svg>`, X = `<i class="u-x">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</i>`;
  const MODES = [["一般", "隨機挑人", [3, 6, 24]], ["大十字", "同一排和同一列", [2, 7, 10, 11, 13, 14, 17, 22]], ["九宮格", "中心點的周圍", [6, 7, 8, 11, 13, 16, 17, 18]], ["大峽谷", "左右兩排", [1, 3, 6, 8, 11, 13, 16, 18, 21, 23]]];
  const VOTE = [["海生館", 17], ["科工館", 8], ["動物園", 5]], STAR = '<path d="M12 2.6l2.9 5.9 6.5.9-4.700 4.600 1.100 6.500L12 17.400l-5.800 3.100 1.100-6.500L2.600 9.400l6.500-.9z"/>';
  const TODO = ["數學習作 P.32～35", "明天帶美術用具（水彩、調色盤）", "英文單字第 5 課小考", "校外教學同意書請家長簽名"];
  $("#screen").innerHTML = `<div class="ui" id="ui">
    <div class="u-panel"><b class="u-podium">講台</b>${NAMES.map((n, i) => `<div class="u-seat ${i % 2 ? "g" : ""}" style="left:${21 + i % 6 * 152.7}px;top:${167 + (i / 6 | 0) * 152.700}px"><small>${i + 1}</small><b>${n}</b><i>${svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>')}</i></div>`).join("")}
      <div class="u-bar"><b>已選 1 人</b><span>不乖</span><span>遲到</span><span>取消選取</span></div></div>
    <div class="u-side"><div class="u-clock"></div><div class="u-sub">數學課</div><div class="u-go">開始上課</div>
      <div class="u-btns">${[["dice", "選號機"], ["vote", "投票"], ["book", "聯絡簿"], ["more", "其他"]].map(([k, t]) => `<div><i>${svg(ICON[k])}</i>${t}</div>`).join("")}</div></div>
    <div class="u-dim"></div>
    <div class="u-card u-pick"><div class="u-left"><b>要抽幾個人</b><div class="u-num"><i>−</i>1<i>+</i></div><div class="u-yes">開始選號</div></div>
      <div class="u-modes">${MODES.map(([t, d, on]) => `<div><span><b>${t}</b><small>${d}</small></span><em>${Array.from({ length: 25 }, (_, i) => `<i class="${on.includes(i) ? "on" : ""}"></i>`).join("")}</em></div>`).join("")}</div></div>
    <div class="u-card u-att"><header>簽到${X}</header><div class="u-left"><div class="u-time"></div><small class="u-rule"></small><p class="u-sum"></p><div class="u-prog"><i></i></div><small class="u-late"></small></div>
      <div class="u-cells">${NAMES.map((n, i) => `<div class="${i % 2 ? "g" : ""}"><small>${i + 1}</small>${n}</div>`).join("")}</div></div>
    <div class="u-card u-vote"><div class="u-left"><small>自行投票</small><b>校外教學要去哪裡？</b><p class="u-sum"></p><div class="u-prog"><i></i></div><div class="u-win"><small>最高票</small><b>海生館</b><small>17 票</small></div></div>${X}
      <div class="u-opts">${VOTE.map(([t]) => `<div>${t}</div>`).join("")}</div><div class="u-res">${VOTE.map(([t]) => `<div><i></i><b>${t}</b><span></span></div>`).join("")}</div></div>
    <div class="u-diary"><div class="u-ring">${"<i></i>".repeat(12)}</div><div class="u-page"><h5>${day.getMonth() + 1} 月 ${day.getDate()} 日<small>星期${"日一二三四五六"[day.getDay()]}</small><span class="u-add">＋ 新增</span>${X}</h5>${TODO.map((t, i) => `<p><small>${i + 1}.</small><span>${t}</span></p>`).join("")}</div>
      <div class="u-cover"><b>班級軟體</b><b>聯絡簿</b><span>${md}</span></div></div>
    <div class="u-card u-rate"><b>我們班在這堂課表現得如何？</b><div class="u-stars">${`<i>${svg(STAR)}</i>`.repeat(5)}</div><div class="u-send">送出</div></div>
    <div class="u-notice"><b>${esc(H.phoneMsg)}</b>${X}</div>
    <div class="u-tap"></div></div>`;
  $("#st-caps").innerHTML = H.story.map(([t, d]) => `<div class="st-cap"><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`).join("");
  $("#st-dots").innerHTML = H.story.map(([t], i) => `<button type="button" data-i="${i}" aria-label="${esc(t)}"></button>`).join("");
  const el = (s) => $("#ui " + s);
  const seats = q(".u-seat"), names = q(".u-seat b"), nums = q(".u-seat small"), cells = q(".u-cells > div"), caps = q(".st-cap"), dots = q("#st-dots button"), stars = q(".u-stars i"), opts = q(".u-opts > div"), res = q(".u-res > div"), todo = q(".u-page p");
  const ui = $("#ui"), scr = $("#screen"), stage = $("#stage"), hero = $("#st-hero"), device = $("#device"), phone = $("#phone"), tapEl = el(".u-tap"), plane = $("#p-plane");
  const E = { dim: el(".u-dim"), bar: el(".u-bar"), pick: el(".u-pick"), att: el(".u-att"), time: el(".u-time"), rule: el(".u-rule"), asum: el(".u-att .u-sum"), abar: el(".u-att .u-prog i"), alate: el(".u-late"), vote: el(".u-vote"), vsum: el(".u-vote .u-sum"), vbar: el(".u-vote .u-prog i"), diary: el(".u-diary"), cover: el(".u-cover"), rate: el(".u-rate"), send: el(".u-send"), notice: el(".u-notice") };
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width: 760px)");
  const cl = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - Math.pow(1 - x, 3), io = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
  const set = (n, k, v) => { if (n["_" + k] !== v) { n["_" + k] = v; n.style[k] = v; } };
  const cls = (n, c, on) => { on = !!on; if (n["$" + c] !== on) { n["$" + c] = on; n.classList.toggle(c, on); } };
  const text = (n, v) => { if (n._t !== v) { n._t = v; n.textContent = v; } };

  // 每一段多長（毫秒）
  const D = [900, 2000, 3900, 3000, 3900, 3300, 2900, 3700, 3300];
  // 選號：真實軟體跳 11 次、越跳越慢，最後停在 27 號
  const ROLL = [60, 60, 70, 80, 95, 115, 140, 170, 210, 260, 320].reduce((a, d) => [...a, a[a.length - 1] + d], [0]), HOPS = [3, 17, 8, 22, 11, 28, 5, 14, 24, 9, 19], WIN = 26;
  // 鏡頭：手機拉近正在操作的地方，電腦只輕輕靠近
  const FULL = [0, 0, 1920, 1080], SEAT = [14, 4, 994, 1064], BTN = [1080, 690, 780, 300];
  const CAM = [[[0, SEAT]], [[0, SEAT]],
    [[0, SEAT], [150, BTN], [650, [500, 690, 920, 390]], [1500, SEAT]], [[0, SEAT], [150, [231, 60, 1458, 960]]],
    [[0, SEAT], [150, BTN], [650, [430, 590, 1060, 490]]], [[0, SEAT], [150, BTN], [600, [281, 60, 1358, 960]]],
    [[0, SEAT], [150, [540, 330, 840, 420]]], [[0, SEAT], [200, FULL]], [[0, SEAT], [150, FULL]]];
  const CAM_PC = { 2: 1, 4: 1, 6: 1 };
  let s = 0, prev = -1, c = 1e9, raf = 0, t0 = 0, drop = 0;
  function camera() {
    const w = scr.clientWidth, h = scr.clientHeight, list = CAM[s], phoneView = small.matches;
    const fit = (r) => {
      if (!phoneView) { const z = CAM_PC[s] && r !== SEAT && r !== BTN && r !== FULL ? .45 : 0; r = r.map((v, i) => FULL[i] + (v - FULL[i]) * z); }
      const k = Math.min(w / r[2], h / r[3]), side = (o, len, max, view) => { const x = o + len / 2 - view / k / 2; return view / k >= max ? (max - view / k) / 2 : Math.max(0, Math.min(max - view / k, x)); };
      return [k, side(r[0], r[2], 1920, w), side(r[1], r[3], 1080, h)];
    };
    let v = fit(list[0][1]);
    for (const [at, r] of list.slice(1)) { const x = io(cl((c - at) / 480)), f = fit(r); v = v.map((a, i) => a + (f[i] - a) * x); }
    set(ui, "transform", `scale(${v[0]}) translate(${-v[1]}px, ${-v[2]}px)`);
  }
  function measure() {
    if (!story.offsetParent) return;
    drop = hero.offsetTop + hero.offsetHeight + 24 - device.offsetTop; // 一開始大屏排在標題下面
    draw();
  }
  function draw() {
    if (!story.offsetParent) return;
    const e = (a, b) => cl((c - a) / (b - a)), bye = 1 - e(0, 260);
    const T = (i) => (s === i ? c : prev === i ? 1e9 : 0), on = (i, at, ms = 300) => (s === i ? out(e(at, at + ms)) : prev === i ? bye : 0);
    const at = (i, a, b) => cl((T(i) - a) / (b - a));
    cls(stage, "swap", s === 7 || prev === 7);
    if (stage.dataset.s !== String(s)) stage.dataset.s = s;
    // 開場 ↔ 第 1 段
    const hv = s === 0 ? io(e(0, 800)) : prev === 0 ? 1 - io(e(0, 800)) : 0;
    set(hero, "opacity", String(cl(hv * 1.6 - .6))); set(hero, "transform", `translateY(${(hv - 1) * 70}px)`); set(hero, "visibility", hv ? "visible" : "hidden");
    const ph = s === 8 ? out(e(200, 750)) : prev === 8 ? bye : 0;
    set(device, "transform", `translate(${-ph * (small.matches ? 4 : 12)}%, ${hv * drop}px)`);
    caps.forEach((n, i) => { const v = s === i + 1 ? out(e(prev === 0 ? 450 : 220, prev === 0 ? 900 : 620)) : prev === i + 1 ? bye : 0; set(n, "opacity", String(v)); set(n, "transform", `translateY(${s === i + 1 ? (1 - v) * 34 : (v - 1) * 34}px)`); set(n, "visibility", v ? "visible" : "hidden"); });
    dots.forEach((d, i) => cls(d, "on", s === i + 1));
    camera();
    // 1 座位表：先只有座號，名字一個一個填進去
    names.forEach((n, i) => { const x = s === 0 ? (prev === 1 ? bye : 0) : s === 1 ? out(e(650 + i * 34, 950 + i * 34)) : 1; set(n, "opacity", String(x)); set(n, "transform", `translateY(${(1 - x) * 22}px)`); set(nums[i], "transform", `translateY(${(1 - x) * 24}px) scale(${1 + (1 - x) * .2})`); });
    // 2 選號：按選號機 → 從下面彈出 → 開始選號 → 越跳越慢 → 抽到的人打勾、下面浮出一條
    const p2 = s === 2 ? out(e(560, 860)) * (1 - e(1480, 1680)) : 0;
    set(E.pick, "transform", `translateY(${(1 - p2) * 420}px)`); set(E.pick, "opacity", p2 ? "1" : "0");
    const r = T(2) - 1720, hop = s === 2 && r >= 0 && r < ROLL[11] ? HOPS[ROLL.findIndex((x) => x > r) - 1] : -1, won = T(2) >= 1720 + ROLL[11];
    seats.forEach((n, i) => { cls(n, "hot", i === hop || (won && i === WIN)); cls(n, "won", won && i === WIN); });
    const bar = s === 2 ? out(e(1720 + ROLL[11], 1950 + ROLL[11])) : prev === 2 ? bye : 0; set(E.bar, "opacity", String(bar)); set(E.bar, "transform", `translate(-50%, ${(1 - bar) * 60}px)`);
    // 3 簽到：一格一格按，過 7:30 就算遲到
    const v3 = on(3, 250); set(E.att, "opacity", String(v3)); set(E.att, "transform", `scale(${.94 + v3 * .06})`);
    const t3 = T(3), taps = t3 < 700 ? 0 : Math.min(8, Math.floor((t3 - 700) / 250) + 1), sec = 53 + Math.min(9, Math.max(0, Math.floor((t3 - 700) / 250)));
    cells.forEach((n, i) => { const k = i - 14, ok = k < taps, late = k === 7; cls(n, "ok", ok && !late); cls(n, "late", ok && late); text(n.firstChild, ok ? (late ? "遲到" : "✓ 已簽到") : i + 1); });
    text(E.time, sec < 60 ? `07:29:${sec}` : `07:30:0${sec - 60}`); text(E.rule, sec < 60 ? "7:30 前算準時" : "現在簽到算遲到");
    text(E.asum, `已簽到 ${14 + taps} / 30`); set(E.abar, "width", `${(14 + taps) / .3}%`); text(E.alate, taps === 8 ? "其中 1 人遲到" : "");
    // 4 投票：輪流按 → 結果長條
    const v4 = on(4, 560), t4 = T(4); set(E.vote, "transform", `translateY(${(1 - v4) * 560}px)`); set(E.vote, "opacity", v4 ? "1" : "0");
    const cast = t4 < 1000 ? 0 : Math.min(8, Math.floor((t4 - 1000) / 170) + 1), hit = s === 4 && cast && cast < 8 ? [0, 1, 0, 0, 2, 0, 1][cast - 1] : -1, fin = t4 > 2500;
    text(E.vsum, fin ? "" : `已投 ${22 + cast} / 30`); set(E.vbar, "width", `${(22 + cast) / .3}%`); cls(E.vote, "fin", fin);
    opts.forEach((n, i) => cls(n, "hit", i === hit));
    const g4 = out(at(4, 2600, 3500)); res.forEach((n, i) => { const v = VOTE[i][1]; set(n.children[0], "width", `${v / .3 * g4}%`); text(n.children[2], `${Math.round(v * g4)} 票・${Math.round(v / .3 * g4)}%`); });
    // 5 聯絡簿：封面往上翻過裝訂條，再一條一條寫上去
    const v5 = on(5, 520, 260), lift = io(at(5, 900, 1900)); set(E.diary, "opacity", String(v5)); set(E.diary, "transform", `scale(${.94 + v5 * .06})`);
    set(E.cover, "transform", `rotateX(${-360 * lift * -1}deg)`); set(E.cover, "zIndex", lift > .5 ? "0" : "3"); cls(E.cover, "gone", lift === 1); cls(E.cover, "rev", lift > .25 && lift < .75);
    todo.forEach((n, i) => { const x = back(at(5, 2000 + i * 260, 2240 + i * 260)); set(n, "opacity", String(cl(x))); set(n, "transform", `scale(${.9 + x * .1})`); });
    // 6 評分：手指滑過星星會變大，按送出
    const v6 = on(6, 250); set(E.rate, "opacity", String(v6)); set(E.rate, "transform", `scale(${.94 + v6 * .06})`);
    stars.forEach((n, i) => { const x = at(6, 800 + i * 150, 960 + i * 150); cls(n, "on", x > .3); set(n, "transform", `scale(${1 + x * .1})`); });
    cls(E.send, "can", T(6) > 1500); cls(E.send, "sent", T(6) > 2250); text(E.send, T(6) > 2250 ? "已送出" : "送出");
    // 7 外觀：五種風格的真實配色
    const look = s === 7 ? ["", "candy", "cute", "minimal", "esports"][c < 700 ? 0 : Math.min(4, 1 + Math.floor((c - 700) / 780))] : "";
    if (ui.dataset.look !== look) ui.dataset.look = look; cls(stage, "night", look === "esports");
    // 8 老師用手機傳 → 飛到大屏 → 整個畫面跳出通知
    set(phone, "transform", `translateX(${(1 - ph) * 160}%) rotate(${-8 + (1 - ph) * 20}deg)`); set(phone, "opacity", String(cl(ph * 2)));
    set($("#p-msg span"), "clipPath", `inset(0 ${(1 - at(8, 850, 1450)) * 100}% 0 0)`); set($("#p-btn"), "transform", s === 8 && c > 1700 && c < 1850 ? "scale(.9)" : "none");
    const f = s === 8 ? e(1800, 2450) : 0; set(plane, "opacity", f > 0 && f < 1 ? "1" : "0");
    set(plane, "transform", `translate(${-f * device.offsetWidth * .4}px, ${-Math.sin(f * Math.PI * .8) * device.offsetHeight * .75}px) rotate(${-f * 80}deg)`);
    const v8 = s === 8 ? e(2450, 2710) : prev === 8 ? bye : 0; set(E.notice, "opacity", String(v8)); set(E.notice, "transform", `scale(${.94 + .06 * back(v8)})`);
    const veil = Math.max(p2, v3, v4, v5, v6, v8); set(E.dim, "opacity", String(veil)); cls(ui, "soft", veil > .02);
    // 手指按下去的圈圈
    const TAP = { 2: [[430, 1216, 835], [1330, 689, 998]], 3: Array.from({ length: 8 }, (_, k) => [700 + k * 250, 707 + (k + 14) % 4 * 268, 222 + ((k + 14) / 4 | 0) * 101]), 4: [[430, 1372, 835], ...Array.from({ length: 7 }, (_, k) => [1000 + k * 170, 920 + [0, 1, 0, 0, 2, 0, 1][k] * 206, 805])], 5: [[400, 1529, 835], [1940, 1500, 137]], 6: [...Array.from({ length: 5 }, (_, i) => [800 + i * 150, 760 + i * 100, 536]), [2150, 960, 682]] }[s] || [];
    const tp = TAP.filter(([a]) => c >= a - 60 && c < a + 320).pop();
    if (tp) { const x = cl((c - tp[0] + 60) / 380); set(tapEl, "opacity", String(1 - x)); set(tapEl, "transform", `translate(${tp[1] - 50}px, ${tp[2] - 50}px) scale(${.4 + out(x) * .9})`); } else set(tapEl, "opacity", "0");
  }

  // ---------- 滑一次走一段 ----------
  function go(n) {
    n = Math.max(0, Math.min(N, n));
    if (n === s && !raf) return;
    cancelAnimationFrame(raf); raf = 0; prev = s === n ? -1 : s; s = n; t0 = performance.now();
    if (calm.matches) { prev = -1; c = 1e9; draw(); return; }
    const run = (now) => { c = Math.max(0, now - t0); raf = c < D[s] ? requestAnimationFrame(run) : 0; draw(); };
    raf = requestAnimationFrame(run); c = 0; draw();
  }
  const here = () => story.offsetParent && scrollY <= 1 && !document.body.classList.contains("lock");
  // 滾輪／觸控板：同一次滑動（包含後面的慣性）只算一次；播放中的滑動不算
  let g = "", last = 0, lastD = 0, ended = 0;
  addEventListener("wheel", (e) => {
    if (!story.offsetParent || document.body.classList.contains("lock") || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now(), d = e.deltaY, a = Math.abs(d), b = Math.abs(lastD), dir = Math.sign(d);
    if (raf) ended = now;
    const again = now - last > 140 || dir !== Math.sign(lastD) || (a > b * 1.5 && a > 12) || (a >= 100 && a === b && now - ended > 250);
    last = now; lastD = d;
    if (raf) g = "used"; else if (again) g = scrollY > 1 || (dir > 0 && s === N) ? "page" : "step";
    if (scrollY > 1 || g === "page") return; // 故事播完，後面照平常捲
    e.preventDefault();
    if (g === "step") { g = "used"; go(s + dir); }
  }, { passive: false });
  // 手指
  let y0 = 0, x0 = 0, mode = "";
  addEventListener("touchstart", (e) => { mode = here() && e.touches.length === 1 ? "wait" : ""; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (!mode) return;
    const d = y0 - e.touches[0].clientY;
    if (mode === "wait") {
      if (!d) return;
      if (!raf && (d > 0 ? s === N : s === 0)) { mode = ""; return; }
      mode = "step";
    }
    if (e.cancelable) e.preventDefault();
    if (mode === "step" && Math.abs(d) > 28 && Math.abs(d) > Math.abs(x0 - e.touches[0].clientX)) { mode = "used"; if (!raf) go(s + Math.sign(d)); }
  }, { passive: false });
  addEventListener("keydown", (e) => {
    const dir = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir || !here() || e.target.closest("input, textarea, select") || (e.key === " " && e.target.closest("button, a"))) return;
    if (!raf && (dir > 0 ? s === N : s === 0)) return;
    e.preventDefault(); if (!raf && !e.repeat) go(s + dir);
  });
  $("#st-dots").addEventListener("click", (e) => { const d = e.target.closest("button"); if (d) { scrollTo({ top: 0 }); go(Number(d.dataset.i) + 1); } });
  addEventListener("hashchange", () => { if ((location.hash || "#home") === "#home") { cancelAnimationFrame(raf); raf = 0; s = 0; prev = -1; c = 1e9; measure(); } });
  // 上方列跟著頁面顏色走，往下捲才變回白色
  const top = () => document.body.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", top, { passive: true }); top();
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(hero); // 換頁回來、字型載好、按鈕改變時重新量
  const tick = () => { const d = new Date(); $(".u-clock").textContent = `${String(d.getHours()).padStart(2, "0")} : ${String(d.getMinutes()).padStart(2, "0")}`; };
  tick(); setInterval(tick, 10000);
  measure();
})();
