// 首頁捲動故事：畫面停在中間，往下滑時大屏照進度一步一步變化（v0.9.94）
// 所有畫面都只由「滑到哪裡」決定，往回滑就會倒回去
(() => {
  const C = window.CONTENT.home, $ = (s) => document.querySelector(s);
  const story = $("#story"); if (!story) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NAMES = "小明 小美 小華 小安 小晴 小宇 小傑 小婷 小凱 小雯 小豪 小琪 小翔 小潔 小軒 小涵 小偉 小玲 小恩 小雅 小哲 小萱 小睿 小彤".split(" ");
  const HOPS = [3, 14, 7, 20, 1, 16, 10, 22, 5, 12, 8], LATE = [9, 18], N = C.story.length;
  $("#screen").innerHTML = `
    <i class="skin s1"></i><i class="skin s2"></i><i class="skin s3"></i>
    <div class="d-seats"><b class="d-podium">講台</b>${NAMES.map((n, i) => `<div class="d-seat ${i % 2 ? "g" : ""}"><small>${i + 1}</small><b>${n}</b></div>`).join("")}</div>
    <div class="d-side"><b class="d-clock">10:00</b><span>數學課</span><p id="d-count"></p></div>
    <div class="d-pick"><small>抽到</small><b>9 號 小凱</b></div>
    <div class="d-sheet d-vote"><h4>校外教學去哪裡？</h4>${[["海生館", 62], ["科工館", 24], ["動物園", 14]].map(([t, v]) => `<div class="d-bar"><span>${t}</span><i><em data-v="${v}"></em></i><b></b></div>`).join("")}</div>
    <div class="d-sheet d-diary"><h4>今天的聯絡簿</h4>${["數學習作第 32 到 34 頁", "英語第 5 課單字小考", "明天帶水彩和畫紙", "回條給家長簽名"].map((t, i) => `<p><span>${i + 1}. ${t}</span></p>`).join("")}</div>
    <div class="d-sheet d-rate"><h4>這節課表現得怎麼樣？</h4><div class="d-stars">★★★★★<i>★★★★★</i></div><p>數學課，第 2 節</p></div>
    <div class="d-note"><svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 1 6 6v4l2 3H4l2-3V9a6 6 0 0 1 6-6zM10 19h4"/></svg><span>請第 5 組到辦公室搬作業</span></div>`;
  $("#st-caps").innerHTML = C.story.map(([t, d]) => `<div class="st-cap"><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`).join("");
  $("#st-dots").innerHTML = C.story.map(([t], i) => `<button type="button" data-i="${i}" aria-label="${esc(t)}"></button>`).join("");
  const q = (s) => [...document.querySelectorAll(s)];
  const seats = q(".d-seat"), names = q(".d-seat b"), caps = q(".st-cap"), dots = q("#st-dots button"), bars = q(".d-bar"), lines = q(".d-diary p span"), skins = q(".skin");
  const stage = $("#stage"), hero = $("#st-hero"), device = $("#device"), phone = $("#phone"), pick = $(".d-pick"), note = $(".d-note"), count = $("#d-count"), msg = $("#p-msg span"), btn = $("#p-btn"), plane = $("#p-plane");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const cl = (x) => Math.max(0, Math.min(1, x)), ease = (x) => 1 - Math.pow(1 - x, 3);
  const set = (el, k, v) => { if (el["_" + k] !== v) { el["_" + k] = v; el.style[k] = v; } };
  const cls = (el, c, on) => { if (el["_" + c] !== on) { el["_" + c] = on; el.classList.toggle(c, on); } };
  const text = (el, v) => { if (el._t !== v) { el._t = v; el.textContent = v; } };
  let step = 1, drop = 0, plan = 0;
  function measure() {
    step = stage.offsetHeight * .8;
    story.style.height = `${stage.offsetHeight + step * (N + .75)}px`;
    drop = hero.offsetTop + hero.offsetHeight + 24 - device.offsetTop; // 一開始大屏排在標題下面
    draw();
  }
  function draw() {
    plan = 0;
    if (!story.offsetParent) return;
    const t = Math.max(0, (stage.getBoundingClientRect().top - story.getBoundingClientRect().top) / step);
    // k(i)：第 i 段動作做到哪裡；out(i)：第 i 段收起來沒；第 1 段從 t=1 開始
    const k = (i) => { const x = cl((t - i - .05) / .6); return calm.matches ? (x > .2 ? 1 : 0) : x; };
    const out = (i) => (i === N ? 0 : cl((t - i - .84) / .16)), show = (i) => cl((t - i) / .14) * (1 - out(i));
    const now = Math.min(N, Math.floor(t));
    if (stage.dataset.s !== String(now)) stage.dataset.s = now;
    // 開場
    const h = cl(t / .55), mv = ease(cl(t / .95));
    set(hero, "opacity", String(1 - h)); set(hero, "transform", `translateY(${-h * 60}px)`); set(hero, "visibility", h === 1 ? "hidden" : "visible");
    const ph = k(8);
    set(device, "transform", `translate(${-ease(cl(ph * 3)) * 6}%, ${(1 - mv) * drop}px)`);
    caps.forEach((c, i) => { const v = show(i + 1); set(c, "opacity", String(v)); set(c, "transform", `translateY(${(1 - cl((t - i - 1) / .14)) * 36 - out(i + 1) * 36}px)`); set(c, "visibility", v ? "visible" : "hidden"); });
    dots.forEach((d, i) => cls(d, "on", now === i + 1));
    // 1 座位表：名字一個一個寫上去
    const a = k(1); names.forEach((n, i) => { const x = cl(a * 1.6 - i / 24 * .6 - .0); set(n, "opacity", String(x)); set(n, "transform", `translateY(${(1 - ease(x)) * 60}%)`); });
    // 2 選號：亮框跳來跳去，最後停在 9 號
    const b = k(2), o2 = out(2), hop = b > 0 && o2 < 1 ? HOPS[Math.min(HOPS.length - 1, Math.floor(b * 1.25 * HOPS.length))] : -1, won = b >= .8 ? ease((b - .8) / .2) * (1 - o2) : 0;
    set(pick, "opacity", String(cl(won * 1.5))); set(pick, "transform", `translate(-50%,-50%) scale(${.5 + won * .5})`);
    // 3 簽到
    const c = k(3), o3 = out(3), arrived = o3 < 1 ? Math.round(c * 24) : 0;
    seats.forEach((s, i) => { cls(s, "hot", i === hop); cls(s, "ok", i < arrived && !LATE.includes(i)); cls(s, "late", i < arrived && LATE.includes(i)); });
    text(count, now === 3 ? `已到 ${arrived}／24` : "");
    // 4 投票
    const up = (i) => 1 - ease(cl((t - i) / .22)) + out(i);
    set($(".d-vote"), "transform", `translateY(${up(4) * 101}%)`);
    const v = cl((k(4) - .15) / .85); bars.forEach((r) => { const em = r.querySelector("em"), n = Math.round(em.dataset.v * ease(v)); set(em, "width", n + "%"); text(r.querySelector("b"), n + "%"); });
    // 5 聯絡簿
    set($(".d-diary"), "transform", `translateY(${up(5) * 101}%)`);
    const w = cl((k(5) - .15) / .85) * lines.length; lines.forEach((l, i) => set(l, "clipPath", `inset(0 ${(1 - cl(w - i)) * 100}% 0 0)`));
    // 6 評分
    set($(".d-rate"), "transform", `translateY(${up(6) * 101}%)`); set($(".d-stars i"), "width", `${cl((k(6) - .2) / .8) * 100}%`);
    // 7 外觀：一層一層從角落展開
    const s = k(7) * 3, back = 1 - out(7); skins.forEach((x, i) => { set(x, "clipPath", `circle(${ease(cl(s - i)) * 125}% at 0% 100%)`); set(x, "opacity", String(back)); });
    cls(stage, "night", s > 2.5 && back > .5 && t < 8);
    // 8 手機傳通知
    set(phone, "transform", `translateX(${(1 - ease(cl(ph * 3))) * 160}%) rotate(${-8 + (1 - cl(ph * 3)) * 20}deg)`); set(phone, "opacity", String(cl(ph * 6)));
    set(msg, "clipPath", `inset(0 ${(1 - cl((ph - .3) / .2)) * 100}% 0 0)`);
    set(btn, "transform", ph > .52 && ph < .6 ? "scale(.9)" : "none");
    const f = cl((ph - .56) / .24); set(plane, "opacity", f > 0 && f < 1 ? "1" : "0");
    set(plane, "transform", `translate(${-f * device.offsetWidth * .36}px, ${-Math.sin(f * Math.PI / 2) * device.offsetHeight * .76}px) rotate(${-f * 60}deg)`);
    set(note, "transform", `translate(-50%, ${(ease(cl((ph - .78) / .2)) - 1) * 260}%)`);
  }
  // 故事後面的區塊：滑進畫面時跟著上來
  function rise() {
    const vh = innerHeight, end = document.documentElement.scrollHeight - vh;
    q("[data-rise], #plan-cards .plan-card, .soon-item").forEach((el) => {
      if (!el.offsetParent) return;
      const y = el.getBoundingClientRect().top - (el._y || 0), doc = y + scrollY;
      // 一打開就看得到的不用動；靠近頁尾的要保證滑到底時已經完整出現
      const range = Math.max(1, Math.min(vh * .4, vh - (doc - end)));
      const x = calm.matches || doc < vh * .95 ? 1 : ease(cl((vh - y) / range));
      el._y = (1 - x) * 90; set(el, "transform", x === 1 ? "none" : `translateY(${el._y}px)`); set(el, "opacity", String(.15 + x * .85));
    });
  }
  const ask = () => { if (!plan) plan = requestAnimationFrame(() => { draw(); rise(); }); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("hashchange", () => setTimeout(ask));
  addEventListener("resize", () => { measure(); rise(); });
  new ResizeObserver(() => { measure(); rise(); }).observe(hero); // 換頁回來、字型載好、按鈕改變時重新量
  $("#st-dots").addEventListener("click", (e) => { const d = e.target.closest("button"); if (d) scrollTo({ top: story.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top) + (Number(d.dataset.i) + 1.72) * step, behavior: calm.matches ? "auto" : "smooth" }); });
  const tick = () => { const d = new Date(); $(".d-clock").textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  tick(); setInterval(tick, 10000);
  measure(); rise();
})();
