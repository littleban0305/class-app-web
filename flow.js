// 訂購、填寫／編輯資料（v0.9.99）：跟首頁一樣，滑一次進一題；沒填好會停在原地提醒
window.Flow = (() => {
  const T = window.CONTENT.flow, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const all = {};
  // opt.check(step)：回傳提醒文字（沒問題就回空字串）；opt.save()：現在能不能直接儲存；opt.enter(step)：進到這一題時
  function make(root, opt = {}) {
    const $ = (s) => root.querySelector(s), form = $("form"), msg = $(".fl-bar .msg"), dots = $(".fl-dots"), prev = $(".fl-prev"), next = $(".fl-next"), send = $(".fl-bar [type=submit]"), count = $(".fl-count");
    const list = () => [...root.querySelectorAll(".fs")].filter((x) => !x.hidden);
    let cur = list()[0], until = 0, timer = 0;
    form.noValidate = true; prev.setAttribute("aria-label", T.prev); next.querySelector("span").textContent = T.next;
    const at = () => Math.max(0, list().indexOf(cur));
    // 這一題比畫面高時，下緣淡出，提醒還能往下捲
    const more = () => cur.classList.toggle("more", cur.scrollTop + cur.clientHeight < cur.scrollHeight - 6);
    root.querySelectorAll(".fs").forEach((x) => { x.addEventListener("scroll", more, { passive: true }); new ResizeObserver(more).observe(x); });
    function draw() {
      const L = list(); if (!L.includes(cur)) cur = L[0]; const i = L.indexOf(cur), last = i === L.length - 1;
      root.querySelectorAll(".fs").forEach((x) => { const on = x === cur; x.classList.toggle("on", on); x.classList.toggle("past", !on && !!(x.compareDocumentPosition(cur) & 4)); x.inert = !on; });
      root.dataset.tone = cur.dataset.tone; root.dataset.at = cur.dataset.step; root.classList.toggle("last", last); requestAnimationFrame(more);
      prev.hidden = !i; next.hidden = last; send.hidden = !(last || (opt.save && opt.save()));
      count.textContent = `${i + 1} / ${L.length}`; count.setAttribute("aria-label", T.count.replace("{n}", i + 1).replace("{t}", L.length));
      if (dots.children.length !== L.length) dots.innerHTML = L.map((x, k) => `<button type="button" data-k="${k}"></button>`).join("");
      [...dots.children].forEach((d, k) => { d.classList.toggle("on", k <= i); d.setAttribute("aria-label", T.count.replace("{n}", k + 1).replace("{t}", L.length)); if (k === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
    }
    // 這一題哪裡還沒填好
    function wrong(step) {
      const bad = [...step.querySelectorAll("input, select, textarea")].find((x) => !x.checkValidity() || (x.required && x.type !== "checkbox" && !x.value.trim()));
      if (bad) {
        const name = bad.closest("label") && bad.closest("label").querySelector("span");
        return [bad.type === "checkbox" ? bad.dataset.need || T.agree : (bad.value.trim() ? T.bad : T.need).replace("{x}", name ? name.textContent.replace(/（.*）/, "") : ""), bad];
      }
      const m = opt.check ? opt.check(step) : ""; return m ? [m, null] : null;
    }
    function stop([text, el]) {
      msg.textContent = text; cur.classList.remove("shake"); void cur.offsetWidth; cur.classList.add("shake");
      until = performance.now() + 350; if (el) { el.focus({ preventScroll: true }); if (cur.scrollHeight > cur.clientHeight + 6) el.scrollIntoView({ block: "center" }); }
    }
    function move(to) {
      const was = at(), dir = list().indexOf(to) >= was ? 1 : -1; if (to === cur) return;
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      msg.textContent = ""; cur.classList.remove("shake"); cur = to; cur.scrollTop = 0; play(dir);
    }
    function play(dir) {
      root.style.setProperty("--dir", dir); root.classList.remove("go"); void root.offsetWidth; root.classList.add("go");
      if (opt.enter) opt.enter(cur); draw(); until = performance.now() + 620; clearTimeout(timer);
      timer = setTimeout(() => {
        root.classList.remove("go");
        // 用電腦時直接把游標放進輸入框；手機不要突然跳出鍵盤
        const f = cur.querySelector("input:not([type=checkbox]):not([type=radio]), textarea");
        if (f && !f.value && root.offsetParent && matchMedia("(hover: hover) and (pointer: fine)").matches && !document.querySelector(".modal-backdrop:not([hidden])")) f.focus({ preventScroll: true });
      }, 1100);
    }
    // 往前跳很多題時，中間有沒填好的就停在那一題
    function go(n) {
      const L = list(), i = at(); n = Math.max(0, Math.min(L.length - 1, n));
      for (let k = i; k < n; k++) { const w = wrong(L[k]); if (w) { if (k !== i) move(L[k]); stop(w); return; } }
      move(L[n]);
    }
    next.addEventListener("click", () => go(at() + 1)); prev.addEventListener("click", () => go(at() - 1));
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-k]"), j = e.target.closest("[data-go]");
      if (d) go(Number(d.dataset.k)); if (j) { const to = root.querySelector(`.fs[data-step="${j.dataset.go}"]`); if (to && !to.hidden) move(to); }
    });
    form.addEventListener("input", () => { msg.textContent = ""; });
    form.addEventListener("change", () => setTimeout(draw));
    form.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229 || !e.target.matches("input, select")) return;
      e.preventDefault(); if (!e.target.list && at() < list().length - 1) go(at() + 1); // 學校欄的 Enter 是在選建議清單
    });
    // 送出前從第一題檢查到最後一題
    form.addEventListener("submit", (e) => {
      for (const x of list()) { const w = wrong(x); if (w) { e.preventDefault(); e.stopImmediatePropagation(); move(x); stop(w); return; } }
    }, true);
    Motion.swipe({ on: () => root.offsetParent && !form.hidden, busy: () => performance.now() < until, end: (dir) => (dir > 0 ? at() === list().length - 1 : at() === 0), go: (dir) => go(at() + dir) });
    return { open() { cur = list()[0]; msg.textContent = ""; play(1); }, draw, get step() { return cur.dataset.step; } };
  }
  return { make: (name, root, opt) => (all[name] = make(root, opt)), get: (name) => all[name] };
})();
