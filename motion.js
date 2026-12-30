// 進場動畫、數字跳動、完成畫面（v0.9.95～99）：都照時間播，滑多快都看得到完整動作
window.Motion = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const money = (n) => "NT$" + Math.round(n).toLocaleString("zh-TW");
  // 數字從 from 跳到 to
  function count(el, from, to, ms = 700) {
    const id = (el._c = (el._c || 0) + 1), t0 = performance.now();
    if (calm.matches || from === to) { el.textContent = money(to); return; }
    const run = (now) => {
      if (el._c !== id) return;
      const x = Math.max(0, Math.min(1, (now - t0) / ms));
      el.textContent = money(from + (to - from) * (1 - Math.pow(1 - x, 3)));
      if (x < 1) requestAnimationFrame(run);
    };
    run(t0);
  }
  const io = new IntersectionObserver((list) => list.forEach((x) => {
    if (!x.isIntersecting) return;
    io.unobserve(x.target); x.target.classList.add("in");
    x.target.querySelectorAll("[data-n]").forEach((n) => count(n, 0, Number(n.dataset.n), 900));
  }), { threshold: .12 });
  // 展示牆：滑鼠移上去再演一次
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest && e.target.closest(".tile.in"); if (!t || t.contains(e.relatedTarget) || calm.matches) return;
    if (t.getAnimations({ subtree: true }).some((a) => a.playState === "running")) return; // 還在演就不打斷
    t.classList.add("again"); void t.offsetWidth; t.classList.remove("again");
  });
  // 依瀏覽器實際剩下的高度（扣掉分頁列、網址列、書籤列）縮放首頁故事和逐題表單；太矮時整個等比縮小，不會被切掉
  const root = document.documentElement, probe = document.createElement("i");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none"; document.body.append(probe);
  const fit = () => {
    const h = probe.offsetHeight, phone = innerWidth <= 760, flat = phone && h <= 480 && innerWidth > h, nav = document.body.classList.contains("no-nav") ? 0 : flat ? 52 : 70, bars = phone ? 60 + nav : 68, form = flat ? 60 : bars, // 手機橫拿時選單變矮，填資料時收起來
       ck = document.querySelector(".cookie:not(.bye)");
    const low = ck && (h <= 800 || innerWidth <= 1000) ? ck.offsetHeight + 20 : 0, z = (need, min) => Math.max(min, Math.min(1, need)).toFixed(3);
    root.style.setProperty("--ck", `${low}px`); root.style.setProperty("--zs", z((h - bars - low) / (phone ? 540 : 500), .55)); root.style.setProperty("--zf", z((h - form) / (flat ? 400 : phone ? 560 : 590), flat ? .7 : phone ? .8 : .55));
  };
  new ResizeObserver(fit).observe(probe); addEventListener("resize", fit);
  new MutationObserver(fit).observe(document.body, { childList: true, attributes: true, attributeFilter: ["class"] }); fit();
  return {
    count,
    // 滑一次走一步（首頁故事、訂購、填資料共用）：on 正在這一頁、busy 動畫中、end(方向) 已經到底、go(方向) 走一步
    swipe({ on, busy, end, go, side }) {
      const lock = () => document.body.classList.contains("lock"), here = () => on() && scrollY <= 1 && !lock();
      // 裡面有可以捲的區塊時先捲它，捲到底再滑一次才換
      const inner = (el, dir) => { for (; el && el !== document.body; el = el.parentElement) { if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 1)) return true; } return false; };
      // 滾輪／觸控板：同一次滑動（包含後面的慣性）只算一次；播放中的滑動不算
      let g = "", last = 0, lastD = 0, ended = 0;
      addEventListener("wheel", (e) => {
        if (!on() || lock() || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        const now = performance.now(), d = e.deltaY, a = Math.abs(d), b = Math.abs(lastD), dir = Math.sign(d);
        if (busy()) ended = now;
        const again = now - last > 140 || dir !== Math.sign(lastD) || (a > b * 1.5 && a > 12) || (a >= 100 && a === b && now - ended > 250);
        last = now; lastD = d;
        if (busy()) g = "used"; else if (again) g = scrollY > 1 || (dir > 0 && end(1)) ? "page" : "step";
        if (scrollY <= 1 && !busy() && inner(e.target, dir)) { g = "used"; return; }
        if (scrollY > 1 || g === "page") return; // 走完了，後面照平常捲
        e.preventDefault();
        if (g === "step") { g = "used"; go(dir); }
      }, { passive: false });
      // 手指
      let y0 = 0, x0 = 0, mode = "";
      addEventListener("touchstart", (e) => { mode = here() && e.touches.length === 1 ? "wait" : ""; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
      addEventListener("touchmove", (e) => {
        if (!mode) return;
        const d = y0 - e.touches[0].clientY, dx = x0 - e.touches[0].clientX;
        if (mode === "wait") {
          if (Math.abs(d) < 3 && Math.abs(dx) < 3) return;
          if (side && Math.abs(dx) > Math.abs(d)) mode = "side"; // 左右滑：往左滑下一個，往右滑上一個
        }
        if (mode === "side") {
          if (e.cancelable) e.preventDefault();
          if (Math.abs(dx) > 40) { mode = "used"; if (!busy() && !end(Math.sign(dx))) go(Math.sign(dx)); }
          return;
        }
        if (mode === "wait") {
          if (!busy() && (end(Math.sign(d)) || inner(e.target, Math.sign(d)))) { mode = ""; return; }
          mode = "step";
        }
        if (e.cancelable) e.preventDefault();
        if (mode === "step" && Math.abs(d) > 28 && Math.abs(d) > Math.abs(x0 - e.touches[0].clientX)) { mode = "used"; if (!busy()) go(Math.sign(d)); }
      }, { passive: false });
      addEventListener("keydown", (e) => {
        const dir = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, ...(side ? { ArrowRight: 1, ArrowLeft: -1 } : {}) }[e.key];
        if (!dir || !here() || e.target.closest("input, textarea, select") || (e.key === " " && e.target.closest("button, a"))) return;
        if (!busy() && end(dir)) return;
        e.preventDefault(); if (!busy() && !e.repeat) go(dir);
      });
    },
    // 聯絡簿翻頁：跟大屏一樣，繞著上方裝訂條翻過去
    flip(panel, draw, n) {
      const old = panel.querySelector(".diary-card").cloneNode(true); draw();
      const now = panel.querySelector(".diary-card"); if (calm.matches || !now) return;
      const page = n > 0 ? old : now.cloneNode(true); if (n < 0) { const under = old; under.className += " flip under"; panel.append(under); }
      page.className += " flip"; page.setAttribute("aria-hidden", "true"); page.inert = true; panel.append(page);
      const a = page.animate(n > 0 ? [{ transform: "perspective(1400px) rotateX(0)" }, { transform: "perspective(1400px) rotateX(96deg)" }] : [{ transform: "perspective(1400px) rotateX(96deg)" }, { transform: "perspective(1400px) rotateX(0)" }], { duration: 480, easing: n > 0 ? "cubic-bezier(.5,0,.75,.4)" : "cubic-bezier(.23,1,.32,1)", fill: "forwards" });
      a.finished.catch(() => {}).then(() => panel.querySelectorAll(".flip").forEach((x) => x.remove()));
    },
    // 分頁的黃底從舊位置滑到新位置
    slide(box, was) {
      const on = box.querySelector(".side-tab.active"); if (!on || calm.matches || !was.width) return;
      const now = on.getBoundingClientRect();
      const pill = document.createElement("i"); pill.className = "side-pill"; on.prepend(pill);
      pill.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)`, width: `${was.width}px`, height: `${was.height}px` }, { transform: "none", width: `${now.width}px`, height: `${now.height}px` }], { duration: 380, easing: "cubic-bezier(.3,1.3,.4,1)" });
    },
    // 進到畫面裡才開始播；同一批依序播
    watch(els) { [...els].forEach((el, i) => { el.classList.remove("in"); el.classList.add("mo"); el.style.setProperty("--i", i); io.observe(el); }); },
    // 送出成功：色塊從按鈕擴散開、打勾，畫面蓋住時換頁
    done(text, from, next) {
      const r = from.getBoundingClientRect(), box = document.createElement("div");
      box.className = "done"; box.setAttribute("role", "status");
      box.style.setProperty("--x", `${r.left + r.width / 2}px`); box.style.setProperty("--y", `${r.top + r.height / 2}px`);
      box.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="M30 52l14 14 27-31"/></svg><b></b>`;
      box.querySelector("b").textContent = text; document.body.append(box);
      setTimeout(next, calm.matches ? 300 : 1250);
      setTimeout(() => box.classList.add("bye"), calm.matches ? 500 : 1450);
      setTimeout(() => box.remove(), calm.matches ? 520 : 1950);
    }
  };
})();
