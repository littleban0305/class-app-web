// 班級軟體網站 v0.0.1
// 頁面用網址 # 切換（跟 ShareACC 一樣一頁式），Firebase 用 compat 版
(() => {
  const C = window.CONTENT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const get = (path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), C);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = (text) => { const t = $("#toast"); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600); };
  const fmtDate = (d) => d ? `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}` : "-";
  const toDate = (v) => (v && v.toDate ? v.toDate() : v ? new Date(v) : null);
  const money = (n) => "NT$" + Number(n).toLocaleString("zh-TW");


  // 功能介紹的示意動畫（SVG＋CSS 動畫，只有中間那張會動）
  const INK = "#272343";
  const T = (x, y, t, size, fill, extra = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Fredoka, 'Chiron GoRound TC', sans-serif" font-weight="700" font-size="${size}" fill="${fill}" ${extra}>${t}</text>`;
  const starPath = (x, y, r) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? "L" : "M") + (x + rr * Math.cos(a)).toFixed(1) + " " + (y + rr * Math.sin(a)).toFixed(1); } return d + "Z"; };
  // 圓角游標（尖端在 0,0）
  const cursor = `<path d="M2.2 2.4C1.6.9 3 -.4 4.5.3l14.6 6.9c1.6.8 1.3 3-.4 3.4l-5.9 1.4c-.6.1-1 .5-1.2 1.1l-2.4 5.6c-.7 1.6-3 1.5-3.5-.2z" fill="#fff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const seatBox = (x, y, n, g, extra = "") => `<rect x="${x}" y="${y}" width="28" height="28" rx="8" fill="${g ? "#FFE1EC" : "#DCEBFF"}" stroke="${g ? "#F4B7CB" : "#B5CDF0"}" stroke-width="2.5" ${extra}/>${T(x + 14, y + 19.5, n, 14, INK)}`;
  const ART = {
    // 座位表：滑鼠移到 5 號 → 亮黃框 → 跳出同學資料
    seats: `<rect x="20" y="8" width="160" height="114" rx="14" fill="#E3F4F4"/>
      <rect x="66" y="16" width="68" height="15" rx="7.5" fill="#fff"/>${T(100, 27.5, "講台", 10, INK)}` +
      [[1,0,0],[2,1,0],[3,2,0],[4,0,1],[5,1,1],[6,2,1]].map(([n, c, r]) => seatBox(44 + c * 40, 40 + r * 38, n, n % 2 === 0, n === 5 ? 'class="a-seat5"' : "")).join("") +
      `<rect class="a-seat-dim" x="20" y="8" width="160" height="114" rx="14" fill="#000"/>
      <g class="a-seat-card">
        <clipPath id="seatcardclip"><rect x="44" y="31" width="112" height="66" rx="11"/></clipPath>
        <g clip-path="url(#seatcardclip)">
          <rect x="44" y="31" width="112" height="66" fill="#fff"/>
          <rect x="44" y="31" width="112" height="30" fill="#DCEBFF"/>
          <circle cx="62" cy="46" r="10" fill="#fff" stroke="#9a97b8" stroke-width=".8"/>${T(62, 50.5, "5", 12, INK)}
          <text x="78" y="51" font-family="'Chiron GoRound TC', sans-serif" font-weight="800" font-size="13" fill="${INK}">小華</text>
          <path d="M141 42.5l7 7M148 42.5l-7 7" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
          <rect class="a-btn-a" x="54" y="69" width="43" height="20" rx="10" fill="#FFE58A"/>
          <rect x="54" y="69" width="43" height="20" rx="10" fill="none" stroke="#9a97b8" stroke-width="1"/>
          <circle cx="66" cy="79" r="4" fill="none" stroke="${INK}" stroke-width="1"/><path d="M64.3 81.2q1.7-1.4 3.4 0" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/><circle cx="64.6" cy="78" r=".6" fill="${INK}"/><circle cx="67.4" cy="78" r=".6" fill="${INK}"/>
          <text x="73" y="82.5" font-family="'Chiron GoRound TC', sans-serif" font-weight="800" font-size="9" fill="${INK}">不乖</text>
          <rect class="a-btn-b" x="103" y="69" width="43" height="20" rx="10" fill="#FFE58A"/>
          <rect x="103" y="69" width="43" height="20" rx="10" fill="none" stroke="#9a97b8" stroke-width="1"/>
          <circle cx="115" cy="79" r="4" fill="none" stroke="${INK}" stroke-width="1"/><path d="M115 76.6v2.6l1.8 1" fill="none" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>
          <text x="122" y="82.5" font-family="'Chiron GoRound TC', sans-serif" font-weight="800" font-size="9" fill="${INK}">遲到</text>
        </g>
        <rect x="44" y="31" width="112" height="66" rx="11" fill="none" stroke="#9a97b8" stroke-width=".8"/>
      </g>
      <g class="a-seat-cur">${cursor}</g>`,
    // 選號（跟大屏一樣）：按黃色選號鈕 → 下方跳出「要抽幾個人」→ 開始選號 → 座位亂跳 → 停在一個人 → 取消選取
    pick: (() => {
      const pos = (n) => [22 + ((n - 1) % 4) * 22, 34 + Math.floor((n - 1) / 4) * 22];
      let g = `<rect x="8" y="6" width="184" height="118" rx="12" fill="#E3F4F4"/>
        <rect x="14" y="12" width="98" height="64" rx="9" fill="rgba(255,255,255,.6)"/>
        <rect x="45" y="16" width="36" height="10" rx="5" fill="#fff"/>${T(63, 23.5, "講台", 6, INK)}`;
      for (let n = 1; n <= 8; n++) {
        const [x, y] = pos(n), girl = [2, 4, 5, 7].includes(n);
        g += `<rect x="${x}" y="${y}" width="18" height="18" rx="5" fill="${girl ? "#FFE1EC" : "#DCEBFF"}" stroke="${girl ? "#F4B7CB" : "#B5CDF0"}" stroke-width="1.5"/>`;
        g += `<rect class="a-pk a-pk${n}" x="${x}" y="${y}" width="18" height="18" rx="5" fill="#FFD803" stroke="${INK}" stroke-width="1.8"/>`;
        g += T(x + 9, y + 12.5, n, 9, INK);
      }
      g += `<g class="a-pk-cancel"><rect x="40" y="83" width="48" height="14" rx="7" fill="#fff" stroke="#9a97b8" stroke-width=".8"/>
        <path d="M48 87.5l5 5M53 87.5l-5 5" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>${T(69, 92.6, "取消選取", 6.5, INK)}</g>`;
      g += T(152, 46, "10:00", 22, "#FFD803", `stroke="${INK}" stroke-width="3" paint-order="stroke"`) + T(152, 60, "數學課", 8, INK);
      [["#FFE58A", 128], ["#FFC9D7", 145], ["#BDEBD7", 162], ["#D9CCFF", 179]].forEach(([c, x], i) => {
        g += `<circle ${i === 0 ? 'class="a-pk-dice"' : ""} cx="${x}" cy="86" r="7" fill="${c}" stroke="${INK}" stroke-width="1.4"/>`;
      });
      g += `<g fill="${INK}"><circle cx="125.8" cy="83.8" r="1"/><circle cx="130.2" cy="88.2" r="1"/><circle cx="128" cy="86" r="1"/></g>`;
      // 下方跳出的小視窗
      g += `<rect class="a-pk-dim" x="8" y="6" width="184" height="118" rx="12" fill="#000"/>
        <g class="a-pk-sheet">
          <rect x="45" y="48" width="110" height="70" rx="12" fill="#fff" stroke="#9a97b8" stroke-width=".8"/>
          ${T(100, 60, "要抽幾個人", 7.5, INK, 'font-weight="400"')}
          <circle cx="76" cy="72" r="6" fill="none" stroke="#9a97b8" stroke-width=".9"/><path d="M73.5 72h5" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
          ${T(100, 77.5, "1", 15, INK)}
          <circle cx="124" cy="72" r="6" fill="none" stroke="#9a97b8" stroke-width=".9"/><path d="M121.5 72h5M124 69.5v5" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>` +
          ["一般", "大十字", "九宮格", "大峽谷"].map((t, i) => { const x = 52 + i * 24.5; return `<rect x="${x}" y="83" width="22" height="10" rx="5" fill="${i === 0 ? "#FFF3B0" : "#fff"}" stroke="#9a97b8" stroke-width=".7"/>${T(x + 11, 90, t, 5, INK, 'font-weight="400"')}`; }).join("") +
          `<rect class="a-pk-go" x="55" y="98" width="90" height="13" rx="6.5" fill="#FFD803"/>${T(100, 107.2, "開始選號", 7, INK)}
        </g>
        <g class="a-pk-cur">${cursor}</g>`;
      return g;
    })(),
    // 聯絡簿：線圈本，三項依序打勾
    diary: `<rect x="48" y="10" width="104" height="112" rx="12" fill="#FFE58A"/><rect x="55" y="15" width="90" height="102" rx="8" fill="#fff"/>` +
      [0,1,2,3,4].map((i) => `<rect x="${64 + i * 17}" y="4" width="6" height="16" rx="3" fill="${INK}"/>`).join("") +
      `${T(100, 42, "聯絡簿", 13, INK)}` +
      [0,1,2].map((i) => { const y = 54 + i * 19; return `<rect x="66" y="${y}" width="12" height="12" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.8"/><rect class="a-diary-fill a-d${i}" x="66" y="${y}" width="12" height="12" rx="3" fill="#7fe0c0" stroke="${INK}" stroke-width="1.8"/><path class="a-diary-tick a-d${i}" d="M68.5 ${y + 6}l2.5 2.5 4.5-5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="84" y="${y + 3}" width="${[50, 38, 44][i]}" height="6" rx="3" fill="#d9d6ea"/>`; }).join(""),
    // 簽到：名單一個一個打勾，最後一個遲到
    checkin: `<rect x="36" y="8" width="128" height="114" rx="14" fill="#fff"/>
      <path d="M36 22a14 14 0 0 1 14-14h100a14 14 0 0 1 14 14v8H36z" fill="#7fe0c0"/>${T(100, 25, "今日簽到", 12, INK)}` +
      [0,1,2].map((i) => { const y = 42 + i * 25; return `<circle cx="56" cy="${y + 8}" r="8" fill="#DCEBFF" stroke="#B5CDF0" stroke-width="2"/><rect x="70" y="${y + 4}" width="42" height="8" rx="4" fill="#d9d6ea"/>` +
        (i < 2 ? `<g class="a-chk a-c${i}"><circle cx="140" cy="${y + 8}" r="9" fill="#7fe0c0"/><path d="M135.5 ${y + 8}l3 3 6-6.5" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`
          : `<g class="a-chk a-c2"><rect x="122" y="${y - 1}" width="36" height="18" rx="9" fill="#FF9FBD"/>${T(140, y + 12, "遲到", 10, INK)}</g>`); }).join(""),
    // 投票：兩邊長條一直長，贏的那邊戴皇冠
    vote: `<rect x="30" y="8" width="140" height="114" rx="14" fill="#E3F4F4"/>${T(100, 28, "午餐吃什麼？", 12, INK)}
      <rect x="44" y="40" width="112" height="22" rx="11" fill="#fff"/><rect class="a-vote-a" x="44" y="40" width="112" height="22" rx="11" fill="#FFD803"/>${T(62, 55.5, "麵", 11, INK)}
      <rect x="44" y="72" width="112" height="22" rx="11" fill="#fff"/><rect class="a-vote-b" x="44" y="72" width="112" height="22" rx="11" fill="#b9a6ff"/>${T(62, 87.5, "飯", 11, INK)}
      <g class="a-vote-crown"><path d="M140 30l4-9 4 6 4-6 4 9z" fill="#FFD803" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>
      ${T(100, 112, "全班 30 票", 10, "#7a7799")}`,
    // 教師評分：右下角小視窗，星星一顆一顆亮，最後按勾勾
    rating: `<rect x="14" y="40" width="172" height="62" rx="31" fill="#fff" stroke="#FFD803" stroke-width="3" class="a-rate-glow"/>
      <circle cx="46" cy="71" r="23" fill="#FFD803" stroke="${INK}" stroke-width="2"/><path class="a-rate-logo" d="${starPath(46, 72, 11)}" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path class="a-rate-ok" d="M36 71l7 7 13-14" fill="none" stroke="#1e9e6a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      [0,1,2,3,4].map((i) => `<path d="${starPath(84 + i * 21, 71, 9)}" fill="#e8e6f2" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path class="a-star a-s${i}" d="${starPath(84 + i * 21, 71, 9)}" fill="#FFD803" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`).join("") +
      `${T(100, 28, "這節課表現如何？", 11, "#cfcde6")}`,
    // 自訂外觀：大屏背景一直換
    theme: `<rect x="22" y="8" width="156" height="98" rx="10" fill="${INK}"/>
      <rect x="28" y="14" width="144" height="86" rx="5" fill="#E3F4F4"/>
      <g class="a-bg a-bg1"><rect x="28" y="14" width="144" height="86" rx="5" fill="#8fc0ff"/><circle cx="150" cy="32" r="9" fill="#FFD803"/><path d="M28 86l34-30 24 20 18-13 68 33v4H28z" fill="#7fe0c0"/></g>
      <g class="a-bg a-bg2"><rect x="28" y="14" width="144" height="86" rx="5" fill="#ffb8cf"/><circle cx="62" cy="40" r="14" fill="#fff" opacity=".7"/><circle cx="140" cy="70" r="20" fill="#fff" opacity=".5"/><circle cx="110" cy="30" r="6" fill="#fff" opacity=".8"/></g>
      <rect x="40" y="30" width="58" height="48" rx="7" fill="rgba(255,255,255,.8)"/>` +
      [0,1,2,3,4,5].map((i) => `<rect x="${46 + (i % 3) * 16}" y="${38 + Math.floor(i / 3) * 18}" width="12" height="12" rx="3" fill="${i % 2 ? "#FFE1EC" : "#DCEBFF"}"/>`).join("") +
      `${T(135, 60, "10:00", 18, "#FFD803", 'stroke="' + INK + '" stroke-width="3" paint-order="stroke"')}
      <rect x="88" y="106" width="24" height="9" fill="${INK}"/><rect x="74" y="115" width="52" height="6" rx="3" fill="${INK}"/>`
  };

  let auth = null, db = null, user = null, isAdmin = false, billing = "month", authReady = false;

  // ---------- 文字 ----------
  function fillText() {
    $$("[data-t]").forEach((el) => { const v = get(el.dataset.t); if (typeof v === "string") el.textContent = v; });
    $("#ver").textContent = C.version;
    document.title = C.brand;
    $("#hero-title").innerHTML = `${esc(C.home.titleA)}<br><span>${esc(C.home.titleB)}</span>`;
    $("#car-track").innerHTML = C.home.features.map(([k, h], i) => `<div class="fcard" data-i="${i}"><div class="fcard-art"><svg viewBox="0 0 200 130" aria-hidden="true">${ART[k] || ""}</svg></div><h3>${esc(h)}</h3></div>`).join("");
    $("#car-dots").innerHTML = C.home.features.map((_, i) => `<button type="button" data-i="${i}" aria-label="第 ${i + 1} 個"></button>`).join("");
    $("#perks").innerHTML = C.home.perks.map((x) => `<li>${esc(x)}</li>`).join("");
    $("#terms-box").innerHTML = C.terms.body.map((p) => `<p>${esc(p)}</p>`).join("");
  }


  // ---------- 功能介紹輪播：橫排、左右卡片往下彎、可以滑 ----------
  let cur = 1;
  function layoutCarousel() {
    const cards = $$(".fcard"), n = cards.length;
    cards.forEach((c, i) => {
      let o = i - cur;
      if (o > n / 2) o -= n; if (o < -n / 2) o += n;
      const a = Math.abs(o);
      c.style.transform = `translateX(calc(-50% + ${o * 74}%)) translateY(${a * a * 14 + a * 10}px) rotate(${o * 9}deg) scale(${1 - Math.min(a, 2) * .1})`;
      c.style.zIndex = 10 - a;
      c.style.opacity = a > 2 ? 0 : a === 2 ? .35 : 1;
      c.style.pointerEvents = a > 1 ? "none" : "auto";
      c.classList.toggle("active", o === 0);
    });
    $$("#car-dots button").forEach((d, i) => d.classList.toggle("on", i === cur));
  }
  const go = (d) => { const n = C.home.features.length; cur = (cur + d + n) % n; layoutCarousel(); };
  $("#car-prev").addEventListener("click", () => go(-1));
  $("#car-next").addEventListener("click", () => go(1));
  $("#car-dots").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { cur = +b.dataset.i; layoutCarousel(); } });
  $("#car-track").addEventListener("click", (e) => { const c = e.target.closest(".fcard"); if (c && !c.classList.contains("active")) { cur = +c.dataset.i; layoutCarousel(); } });
  let sx = null, sy = null;
  const car = $("#carousel");
  car.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  car.addEventListener("touchend", (e) => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    sx = null;
  });
  car.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") sx = e.clientX; });
  car.addEventListener("pointerup", (e) => { if (e.pointerType === "mouse" && sx != null) { const dx = e.clientX - sx; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); sx = null; } });

  // ---------- 方案卡片 ----------
  function renderPlans() {
    const P = C.plans;
    $("#plan-cards").innerHTML = P.list.filter((p) => billing !== "year" || p.year != null).map((p) => {
      const yearly = billing === "year";
      const price = yearly ? p.year : p.month;
      const priceHtml = price == null
        ? `<div class="plan-price"><small>${esc(P.noYear)}</small></div>`
        : `<div class="plan-price">${money(price)}<small>${yearly ? P.perYear : P.perMonth}</small></div>`;
      return `<div class="plan-card ${p.id}">
        ${p.tag ? `<span class="plan-tag">${esc(p.tag)}</span>` : ""}
        <div class="plan-inner">
          <div class="plan-name">${p.id === "vip" ? `<svg class="crown" viewBox="0 0 24 24"><path d="M3 18l2-10 5 5 2-7 2 7 5-5 2 10z"/></svg>` : ""}${esc(p.name)}</div>
          ${priceHtml}
          <hr>
          <ul class="checks">${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <a class="btn btn-big" href="#apply?plan=${p.id}&billing=${price == null ? "month" : billing}">${esc(P.choose)}</a>
        </div></div>`;
    }).join("");
  }
  $$(".toggle button").forEach((b) => b.addEventListener("click", () => {
    billing = b.dataset.billing;
    $$(".toggle button").forEach((x) => x.classList.toggle("on", x === b));
    renderPlans();
  }));

  // ---------- 切換頁面 ----------
  function route() {
    const [name, query] = (location.hash.slice(1) || "home").split("?");
    const params = new URLSearchParams(query || "");
    if (name === "login") { openLogin(); history.replaceState(null, "", "#home"); }
    const page = $(`[data-page="${name}"]`) ? name : "home";
    $$(".page").forEach((p) => (p.hidden = p.dataset.page !== page));
    $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.route === page));
    window.scrollTo(0, 0);
    if (page === "plans" && authReady && !user) openLogin();
    if (page === "apply") { if (authReady && !user) openLogin(); openApply(params); }
    if (page === "my") renderMy();
    if (page === "admin") renderAdmin();

  }
  window.addEventListener("hashchange", route);

  // ---------- Firebase ----------
  function loadScript(src) {
    return new Promise((ok, fail) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  }
  async function initFirebase() {
    const v = "10.12.2";
    await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);
    await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-auth-compat.js`);
    await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-firestore-compat.js`);
    firebase.initializeApp(window.CLASS_APP_FIREBASE_CONFIG);
    auth = firebase.auth();
    db = firebase.firestore();
    auth.onAuthStateChanged(async (u) => {
      user = u && !u.isAnonymous ? u : null;
      authReady = true;
      isAdmin = false;
      if (user) {
        try { isAdmin = (await db.doc(`admins/${user.uid}`).get()).exists; } catch (e) { isAdmin = false; }
      }
      if (user) closeLogin();
      $("#btn-login").hidden = !!user;
      $("#btn-logout").hidden = !user;
      $("#who").hidden = !user;
      $("#who").textContent = user ? (user.displayName || user.email) : "";
      $("#nav-admin").hidden = !isAdmin;
      route();
    });
  }

  // ---------- 登入（ShareACC 那種彈出視窗：先選登入方式） ----------
  const modal = $("#login-modal");
  let mode = "login";
  function showMethods() {
    $("#login-methods").hidden = false; $("#email-view").hidden = true; $("#login-back").hidden = true;
    $("#login-title").textContent = C.login.title; $("#login-msg").textContent = "";
  }
  function openLogin() { if (user) return; showMethods(); modal.hidden = false; document.body.classList.add("lock"); }
  function closeLogin() { modal.hidden = true; document.body.classList.remove("lock"); }
  window.openLogin = openLogin;
  $("#btn-login").addEventListener("click", openLogin);
  $("#login-close").addEventListener("click", closeLogin);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeLogin(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeLogin(); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-login]")) { e.preventDefault(); openLogin(); } });
  $("#choose-email").addEventListener("click", () => {
    $("#login-methods").hidden = true; $("#email-view").hidden = false; $("#login-back").hidden = false;
    $("#login-title").textContent = C.login.emailTitle; $("#login-msg").textContent = "";
  });
  $("#login-back").addEventListener("click", showMethods);
  $$("#email-view .seg button").forEach((b) => b.addEventListener("click", () => {
    mode = b.dataset.mode;
    $$("#email-view .seg button").forEach((x) => x.classList.toggle("on", x === b));
    $("#confirm-field").hidden = mode !== "register";
    $("#email-submit").textContent = mode === "register" ? C.login.signup : C.login.signin;
    $("#btn-reset").hidden = mode === "register";
    $("#login-msg").textContent = "";
  }));
  const loginErr = (e) => {
    const map = { "auth/invalid-credential": "帳號或密碼不對", "auth/wrong-password": "密碼不對", "auth/user-not-found": "找不到這個帳號",
      "auth/email-already-in-use": "這個 Email 已經註冊過了", "auth/weak-password": "密碼至少 6 個字", "auth/popup-closed-by-user": "登入視窗被關掉了",
      "auth/invalid-email": "Email 格式不對", "auth/operation-not-allowed": "Firebase 還沒開啟這種登入方式", "auth/unauthorized-domain": "這個網址還沒加進 Firebase 授權網域" };
    $("#login-msg").textContent = map[e.code] || e.message;
  };
  $("#btn-google").addEventListener("click", () => auth && auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(loginErr));
  $("#email-form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = ev.target, email = f.email.value.trim();
    if (!auth) return;
    if (mode === "register") {
      if (f.password.value !== f.confirm.value) { $("#login-msg").textContent = C.login.mismatch; return; }
      auth.createUserWithEmailAndPassword(email, f.password.value).catch(loginErr);
    } else auth.signInWithEmailAndPassword(email, f.password.value).catch(loginErr);
  });
  $("#btn-reset").addEventListener("click", () => {
    const email = $("#email-form").email.value.trim();
    if (!email) { $("#login-msg").textContent = C.login.needEmail; return; }
    auth.sendPasswordResetEmail(email).then(() => toast(C.login.resetSent)).catch(loginErr);
  });
  $("#btn-logout").addEventListener("click", () => auth.signOut().then(() => (location.hash = "#home")));

  // ---------- 申請 ----------
  function openApply(params) {
    const f = $("#apply-form");
    $("#apply-msg").textContent = user ? "" : C.apply.needLogin;
    $("#apply-msg").className = "msg";
    if (params.get("plan")) f.plan.value = params.get("plan");
    if (params.get("billing")) f.billing.value = params.get("billing");
    if (params.get("trial")) f.trial.checked = true;
  }
  $("#apply-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, msg = $("#apply-msg");
    msg.className = "msg";
    if (!user) { msg.textContent = C.apply.needLogin; openLogin(); return; }
    const data = {
      uid: user.uid, email: user.email || "",
      school: f.school.value.trim(), className: f.className.value.trim(),
      classId: f.classId.value.trim().toLowerCase(), teacher: f.teacher.value.trim(),
      contact: f.contact.value.trim(), plan: f.plan.value,
      billing: f.plan.value === "go" ? "month" : f.billing.value,
      trial: f.trial.checked, note: f.note.value.trim(),
      status: "pending", createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    try {
      if (data.trial) {
        const used = await db.collection("applications").where("uid", "==", user.uid).where("trial", "==", true).limit(1).get();
        if (!used.empty) { msg.textContent = C.apply.trialUsed; return; }
      }
      await db.collection("applications").add(data);
      f.reset();
      toast(C.apply.sent);
      location.hash = "#my";
    } catch (e) { msg.textContent = "送出失敗：" + e.message; }
  });

  // ---------- 我的班級 ----------
  async function renderMy() {
    const box = $("#my-box");
    if (!user) { box.innerHTML = `<div class="card center-card"><p>${esc(C.my.needLogin)}</p><button class="btn" type="button" data-open-login>${esc(C.nav.login)}</button></div>`; return; }
    box.innerHTML = `<p class="muted">讀取中…</p>`;
    try {
      const snap = await db.collection("applications").where("uid", "==", user.uid).get();
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
      if (!list.length) { box.innerHTML = `<div class="card center-card"><p>${esc(C.my.empty)}</p><a class="btn" href="#plans">${esc(C.home.cta)}</a></div>`; return; }
      const M = C.my;
      box.innerHTML = list.map((a) => {
        const exp = toDate(a.expiresAt);
        const days = exp ? Math.ceil((exp - Date.now()) / 86400000) : null;
        const expText = exp ? `${fmtDate(exp)}（${days < 0 ? M.expired : M.daysLeft.replace("{n}", days)}）` : "-";
        const approved = a.status === "approved";
        return `<div class="card class-card">
          <div class="row"><h3 style="margin:0">${esc(a.school)} ${esc(a.className)}</h3><span class="status ${esc(a.status)}">${esc(M.status[a.status] || a.status)}</span></div>
          <div class="kv">
            <div><b>${esc(M.classId)}</b><span>${esc(a.classId)}</span></div>
            ${approved ? `<div><b>${esc(M.joinKey)}</b><span>${esc(a.joinKey || "-")}</span></div>` : ""}
            <div><b>${esc(M.plan)}</b><span>${esc((a.plan || "").toUpperCase())}${a.trial ? "（試用）" : ""}</span></div>
            ${approved ? `<div><b>${esc(M.expires)}</b><span style="font-size:17px">${esc(expText)}</span></div>` : ""}
          </div>
          ${approved ? `<p class="muted" style="margin:0">${esc(M.howto)}</p>
          <div class="row">
            <a class="btn" href="${esc(window.CLASS_APP_MANAGE_URL)}" target="_blank" rel="noopener">${esc(M.manage)}</a>
            <a class="btn btn-outline" href="${esc(window.CLASS_APP_DOWNLOAD_URL)}">${esc(M.download)}</a>
            <a class="btn btn-ghost" href="#plans">${esc(M.renew)}</a>
          </div>` : a.status === "rejected" ? `<div class="row"><a class="btn btn-outline" href="#plans">${esc(M.reapply)}</a></div>` : ""}
        </div>`;
      }).join("");
    } catch (e) { box.innerHTML = `<div class="card"><p class="msg">讀取失敗：${esc(e.message)}</p></div>`; }
  }

  // ---------- 管理（只有 admins/{uid} 存在的人看得到） ----------
  const randomKey = () => { const s = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let k = ""; const a = crypto.getRandomValues(new Uint32Array(8)); a.forEach((n) => (k += s[n % s.length])); return k; };
  const addDays = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x; };
  let adminTab = "pending";

  async function renderAdmin() {
    const box = $("#admin-box"), A = C.admin;
    if (!user) { box.innerHTML = `<div class="card center-card"><button class="btn" type="button" data-open-login>${esc(C.nav.login)}</button></div>`; openLogin(); return; }
    if (!isAdmin) { box.innerHTML = `<div class="card"><p>${esc(A.notAdmin)}</p><p class="muted">${esc(A.uidHint)}</p><p class="uid">${esc(user.uid)}</p></div>`; return; }
    box.innerHTML = `<div class="tabs"><button class="btn btn-small ${adminTab === "pending" ? "" : "btn-outline"}" data-tab="pending">${esc(A.pending)}</button>
      <button class="btn btn-small ${adminTab === "all" ? "" : "btn-outline"}" data-tab="all">${esc(A.all)}</button></div><div id="admin-list"><p class="muted">讀取中…</p></div>`;
    $$("[data-tab]", box).forEach((b) => b.addEventListener("click", () => { adminTab = b.dataset.tab; renderAdmin(); }));
    try {
      let q = db.collection("applications");
      if (adminTab === "pending") q = q.where("status", "==", "pending");
      const snap = await q.get();
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
      const el = $("#admin-list");
      if (!list.length) { el.innerHTML = `<div class="card"><p>${esc(A.empty)}</p></div>`; return; }
      el.innerHTML = list.map((a) => {
        const exp = toDate(a.expiresAt) || addDays(a.trial ? 14 : a.billing === "year" ? 365 : 31);
        const iso = `${exp.getFullYear()}-${String(exp.getMonth() + 1).padStart(2, "0")}-${String(exp.getDate()).padStart(2, "0")}`;
        return `<div class="card admin-item" data-id="${esc(a.id)}">
          <div class="row"><h3 style="margin:0">${esc(a.school)} ${esc(a.className)}</h3><span class="status ${esc(a.status)}">${esc(C.my.status[a.status] || a.status)}</span></div>
          <div class="meta">${esc(a.teacher)}｜${esc(a.contact)}｜${esc(a.email)}<br>
            代碼 <b>${esc(a.classId)}</b>｜${esc((a.plan || "").toUpperCase())} ${a.billing === "year" ? "年繳" : "月繳"}${a.trial ? "｜試用" : ""}｜${esc(fmtDate(toDate(a.createdAt)))}
            ${a.note ? `<br>備註：${esc(a.note)}` : ""}</div>
          <div class="edit">
            <label>${esc(C.apply.plan)}<select name="plan">${["go", "pro", "vip"].map((p) => `<option value="${p}" ${a.plan === p ? "selected" : ""}>${p.toUpperCase()}</option>`).join("")}</select></label>
            <label>${esc(A.expiresAt)}<input type="date" name="exp" value="${iso}"></label>
            <label>${esc(A.joinKey)}<input name="key" value="${esc(a.joinKey || randomKey())}" maxlength="20"></label>
            <button class="btn btn-small" data-act="approve">${esc(a.status === "approved" ? A.save : A.approve)}</button>
            ${a.status === "pending" ? `<button class="btn btn-small btn-pink" data-act="reject">${esc(A.reject)}</button>` : ""}
          </div></div>`;
      }).join("");
      $$("[data-act]", el).forEach((b) => b.addEventListener("click", () => adminAction(b)));
    } catch (e) { $("#admin-list").innerHTML = `<div class="card"><p class="msg">讀取失敗：${esc(e.message)}</p></div>`; }
  }

  async function adminAction(btn) {
    const card = btn.closest(".admin-item"), id = card.dataset.id;
    btn.disabled = true;
    try {
      if (btn.dataset.act === "reject") {
        await db.doc(`applications/${id}`).update({ status: "rejected" });
        toast("已設為不通過");
      } else {
        const app = (await db.doc(`applications/${id}`).get()).data();
        const plan = $("[name=plan]", card).value;
        const exp = new Date($("[name=exp]", card).value + "T23:59:59");
        const key = $("[name=key]", card).value.trim();
        if (!key || isNaN(exp)) throw new Error("到期日和加入碼都要填");
        const ts = firebase.firestore.Timestamp.fromDate(exp);
        const batch = db.batch();
        batch.set(db.doc(`plans/${app.classId}`), { plan, expiresAt: ts, school: app.school, className: app.className, ownerUid: app.uid }, { merge: true });
        batch.set(db.doc(`classSecrets/${app.classId}`), { joinKey: key });
        batch.update(db.doc(`applications/${id}`), { status: "approved", plan, expiresAt: ts, joinKey: key });
        await batch.commit();
        toast(C.admin.done);
      }
      renderAdmin();
    } catch (e) { toast("失敗：" + e.message); btn.disabled = false; }
  }

  // ---------- 開始 ----------
  fillText();
  layoutCarousel();
  renderPlans();
  route();
  initFirebase().catch((e) => toast("Firebase 載入失敗：" + e.message));
})();
