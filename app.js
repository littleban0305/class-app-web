// 班級軟體網站 v1.0.14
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


  let auth = null, db = null, user = null, isAdmin = false, billing = "month", authReady = false;
  const NEED_LOGIN = ["report", "delete", "plans", "apply", "my", "admin", "profile", "me", "trial", "manage"];
  const NEED_PROFILE = ["apply", "my", "me", "trial", "manage"]; // 方案頁可以先逛；按「前往結帳」（申請頁）才要先完善資料 // 這幾頁要先完善資料
  let profile = null; // users/{uid}
  let hasClass = false; // 有申請過（審核中或已開通）才顯示「我的班級」
  let pendingHash = ""; // 沒登入時想去的頁面，登入完成後自動跳過去

  // ---------- 免費試用（不用審核）、試用優惠 ----------
  // 試用：按按鈕直接開通 PRO 14 天（applications/trial_{uid}、plans、classSecrets 一起寫，規則擋每帳號一次）
  // 優惠：試用開始到試用結束後 7 天，第一期年繳 8 折、月繳 9 折
  let mine = { apps: [], trialApp: null }; // 自己的 applications（新的在前面）
  const DAY = 86400000;
  const planLabel = (p) => (!p ? "" : p === "go" ? "GO" : "PRO"); // 只有兩個方案；舊資料的 vip 當成 PRO
  const offerPrice = (n, bill) => Math.round(n * ((C.plans.offer || {})[bill === "year" ? "year" : "month"] || 1));
  const newClassId = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => "abcdefghjkmnpqrstuvwxyz23456789"[n % 31]).join("");
  // 班級管理（manage.js）用的小接口
  window.ClassApp = { purgeStart: () => purgeAt,
    get db() { return db; }, get user() { return user; },
    esc, toast, fmtDate, toDate,
    loadMine: async () => { await loadMine(); return mine; }
  };
  // 自動刪除的開關（settings/cleanup）：打開的時間會影響下載期限；讀不到就當成沒開
  let purgeAt = null;
  async function loadPurge() { try { const s = ((await db.collection("settings").doc("cleanup").get()).data() || {}); purgeAt = s.enabled ? toDate(s.startAt) : null; } catch (e) { purgeAt = null; } }
  async function loadMine() {
    await loadPurge();
    const snap = await db.collection("applications").where("uid", "==", user.uid).get();
    mine.apps = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
    mine.trialApp = mine.apps.find((a) => a.trial) || null;
    hasClass = mine.apps.some((a) => ["approved", "pending"].includes(a.status));
  }
  // trialing 試用中；offer 優惠還在（還沒轉正式、試用結束後 7 天內）；buying 已送出的購買申請
  function trialInfo() {
    const t = mine.trialApp;
    if (!t || t.status !== "approved") return null;
    const exp = toDate(t.expiresAt); if (!exp) return null;
    const now = Date.now(), end = exp.getTime() + (C.plans.offer.days || 7) * DAY;
    const buying = mine.apps.find((a) => a.id !== t.id && a.classId === t.classId && a.status === "pending") || null;
    return { app: t, exp, end, trialing: now < exp.getTime(), offer: !!t.trialActive && now < end, buying };
  }
  const offerOn = () => { const i = user && trialInfo(); return !!(i && i.offer); };
  const canTrial = () => !mine.trialApp && !hasClass;
  const fmtLeft = (ms) => { const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000); return d > 0 ? `${d} 天 ${h} 小時` : h > 0 ? `${h} 小時` : "不到 1 小時"; };
  // 首頁兩個按鈕、方案頁最上面的「免費試用」卡片
  // 首頁的試用時間條：還沒試用看流程；試用中、優惠期間標出今天；已經購買就不顯示
  function renderDays() {
    const L = C.timeline, all = 14 + (C.plans.offer.days || 7), i = user ? trialInfo() : null, on = !!(i && i.offer), at = on ? Math.min(all, Math.max(0, all - (i.end - Date.now()) / DAY)) : 0;
    $("#days").hidden = !!user && !on && !canTrial();
    $("#days-title").innerHTML = phrase(!on ? C.home.perks[6] : i.trialing ? L.now.replace("{n}", Math.ceil((i.exp - Date.now()) / DAY)) : L.ended.replace("{n}", Math.ceil((i.end - Date.now()) / DAY)));
    // 手機是直的、每個節點距離一樣，所以「今天」要換算成在第幾個節點之間
    const days = L.marks.map(([d]) => (d === 1 ? 0 : d)), k = Math.max(0, days.findLastIndex((d) => at >= d)), row = k + (k < days.length - 1 ? (at - days[k]) / (days[k + 1] - days[k]) : 0);
    const icon = ['<path d="M9 6.5v11l9-5.5z" fill="currentColor"/>', '<path class="bell" d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>', '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>', '<path d="M4 12.5V5h7.5l8.5 8.5-7.5 7.5zM8.3 9.2v.1"/>'];
    $("#days-row").innerHTML = `<div class="tl-road ${on ? "on" : ""}" style="--at:${on ? at / all : 1};--row:${(on ? row : days.length - 1) / (days.length - 1)}"><p class="tl-use" style="--w:${14 / all}">${esc(L.use)}</p><p class="tl-more">${esc(L.more)}</p>
      <ol>${L.marks.map(([d, t], n) => `<li class="${on && at >= days[n] ? "past" : ""}" style="--d:${days[n] / all};--i:${n}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[n]}</svg><b>${esc(L.day.replace("{n}", d))}</b><span>${esc(t)}</span></li>`).join("")}</ol>
      <i class="tl-star"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.7L12 17.6l-5.9 3.2 1.2-6.7L2.5 9.5l6.6-.9z"/></svg>${on ? `<span>${esc(L.today)}</span>` : ""}</i></div><p class="tl-deal">${phrase(L.deal)}</p>`;
    $("#days-btn").textContent = on ? L.see : C.home.cta2; $("#days-btn").href = on ? "#plans" : "#trial";
  }
  function renderTrialUI() {
    renderDays();
    const P = C.plans, K = P.trialCard, H = C.home, card = $("#plans-trial"), info = user ? trialInfo() : null;
    // 首頁：已經有方案（審核中、試用中、已開通）→「管理班級」「個人頁面」；不然「看方案」「免費試用」
    const has = !!user && hasClass, a = $("#home-cta"), b = $("#home-trial");
    a.textContent = has ? H.manage : H.cta; a.href = has ? "#my" : "#plans";
    b.textContent = has ? H.me : H.cta2; b.href = has ? "#me" : "#trial";
    b.hidden = !!user && !has && !canTrial();
    const box = (tag, name, price, per, points, btn) => `${tag ? `<span class="plan-tag">${esc(tag)}</span>` : ""}
      <div class="plan-inner">
        <div class="trial-head"><div class="plan-name"><svg class="gift" viewBox="0 0 24 24"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.2S10 7 12 7zM12 7c1.5-3 5-3.5 5-1.2S14 7 12 7z"/></svg>${esc(name)}</div>
          <div class="plan-price">${esc(price)}${per ? `<small>${esc(per)}</small>` : ""}</div></div>
        <ul class="checks">${points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        ${btn}
      </div>`;
    if (!user || canTrial()) {
      card.innerHTML = box("", K.name, K.price, K.per, K.points, `<a class="btn btn-big" href="#trial">${esc(K.btn)}</a>`);
    } else if (info && info.trialing) {
      card.innerHTML = box(K.nowTag, K.name, K.left.replace("{n}", Math.ceil((info.exp - Date.now()) / DAY)), "", info.offer ? [P.trialOffer] : [], `<a class="btn btn-big" href="#my">${esc(K.manage)}</a>`);
    } else if (info && info.offer) {
      card.innerHTML = box("", K.endedName, C.offer.left.replace("{t}", fmtLeft(info.end - Date.now())), "", [P.offerDesc], `<button class="btn btn-big" type="button" data-see-year>${esc(K.seeOffer)}</button>`);
    } else { card.hidden = true; return; }
    card.hidden = false;
  }
  // 切到年繳（優惠最多）
  const showYear = () => {
    billing = "year";
    $$(".toggle button").forEach((x) => x.classList.toggle("on", x.dataset.billing === "year"));
    renderPlans();
  };
  $("#plans-trial").addEventListener("click", (e) => { if (e.target.closest("[data-see-year]")) showYear(); });
  // 按「免費試用 PRO 14 天」：檢查能不能試用 → 確認視窗
  function askTrial() {
    const T = C.trial;
    if (mine.trialApp) { toast(T.used); return; }
    if (hasClass) { toast(T.hasClass); return; }
    if (!profile.homeroom) { toast(T.needHomeroom); pendingHash = "#trial"; location.hash = "#profile"; return; }
    $("#trial-msg").textContent = "";
    $("#trial-modal").hidden = false; document.body.classList.add("lock");
  }
  const closeTrial = () => { $("#trial-modal").hidden = true; document.body.classList.remove("lock"); };
  $("#trial-cancel").addEventListener("click", closeTrial);
  $("#trial-modal").addEventListener("click", (e) => { if (e.target.id === "trial-modal") closeTrial(); });
  $("#trial-start").addEventListener("click", async () => {
    const btn = $("#trial-start"); btn.disabled = true; $("#trial-msg").textContent = "";
    try {
      const p = profile, classId = newClassId(), key = randomKey(), className = `${p.grade}${p.classNo}班`;
      const exp = firebase.firestore.Timestamp.fromDate(new Date(Date.now() + 14 * DAY));
      const batch = db.batch();
      batch.set(db.doc(`applications/trial_${user.uid}`), {
        uid: user.uid, email: user.email || "", school: p.school || "", className, classId,
        teacher: p.name || "", contact: p.contact || "", plan: "pro", billing: "month",
        trial: true, selfTrial: true, trialActive: true, afterPlan: "", note: "",
        status: "approved", joinKey: key, expiresAt: exp, createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      batch.set(db.doc(`plans/${classId}`), { plan: "pro", expiresAt: exp, trialActive: true, afterPlan: "", afterBilling: "", ownerUid: user.uid, school: p.school || "", className, selfTrial: true });
      batch.set(db.doc(`classSecrets/${classId}`), { joinKey: key });
      await batch.commit();
      await loadMine();
      $("#nav-my").hidden = false;
      closeTrial(); renderTrialUI(); renderPlans();
      toast(C.trial.done);
      location.hash = "#my";
    } catch (e) {
      $("#trial-msg").textContent = e.code === "permission-denied" ? C.trial.used : C.admin.failed + e.message;
    } finally { btn.disabled = false; }
  });
  // 試用結束前 3 天內、試用結束後登入：跳提醒視窗（每次開網站最多一次；已送出購買申請就不跳）
  function maybeShowOffer() {
    const i = trialInfo();
    const O = C.offer, days = i ? Math.ceil((i.exp - Date.now()) / DAY) : 0;
    if (!i || !i.offer || i.buying || (i.trialing && days > O.soonDays)) return;
    if (/^#(plans|apply|delete)/.test(pendingHash || location.hash)) return; // 正在看方案、訂購時不要打斷
    try { if (sessionStorage.getItem("offerShown")) return; sessionStorage.setItem("offerShown", "1"); } catch (e) { /* 不能存就照樣跳 */ }
    $("#offer-title").textContent = i.trialing ? O.soonTitle.replace("{n}", days) : O.title;
    $("#offer-desc").textContent = i.trialing ? O.soonDesc.replace("{d}", fmtDate(i.exp)) : O.desc;
    $("#offer-left").textContent = C.offer.left.replace("{t}", fmtLeft(i.end - Date.now()));
    $("#offer-modal").hidden = false; document.body.classList.add("lock");
  }
  const closeOffer = () => { $("#offer-modal").hidden = true; document.body.classList.remove("lock"); };
  $("#offer-later").addEventListener("click", closeOffer);
  $("#offer-modal").addEventListener("click", (e) => { if (e.target.id === "offer-modal") closeOffer(); });
  $("#offer-buy").addEventListener("click", () => {
    closeOffer();
    showYear(); // 優惠最多的年繳先給老師看
  });

  // ---------- 文字 ----------
  // 標題換行只斷在標點或空格後面，不會把一個詞拆開
  const phrase = (s) => String(s).split(/(?<=[、，：。])|(?<=[\u4e00-\u9fff]) /).map((x) => `<span class="ph">${esc(x)}</span>`).join(" ").replace(/([、，：。])<\/span> /g, "$1</span>");
  function fillText() {
    $$("[data-t]").forEach((el) => { const v = get(el.dataset.t); if (typeof v === "string") el.textContent = v; });
    $("#ver").textContent = C.version;
    // v0.9.91：頁尾快速跳頁、支持開發、即將推出
    $("#foot-links").innerHTML = C.footLinks.map(([g, links]) => `<div><b>${esc(g)}</b>${links.filter(([, h]) => (h !== "#soon" || C.soon.show) && (h !== "#report" || C.report.show)).map(([t, href]) => `<a href="${esc(href)}">${esc(t)}</a>`).join("")}</div>`).join("");
    $("#support-uses").innerHTML = C.support.uses.map((t) => `<li>${esc(t)}</li>`).join("");
    const sb = $("#support-btn");
    if (C.support.url) sb.href = C.support.url;
    else { sb.removeAttribute("href"); sb.classList.add("disabled"); sb.setAttribute("aria-disabled", "true"); $("#support-soon").hidden = false; }
    $("#soon-grid").innerHTML = C.soon.items.map(([t, d], i) => `<div class="card soon-item"><span class="soon-ic" style="background:${ART.soon[i][0]}">${ART.soon[i][1]}</span><h3>${esc(t)}</h3><p class="muted">${esc(d)}</p></div>`).join("");
    document.title = C.brand;
    $("#hero-title").innerHTML = `${esc(C.home.titleA)}<br><span>${esc(C.home.titleB)}</span>`;
    // 購買福利：前六項各配一個小場景，最後放「即將推出」
    $("#perks").innerHTML = ART.tiles.map((svg, i) => `<article class="tile t${i + 1}" data-mo><h3>${phrase(C.home.perks[i])}</h3>${svg}</article>`).join("")
      + (!C.soon.show ? "" : `<a class="tile t7" data-mo href="#soon"><h3>${phrase(C.soon.banner)}</h3><b class="btn btn-outline">${esc(C.soon.bannerBtn)}</b>${ART.plane}</a>`);
    renderDays();
    $$("[data-art]").forEach((el) => { el.innerHTML = ART.head[el.dataset.art]; });
    $("#terms-box").innerHTML = C.terms.body.map(([t, p]) => `<section><h3>${esc(t)}</h3><p>${esc(p)}</p></section>`).join("");
  }



  // ---------- Cookie 小卡片 ----------
  (() => {
    const K = C.cookie; try { if (localStorage.getItem("cookieOk")) return; } catch (e) { /* 不能存就每次都顯示 */ }
    const el = document.createElement("aside"); el.className = "cookie"; el.setAttribute("aria-label", K.title);
    el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M33 5a27 27 0 1 0 26 29 9 9 0 0 1-11-8 9 9 0 0 1-10-9 8 8 0 0 1-5-12z" fill="#ffd803" stroke="#272343" stroke-width="3" stroke-linejoin="round"/><g fill="#272343"><circle cx="24" cy="23" r="3.500"/><circle cx="20" cy="38" r="3.500"/><circle cx="35" cy="34" r="3"/><circle cx="34" cy="48" r="3.500"/><circle cx="48" cy="42" r="2.500"/></g></svg>
      <div><b>${esc(K.title)}</b><p>${esc(K.text)}</p></div><div class="cookie-btns"><button type="button" class="btn btn-small">${esc(K.ok)}</button>${$('[data-page="cookies"]') ? `<a class="btn btn-small btn-outline" href="#cookies">${esc(K.more)}</a>` : ""}</div>`;
    document.body.append(el);
    el.querySelector("button").addEventListener("click", () => { try { localStorage.setItem("cookieOk", "1"); } catch (e) { /* 只關掉這一次 */ } el.classList.add("bye"); setTimeout(() => el.remove(), 350); });
  })();

  // ---------- 方案卡片 ----------
  function renderPlans() {
    drawCards($("#plan-cards"), planCardsHtml(billing));
    drawCards($("#home-plans"), planCardsHtml("month")); // 首頁電腦版：放在購買福利右邊
  }
  // 重畫時：已經進場過的卡片不重播，只讓價格跳到新的數字
  function drawCards(box, html) {
    const seen = {}; $$(".plan-card.in", box).forEach((c) => { const n = $("[data-n]", c); seen[c.dataset.id] = n ? Number(n.dataset.n) : 0; });
    box.innerHTML = html;
    const fresh = [];
    $$(".plan-card", box).forEach((c) => {
      if (!(c.dataset.id in seen)) { fresh.push(c); return; }
      c.classList.add("mo", "in", "still");
      const n = $("[data-n]", c); if (n) Motion.count(n, seen[c.dataset.id], Number(n.dataset.n), 600);
    });
    Motion.watch(fresh);
  }
  function planCardsHtml(billing) {
    const P = C.plans;
    return P.list.filter((p) => billing !== "year" || p.year != null).map((p) => {
      const yearly = billing === "year";
      const price = yearly ? p.year : p.month;
      const off = price != null && offerOn(); // 試用優惠：劃掉原價、顯示打折後的價格
      const priceHtml = price == null
        ? `<div class="plan-price"><small>${esc(P.noYear)}</small></div>`
        : `<div class="plan-price">${off ? `<span class="plan-old">${money(price)}</span>` : ""}<span data-n="${off ? offerPrice(price, billing) : price}">${money(off ? offerPrice(price, billing) : price)}</span><small>${yearly ? P.perYear : P.perMonth}</small></div>`;
      return `<div data-id="${p.id}" class="plan-card ${p.id} ${off ? "offer" : ""}">
        ${off ? `<span class="plan-tag offer">${esc(P.offerTag)}</span>` : p.tag ? `<span class="plan-tag">${esc(p.tag)}</span>` : ""}
        <div class="plan-inner">
          <div class="plan-name">${esc(p.name)}</div>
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
  let shown = "";
  function route() {
    let [name, query] = (location.hash.slice(1) || "home").split("?");
    const params = new URLSearchParams(query || "");
    if ((name === "soon" && !C.soon.show) || (name === "report" && !C.report.show)) name = "home";
    if (name === "login") { openLogin(); history.replaceState(null, "", "#home"); }
    // 方案、申請、我的班級、管理都要先登入：沒登入就先回首頁、跳登入視窗，登入完再跳過去
    if (NEED_LOGIN.includes(name) && !user) {
      if (!authReady) return; // 還不知道有沒有登入，等 Firebase 回來再判斷
      pendingHash = location.hash;
      history.replaceState(null, "", "#home");
      name = "home";
      openLogin();
    }
    if (user && authReady && !profile && NEED_PROFILE.includes(name)) {
      pendingHash = location.hash;
      history.replaceState(null, "", "#profile");
      name = "profile";
    }
    if (user && authReady && (name === "my" || name === "manage") && !hasClass) { history.replaceState(null, "", "#plans"); name = "plans"; }
    if (name === "trial") {
      if (!user) return;
      history.replaceState(null, "", "#plans"); name = "plans";
      setTimeout(askTrial); // 等方案頁出來再跳確認視窗
    }
    const page = $(`[data-page="${name}"]`) ? name : "home";
    const changed = page !== shown; shown = page;
    $$(".page").forEach((p) => (p.hidden = p.dataset.page !== page));
    $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.route === page || (["profile", "delete"].includes(page) && a.dataset.route === "me") || (page === "manage" && a.dataset.route === "my")));
    const top = () => window.scrollTo({ top: 0, behavior: "instant" });
    top(); if (changed) requestAnimationFrame(() => { top(); requestAnimationFrame(top); }); // 上一頁還在平滑捲動時，再歸零一次
    if (page === "apply") openApply(params);
    if (page === "profile") renderProfile();
    if (page === "me") renderMe();
    if (page === "report") openReport();
    if (page === "delete") openRemove();
    if (page === "my") renderMy();
    if (page === "admin") renderAdmin();
    if (page === "manage" && window.ClassManage) window.ClassManage.open(params);
    if (changed) Motion.watch($$("[data-rise], [data-mo], .plan-card, .soon-item, #days, .class-card, .account-layout > section, .account-main > section", $(`[data-page="${page}"]`)));
    const flow = Flow.get(page); if (flow) { if (changed) flow.open(); else flow.draw(); }

  }
  // 換頁動畫（View Transitions）：從方案卡去結帳時，卡片會直接變成訂購頁選好的方案；瀏覽器不支援就直接換頁
  let from = null, landed = null;
  document.addEventListener("click", (e) => { const a = e.target.closest('.plan-card a[href^="#apply"]'); from = a && user ? a.closest(".plan-inner") : null; });
  window.addEventListener("hashchange", () => {
    const card = from; from = null;
    if (!document.startViewTransition || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { route(); return; }
    if (card) card.style.viewTransitionName = "picked";
    const vt = document.startViewTransition(() => {
      route();
      if (!card) return;
      card.style.viewTransitionName = "";
      landed = $("#ap-plans input:checked + span"); if (landed && landed.offsetParent) landed.style.viewTransitionName = "picked";
    });
    vt.ready.catch(() => {});
    vt.finished.finally(() => { if (card) { card.style.viewTransitionName = ""; if (landed) landed.style.viewTransitionName = ""; } });
  });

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
      profile = null; hasClass = false;
      if (window.ClassManage) window.ClassManage.reset();
      if (user) {
        try { isAdmin = (await db.doc(`admins/${user.uid}`).get()).exists; } catch (e) { isAdmin = false; }
        try { const d = await db.doc(`users/${user.uid}`).get(); profile = d.exists ? d.data() : null; } catch (e) { profile = null; }
        try { await loadMine(); } catch (e) { mine = { apps: [], trialApp: null }; hasClass = false; }
      } else mine = { apps: [], trialApp: null };
      if (user) closeLogin();
      document.body.classList.toggle("no-nav", !user);
      if (user && pendingHash) { const h = pendingHash; pendingHash = ""; history.replaceState(null, "", h); }
      $("#btn-login").hidden = !!user;
      renderHeaderAvatar();
      $("#nav-admin").hidden = !isAdmin;
      $("#nav").hidden = !user; // 沒登入不顯示分頁列
      $("#nav-my").hidden = !hasClass; // 沒買方案就不顯示「我的班級」
      renderTrialUI(); renderPlans();
      route();
      if (user) maybeShowOffer();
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
  function closeLogin() { modal.hidden = true; document.body.classList.remove("lock"); if (!user) pendingHash = ""; }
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
  const loginErr = (e) => {
    const map = { "auth/invalid-credential": "帳號或密碼不對", "auth/wrong-password": "密碼不對", "auth/user-not-found": "找不到這個帳號",
      "auth/email-already-in-use": "這個 Email 已經註冊過了", "auth/weak-password": "密碼至少 6 個字", "auth/popup-closed-by-user": "登入視窗被關掉了",
      "auth/invalid-email": "Email 格式不對", "auth/operation-not-allowed": "Firebase 還沒開啟這種登入方式", "auth/unauthorized-domain": "這個網址還沒加進 Firebase 授權網域" };
    $("#login-msg").textContent = map[e.code] || e.message;
  };
  $("#btn-google").addEventListener("click", () => auth && auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(loginErr));
  // 一個表單：先試登入；這個 Email 沒有帳號就自動註冊；已經有帳號才是密碼錯
  $("#email-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, email = f.email.value.trim(), pw = f.password.value, btn = $("#email-submit");
    if (!auth) return;
    btn.disabled = true; $("#login-msg").textContent = "";
    try {
      await auth.signInWithEmailAndPassword(email, pw);
    } catch (e) {
      if (e.code === "auth/user-not-found" || e.code === "auth/invalid-credential" || e.code === "auth/invalid-login-credentials") {
        try {
          await auth.createUserWithEmailAndPassword(email, pw);
          toast(C.login.created);
        } catch (e2) {
          loginErr(e2.code === "auth/email-already-in-use" ? { code: "auth/wrong-password" } : e2);
        }
      } else loginErr(e);
    } finally { btn.disabled = false; }
  });
  $("#btn-reset").addEventListener("click", () => {
    const email = $("#email-form").email.value.trim();
    if (!email) { $("#login-msg").textContent = C.login.needEmail; return; }
    auth.sendPasswordResetEmail(email).then(() => toast(C.login.resetSent)).catch(loginErr);
  });
  $("#btn-logout").addEventListener("click", () => auth.signOut().then(() => (location.hash = "#home")));

  // ---------- 頭像、個人頁面（照 ShareACC：有 Google 大頭貼就用，沒有就顯示名字第一個字） ----------
  function avatarInitial() {
    const n = (profile && profile.name) || (user && (user.displayName || user.email)) || "?";
    return n.replace(/老師$/, "").trim().charAt(0).toUpperCase() || "?";
  }
  function fillAvatar(el) {
    el.replaceChildren();
    const url = (profile && profile.avatar) || (user && user.photoURL);
    if (url) {
      const img = document.createElement("img");
      img.alt = ""; img.referrerPolicy = "no-referrer"; img.src = url;
      img.addEventListener("error", () => { el.textContent = avatarInitial(); });
      el.append(img);
    } else el.textContent = avatarInitial();
  }
  // 右上角：沒登入「登入 / 註冊」；登入但還沒完善資料「登出」；完成後顯示頭像
  function renderHeaderAvatar() {
    const a = $("#header-avatar");
    a.hidden = !user || !profile;
    $("#btn-header-logout").hidden = !user || !!profile;
    if (user && profile) fillAvatar(a);
  }
  $("#btn-header-logout").addEventListener("click", () => auth.signOut().then(() => (location.hash = "#home")));

  // ---------- 頭像：選照片 → 裁成正方形 160px → 存在 users/{uid}.avatar ----------
  function pickAvatarFile() {
    return new Promise((resolve) => {
      const inp = $("#avatar-file");
      inp.value = "";
      inp.onchange = () => resolve(inp.files[0] || null);
      inp.click();
    });
  }
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const n = Math.min(img.naturalWidth, img.naturalHeight), size = 160;
        const cv = document.createElement("canvas"); cv.width = cv.height = size;
        cv.getContext("2d").drawImage(img, (img.naturalWidth - n) / 2, (img.naturalHeight - n) / 2, n, n, 0, 0, size, size);
        URL.revokeObjectURL(url); resolve(cv.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      img.src = url;
    });
  }
  async function saveAvatar(dataUrl) {
    await db.doc(`users/${user.uid}`).set({ avatar: dataUrl }, { merge: true });
    profile = { ...(profile || {}), avatar: dataUrl };
    renderHeaderAvatar();
    if (!$('[data-page="me"]').hidden) renderMe();
  }
  $("#me-avatar-btn").addEventListener("click", async () => {
    const f = await pickAvatarFile(); if (!f) return;
    try { await saveAvatar(await shrinkImage(f)); toast(C.me.avatarSet); } catch (e) { toast(C.me.avatarBad); }
  });
  $("#me-avatar-reset").addEventListener("click", async () => {
    try { await saveAvatar(""); } catch (e) { toast(e.message); }
  });
  function renderMe() {
    const p = profile || {}, M = C.me;
    fillAvatar($("#me-avatar"));
    $("#me-avatar-reset").hidden = !p.avatar;
    $("#me-name").textContent = p.name || user.displayName || "";
    $("#me-email").textContent = user.email || "";
    const kv = (k, v) => `<li><span>${esc(k)}</span><strong>${esc(v || "-")}</strong></li>`;
    $("#me-basic").innerHTML = kv(M.county, p.county) + kv(M.school, p.school) + kv(M.contact, p.contact);
    if (p.subject) $("#me-basic").insertAdjacentHTML("beforeend", `<li><span>${esc(C.me.subjectTitle)}</span><div class="chips">${(p.subjects || []).map((x) => `<span class="chip"><span class="on">${esc(x)}</span></span>`).join("")}</div></li>`);
    renderRemoval();
  }

  // ---------- 申請刪除（deletions/{uid}，每個帳號同時只有一筆） ----------
  // 狀態：new 待核准 → approved 等 00:00 刪除 → done；刪帳號會先到 cleared（等管理員移除登入帳號）；rejected 不核准、failed 刪除失敗
  let removal = null; const REMOVE_OPEN = ["new", "approved", "failed", "cleared"];
  async function loadRemoval() { const d = await db.collection("deletions").doc(user.uid).get(); removal = d.exists ? d.data() : null; }
  const myClasses = () => mine.apps.filter((a, i, L) => a.status === "approved" && L.findIndex((x) => x.status === "approved" && x.classId === a.classId) === i);
  const removeName = (r) => { if (r.scope === "account") return C.remove.account; const a = mine.apps.find((x) => x.classId === r.classId); return a ? `${a.school} ${a.className}` : C.remove.oldClass.replace("{id}", r.classId); };
  async function renderRemoval() {
    const box = $("#me-remove"), R = C.remove, uid = user.uid;
    try { await Promise.all([loadMine(), loadRemoval()]); } catch (e) { box.hidden = true; return; }
    if (!user || user.uid !== uid) return;
    const r = removal, open = r && REMOVE_OPEN.includes(r.status); box.hidden = false;
    box.innerHTML = `<div class="account-heading"><h3>${esc(R.me)}</h3></div>${r ? `<p><b>${esc(R.what.replace("{x}", removeName(r)))}</b></p><p>${esc((R.state[r.status] || "").replace("{d}", fmtDate(toDate(r.createdAt))))}</p>` : `<p>${esc(R.meDesc)}</p>`}
      ${open ? (r.status === "new" ? `<button type="button" class="btn btn-small btn-outline" id="dl-undo">${esc(R.undo)}</button>` : "") : `<a class="btn btn-small btn-outline" href="#delete">${esc(r ? R.again : R.start)}</a>`}`;
  }
  $("#me-remove").addEventListener("click", async (e) => {
    const b = e.target.closest("#dl-undo"); if (!b || !confirm(C.remove.undoAsk)) return; b.disabled = true;
    try { await db.collection("deletions").doc(user.uid).delete(); adminData.removals = null; toast(C.remove.undone); } catch (er) { toast(er.message); }
    renderRemoval();
  });
  function drawRemove() {
    const R = C.remove, v = ($("#dl-what input:checked") || {}).value; if (!v) return;
    const all = v === "account", list = all ? myClasses() : myClasses().filter((a) => a.classId === v), names = list.map((a) => `${a.school} ${a.className}`);
    const items = all ? [...(names.length ? names : []), ...R.listAccount.slice(names.length ? 0 : 1)] : R.listClass;
    $("#dl-list").innerHTML = `<b>${esc(all ? R.willAccount : R.willClass.replace("{c}", names[0] || v))}</b><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${names.length ? `<p>${esc(R.screen)}</p>` : ""}`;
    // 方案還有效，或到期後還在下載期限內，才拿得到資料
    const can = list.filter((a) => { const x = toDate(a.expiresAt); return x && (x > new Date() || ClassExport.windowOf(x, purgeAt)); }), X = C.export;
    $("#dl-save").hidden = !can.length;
    $("#dl-save").innerHTML = `<b>${esc(R.save)}</b><p>${esc(R.saveDesc)}</p>${can.map((a) => `<div class="dl-row" data-save="${esc(a.classId)}">${can.length > 1 ? `<strong>${esc(a.className)}</strong>` : ""}<button type="button" class="btn btn-small" data-kind="html"><span>${esc(X.read)}</span></button><button type="button" class="btn btn-small btn-outline" data-kind="json"><span>${esc(X.backup)}</span></button><p class="msg" role="status"></p></div>`).join("")}`;
  }
  Flow.make("delete", $("#flow-delete"), { check: (s) => (s.dataset.step === "what" && !$("#dl-what input:checked") ? C.flow.pick : ""), enter: (s) => { if (s.dataset.step === "sure") drawRemove(); } });
  async function openRemove() {
    const f = $("#delete-form"), R = C.remove; f.reset(); f.elements.agree.dataset.need = R.needAgree; $("#dl-what").innerHTML = "";
    const tile = (v, t, s) => `<label class="opt"><input type="radio" name="what" value="${esc(v)}"><span><b>${esc(t)}</b><small>${esc(s)}</small></span></label>`;
    try {
      await Promise.all([loadMine(), loadRemoval()]);
      if (removal && REMOVE_OPEN.includes(removal.status)) { location.hash = "#me"; return; }
      $("#dl-what").innerHTML = myClasses().map((a) => tile(a.classId, `${a.school} ${a.className}`, R.classDesc)).join("") + tile("account", R.account, R.accountDesc);
    } catch (e) { $("#delete-msg").textContent = R.fail.replace("{e}", e.message); }
  }
  $("#dl-what").addEventListener("change", () => { $("#delete-form").elements.agree.checked = false; });
  $("#delete-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, R = C.remove, btn = $("#dl-go"), v = f.elements.what.value; if (!user || !v) return;
    btn.disabled = true; btn.textContent = R.sending; $("#delete-msg").textContent = "";
    try {
      await db.collection("deletions").doc(user.uid).set({ uid: user.uid, email: user.email || "", scope: v === "account" ? "account" : "class", classId: v === "account" ? "" : v, status: "new", createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      adminData.removals = null;
      Motion.done(R.sent, btn, () => { f.reset(); location.hash = "#me"; });
    } catch (e) { $("#delete-msg").textContent = R.fail.replace("{e}", e.message); }
    finally { btn.disabled = false; btn.textContent = R.submit; }
  });

  // ---------- 完善資料（users/{uid}）：可以同時是班導和科任 ----------
  let schoolList = null; // schools.json：{ 縣市: [學校, ...] }
  async function loadSchools() {
    if (schoolList) return schoolList;
    try { schoolList = await (await fetch("schools.json?v=3")).json(); } catch (e) { schoolList = {}; }
    return schoolList;
  }
  async function fillSchools() {
    const county = $("#pf-county").value, list = (await loadSchools())[county] || [];
    $("#pf-schools").innerHTML = list.map((n) => `<option value="${esc(n)}"></option>`).join("");
  }
  function syncRoleBoxes() {
    $("#pf-homeroom-box").hidden = !$("#pf-homeroom").checked;
    $("#pf-subject-box").hidden = !$("#pf-subject").checked;
  }
  function renderProfile() {
    const f = $("#profile-form"), p = profile || {}, P = C.profile;
    $("#pf-county").innerHTML = `<option value="">${esc(P.pickCounty)}</option>` + C.counties.map((c) => `<option>${esc(c)}</option>`).join("");
    $("#pf-grade").innerHTML = C.grades.map((g) => `<option>${esc(g)}</option>`).join("");
    $("#pf-subjects").innerHTML = C.subjects.map((x) => `<label class="chip"><input type="checkbox" value="${esc(x)}" ${(p.subjects || []).includes(x) ? "checked" : ""}><span>${esc(x)}</span></label>`).join("");
    f.name.value = p.name || (user && user.displayName) || "";
    f.county.value = p.county || "";
    f.school.value = p.school || "";
    // 聯絡方式存成「LINE：帳號」；沒有種類的舊資料當成「其他」
    const type = P.contactTypes.find((t) => (p.contact || "").startsWith(t + "：")) || (p.contact ? "其他" : P.contactTypes[0]);
    f.contactType.innerHTML = P.contactTypes.map((t) => `<option>${esc(t)}</option>`).join("");
    f.contactType.value = type;
    f.contact.value = type === "其他" ? p.contact || "" : (p.contact || "").slice(type.length + 1);
    f.homeroom.checked = !!p.homeroom;
    f.subject.checked = !!p.subject;
    if (p.grade) f.grade.value = p.grade;
    f.classNo.value = p.classNo || "";
    $("#pf-school").placeholder = P.schoolHint;
    // 已經填過 → 這頁變成「編輯資料」，上面有回個人頁面
    $("#profile-title").textContent = profile ? C.me.editTitle : P.title;
    $("#profile-back").hidden = !profile;
    $("#profile-msg").textContent = "";
    syncRoleBoxes();
    fillSchools();
    fillAvatar($("#id-avatar")); drawBadge();
  }
  // 名牌：邊填邊出現，改到的那一行跳一下
  function drawBadge() {
    const f = $("#profile-form").elements, P = C.profile, name = f.name.value.trim(), school = f.school.value.trim();
    const put = (id, v, dim) => { const el = $(id); if (el.textContent === v) return; el.textContent = v; el.classList.toggle("dim", !!dim); el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop"); };
    if (!(profile && profile.avatar) && !(user && user.photoURL)) $("#id-avatar").textContent = name.charAt(0) || "?";
    put("#id-name", name || P.badgeName, !name);
    put("#id-school", school || P.badgeSchool, !school);
    put("#id-class", f.homeroom.checked ? `${f.grade.value}${f.classNo.value ? f.classNo.value + "班" : ""} ${C.me.roleHomeroom}` : "");
    const box = $("#id-subs"), want = f.subject.checked ? $$("#pf-subjects input:checked").map((x) => x.value) : [];
    $$("span", box).forEach((x) => { if (!want.includes(x.textContent)) x.remove(); });
    const have = $$("span", box).map((x) => x.textContent);
    want.filter((x) => !have.includes(x)).forEach((x) => { const el = document.createElement("span"); el.textContent = x; el.className = "hop"; box.append(el); });
  }
  // 最後一題：全部列出來確認，按「修改」回到那一題
  function drawProfileSum() {
    const f = $("#profile-form").elements, P = C.profile, subs = $$("#pf-subjects input:checked").map((x) => x.value);
    const rows = [["name", P.name.replace(/（.*）/, ""), f.name.value.trim()], ["school", P.school, `${f.county.value} ${f.school.value.trim()}`], ["contact", f.contactType.value, f.contact.value.trim()],
      ["role", P.role, [f.homeroom.checked && C.me.roleHomeroom, f.subject.checked && C.me.roleSubject].filter(Boolean).join("、")]];
    if (f.homeroom.checked) rows.push(["class", P.myClass, `${f.grade.value}${f.classNo.value}班`]);
    if (f.subject.checked) rows.push(["subject", C.me.subjectTitle, subs.join("、")]);
    $("#pf-sum").innerHTML = rows.map(([k, t, v]) => `<li><span>${esc(t)}</span><strong>${esc(v)}</strong><button type="button" class="link-btn" data-go="${k}" aria-label="${esc(C.flow.edit + t)}">${esc(C.flow.edit)}</button></li>`).join("");
  }
  Flow.make("profile", $("#flow-profile"), {
    save: () => !!profile, enter: (x) => { if (x.dataset.step === "done") drawProfileSum(); },
    check(x) {
      const f = $("#profile-form").elements, P = C.profile;
      return x.dataset.step === "role" && !f.homeroom.checked && !f.subject.checked ? P.needRole : x.dataset.step === "class" && !Number(f.classNo.value) ? P.needClass : x.dataset.step === "subject" && !$("#pf-subjects input:checked") ? P.needSubject : "";
    }
  });
  $("#pf-homeroom").addEventListener("change", syncRoleBoxes);
  $("#pf-subject").addEventListener("change", syncRoleBoxes);
  $("#pf-county").addEventListener("change", () => { $("#pf-school").value = ""; fillSchools(); drawBadge(); });
  $("#profile-form").addEventListener("input", () => { $("#profile-msg").textContent = ""; drawBadge(); });
  $("#profile-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, P = C.profile, msg = $("#profile-msg");
    const subjects = $$("#pf-subjects input:checked").map((x) => x.value);
    const data = {
      name: f.name.value.trim(), county: f.county.value, school: f.school.value.trim(),
      contact: f.contactType.value === "其他" ? f.contact.value.trim() : `${f.contactType.value}：${f.contact.value.trim()}`,
      homeroom: f.homeroom.checked, subject: f.subject.checked,
      grade: f.homeroom.checked ? f.grade.value : "", classNo: f.homeroom.checked ? Number(f.classNo.value) || 0 : 0,
      subjects: f.subject.checked ? subjects : [],
      email: user.email || "", updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (!data.homeroom && !data.subject) { msg.textContent = P.needRole; return; }
    if (data.homeroom && !data.classNo) { msg.textContent = P.needClass; return; }
    if (data.subject && !data.subjects.length) { msg.textContent = P.needSubject; return; }
    try {
      await db.doc(`users/${user.uid}`).set(data, { merge: true });
      profile = { ...(profile || {}), ...data }; // 頭像另外存，不要弄丟
      renderHeaderAvatar();
      const h = pendingHash || "#me"; pendingHash = "";
      Motion.done(P.saved, $("#profile-form [type=submit]"), () => { location.hash = h; });
    } catch (e) { msg.textContent = "儲存失敗：" + e.message; }
  });

  // ---------- 申請 ----------
  // 班導才能申請；有試用優惠就自動打折；試用後購買、續約沿用原本的班級代碼
  let ap = { plan: "pro", billing: "month" };
  function applyInfo() {
    const x = C.plans.list.find((p) => p.id === ap.plan), bill = x.year != null ? ap.billing : "month", offer = offerOn();
    const listPrice = bill === "year" ? x.year : x.month;
    return { x, bill, offer, listPrice, price: offer ? offerPrice(listPrice, bill) : listPrice };
  }
  function openApply(params) {
    const p = profile || {}, L = C.plans.list;
    $("#apply-need").hidden = !!p.homeroom; $("#apply-form").hidden = !p.homeroom;
    ap = { plan: L.some((x) => x.id === params.get("plan")) ? params.get("plan") : "pro", billing: params.get("billing") === "year" ? "year" : "month" };
    $("#apply-msg").textContent = "";
    drawApply();
  }
  Flow.make("apply", $("#flow-apply"));
  let apPrice = 0;
  function drawApply(live) {
    const A = C.apply, p = profile || {}, i = applyInfo();
    const opt = (name, v, on, title, sub, pts) => `<label class="opt"><input type="radio" name="${name}" value="${v}" ${on ? "checked" : ""}><span><b>${esc(title)}</b><small>${esc(sub)}</small>${(pts || []).map((x) => `<em>${esc(x)}</em>`).join("")}</span></label>`;
    const per = (n, b) => `${money(i.offer ? offerPrice(n, b) : n)}${b === "year" ? C.plans.perYear : C.plans.perMonth}`;
    $("#ap-plans").innerHTML = C.plans.list.map((x) => opt("plan", x.id, x.id === ap.plan, x.name, per(x.month, "month"), x.points)).join("");
    $("#ap-bill-box").hidden = i.x.year == null;
    $("#ap-bills").innerHTML = i.x.year == null ? "" : opt("billing", "month", i.bill === "month", A.month, per(i.x.month, "month")) + opt("billing", "year", i.bill === "year", A.year, per(i.x.year, "year"));
    const row = (k, v) => `<li><span>${esc(k)}</span><strong>${esc(v || "-")}</strong></li>`;
    $("#ap-sum").innerHTML = row(A.school, p.school) + row(A.className, `${p.grade || ""}${p.classNo || ""}班`) + row(A.teacher, p.name) + row(A.contact, p.contact) + row(A.plan, `${i.x.name} ${A[i.bill]}`);
    $("#ap-price").innerHTML = `<span data-n="${i.price}">${money(i.price)}</span><small>${esc(i.bill === "year" ? C.plans.perYear : C.plans.perMonth)}</small>${i.offer ? `<del>${esc(A.was.replace("{p}", money(i.listPrice)))}</del>` : ""}`;
    if (live) { Motion.count($("#ap-price span"), apPrice, i.price, 500); $("#ap-sum li:last-child").classList.add("flash"); }
    apPrice = i.price;
  }
  $("#apply-form").addEventListener("change", (e) => {
    if (e.target.name !== "plan" && e.target.name !== "billing") return;
    ap[e.target.name] = e.target.value; const name = e.target.name;
    drawApply(true);
    const on = $(`#apply-form input[name=${name}]:checked`); if (on) on.focus();
  });
  $("#apply-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, A = C.apply, btn = $("#ap-go"), p = profile, i = applyInfo();
    if (!user || !p || !p.homeroom) return;
    btn.disabled = true; btn.textContent = A.sending; $("#apply-msg").textContent = "";
    const base = mine.apps.find((a) => a.status === "approved");
    try {
      await db.collection("applications").add({
        uid: user.uid, email: user.email || "",
        school: p.school || "", className: `${p.grade}${p.classNo}班`, classId: base ? base.classId : newClassId(),
        teacher: p.name || "", contact: p.contact || "",
        plan: i.x.id, billing: i.bill, trial: false, note: f.elements.note.value.trim(),
        offer: i.offer, price: i.price, listPrice: i.listPrice,
        status: "pending", createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      try { await loadMine(); } catch (e) { hasClass = true; }
      $("#nav-my").hidden = false; renderTrialUI();
      Motion.done(A.sent, btn, () => { f.reset(); location.hash = "#my"; });
    } catch (e) { $("#apply-msg").textContent = A.fail.replace("{e}", e.message); }
    finally { btn.disabled = false; btn.textContent = A.submit; }
  });

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-save] [data-kind]"); if (!b) return;
    const box = b.closest("[data-save]"), X = C.export, msg = $(".msg", box), label = $("span", b), app = mine.apps.find((x) => x.classId === box.dataset.save && x.status === "approved"); if (!app) return;
    b.disabled = true; label.textContent = X.busy; msg.textContent = "";
    try { await ClassExport.run(db, app, b.dataset.kind); msg.textContent = X.done; }
    catch (er) { msg.textContent = X.fail.replace("{e}", er.message || er); }
    finally { b.disabled = false; label.textContent = b.dataset.kind === "html" ? X.read : X.backup; }
  });

  // ---------- 回報問題 ----------
  Flow.make("report", $("#flow-report"), { check: (s) => (s.dataset.step === "kind" && !$("#rp-kinds input:checked") ? C.flow.pick : "") });
  function openReport() {
    const f = $("#report-form");
    if (!$("#rp-kinds input")) $("#rp-kinds").innerHTML = C.report.kinds.map(([v, t, s]) => `<label class="opt"><input type="radio" name="kind" value="${v}"><span><b>${esc(t)}</b><small>${esc(s)}</small></span></label>`).join("");
    if (!f.elements.reply.value) f.elements.reply.value = (user && user.email) || "";
  }
  $("#rp-kinds").addEventListener("change", (e) => { $("#report-form [name=text]").placeholder = C.report.hint[e.target.value] || ""; });
  $("#report-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, R = C.report, btn = $("#rp-go"); if (!user) return;
    btn.disabled = true; btn.textContent = R.sending; $("#report-msg").textContent = "";
    try {
      await db.collection("reports").add({
        uid: user.uid, email: user.email || "", kind: f.elements.kind.value, text: f.elements.text.value.trim(), reply: f.elements.reply.value.trim(),
        version: C.version, device: navigator.userAgent.slice(0, 300), status: "new", createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      adminData.reports = null;
      Motion.done(R.sent, btn, () => { f.reset(); location.hash = "#home"; });
    } catch (e) { $("#report-msg").textContent = R.fail.replace("{e}", e.message); }
    finally { btn.disabled = false; btn.textContent = R.submit; }
  });

  // ---------- 我的班級 ----------
  async function renderMy() {
    const box = $("#my-box");
    if (!user) { box.innerHTML = `<div class="card center-card"><p>${esc(C.my.needLogin)}</p><button class="btn" type="button" data-open-login>${esc(C.nav.login)}</button></div>`; return; }
    box.innerHTML = `<p class="muted">讀取中…</p>`;
    try {
      await loadMine();
      const list = mine.apps;
      if (!list.length) { box.innerHTML = `<div class="card center-card"><p>${esc(C.my.empty)}</p><a class="btn" href="#plans">${esc(C.home.cta)}</a></div>`; return; }
      const M = C.my, info = trialInfo();
      // 同一個班級代碼只顯示一張卡片（試用後購買、續約都是同一班）：以最新的已開通申請為主
      const groups = [];
      list.forEach((a) => { let g = groups.find((x) => x[0].classId === a.classId); if (!g) groups.push((g = [])); g.push(a); });
      box.innerHTML = groups.map((g) => {
        const a = g.find((x) => x.status === "approved") || g[0];
        const buying = g.find((x) => x !== a && x.status === "pending");
        const exp = toDate(a.expiresAt);
        const days = exp ? Math.ceil((exp - Date.now()) / 86400000) : null;
        const approved = a.status === "approved";
        const isTrial = approved && a.trialActive, save = approved ? ClassExport.windowOf(exp, purgeAt) : null, X = C.export;
        const offer = info && info.offer && info.app.classId === a.classId && !buying;
        const planName = (x) => `${planLabel(x.plan)} ${x.billing === "year" ? "年繳" : "月繳"}`;
        const left = exp && exp > Date.now() ? days : 0;
        return `<div class="card class-card ${approved ? "" : "simple"}">
          <div class="cc-top"><div class="cc-name"><p>${esc(a.school)}</p><h3>${esc(a.className)}</h3><span class="status ${esc(a.status)}">${esc(M.status[a.status] || a.status)}</span>
            ${approved ? `<a class="btn btn-big" href="#manage?c=${encodeURIComponent(a.classId)}">${esc(M.manage)}</a>` : a.status === "rejected" ? `<a class="btn btn-outline" href="#plans">${esc(M.reapply)}</a>` : ""}</div>
          ${approved ? `<div class="cc-screen"><div class="cc-panel"><p>${esc(M.howto)}</p><dl><div><dt>${esc(M.classId)}</dt><dd>${esc(a.classId)}</dd></div><div><dt>${esc(M.joinKey)}</dt><dd>${esc(a.joinKey || "-")}</dd></div></dl>${window.CLASS_APP_DOWNLOAD_URL ? `<a href="${esc(window.CLASS_APP_DOWNLOAD_URL)}">${esc(M.download)}</a>` : ""}</div></div>` : ""}</div>
          ${save ? `<section class="save-box" data-save="${esc(a.classId)}"><div><h4>${esc(X.title)}</h4><p><b>${esc(X.left.replace("{d}", fmtDate(save.end)).replace("{n}", save.left))}</b></p>${purgeAt ? `<p>${esc(X.purge)}</p>` : ""}<p>${esc(X.desc)}</p></div>
            <div class="save-btns"><button type="button" class="btn" data-kind="html"><span>${esc(X.read)}</span><small>${esc(X.readHint)}</small></button><button type="button" class="btn btn-outline" data-kind="json"><span>${esc(X.backup)}</span><small>${esc(X.backupHint)}</small></button></div><p class="msg" role="status"></p></section>` : ""}
          <div class="cc-plan ${approved && !left ? "over" : ""}"><div class="cc-plan-name"><b>${isTrial ? esc(M.trialNow) : esc(planLabel(a.plan))}</b>${isTrial && a.afterPlan ? `<small>${esc(M.after.replace("{plan}", planLabel(a.afterPlan)))}</small>` : ""}</div>
            ${approved ? `<div><b>${esc(left ? M.daysLeft.replace("{n}", left) : M.expired)}</b><small>${esc(M.expires)} ${esc(fmtDate(exp))}</small></div>` : ""}
            ${buying ? `<p>${esc(M.buying.replace("{plan}", planName(buying)))}</p>` : offer ? `<p>${esc(info.trialing ? C.plans.trialOffer : C.plans.offerLeft.replace("{t}", fmtLeft(info.end - Date.now())))}</p>` : ""}
            ${approved && !buying ? `<a class="btn btn-outline" href="#plans">${esc(offer ? M.buyOffer : M.renew)}</a>` : ""}</div>
        </div>`;
      }).join("");
    } catch (e) { box.innerHTML = `<div class="card"><p class="msg">讀取失敗：${esc(e.message)}</p></div>`; }
  }

  // ---------- 管理（照 ShareACC：上面分頁＋搜尋／篩選／筆數，下面是卡片清單） ----------
  const randomKey = () => { const s = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let k = ""; crypto.getRandomValues(new Uint32Array(8)).forEach((n) => (k += s[n % s.length])); return k; };
  const addDays = (d, from) => { const x = from ? new Date(from) : new Date(); x.setDate(x.getDate() + d); return x; };
  const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const daysLeft = (d) => (d ? Math.ceil((d - Date.now()) / 86400000) : null);
  let adminTab = "apps", adminData = { apps: null, classes: null, teachers: null };

  function indicator(text, kind) {
    const el = $("#admin-indicator"); el.textContent = text || ""; el.dataset.kind = kind || "";
    clearTimeout(indicator.t); if (text) indicator.t = setTimeout(() => (el.textContent = ""), 2500);
  }

  async function loadAdmin(tab, force) {
    if (adminData[tab] && !force) return adminData[tab];
    const col = { apps: "applications", classes: "plans", teachers: "users", reports: "reports" }[tab];
    if (tab === "cleanup") {
      const [set, last] = await Promise.all([db.collection("settings").doc("cleanup").get(), db.collection("cleanup").doc("latest").get()]);
      return (adminData.cleanup = { set: set.data() || {}, last: last.exists ? last.data() : null });
    }
    if (tab === "removals") {
      const [s] = await Promise.all([db.collection("deletions").get(), loadAdmin("apps")]);
      adminData.removals = s.docs.map((d) => ({ id: d.id, ...d.data() })); updateBadge(); return adminData.removals;
    }
    const snap = await db.collection(col).get();
    adminData[tab] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (tab === "classes") adminData.classes = adminData.classes.filter((c) => !c.removed); // 帳號已刪除的班級只留到期日，不用列
    if (tab === "apps" || tab === "reports") updateBadge();
    return adminData[tab];
  }
  function updateBadge() {
    const n = (adminData.apps || []).filter((a) => a.status === "pending").length, b = $("#admin-badge");
    b.textContent = n; b.hidden = !n;
    const r = (adminData.reports || []).filter((x) => x.status === "new").length; $("#report-badge").textContent = r; $("#report-badge").hidden = !r;
    const x = (adminData.removals || []).filter((y) => ["new", "failed", "cleared"].includes(y.status)).length; $("#removal-badge").textContent = x; $("#removal-badge").hidden = !x;
  }

  async function renderAdmin() {
    const A = C.admin;
    if (!user) return;
    $("#admin-guard").innerHTML = isAdmin ? "" : `<div class="card center-card"><p>${esc(A.notAdmin)}</p><p class="muted">${esc(A.uidHint)}</p><p class="uid">${esc(user.uid)}</p></div>`;
    $("#admin-body").hidden = !isAdmin;
    if (!isAdmin) return;
    $("#tab-reports").hidden = !C.report.show; $("#cleanup-box").hidden = adminTab !== "cleanup"; if (adminTab !== "cleanup") $("#cleanup-box").innerHTML = "";
    $$("[data-admin-tab]").forEach((b) => b.classList.toggle("active", b.dataset.adminTab === adminTab));
    $("#admin-search").placeholder = A.search[adminTab];
    const f = $("#admin-filter"), keep = f.dataset.tab === adminTab ? f.value : null;
    f.innerHTML = A.filters[adminTab].map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("");
    f.dataset.tab = adminTab; if (keep) f.value = keep;
    $("#admin-list").innerHTML = `<p class="muted">${esc(A.loading)}</p>`;
    try {
      await loadAdmin(adminTab);
      if (!adminData.apps) loadAdmin("apps").catch(() => {}); // 申請、回報分頁的數字徽章
      if (C.report.show && !adminData.reports) loadAdmin("reports").catch(() => {});
      if (!adminData.removals) loadAdmin("removals").catch(() => {});
      drawAdminList();
    } catch (e) { $("#admin-list").innerHTML = `<p class="msg">${esc(A.failed + e.message)}</p>`; }
  }

  // 同一班已經有加入碼（試用後購買、續約）就沿用，不然大屏要重新輸入
  const keyOfClass = (id) => ((adminData.apps || []).find((x) => x.classId === id && x.status === "approved" && x.joinKey) || {}).joinKey || "";
  function drawAdminList() {
    const A = C.admin, q = $("#admin-search").value.trim().toLowerCase(), filter = $("#admin-filter").value;
    const match = (...xs) => !q || xs.some((x) => String(x || "").toLowerCase().includes(q));
    let html = "", n = 0;
    if (adminTab === "apps") {
      const list = (adminData.apps || []).filter((a) => (filter === "all" || a.status === filter) && match(a.school, a.className, a.teacher, a.classId, a.email))
        .sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
      n = list.length;
      html = list.map((a) => {
        const exp = toDate(a.expiresAt) || addDays(a.trial ? 14 : a.billing === "year" ? 365 : 31);
        return `<article class="order-card status-${esc(a.status)} admin-item" data-id="${esc(a.id)}">
          <div class="order-head"><strong>${esc(a.school)} ${esc(a.className)}</strong><span class="status ${esc(a.status)}">${esc(C.my.status[a.status] || a.status)}</span></div>
          <div class="meta">${esc(a.teacher)}｜${esc(a.contact)}｜${esc(a.email)}<br>
            代碼 <b>${esc(a.classId)}</b>｜${a.selfTrial ? `${esc(A.selfTrial)} PRO 14 天` : `${esc(planLabel(a.afterPlan || a.plan))} ${a.billing === "year" ? "年繳" : "月繳"}${a.trial ? `｜${esc(A.trial)} PRO` : ""}`}｜${esc(fmtDate(toDate(a.createdAt)))}
            ${a.price != null ? `<br>${a.offer ? `${esc(A.offerPrice)} ${money(a.price)}（原價 ${money(a.listPrice)}）` : money(a.price)}` : ""}
            ${a.note ? `<br>備註：${esc(a.note)}` : ""}</div>
          <div class="edit">
            <label>${esc(C.apply.plan)}<select name="plan">${["go", "pro"].map((p) => `<option value="${p}" ${(a.status === "pending" && a.trial ? "PRO" : planLabel(a.plan)) === planLabel(p) ? "selected" : ""}>${planLabel(p)}</option>`).join("")}</select></label>
            <label>${esc(A.expiresAt)}<input type="date" name="exp" value="${isoDate(exp)}"></label>
            <label>${esc(A.joinKey)}<input name="key" value="${esc(a.joinKey || keyOfClass(a.classId) || randomKey())}" maxlength="20"></label>
            <button class="btn btn-small" data-act="approve">${esc(a.status === "approved" ? A.save : A.approve)}</button>
            ${a.status === "pending" ? `<button class="btn btn-small btn-danger" data-act="reject">${esc(A.reject)}</button>` : ""}
          </div></article>`;
      }).join("");
    } else if (adminTab === "classes") {
      const list = (adminData.classes || []).filter((c) => {
        const d = daysLeft(toDate(c.expiresAt));
        const ok = filter === "all" || (filter === "expired" && d !== null && d < 0) || (filter === "soon" && d !== null && d >= 0 && d <= 7) || (filter === "active" && d !== null && d >= 0);
        return ok && match(c.id, c.school, c.className);
      }).sort((a, b) => (toDate(a.expiresAt) || 0) - (toDate(b.expiresAt) || 0));
      n = list.length;
      html = `<div class="tenant-grid">` + list.map((c) => {
        const d = daysLeft(toDate(c.expiresAt));
        const left = d === null ? "-" : d < 0 ? A.expired : A.daysLeft.replace("{n}", d);
        return `<button class="tenant-card ${d !== null && d < 0 ? "expired" : d !== null && d <= 7 ? "soon" : ""}" type="button" data-class="${esc(c.id)}">
          <span class="tenant-head"><strong>${esc(c.id)}</strong><span class="plan-chip ${planLabel(c.plan).toLowerCase()}">${esc(planLabel(c.plan))}${c.trialActive ? " 試用" : ""}</span></span>
          <span class="tenant-sub">${esc(c.school || "")} ${esc(c.className || "")}</span>
          <span class="tenant-info"><span>${esc(fmtDate(toDate(c.expiresAt)))}</span><b>${esc(left)}</b></span></button>`;
      }).join("") + `</div>`;
    } else if (adminTab === "removals") {
      const K = A.removals, order = { failed: 0, new: 1, cleared: 2, approved: 3 };
      const list = (adminData.removals || []).filter((r) => (filter === "all" || (filter === "open" ? r.status in order : r.status === filter)) && match(r.email, r.classId, ...removalClasses(r)))
        .sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || (toDate(a.createdAt) || 0) - (toDate(b.createdAt) || 0));
      n = list.length;
      const btn = (to, t, cls = "btn-outline") => `<button type="button" class="btn btn-small ${cls}" data-removal="${to}">${esc(t)}</button>`;
      html = `<div class="rp-list">` + list.map((r) => {
        const names = removalClasses(r), at = toDate(r.createdAt), all = r.scope === "account";
        return `<article class="rp-item rm-item rm-${esc(r.status)}" data-id="${esc(r.id)}"><header><b>${esc(K.state[r.status] || r.status)}</b><time>${esc(K.sentAt.replace("{d}", fmtDate(at)))}</time></header>
          <div><p class="rm-what">${esc(all ? K.account : names[0] || r.classId)}</p><p>${esc(r.email || K.gone)}</p>${all && r.status !== "done" && r.status !== "cleared" ? `<p>${esc(names.join("、") || K.none)}</p>` : ""}
          ${r.status === "new" ? `<p><b>${esc(K.due.replace("{d}", fmtDate(workdays(at || new Date(), 7))))}</b></p>` : K[`${r.status}Hint`] ? `<p>${esc(K[`${r.status}Hint`])}</p>` : ""}</div>
          <footer>${r.status === "new" ? btn("approved", K.approve, "btn-danger") + btn("rejected", K.reject) : r.status === "failed" ? btn("approved", K.retry, "btn-danger") : r.status === "approved" ? btn("new", K.cancel) : r.status === "cleared" ? `<a class="btn btn-small" href="https://console.firebase.google.com/project/class-app-public/authentication/users" target="_blank" rel="noopener">${esc(K.openAuth)}</a>` + btn("done", K.finish) : ""}</footer></article>`;
      }).join("") + `</div>`;
    } else if (adminTab === "cleanup") {
      const K = A.cleanup, d = adminData.cleanup || { set: {}, last: null }, on = !!d.set.enabled, last = d.last, at = last && toDate(last.at), label = Object.fromEntries(A.filters.cleanup);
      $("#cleanup-box").innerHTML = `<div class="cl-head ${on ? "on" : ""}"><div><b>${esc(on ? K.on : K.off)}</b><p>${esc(on ? K.onDesc.replace("{d}", fmtDate(toDate(d.set.startAt) || new Date())) : K.offDesc)}</p><p>${esc(at ? K.last.replace("{t}", `${fmtDate(at)} ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`) : K.never)}</p>${last && last.stopped ? `<p><b>${esc(K.stopped)}</b></p>` : ""}</div>
        <button type="button" class="btn ${on ? "btn-outline" : ""}" data-cleanup="${on ? "off" : "on"}">${esc(on ? K.turnOff : K.turnOn)}</button></div>`;
      const list = ((last && last.list) || []).filter((x) => (filter === "all" || x.state === filter) && match(x.school, x.className, x.classId));
      n = list.length;
      html = `<div class="tenant-grid">` + list.map((x) => `<div class="tenant-card cl-item"><span class="tenant-head"><strong>${esc(x.school)} ${esc(x.className)}</strong></span><span class="tenant-sub">${esc(x.classId)}</span><span class="tenant-info"><span>${esc(K.expired.replace("{d}", fmtDate(toDate(x.expiresAt))))}</span><b class="cl-${esc(x.state)}">${esc(label[x.state] || x.state)}</b></span></div>`).join("") + `</div>`;
    } else if (adminTab === "reports") {
      const list = (adminData.reports || []).filter((r) => (filter === "all" || r.status === filter) && match(r.text, r.email, r.reply))
        .sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
      n = list.length;
      html = `<div class="rp-list">` + list.map((r) => `<article class="rp-item" data-id="${esc(r.id)}">
          <header><b>${esc((C.report.kinds.find((k) => k[0] === r.kind) || [0, r.kind])[1])}</b><time>${esc(fmtDate(toDate(r.createdAt)))}</time></header>
          <p class="rp-text">${esc(r.text)}</p>
          <footer><span>${esc(A.replyTo)} ${esc(r.reply)}</span><small>${esc(r.email)}<br>${esc(r.version)} ${esc(r.device)}</small><button type="button" class="btn btn-small ${r.status === "new" ? "" : "btn-outline"}" data-report="${r.status === "new" ? "done" : "new"}">${esc(r.status === "new" ? A.markDone : A.markNew)}</button></footer>
        </article>`).join("") + `</div>`;
    } else {
      const list = (adminData.teachers || []).filter((t) => (filter === "all" || (filter === "homeroom" && t.homeroom) || (filter === "subject" && t.subject)) && match(t.name, t.school, t.email, t.county))
        .sort((a, b) => String(a.school || "").localeCompare(String(b.school || ""), "zh-Hant"));
      n = list.length;
      html = `<div class="tenant-grid">` + list.map((t) => `<div class="tenant-card teacher">
          <span class="tenant-head"><span class="mini-avatar">${esc((t.name || t.email || "?").replace(/老師$/, "").charAt(0))}</span><strong>${esc(t.name || "-")}</strong></span>
          <span class="tenant-sub">${esc(t.county || "")} ${esc(t.school || "")}</span>
          <span class="tenant-sub">${esc(t.email || "")}</span>
          <span class="role-tags left">${t.homeroom ? `<span class="role-tag">${esc(A.homeroom)} ${esc(t.grade || "")}${esc(t.classNo || "")}班</span>` : ""}${t.subject ? `<span class="role-tag sub">${esc(A.subject)} ${esc((t.subjects || []).join("、"))}</span>` : ""}</span>
        </div>`).join("") + `</div>`;
    }
    $("#admin-list").innerHTML = html;
    $("#admin-count").textContent = A.count.replace("{n}", n);
    $("#admin-empty").hidden = n > 0; $("#admin-empty").textContent = A.empty;
  }

  $$("[data-admin-tab]").forEach((b) => b.addEventListener("click", () => { adminTab = b.dataset.adminTab; $("#admin-search").value = ""; renderAdmin(); }));
  $("#admin-search").addEventListener("input", drawAdminList);
  $("#admin-filter").addEventListener("change", drawAdminList);
  $("#admin-reload").addEventListener("click", async () => { adminData[adminTab] = null; await renderAdmin(); indicator(C.admin.reloaded, "success"); });
  $("#admin-list").addEventListener("click", (e) => {
    const rp = e.target.closest("[data-report]"); if (rp) return markReport(rp);
    const rm = e.target.closest("[data-removal]"); if (rm) return markRemoval(rm);
    const btn = e.target.closest("[data-act]"); if (btn) return adminAction(btn);
    const card = e.target.closest("[data-class]"); if (card) openClassModal(card.dataset.class);
  });

  $("#cleanup-box").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-cleanup]"); if (!b) return; const on = b.dataset.cleanup === "on";
    if (on && !confirm(C.admin.cleanup.ask)) return;
    b.disabled = true;
    try {
      await db.collection("settings").doc("cleanup").set(on ? { enabled: true, startAt: firebase.firestore.FieldValue.serverTimestamp() } : { enabled: false }, { merge: true });
      adminData.cleanup = null; await renderAdmin(); indicator(C.admin.saved, "success");
    } catch (er) { indicator(C.admin.failed + er.message, "error"); b.disabled = false; }
  });
  // 申請刪除的是哪些班級：只看這個帳號自己的申請紀錄
  const removalClasses = (r) => [...new Set((adminData.apps || []).filter((a) => a.uid === r.id && a.status === "approved" && (r.scope === "account" || a.classId === r.classId)).map((a) => `${a.school} ${a.className}（${a.classId}）`))];
  // 往後算 n 個工作日（只扣週六、週日）
  function workdays(from, n) { const d = new Date(from); while (n) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; }
  async function markRemoval(btn) {
    const id = btn.closest(".rp-item").dataset.id, to = btn.dataset.removal, K = C.admin.removals, r = adminData.removals.find((x) => x.id === id), names = removalClasses(r).join("、");
    if (to === "approved" && !confirm(K.ask.replace("{x}", () => (r.scope === "account" ? K.account + (names ? `：${names}` : "") : names || r.classId)).replace("{e}", () => r.email))) return;
    btn.disabled = true;
    try {
      // 老師可能剛撤回又改成別的內容：和畫面上看到的不一樣就不處理
      const ref = db.collection("deletions").doc(id), s = await ref.get(), now = s.exists ? s.data() : {};
      if (now.status !== r.status || now.scope !== r.scope || now.classId !== r.classId) throw new Error(K.changed);
      const set = to === "done" ? { status: to, email: "" } : { status: to };
      await ref.update(set); Object.assign(r, set); updateBadge(); drawAdminList(); indicator(C.admin.saved, "success");
    } catch (e) { indicator(C.admin.failed + e.message, "error"); btn.disabled = false; }
  }
  async function markReport(btn) {
    btn.disabled = true;
    try {
      const id = btn.closest(".rp-item").dataset.id, status = btn.dataset.report;
      await db.doc(`reports/${id}`).update({ status });
      const r = (adminData.reports || []).find((x) => x.id === id); if (r) r.status = status;
      updateBadge(); drawAdminList(); indicator(C.admin.saved, "success");
    } catch (e) { indicator(C.admin.failed + e.message, "error"); btn.disabled = false; }
  }
  async function adminAction(btn) {
    const card = btn.closest(".admin-item"), id = card.dataset.id, A = C.admin;
    btn.disabled = true;
    try {
      if (btn.dataset.act === "reject") {
        await db.doc(`applications/${id}`).update({ status: "rejected" });
      } else {
        const app = (await db.doc(`applications/${id}`).get()).data();
        const plan = $("[name=plan]", card).value;
        const exp = new Date($("[name=exp]", card).value + "T23:59:59");
        const key = $("[name=key]", card).value.trim();
        if (!key || isNaN(exp)) throw new Error("到期日和加入碼都要填");
        const ts = firebase.firestore.Timestamp.fromDate(exp);
        // 試用：先開 PRO 14 天，記下之後要改成的方案（老師申請時選的）；付錢後管理員在班級視窗按「轉正式」
        const afterPlan = app.afterPlan || app.plan, afterBilling = app.billing || "month";
        const sameDay = isoDate(toDate(app.expiresAt) || new Date(0)) === $("[name=exp]", card).value; // 到期日沒改才算還在試用
        const trialActive = plan === "pro" && (app.status === "pending" ? !!app.trial : !!app.trialActive && sameDay);
        const batch = db.batch();
        batch.set(db.doc(`plans/${app.classId}`), { plan, expiresAt: ts, school: app.school, className: app.className, ownerUid: app.uid, trialActive, afterPlan, afterBilling }, { merge: true });
        batch.set(db.doc(`classSecrets/${app.classId}`), { joinKey: key });
        batch.update(db.doc(`applications/${id}`), { status: "approved", plan, expiresAt: ts, joinKey: key, trialActive, afterPlan });
        // 同一班之前的申請（例如試用）也一起更新，老師的「我的班級」和試用優惠才會跟著結束
        const others = await db.collection("applications").where("classId", "==", app.classId).where("status", "==", "approved").get();
        others.forEach((d) => { if (d.id !== id) batch.update(d.ref, { plan, expiresAt: ts, joinKey: key, trialActive }); });
        await batch.commit();
        adminData.classes = null;
      }
      indicator(btn.dataset.act === "reject" ? A.saved : A.done, "success");
      adminData.apps = null; renderAdmin();
    } catch (e) { indicator(A.failed + e.message, "error"); btn.disabled = false; }
  }

  // 班級詳細：改方案、延長到期日、換加入碼
  let classEditing = null;
  function openClassModal(id) {
    const c = (adminData.classes || []).find((x) => x.id === id); if (!c) return;
    classEditing = c;
    const f = $("#class-form");
    $("#class-modal-title").textContent = c.id;
    $("#class-modal-sub").textContent = `${c.school || ""} ${c.className || ""}`;
    f.plan.value = c.plan === "go" ? "go" : "pro";
    f.exp.value = isoDate(toDate(c.expiresAt) || new Date());
    f.key.value = ""; $("#class-msg").textContent = "";
    // 試用中：顯示之後的方案，「轉正式」一鍵改成老師選的方案＋繳費期間
    const tb = $("#class-trial");
    tb.hidden = !c.trialActive;
    $("#class-trial-convert").hidden = !c.afterPlan; // 自助試用沒有事先選方案，等老師送購買申請再開通
    if (c.trialActive) $("#class-trial-text").textContent = c.afterPlan ? `PRO 試用中，之後是 ${planLabel(c.afterPlan)}（${c.afterBilling === "year" ? "年繳" : "月繳"}）` : "PRO 試用中（老師還沒買方案）";
    $("#class-modal").hidden = false; document.body.classList.add("lock");
  }
  const closeClassModal = () => { $("#class-modal").hidden = true; document.body.classList.remove("lock"); };
  $("#class-modal-close").addEventListener("click", closeClassModal);
  $("#class-modal").addEventListener("click", (e) => { if (e.target.id === "class-modal") closeClassModal(); });
  $$("[data-add-days]").forEach((b) => b.addEventListener("click", () => {
    const f = $("#class-form"), base = new Date(f.exp.value), from = isNaN(base) || base < new Date() ? new Date() : base;
    f.exp.value = isoDate(addDays(+b.dataset.addDays, from));
  }));
  $("#class-trial-convert").addEventListener("click", () => {
    const c = classEditing, f = $("#class-form"); if (!c) return;
    f.plan.value = c.afterPlan === "go" ? "go" : "pro";
    const d = new Date(); d.setDate(d.getDate() + (c.afterBilling === "year" ? 365 : 31));
    f.exp.value = isoDate(d);
  });
  $("#class-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, c = classEditing; if (!c) return;
    try {
      const ts = firebase.firestore.Timestamp.fromDate(new Date(f.exp.value + "T23:59:59"));
      // 改了方案或到期日 → 試用結束（轉正式）；只改加入碼就還是試用
      const trialActive = !!c.trialActive && f.plan.value === "pro" && isoDate(toDate(c.expiresAt) || new Date()) === f.exp.value;
      const batch = db.batch();
      batch.set(db.doc(`plans/${c.id}`), { plan: f.plan.value, expiresAt: ts, trialActive }, { merge: true });
      if (f.key.value.trim()) batch.set(db.doc(`classSecrets/${c.id}`), { joinKey: f.key.value.trim() });
      // 同步老師的申請，「我的班級」才會顯示新的方案和到期日
      const apps = await db.collection("applications").where("classId", "==", c.id).where("status", "==", "approved").get();
      apps.forEach((d) => batch.update(d.ref, { plan: f.plan.value, expiresAt: ts, trialActive, ...(f.key.value.trim() ? { joinKey: f.key.value.trim() } : {}) }));
      await batch.commit();
      closeClassModal(); indicator(C.admin.saved, "success");
      adminData.classes = null; renderAdmin();
    } catch (e) { $("#class-msg").textContent = C.admin.failed + e.message; }
  });

  // ---------- 開始 ----------
  fillText();
  renderPlans();
  route();
  initFirebase().catch((e) => toast("Firebase 載入失敗：" + e.message));
})();
