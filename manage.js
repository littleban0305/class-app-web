// 班級管理（#manage?c=班級代碼&t=分頁）v1.0.4
// 取代原本的 Flutter 教師後台，分階段搬過來。讀寫的資料格式跟大屏 App（class_app）完全一樣：
// - classes/{班級}：公開資料（大屏看的），寫的時候只 merge 有改的欄位
// - classes/{班級}/private/state：教師完整資料，一樣只 merge 有改的欄位
// - classes/{班級}/appearance/bigscreen：大屏外觀（背景圖、底板透明度、深色模式、聯絡簿字級）
// - classes/{班級}/records/{欄位}__{yyyy-MM}：會一直累積的紀錄（登記、簽到…）按月拆開存，{field, month, items, pos}
// - classes/{班級}/submissions：大屏送來的登記（不乖、遲到）；網站開著時會收進登記紀錄（跟教師後台一樣）
// 網站帳號要先用加入碼登記成 classes/{班級}/members/{uid}，Firestore 規則才讓它讀寫（跟大屏一樣）。
(() => {
  const C = window.CONTENT, M = C.manage;
  const CA = window.ClassApp;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = CA.esc;
  const fmt = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ""));
  const TABS = ["roster", "seats", "attendance", "schedule", "time", "diary", "vote", "rating", "materials", "chat", "settings", "appearance"];
  /** 這幾頁收到雲端更新（大屏簽到、登記、聯絡簿、評分）時自動重畫（「時間」頁有很多輸入框，不自動重畫） */
  const LIVE_TABS = ["roster", "seats", "attendance", "schedule", "diary", "rating"];

  // 選單分組和圖示
  const GROUPS = [["people", ["roster", "seats", "attendance"]], ["lesson", ["schedule", "time", "diary", "materials"]], ["interact", ["vote", "rating", "chat"]], ["system", ["settings", "appearance"]]];
  const ICONS = {
    roster: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5"/>',
    seats: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    attendance: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.8 2.8L16 9.5"/>',
    schedule: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.5l3.5 2"/>',
    diary: '<path d="M6 3.5h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6zM6 3.5v17M10 8.5h5M10 12.5h5"/>',
    materials: '<path d="M12 6.5C10 4.8 7 4.5 3.5 4.5v14c3.500 0 6.500.3 8.500 2 2-1.700 5-2 8.500-2v-14c-3.500 0-6.500.3-8.500 2zM12 6.500v14"/>',
    vote: '<path d="M5 20.500v-7M12 20.500v-16M19 20.500v-10"/>',
    rating: '<path d="M12 3.500l2.600 5.300 5.900.8-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.300-4.100 5.900-.8z"/>',
    chat: '<path d="M4 5h16v11.500H11l-4.500 4v-4H4z"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
    appearance: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800h2a3 3 0 0 0 3-3c0-5-3.800-9-8.500-9z"/><path d="M8 10h.01M12 7.500h.01M16 10h.01"/>'
  };
  let cls = null; // { id, app, pub, priv, look }
  let tab = "roster";
  let unsubs = [];

  // ---------- 資料層（之後的分頁都用這幾個） ----------
  const fv = () => firebase.firestore.FieldValue;
  const classRef = (id) => CA.db.collection("classes").doc(id);
  const D = {
    /** 這個網站帳號加入班級（已經加入過就直接成功） */
    async ensureMember(id, joinKey) {
      const ref = classRef(id).collection("members").doc(CA.user.uid);
      const snap = await ref.get();
      if (snap.exists) return;
      await ref.set({ joinKey: String(joinKey || ""), joinedAt: fv().serverTimestamp() });
    },
    async loadPublic(id) { const s = await classRef(id).get(); return s.exists ? s.data() : {}; },
    async loadPrivate(id) { const s = await classRef(id).collection("private").doc("state").get(); return s.exists ? s.data() : {}; },
    /** 即時監聽公開資料和教師私有資料；回傳取消監聽的函式 */
    watch(id, onPub, onPriv) {
      const err = (e) => console.warn("[manage] watch failed", e);
      return [
        classRef(id).onSnapshot((s) => onPub(s.exists ? s.data() : {}), err),
        classRef(id).collection("private").doc("state").onSnapshot((s) => onPriv(s.exists ? s.data() : {}), err)
      ];
    },
    async loadLook(id) { const s = await classRef(id).collection("appearance").doc("bigscreen").get(); return s.exists ? s.data() : {}; },
    /** 公開欄位（大屏會收到）：只 merge 給的欄位 */
    writePublic(id, fields) { return classRef(id).set({ ...fields, updatedAt: fv().serverTimestamp() }, { merge: true }); },
    /** 教師私有欄位（private/state）：只 merge 給的欄位（會按月拆的紀錄欄位之後另外處理，這裡不能放） */
    writePrivate(id, fields) {
      return classRef(id).collection("private").doc("state").set({ ...fields, updatedAt: fv().serverTimestamp() }, { merge: true });
    },
    /** 同時是公開也是私有的欄位（例如 PIN 碼、課表）：兩邊都寫，教師後台和大屏才會一致 */
    writeBoth(id, fields) { return Promise.all([D.writePublic(id, fields), D.writePrivate(id, fields)]); },
    writeLook(id, fields) {
      return classRef(id).collection("appearance").doc("bigscreen").set({ ...fields, updatedAt: fv().serverTimestamp() }, { merge: true });
    }
  };
  window.ClassData = D;

  // ---------- 座位（格式跟 App 的 SeatData 一樣） ----------
  const int = (v, d) => (typeof v === "number" && isFinite(v) ? Math.trunc(v) : typeof v === "string" && /^-?\d+$/.test(v.trim()) ? Number(v) : d);
  const normSeat = (j) => ({
    number: typeof j.number === "string" ? j.number : "", name: typeof j.name === "string" ? j.name : "",
    row: int(j.row, 0), slot: int(j.slot, -1),
    gender: typeof j.gender === "string" ? j.gender : "", label: typeof j.label === "string" ? j.label : "",
    note: typeof j.note === "string" ? j.note : ""
  });
  /** 目前的座位：教師私有資料為主（沒有就用公開資料） */
  function seatsNow() {
    const raw = Array.isArray(cls.priv.seats) ? cls.priv.seats : Array.isArray(cls.pub.seats) ? cls.pub.seats : [];
    return raw.filter((x) => x && typeof x === "object").map(normSeat);
  }
  /** 存座位：公開、私有都寫 seats */
  async function saveSeats(list) {
    try {
      await Promise.all([D.writePublic(cls.id, { seats: list }), D.writePrivate(cls.id, { seats: list })]);
      cls.priv.seats = list; cls.pub.seats = list;
      return true;
    } catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); return false; }
  }
  const seatNum = (s) => { const n = parseInt(String(s).replace(/[^0-9]/g, ""), 10); return isNaN(n) ? 9999 : n; };
  const bySeatNumber = (a, b) => seatNum(a.number) - seatNum(b.number) || (a.number < b.number ? -1 : a.number > b.number ? 1 : 0);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const genderClass = (g) => (g === "男" ? "boy" : g === "女" ? "girl" : "");
  const two = (n) => String(n).padStart(2, "0");
  const dateKey = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const timeKey = (d) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

  // ---------- 按月拆開的紀錄（records）和送件匣（submissions） ----------
  const REC = { shards: {}, cache: {}, cleared: new Set(), deleted: new Set(), ready: false };
  const canon = (v) => Array.isArray(v) ? v.map(canon)
    : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v;
  const shardContent = (d) => JSON.stringify(canon({ items: d.items, pos: d.pos }));
  const monthOf = (item) => {
    for (const k of ["date", "weekStart"]) { const v = item && item[k]; if (typeof v === "string" && /^\d{4}-\d{2}/.test(v)) return v.slice(0, 7); }
    return "misc";
  };
  /** 登記紀錄（StudentRecord）只留 App 的 7 個欄位 */
  const normRecord = (j) => {
    const t = typeof j.type === "string" ? j.type : "秩序不佳";
    return {
      id: typeof j.id === "string" ? j.id : "", studentNumber: typeof j.studentNumber === "string" ? j.studentNumber : "",
      studentName: typeof j.studentName === "string" ? j.studentName : "", date: typeof j.date === "string" ? j.date : "",
      time: typeof j.time === "string" ? j.time : "", type: t === "秩序" ? "秩序不佳" : t, note: typeof j.note === "string" ? j.note : ""
    };
  };
  /** 一個欄位的完整清單：月份文件照 pos 排回原本順序；沒有月份文件就用 private/state 裡的舊資料 */
  function fieldList(field) {
    const parts = [];
    Object.values(REC.shards).forEach((d) => {
      if (d.field !== field) return;
      const items = Array.isArray(d.items) ? d.items : [], pos = Array.isArray(d.pos) ? d.pos : [];
      items.forEach((it, i) => parts.push([typeof pos[i] === "number" ? pos[i] : 1 << 30, it]));
    });
    if (!parts.length && !REC.cleared.has(field) && Array.isArray(cls.priv[field])) return cls.priv[field].slice();
    return parts.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  const studentRecords = () => fieldList("studentRecords").filter((x) => x && typeof x === "object").map(normRecord);
  /** 寫一個欄位：只寫有變的月份、刪掉清單裡沒有的月份、第一次寫時清掉 private/state 裡的舊欄位 */
  async function writeField(field, list) {
    const col = classRef(cls.id).collection("records");
    const months = {};
    list.forEach((it, i) => {
      const m = monthOf(it);
      months[m] = months[m] || { field, month: m, items: [], pos: [] };
      months[m].items.push(it); months[m].pos.push(i);
    });
    const batch = CA.db.batch(); let ops = 0;
    const next = new Set();
    Object.values(months).forEach((d) => {
      const docId = `${field}__${d.month}`; next.add(docId);
      if (REC.cache[docId] === shardContent(d)) return;
      batch.set(col.doc(docId), { ...d, updatedAt: fv().serverTimestamp() }); ops++;
    });
    const stale = Object.keys(REC.cache).filter((k) => k.startsWith(field + "__") && !next.has(k));
    stale.forEach((k) => { batch.delete(col.doc(k)); ops++; });
    if (!REC.cleared.has(field) && cls.priv[field] !== undefined) {
      batch.set(classRef(cls.id).collection("private").doc("state"), { [field]: fv().delete() }, { merge: true }); ops++;
    }
    if (!ops) return;
    await batch.commit();
    REC.cleared.add(field);
    Object.values(months).forEach((d) => { const k = `${field}__${d.month}`; REC.cache[k] = shardContent(d); REC.shards[k] = d; });
    stale.forEach((k) => { delete REC.cache[k]; delete REC.shards[k]; });
  }
  /** 即時監聽月份文件和送件匣（最近 30 天）；送件匣裡還沒收的登記收進登記紀錄 */
  function watchRecords(id0) {
    const ref = classRef(id0);
    const since = firebase.firestore.Timestamp.fromDate(new Date(Date.now() - 30 * 86400000));
    let pending = [];
    const ingest = async () => {
      if (!REC.ready || !pending.length || !cls || cls.id !== id0) return;
      const list = studentRecords(), have = new Set(list.map((r) => r.id));
      const fresh = pending.filter((r) => r.id && !have.has(r.id) && !REC.deleted.has(r.id));
      pending = [];
      if (!fresh.length) return;
      fresh.forEach((r) => { list.unshift(r); have.add(r.id); });
      try { await writeField("studentRecords", list); } catch (e) { console.warn("[manage] ingest failed", e); }
      liveRedraw();
    };
    return [
      ref.collection("records").onSnapshot((snap) => {
        if (!cls || cls.id !== id0) return;
        REC.shards = {}; REC.cache = {};
        snap.docs.forEach((d) => { REC.shards[d.id] = d.data(); REC.cache[d.id] = shardContent(d.data()); });
        if (!REC.ready) { REC.ready = true; archiveOld(id0); }
        ingest(); liveRedraw();
      }, (e) => console.warn("[manage] records watch failed", e)),
      ref.collection("submissions").where("submittedAt", ">", since).onSnapshot((snap) => {
        pending = snap.docs.map((d) => normRecord({ id: d.id, ...d.data() }));
        ingest();
      }, (e) => console.warn("[manage] submissions watch failed", e))
    ];
  }
  /** 封存送件匣：超過 30 天、已經收進紀錄的送件刪掉（一次最多 300 件），跟 App 一樣 */
  async function archiveOld(id0) {
    try {
      const keep = new Set(studentRecords().map((r) => r.id));
      if (!keep.size) return;
      const before = firebase.firestore.Timestamp.fromDate(new Date(Date.now() - 30 * 86400000));
      const snap = await classRef(id0).collection("submissions").where("submittedAt", "<", before).limit(300).get();
      const batch = CA.db.batch(); let n = 0;
      snap.docs.forEach((d) => { const rid = (d.data() || {}).id || d.id; if (keep.has(rid)) { batch.delete(d.ref); n++; } });
      if (n) await batch.commit();
    } catch (e) { console.warn("[manage] archive failed", e); }
  }
  /** 背景圖壓縮：最寬 1280、JPG，太大就再縮（雲端一份文件上限 1 MB，留空間），跟 App 一樣 */
  function compressImage(file) {
    return new Promise((ok, fail) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = Math.min(1280, img.naturalWidth), q = 0.75;
        const canvas = document.createElement("canvas");
        for (;;) {
          canvas.width = w; canvas.height = Math.round(img.naturalHeight * w / img.naturalWidth);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          const b64 = canvas.toDataURL("image/jpeg", q).split(",")[1] || "";
          if (b64.length <= 650000 || w <= 480) return ok(b64);
          w = Math.round(w * 0.8); if (q > 0.5) q -= 0.08;
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); fail(new Error(M.look.bad)); };
      img.src = url;
    });
  }

  // ---------- 畫面 ----------
  const box = () => $("#manage-box");
  const fmtDate = CA.fmtDate, toDate = CA.toDate;

  async function open(params) {
    const id = (params.get("c") || "").trim();
    tab = TABS.includes(params.get("t")) ? params.get("t") : "roster";
    if (cls && cls.id === id) { draw(); return; }
    $(`[data-page="manage"]`).classList.remove("managing");
    box().innerHTML = `<p class="muted">${esc(M.loading)}</p>`;
    try {
      const mine = await CA.loadMine();
      const apps = mine.apps.filter((a) => a.status === "approved" && (!id || a.classId === id));
      const app = apps[0];
      if (!app) { box().innerHTML = `<div class="card center-card"><p>${esc(M.notFound)}</p><a class="btn" href="#my">${esc(M.back)}</a></div>`; return; }
      if (!id) { history.replaceState(null, "", `#manage?c=${encodeURIComponent(app.classId)}`); }
      const exp = toDate(app.expiresAt);
      if (exp && exp < new Date()) { box().innerHTML = `<div class="card center-card"><p>${esc(M.expired)}</p><div class="row" style="justify-content:center"><a class="btn" href="#plans">${esc(C.my.renew)}</a>${window.ClassExport && ClassExport.windowOf(exp, CA.purgeStart && CA.purgeStart()) ? `<a class="btn btn-outline" href="#my">${esc(C.export.title)}</a>` : ""}</div></div>`; return; }
      await D.ensureMember(app.classId, app.joinKey);
      const [pub, priv, look] = await Promise.all([D.loadPublic(app.classId), D.loadPrivate(app.classId), D.loadLook(app.classId)]);
      stopWatch();
      cls = { id: app.classId, app, pub, priv, look, ratings: null };
      votes = null;
      const id0 = cls.id;
      REC.shards = {}; REC.cache = {}; REC.cleared = new Set(); REC.deleted = new Set(); REC.ready = false;
      unsubs = D.watch(id0,
        (d) => { if (cls && cls.id === id0) { cls.pub = d; liveRedraw(); } },
        (d) => { if (cls && cls.id === id0) { cls.priv = d; liveRedraw(); } });
      unsubs.push(...watchRecords(id0));
      unsubs.push(watchRatings(id0));
      timeRows = null;
      draw();
    } catch (e) {
      cls = null;
      box().innerHTML = `<div class="card center-card"><p class="msg">${esc(fmt(M.joinFail, { e: e.message || e }))}</p><a class="btn" href="#my">${esc(M.back)}</a></div>`;
    }
  }

  function draw() {
    const a = cls.app;
    $(`[data-page="manage"]`).classList.add("managing"); // 班級名稱在左邊，不用再放大標題
    box().innerHTML = `<div class="manage-shell">
      <aside class="manage-side">
        <p class="manage-class">${esc(a.school || "")} ${esc(a.className || "")}<small>${esc(M.info.classId)} ${esc(cls.id)}</small></p>
        <nav class="side-scroll">${GROUPS.map(([g, ids]) => `<div class="side-group"><p>${esc(M.groups[g])}</p>
          ${ids.map((t) => `<button class="side-tab ${t === tab ? "active" : ""}" type="button" data-manage-tab="${t}" ${t === tab ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t]}</svg>${esc(M.tabs[t])}</button>`).join("")}</div>`).join("")}</nav>
      </aside>
      <div>
        <div class="manage-head"><h2 class="manage-title" style="margin:0">${esc(M.tabs[tab])}</h2><a class="btn btn-small btn-outline" href="#my">${esc(M.back)}</a></div>
        <div id="manage-panel"></div>
        <p class="muted small manage-old">${esc(M.oldHint)}<a href="${esc(window.CLASS_APP_MANAGE_URL)}" target="_blank" rel="noopener">${esc(C.my.oldManage)}</a></p>
      </div></div>`;
    $$("[data-manage-tab]").forEach((b) => b.addEventListener("click", () => {
      const was = $(".side-tab.active", box()).getBoundingClientRect();
      tab = b.dataset.manageTab;
      picked = null; timeRows = null; stopChat();
      history.replaceState(null, "", `#manage?c=${encodeURIComponent(cls.id)}&t=${tab}`);
      draw();
      Motion.slide(box(), was); // 黃色底從上一個分頁滑過來
    }));
    const on = $(".side-tab.active", box()), bar = $(".side-scroll", box()); // 手機：把目前的分頁捲到看得見的地方
    if (on) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - 90;
    drawPanel();
  }

  function drawPanel() {
    ({ roster: drawRoster, seats: drawSeats, attendance: drawAttendance,
       schedule: drawSchedule, time: drawTime, diary: drawDiary, vote: drawVote, rating: drawRating, materials: drawMaterials, chat: drawChat,
       settings: drawSettings, appearance: drawAppearance })[tab]();
  }
  function stopWatch() { stopChat(); unsubs.forEach((u) => { try { u(); } catch (e) { /* 已經取消 */ } }); unsubs = []; }
  /** 雲端有更新：正在看的是即時分頁、沒有開著視窗、沒有選到座位，才重畫（不打斷操作） */
  function liveRedraw() {
    if (!LIVE_TABS.includes(tab) || !$("#manage-panel") || $("#manage-modal") || picked !== null) return;
    if ($(`[data-page="manage"]`).hidden) return;
    const act = document.activeElement;
    if (act && $("#manage-panel").contains(act) && /^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName)) return; // 正在打字，先不重畫
    drawPanel();
  }

  // ---------- 名單 ----------
  function drawRoster() {
    const R = M.roster, seats = seatsNow();
    const order = seats.map((s, i) => ({ s, i })).sort((a, b) => bySeatNumber(a.s, b.s));
    const named = seats.filter((s) => s.name.trim());
    const boys = named.filter((s) => s.gender === "男").length, girls = named.filter((s) => s.gender === "女").length;
    $("#manage-panel").innerHTML = `<section class="card">
      <div class="row" style="justify-content:space-between">
        <button class="btn btn-small" type="button" id="roster-add">${esc(R.add)}</button>
        <span class="muted"><b>${esc(fmt(R.count, { n: named.length, b: boys, g: girls }))}</b></span>
      </div>
      ${order.length ? `<div class="roster">
        <div class="roster-row roster-head">${R.head.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
        ${order.map(({ s, i }) => `<button class="roster-row ${genderClass(s.gender)}" type="button" data-seat="${i}">
          <span><b>${esc(s.number)}</b></span>
          <span class="${s.name.trim() ? "strong" : "muted"}">${esc(s.name.trim() ? s.name : R.vacant)}</span>
          <span>${esc(s.gender || "—")}</span>
          <span class="${s.label ? "" : "none"}">${esc(s.label || "—")}</span>
          <span class="muted ${s.note ? "" : "none"}">${esc(s.note || "—")}</span>
        </button>`).join("")}
      </div>` : `<p class="muted center" style="padding:30px 0">${esc(R.empty)}</p>`}
    </section>`;
    $("#roster-add").addEventListener("click", addStudent);
    $$("[data-seat]").forEach((b) => b.addEventListener("click", () => editSeat(Number(b.dataset.seat))));
  }

  /** 新增同學：放進人數最少的那一排最後面，然後直接打開編輯（跟 App 一樣） */
  async function addStudent() {
    const seats = seatsNow();
    const rows = [...new Set(seats.map((s) => s.row))].sort((a, b) => a - b);
    let target = 0;
    if (rows.length) {
      target = rows[0]; let fewest = Infinity;
      rows.forEach((r) => { const n = seats.filter((s) => s.row === r).length; if (n < fewest) { fewest = n; target = r; } });
    }
    const inRow = seats.filter((s) => s.row === target);
    const slot = inRow.length ? Math.max(...inRow.map((s) => s.slot)) + 1 : 0;
    seats.push(normSeat({ number: `${target + 1}-${slot + 1}`, name: "", row: target, slot }));
    if (await saveSeats(seats)) editSeat(seats.length - 1, true);
  }

  function editSeat(index, isNew) {
    const R = M.roster, s = seatsNow()[index];
    if (!s) return;
    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop"; wrap.id = "manage-modal";
    wrap.innerHTML = `<section class="modal" role="dialog" aria-modal="true" style="width:min(460px,100%)">
      <header class="modal-head"><h2>${esc(R.edit)}</h2>
        <button class="icon-btn" type="button" data-close aria-label="${esc(R.cancel)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <form class="form modal-body" id="seat-form" autocomplete="off">
        <label>${esc(R.number)}<input name="number" value="${esc(s.number)}"></label>
        <label>${esc(R.name)}<input name="name" value="${esc(s.name)}"></label>
        <label>${esc(R.label)}<input name="label" value="${esc(s.label)}" placeholder="${esc(R.labelHint)}"></label>
        <label>${esc(R.note)}<textarea name="note" rows="3" placeholder="${esc(R.noteHint)}">${esc(s.note)}</textarea></label>
        <div><b class="small">${esc(R.gender)}</b><div class="chips" style="margin-top:6px">
          ${R.genders.map(([v, t]) => `<label class="chip"><input type="radio" name="gender" value="${esc(v)}" ${s.gender === v ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}
        </div></div>
        <div class="row" style="justify-content:flex-end;margin-top:6px">
          <button class="btn btn-small btn-danger" type="button" id="seat-del" style="margin-right:auto">${esc(R.del)}</button>
          <button class="btn btn-small btn-outline" type="button" data-close>${esc(R.cancel)}</button>
          <button class="btn btn-small" type="submit">${esc(R.save)}</button>
        </div>
      </form>
    </section>`;
    document.body.appendChild(wrap);
    const close = () => { wrap.remove(); drawPanel(); };
    wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
    const f = $("#seat-form", wrap);
    const nameInput = f.elements.namedItem("name");
    setTimeout(() => nameInput.focus());
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const list = seatsNow(), x = list[index];
      if (!x) return close();
      x.number = f.elements.namedItem("number").value; x.name = nameInput.value;
      x.gender = (f.querySelector("input[name=gender]:checked") || {}).value || "";
      x.label = f.label.value.trim(); x.note = f.note.value.trim();
      if (await saveSeats(list)) close();
    });
    $("#seat-del", wrap).addEventListener("click", async () => {
      if (!confirm(R.delAsk)) return;
      const list = seatsNow(), row = list[index].row;
      list.splice(index, 1);
      // 跟 App 一樣：刪掉後這一排重新排順序、重新編號
      list.filter((t) => t.row === row).sort((a, b) => a.slot - b.slot).forEach((t, k) => { t.slot = k; t.number = `${row + 1}-${k + 1}`; });
      if (await saveSeats(list)) close();
    });
  }

  // ---------- 座位：拖曳換位、整排左右挪 ----------
  let picked = null; // 手機點選換位：先選的座位 index
  function drawSeats() {
    const S = M.seats, seats = seatsNow();
    const highestRow = seats.length ? Math.max(...seats.map((s) => s.row)) : 5;
    const highestSlot = seats.length ? Math.max(...seats.map((s) => s.slot)) : 4;
    const slotCount = highestSlot < 4 ? 5 : highestSlot + 1;
    const at = (r, k) => seats.findIndex((s) => s.row === r && s.slot === k);
    let cols = "";
    for (let r = 0; r <= highestRow; r++) {
      let cells = "";
      for (let k = 0; k < slotCount; k++) {
        const i = at(r, k);
        cells += i >= 0
          ? `<div class="seat-cell ${genderClass(seats[i].gender)} ${picked === i ? "picked" : ""}" draggable="true" data-i="${i}" data-r="${r}" data-k="${k}">
              <small>${esc(seats[i].number)}</small><b>${esc(seats[i].name || S.vacant)}</b></div>`
          : `<div class="seat-cell empty" data-r="${r}" data-k="${k}">＋</div>`;
      }
      cols += `<div class="seat-col">${cells}</div>`;
    }
    $("#manage-panel").innerHTML = `<section class="card">
      <div class="row">
        <button class="btn btn-small btn-outline" type="button" data-rotate="-1">← ${esc(S.left)}</button>
        <button class="btn btn-small btn-outline" type="button" data-rotate="1">${esc(S.right)} →</button>
      </div>
      <p class="muted small">${esc(picked !== null && seats[picked] ? fmt(S.picked, { n: seats[picked].number }) : S.hint)}</p>
      <div class="seat-podium">${esc(S.podium)}</div>
      <div class="seat-board">${cols}</div>
    </section>`;

    $$("[data-rotate]").forEach((b) => b.addEventListener("click", async () => {
      const list = seatsNow();
      if (!list.length) return;
      const width = Math.max(6, Math.max(...list.map((s) => s.row)) + 1);
      const dir = Number(b.dataset.rotate);
      list.forEach((s) => { s.row = (((s.row + dir) % width) + width) % width; });
      picked = null;
      if (await saveSeats(list)) drawPanel();
    }));

    const moveTo = async (from, r, k) => {
      const list = seatsNow(), a = list[from];
      if (!a) return;
      const j = list.findIndex((s) => s.row === r && s.slot === k);
      if (j === from) return;
      if (j >= 0) { const b = list[j]; [a.row, a.slot, b.row, b.slot] = [b.row, b.slot, a.row, a.slot]; }
      else { a.row = r; a.slot = k; }
      picked = null;
      if (await saveSeats(list)) drawPanel();
    };
    $$(".seat-cell").forEach((el) => {
      const r = Number(el.dataset.r), k = Number(el.dataset.k), i = el.dataset.i === undefined ? -1 : Number(el.dataset.i);
      el.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.effectAllowed = "move"; el.classList.add("dragging"); });
      el.addEventListener("dragend", () => el.classList.remove("dragging"));
      el.addEventListener("dragover", (e) => { e.preventDefault(); el.classList.add("over"); });
      el.addEventListener("dragleave", () => el.classList.remove("over"));
      el.addEventListener("drop", (e) => {
        e.preventDefault(); el.classList.remove("over");
        const from = Number(e.dataTransfer.getData("text/plain"));
        if (!isNaN(from) && from >= 0) moveTo(from, r, k);
      });
      // 點選換位（手機沒有拖曳）
      el.addEventListener("click", () => {
        if (picked === null) { if (i >= 0) { picked = i; drawPanel(); } return; }
        if (picked === i) { picked = null; drawPanel(); return; }
        moveTo(picked, r, k);
      });
    });
  }

  // ---------- 簽到（今天；大屏簽到會即時出現） ----------
  let attFilter = 0;
  function drawAttendance() {
    const A = M.attendance;
    const students = seatsNow().filter((s) => s.name.trim()).sort(bySeatNumber);
    const key = today();
    const records = (Array.isArray(cls.pub.attendanceToday) ? cls.pub.attendanceToday : []).filter((r) => r && r.date === key);
    const recordOf = (s) => records.find((r) => r.studentNumber === s.number) || null;
    const signed = students.filter(recordOf).length;
    const late = students.filter((s) => (recordOf(s) || {}).late).length;
    const visible = students.filter((s) => {
      const r = recordOf(s);
      return [true, !!r, !r, !!(r && r.late)][attFilter];
    });
    const now = new Date();
    const d = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")}`;
    const labelOf = (r) => {
      if (!r) return A.notYet;
      const t = String(r.time || "");
      if ((r.late && now.getHours() >= 8) || t === "遲到") return A.late;
      return `${t.length >= 5 ? t.slice(0, 5) : t}${r.late ? " · " + A.late : ""}`;
    };
    $("#manage-panel").innerHTML = `<section class="card">
      <div class="row" style="align-items:baseline"><h3 style="margin:0">${esc(A.title)}</h3><span class="muted small">${d}</span></div>
      <div class="row att-stats">
        <span><i class="dot ok"></i>${esc(A.signed)} ${signed}</span>
        <span><i class="dot"></i>${esc(A.absent)} ${students.length - signed}</span>
        <span><i class="dot late"></i>${esc(A.late)} ${late}</span>
      </div>
      <div class="att-bar"><i style="flex:${signed - late}"></i><i class="late" style="flex:${late}"></i><i class="no" style="flex:${students.length - signed}"></i></div>
      <div class="chips">${A.filters.map((t, k) => `<label class="chip"><input type="radio" name="att-f" value="${k}" ${k === attFilter ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
      ${!students.length ? `<p class="muted center" style="padding:30px 0">${esc(A.noStudents)}</p>`
        : !visible.length ? `<p class="muted center" style="padding:30px 0">${esc(A.noMatch)}</p>`
        : `<div class="att-grid">${visible.map((s) => {
            const r = recordOf(s), kind = !r ? "" : r.late ? "late" : "ok";
            return `<div class="att-card ${r ? "on" : ""} ${kind}"><small>${esc(s.number)}</small><b>${esc(s.name)}</b><span class="${kind}"><i class="dot ${kind}"></i>${esc(labelOf(r))}</span></div>`;
          }).join("")}</div>`}
    </section>`;
    $$("input[name=att-f]").forEach((x) => x.addEventListener("change", () => { attFilter = Number(x.value); drawPanel(); }));
    drawRegistrations();
  }

  // ---------- 今日登記：任課老師在大屏按的「不乖」「遲到」 ----------
  let regDays = 1; // 1 = 今天，7 = 最近 7 天
  const REG_TYPES = { "秩序不佳": "bad", "晚進教室": "late" };
  function drawRegistrations() {
    const G = M.reg;
    const from = dateKey(new Date(Date.now() - (regDays - 1) * 86400000));
    const list = studentRecords()
      .filter((r) => r.type in REG_TYPES && r.date >= from)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    const bad = list.filter((r) => r.type === "秩序不佳").length;
    const el = document.createElement("section");
    el.className = "card"; el.style.marginTop = "16px";
    el.innerHTML = `
      <div class="row" style="align-items:baseline"><h3 style="margin:0">${esc(G.title)}</h3><span class="muted small">${esc(G.desc)}</span></div>
      <div class="row att-stats">
        <span><i class="dot late"></i>${esc(G.bad)} ${bad}</span>
        <span><i class="dot"></i>${esc(G.late)} ${list.length - bad}</span>
      </div>
      <div class="chips">${G.ranges.map(([d, t]) => `<label class="chip"><input type="radio" name="reg-d" value="${d}" ${d === regDays ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
      ${!REC.ready ? `<p class="muted center">${esc(M.loading)}</p>`
        : !list.length ? `<p class="muted center" style="padding:20px 0">${esc(G.empty)}</p>`
        : list.map((r) => `<div class="rule-row">
            <span class="tag ${REG_TYPES[r.type] === "bad" ? "minus" : ""}">${esc(REG_TYPES[r.type] === "bad" ? G.bad : G.late)}</span>
            <span class="grow"><b>${esc(r.studentNumber)} ${esc(r.studentName)}</b>${r.note ? `<span class="muted"> · ${esc(r.note)}</span>` : ""}</span>
            <span class="muted small">${esc(regDays > 1 ? r.date.slice(5).replace("-", "/") + " " : "")}${esc(String(r.time).slice(0, 5))}</span>
            <button class="icon-btn" type="button" title="${esc(G.del)}" data-reg-del="${esc(r.id)}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>
          </div>`).join("")}`;
    $("#manage-panel").appendChild(el);
    $$("input[name=reg-d]").forEach((x) => x.addEventListener("change", () => { regDays = Number(x.value); drawPanel(); }));
    $$("[data-reg-del]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm(G.delAsk)) return;
      const id = b.dataset.regDel;
      REC.deleted.add(id);
      try {
        await writeField("studentRecords", studentRecords().filter((r) => r.id !== id));
        // 送件匣裡的也刪掉，不然下次打開網站又會被收回來（跟 App 一樣）
        await classRef(cls.id).collection("submissions").doc(id).delete().catch(() => {});
        drawPanel();
      } catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
    }));
  }

  /** 通用彈出視窗：回傳 { wrap, close }；按背景或 [data-close] 會關掉（關掉後重畫，除非給 onClose） */
  function modal(title, body, width, onClose) {
    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop"; wrap.id = "manage-modal";
    wrap.innerHTML = `<section class="modal" role="dialog" aria-modal="true" style="width:min(${width || 460}px,100%)">
      <header class="modal-head"><h2>${esc(title)}</h2>
        <button class="icon-btn" type="button" data-close aria-label="${esc(M.close)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="modal-body">${body}</div></section>`;
    document.body.appendChild(wrap);
    const close = () => { wrap.remove(); if (onClose) onClose(); else drawPanel(); };
    wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
    return { wrap, close };
  }
  /** 表單欄位（用 namedItem，避免跟 form 本身的屬性撞名） */
  const fe = (f, n) => f.elements.namedItem(n);

  // ---------- Phase 4 共用：課表、時間、聯絡簿（公開＋私有都寫，格式跟 App 一樣） ----------
  const str = (v, d = "") => (typeof v === "string" ? v : d);
  /** 讀一個清單欄位：preferPub = true 時以公開資料為準（大屏也會改的，例如聯絡簿） */
  function listField(key, preferPub) {
    const order = preferPub ? [cls.pub[key], cls.priv[key]] : [cls.priv[key], cls.pub[key]];
    for (const v of order) if (Array.isArray(v)) return v.filter((x) => x && typeof x === "object");
    return [];
  }
  async function saveField(key, list) {
    try {
      await D.writeBoth(cls.id, { [key]: list });
      cls.pub[key] = list; cls.priv[key] = list;
      return true;
    } catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); return false; }
  }
  const hm = (v) => { const p = String(v || "").trim().split(":"); return p.length < 2 ? -1 : (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0); };
  const validTime = (v) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(String(v).trim());
  const padTime = (v) => { const p = String(v).trim().split(":"); return `${p[0].padStart(2, "0")}:${p[1]}`; };
  const WEEK = ["一", "二", "三", "四", "五", "六", "日"];

  // ---------- 課表 ----------
  const normLesson = (j) => ({
    weekday: int(j.weekday, 0), lesson: int(j.lesson, 0), subject: str(j.subject), teacher: str(j.teacher),
    startTime: str(j.startTime), endTime: str(j.endTime)
  });
  const schedule = () => listField("scheduleEntries", false).map(normLesson);
  let schedDay = Math.min(4, Math.max(0, new Date().getDay() - 1));
  function drawSchedule() {
    const T = M.schedule, all = schedule();
    const maxLesson = all.length ? Math.max(...all.map((e) => e.lesson)) + 1 : 6;
    const icon = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
    let grid = "<b></b>" + T.days.map((t, d) => `<b class="wd d${d}">${esc(t)}</b>`).join("");
    for (let l = 0; l < maxLesson; l++) {
      const row = all.filter((e) => e.lesson === l), t = row.find((e) => e.startTime || e.endTime);
      grid += `<div class="week-no"><b>${esc(fmt(T.lesson, { n: l + 1 }))}</b><small>${t ? `${esc(t.startTime)}～${esc(t.endTime)}` : ""}</small></div>`;
      T.days.forEach((_, d) => {
        const e = row.find((x) => x.weekday === d), sub = e && e.subject.trim();
        grid += `<button class="week-cell wd d${d} ${sub ? "" : "no"}" type="button" data-lesson="${l}" data-day="${d}">${esc(sub || T.empty)}${e && e.teacher.trim() ? `<small>${esc(e.teacher)}</small>` : ""}</button>`;
      });
    }
    grid += "<span class=\"week-pad\"></span>" + T.days.map((t, d) => `<div class="week-tools wd d${d}">
        <button class="icon-btn" type="button" data-sd-add="${d}" title="${esc(`${t}：${T.addDay}`)}">${icon("M12 5v14M5 12h14")}</button>
        <button class="icon-btn" type="button" data-sd-rm="${d}" title="${esc(`${t}：${T.removeDay}`)}" ${all.some((e) => e.weekday === d) ? "" : "disabled"}>${icon("M5 12h14")}</button></div>`).join("");
    $("#manage-panel").innerHTML = `<section>
      <div class="row" style="justify-content:space-between">
        <p class="muted" style="margin:0">${esc(T.hint)}</p>
        <div class="row">
          <button class="btn btn-small btn-outline" type="button" id="sd-rm-all" ${maxLesson ? "" : "disabled"}>${esc(T.removeAll)}</button>
          <button class="btn btn-small" type="button" id="sd-add-all">${esc(T.addAll)}</button>
        </div>
      </div>
      <div class="chips sched-days" style="margin-top:14px">${T.days.map((t, k) => `<label class="chip"><input type="radio" name="sd" value="${k}" ${k === schedDay ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
      <div class="week" data-day="${schedDay}">${grid}</div>
    </section>`;
    $$("input[name=sd]").forEach((x) => x.addEventListener("change", () => { schedDay = Number(x.value); $(".week").dataset.day = schedDay; }));
    const save = async (list) => { if (await saveField("scheduleEntries", list)) drawPanel(); };
    $$("[data-sd-add]").forEach((b) => b.addEventListener("click", () => {
      schedDay = Number(b.dataset.sdAdd);
      const list = schedule(), mine = list.filter((e) => e.weekday === schedDay);
      const next = mine.length ? Math.max(...mine.map((e) => e.lesson)) + 1 : 0;
      save([...list, normLesson({ weekday: schedDay, lesson: next, startTime: "08:00", endTime: "08:50" })]);
    }));
    $$("[data-sd-rm]").forEach((b) => b.addEventListener("click", () => {
      schedDay = Number(b.dataset.sdRm);
      const list = schedule(), mine = list.filter((e) => e.weekday === schedDay);
      if (!mine.length) return;
      const last = Math.max(...mine.map((e) => e.lesson));
      save(list.filter((e) => !(e.weekday === schedDay && e.lesson === last)));
    }));
    $("#sd-add-all").addEventListener("click", () => {
      const list = schedule();
      for (let d = 0; d < 5; d++) list.push(normLesson({ weekday: d, lesson: maxLesson, startTime: "08:00", endTime: "08:50" }));
      save(list);
    });
    $("#sd-rm-all").addEventListener("click", () => {
      if (!confirm(fmt(T.removeAllAsk, { n: maxLesson }))) return;
      save(schedule().filter((e) => e.lesson !== maxLesson - 1));
    });
    $$("[data-lesson]").forEach((b) => b.addEventListener("click", () => { schedDay = Number(b.dataset.day); editLesson(Number(b.dataset.lesson)); }));
  }
  function editLesson(lesson) {
    const T = M.schedule, d = schedDay;
    const old = schedule().find((e) => e.weekday === d && e.lesson === lesson);
    const { wrap, close } = modal(fmt(T.editTitle, { d: T.days[d], n: lesson + 1 }), `
      <form class="form" id="lesson-form" autocomplete="off">
        <label>${esc(T.subject)}<input name="subject" value="${esc(old ? old.subject : "")}"></label>
        <label>${esc(T.teacher)}<input name="teacher" value="${esc(old ? old.teacher : "")}"></label>
        <div class="row">
          <label class="grow">${esc(T.start)}<input name="start" value="${esc(old ? old.startTime : "08:00")}" placeholder="08:00"></label>
          <label class="grow">${esc(T.end)}<input name="end" value="${esc(old ? old.endTime : "08:50")}" placeholder="08:50"></label>
        </div>
        <p class="muted small">${esc(T.timeHint)}</p>
        <p class="msg" id="lesson-msg"></p>
        <div class="row" style="justify-content:flex-end">
          <button class="btn btn-small btn-outline" type="button" data-close>${esc(M.cancel)}</button>
          <button class="btn btn-small" type="submit">${esc(M.save)}</button>
        </div>
      </form>`);
    const f = $("#lesson-form", wrap);
    setTimeout(() => fe(f, "subject").focus());
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const start = fe(f, "start").value.trim(), end = fe(f, "end").value.trim();
      if ((start && !validTime(start)) || (end && !validTime(end))) { $("#lesson-msg", wrap).textContent = T.badTime; return; }
      const s = start ? padTime(start) : "", en = end ? padTime(end) : "";
      const list = schedule().filter((x) => !(x.weekday === d && x.lesson === lesson));
      list.push(normLesson({ weekday: d, lesson, subject: fe(f, "subject").value.trim(), teacher: fe(f, "teacher").value.trim(), startTime: s, endTime: en }));
      // 跟 App 一樣：同一節的時間整週一起改
      list.forEach((x) => { if (x.lesson === lesson) { x.startTime = s; x.endTime = en; } });
      if (await saveField("scheduleEntries", list)) close();
    });
  }

  // ---------- 時間：特殊顯示時段＋黃色按鈕 ----------
  const ACTIONS = ["minimize", "attendance", "diary", "schedule", "pick", "none"];
  const normPeriod = (j) => ({
    start: str(j.start), end: str(j.end), text: str(j.text), override: j.override === true,
    action: ACTIONS.includes(j.action) ? j.action : "minimize"
  });
  const DEFAULT_PERIODS = [
    ["00:00", "07:30", "正常簽到", "attendance"], ["07:30", "08:00", "遲到簽到", "attendance"], ["08:00", "08:15", "早自習"],
    ["11:55", "12:05", "午餐下課"], ["12:05", "12:25", "吃飯"], ["12:25", "12:35", "中午下課"], ["12:35", "13:05", "午休"],
    ["14:55", "15:15", "打掃時間"], ["16:00", "23:59", "放學"]
  ].map(([start, end, text, action]) => normPeriod({ start, end, text, action: action || "minimize" }));
  let timeRows = null, timeTimer = null;
  function drawTime() {
    const T = M.time;
    if (!timeRows) timeRows = listField("timePeriods", false).map(normPeriod);
    const now = new Date();
    const today = schedule().filter((e) => e.weekday === now.getDay() - 1).sort((a, b) => a.lesson - b.lesson);
    $("#manage-panel").innerHTML = `<section class="card">
      <h3>${esc(T.todayTitle)}</h3>
      ${today.length ? `<div class="chips">${today.map((l) => `<span class="pill">${esc(fmt(T.lessonPill, { n: l.lesson + 1, s: l.startTime, e: l.endTime, sub: l.subject }))}</span>`).join("")}</div>`
        : `<p class="muted">${esc(T.noLesson)}</p>`}
    </section>
    <section class="card" style="margin-top:16px">
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(T.title)}</h3>
        <div class="row">
          ${timeRows.length ? "" : `<button class="btn btn-small btn-outline" type="button" id="tp-def">${esc(T.defaults)}</button>`}
          <button class="btn btn-small" type="button" id="tp-add">${esc(T.add)}</button>
        </div></div>
      <p class="muted small">${esc(T.desc)}</p>
      ${timeRows.length ? timeRows.map((r, i) => `<div class="time-row" data-i="${i}">
          <span class="muted">${i + 1}</span>
          <input class="t" name="start" value="${esc(r.start)}" placeholder="${esc(T.start)}">
          <span>–</span>
          <input class="t" name="end" value="${esc(r.end)}" placeholder="${esc(T.end)}">
          <input class="grow" name="text" value="${esc(r.text)}" placeholder="${esc(T.text)}">
          <select name="action" title="${esc(T.button)}">${ACTIONS.map((a) => `<option value="${a}" ${a === r.action ? "selected" : ""}>${esc(T.actions[a])}</option>`).join("")}</select>
          <button class="icon-btn" type="button" title="${esc(T.del)}" data-tp-del="${i}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>
        </div>`).join("") : `<p class="muted center" style="padding:20px 0">${esc(T.empty)}</p>`}
      <p class="muted small" id="tp-msg"></p>
    </section>`;
    const msg = $("#tp-msg");
    /** 停止輸入 0.8 秒後自動存；只存填完整的時段（跟 App 一樣） */
    const saveSoon = () => {
      clearTimeout(timeTimer);
      msg.textContent = T.saving;
      timeTimer = setTimeout(async () => {
        const ok = timeRows.filter((r) => validTime(r.start) && validTime(r.end) && r.text.trim())
          .map((r) => ({ start: padTime(r.start), end: padTime(r.end), text: r.text.trim(), override: r.override, action: r.action }))
          .sort((a, b) => hm(a.start) - hm(b.start));
        const skipped = timeRows.length - ok.length;
        if (await saveField("timePeriods", ok) && tab === "time" && $("#tp-msg")) {
          $("#tp-msg").textContent = skipped ? fmt(T.partial, { n: skipped }) : T.saved;
        }
      }, 800);
    };
    $$(".time-row").forEach((row) => {
      const i = Number(row.dataset.i);
      $$("input, select", row).forEach((inp) => {
        const ev = inp.tagName === "SELECT" ? "change" : "input";
        inp.addEventListener(ev, () => {
          timeRows[i][inp.name] = inp.value;
          if (inp.classList.contains("t")) inp.classList.toggle("bad", !!inp.value && !validTime(inp.value));
          saveSoon();
        });
      });
    });
    $$("[data-tp-del]").forEach((b) => b.addEventListener("click", () => { timeRows.splice(Number(b.dataset.tpDel), 1); drawTime(); saveSoon(); }));
    $("#tp-add").addEventListener("click", () => { timeRows.push(normPeriod({})); drawTime(); const ins = $$(".time-row input[name=start]"); if (ins.length) ins[ins.length - 1].focus(); });
    const def = $("#tp-def");
    if (def) def.addEventListener("click", () => { timeRows = DEFAULT_PERIODS.map((p) => ({ ...p })); drawTime(); saveSoon(); });
  }

  // ---------- 聯絡簿 ----------
  const normDiary = (j) => ({ date: str(j.date), tag: str(j.tag, "一般") || "一般", content: str(j.content) });
  const diary = () => listField("diaryEntries", true).map(normDiary);
  let diaryDate = new Date();
  function drawDiary() {
    const T = M.diary, key = dateKey(diaryDate), isToday = key === today();
    const all = diary(), day = all.filter((e) => e.date === key);
    const d = diaryDate;
    $("#manage-panel").innerHTML = `<section class="card diary-card">
      <div class="row" style="justify-content:space-between">
        <div class="row">
          <button class="icon-btn" type="button" id="dy-prev" title="${esc(T.prev)}"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
          <b style="font-size:26px">${esc(fmt(T.date, { m: d.getMonth() + 1, d: d.getDate(), w: WEEK[(d.getDay() + 6) % 7] }))}</b>
          <button class="icon-btn" type="button" id="dy-next" title="${esc(T.next)}"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
          ${isToday ? "" : `<button class="btn btn-small btn-outline" type="button" id="dy-today">${esc(T.today)}</button>`}
        </div>
        <span class="muted">${esc(fmt(T.count, { n: day.length }))}</span>
      </div>
      <form class="row form-row" id="dy-add" style="margin-top:14px" autocomplete="off">
        <input class="grow" name="v" placeholder="${esc(T.hint)}">
        <button class="btn btn-small" type="submit">${esc(T.add)}</button>
      </form>
      ${day.length ? day.map((e, i) => `<div class="rule-row">
          <b style="width:28px">${i + 1}.</b><span class="grow">${esc(e.content)}</span>
          <button class="icon-btn" type="button" title="${esc(T.up)}" data-dy="up:${i}" ${i ? "" : "disabled"}><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
          <button class="icon-btn" type="button" title="${esc(T.down)}" data-dy="down:${i}" ${i < day.length - 1 ? "" : "disabled"}><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>
          <button class="icon-btn" type="button" title="${esc(T.edit)}" data-dy="edit:${i}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>
          <button class="icon-btn" type="button" title="${esc(T.del)}" data-dy="del:${i}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>
        </div>`).join("") : `<p class="muted center" style="padding:24px 0">${esc(T.empty)}</p>`}
    </section>`;
    const shift = (n) => { diaryDate = new Date(diaryDate.getFullYear(), diaryDate.getMonth(), diaryDate.getDate() + n); Motion.flip($("#manage-panel"), drawPanel, n); };
    $("#dy-prev").addEventListener("click", () => shift(-1));
    $("#dy-next").addEventListener("click", () => shift(1));
    const t = $("#dy-today"); if (t) t.addEventListener("click", () => { diaryDate = new Date(); drawPanel(); });
    const form = $("#dy-add");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = fe(form, "v").value.trim();
      if (!v) return;
      if (await saveField("diaryEntries", [...diary(), { date: key, tag: "一般", content: v }])) { drawPanel(); fe($("#dy-add"), "v").focus(); }
    });
    $$("[data-dy]").forEach((b) => b.addEventListener("click", async () => {
      const [act, k] = b.dataset.dy.split(":"), i = Number(k);
      const list = diary(), idx = list.map((e, j) => (e.date === key ? j : -1)).filter((j) => j >= 0);
      const at = idx[i];
      if (at === undefined) return;
      if (act === "del") { if (!confirm(T.delAsk)) return; list.splice(at, 1); }
      else if (act === "up" || act === "down") {
        const other = idx[act === "up" ? i - 1 : i + 1];
        if (other === undefined) return;
        [list[at], list[other]] = [list[other], list[at]];
      } else if (act === "edit") {
        const v = prompt(T.editAsk, list[at].content);
        if (v === null || !v.trim()) return;
        list[at] = { ...list[at], content: v.trim() };
      }
      if (await saveField("diaryEntries", list)) drawPanel();
    }));
  }

  // ---------- 評分：classes/{班級}/ratings（大屏下課時老師按的星星） ----------
  function watchRatings(id0) {
    return classRef(id0).collection("ratings").orderBy("at", "desc").limit(500).onSnapshot((snap) => {
      if (!cls || cls.id !== id0) return;
      cls.ratings = snap.docs.map((d) => ({ docId: d.id, ...d.data() }));
      liveRedraw();
    }, (e) => { console.warn("[manage] ratings watch failed", e); if (cls && cls.id === id0) { cls.ratings = []; liveRedraw(); } });
  }
  function drawRating() {
    const T = M.rating, list = cls.ratings;
    if (!list) { $("#manage-panel").innerHTML = rateConfigCard() + `<section class="card" style="margin-top:16px"><p class="muted center">${esc(M.loading)}</p></section>`; bindRateConfig(); return; }
    if (!list.length) { $("#manage-panel").innerHTML = rateConfigCard() + `<section class="card" style="margin-top:16px"><p class="muted center" style="padding:30px 0">${esc(T.empty)}</p></section>`; bindRateConfig(); return; }
    const stars = (r) => (typeof r.stars === "number" ? Math.round(r.stars) : 0);
    const avgOf = (a) => a.reduce((s, r) => s + stars(r), 0) / a.length;
    const bySub = {}, byDate = {};
    list.forEach((r) => { (bySub[str(r.subject)] = bySub[str(r.subject)] || []).push(r); (byDate[str(r.date)] = byDate[str(r.date)] || []).push(r); });
    const subs = Object.entries(bySub).sort((a, b) => avgOf(b[1]) - avgOf(a[1]));
    const starRow = (n) => `<span class="stars">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}">★</i>`).join("")}</span>`;
    const dateLabel = (k) => { const p = k.split("-").map(Number); if (p.length < 3) return k; const dd = new Date(p[0], p[1] - 1, p[2]); return fmt(M.diary.date, { m: p[1], d: p[2], w: WEEK[(dd.getDay() + 6) % 7] }); };
    $("#manage-panel").innerHTML = rateConfigCard() + `<section class="card" style="margin-top:16px">
      <div class="rate-cards">
        <div class="rate-card main"><small>${esc(T.total)}</small><b>${avgOf(list).toFixed(1)}</b><small>${esc(fmt(T.count, { n: list.length }))}</small></div>
        ${subs.map(([s, a]) => `<div class="rate-card"><small>${esc(s || T.noSubject)}</small><b>${avgOf(a).toFixed(1)}</b><small>${esc(fmt(T.count, { n: a.length }))}</small></div>`).join("")}
      </div>
    </section>
    ${Object.keys(byDate).sort().reverse().map((k) => `<section class="card" style="margin-top:16px">
      <h3>${esc(dateLabel(k))}</h3>
      ${byDate[k].sort((a, b) => int(a.lesson, 0) - int(b.lesson, 0)).map((r) => `<div class="rule-row">
        <b style="width:72px">${esc(fmt(M.schedule.lesson, { n: int(r.lesson, 0) + 1 }))}</b>
        <span class="grow">${esc(str(r.subject))}</span>${typeof r.score === "number" ? `<b>${esc(fmt(M.plus.rate.score, { n: r.score }))}</b>` : starRow(stars(r))}
        <button class="icon-btn" type="button" title="${esc(T.del)}" data-rt="${esc(r.docId)}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>
      </div>`).join("")}
    </section>`).join("")}`;
    bindRateConfig();
    $$("[data-rt]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm(T.delAsk)) return;
      try { await classRef(cls.id).collection("ratings").doc(b.dataset.rt).delete(); }
      catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
    }));
  }


  // ---------- 匯入備份：讀 App「匯出資料」的 JSON，寫進這個班（只搬通用資料，729 專屬的不搬） ----------
  const IMPORT_PARTS = ["seats", "scheduleEntries", "timePeriods", "diaryEntries", "autoNotices", "attendanceRecords", "studentRecords"];
  const REG_KEEP = new Set(["秩序不佳", "秩序", "晚進教室"]);
  let importData = null; // { name, parts: {key: list} }
  function parseBackup(raw) {
    const arr = (k) => (Array.isArray(raw[k]) ? raw[k].filter((x) => x && typeof x === "object") : []);
    return {
      seats: arr("seats").map(normSeat),
      scheduleEntries: arr("scheduleEntries").map(normLesson),
      timePeriods: arr("timePeriods").map(normPeriod),
      diaryEntries: arr("diaryEntries").map(normDiary),
      autoNotices: arr("autoNotices"),
      attendanceRecords: arr("attendanceRecords"),
      studentRecords: arr("studentRecords").map(normRecord).filter((r) => r.id && REG_KEEP.has(r.type))
    };
  }
  function importCard() {
    const I = M.imp;
    if (!importData) return `<section class="card">
        <h3>${esc(I.title)}</h3>
        <p class="muted small">${esc(I.desc)}</p>
        <button class="btn btn-outline" type="button" id="imp-pick">${esc(I.pick)}</button>
        <input type="file" id="imp-file" accept=".json,application/json" hidden>
        <p class="msg" id="imp-msg"></p>
      </section>`;
    return `<section class="card">
        <h3>${esc(I.title)}</h3>
        <p class="small"><b>${esc(importData.name)}</b></p>
        <form class="form" id="imp-form">
          ${IMPORT_PARTS.map((k) => `<label class="check"><input type="checkbox" name="${k}" ${importData.parts[k].length ? "checked" : "disabled"}>
            ${esc(I.parts[k])}（${esc(fmt(I.count, { n: importData.parts[k].length }))}）</label>`).join("")}
          <p class="muted small">${esc(I.warn)}</p>
          <p class="msg" id="imp-msg"></p>
          <div class="row">
            <button class="btn btn-outline btn-small" type="button" id="imp-cancel">${esc(M.cancel)}</button>
            <button class="btn btn-small" type="submit" id="imp-go">${esc(I.go)}</button>
          </div>
        </form>
      </section>`;
  }
  function bindImport() {
    const I = M.imp, pick = $("#imp-pick");
    if (pick) {
      pick.addEventListener("click", () => $("#imp-file").click());
      $("#imp-file").addEventListener("change", async (ev) => {
        const file = ev.target.files[0]; ev.target.value = "";
        if (!file) return;
        try {
          const raw = JSON.parse(await file.text());
          if (!raw || typeof raw !== "object" || !Array.isArray(raw.seats)) throw new Error(I.bad);
          importData = { name: file.name, parts: parseBackup(raw) };
          drawSettings();
        } catch (e) { $("#imp-msg").textContent = e.message === I.bad ? I.bad : `${I.bad}（${e.message || e}）`; }
      });
      return;
    }
    const f = $("#imp-form");
    if (!f) return;
    $("#imp-cancel").addEventListener("click", () => { importData = null; drawSettings(); });
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const chosen = IMPORT_PARTS.filter((k) => f.elements.namedItem(k).checked);
      if (!chosen.length || !confirm(fmt(I.ask, { n: chosen.length }))) return;
      const msg = $("#imp-msg"), go = $("#imp-go");
      go.disabled = true;
      try {
        if (chosen.some((k) => k === "attendanceRecords" || k === "studentRecords") && !REC.ready) {
          msg.textContent = M.loading;
          for (let i = 0; i < 50 && !REC.ready; i++) await new Promise((r) => setTimeout(r, 200));
          if (!REC.ready) throw new Error(I.notReady);
        }
        for (const k of chosen) {
          msg.textContent = fmt(I.doing, { t: I.parts[k] });
          const list = importData.parts[k];
          if (k === "seats") { if (!(await saveSeats(list))) throw new Error(I.fail); }
          else if (k === "attendanceRecords" || k === "studentRecords") await writeField(k, list);
          else if (!(await saveField(k, list))) throw new Error(I.fail);
        }
        importData = null;
        timeRows = null;
        CA.toast(I.done);
        drawSettings();
      } catch (e) { msg.textContent = e.message || String(e); go.disabled = false; }
    });
  }

  // ---------- 設定：班級資訊、大屏顯示 ----------
  function drawSettings() {
    const a = cls.app, V = M.display, look = cls.look;
    const scale = Math.round(((typeof look.diaryTextScale === "number" ? look.diaryTextScale : 1) * 100) / 5) * 5;
    const exp = toDate(a.expiresAt);
    $("#manage-panel").innerHTML = `<div class="manage-grid">
      <section class="card">
        <h3>${esc(M.info.title)}</h3>
        <ul class="kv-list">
          <li><span>${esc(M.info.classId)}</span><strong>${esc(cls.id)}</strong></li>
          <li><span>${esc(M.info.joinKey)}</span><strong>${esc(a.joinKey || "-")}</strong></li>
          <li><span>${esc(M.info.plan)}</span><strong>${esc(a.trialActive ? C.my.trialNow : (a.plan || "").toUpperCase())}</strong></li>
          <li><span>${esc(M.info.expires)}</span><strong>${esc(fmtDate(exp))}</strong></li>
        </ul>
      </section>
      <section class="card">
        <h3>${esc(V.title)}</h3>
        <form class="form" id="display-form">
          <label class="check"><input type="checkbox" name="dark" ${look.darkMode ? "checked" : ""}>${esc(V.dark)}</label>
          <label><span>${esc(V.diary)}：<b id="diary-v">${scale}%</b></span>
            <input type="range" name="diary" min="50" max="150" step="5" value="${scale}">
            <span class="muted small" id="diary-rows">${esc(fmt(V.diaryHint, { n: rowsOf(scale) }))}</span>
          </label>
        </form>
      </section>
      ${joinCodeCard()}
      ${rulesCard()}
      ${importCard()}
    </div>`;
    bindImport();
    bindJoinCode();
    bindRules();

    const form = $("#display-form");
    form.dark.addEventListener("change", () => saveLook({ darkMode: form.dark.checked }));
    form.diary.addEventListener("input", () => {
      $("#diary-v").textContent = form.diary.value + "%";
      $("#diary-rows").textContent = fmt(V.diaryHint, { n: rowsOf(Number(form.diary.value)) });
    });
    form.diary.addEventListener("change", () => saveLook({ diaryTextScale: Number(form.diary.value) / 100 }));
  }
  // 跟 App 一樣：一頁的行數 = 6 ÷ 字級，介於 3～12 行
  const rowsOf = (pct) => Math.min(12, Math.max(3, Math.round(6 / (pct / 100))));

  async function saveLook(fields) {
    try {
      await D.writeLook(cls.id, fields);
      Object.assign(cls.look, fields);
      CA.toast(M.saved);
    } catch (e) { CA.toast(e.message || String(e)); }
  }

  // ---------- 外觀：背景圖、底板透明度 ----------
  function drawAppearance() {
    const L = M.look, look = cls.look;
    const bg = typeof look.background === "string" ? look.background : "";
    const op = typeof look.panelOpacity === "number" ? look.panelOpacity : 0.5;
    $("#manage-panel").innerHTML = styleCard() + `<section class="card" style="margin-top:16px">
      <h3>${esc(L.title)} ${isPro() ? "" : proBadge()}</h3>
      ${isPro() ? "" : proLock()}
      <p class="muted small">${esc(L.desc)}</p>
      <div class="bg-preview" id="bg-preview" ${bg ? `style="background-image:url(data:image/jpeg;base64,${bg})"` : ""}>
        <div class="panel-sample" id="panel-sample"><b>${esc(L.sample)}</b><span class="ps-seats">${"<i></i>".repeat(18)}</span></div>
        <div class="bg-side" aria-hidden="true"><b>09:00</b><span>${esc(L.lesson)}</span><i>${esc(L.go)}</i></div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn" type="button" id="bg-pick">${esc(L.pick)}</button>
        <button class="btn btn-outline" type="button" id="bg-reset" ${bg ? "" : "disabled"}>${esc(L.reset)}</button>
        <input type="file" id="bg-file" accept="image/*" hidden>
      </div>
      <p class="muted small" id="bg-msg"></p>
      <form class="form" style="margin-top:18px">
        <label><span>${esc(L.opacity)}：<b id="op-v">${Math.round(op * 100)}%</b></span>
          <input type="range" id="op" min="0" max="100" step="5" value="${Math.round(op * 100)}">
          <span class="muted small">${esc(L.opacityHint)}</span>
        </label>
      </form>
    </section>`;
    bindStyle();
    const sample = $("#panel-sample");
    const paint = (pct) => { sample.style.setProperty("--panel-alpha", bg ? pct / 100 : 1); };
    paint(Math.round(op * 100));

    $("#bg-pick").addEventListener("click", () => { if (!isPro()) { CA.toast(P.proOnly); return; } $("#bg-file").click(); });
    $("#bg-file").addEventListener("change", async (ev) => {
      const file = ev.target.files[0]; ev.target.value = "";
      if (!file) return;
      const msg = $("#bg-msg"); msg.textContent = L.compressing;
      try {
        const b64 = await compressImage(file);
        await D.writeLook(cls.id, { background: b64, panelOpacity: op });
        cls.look.background = b64;
        msg.textContent = L.done;
        drawAppearance();
        $("#bg-msg").textContent = L.done;
      } catch (e) { msg.textContent = e.message || String(e); }
    });
    $("#bg-reset").addEventListener("click", async () => {
      try {
        await D.writeLook(cls.id, { background: "" });
        cls.look.background = "";
        drawAppearance();
        $("#bg-msg").textContent = L.resetDone;
      } catch (e) { $("#bg-msg").textContent = e.message || String(e); }
    });
    const range = $("#op");
    range.addEventListener("input", () => { $("#op-v").textContent = range.value + "%"; paint(Number(range.value)); });
    range.addEventListener("change", async () => {
      const v = Number(range.value) / 100;
      try { await D.writeLook(cls.id, { panelOpacity: v }); cls.look.panelOpacity = v; CA.toast(M.saved); }
      catch (e) { CA.toast(e.message || String(e)); }
    });
  }

  // ---------- 1.2.0：方案、加入碼、班規、評分設定、投票 ----------
  const P = M.plus;
  /** PRO（或試用、VIP）才能用的功能；沒有方案資料時不鎖 */
  const isPro = () => { const a = cls.app || {}; return !!a.trialActive || !a.plan || a.plan === "pro" || a.plan === "vip"; };
  const proBadge = () => `<span class="pro-badge">${esc(P.pro)}</span>`;
  const proLock = () => `<p class="muted small pro-lock">${proBadge()} ${esc(P.proOnly)}</p>`;

  // 一次性加入碼：classes/{班級}/joinCodes/{6 位數}，expiresAt 之前有效；大屏加入成功後會把它刪掉
  const JOIN_MINUTES = 10;
  let joinTimer = null;
  function joinCodeCard() {
    return `<section class="card">
      <h3>${esc(P.join.title)}</h3>
      <p class="muted small">${esc(fmt(P.join.desc, { m: JOIN_MINUTES }))}</p>
      <div class="join-code" id="join-code" hidden></div>
      <p class="muted small center" id="join-left"></p>
      <button class="btn" type="button" id="join-make">${esc(P.join.make)}</button>
    </section>`;
  }
  function bindJoinCode() {
    if (joinTimer) { clearInterval(joinTimer); joinTimer = null; }
    const btn = $("#join-make");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      const col = classRef(cls.id).collection("joinCodes");
      try {
        // 順手清掉過期的
        const old = await col.where("expiresAt", "<", new Date()).get();
        await Promise.all(old.docs.map((d) => d.ref.delete()));
        const n = new Uint32Array(1); crypto.getRandomValues(n);
        const code = String(100000 + (n[0] % 900000));
        const until = new Date(Date.now() + JOIN_MINUTES * 60000);
        await col.doc(code).set({ expiresAt: firebase.firestore.Timestamp.fromDate(until), createdAt: fv().serverTimestamp() });
        const box = $("#join-code"); box.hidden = false; box.textContent = code.replace(/(\d{3})(\d{3})/, "$1 $2");
        const tick = () => {
          const s = Math.round((until - Date.now()) / 1000);
          if (!$("#join-left")) { clearInterval(joinTimer); joinTimer = null; return; }
          if (s <= 0) { $("#join-left").textContent = P.join.expired; $("#join-code").classList.add("dead"); clearInterval(joinTimer); joinTimer = null; return; }
          $("#join-left").textContent = fmt(P.join.left, { s });
        };
        if (joinTimer) clearInterval(joinTimer);
        joinTimer = setInterval(tick, 1000); tick();
      } catch (e) { CA.toast(fmt(P.join.fail, { e: e.message || e })); }
      btn.disabled = false;
    });
  }

  // 班規：存在 appearance/bigscreen 的 classRules（大屏「其他 → 班規」）
  function rulesCard() {
    const t = typeof cls.look.classRules === "string" ? cls.look.classRules : "";
    return `<section class="card">
      <h3>${esc(P.rules.title)}</h3>
      <p class="muted small">${esc(P.rules.desc)}</p>
      <form class="form" id="rules-form">
        <textarea name="rules" rows="8" maxlength="3000" placeholder="${esc(P.rules.ph)}">${esc(t)}</textarea>
        <button class="btn" type="submit">${esc(P.rules.save)}</button>
      </form>
    </section>`;
  }
  function bindRules() {
    const f = $("#rules-form");
    if (!f) return;
    f.addEventListener("submit", (e) => { e.preventDefault(); saveLook({ classRules: fe(f, "rules").value.trim() }); });
  }

  // 評分設定（PRO）：appearance/bigscreen 的 rating {scale, delay, display, subjects}
  function rateCfg() {
    const r = cls.look.rating && typeof cls.look.rating === "object" ? cls.look.rating : {};
    return {
      scale: r.scale === 100 ? 100 : 5,
      delay: int(r.delay, 0),
      display: ["popup", "full"].includes(r.display) ? r.display : "auto",
      subjects: Array.isArray(r.subjects) ? r.subjects.map(String) : []
    };
  }
  function rateConfigCard() {
    const R = P.rate, c = rateCfg(), pro = isPro();
    const subs = [...new Set(listField("scheduleEntries").map((e) => str(e.subject).trim()).filter(Boolean))].sort();
    const dis = pro ? "" : "disabled";
    return `<section class="card">
      <h3>${esc(R.title)} ${pro ? "" : proBadge()}</h3>
      ${pro ? "" : proLock()}
      <form class="form" id="rate-form">
        <div class="row">
          <label>${esc(R.scale)}
            <select name="scale" ${dis}><option value="5" ${c.scale === 5 ? "selected" : ""}>${esc(R.s5)}</option><option value="100" ${c.scale === 100 ? "selected" : ""}>${esc(R.s100)}</option></select></label>
          <label>${esc(R.delay)}
            <input type="number" name="delay" min="0" max="30" value="${c.delay}" ${dis}><span class="muted small">${esc(R.delayHint)}</span></label>
          <label>${esc(R.display)}
            <select name="display" ${dis}>
              <option value="auto" ${c.display === "auto" ? "selected" : ""}>${esc(R.dAuto)}</option>
              <option value="popup" ${c.display === "popup" ? "selected" : ""}>${esc(R.dPopup)}</option>
              <option value="full" ${c.display === "full" ? "selected" : ""}>${esc(R.dFull)}</option>
            </select></label>
        </div>
        <div>${esc(R.subjects)}　<span class="muted small">${esc(R.subjectsHint)}</span></div>
        <div class="row">${subs.length ? subs.map((s) => `<label class="check"><input type="checkbox" name="sub" value="${esc(s)}" ${c.subjects.includes(s) ? "checked" : ""} ${dis}>${esc(s)}</label>`).join("") : `<span class="muted small">${esc(R.noSubjects)}</span>`}</div>
        ${pro ? `<button class="btn" type="submit">${esc(R.save)}</button>` : ""}
      </form>
    </section>`;
  }
  function bindRateConfig() {
    const f = $("#rate-form");
    if (!f || !isPro()) return;
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const delay = Math.min(30, Math.max(0, int(fe(f, "delay").value, 0)));
      saveLook({ rating: {
        scale: fe(f, "scale").value === "100" ? 100 : 5, delay,
        display: fe(f, "display").value,
        subjects: $$('input[name="sub"]:checked', f).map((x) => x.value)
      } });
    });
  }

  // 投票（PRO）：classes/{班級}/votes/presets = { items: [{id, title, questions: [{topic, options}]}], launch: {id, at} }
  let votes = null; // 讀進來的 items
  const votesRef = () => classRef(cls.id).collection("votes").doc("presets");
  async function drawVote() {
    const V = P.vote, pro = isPro();
    const panel = $("#manage-panel");
    if (!pro) { panel.innerHTML = `<section class="card"><h3>${esc(V.title)} ${proBadge()}</h3>${proLock()}</section>`; return; }
    if (votes === null) {
      panel.innerHTML = `<section class="card"><p class="muted center">${esc(M.loading)}</p></section>`;
      try { const s = await votesRef().get(); votes = s.exists && Array.isArray(s.data().items) ? s.data().items : []; }
      catch (e) { panel.innerHTML = `<section class="card"><p class="msg">${esc(fmt(M.saveFail, { e: e.message || e }))}</p></section>`; return; }
      if (tab !== "vote") return;
    }
    panel.innerHTML = `<section class="card">
      <h3>${esc(V.title)}</h3>
      <p class="muted small">${esc(V.desc)}</p>
      ${votes.length ? votes.map((v, i) => `<div class="rule-row">
        <b class="grow">${esc(v.title || V.untitled)}</b>
        <span class="muted small">${esc(fmt(V.qCount, { n: (v.questions || []).length }))}</span>
        <button class="btn btn-small" type="button" data-vstart="${i}">${esc(V.start)}</button>
        <button class="btn btn-small btn-outline" type="button" data-vedit="${i}">${esc(V.edit)}</button>
        <button class="icon-btn" type="button" title="${esc(V.del)}" data-vdel="${i}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>
      </div>`).join("") : `<p class="muted center" style="padding:20px 0">${esc(V.empty)}</p>`}
      <button class="btn" type="button" id="vote-add" style="margin-top:14px">${esc(V.add)}</button>
    </section>`;
    $("#vote-add").addEventListener("click", () => editVote(-1));
    $$("[data-vedit]").forEach((b) => b.addEventListener("click", () => editVote(Number(b.dataset.vedit))));
    $$("[data-vdel]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm(V.delAsk)) return;
      const next = votes.filter((_, i) => i !== Number(b.dataset.vdel));
      if (await saveVotes(next)) drawVote();
    }));
    $$("[data-vstart]").forEach((b) => b.addEventListener("click", async () => {
      const v = votes[Number(b.dataset.vstart)];
      try { await votesRef().set({ launch: { id: v.id, at: Date.now() } }, { merge: true }); CA.toast(V.started); }
      catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
    }));
  }
  async function saveVotes(list) {
    try { await votesRef().set({ items: list, updatedAt: fv().serverTimestamp() }, { merge: true }); votes = list; CA.toast(M.saved); return true; }
    catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); return false; }
  }
  function editVote(index) {
    const V = P.vote;
    const cur = index >= 0 ? votes[index] : { id: "v" + Date.now().toString(36), title: "", questions: [{ topic: "", options: ["", ""] }] };
    let qs = (cur.questions || []).map((q) => ({ topic: str(q.topic), options: (q.options || []).map(String) }));
    if (!qs.length) qs = [{ topic: "", options: ["", ""] }];
    const qHtml = () => qs.map((q, i) => `<fieldset class="vote-q" data-q="${i}">
        <label>${esc(fmt(V.topic, { n: i + 1 }))}<input name="topic" maxlength="80" value="${esc(q.topic)}"></label>
        <label>${esc(V.opts)}<textarea name="opts" rows="4">${esc(q.options.join("\n"))}</textarea></label>
        ${qs.length > 1 ? `<button class="btn btn-small btn-outline" type="button" data-rmq="${i}">${esc(V.rmQ)}</button>` : ""}
      </fieldset>`).join("");
    const { wrap, close } = modal(index >= 0 ? V.edit : V.add, `<form class="form" id="vote-form">
        <label>${esc(V.name)}<input name="title" maxlength="40" value="${esc(cur.title || "")}"></label>
        <div id="vote-qs">${qHtml()}</div>
        <div class="row"><button class="btn btn-outline" type="button" id="vote-addq">${esc(V.addQ)}</button>
          <button class="btn btn-outline" type="button" id="vote-people">${esc(V.people)}</button></div>
        <p class="muted small">${esc(V.peopleHint)}</p>
        <p class="msg" id="vote-msg"></p>
        <button class="btn" type="submit">${esc(V.save)}</button>
      </form>`, 560);
    const f = $("#vote-form", wrap);
    const read = () => { qs = $$(".vote-q", f).map((fs) => ({ topic: fe(fs, "topic").value.trim(), options: fe(fs, "opts").value.split("\n").map((s) => s.trim()).filter(Boolean) })); };
    const redraw = () => { $("#vote-qs", wrap).innerHTML = qHtml(); bindRm(); };
    const bindRm = () => $$("[data-rmq]", wrap).forEach((b) => b.addEventListener("click", () => { read(); qs.splice(Number(b.dataset.rmq), 1); redraw(); }));
    bindRm();
    $("#vote-addq", wrap).addEventListener("click", () => { read(); qs.push({ topic: "", options: ["", ""] }); redraw(); });
    // 選人：把名單放進最後一題的選項（沒有名字的用座號）
    $("#vote-people", wrap).addEventListener("click", () => {
      read();
      const people = seatsNow().filter((s) => s.name.trim() || s.number.trim())
        .map((s) => (s.name.trim() ? `${s.number} ${s.name.trim()}`.trim() : `${s.number}號`)).slice(0, 60);
      if (!people.length) { CA.toast(V.noPeople); return; }
      qs[qs.length - 1].options = people;
      redraw();
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); read();
      // 一般最多 8 個選項；選人（從名單帶入）最多 60 個
      if (qs.some((q) => !q.topic || q.options.length < 2 || q.options.length > 60)) { $("#vote-msg", wrap).textContent = V.bad; return; }
      const item = { id: cur.id, title: fe(f, "title").value.trim() || V.untitled, questions: qs };
      const next = votes.slice();
      if (index >= 0) next[index] = item; else next.push(item);
      if (await saveVotes(next)) close();
    });
  }

  // 美術風格（v0.9.91）：appearance/bigscreen 的 style；GO 只有「經典」
  const STYLE_IDS = ["default", "minimal", "esports", "cute", "candy"];
  function styleCard() {
    const S = P.style, now = STYLE_IDS.includes(cls.look.style) ? cls.look.style : "default", pro = isPro();
    return `<section class="card">
      <h3>${esc(S.title)}</h3>
      <p class="muted small">${esc(S.desc)}</p>
      <div class="style-grid">
        ${STYLE_IDS.map((id) => {
          const locked = !pro && id !== "default";
          return `<button type="button" class="style-pick ${id === now ? "on" : ""}" data-style="${id}" ${locked ? "data-locked" : ""}>
            <span class="style-sw sw-${id}"><i></i><i></i><i></i></span>
            <b>${esc(S.names[id])}</b>${locked ? proBadge() : ""}
            <small class="muted">${esc(S.descs[id])}</small>
          </button>`;
        }).join("")}
      </div>
    </section>`;
  }
  function bindStyle() {
    $$("[data-style]").forEach((b) => b.addEventListener("click", async () => {
      if (b.hasAttribute("data-locked")) { CA.toast(P.proOnly); return; }
      await saveLook({ style: b.dataset.style });
      $$("[data-style]").forEach((x) => x.classList.toggle("on", x === b));
    }));
  }

  // ---------- v0.9.92：教材（PRO）：materialFolders、materialOpenDelay，大屏照這個自動開電子書 ----------
  const AT_START = 99; // 跟 App 的 kOpenAtClassStart 一樣：上課時才打開
  const KEYS = ["Enter", "Esc", "空白鍵", "F5", "F11", "Page Up", "Page Down", "往左", "往上", "往右", "往下"];
  const openDelay = () => { const v = cls.priv.materialOpenDelay ?? cls.pub.materialOpenDelay; return typeof v === "number" ? v : 5; };
  const words = (v) => str(v).split(/[,，、\s]+/).filter(Boolean);
  const TRASH = `<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>`;
  function drawMaterials() {
    const T = P.materials, panel = $("#manage-panel");
    if (!isPro()) { panel.innerHTML = `<section class="card"><h3>${esc(T.title)} ${proBadge()}</h3>${proLock()}</section>`; return; }
    const list = listField("materialFolders", false), delay = openDelay();
    const whenText = (m) => (m.timed ? fmt(T.atTimes, { t: str(m.times) }) : fmt(T.atLesson, { s: words(m.keywords).join("、") }));
    panel.innerHTML = `<section class="card">
      <h3>${esc(T.title)}</h3><p class="muted small">${esc(T.desc)}</p>
      <form class="form" id="mat-delay"><label>${esc(T.when)}<select name="delay">
        <option value="${AT_START}" ${delay === AT_START ? "selected" : ""}>${esc(T.atStart)}</option>
        ${[...new Set([0, 1, 2, 3, 5, 8, 10, ...(delay === AT_START ? [] : [delay])])].sort((a, b) => a - b).map((n) => `<option value="${n}" ${n === delay ? "selected" : ""}>${esc(fmt(T.after, { n }))}</option>`).join("")}
      </select></label></form>
    </section>
    <section class="card" style="margin-top:16px">
      ${list.length ? list.map((m, i) => `<div class="rule-row">
        <span class="grow"><b>${esc(str(m.name) || T.untitled)}</b><br><span class="muted small">${esc(whenText(m))}　${esc(Array.isArray(m.steps) && m.steps.length ? fmt(T.steps, { n: m.steps.length }) : T.onlyPath)}</span></span>
        <button class="btn btn-small btn-outline" type="button" data-medit="${i}">${esc(T.edit)}</button>
        <button class="icon-btn" type="button" title="${esc(T.del)}" aria-label="${esc(T.del)}" data-mdel="${i}">${TRASH}</button>
      </div>`).join("") : `<p class="muted center" style="padding:20px 0">${esc(T.empty)}</p>`}
      <button class="btn" type="button" id="mat-add" style="margin-top:14px">${esc(T.add)}</button>
    </section>`;
    fe($("#mat-delay"), "delay").addEventListener("change", async (e) => {
      const v = Number(e.target.value);
      try { await D.writeBoth(cls.id, { materialOpenDelay: v }); cls.pub.materialOpenDelay = v; cls.priv.materialOpenDelay = v; CA.toast(M.saved); }
      catch (x) { CA.toast(fmt(M.saveFail, { e: x.message || x })); }
    });
    $("#mat-add").addEventListener("click", () => editMaterial(-1));
    $$("[data-medit]").forEach((b) => b.addEventListener("click", () => editMaterial(Number(b.dataset.medit))));
    $$("[data-mdel]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm(T.delAsk)) return;
      if (await saveField("materialFolders", list.filter((_, i) => i !== Number(b.dataset.mdel)))) drawMaterials();
    }));
  }
  function editMaterial(index) {
    const T = P.materials, list = listField("materialFolders", false);
    const cur = index >= 0 ? list[index] : { name: "", keywords: "", path: "" };
    // 只有資料夾路徑的舊設定，打開時換成一個「開檔案」步驟
    let steps = Array.isArray(cur.steps) && cur.steps.length ? cur.steps.map((x) => ({ ...x })) : str(cur.path) ? [{ type: "open", value: cur.path }] : [];
    const field = (x, i) => x.type === "wait"
      ? `<input type="number" min="1" max="60" data-sv="${i}" value="${int(x.seconds, 3)}" aria-label="${esc(T.types.wait)}">`
      : x.type === "key" ? `<select data-sv="${i}" aria-label="${esc(T.types.key)}">${KEYS.map((k) => `<option ${k === x.value ? "selected" : ""}>${k}</option>`).join("")}</select>`
      : x.type === "click" ? `<span class="muted small">${esc(fmt(T.clickAt, { w: str(x.window) || str(x.app) || "—", x: Math.round((x.x ?? .5) * 100), y: Math.round((x.y ?? .5) * 100) }))}</span>`
      : `<input data-sv="${i}" value="${esc(str(x.value))}" placeholder="${esc(T.ph[x.type] || "")}" aria-label="${esc(T.types[x.type] || x.type)}">`;
    const stepHtml = () => steps.map((x, i) => `<div class="mat-step">
        <b>${i + 1}</b><span class="mat-kind">${esc(T.types[x.type] || x.type)}</span><span class="grow">${field(x, i)}</span>
        <button class="icon-btn" type="button" data-sup="${i}" ${i ? "" : "disabled"} title="${esc(T.up)}" aria-label="${esc(T.up)}"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button>
        <button class="icon-btn" type="button" data-sdel="${i}" title="${esc(T.rmStep)}" aria-label="${esc(T.rmStep)}">${TRASH}</button>
      </div>`).join("") || `<p class="muted small">${esc(T.noSteps)}</p>`;
    const { wrap, close } = modal(index >= 0 ? T.edit : T.add, `<form class="form" id="mat-form">
        <label>${esc(T.name)}<input name="name" maxlength="20" value="${esc(str(cur.name))}" placeholder="${esc(T.namePh)}"></label>
        <label>${esc(T.mode)}<select name="mode"><option value="lesson">${esc(T.modeLesson)}</option><option value="timed" ${cur.timed ? "selected" : ""}>${esc(T.modeTimed)}</option></select></label>
        <label data-for="lesson">${esc(T.keywords)}<input name="keywords" value="${esc(str(cur.keywords))}" placeholder="${esc(T.keywordsPh)}"></label>
        <label data-for="timed">${esc(T.times)}<input name="times" value="${esc(str(cur.times))}" placeholder="12:40, 15:00"></label>
        <div><b>${esc(T.stepTitle)}</b><div id="mat-steps"></div>
          <div class="row" style="margin-top:10px">${["open", "web", "wait", "key"].map((k) => `<button class="btn btn-small btn-outline" type="button" data-sadd="${k}">＋ ${esc(T.types[k])}</button>`).join("")}</div>
          <p class="muted small">${esc(T.clickHint)}</p></div>
        <p class="msg" id="mat-msg"></p>
        <button class="btn" type="submit">${esc(M.save)}</button>
      </form>`, 620);
    const f = $("#mat-form", wrap);
    const read = () => $$("[data-sv]", f).forEach((el) => {
      const x = steps[Number(el.dataset.sv)];
      if (x.type === "wait") x.seconds = Math.min(60, Math.max(1, int(el.value, 3))); else x.value = el.value.trim();
    });
    const redraw = () => {
      $("#mat-steps", f).innerHTML = stepHtml();
      $$("[data-sup]", f).forEach((b) => b.addEventListener("click", () => { read(); const i = Number(b.dataset.sup); [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]; redraw(); }));
      $$("[data-sdel]", f).forEach((b) => b.addEventListener("click", () => { read(); steps.splice(Number(b.dataset.sdel), 1); redraw(); }));
    };
    const mode = () => { const v = fe(f, "mode").value; $$("[data-for]", f).forEach((l) => { l.hidden = l.dataset.for !== v; }); };
    redraw(); mode();
    fe(f, "mode").addEventListener("change", mode);
    $$("[data-sadd]", f).forEach((b) => b.addEventListener("click", () => {
      read(); const k = b.dataset.sadd;
      steps.push(k === "wait" ? { type: k, seconds: 3 } : { type: k, value: k === "key" ? KEYS[0] : "" }); redraw();
    }));
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); read();
      const bad = (t) => { $("#mat-msg", f).textContent = t; };
      const timed = fe(f, "mode").value === "timed", keywords = fe(f, "keywords").value.trim(), times = fe(f, "times").value.trim().replace(/：/g, ":");
      if (!timed && !words(keywords).length) return bad(T.badKeywords);
      if (timed && (!words(times).length || !words(times).every(validTime))) return bad(T.badTimes);
      if (!steps.length || steps.some((x) => (x.type === "open" || x.type === "web") && !x.value)) return bad(T.badSteps);
      const { timed: _t, times: _m, ...rest } = cur;
      const item = { ...rest, name: fe(f, "name").value.trim() || words(keywords)[0] || T.untitled, keywords, path: "", steps, ...(timed ? { timed: true } : {}), ...(times ? { times } : {}) };
      const next = listField("materialFolders", false).slice();
      if (index >= 0) next[index] = item; else next.push(item);
      if (await saveField("materialFolders", next)) { CA.toast(M.saved); close(); }
    });
  }

  // ---------- v0.9.92：詢問（PRO）：classes/{班級}/chat，跟大屏即時聊天；看到大屏的訊息就標成已讀 ----------
  let chatStop = null, chatList = [];
  const chatRef = () => classRef(cls.id).collection("chat");
  function stopChat() { if (chatStop) { chatStop(); chatStop = null; } chatList = []; }
  const chatOnScreen = () => tab === "chat" && !document.hidden && !$(`[data-page="manage"]`).hidden && !!$("#chat-rows");
  async function markRead() {
    if (!cls || !chatOnScreen()) return;
    const ids = chatList.filter((m) => m.from === "bigscreen" && !m.readAt && m.id).map((m) => m.id);
    if (!ids.length) return;
    const now = Date.now(), batch = CA.db.batch();
    ids.forEach((id) => batch.update(chatRef().doc(id), { readAt: now }));
    try { await batch.commit(); } catch (e) { console.warn("[manage] mark read failed", e); }
  }
  document.addEventListener("visibilitychange", markRead);
  window.addEventListener("hashchange", () => setTimeout(markRead, 0));
  function drawChatRows() {
    const T = P.chat, el = $("#chat-rows"); if (!el) return;
    const at = (n) => { const d = new Date(n); return `${dateKey(d) === today() ? "" : `${d.getMonth() + 1}/${d.getDate()} `}${two(d.getHours())}:${two(d.getMinutes())}`; };
    el.innerHTML = chatList.length ? chatList.map((m) => `<div class="cmsg ${m.from === "teacher" ? "mine" : ""}">
        <p>${esc(str(m.text))}</p><small class="muted">${esc(m.from === "teacher" ? T.me : T.screen)}　${esc(at(m.at))}${m.from === "teacher" && m.readAt ? `　${esc(T.read)}` : ""}</small></div>`).join("")
      : `<p class="muted center" style="margin:auto">${esc(T.empty)}</p>`;
    el.scrollTop = el.scrollHeight;
  }
  function drawChat() {
    const T = P.chat, panel = $("#manage-panel");
    if (!isPro()) { panel.innerHTML = `<section class="card"><h3>${esc(T.title)} ${proBadge()}</h3>${proLock()}</section>`; return; }
    panel.innerHTML = `<section class="card">
      <h3>${esc(T.title)}</h3><p class="muted small">${esc(T.desc)}</p>
      <div id="chat-rows" class="chat-rows" aria-live="polite"></div>
      <form class="chat-send" id="chat-form"><input name="text" maxlength="500" autocomplete="off" placeholder="${esc(T.ph)}" aria-label="${esc(T.ph)}"><button class="btn" type="submit">${esc(T.send)}</button></form>
    </section>`;
    drawChatRows();
    const id0 = cls.id;
    if (!chatStop) chatStop = chatRef().orderBy("at").limitToLast(300).onSnapshot((snap) => {
      if (!cls || cls.id !== id0) return;
      chatList = snap.docs.map((d) => ({ ...d.data(), id: d.id })); drawChatRows(); markRead();
    }, (e) => { const el = $("#chat-rows"); if (el) el.innerHTML = `<p class="msg">${esc(fmt(T.fail, { e: e.message || e }))}</p>`; });
    const f = $("#chat-form");
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = fe(f, "text"), text = input.value.trim(); if (!text) return;
      const now = Date.now(), id = `${now}_teacher`;
      input.value = "";
      try { await chatRef().doc(id).set({ id, from: "teacher", text, at: now }); }
      catch (x) { if (!input.value) input.value = text; CA.toast(fmt(M.saveFail, { e: x.message || x })); }
    });
  }

  /** 登出或換帳號時清掉，下次重新讀 */
  function reset() { $(`[data-page="manage"]`).classList.remove("managing"); stopWatch(); cls = null; picked = null; timeRows = null; importData = null; votes = null; if (joinTimer) { clearInterval(joinTimer); joinTimer = null; } }

  window.ClassManage = { open, reset };
})();
