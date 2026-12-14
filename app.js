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


  // 功能卡片的示意圖（SVG，跟大屏同色系）
  const INK = "#272343";
  const seat = (x, y, g) => `<rect x="${x}" y="${y}" width="22" height="22" rx="6" fill="${g ? "#FFE1EC" : "#DCEBFF"}" stroke="${g ? "#F4B7CB" : "#B5CDF0"}" stroke-width="2.5"/>`;
  const T = (x, y, t, size, fill, w = 700) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Fredoka, 'Chiron GoRound TC', sans-serif" font-weight="${w}" font-size="${size}" fill="${fill}">${t}</text>`;
  const star = (x, y, r, fill) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? "L" : "M") + (x + rr * Math.cos(a)).toFixed(1) + " " + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${fill}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`; };
  const ART = {
    // 座位表：講台＋有座號的座位，點到的那格亮黃框
    seats: `<rect x="20" y="6" width="120" height="88" rx="12" fill="#E3F4F4"/>
      <rect x="52" y="13" width="56" height="13" rx="6.5" fill="#fff"/>${T(80, 23.5, "講台", 9, INK)}` +
      [[1,0,0],[2,1,0],[3,2,0],[4,0,1],[5,1,1],[6,2,1]].map(([n,c,r]) => { const x = 36 + c * 32, y = 33 + r * 29, g = (n % 2 === 0); return `<rect x="${x}" y="${y}" width="24" height="24" rx="7" fill="${g ? "#FFE1EC" : "#DCEBFF"}" stroke="${n === 5 ? "#FFD803" : g ? "#F4B7CB" : "#B5CDF0"}" stroke-width="${n === 5 ? 3.5 : 2}"/>${T(x + 12, y + 16.5, n, 12, INK)}`; }).join("") +
      `<path d="M98 78l6 14 3-6 6-1z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    // 簽到：名單，前兩個打勾、第三個遲到
    checkin: `<rect x="30" y="6" width="100" height="88" rx="12" fill="#fff"/>
      <rect x="30" y="6" width="100" height="20" rx="10" fill="#7fe0c0"/><rect x="30" y="16" width="100" height="10" fill="#7fe0c0"/>${T(80, 20.5, "今日簽到", 10, INK)}` +
      [["#7fe0c0", "check"], ["#7fe0c0", "check"], ["#FF9FBD", "late"]].map(([c, k], i) => { const y = 36 + i * 19; return `<circle cx="46" cy="${y + 6}" r="6" fill="#DCEBFF" stroke="#B5CDF0" stroke-width="1.5"/><rect x="57" y="${y + 3}" width="34" height="6" rx="3" fill="#d9d6ea"/>` +
        (k === "check" ? `<circle cx="112" cy="${y + 6}" r="7" fill="${c}"/><path d="M108.5 ${y + 6}l2.5 2.5 4.5-5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<rect x="99" y="${y - 1}" width="26" height="14" rx="7" fill="${c}"/>${T(112, y + 9.5, "遲到", 8, INK)}`); }).join(""),
    // 聯絡簿：線圈筆記本＋待辦打勾
    diary: `<rect x="38" y="8" width="88" height="86" rx="10" fill="#FFE58A"/><rect x="44" y="12" width="78" height="78" rx="7" fill="#fff"/>` +
      [0,1,2,3,4].map((i) => `<rect x="${50 + i * 15}" y="3" width="5" height="14" rx="2.5" fill="${INK}"/>`).join("") +
      `${T(83, 34, "聯絡簿", 11, INK)}` +
      [0,1,2].map((i) => { const y = 44 + i * 14; return `<rect x="54" y="${y}" width="9" height="9" rx="2" fill="${i < 2 ? "#7fe0c0" : "#fff"}" stroke="${INK}" stroke-width="1.5"/>${i < 2 ? `<path d="M56 ${y + 4.5}l2 2 3.5-4" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` : ""}<rect x="68" y="${y + 2}" width="${[40, 30, 36][i]}" height="5" rx="2.5" fill="#d9d6ea"/>`; }).join(""),
    // 蓋章：印章壓在紙上，旁邊一個紅色「讚」章印
    stamp: `<rect x="22" y="58" width="116" height="36" rx="6" fill="#fff" transform="rotate(-3 80 76)"/>
      <circle cx="104" cy="75" r="14" fill="none" stroke="#e5484d" stroke-width="3"/>${T(104, 80, "讚", 13, "#e5484d")}
      <circle cx="56" cy="14" r="9" fill="#e5484d" stroke="${INK}" stroke-width="2"/>
      <rect x="51" y="21" width="10" height="16" fill="#c9a15c" stroke="${INK}" stroke-width="2"/>
      <rect x="38" y="36" width="36" height="12" rx="3" fill="#8a5a2b" stroke="${INK}" stroke-width="2"/>
      <rect x="40" y="48" width="32" height="6" rx="2" fill="#e5484d" stroke="${INK}" stroke-width="2"/>
      <path d="M30 60h8M74 60h8M36 54l-5-4M76 54l5-4" stroke="#FFD803" stroke-width="2.5" stroke-linecap="round"/>`,
    // 教師評分：右下角跳出來的小視窗，LOGO＋星星
    rating: `<rect x="14" y="22" width="132" height="56" rx="28" fill="#fff" stroke="#FFD803" stroke-width="3"/>
      <circle cx="42" cy="50" r="20" fill="#FFD803" stroke="${INK}" stroke-width="2"/>${star(42, 51, 10, "#fff")}` +
      [0,1,2,3,4].map((i) => star(72 + i * 16, 50, 7.5, i < 4 ? "#FFD803" : "#e8e6f2")).join("") +
      `<path d="M118 70l6 14 3-6 6-1z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    // 自訂外觀：大屏換成照片背景＋筆刷
    theme: `<rect x="16" y="10" width="112" height="70" rx="8" fill="${INK}"/><rect x="21" y="15" width="102" height="60" rx="4" fill="#8fc0ff"/>
      <circle cx="104" cy="28" r="7" fill="#FFD803"/><path d="M21 64l26-22 18 15 14-10 44 30v-2H21z" fill="#7fe0c0"/><path d="M21 75v-11l26-22 18 15 14-10 44 30" fill="none"/>
      <rect x="30" y="26" width="38" height="30" rx="5" fill="rgba(255,255,255,.75)"/>` +
      [0,1,2,3,4,5].map((i) => `<rect x="${34 + (i % 3) * 11}" y="${31 + Math.floor(i / 3) * 11}" width="8" height="8" rx="2" fill="${i % 2 ? "#FFE1EC" : "#DCEBFF"}"/>`).join("") +
      `<rect x="62" y="80" width="20" height="8" fill="${INK}"/><rect x="52" y="88" width="40" height="5" rx="2.5" fill="${INK}"/>
      <path d="M150 20l-30 36" stroke="#c9a15c" stroke-width="6" stroke-linecap="round"/><path d="M123 52l-8 10c-3 4 2 8 6 5l7-9z" fill="#FF9FBD" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  };

  let auth = null, db = null, user = null, isAdmin = false, billing = "month";

  // ---------- 文字 ----------
  function fillText() {
    $$("[data-t]").forEach((el) => { const v = get(el.dataset.t); if (typeof v === "string") el.textContent = v; });
    $("#ver").textContent = C.version;
    document.title = C.brand;
    $("#hero-title").innerHTML = `${esc(C.home.titleA)}<br><span>${esc(C.home.titleB)}</span>`;
    $("#features").innerHTML = C.home.features.map(([k, h]) => `<div class="feature"><div class="feature-art"><svg viewBox="0 0 160 100" aria-hidden="true">${ART[k] || ""}</svg></div><h3>${esc(h)}</h3></div>`).join("");
    $("#terms-box").innerHTML = C.terms.body.map((p) => `<p>${esc(p)}</p>`).join("");
  }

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
          <div class="plan-name">${esc(p.name)}</div>
          ${priceHtml}
          <ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <a class="btn" href="#apply?plan=${p.id}&billing=${price == null ? "month" : billing}">${esc(P.choose)}</a>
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
    if (page === "apply") openApply(params);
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
  renderPlans();
  route();
  initFirebase().catch((e) => toast("Firebase 載入失敗：" + e.message));
})();
