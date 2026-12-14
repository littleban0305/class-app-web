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

  let auth = null, db = null, user = null, isAdmin = false, billing = "month";

  // ---------- 文字 ----------
  function fillText() {
    $$("[data-t]").forEach((el) => { const v = get(el.dataset.t); if (typeof v === "string") el.textContent = v; });
    $("#ver").textContent = C.version;
    document.title = C.brand;
    $("#features").innerHTML = C.home.features.map(([h, p]) => `<div class="feature"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("");
    $("#terms-box").innerHTML = C.terms.body.map((p) => `<p>${esc(p)}</p>`).join("");
  }

  // ---------- 方案卡片 ----------
  function renderPlans() {
    const P = C.plans;
    $("#plan-cards").innerHTML = P.list.map((p) => {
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
    const page = $(`[data-page="${name}"]`) ? name : "home";
    $$(".page").forEach((p) => (p.hidden = p.dataset.page !== page));
    $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.route === page));
    window.scrollTo(0, 0);
    if (page === "apply") openApply(params);
    if (page === "my") renderMy();
    if (page === "admin") renderAdmin();
    if (page === "login" && user) location.hash = "#my";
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
      $("#btn-login").hidden = !!user;
      $("#btn-logout").hidden = !user;
      $("#who").hidden = !user;
      $("#who").textContent = user ? (user.displayName || user.email) : "";
      $("#nav-admin").hidden = !isAdmin;
      route();
    });
  }

  // ---------- 登入 ----------
  const loginErr = (e) => {
    const map = { "auth/invalid-credential": "帳號或密碼不對", "auth/wrong-password": "密碼不對", "auth/user-not-found": "找不到這個帳號",
      "auth/email-already-in-use": "這個 Email 已經註冊過了", "auth/weak-password": "密碼至少 6 個字", "auth/popup-closed-by-user": "登入視窗被關掉了",
      "auth/operation-not-allowed": "Firebase 還沒開啟這種登入方式" };
    $("#login-msg").textContent = map[e.code] || e.message;
  };
  $("#btn-google").addEventListener("click", () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(loginErr));
  $("#email-form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = ev.target;
    auth.signInWithEmailAndPassword(f.email.value.trim(), f.password.value).catch(loginErr);
  });
  $("#btn-signup").addEventListener("click", () => {
    const f = $("#email-form");
    if (!f.reportValidity()) return;
    auth.createUserWithEmailAndPassword(f.email.value.trim(), f.password.value).catch(loginErr);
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
    if (!user) { msg.textContent = C.apply.needLogin; location.hash = "#login"; return; }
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
    if (!user) { box.innerHTML = `<div class="card"><p>${esc(C.apply.needLogin)}</p><a class="btn" href="#login">${esc(C.nav.login)}</a></div>`; return; }
    box.innerHTML = `<p class="muted">讀取中…</p>`;
    try {
      const snap = await db.collection("applications").where("uid", "==", user.uid).get();
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
      if (!list.length) { box.innerHTML = `<div class="card"><p>${esc(C.my.empty)}</p><a class="btn" href="#plans">${esc(C.home.cta)}</a></div>`; return; }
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
    if (!user) { location.hash = "#login"; return; }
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
