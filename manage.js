// 班級管理（#manage?c=班級代碼&t=分頁）v0.9.87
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
  const TABS = ["roster", "seats", "attendance", "settings", "appearance"];
  /** 這幾頁收到雲端更新（大屏簽到、登記）時自動重畫 */
  const LIVE_TABS = ["roster", "seats", "attendance"];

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
    box().innerHTML = `<p class="muted">${esc(M.loading)}</p>`;
    try {
      const mine = await CA.loadMine();
      const apps = mine.apps.filter((a) => a.status === "approved" && (!id || a.classId === id));
      const app = apps[0];
      if (!app) { box().innerHTML = `<div class="card center-card"><p>${esc(M.notFound)}</p><a class="btn" href="#my">${esc(M.back)}</a></div>`; return; }
      if (!id) { history.replaceState(null, "", `#manage?c=${encodeURIComponent(app.classId)}`); }
      const exp = toDate(app.expiresAt);
      if (exp && exp < new Date()) { box().innerHTML = `<div class="card center-card"><p>${esc(M.expired)}</p><a class="btn" href="#plans">${esc(C.my.renew)}</a></div>`; return; }
      await D.ensureMember(app.classId, app.joinKey);
      const [pub, priv, look] = await Promise.all([D.loadPublic(app.classId), D.loadPrivate(app.classId), D.loadLook(app.classId)]);
      stopWatch();
      cls = { id: app.classId, app, pub, priv, look };
      const id0 = cls.id;
      REC.shards = {}; REC.cache = {}; REC.cleared = new Set(); REC.deleted = new Set(); REC.ready = false;
      unsubs = D.watch(id0,
        (d) => { if (cls && cls.id === id0) { cls.pub = d; liveRedraw(); } },
        (d) => { if (cls && cls.id === id0) { cls.priv = d; liveRedraw(); } });
      unsubs.push(...watchRecords(id0));
      draw();
    } catch (e) {
      cls = null;
      box().innerHTML = `<div class="card center-card"><p class="msg">${esc(fmt(M.joinFail, { e: e.message || e }))}</p><a class="btn" href="#my">${esc(M.back)}</a></div>`;
    }
  }

  function draw() {
    const a = cls.app;
    box().innerHTML = `
      <div class="manage-head">
        <div><h3 style="margin:0">${esc(a.school || "")} ${esc(a.className || "")}</h3>
          <p class="muted small" style="margin:4px 0 0">${esc(M.info.classId)} ${esc(cls.id)}</p></div>
        <a class="btn btn-small btn-outline" href="#my">${esc(M.back)}</a>
      </div>
      <div class="admin-tabs" role="tablist">
        ${TABS.map((t) => `<button class="admin-tab ${t === tab ? "active" : ""}" type="button" data-manage-tab="${t}">${esc(M.tabs[t])}</button>`).join("")}
      </div>
      <div id="manage-panel"></div>
      <p class="muted small manage-old">${esc(M.oldHint)}<a href="${esc(window.CLASS_APP_MANAGE_URL)}" target="_blank" rel="noopener">${esc(C.my.oldManage)}</a></p>`;
    $$("[data-manage-tab]").forEach((b) => b.addEventListener("click", () => {
      tab = b.dataset.manageTab;
      picked = null;
      history.replaceState(null, "", `#manage?c=${encodeURIComponent(cls.id)}&t=${tab}`);
      draw();
    }));
    drawPanel();
  }

  function drawPanel() {
    ({ roster: drawRoster, seats: drawSeats, attendance: drawAttendance,
       settings: drawSettings, appearance: drawAppearance })[tab]();
  }
  function stopWatch() { unsubs.forEach((u) => { try { u(); } catch (e) { /* 已經取消 */ } }); unsubs = []; }
  /** 雲端有更新：正在看的是即時分頁、沒有開著視窗、沒有選到座位，才重畫（不打斷操作） */
  function liveRedraw() {
    if (!LIVE_TABS.includes(tab) || !$("#manage-panel") || $("#manage-modal") || picked !== null) return;
    if ($(`[data-page="manage"]`).hidden) return;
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
          <span>${esc(s.label || "—")}</span>
          <span class="muted">${esc(s.note || "—")}</span>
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
      <div class="chips">${A.filters.map((t, k) => `<label class="chip"><input type="radio" name="att-f" value="${k}" ${k === attFilter ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
      ${!students.length ? `<p class="muted center" style="padding:30px 0">${esc(A.noStudents)}</p>`
        : !visible.length ? `<p class="muted center" style="padding:30px 0">${esc(A.noMatch)}</p>`
        : `<div class="att-grid">${visible.map((s) => {
            const r = recordOf(s), kind = !r ? "" : r.late ? "late" : "ok";
            return `<div class="att-card ${r ? "on" : ""}"><small>${esc(s.number)}</small><b>${esc(s.name)}</b><span class="${kind}"><i class="dot ${kind}"></i>${esc(labelOf(r))}</span></div>`;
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
          <label>${esc(V.diary)}：<b id="diary-v">${scale}%</b>
            <input type="range" name="diary" min="50" max="150" step="5" value="${scale}">
            <span class="muted small" id="diary-rows">${esc(fmt(V.diaryHint, { n: rowsOf(scale) }))}</span>
          </label>
        </form>
      </section>
    </div>`;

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
    $("#manage-panel").innerHTML = `<section class="card">
      <h3>${esc(L.title)}</h3>
      <p class="muted small">${esc(L.desc)}</p>
      <div class="bg-preview" id="bg-preview" ${bg ? `style="background-image:url(data:image/jpeg;base64,${bg})"` : ""}>
        <div class="panel-sample" id="panel-sample">${esc(L.sample)}</div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn" type="button" id="bg-pick">${esc(L.pick)}</button>
        <button class="btn btn-outline" type="button" id="bg-reset" ${bg ? "" : "disabled"}>${esc(L.reset)}</button>
        <input type="file" id="bg-file" accept="image/*" hidden>
      </div>
      <p class="muted small" id="bg-msg"></p>
      <form class="form" style="margin-top:18px">
        <label>${esc(L.opacity)}：<b id="op-v">${Math.round(op * 100)}%</b>
          <input type="range" id="op" min="0" max="100" step="5" value="${Math.round(op * 100)}">
          <span class="muted small">${esc(L.opacityHint)}</span>
        </label>
      </form>
    </section>`;
    const sample = $("#panel-sample");
    const paint = (pct) => { sample.style.setProperty("--panel-alpha", bg ? pct / 100 : 1); };
    paint(Math.round(op * 100));

    $("#bg-pick").addEventListener("click", () => $("#bg-file").click());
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

  /** 登出或換帳號時清掉，下次重新讀 */
  function reset() { stopWatch(); cls = null; picked = null; }

  window.ClassManage = { open, reset };
})();
