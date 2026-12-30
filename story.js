// 首頁故事（v1.0.6）：滑一次前進一段，不管滑多快，動畫都照時間完整播完
// 整個畫面就是舞台：同一批 30 個座位從開場飛進教室、被抽中放大、排成簽到格、換上不同風格
(() => {
  const H = window.CONTENT.home, $ = (s) => document.querySelector(s), q = (s) => [...document.querySelectorAll(s)];
  const story = $("#story"); if (!story) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NAMES = "王小明 陳怡君 林志豪 張雅婷 李承恩 黃詩涵 吳宗翰 劉思妤 蔡明軒 楊子晴 許家豪 鄭佳玲 謝佳穎 郭思妤 郭柏翰 洪欣怡 曾國維 邱雅雯 廖俊傑 賴品妍 周冠宇 徐若瑄 蘇建宏 葉書涵 方彥廷 江宜蓁 何宇翔 高郁婷 蕭哲瑋 莊子涵".split(" ");
  const hero0 = $("#st-hero"), N = H.story.length, day = new Date(), md = `${day.getMonth() + 1}/${day.getDate()}`;
  const VOTE = [["海生館", 17], ["科工館", 8], ["動物園", 5]], STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.400l6.500-.9z";
  const TODO = ["數學習作 P.32～35", "明天帶美術用具（水彩、調色盤）", "英文單字第 5 課小考", "校外教學同意書請家長簽名"];
  // 只在標點後面或完整的詞之間換行
  const clause = (t) => t.split(/(?<=，)/).map((x) => `<span>${esc(x)}</span>`).join("");
  const words = (t) => (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter("zh-Hant", { granularity: "word" }).segment(t)].map((x) => x.segment) : [...t]);
  const chars = (t) => [...t].map((c) => (c === " " ? " " : `<i>${esc(c)}</i>`)).join("");
  $("#scene").innerHTML = `<div class="x-panel"></div><div class="x-pod"></div>
    ${NAMES.map((n, i) => `<div class="x-seat ${i % 2 ? "g" : ""}" style="--n:${i}"><small>${i + 1}</small><b>${n}</b><i><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></i></div>`).join("")}
    <div class="x-bar"><b>已選 1 人</b><span>不乖</span><span>遲到</span><span>取消選取</span></div>
    <div class="x-sign"><div class="x-time">07:29:53</div><p class="x-rule">7:30 前算準時</p><div class="x-prog"><i></i></div><p class="x-sum">已簽到 14 / 30</p></div>
    <p class="x-q x-vq"><b>校外教學要去哪裡？</b><span>已投 22 / 30</span></p>${VOTE.map(([t], i) => `<div class="x-opt o${i}"><i></i><b>${t}</b><span></span></div>`).join("")}
    <div class="x-book"><div class="x-ring">${"<i></i>".repeat(14)}</div><time>${md}<small>星期${"日一二三四五六"[day.getDay()]}</small></time><div class="x-todo">${TODO.map((t, i) => `<p><small>${i + 1}.</small><span>${t}</span></p>`).join("")}</div></div>
    <div class="x-cover"><span>班級軟體</span><b>聯絡簿</b><em>${md}</em></div>
    <p class="x-q x-rq"><b>我們班在這堂課表現得如何？</b></p><div class="x-stars">${`<svg viewBox="1 1 22 22"><path d="${STAR}"/></svg>`.repeat(5)}</div><div class="x-send">送出</div>
    <div class="x-now"><div class="x-clock">00 : 00</div><p>數學課</p><div class="x-go">開始上課</div></div>
    <div class="x-white"></div><div class="x-msg"><div>${words(H.phoneMsg).map((w) => (w === " " ? " " : `<span>${chars(w)}</span>`)).join("")}</div></div>
    <div class="x-phone"><div class="p-in"><b>${esc(H.phoneTitle)}</b><div class="p-msg"><span>${esc(H.phoneMsg)}</span></div><div class="p-btn">${esc(H.phoneSend)}</div></div></div>
    <div class="x-tap"></div>`;
  $("#st-caps").innerHTML = H.story.map(([t, d], i) => `<div class="st-cap c${i + 1}"><h2 aria-label="${esc(t)}">${chars(t)}</h2><p>${clause(d)}</p></div>`).join("");
  const lead = hero0.querySelector(".lead"); lead.innerHTML = clause(H.lead);
  const arrow = (d, t) => `<button type="button" class="st-arrow" data-dir="${d}" aria-label="${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 ${d > 0 ? "9l6 6 6-6" : "15l6-6 6 6"}"/></svg></button>`;
  $("#st-dots").innerHTML = arrow(-1, H.prev) + H.story.map(([t], i) => `<button type="button" data-i="${i}" aria-label="${esc(t)}"></button>`).join("") + arrow(1, H.next);
  const el = (s) => $("#scene " + s), all = (s) => q("#scene " + s);
  const stage = $("#stage"), hero = $("#st-hero"), seats = all(".x-seat"), names = all(".x-seat b"), nums = all(".x-seat small"), opts = all(".x-opt"), stars = all(".x-stars svg"), todo = all(".x-todo p"), msg = all(".x-msg i"), caps = q(".st-cap"), dots = q("#st-dots [data-i]"), arrows = q("#st-dots .st-arrow");
  const letters = caps.map((n) => [...n.querySelectorAll("h2 i")]);
  const E = {}; for (const k of ["panel", "pod", "bar", "sign", "time", "rule", "sum", "vq", "rq", "book", "cover", "send", "now", "white", "msg", "phone", "tap"]) E[k] = el(".x-" + k);
  const prog = el(".x-prog i"), voted = el(".x-vq span"), typed = el(".p-msg span"), pbtn = el(".p-btn"), starBox = el(".x-stars"), todoBox = el(".x-todo");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const cl = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - Math.pow(1 - x, 3), io = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), mix = (a, b, k) => a + (b - a) * k;
  const back = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
  const set = (n, k, v) => { if (n["_" + k] !== v) { n["_" + k] = v; n.style[k] = v; } };
  const cls = (n, c, on) => { on = !!on; if (n["$" + c] !== on) { n["$" + c] = on; n.classList.toggle(c, on); } };
  const text = (n, v) => { if (n._t !== v) { n._t = v; n.textContent = v; } };
  const show = (n, v) => { set(n, "opacity", String(v)); set(n, "visibility", v > 0 ? "visible" : "hidden"); };
  const px = (n, o) => { for (const k in o) set(n, k, `${Math.round(o[k])}px`); };

  // 每一段多長（毫秒）
  const D = [900, 2500, 3500, 3100, 4000, 3400, 3300, 3900, 3000];
  // 選號：真實軟體跳 11 次、越跳越慢，最後停在 27 號
  const ROLL = [60, 60, 70, 80, 95, 115, 140, 170, 210, 260, 320].reduce((a, d) => [...a, a[a.length - 1] + d], [0]), HOPS = [3, 17, 8, 22, 11, 28, 5, 14, 24, 9, 19], WIN = 26, WON = 500 + ROLL[11];
  const A = 4, B = 15, swap = (i) => (i === A ? B : i === B ? A : i); // 第 1 段示範互換的兩個座位
  let s = 0, prev = -1, c = 1e9, raf = 0, t0 = 0, L = null;
  const from = seats.map(() => [0, 0, 1, 0, 0]), cur = seats.map(() => [0, 0, 1, 0, 0]); // x、y、大小、角度、透明度

  // ---------- 依畫面大小算出每一段的位置 ----------
  function measure() {
    if (!story.offsetParent) return;
    const W = stage.clientWidth, h = stage.clientHeight, tall = W < h * .95; stage.classList.toggle("tall", tall);
    const side0 = $("#st-dots").offsetWidth + 20, pad = tall ? 18 : Math.max(62, side0, W * .045), foot = tall ? 62 : Math.max(26, h * .05), gap = Math.max(18, h * .035);
    const hOf = (i) => caps[i - 1].offsetHeight;
    // 把 30 個座位排進一塊區域，自動挑最大的排法
    const grid = (x, y, w, hh, list) => {
      const [cols, rows] = list.map((k) => [k, Math.ceil(30 / k)]).sort((a, b) => Math.min(w / b[0], hh / b[1]) - Math.min(w / a[0], hh / a[1]))[0];
      const p = Math.min(w / cols, hh / rows), gx = Math.min(w / cols, p * 1.14), gy = Math.min(hh / rows, p * (tall ? 1.3 : 1.14)), k = p * .88 / 140;
      return { at: seats.map((_, i) => [x + w / 2 + (i % cols - (cols - 1) / 2) * gx, y + hh / 2 + ((i / cols | 0) - (rows - 1) / 2) * gy, k, 0, 1]), box: [x + w / 2 - gx * cols / 2, y + hh / 2 - gy * rows / 2, gx * cols, gy * rows] };
    };
    // 開場：座位散在標題四周，不碰到字
    const hw = hero.offsetWidth, hh = hero.offsetHeight, side = (W - hw) / 2 - (tall ? 24 : side0 + 6), band = (h - hh) / 2 - (tall ? 74 : 36);
    const best = [["s", 3, 5, Math.min(side / 3, h / 5)], ["t", 5, 3, Math.min(W / 5, band / 3)], ["t", 8, 2, Math.min(W / 8, band / 2)]].sort((a, b) => b[3] - a[3])[0], [kind, cols, rows, p] = best;
    const start = seats.map((_, i) => {
      const half = i % 2, j = i >> 1, cx = j % cols, cy = j / cols | 0, w = kind === "s" ? side : W, hh2 = kind === "s" ? h : band, r = (k) => Math.sin(i * 12.9 + k * 7.7);
      const n = Math.min(cols, 15 - cy * cols), x = w / n * (cx + .5) + r(1) * p * .05, y = hh2 / rows * (cy + .5) + r(2) * p * .05;
      const ox = tall ? 0 : side0 - 6, oy = tall ? 58 : 14; return [kind === "s" ? (half ? W - ox - x : ox + x) : ox + x * (W - ox * 2) / W, kind === "t" ? (half ? h - oy - y : oy + y) : y, p * .74 / 140 * (1 + r(3) * .05), r(4) * 9, 1];
    });
    // 1、2：標題寫在講台上，座位鋪滿教室
    const podTop = tall ? 12 : Math.max(12, h * .025), inner = tall ? 16 : Math.max(16, h * .03), podH = Math.max(hOf(1), hOf(2)) + inner * 2;
    px(E.pod, { top: podTop, height: podH });
    [1, 2].forEach((i) => px(caps[i - 1], { top: podTop + (podH - hOf(i)) / 2 }));
    const roomY = podTop + podH + gap, room = grid(pad, roomY, W - pad * 2, h - roomY - foot, [5, 6, 10]);
    const barH = E.bar.offsetHeight + 16, bigH = h - roomY - foot - barH, big = [W / 2, roomY + bigH / 2, tall ? Math.min(bigH * .44, W * .56) / 140 : Math.min(bigH, W * .32) / 140, 0, 1];
    // 抽到的人放大成中間的卡片，其他座位往兩邊讓開（手機往上下讓開）
    const pick = [], cw = 140 * big[2], ax = tall ? 1 : 0, rest = seats.map((_, i) => i).filter((i) => i !== WIN).sort((a, b) => room.at[a][ax] - room.at[b][ax]);
    [rest.slice(0, 15), rest.slice(15)].forEach((list, second) => {
      const bw = tall ? W - pad * 2 : (W - Math.max(cw, E.bar.offsetWidth)) / 2 - pad - Math.min(gap, 22), bh = tall ? (bigH - cw) / 2 - 12 : h - roomY - foot, x0 = tall ? pad : second ? W - pad - bw : pad, y0 = tall ? (second ? roomY + bigH - bh : roomY) : roomY;
      // 一邊 5 個最像原本的座位表，優先用
      if (tall && Math.min(bw / 8, bh / 2) < 58) { // 手機太小：只留前後各一兩排，名字才看得清楚
        const [n, m] = [[6, 2], [5, 2], [6, 1], [5, 1]].find(([a, b]) => Math.min(bw / a, bh / b) >= 52) || [5, 1], p = Math.min(bw / n, bh / m, 84), w = Math.min(bw / n, p * 1.2);
        const show = second ? list.slice(-n * m) : list.slice(0, n * m); list.forEach((i) => { pick[i] = [...room.at[i].slice(0, 4), 0]; });
        show.forEach((i, k) => { pick[i] = [x0 + bw / 2 + (k % n - (n - 1) / 2) * w, y0 + bh / 2 + ((k / n | 0) - (m - 1) / 2) * p, p * .88 / 140, 0, 1]; }); return;
      }
      const fit = (k) => Math.min(bw / k, bh / Math.ceil(15 / k)) * (k === 5 && !tall ? 1.3 : 1), cols = (tall ? [5, 8] : [2, 3, 4, 5]).sort((a, b) => fit(b) - fit(a))[0], rows = Math.ceil(15 / cols), p = Math.min(bw / cols, bh / rows), px2 = Math.min(bw / cols, p * 1.16), py = Math.min(bh / rows, p * 1.16);
      list.sort((a, b) => Math.round((room.at[a][1] - room.at[b][1]) / 9) || room.at[a][0] - room.at[b][0]).forEach((i, k) => { const r = k / cols | 0, n = Math.min(cols, list.length - r * cols); pick[i] = [x0 + bw / 2 + (k % cols - (n - 1) / 2) * px2, y0 + bh / 2 + (r - (rows - 1) / 2) * py, p * .88 / 140, 0, 1]; });
    });
    pick[WIN] = big;
    px(E.bar, { bottom: foot });
    // 3：左邊時間、右邊簽到；7：左邊座位、右邊時間（手機改成上下排）
    const pair = (i, box, left) => {
      const ch = hOf(i), bh = box.offsetHeight, m = tall ? 14 : gap * 1.3;
      if (tall) { const y = Math.max(14, h * .025); px(caps[i - 1], { top: y }); px(box, { top: y + ch + m }); const y2 = y + ch + m + bh + m + (left ? 0 : 16); return grid(pad, y2, W - pad * 2, h - y2 - foot - (left ? 0 : 8), [5, 6]); }
      const y = (h - ch - m - bh) / 2; px(caps[i - 1], { top: y }); px(box, { top: y + ch + m });
      const w = W * .56 - pad, inn = left ? 0 : W * .018; return grid(left ? W - pad - w : pad + inn, foot + inn, w - inn * 2, h - foot * 2 - inn * 2, [6, 5]);
    };
    const sign = pair(3, E.sign, true), look = pair(7, E.now, false), g7 = tall ? 8 : W * .018;
    px(E.panel, { left: look.box[0] - g7, top: look.box[1] - g7, width: look.box[2] + g7 * 2, height: look.box[3] + g7 * 2 });
    // 4：投票
    const y4 = Math.max(16, h * .045), q4 = y4 + hOf(4) + gap; px(caps[3], { top: y4 }); px(E.vq, { top: q4 });
    const o4 = q4 + E.vq.offsetHeight + gap * .8, oh = h - o4 - foot, og = tall ? 12 : 20, ow = W - pad * 2;
    const row = VOTE.map((_, i) => [pad, o4 + i * (oh + og) / 3, ow, (oh - og * 2) / 3]), col = tall ? row : VOTE.map((_, i) => [pad + i * (ow + og) / 3, o4, (ow - og * 2) / 3, oh]);
    // 5：聯絡簿
    const y5 = 34 + gap; px(caps[4], { top: y5 }); const t5 = y5 + hOf(5) + gap * .6, rh = (h - t5 - foot * (tall ? 1 : .6)) / 4; px(todoBox, { top: t5 }); set(todoBox, "fontSize", `${Math.min(rh * .5, (W - pad * 2) / 17.5)}px`); todo.forEach((n) => px(n, { height: rh }));
    // 6：評分
    const y6 = Math.max(16, h * .045), q6 = y6 + hOf(6) + gap; px(caps[5], { top: y6 }); px(E.rq, { top: q6 }); px(E.send, { bottom: foot + (tall ? h * .06 : 0) });
    const s6 = q6 + E.rq.offsetHeight + gap, s6h = h - s6 - foot - (tall ? h * .06 : 0) - E.send.offsetHeight - gap, per = tall ? [3, 2] : [5], sz = Math.min(s6h / per.length, (W - pad * 2) / per[0]) * .92, st = []; per.forEach((n, y) => { for (let x = 0; x < n; x++) st.push([W / 2 + (x - (n - 1) / 2) * sz * 1.09, s6 + s6h / 2 + (y - (per.length - 1) / 2) * sz * 1.06]); }); stars.forEach((n, i) => px(n, { left: st[i][0] - sz / 2, top: st[i][1] - sz / 2, width: sz, height: sz }));
    // 8：手機
    const y8 = tall ? Math.max(14, h * .03) : Math.max(24, h * .1), ph = tall ? h * .46 : Math.min(h * .84, 760), pw = ph * 9 / 17, pl = tall ? (W - pw) / 2 : W - pad * 1.6 - pw, pt = tall ? h - foot - ph : (h - ph) / 2;
    px(caps[7], { top: y8 }); px(E.phone, { left: pl, top: pt, width: pw, height: ph });
    const m8 = y8 + hOf(8) + gap, mw = tall ? W - pad * 2 : pl - pad - gap * 3, mh = (tall ? pt - gap : h - foot) - m8;
    px(E.msg, { left: pad, top: m8, width: mw, height: mh }); set(E.msg, "fontSize", `${Math.min(mw / 6.4, mh / 2.8)}px`);
    L = { W, h, tall, start, room: room.at, pick, sign: sign.at, look: look.at, row, col, phone: [pl + pw / 2, pt + ph * .85], sendY: h - foot - (tall ? h * .06 : 0) - E.send.offsetHeight / 2, st, shift: tall ? [0, (m8 + h - foot - ph) / 2 - pt] : [(W * .62 - pw / 2) - pl, 0] };
    draw();
  }

  function draw() {
    if (!story.offsetParent || !L) return;
    const e = (a, b) => cl((c - a) / (b - a)), bye = 1 - e(0, 260);
    const T = (i) => (s === i ? c : prev === i ? 1e9 : 0), on = (i, at, ms = 300) => (s === i ? out(e(at, at + ms)) : prev === i ? bye : 0);
    const at = (i, a, b) => cl((T(i) - a) / (b - a));
    if (stage.dataset.s !== String(s)) stage.dataset.s = s;
    const won = s === 2 && c >= WON, style = s === 7 && c >= 1200 ? Math.min(4, 1 + Math.floor((c - 1200) / 650)) : 0;
    const tone = ["aqua", "aqua", "aqua", "aqua", "sky", "night", "lav", ["page", "candy", "cute", "minimal", "esports"][style], c > 1900 ? "white" : "pink"][s];
    if (stage.dataset.tone !== tone) stage.dataset.tone = tone;
    cls(stage, "night", tone === "night" || tone === "esports");
    // 開場的標題
    const hv = s === 0 ? io(e(350, 900)) : prev === 0 ? bye : 0; show(hero, hv); set(hero, "transform", `translate(-50%, -50%) scale(${.92 + hv * .08})`);
    // 每段標題：一個字一個字跳上來
    caps.forEach((n, i) => {
      const me = s === i + 1; show(n, me ? 1 : prev === i + 1 ? bye : 0); if (!me && prev !== i + 1) return;
      letters[i].forEach((x, j) => { const v = me ? e(260 + j * 55, 640 + j * 55) : 1; set(x, "opacity", String(cl(v * 2))); set(x, "transform", v === 1 ? "none" : `translateY(${(1 - back(v)) * 70}%)`); });
      set(n.lastElementChild, "opacity", String(me ? out(e(480, 900)) : 1));
    });
    dots.forEach((d, i) => cls(d, "on", s === i + 1)); arrows.forEach((a, i) => { a.disabled = i ? s === N : s === 0; });

    // ---------- 座位 ----------
    const drag = s === 1 ? io(e(1750, 2300)) : 1, give = s === 1 ? io(e(1950, 2350)) : 1, zoom = s === 2 ? io(e(2480, 3080)) : 0;
    const r = c - 500, hop = s === 2 && r >= 0 && r < ROLL[11] ? HOPS[ROLL.findIndex((x) => x > r) - 1] : -1;
    const t3 = T(3), taps = t3 < 900 ? 0 : Math.min(8, Math.floor((t3 - 900) / 230) + 1);
    const plan = { 0: L.start, 1: L.room, 2: L.room, 3: L.sign, 7: L.look }[s];
    seats.forEach((n, i) => {
      const a = from[i], k = io(e(i * 9, 640 + i * 9)); let g;
      if (!plan) g = [L.room[swap(i)][0], L.room[swap(i)][1] + 60, L.room[i][2] * .8, 0, 0];
      else if (s === 0) g = plan[i];
      else { const p1 = plan[i], p2 = plan[swap(i)], m = i === A ? drag : i === B ? give : 1; g = [mix(p1[0], p2[0], m), mix(p1[1], p2[1], m), p1[2] * (i === A && s === 1 ? 1 + .16 * Math.sin(Math.PI * drag) : i === hop ? 1.1 : 1), 0, 1]; }
      if (s === 2 && zoom) { g = g.map((v, j) => mix(v, L.pick[swap(i)][j], j === 2 && i === WIN ? back(zoom) : zoom)); }
      const v = cur[i]; for (let j = 0; j < 4; j++) v[j] = mix(a[j], g[j], k); v[4] = mix(a[4], g[4], plan ? k : e(0, 260));
      if (plan && a[4] === 0) { v[0] = g[0]; v[1] = g[1] + (1 - out(k)) * 60; v[2] = g[2] * mix(.8, 1, out(k)); } // 從沒有座位的段落進來：直接在原位浮現
      show(n, v[4]); set(n, "transform", `translate(${(v[0] - 70).toFixed(1)}px, ${(v[1] - 69).toFixed(1)}px) rotate(${v[3].toFixed(2)}deg) scale(${v[2].toFixed(4)})`);
      cls(n, "top", (i === WIN && won) || (i === A && s === 1 && drag > 0 && drag < 1)); cls(n, "hot", i === hop || (won && i === WIN)); cls(n, "won", won && i === WIN);
      const j = i - 14, ok = (s === 3 || prev === 3) && j < taps, late = ok && j === 7; cls(n, "ok", ok && !late && s === 3); cls(n, "late", late && s === 3); text(nums[i], s === 3 && ok ? (late ? "遲到" : "已簽到") : String(i + 1));
      const x = s === 0 ? (prev > 0 ? bye : 0) : s === 1 && prev === 0 ? out(e(700 + i * 22, 960 + i * 22)) : 1; set(names[i], "opacity", String(x)); set(nums[i], "transform", x === 1 ? "none" : `translateY(${(1 - x) * 24}px) scale(${1 + (1 - x) * .3})`);
    });
    // 1、2 講台
    const pod = s === 1 || s === 2 ? (prev === 1 || prev === 2 ? 1 : out(e(150, 600))) : prev === 1 || prev === 2 ? bye : 0;
    show(E.pod, pod); set(E.pod, "transform", `translate(-50%, ${s === 1 || s === 2 ? (1 - pod) * -40 : 0}px)`); cls(caps[1], "dark", s === 2 || prev === 2);
    const bar = s === 2 ? out(e(3050, 3400)) : prev === 2 ? bye : 0; show(E.bar, bar); set(E.bar, "transform", `translate(-50%, ${(1 - bar) * 60}px)`);
    // 3 簽到：一格一格按，過 7:30 就算遲到
    const v3 = on(3, 350, 450); show(E.sign, v3); if (v3) {
      const sec = 53 + Math.min(9, Math.max(0, Math.floor((t3 - 900) / 230)));
      text(E.time, sec < 60 ? `07:29:${sec}` : `07:30:0${sec - 60}`); text(E.rule, sec < 60 ? "7:30 前算準時" : "現在簽到算遲到"); text(E.sum, `已簽到 ${14 + taps} / 30`); set(prog, "width", `${(14 + taps) / .3}%`);
    }
    // 4 投票：三個大按鈕輪流被按 → 變成三條長條，票數往右跑
    const v4 = on(4, 350, 350), t4 = T(4), cast = t4 < 1000 ? 0 : Math.min(8, Math.floor((t4 - 1000) / 170) + 1), hit = s === 4 && cast && t4 < 2360 ? [0, 1, 0, 0, 2, 0, 1, 0][cast - 1] : -1;
    show(E.vq, v4); text(voted, t4 > 2500 ? "投票結束" : `已投 ${22 + cast} / 30`);
    const turn = io(at(4, 2500, 3000)), g4 = out(at(4, 2950, 3850));
    opts.forEach((n, i) => {
      const x = s === 4 ? out(e(300 + i * 90, 800 + i * 90)) : prev === 4 ? bye : 0; show(n, x); if (!x) return;
      const R = L.col[i].map((v, j) => mix(v, L.row[i][j], turn)); px(n, { left: R[0], top: R[1], width: R[2], height: R[3] });
      set(n, "transform", `translateY(${s === 4 ? (1 - x) * 160 : 0}px) scale(${i === hit ? .97 : 1})`); cls(n, "hit", i === hit); cls(n, "fin", turn > .5);
      const [fill, name, num] = n.children, v = VOTE[i][1]; set(fill, "width", `${v / .3 * g4}%`); set(name, "left", `${mix(50, L.tall ? 5 : 3, turn)}%`); set(name, "transform", `translate(${mix(-50, 0, turn)}%, -50%)`);
      set(num, "opacity", String(at(4, 2900, 3100))); text(num, `${Math.round(v * g4)} 票・${Math.round(v / .3 * g4)}%`);
    });
    // 5 聯絡簿：整個畫面是一本，封面往上翻開，再一條一條寫上去
    const drop = s === 5 ? out(e(0, 480)) : 0, lift = s === 5 ? io(e(950, 1850)) : 1; show(E.book, s === 5 ? (c > 480 ? 1 : 0) : prev === 5 ? bye : 0);
    show(E.cover, s === 5 && lift < 1 ? 1 : 0); set(E.cover, "transform", `translateY(${(drop - 1) * 100}%) perspective(${L.h * 2.4}px) rotateX(${lift * 100}deg)`);
    todo.forEach((n, i) => { const x = at(5, 1750 + i * 330, 2250 + i * 330); set(n.lastElementChild, "clipPath", x === 1 ? "none" : `inset(-10% ${100 - x * 100}% -10% 0)`); set(n.firstElementChild, "opacity", String(cl(x * 5))); });
    // 6 評分：五顆大星星，手指滑過去就亮
    const v6 = on(6, 350); show(E.rq, v6); show(starBox, on(6, 250)); show(E.send, v6);
    stars.forEach((n, i) => { const pop = s === 6 ? e(250 + i * 70, 650 + i * 70) : 1, x = at(6, 1000 + i * 150, 1200 + i * 150), w = at(6, 2480 + i * 70, 2860 + i * 70); cls(n, "on", x > .3); set(n, "transform", `translateY(${-Math.sin(w * Math.PI) * 16}%) scale(${(pop < 1 ? Math.max(0, back(pop)) : 1) * (1 + Math.sin(x * Math.PI) * .14)})`); });
    cls(E.send, "can", T(6) > 1750 && T(6) < 2450); text(E.send, T(6) > 2450 ? "已送出" : "送出");
    // 7 外觀：座位和時鐘一起換上五種風格
    const v7 = on(7, 350, 450); show(E.panel, on(7, 100, 500)); show(E.now, v7);
    // 8 手機傳出去，白色從手機一路擴到整個畫面，通知一個字一個字出現
    const p8 = s === 8 ? out(e(250, 850)) : prev === 8 ? bye : 0, go8 = s === 8 ? io(e(1750, 2350)) : 1, fly = 1 - go8;
    show(E.phone, p8); set(E.phone, "transform", `translate(${L.shift[0] * fly}px, ${L.shift[1] * fly + (s === 8 ? (1 - p8) * L.h * .6 : 0)}px) rotate(${s === 8 ? (1 - p8) * 10 : 0}deg)`);
    set(typed, "clipPath", `inset(0 ${(1 - at(8, 850, 1450)) * 100}% 0 0)`); set(pbtn, "transform", s === 8 && c > 1600 && c < 1780 ? "scale(.9)" : "none");
    const w8 = s === 8 ? e(1700, 2350) : prev === 8 ? bye : 0; show(E.white, s === 8 ? (w8 ? 1 : 0) : w8);
    if (s === 8) set(E.white, "clipPath", w8 === 1 ? "none" : `circle(${io(w8) * Math.hypot(L.W, L.h)}px at ${L.phone[0] + L.shift[0] * fly}px ${L.phone[1] + L.shift[1] * fly}px)`);
    show(E.msg, s === 8 ? (c > 2000 ? 1 : 0) : prev === 8 ? bye : 0);
    msg.forEach((n, i) => { const x = at(8, 2050 + i * 45, 2380 + i * 45); set(n, "opacity", String(cl(x * 2))); set(n, "transform", x === 1 ? "none" : `scale(${.5 + back(x) * .5})`); });

    // 手指按下去的圈圈
    let P = null; const press = (t, x, y) => { if (c >= t - 60 && c < t + 320) P = [x, y, cl((c - t + 60) / 380)]; };
    if (s === 1 && c > 1680 && c < 2400) P = [cur[A][0], cur[A][1], .35];
    if (s === 3) for (let k = 0; k < 8; k++) { const p = L.sign[swap(k + 14)]; press(900 + k * 230, p[0], p[1]); }
    if (s === 4) for (let k = 0; k < 8; k++) { const o = L.col[[0, 1, 0, 0, 2, 0, 1, 0][k]]; press(1000 + k * 170, o[0] + o[2] / 2, o[1] + o[3] * .72); }
    if (s === 6) { for (let i = 0; i < 5; i++) press(1040 + i * 150, L.st[i][0], L.st[i][1]); press(2380, L.W / 2, L.sendY); }
    if (s === 8) press(1660, L.phone[0] + L.shift[0], L.phone[1] + L.shift[1]);
    if (P) { set(E.tap, "opacity", String(1 - P[2])); set(E.tap, "transform", `translate(${P[0] - 40}px, ${P[1] - 40}px) scale(${.4 + out(P[2]) * .8})`); } else set(E.tap, "opacity", "0");
  }

  // ---------- 滑一次走一段 ----------
  function go(n) {
    n = Math.max(0, Math.min(N, n));
    if (n === s && !raf) return;
    cancelAnimationFrame(raf); raf = 0; cur.forEach((v, i) => { from[i] = [...v]; }); prev = s === n ? -1 : s; s = n; t0 = performance.now();
    if (calm.matches) { prev = -1; c = 1e9; draw(); return; }
    const run = (now) => { c = Math.max(0, now - t0); raf = c < D[s] ? requestAnimationFrame(run) : 0; draw(); };
    raf = requestAnimationFrame(run); c = 0; draw();
  }
  Motion.swipe({ on: () => story.offsetParent, busy: () => !!raf, end: (dir) => (dir > 0 ? s === N : s === 0), go: (dir) => go(s + dir), side: true });
  $("#st-dots").addEventListener("click", (e) => { const d = e.target.closest("button"); if (d) { scrollTo({ top: 0 }); go(d.dataset.dir ? s + Number(d.dataset.dir) : Number(d.dataset.i) + 1); } });
  addEventListener("hashchange", () => { if ((location.hash || "#home") === "#home") { cancelAnimationFrame(raf); raf = 0; s = 0; prev = -1; c = 1e9; measure(); } });
  // 上方列跟著頁面顏色走，往下捲才變回白色
  const top = () => document.body.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", top, { passive: true }); top();
  addEventListener("resize", measure);
  const ro = new ResizeObserver(measure); [hero, stage, caps[0], caps[7]].forEach((n) => ro.observe(n)); // 換頁回來、字型載好、按鈕改變時重新量
  const tick = () => { const d = new Date(); $(".x-clock").textContent = `${String(d.getHours()).padStart(2, "0")} : ${String(d.getMinutes()).padStart(2, "0")}`; };
  tick(); setInterval(tick, 10000);
  measure();
})();
