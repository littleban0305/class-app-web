// 班級管理（#manage?c=班級代碼&t=分頁）v0.9.86
// 取代原本的 Flutter 教師後台，分階段搬過來。讀寫的資料格式跟大屏 App（class_app）完全一樣：
// - classes/{班級}：公開資料（大屏看的），寫的時候只 merge 有改的欄位
// - classes/{班級}/private/state：教師完整資料，一樣只 merge 有改的欄位
// - classes/{班級}/appearance/bigscreen：大屏外觀（背景圖、底板透明度、深色模式、聯絡簿字級）
// - classes/{班級}/records/{欄位}__{yyyy-MM}：會一直累積的紀錄（蓋章紀錄、簽到…）按月拆開存，{field, month, items, pos}
// - classes/{班級}/submissions：大屏送來的登記／蓋章（送件匣）；網站開著時會收進蓋章紀錄（跟教師後台一樣）
// 網站帳號要先用加入碼登記成 classes/{班級}/members/{uid}，Firestore 規則才讓它讀寫（跟大屏一樣）。
(() => {
  const C = window.CONTENT, M = C.manage;
  const CA = window.ClassApp;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = CA.esc;
  const fmt = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ""));
  const TABS = ["roster", "seats", "attendance", "stamp", "records", "rules", "policy", "settings", "appearance"];
  /** 這幾頁收到雲端更新（大屏簽到、加減章、送件）時自動重畫 */
  const LIVE_TABS = ["roster", "seats", "attendance", "stamp", "records"];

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

  /** PIN 碼的驗證字串，格式跟 App 一樣：「位數:鹽(base64url):sha256(鹽＋PIN)」 */
  async function pinVerifier(pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const data = new Uint8Array([...salt, ...new TextEncoder().encode(pin)]);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
    const hex = [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
    const b64 = btoa(String.fromCharCode(...salt)).replace(/\+/g, "-").replace(/\//g, "_");
    return `${pin.length}:${b64}:${hex}`;
  }
  const pinLength = (v) => { const p = String(v || "").split(":"); return p.length === 3 ? Number(p[0]) || null : null; };

  // ---------- 座位（格式跟 App 的 SeatData 一樣） ----------
  const int = (v, d) => (typeof v === "number" && isFinite(v) ? Math.trunc(v) : typeof v === "string" && /^-?\d+$/.test(v.trim()) ? Number(v) : d);
  const normSeat = (j) => ({
    number: typeof j.number === "string" ? j.number : "", name: typeof j.name === "string" ? j.name : "",
    row: int(j.row, 0), slot: int(j.slot, -1),
    gender: typeof j.gender === "string" ? j.gender : "", label: typeof j.label === "string" ? j.label : "",
    note: typeof j.note === "string" ? j.note : "",
    score: int(j.score, 0), group: int(j.group, 0), chineseScore: int(j.chineseScore, 0)
  });
  /** 目前的座位：教師私有資料為主（沒有就用公開資料），章數用公開的 seatScores 蓋上去（大屏加減章的最新值） */
  function seatsNow() {
    const raw = Array.isArray(cls.priv.seats) ? cls.priv.seats : Array.isArray(cls.pub.seats) ? cls.pub.seats : [];
    const scores = cls.pub.seatScores && typeof cls.pub.seatScores === "object" ? cls.pub.seatScores : {};
    return raw.filter((x) => x && typeof x === "object").map((x) => {
      const s = normSeat(x), e = scores[s.number];
      if (e && typeof e === "object") {
        if (typeof e.score === "number") s.score = Math.trunc(e.score);
        if (typeof e.chineseScore === "number") s.chineseScore = Math.trunc(e.chineseScore);
      }
      return s;
    });
  }
  /** 存座位：公開、私有都寫 seats；seatScores 只補新出現的座號（不蓋掉大屏剛加減的章數） */
  async function saveSeats(list) {
    const have = cls.pub.seatScores && typeof cls.pub.seatScores === "object" ? cls.pub.seatScores : {};
    const add = {};
    list.forEach((s) => { const n = s.number.trim(); if (n && n === s.number && !(n in have)) add[n] = { score: s.score, chineseScore: s.chineseScore }; });
    const pub = { seats: list };
    if (Object.keys(add).length) pub.seatScores = add;
    try {
      await Promise.all([D.writePublic(cls.id, pub), D.writePrivate(cls.id, { seats: list })]);
      cls.priv.seats = list; cls.pub.seats = list;
      cls.pub.seatScores = { ...have, ...add };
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
  /** 跟 App 一樣的週一（本週開始） */
  const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  let idSeq = 0;
  /** 紀錄 id：跟 App 一樣是「微秒」數字字串 */
  const newId = () => String(Date.now() * 1000 + (idSeq++ % 1000));

  // ---------- 按月拆開的紀錄（records）和送件匣（submissions） ----------
  const REC = { shards: {}, cache: {}, cleared: new Set(), deleted: new Set(), ready: false };
  const canon = (v) => Array.isArray(v) ? v.map(canon)
    : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v;
  const shardContent = (d) => JSON.stringify(canon({ items: d.items, pos: d.pos }));
  const monthOf = (item) => {
    for (const k of ["date", "weekStart"]) { const v = item && item[k]; if (typeof v === "string" && /^\d{4}-\d{2}/.test(v)) return v.slice(0, 7); }
    return "misc";
  };
  /** 蓋章紀錄（StudentRecord）只留 App 的 7 個欄位 */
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
  /** 即時監聽月份文件和送件匣（最近 30 天）；送件匣裡還沒收的登記收進蓋章紀錄 */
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
  /** 送件匣裡的件也刪掉，不然會再被收回來 */
  async function deleteSubmissions(ids) {
    ids.forEach((x) => REC.deleted.add(x));
    for (let i = 0; i < ids.length; i += 20) {
      await Promise.all(ids.slice(i, i + 20).map((x) => classRef(cls.id).collection("submissions").doc(x).delete().catch(() => {})));
    }
  }

  /** 加減章：公開 seatScores 用 increment（大屏同時加章也不會蓋掉），私有 seats 一起更新。
   *  deltas = {座號: 數量}；absolute(seat) 有給的話改成直接設定成這個數（全部歸零用） */
  async function adjustScores(deltas, absolute) {
    const scores = cls.pub.seatScores && typeof cls.pub.seatScores === "object" ? cls.pub.seatScores : {};
    const seats = seatsNow(), patch = {};
    seats.forEach((s) => {
      const n = s.number;
      if (absolute) {
        s.score = absolute(s);
        if (n.trim() && n === n.trim()) patch[n] = { score: s.score, chineseScore: s.chineseScore };
        return;
      }
      const d = deltas[n]; if (!d) return;
      patch[n] = n in scores && typeof (scores[n] || {}).score === "number" ? { score: fv().increment(d) } : { score: s.score + d, chineseScore: s.chineseScore };
      s.score += d;
    });
    if (!Object.keys(patch).length) return;
    await Promise.all([D.writePublic(cls.id, { seatScores: patch }), D.writePrivate(cls.id, { seats })]);
    cls.priv.seats = seats;
  }
  /** 新增紀錄（新的放最前面，跟 App 一樣） */
  async function addRecords(recs) {
    const list = studentRecords();
    recs.forEach((r) => list.unshift(r));
    await writeField("studentRecords", list);
  }
  const makeRecord = (seat, type, note, at = new Date()) => ({
    id: newId(), studentNumber: seat.number, studentName: seat.name, date: dateKey(at), time: timeKey(at), type, note: note || ""
  });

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
    ({ roster: drawRoster, seats: drawSeats, attendance: drawAttendance, stamp: drawStamp, records: drawRecords, rules: drawRules,
       policy: drawPolicy, settings: drawSettings, appearance: drawAppearance })[tab]();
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
          <span><b>${s.score}</b></span>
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
  }

  /** 通用彈出視窗：回傳 { wrap, close }；按背景或 [data-close] 會關掉（關掉後重畫，除非給 onClose） */
  function modal(title, body, width, onClose) {
    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop"; wrap.id = "manage-modal";
    wrap.innerHTML = `<section class="modal" role="dialog" aria-modal="true" style="width:min(${width || 460}px,100%)">
      <header class="modal-head"><h2>${esc(title)}</h2>
        <button class="icon-btn" type="button" data-close aria-label="${esc(M.records.close)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="modal-body">${body}</div></section>`;
    document.body.appendChild(wrap);
    const close = () => { wrap.remove(); if (onClose) onClose(); else drawPanel(); };
    wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
    return { wrap, close };
  }
  /** 表單欄位（用 namedItem，避免跟 form 本身的屬性撞名） */
  const fe = (f, n) => f.elements.namedItem(n);
  const tagClass = (t) => (t === "蓋章" ? "plus" : t === "扣章" ? "minus" : t === "兌換" ? "swap" : "");

  // ---------- 加扣章：點選同學、一次蓋章／扣章 ----------
  const stampSel = new Set(); // 選到的座號（用座號記，雲端更新重畫也不會跑掉）
  let stampBusy = false;
  function drawStamp() {
    const S = M.stamp, seats = seatsNow().filter((s) => s.name.trim()).sort(bySeatNumber);
    const recs = studentRecords();
    [...stampSel].forEach((n) => { if (!seats.some((s) => s.number === n)) stampSel.delete(n); });
    const minusOf = (n) => recs.filter((r) => r.studentNumber === n && r.type === "扣章").length;
    const allOn = seats.length > 0 && stampSel.size === seats.length;
    const can = stampSel.size > 0 && !stampBusy;
    $("#manage-panel").innerHTML = `<section class="card">
      <div class="row">
        <b class="grow">${esc(stampSel.size ? fmt(S.picked, { n: stampSel.size }) : S.pick)}</b>
        <button class="btn btn-small btn-outline" type="button" id="st-all" ${seats.length ? "" : "disabled"}>${esc(allOn ? S.none : S.all)}</button>
        <button class="btn btn-small btn-danger" type="button" data-delta="-1" ${can ? "" : "disabled"}>－ ${esc(S.minus)}</button>
        <button class="btn btn-small" type="button" data-delta="1" ${can ? "" : "disabled"}>＋ ${esc(S.plus)}</button>
      </div>
      ${seats.length ? `<div class="stamp-grid">${seats.map((s) => {
        const m = minusOf(s.number), on = stampSel.has(s.number);
        return `<button class="stamp-card ${genderClass(s.gender)} ${on ? "on" : ""}" type="button" data-n="${esc(s.number)}">
          <span class="stamp-top"><small>${esc(s.number)}</small>${m >= 5 ? `<em class="tag minus">${esc(S.warn)}</em>` : on ? `<em class="tag plus">✓</em>` : ""}</span>
          <b>${esc(s.name)}</b>
          <span class="stamp-top"><strong>${esc(fmt(S.score, { n: s.score }))}</strong><small class="muted">${esc(fmt(S.minusTotal, { n: m }))}</small></span>
        </button>`;
      }).join("")}</div>` : `<p class="muted center" style="padding:30px 0">${esc(S.noStudents)}</p>`}
    </section>`;
    $("#st-all").addEventListener("click", () => { if (allOn) stampSel.clear(); else seats.forEach((s) => stampSel.add(s.number)); drawPanel(); });
    $$(".stamp-card").forEach((b) => b.addEventListener("click", () => {
      const n = b.dataset.n;
      if (stampSel.has(n)) stampSel.delete(n); else stampSel.add(n);
      drawPanel();
    }));
    $$("[data-delta]").forEach((b) => b.addEventListener("click", async () => {
      if (!stampSel.size || stampBusy) return;
      const delta = Number(b.dataset.delta);
      const targets = seatsNow().filter((s) => s.name.trim() && stampSel.has(s.number));
      stampBusy = true; drawPanel();
      try {
        await addRecords(targets.map((s) => makeRecord(s, delta > 0 ? "蓋章" : "扣章", "")));
        await adjustScores(Object.fromEntries(targets.map((s) => [s.number, delta])));
        stampSel.clear();
        CA.toast(fmt(S.done, { n: targets.length, t: delta > 0 ? S.plus : S.minus }));
      } catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
      stampBusy = false;
      if (tab === "stamp") drawPanel();
    }));
  }

  // ---------- 紀錄：蓋章／扣章／兌換 ----------
  const STAMP_TYPES = ["蓋章", "扣章", "兌換"];
  let recPeriod = 1, recType = "";
  function drawRecords() {
    const R = M.records, all = studentRecords();
    const now = new Date(), tk = dateKey(now), wk = dateKey(weekStart(now));
    const at = (r) => `${r.date} ${r.time}`;
    const list = all.filter((r) => STAMP_TYPES.includes(r.type) && (!recType || r.type === recType)
      && (recPeriod !== 0 || r.date === tk) && (recPeriod !== 1 || r.date >= wk))
      .sort((a, b) => (at(b) > at(a) ? 1 : at(b) < at(a) ? -1 : 0));
    const short = (r) => `${r.date.length >= 10 ? r.date.slice(5).replace("-", "/") : r.date.replace(/-/g, "/")} ${r.time.slice(0, 5)}`;
    $("#manage-panel").innerHTML = `<section class="card">
      <div class="row">
        <h3 class="grow" style="margin:0">${esc(R.title)}</h3>
        <button class="btn btn-small btn-danger" type="button" id="rec-clear">${esc(R.clear)}</button>
        <button class="btn btn-small" type="button" id="rec-add">＋ ${esc(R.add)}</button>
      </div>
      <div class="chips" style="margin-top:14px">
        ${R.periods.map((t, k) => `<label class="chip"><input type="radio" name="rec-p" value="${k}" ${k === recPeriod ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}
        <span class="chip-sep"></span>
        <label class="chip"><input type="radio" name="rec-t" value="" ${!recType ? "checked" : ""}><span>${esc(R.allTypes)}</span></label>
        ${R.types.map((t, k) => `<label class="chip"><input type="radio" name="rec-t" value="${esc(STAMP_TYPES[k])}" ${recType === STAMP_TYPES[k] ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}
      </div>
      ${list.length ? `<div class="rec-list">
        <div class="rec-row rec-head">${R.head.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
        ${list.map((r) => `<button class="rec-row" type="button" data-id="${esc(r.id)}">
          <span>${esc(r.studentNumber)}</span><span class="strong">${esc(r.studentName)}</span>
          <span class="rec-note"><em class="tag ${tagClass(r.type)}">${esc(r.type)}</em>${esc(r.note)}</span>
          <span class="muted small rec-time">${esc(short(r))}</span>
        </button>`).join("")}
      </div>` : `<p class="muted center" style="padding:30px 0">${esc(all.some((r) => STAMP_TYPES.includes(r.type)) ? R.noMatch : R.empty)}</p>`}
    </section>`;
    $$("input[name=rec-p]").forEach((x) => x.addEventListener("change", () => { recPeriod = Number(x.value); drawPanel(); }));
    $$("input[name=rec-t]").forEach((x) => x.addEventListener("change", () => { recType = x.value; drawPanel(); }));
    $$(".rec-row[data-id]").forEach((b) => b.addEventListener("click", () => recordDetail(b.dataset.id)));
    $("#rec-add").addEventListener("click", newRecordDialog);
    $("#rec-clear").addEventListener("click", clearAllDialog);
  }

  function recordDetail(id) {
    const R = M.records, all = studentRecords(), r = all.find((x) => x.id === id);
    if (!r) return;
    const seat = seatsNow().find((s) => s.number === r.studentNumber);
    const count = all.filter((x) => x.studentNumber === r.studentNumber && STAMP_TYPES.includes(x.type)).length;
    const m = modal(R.detail, `
      <h3 style="margin:0 0 10px">${esc(r.studentNumber)}　${esc(r.studentName)}</h3>
      <ul class="kv-list">
        <li><span>${esc(R.type)}</span><strong><em class="tag ${tagClass(r.type)}">${esc(r.type)}</em></strong></li>
        <li><span>${esc(R.note)}</span><strong style="text-align:right">${esc(r.note || "—")}</strong></li>
        <li><span>${esc(R.time)}</span><strong>${esc(r.date.replace(/-/g, "/"))} ${esc(r.time)}</strong></li>
        ${seat ? `<li><span>${esc(R.nowScore)}</span><strong style="font-size:22px">${seat.score}</strong></li>` : ""}
        <li><span>${esc(R.total)}</span><strong>${esc(fmt(R.count, { n: count }))}</strong></li>
      </ul>
      <div class="row" style="justify-content:flex-end;margin-top:16px">
        <button class="btn btn-small btn-danger" type="button" id="rd-del" style="margin-right:auto">${esc(R.del)}</button>
        <button class="btn btn-small" type="button" id="rd-edit">${esc(R.edit)}</button>
      </div>`, 440);
    $("#rd-edit", m.wrap).addEventListener("click", () => { m.wrap.remove(); editRecordDialog(r); });
    $("#rd-del", m.wrap).addEventListener("click", async () => {
      if (!confirm(R.delAsk)) return;
      try {
        await deleteSubmissions([r.id]);
        await writeField("studentRecords", studentRecords().filter((x) => x.id !== r.id));
        // 刪掉蓋章／扣章紀錄時，章數自動退回（跟 App 一樣）
        const undo = r.type === "蓋章" ? -1 : r.type === "扣章" ? 1 : 0;
        if (undo && seat) await adjustScores({ [r.studentNumber]: undo });
        m.close();
      } catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
    });
  }

  function editRecordDialog(r) {
    const R = M.records;
    const m = modal(fmt(R.editTitle, { name: r.studentName }), `<form class="form" id="re-form">
      <label>${esc(R.type)}<select name="type">${STAMP_TYPES.map((t) => `<option ${t === r.type ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
      <label>${esc(R.note)}<textarea name="note" rows="3">${esc(r.note)}</textarea></label>
      <div class="row" style="justify-content:flex-end">
        <button class="btn btn-small btn-outline" type="button" data-close>${esc(R.cancel)}</button>
        <button class="btn btn-small" type="submit">${esc(R.save)}</button>
      </div></form>`, 420);
    const f = $("#re-form", m.wrap);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const type = fe(f, "type").value, note = fe(f, "note").value.trim();
      try {
        const list = studentRecords().map((x) => (x.id === r.id ? { ...x, type, note } : x));
        await writeField("studentRecords", list);
        // 送件匣裡還有的話也改（已經封存就不用管）
        classRef(cls.id).collection("submissions").doc(r.id).update({ type, note }).catch(() => {});
        m.close();
      } catch (err) { CA.toast(fmt(M.saveFail, { e: err.message || err })); }
    });
  }

  function clearAllDialog() {
    const R = M.records, n = studentRecords().filter((r) => STAMP_TYPES.includes(r.type)).length;
    const m = modal(R.clearTitle, `<form class="form" id="rc-form">
      <p style="margin:0">${esc(fmt(R.clearBody, { n }))}</p>
      <label class="check"><input type="checkbox" name="zero" checked>${esc(R.clearScores)}</label>
      <div class="row" style="justify-content:flex-end">
        <button class="btn btn-small btn-outline" type="button" data-close>${esc(R.cancel)}</button>
        <button class="btn btn-small btn-danger" type="submit">${esc(R.clearGo)}</button>
      </div></form>`, 440);
    const f = $("#rc-form", m.wrap);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const zero = fe(f, "zero").checked;
      try {
        const all = studentRecords(), removed = all.filter((r) => STAMP_TYPES.includes(r.type)).map((r) => r.id);
        removed.forEach((x) => REC.deleted.add(x));
        await writeField("studentRecords", all.filter((r) => !STAMP_TYPES.includes(r.type)));
        if (zero) await adjustScores({}, () => 0);
        await deleteSubmissions(removed);
        CA.toast(fmt(R.cleared, { n: removed.length, z: zero ? R.zeroed : "" }));
        m.close();
      } catch (err) { CA.toast(fmt(M.saveFail, { e: err.message || err })); }
    });
  }

  // 蓋章登記表的事件／理由（跟 App 的 managerReasons、officerReasons 一樣）：[代號, 文字, 預設章數, 要填理由]
  const MANAGER_REASONS = [
    [1, "玩大屏", -1], [2, "罵髒話", -1], [3, "教室內奔跑", -1], [4, "幹部通報", -1, true], [5, "危險動作", -1],
    [6, "上課趁教師尚未來時離開座位/聊天", -1], [7, "亂丟垃圾", -1], [8, "亂畫黑板", -1], [9, "教室內亂丟東西", -1],
    [10, "早自習離開座位/聊天", -1], [11, "中午吃飯時間離開座位/聊天", -1], [12, "午休離開座位/聊天", -1], [13, "上課遲到", -1],
    [14, "擾亂上課進度", -1], [15, "協助收拾講台/整理講台", 1], [16, "擦黑板(非打掃時間)", 1], [17, "幹部蓋章", 1, true], [18, "排長確實檢查作業", 1]
  ];
  const OFFICER_REASONS = {
    "班長(正副)": [[1, "教師不在秩序不良", -1], [2, "上課遲到", -1]],
    "事務(正副)": [[1, "值日生未擦黑板", -1], [2, "未準時交回條", -1]],
    "聯絡簿長(正副)": [[1, "早自習結束前未交聯絡簿", -1]],
    "設備(正副)": [[1, "亂畫黑板", -1], [2, "隨意使用籤筒", -1], [3, "破壞班上公物", -1], [4, "主動關冷氣與電扇(離開教室時)", 1]],
    "午餐股長": [[1, "當周負責人未在12:05前抬餐進教室", -1], [2, "在有人未裝完時盛第二次飯", -1], [3, "多拿限制數量之食物", -1], [4, "協助打飯、放盛飯餐具", 1]],
    "排長": [[1, "未寫功課", -1]]
  };
  const reasonLabel = (r) => `(${r[0]}) ${r[1]}`;

  function newRecordDialog() {
    const R = M.records;
    const students = seatsNow().filter((s) => s.name.trim()).sort(bySeatNumber);
    if (!students.length) { CA.toast(M.stamp.noStudents); return; }
    const st = { officer: false, officerName: Object.keys(OFFICER_REASONS)[0], reason: null, delta: -1 };
    const m = modal(R.newTitle, `<form class="form" id="nr-form" autocomplete="off"></form>`, 500);
    const f = $("#nr-form", m.wrap);
    const val = (n) => { const x = fe(f, n); return x ? x.value : ""; };
    const keep = () => ({ student: val("student"), witness: val("witness"), signer: val("signer"), note: val("note") });
    const render = (v) => {
      const reasons = st.officer ? OFFICER_REASONS[st.officerName] : MANAGER_REASONS;
      const need = st.reason && st.reason[3];
      f.innerHTML = `
        <div class="chips">
          <label class="chip"><input type="radio" name="form-kind" value="0" ${!st.officer ? "checked" : ""}><span>${esc(R.formManager)}</span></label>
          <label class="chip"><input type="radio" name="form-kind" value="1" ${st.officer ? "checked" : ""}><span>${esc(R.formOfficer)}</span></label>
        </div>
        ${st.officer ? `<label>${esc(R.officer)}<select name="officerName">${Object.keys(OFFICER_REASONS).map((k) => `<option ${k === st.officerName ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>` : ""}
        <label>${esc(R.student)}<select name="student"><option value="">${esc(R.choose)}</option>${students.map((s) => `<option value="${esc(s.number)}" ${v.student === s.number ? "selected" : ""}>${esc(s.number)}　${esc(s.name)}</option>`).join("")}</select></label>
        <label>${esc(R.reason)}<select name="reason"><option value="">${esc(R.choose)}</option>${reasons.map((r, i) => `<option value="${i}" ${st.reason === r ? "selected" : ""}>${esc(reasonLabel(r))}</option>`).join("")}</select></label>
        <div class="row"><b class="grow">${esc(R.delta)}</b>
          <button class="btn btn-small btn-outline" type="button" data-d="-1" ${st.delta <= -2 ? "disabled" : ""}>－</button>
          <b class="delta-num ${st.delta > 0 ? "plus" : "minus"}">${st.delta > 0 ? "+" : ""}${st.delta}</b>
          <button class="btn btn-small btn-outline" type="button" data-d="1" ${st.delta >= 2 ? "disabled" : ""}>＋</button></div>
        ${st.officer ? `<label>${esc(R.signer)}<input name="signer" value="${esc(v.signer)}"></label>` : `<label>${esc(R.witness)}<input name="witness" value="${esc(v.witness)}"></label>`}
        <label>${esc(need ? R.noteNeed : R.noteOpt)}<textarea name="note" rows="2">${esc(v.note)}</textarea></label>
        <p class="muted small" style="margin:0">${esc(R.rule)}</p>
        <p class="msg" id="nr-msg" style="margin:0"></p>
        <div class="row" style="justify-content:flex-end">
          <button class="btn btn-small btn-outline" type="button" data-close>${esc(R.cancel)}</button>
          <button class="btn btn-small" type="submit">${esc(R.submit)}</button>
        </div>`;
      $$("input[name=form-kind]", f).forEach((x) => x.addEventListener("change", () => { const v2 = keep(); st.officer = x.value === "1"; st.reason = null; render(v2); }));
      const on = fe(f, "officerName");
      if (on) on.addEventListener("change", () => { const v2 = keep(); st.officerName = on.value; st.reason = null; render(v2); });
      const rs = fe(f, "reason");
      rs.addEventListener("change", () => {
        const v2 = keep();
        st.reason = rs.value === "" ? null : reasons[Number(rs.value)];
        if (st.reason) st.delta = st.reason[2];
        render(v2);
      });
      $$("[data-d]", f).forEach((b) => b.addEventListener("click", () => {
        const v2 = keep(), d = Number(b.dataset.d);
        st.delta = d > 0 ? (st.delta === -1 ? 1 : st.delta + 1) : (st.delta === 1 ? -1 : st.delta - 1);
        render(v2);
      }));
    };
    render({ student: "", witness: "", signer: "", note: "" });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = keep(), seat = students.find((s) => s.number === v.student), r = st.reason;
      const note = v.note.trim(), witness = v.witness.trim(), signer = v.signer.trim();
      if (!seat || !r || !st.delta || (r[3] && !note) || (st.officer && !signer)) { $("#nr-msg", f).textContent = R.needAll; return; }
      const parts = [st.officer ? `[${st.officerName}]${reasonLabel(r)}` : `[${R.managerTag}]${reasonLabel(r)}`];
      if (!st.officer && witness) parts.push(R.witnessTag + witness);
      if (st.officer) parts.push(R.signerTag + signer);
      if (note) parts.push(note);
      try {
        await addRecords([makeRecord(seat, st.delta > 0 ? "蓋章" : "扣章", `${parts.join("・")}（${st.delta > 0 ? "+" : ""}${st.delta}）`)]);
        await adjustScores({ [seat.number]: st.delta });
        m.close();
      } catch (err) { $("#nr-msg", f).textContent = fmt(M.saveFail, { e: err.message || err }); }
    });
  }

  // ---------- 懲罰抽籤、兌換獎勵 ----------
  const punishList = () => (Array.isArray(cls.priv.punishments) ? cls.priv.punishments : Array.isArray(cls.pub.punishments) ? cls.pub.punishments : [])
    .filter((x) => typeof x === "string");
  const rewardList = () => (Array.isArray(cls.priv.rewards) ? cls.priv.rewards : Array.isArray(cls.pub.rewards) ? cls.pub.rewards : [])
    .filter((x) => x && typeof x === "object").map((x) => ({ name: typeof x.name === "string" ? x.name : "", cost: int(x.cost, 0) }));
  async function savePunish(list) {
    const v = list.map((x) => x.trim()).filter(Boolean);
    try { await D.writeBoth(cls.id, { punishments: v }); cls.priv.punishments = v; cls.pub.punishments = v; drawPanel(); }
    catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
  }
  async function saveRewards(list) {
    const v = list.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim(), cost: Math.max(0, r.cost | 0) }));
    try { await D.writeBoth(cls.id, { rewards: v }); cls.priv.rewards = v; cls.pub.rewards = v; drawPanel(); }
    catch (e) { CA.toast(fmt(M.saveFail, { e: e.message || e })); }
  }
  let newCost = 5;
  function drawRules() {
    const U = M.rules, pun = punishList(), rew = rewardList();
    const row = (text, trailing, i, kind) => `<div class="rule-row"><span class="grow">${esc(text)}</span>${trailing ? `<b>${esc(trailing)}</b>` : ""}
      <button class="icon-btn" type="button" title="${esc(U.edit)}" data-edit="${kind}:${i}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>
      <button class="icon-btn" type="button" title="${esc(U.del)}" data-del="${kind}:${i}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></div>`;
    $("#manage-panel").innerHTML = `<div class="manage-grid">
      <section class="card"><h3>${esc(U.punish)}</h3>
        <form class="row form-row" id="pun-add"><input class="grow" name="v" placeholder="${esc(U.punishHint)}"><button class="btn btn-small" type="submit">${esc(U.add)}</button></form>
        ${pun.length ? pun.map((p, i) => row(p, "", i, "p")).join("") : `<p class="muted center">${esc(U.empty)}</p>`}
      </section>
      <section class="card"><h3>${esc(U.reward)}</h3>
        <form class="row form-row" id="rew-add"><input class="grow" name="v" placeholder="${esc(U.rewardHint)}">
          <button class="btn btn-small btn-outline" type="button" id="cost-m" title="${esc(U.less)}" ${newCost <= 0 ? "disabled" : ""}>－</button>
          <b style="min-width:48px;text-align:center">${esc(fmt(U.cost, { n: newCost }))}</b>
          <button class="btn btn-small btn-outline" type="button" id="cost-p" title="${esc(U.more)}">＋</button>
          <button class="btn btn-small" type="submit">${esc(U.add)}</button></form>
        ${rew.length ? rew.map((r, i) => row(r.name, fmt(U.cost, { n: r.cost }), i, "r")).join("") : `<p class="muted center">${esc(U.empty)}</p>`}
      </section></div>`;
    const pf = $("#pun-add"), rf = $("#rew-add");
    pf.addEventListener("submit", (e) => { e.preventDefault(); const v = fe(pf, "v").value.trim(); if (v) savePunish([...pun, v]); });
    rf.addEventListener("submit", (e) => { e.preventDefault(); const v = fe(rf, "v").value.trim(); if (v) saveRewards([...rew, { name: v, cost: newCost }]); });
    // 改章數時保留已經打的獎勵名稱
    const bump = (d) => { const t = fe(rf, "v").value; newCost = Math.max(0, newCost + d); drawPanel(); fe($("#rew-add"), "v").value = t; };
    $("#cost-m").addEventListener("click", () => bump(-1));
    $("#cost-p").addEventListener("click", () => bump(1));
    $$("[data-del]").forEach((b) => b.addEventListener("click", () => {
      const [k, i] = b.dataset.del.split(":");
      if (k === "p") savePunish(pun.filter((_, j) => j !== Number(i))); else saveRewards(rew.filter((_, j) => j !== Number(i)));
    }));
    $$("[data-edit]").forEach((b) => b.addEventListener("click", () => {
      const [k, i] = b.dataset.edit.split(":"), n = Number(i);
      const btns = `<div class="row" style="justify-content:flex-end"><button class="btn btn-small btn-outline" type="button" data-close>${esc(M.records.cancel)}</button>
          <button class="btn btn-small" type="submit">${esc(M.records.save)}</button></div>`;
      if (k === "p") {
        const m = modal(U.editPunish, `<form class="form" id="ep"><input name="v" value="${esc(pun[n])}">${btns}</form>`, 420);
        const f = $("#ep", m.wrap); fe(f, "v").focus();
        f.addEventListener("submit", (e) => {
          e.preventDefault(); const v = fe(f, "v").value.trim(); if (!v) return;
          m.wrap.remove(); const l = [...pun]; l[n] = v; savePunish(l);
        });
      } else {
        const r = rew[n];
        const m = modal(U.editReward, `<form class="form" id="er">
          <label>${esc(U.rewardName)}<input name="v" value="${esc(r.name)}"></label>
          <label>${esc(U.costLabel)}<input name="c" type="number" min="0" step="1" value="${r.cost}"></label>${btns}</form>`, 420);
        const f = $("#er", m.wrap); fe(f, "v").focus();
        f.addEventListener("submit", (e) => {
          e.preventDefault(); const v = fe(f, "v").value.trim(); if (!v) return;
          const c = parseInt(fe(f, "c").value, 10); m.wrap.remove();
          const l = [...rew]; l[n] = { name: v, cost: isNaN(c) ? r.cost : Math.max(0, c) }; saveRewards(l);
        });
      }
    }));
  }

  // ---------- 政策（大屏首頁「政策」顯示這份；空的就不顯示按鈕） ----------
  let policyTimer = null;
  const policyText = () => (typeof cls.priv.policyText === "string" ? cls.priv.policyText : typeof cls.pub.policyText === "string" ? cls.pub.policyText : "");
  /** 跟 App 的 parsePolicy 一樣：第一行（不是「一、」開頭）是標題；「一、」開頭是段落標題；其他每行是一條 */
  function parsePolicy(text) {
    const lines = text.split("\n").map((x) => x.trim()).filter(Boolean);
    const heading = /^[一二三四五六七八九十]+、/;
    let title = "", start = 0;
    if (lines.length && !heading.test(lines[0])) { title = lines[0]; start = 1; }
    const sections = [];
    lines.slice(start).forEach((l) => {
      if (heading.test(l) || !sections.length) sections.push([heading.test(l) ? l : "", heading.test(l) ? [] : [l]]);
      else sections[sections.length - 1][1].push(l);
    });
    return [title, sections];
  }
  async function savePolicy(v) {
    clearTimeout(policyTimer); policyTimer = null;
    const say = (t) => { const x = $("#pol-msg"); if (x) x.textContent = t; };
    say(M.policy.saving);
    try {
      await D.writeBoth(cls.id, { policyText: v });
      cls.priv.policyText = v; cls.pub.policyText = v;
      say(M.policy.saved);
    } catch (e) { say(fmt(M.saveFail, { e: e.message || e })); }
  }
  function drawPolicy() {
    const P = M.policy;
    $("#manage-panel").innerHTML = `<section class="card">
      <div class="row">
        <p class="muted small grow" style="margin:0;min-width:240px">${esc(P.hint)}</p>
        <button class="btn btn-small btn-outline" type="button" id="pol-clear">${esc(P.clear)}</button>
        <button class="btn btn-small" type="button" id="pol-view">${esc(P.preview)}</button>
      </div>
      <textarea class="policy-text" id="pol-text" spellcheck="false">${esc(policyText())}</textarea>
      <p class="muted small" id="pol-msg" style="margin:6px 0 0;min-height:1.4em"></p>
    </section>`;
    const ta = $("#pol-text");
    ta.addEventListener("input", () => { clearTimeout(policyTimer); policyTimer = setTimeout(() => savePolicy(ta.value), 800); });
    $("#pol-clear").addEventListener("click", async () => { if (!confirm(P.clearAsk)) return; ta.value = ""; await savePolicy(""); });
    $("#pol-view").addEventListener("click", async () => {
      if (policyTimer) await savePolicy(ta.value);
      const [title, sections] = parsePolicy(ta.value);
      modal(P.preview, `<div class="policy-paper">${title ? `<h2>${esc(title)}</h2>` : ""}
        ${sections.map(([h, items]) => `${h ? `<h3>${esc(h)}</h3>` : ""}<ol>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`).join("")}</div>`, 860, () => {});
    });
  }

  // ---------- 設定：班級資訊、管理者 PIN、大屏顯示 ----------
  function drawSettings() {
    const a = cls.app, P = M.pin, V = M.display, look = cls.look;
    const n = pinLength(cls.pub.officerPinVerifier);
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
        <h3>${esc(P.title)}</h3>
        <p class="muted small">${esc(P.desc)}</p>
        <p><b>${esc(n ? fmt(P.now, { n }) : P.none)}</b></p>
        <form class="form" id="pin-form" autocomplete="off">
          <label>${esc(P.input)}<input name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></label>
          <label>${esc(P.confirm)}<input name="pin2" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></label>
          <p class="msg" id="pin-msg"></p>
          <button class="btn" type="submit">${esc(P.save)}</button>
        </form>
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

    $("#pin-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = ev.target, msg = $("#pin-msg"), pin = f.pin.value.trim();
      if (!/^\d{4,8}$/.test(pin)) { msg.textContent = P.bad; return; }
      if (pin !== f.pin2.value.trim()) { msg.textContent = P.mismatch; return; }
      msg.textContent = "";
      try {
        const v = await pinVerifier(pin);
        await D.writeBoth(cls.id, { officerPinVerifier: v });
        cls.pub.officerPinVerifier = v;
        CA.toast(M.saved);
        drawSettings();
      } catch (e) { msg.textContent = e.message || String(e); }
    });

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
  function reset() { stopWatch(); cls = null; picked = null; stampSel.clear(); clearTimeout(policyTimer); policyTimer = null; }

  window.ClassManage = { open, reset };
})();
