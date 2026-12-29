// 進場動畫、數字跳動、完成畫面（v0.9.95）：都照時間播，滑多快都看得到完整動作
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
  return {
    count,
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
