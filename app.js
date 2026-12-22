// 班級軟體網站 v0.9.91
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
    // 選號（簡化）：自動跳出「要抽幾個人」→ 點開始選號 → 座位亂跳 → 停在一個人
    pick: (() => {
      let g = `<rect x="20" y="8" width="160" height="114" rx="14" fill="#E3F4F4"/>
        <rect x="66" y="16" width="68" height="15" rx="7.5" fill="#fff"/>${T(100, 27.5, "講台", 10, INK)}`;
      [[1,0,0],[2,1,0],[3,2,0],[4,0,1],[5,1,1],[6,2,1]].forEach(([n, c, r]) => {
        const x = 44 + c * 40, y = 40 + r * 38, girl = n % 2 === 0;
        g += `<rect x="${x}" y="${y}" width="28" height="28" rx="8" fill="${girl ? "#FFE1EC" : "#DCEBFF"}" stroke="${girl ? "#F4B7CB" : "#B5CDF0"}" stroke-width="2.5"/>`;
        g += `<rect class="a-pk a-pk${n}" x="${x}" y="${y}" width="28" height="28" rx="8" fill="#FFD803" stroke="${INK}" stroke-width="3"/>`;
        g += T(x + 14, y + 19.5, n, 14, INK);
      });
      g += `<rect class="a-pk-dim" x="20" y="8" width="160" height="114" rx="14" fill="#000"/>
        <g class="a-pk-sheet">
          <rect x="48" y="50" width="104" height="66" rx="12" fill="#fff" stroke="#9a97b8" stroke-width=".8"/>
          ${T(100, 64, "要抽幾個人", 8.5, INK, 'font-weight="400"')}
          <circle cx="74" cy="80" r="7" fill="none" stroke="#9a97b8" stroke-width=".9"/><path d="M71 80h6" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
          ${T(100, 86, "1", 17, INK)}
          <circle cx="126" cy="80" r="7" fill="none" stroke="#9a97b8" stroke-width=".9"/><path d="M123 80h6M126 77v6" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
          <rect class="a-pk-go" x="58" y="94" width="84" height="15" rx="7.5" fill="#FFD803"/>${T(100, 104.5, "開始選號", 8, INK)}
        </g>
        <g class="a-pk-cur">${cursor}</g>`;
      return g;
    })(),
    // 聯絡簿（跟大屏一樣、簡化）：封面往上翻開 → 事項（灰色長條＋編號）一條條出現 → 封面蓋回去
    diary: (() => {
      const F = "'Chiron GoRound TC', sans-serif";
      const today = new Date(), M = today.getMonth() + 1, D = today.getDate();
      const page = "M40 20h120v94a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10z";
      let g = `<path d="${page}" transform="translate(0 3)" fill="rgba(0,0,0,.25)"/>
        <path d="${page}" fill="#FFFDF5"/>`;
      [64, 82, 100].forEach((y) => { g += `<path d="M48 ${y}h104" stroke="#EFE9D8" stroke-width="1"/>`; });
      g += `<text x="52" y="46" font-family="${F}" font-weight="900" font-size="12" fill="${INK}">${M} 月 ${D} 日</text>
        <g class="a-dadd"><circle cx="144" cy="38" r="8" fill="#FFD803"/><path d="M144 34.5v7M140.5 38h7" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/></g>`;
      [44, 32, 38].forEach((w, i) => {
        const y = 52 + i * 18;
        g += `<g class="a-dl a-dl${i}">${T(56, y + 8.5, i + 1, 8, "#9a97b8")}<rect x="64" y="${y + 2}" width="${w * 1.6}" height="8" rx="4" fill="#d9d6ea"/></g>`;
      });
      g += `<g class="a-dcover"><path d="${page}" fill="#3a3566"/>
        <rect x="58" y="50" width="84" height="44" rx="10" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1"/>
        ${T(100, 70, "聯絡簿", 15, "#fff")}${T(100, 85, `${M}/${D}`, 7.5, "#FFD803")}</g>`;
      g += `<rect x="36" y="9" width="128" height="14" rx="7" fill="${INK}"/>`;
      [58, 79, 100, 121, 142].forEach((x) => { g += `<rect x="${x - 2.5}" y="4" width="5" height="14" rx="2.5" fill="#cfcde6"/>`; });
      g += `<g class="a-dcur">${cursor}</g>`;
      return g;
    })(),
    // 簽到（簡化）：07:29 點第一張 → 準時；時間跳到 07:30 → 點第二張 → 遲到
    checkin: (() => {
      const F = "'Chiron GoRound TC', sans-serif";
      let g = `<rect x="20" y="8" width="160" height="114" rx="14" fill="#E3F4F4"/>
        <clipPath id="ckclip"><rect x="40" y="12" width="120" height="28"/></clipPath>
        <g clip-path="url(#ckclip)"><g class="a-ck-time">
          ${T(102, 35, "07:29", 20, "#FFD803", `stroke="${INK}" stroke-width="3" paint-order="stroke" letter-spacing="2.4"`)}
          ${T(102, 63, "07:30", 20, "#FFD803", `stroke="${INK}" stroke-width="3" paint-order="stroke" letter-spacing="2.4"`)}
        </g></g>`;
      const card = (x, n, girl) => `<rect x="${x}" y="48" width="50" height="56" rx="11" fill="${girl ? "#FFE1EC" : "#DCEBFF"}" stroke="${girl ? "#F4B7CB" : "#B5CDF0"}" stroke-width="2"/>
        ${T(x + 25, 66, n, 12, INK)}<rect x="${x + 12}" y="74" width="26" height="7" rx="3.5" fill="#b9b6d3"/>`;
      const result = (x, cls, bg, stroke, label, color) => `<g class="${cls}"><rect x="${x}" y="48" width="50" height="56" rx="11" fill="${bg}" stroke="${stroke}" stroke-width="2"/>
        <rect x="${x + 12}" y="58" width="26" height="7" rx="3.5" fill="#c9c7da"/>
        <rect x="${x + 8}" y="74" width="34" height="18" rx="9" fill="${color}"/>${T(x + 25, 86.5, label, 9, "#fff")}</g>`;
      g += card(44, 1, false) + card(106, 2, true);
      g += result(44, "a-ck-on", "#E6F7EE", "#8fd6ad", "準時", "#2E9E5B");
      g += result(106, "a-ck-late", "#FFF0D9", "#f3c27a", "遲到", "#E07A00");
      g += `<g class="a-ck-cur">${cursor}</g>`;
      return g;
    })(),
    // 投票：兩邊長條一直長，贏的那邊戴皇冠
    vote: `<rect x="30" y="8" width="140" height="114" rx="14" fill="#E3F4F4"/>${T(100, 30, "午餐吃什麼？", 12, INK)}
      <rect x="54" y="46" width="104" height="22" rx="11" fill="#fff"/><rect class="a-vote-a" x="54" y="46" width="104" height="22" rx="11" fill="#FFD803"/>${T(72, 61.5, "麵", 11, INK)}
      <rect x="54" y="80" width="104" height="22" rx="11" fill="#fff"/><rect class="a-vote-b" x="54" y="80" width="104" height="22" rx="11" fill="#b9a6ff"/>${T(72, 95.5, "飯", 11, INK)}
      <g class="a-vote-win"><circle cx="43" cy="57" r="8" fill="#2E9E5B"/><path d="M39 57l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g class="a-vote-lose"><circle cx="43" cy="91" r="8" fill="#e5484d"/><path d="M40 88l6 6M46 88l-6 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>`,
    // 教師評分（跟軟體一樣）：右下角圓形 LOGO 跳出 → 星星卡片往左滑出 → 點第 4 顆 → LOGO 變勾勾 → 按勾勾綠色填滿 → 收起來
    rating: (() => {
      const cx = 139, cy = 65, r = 16, L = cx - 82;
      const stars = [0, 14, 28, 42, 56].map((d) => L + d);
      let g = `<defs><linearGradient id="rtlogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a7dff"/><stop offset="1" stop-color="#4f7bff"/></linearGradient>
          <filter id="rtglow" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>
          <clipPath id="rtcard"><rect class="a-rt-clip" x="${cx}" y="${cy - 18}" width="0" height="36"/></clipPath>
          <clipPath id="rtcircle"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
        <rect x="20" y="8" width="160" height="114" rx="14" fill="#E3F4F4"/>
        <g class="a-rt-all">
          <g clip-path="url(#rtcard)">
            <g class="a-rt-glow" filter="url(#rtglow)"><path d="M${L} ${cy - 12}h${cx - L}v24H${L}a12 12 0 0 1 0-24z" fill="#FFD803"/></g>
            <path d="M${L} ${cy - 12}h${cx - L}v24H${L}a12 12 0 0 1 0-24z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` +
            stars.map((x) => `<path d="${starPath(x, cy + .5, 6.5)}" fill="none" stroke="#B8B5C8" stroke-width="1.4" stroke-linejoin="round"/>`).join("") +
            stars.slice(0, 4).map((x, i) => `<path class="a-rt-star a-rs${i}" d="${starPath(x, cy + .5, 6.5)}" fill="#FFC400" stroke="#FFC400" stroke-width="1.4" stroke-linejoin="round"/>`).join("") +
          `</g>
          <g class="a-rt-icon">
            <g class="a-rt-glow" filter="url(#rtglow)"><circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="#FFD803"/></g>
            <g clip-path="url(#rtcircle)">
              <rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" fill="url(#rtlogo)"/>
              <path d="${starPath(cx, cy + 1, 8.5)}" fill="#fff"/>
              <rect class="a-rt-white" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" fill="#fff"/>
              <circle class="a-rt-fill" cx="${cx}" cy="${cy}" r="${r}" fill="#2BB673"/>
              <path class="a-rt-check" d="M${cx - 7} ${cy}l5 5 9-10" fill="none" stroke="#2BB673" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
            </g>
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="1.6"/>
          </g>
        </g>
        <g class="a-rt-cur">${cursor}</g>`;
      return g;
    })(),
    // 自訂外觀：大屏背景一直換
    theme: (() => {
      const X = 28, Y = 14, W = 144, H = 86;
      const cloud = (x, y, k, c = "#fff") => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><circle cx="0" cy="0" r="7"/><circle cx="8" cy="-3" r="9"/><circle cx="17" cy="0" r="7"/><rect x="0" y="0" width="17" height="7"/></g>`;
      const st = (x, y, r, c) => `<path d="${starPath(x, y, r)}" fill="${c}"/>`;
      const bgs = [
        // 藍天草地
        `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#8fc0ff"/><circle cx="150" cy="30" r="8" fill="#FFD803"/>${cloud(40, 30, .7)}${cloud(108, 24, .5)}
         <path d="M${X} 86q30-22 62-8t82 2v20H${X}z" fill="#7fe0c0"/><path d="M${X} 94q40-14 80-4t64 0v10H${X}z" fill="#5fcf9f"/>`,
        // 粉紅泡泡
        `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#ffb8cf"/><circle cx="50" cy="34" r="12" fill="#fff" opacity=".55"/><circle cx="150" cy="76" r="18" fill="#fff" opacity=".45"/><circle cx="120" cy="28" r="6" fill="#fff" opacity=".7"/><circle cx="72" cy="88" r="8" fill="#fff" opacity=".5"/>`,
        // 星空
        `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#2b2a63"/><circle cx="150" cy="30" r="9" fill="#fff6c4"/><circle cx="154" cy="27" r="8" fill="#2b2a63"/>
         ${st(44, 28, 3, "#FFD803")}${st(120, 22, 2.2, "#fff")}${st(96, 44, 1.6, "#fff")}${st(160, 84, 2.4, "#FFD803")}${st(36, 86, 1.8, "#fff")}`,
        // 夕陽海邊
        `<defs><linearGradient id="thsun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a6ff"/><stop offset=".6" stop-color="#ffb08a"/><stop offset="1" stop-color="#FFE58A"/></linearGradient></defs>
         <rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#thsun)"/><circle cx="148" cy="78" r="13" fill="#FFD803"/><rect x="${X}" y="80" width="${W}" height="20" fill="#7aa8ff"/>
         <path d="M120 86h20M132 92h22M40 90h18" stroke="#cfe0ff" stroke-width="2" stroke-linecap="round"/>`
      ];
      let g = `<rect x="22" y="8" width="156" height="98" rx="10" fill="#3a3566" stroke="rgba(255,255,255,.3)" stroke-width="1"/>
        <clipPath id="thclip"><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="5"/></clipPath>
        <g clip-path="url(#thclip)">
          <rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#E3F4F4"/>${cloud(40, 30, .6)}${cloud(130, 86, .55)}${st(156, 26, 3.5, "#FFD803")}${st(48, 88, 2.5, "#b9a6ff")}<circle cx="100" cy="24" r="2" fill="#FF9FBD"/>` +
          bgs.map((b, i) => `<g class="a-bg a-bg${i + 1}">${b}</g>`).join("") +
        `</g>
        <rect x="40" y="30" width="58" height="48" rx="7" fill="rgba(255,255,255,.8)"/>` +
        [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${46 + (i % 3) * 16}" y="${38 + Math.floor(i / 3) * 18}" width="12" height="12" rx="3" fill="${i % 2 ? "#FFE1EC" : "#DCEBFF"}" stroke="${i % 2 ? "#F4B7CB" : "#B5CDF0"}" stroke-width="1"/>`).join("") +
        `${T(138, 60, "10:00", 17, "#FFD803", 'stroke="' + INK + '" stroke-width="2.6" paint-order="stroke" letter-spacing="2.2"')}
        <rect x="88" y="106" width="24" height="9" fill="#3a3566"/><rect x="72" y="115" width="56" height="6" rx="3" fill="#3a3566" stroke="rgba(255,255,255,.3)" stroke-width="1"/>`;
      return g;
    })()
  };

  let auth = null, db = null, user = null, isAdmin = false, billing = "month", authReady = false;
  const NEED_LOGIN = ["plans", "apply", "my", "admin", "profile", "me", "trial", "manage"];
  const NEED_PROFILE = ["apply", "my", "me", "trial", "manage"]; // 方案頁可以先逛；按「前往結帳」（申請頁）才要先完善資料 // 這幾頁要先完善資料
  let profile = null; // users/{uid}
  let hasClass = false; // 有申請過（審核中或已開通）才顯示「我的班級」
  let pendingHash = ""; // 沒登入時想去的頁面，登入完成後自動跳過去

  // ---------- 免費試用（不用審核）、試用優惠 ----------
  // 試用：按按鈕直接開通 VIP 14 天（applications/trial_{uid}、plans、classSecrets 一起寫，規則擋每帳號一次）
  // 優惠：試用開始到試用結束後 7 天，第一期年繳 8 折、月繳 9 折
  let mine = { apps: [], trialApp: null }; // 自己的 applications（新的在前面）
  const DAY = 86400000;
  const offerPrice = (n, bill) => Math.round(n * ((C.plans.offer || {})[bill === "year" ? "year" : "month"] || 1));
  const newClassId = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => "abcdefghjkmnpqrstuvwxyz23456789"[n % 31]).join("");
  // 班級管理（manage.js）用的小接口
  window.ClassApp = {
    get db() { return db; }, get user() { return user; },
    esc, toast, fmtDate, toDate,
    loadMine: async () => { await loadMine(); return mine; }
  };
  async function loadMine() {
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
  function renderTrialUI() {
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
  // 按「免費試用 VIP 14 天」：檢查能不能試用 → 確認視窗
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
        teacher: p.name || "", contact: p.contact || "", plan: "vip", billing: "month",
        trial: true, selfTrial: true, trialActive: true, afterPlan: "", note: "",
        status: "approved", joinKey: key, expiresAt: exp, createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      batch.set(db.doc(`plans/${classId}`), { plan: "vip", expiresAt: exp, trialActive: true, afterPlan: "", afterBilling: "", ownerUid: user.uid, school: p.school || "", className, selfTrial: true });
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
  // 試用結束後登入：跳優惠視窗（每次開網站最多一次；已送出購買申請就不跳）
  function maybeShowOffer() {
    const i = trialInfo();
    if (!i || !i.offer || i.trialing || i.buying) return;
    try { if (sessionStorage.getItem("offerShown")) return; sessionStorage.setItem("offerShown", "1"); } catch (e) { /* 不能存就照樣跳 */ }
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
  function fillText() {
    $$("[data-t]").forEach((el) => { const v = get(el.dataset.t); if (typeof v === "string") el.textContent = v; });
    $("#ver").textContent = C.version;
    // v0.9.91：頁尾快速跳頁、支持開發、即將推出
    $("#foot-links").innerHTML = C.footLinks.map(([t, href]) => `<a href="${esc(href)}">${esc(t)}</a>`).join("");
    $("#support-uses").innerHTML = C.support.uses.map((t) => `<li>${esc(t)}</li>`).join("");
    const sb = $("#support-btn");
    if (C.support.url) sb.href = C.support.url;
    else { sb.removeAttribute("href"); sb.classList.add("disabled"); sb.setAttribute("aria-disabled", "true"); $("#support-soon").hidden = false; }
    $("#soon-grid").innerHTML = C.soon.items.map(([t, d]) => `<div class="card soon-item"><span class="soon-tag">SOON</span><h3>${esc(t)}</h3><p class="muted">${esc(d)}</p></div>`).join("");
    document.title = C.brand;
    $("#hero-title").innerHTML = `${esc(C.home.titleA)}<br><span>${esc(C.home.titleB)}</span>`;
    $("#car-track").innerHTML = C.home.features.map(([k, h], i) => `<div class="fcard anim" data-i="${i}"><div class="fcard-art"><svg viewBox="0 0 200 130" aria-hidden="true">${ART[k] || ""}</svg></div><h3>${esc(h)}</h3></div>`).join("");
    $("#car-dots").innerHTML = C.home.features.map((_, i) => `<button type="button" data-i="${i}" aria-label="第 ${i + 1} 個"></button>`).join("");
    $("#perks").innerHTML = C.home.perks.map((x) => `<li>${esc(x)}</li>`).join("");
    $("#terms-box").innerHTML = C.terms.body.map((p) => `<p>${esc(p)}</p>`).join("");
  }



  // ---------- 首頁 Banner：大屏＋老師手機連動（手機按送出 → 光點飛過去 → 大屏跳出通知） ----------
  function heroSync() {
    const F = "'Chiron GoRound TC', sans-serif";
    let g = `<defs>
        <clipPath id="hsScreen"><rect x="16" y="16" width="178" height="106" rx="4"/></clipPath>
        <filter id="hsGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
      </defs>
      <!-- 大屏 -->
      <rect x="9" y="9" width="192" height="120" rx="10" fill="#3a3566" stroke="rgba(255,255,255,.3)" stroke-width="1"/>
      <rect x="96" y="129" width="18" height="12" fill="#3a3566"/><rect x="78" y="140" width="54" height="7" rx="3.5" fill="#3a3566" stroke="rgba(255,255,255,.3)" stroke-width="1"/>
      <g clip-path="url(#hsScreen)">
        <rect x="16" y="16" width="178" height="106" fill="#E3F4F4"/>
        <rect x="24" y="32" width="88" height="82" rx="8" fill="rgba(255,255,255,.65)"/>
        <rect x="50" y="37" width="36" height="9" rx="4.5" fill="#fff"/>${T(68, 43.6, "講台", 5.5, INK)}`;
    [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]].forEach(([c, r], i) => {
      const x = 33 + c * 26, y = 54 + r * 28, girl = i % 2 === 1;
      g += `<rect x="${x}" y="${y}" width="20" height="20" rx="6" fill="${girl ? "#FFE1EC" : "#DCEBFF"}" stroke="${girl ? "#F4B7CB" : "#B5CDF0"}" stroke-width="1.6"/>${T(x + 10, y + 13.5, i + 1, 9, INK)}`;
    });
    g += `<text id="hs-clock" x="154" y="65" text-anchor="middle" letter-spacing="2.6" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" fill="#FFD803" stroke="${INK}" stroke-width="3" paint-order="stroke">10:00</text>
        ${T(153, 80, "數學課", 8, INK)}`;
    ["#FFE58A", "#FFC9D7", "#BDEBD7", "#D9CCFF"].forEach((c, i) => { g += `<circle cx="${132 + i * 14}" cy="100" r="5.5" fill="${c}" stroke="${INK}" stroke-width="1.3"/>`; });
    // 大屏上方跳出的通知
    g += `<g class="hs-notice">
          <rect x="52" y="20" width="106" height="18" rx="9" fill="#FFD803" stroke="${INK}" stroke-width="1.4"/>
          <g class="hs-bell"><path d="M64 24.3a3.4 3.4 0 0 1 3.4 3.4v2.1l1.2 1.5h-9.2l1.2-1.5v-2.1a3.4 3.4 0 0 1 3.4-3.4z" fill="${INK}"/><circle cx="64" cy="32.9" r="1.1" fill="${INK}"/></g>
          <rect x="74" y="26.5" width="70" height="5" rx="2.5" fill="rgba(39,35,67,.45)"/>
        </g>
      </g>
      <!-- 老師的手機 -->
      <g transform="rotate(-9 205 118)">
        <rect x="176" y="62" width="58" height="104" rx="11" fill="${INK}" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
        <rect x="180" y="66" width="50" height="96" rx="8" fill="#fff"/>
        <rect x="197" y="68" width="16" height="3" rx="1.5" fill="${INK}"/>
        <rect x="186" y="80" width="26" height="5" rx="2.5" fill="#b9b6d3"/>
        <rect x="185" y="92" width="40" height="30" rx="6" fill="#F4F3FA" stroke="#d9d6ea" stroke-width=".8"/>
        <rect class="hs-type" x="189" y="98" width="30" height="4.5" rx="2.25" fill="#9a97b8"/>
        <rect class="hs-type2" x="189" y="106" width="20" height="4.5" rx="2.25" fill="#9a97b8"/>
        <g class="hs-send"><rect x="185" y="130" width="40" height="14" rx="7" fill="#FFD803"/>
          <path class="hs-btnplane" d="M199 137l12-5-4 11-2.5-4.5z" fill="${INK}" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/></g>
        <circle class="hs-tap" cx="205" cy="137" r="7" fill="rgba(39,35,67,.25)"/>
      </g>
      <!-- 手機按鈕上的黑色飛機直接飛出去，飛到大屏上面，再往下掉進通知變成鈴鐺 -->
      <g class="hs-plane"><g transform="rotate(22)"><path d="M-6.4 -.4l12-5-4 11-2.5-4.5z" fill="${INK}" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/></g></g>`;
    $("#hero-sync").innerHTML = `<svg viewBox="0 0 240 172" aria-hidden="true">${g}</svg>`;
    const tick = () => { const d = new Date(), el = $("#hs-clock"); if (el) el.textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
    tick(); setInterval(tick, 10000);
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
    $("#plan-cards").innerHTML = planCardsHtml(billing);
    $("#home-plans").innerHTML = planCardsHtml("month"); // 首頁電腦版：放在購買福利右邊
  }
  function planCardsHtml(billing) {
    const P = C.plans;
    return P.list.filter((p) => billing !== "year" || p.year != null).map((p) => {
      const yearly = billing === "year";
      const price = yearly ? p.year : p.month;
      const off = price != null && offerOn(); // 試用優惠：劃掉原價、顯示打折後的價格
      const priceHtml = price == null
        ? `<div class="plan-price"><small>${esc(P.noYear)}</small></div>`
        : `<div class="plan-price">${off ? `<span class="plan-old">${money(price)}</span>` : ""}${money(off ? offerPrice(price, billing) : price)}<small>${yearly ? P.perYear : P.perMonth}</small></div>`;
      return `<div class="plan-card ${p.id} ${off ? "offer" : ""}">
        ${off ? `<span class="plan-tag offer">${esc(P.offerTag)}</span>` : p.tag ? `<span class="plan-tag">${esc(p.tag)}</span>` : ""}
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
    let [name, query] = (location.hash.slice(1) || "home").split("?");
    const params = new URLSearchParams(query || "");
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
    $$(".page").forEach((p) => (p.hidden = p.dataset.page !== page));
    $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.route === page || (page === "profile" && a.dataset.route === "me") || (page === "manage" && a.dataset.route === "my")));
    window.scrollTo(0, 0);
    if (page === "apply") openApply(params);
    if (page === "profile") renderProfile();
    if (page === "me") renderMe();
    if (page === "my") renderMy();
    if (page === "admin") renderAdmin();
    if (page === "manage" && window.ClassManage) window.ClassManage.open(params);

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
    loadBotSettings();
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
    try { await saveAvatar(await shrinkImage(f)); toast(C.chat.avatarSet); } catch (e) { toast(C.chat.avatarBad); }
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
    $("#me-subject-card").hidden = !p.subject;
    $("#me-subjects").innerHTML = (p.subjects || []).map((x) => `<span class="chip"><span class="on">${esc(x)}</span></span>`).join("");
  }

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
  // ---------- 完善資料聊天機器人「小班」：一題一題問，答完整理給老師確認再存 ----------
  let chatAns = {}, chatBusy = false, chatToken = 0;
  const CANCEL = new Error("chat-cancel"); // 換頁開新對話時，舊對話停下來
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const chatLog = () => $("#chat-log");
  function scrollChat() { const l = chatLog(); l.scrollTop = l.scrollHeight; }
  // 小幫手說話：照後台設定的回覆方式和等待時長
  async function botSay(html) {
    const tok = chatToken;
    const mode = C.chat.mode || "typing", wait = Math.max(0, Number(C.chat.delay) || 0);
    const row = document.createElement("div");
    row.className = "msg-row bot";
    const bubble = document.createElement("div");
    row.append(bubble); chatLog().append(row);
    if (mode === "instant") {
      row.hidden = true; await sleep(wait);
      if (tok !== chatToken) { row.remove(); throw CANCEL; }
      row.hidden = false;
      bubble.className = "bubble"; bubble.innerHTML = html;
    } else {
      bubble.className = "bubble typing"; bubble.innerHTML = "<i></i><i></i><i></i>"; scrollChat();
      await sleep(wait);
      if (tok !== chatToken) { row.remove(); throw CANCEL; }
      bubble.className = "bubble";
      if (mode === "typewriter" && !html.includes("<")) {
        // 一個字一個字打出來（有表格的整理訊息就整段出現）
        const text = new DOMParser().parseFromString(html, "text/html").body.textContent;
        bubble.textContent = "";
        for (const ch of text) { bubble.textContent += ch; scrollChat(); await sleep(35); }
      } else bubble.innerHTML = html;
    }
    scrollChat();
  }
  function userSay(text) {
    const row = document.createElement("div");
    row.className = "msg-row me"; row.innerHTML = `<div class="bubble">${esc(text)}</div>`;
    chatLog().append(row); scrollChat();
  }
  const BACK = Symbol("back");
  let chatCanBack = false; // 第一題沒有「返回上一題」
  const backBtn = () => (chatCanBack ? `<button type="button" class="qback">↩ ${esc(C.chat.back)}</button>` : "");
  const setInput = (html) => {
    $("#chat-input").innerHTML = html;
    const i = $("#chat-input input"); if (i) i.focus({ preventScroll: true });
    requestAnimationFrame(scrollChat); // 下面的按鈕變高後，對話還是要捲到最底
    const b = $("#chat-input .qback");
    if (b) b.addEventListener("click", () => { setInput(""); userSay(C.chat.back); setInput.resolve && setInput.resolve(BACK); });
  };
  // 文字輸入：回傳老師打的字
  function askText(ph, opts = {}) {
    return new Promise((resolve) => {
      setInput(`<form class="chat-text"><input ${opts.type ? `type="${opts.type}" inputmode="numeric" min="1" max="40"` : ""} placeholder="${esc(ph)}" ${opts.list ? `list="${opts.list}"` : ""} value="${esc(opts.value || "")}" maxlength="40" autocomplete="off" required>
        <button class="send" type="submit" aria-label="${esc(C.chat.send)}"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></form>
        ${keepChips(opts)}${backBtn()}`);
      setInput.resolve = resolve;
      const form = $("#chat-input form"), input = form.querySelector("input");
      const done = (v) => { v = String(v).trim(); if (!v) return; setInput(""); userSay(v); resolve(v); };
      form.addEventListener("submit", (e) => { e.preventDefault(); done(input.value); });
      $$("#chat-input .qchip").forEach((b) => b.addEventListener("click", () => done(b.dataset.v)));
    });
  }
  // 快速選項：沿用原本的答案（編輯資料）、或「沒有」之類的捷徑
  const keepChips = (opts) => {
    const list = [...(opts.keep != null && opts.keep !== "" ? [[C.chat.keep.replace("{v}", opts.keep), opts.keep]] : []), ...(opts.quick || []).map((q) => [q, q])];
    return list.length ? `<div class="chat-chips">${list.map(([t, v]) => `<button type="button" class="qchip" data-v="${esc(v)}">${esc(t)}</button>`).join("")}</div>` : "";
  };
  // 選一個
  function askPick(options, cls = "") {
    return new Promise((resolve) => {
      const opts = options.map((o) => (Array.isArray(o) ? o : [o, o])); // [顯示文字, 回傳值]
      setInput(`<div class="chat-chips ${cls}">${opts.map(([t, v]) => `<button type="button" class="qchip" data-v="${esc(v)}" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>${backBtn()}`);
      setInput.resolve = resolve;
      $$("#chat-input .qchip").forEach((b) => b.addEventListener("click", () => { setInput(""); userSay(b.dataset.t); resolve(b.dataset.v); }));
    });
  }
  // 有搜尋欄的選單（學校）：打字篩選，點一下選；清單裡找不到也可以直接送出打的字
  function askSearch(list, ph, keep) {
    return new Promise((resolve) => {
      setInput(`<div class="chat-text"><input placeholder="${esc(ph)}" autocomplete="off" maxlength="40">
        <button class="send" type="button" aria-label="${esc(C.chat.send)}"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></div>
        ${keepChips({ keep })}<div class="chat-list"></div>${backBtn()}`);
      setInput.resolve = resolve;
      const input = $("#chat-input input"), box = $("#chat-input .chat-list");
      const done = (v) => { v = String(v).trim(); if (!v) return; setInput(""); userSay(v); resolve(v); };
      const draw = () => {
        const q = input.value.trim();
        const hits = (q ? list.filter((n) => n.includes(q)) : list).slice(0, 60);
        box.innerHTML = hits.map((n) => `<button type="button" class="list-item" data-v="${esc(n)}">${esc(n)}</button>`).join("")
          || `<p class="chat-empty">${esc(C.chat.noSchool)}</p>`;
      };
      input.addEventListener("input", draw);
      box.addEventListener("click", (e) => { const b = e.target.closest(".list-item"); if (b) done(b.dataset.v); });
      $$("#chat-input .chat-chips .qchip").forEach((b) => b.addEventListener("click", () => done(b.dataset.v)));
      $("#chat-input .send").addEventListener("click", () => done(input.value));
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); done(input.value); } });
      draw();
    });
  }
  // 選很多個（按確定）
  function askMulti(options, preset = []) {
    return new Promise((resolve) => {
      setInput(`<div class="chat-chips">${options.map((o) => `<button type="button" class="qchip qtoggle ${preset.includes(o) ? "on" : ""}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>
        <p class="chat-warn" hidden>${esc(C.chat.needOne)}</p><button type="button" class="btn chat-ok">${esc(C.chat.ok)}</button>${backBtn()}`);
      setInput.resolve = resolve;
      $$("#chat-input .qtoggle").forEach((b) => b.addEventListener("click", () => b.classList.toggle("on")));
      $("#chat-input .chat-ok").addEventListener("click", () => {
        const v = $$("#chat-input .qtoggle.on").map((b) => b.dataset.v);
        if (!v.length) { $("#chat-input .chat-warn").hidden = false; return; }
        setInput(""); userSay(v.join("、")); resolve(v);
      });
    });
  }

  // 通用的一題一題問：steps 裡每題 run() 回傳答案或 BACK；confirm 題選「重新填」會從頭再問（不清對話）
  async function runSteps(steps, ans, T, backFirst = false) {
    const active = (i) => !steps[i].when || steps[i].when();
    let i = 0;
    while (i < steps.length && !active(i)) i++;
    while (i < steps.length) {
      // 前面還有「真的問過」的題目才顯示返回上一題（跳過的題目不算）
      let prev = i - 1; while (prev >= 0 && !active(prev)) prev--;
      chatCanBack = backFirst || prev >= 0;
      const v = await steps[i].run();
      if (v === BACK) {
        let j = i - 1; while (j >= 0 && !active(j)) j--;
        if (j < 0) { if (backFirst) return BACK; continue; }
        i = j; continue;
      }
      if (steps[i].key === "confirm") {
        if (v === "redo") {
          for (const k in ans) delete ans[k];
          if (steps.onRedo) steps.onRedo(); // 例如結帳：從方案卡選好的方案要留著
          i = 0; while (i < steps.length && !active(i)) i++;
          await botSay(esc(T.again)); continue;
        }
        break;
      }
      if (steps[i].set) steps[i].set(v); else ans[steps[i].key] = v;
      i++; while (i < steps.length && !active(i)) i++;
    }
    chatCanBack = false;
  }
  function openChat(slot) {
    const box = $("#pf-chat");
    $(slot).append(box); box.hidden = false;
    $(".chat-head b").textContent = C.chat.botName; $(".chat-head small").textContent = C.chat.botRole;
    chatToken++; chatCanBack = false; chatLog().innerHTML = ""; setInput("");
    return chatToken;
  }
  async function chatFail(e, retry) {
    if (e === CANCEL) return;
    chatCanBack = false;
    try { await botSay(`<span class="err">失敗：${esc(e.message)}</span>`); } catch (x) { return; }
    setInput(`<div class="chat-chips"><button type="button" class="qchip" id="chat-retry">${esc(C.chat.retry)}</button></div>`);
    $("#chat-retry").addEventListener("click", retry);
  }
  const sumRow = (k, v) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`;

  // 完善資料／編輯資料
  async function startChat() {
    if (profile) return startEditChat();
    openChat("#profile-chat-slot");
    const T = C.chat, old = null, ans = {};
    chatAns = ans;
    const oldType = old && old.contact ? (T.contactTypes.find((t) => old.contact.startsWith(t + "：")) || "其他") : "";
    const oldContact = old && old.contact ? old.contact.replace(/^[^：]+：/, "") : "";
    const steps = [
      { key: "name", run: async () => { await botSay(esc(T.askName)); return askText(T.namePh, { keep: old && old.name }); } },
      { key: "county", run: async () => { await botSay(esc(T.askCounty.replace("{name}", ans.name))); return askPick(C.counties, "county"); } },
      { key: "school", run: async () => {
          const list = (await loadSchools())[ans.county] || [];
          await botSay(esc(T.askSchool)); return askSearch(list, T.schoolPh, old && old.county === ans.county ? old.school : ""); } },
      { key: "roles", run: async () => { await botSay(esc(T.askRole)); return askMulti([T.roleHomeroom, T.roleSubject], old ? [old.homeroom ? T.roleHomeroom : "", old.subject ? T.roleSubject : ""] : []); },
        set: (v) => { ans.homeroom = v.includes(T.roleHomeroom); ans.subject = v.includes(T.roleSubject); } },
      { key: "grade", when: () => ans.homeroom, run: async () => { await botSay(esc(T.askGrade)); return askPick(C.grades, "grade"); } },
      { key: "classNo", when: () => ans.homeroom, run: async () => {
          await botSay(esc(T.askClassNo.replace("{grade}", ans.grade)));
          for (;;) { const v = await askText(T.classNoPh, { type: "number", keep: old && old.grade === ans.grade && old.classNo ? String(old.classNo) : "" }); if (v === BACK) return BACK; const n = parseInt(v, 10); if (n >= 1 && n <= 40) return n; } } },
      { key: "subjects", when: () => ans.subject, run: async () => { await botSay(esc(T.askSubjects)); return askMulti(C.subjects, (old && old.subjects) || []); } },
      { key: "contactType", run: async () => { await botSay(esc(T.askContactType)); return askPick(T.contactTypes); } },
      { key: "contact", run: async () => {
          const t = ans.contactType, label = t === "其他" ? "聯絡方式" : t;
          await botSay(esc(T.askContact.replace("{type}", label)));
          const v = await askText((T.contactPh || {})[t] || "聯絡方式", { keep: oldType === t ? oldContact : "" });
          return v === BACK ? BACK : (t === "其他" ? v : `${t}：${v}`); } },
      { key: "confirm", run: async () => {
          const M = C.me;
          await botSay(`${esc(T.summary)}<ul class="chat-sum">${sumRow(C.profile.name.replace(/（.*）/, ""), ans.name)}${sumRow(M.county, ans.county)}${sumRow(M.school, ans.school)}${ans.homeroom ? sumRow(T.roleHomeroom, `${ans.grade}${ans.classNo}班`) : ""}${ans.subject ? sumRow(T.roleSubject, ans.subjects.join("、")) : ""}${sumRow(M.contact, ans.contact)}</ul>`);
          return askPick([[T.save, "ok"], [T.redo, "redo"]]); } }
    ];
    try {
      await botSay(esc(T.hello));
      await runSteps(steps, ans, T);
      const data = {
        name: ans.name, county: ans.county, school: ans.school, contact: ans.contact,
        homeroom: ans.homeroom, subject: ans.subject,
        grade: ans.homeroom ? ans.grade : "", classNo: ans.homeroom ? ans.classNo : 0,
        subjects: ans.subject ? ans.subjects : [],
        email: user.email || "", updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      await db.doc(`users/${user.uid}`).set(data, { merge: true });
      profile = data;
      await botSay(esc(T.saved));
      renderHeaderAvatar();
      await sleep(700);
      const h = pendingHash || "#me"; pendingHash = "";
      location.hash = h;
    } catch (e) { chatFail(e, startChat); }
  }

  // 編輯資料：第一題直接問要改哪一項，改完問還要不要改別的，最後一次儲存
  async function startEditChat() {
    openChat("#profile-chat-slot");
    const T = C.chat, I = T.editItems, ans = { ...profile };
    let avatarChanged = false;
    const typeOf = (c) => (c ? (T.contactTypes.find((t) => c.startsWith(t + "：")) || "其他") : "");
    const sec = {
      name: [{ key: "name", run: async () => { await botSay(esc(T.editAskName)); return askText(T.namePh, { keep: ans.name }); } }],
      school: [
        { key: "county", run: async () => { await botSay(esc(T.editAskCounty)); return askPick(C.counties, "county"); } },
        { key: "school", run: async () => {
            const list = (await loadSchools())[ans.county] || [];
            await botSay(esc(T.askSchool)); return askSearch(list, T.schoolPh, profile.county === ans.county ? profile.school : ""); } }
      ],
      roles: [
        { key: "roles", run: async () => { await botSay(esc(T.askRole)); return askMulti([T.roleHomeroom, T.roleSubject], [ans.homeroom ? T.roleHomeroom : "", ans.subject ? T.roleSubject : ""]); },
          set: (v) => { ans.homeroom = v.includes(T.roleHomeroom); ans.subject = v.includes(T.roleSubject); } },
        // 新勾的身分才補問，原本就有的不用再問
        { key: "grade", when: () => ans.homeroom && !profile.homeroom, run: async () => { await botSay(esc(T.askGrade)); return askPick(C.grades, "grade"); } },
        { key: "classNo", when: () => ans.homeroom && !profile.homeroom, run: () => askClassNo() },
        { key: "subjects", when: () => ans.subject && !profile.subject, run: async () => { await botSay(esc(T.askSubjects)); return askMulti(C.subjects, ans.subjects || []); } }
      ],
      cls: [
        { key: "grade", run: async () => { await botSay(esc(T.askGrade)); return askPick(C.grades, "grade"); } },
        { key: "classNo", run: () => askClassNo() }
      ],
      subjects: [{ key: "subjects", run: async () => { await botSay(esc(T.askSubjects)); return askMulti(C.subjects, ans.subjects || []); } }],
      contact: [
        { key: "contactType", run: async () => { await botSay(esc(T.editAskContactType)); return askPick(T.contactTypes); } },
        { key: "contact", run: async () => {
            const t = ans.contactType, label = t === "其他" ? "聯絡方式" : t;
            await botSay(esc(T.askContact.replace("{type}", label)));
            const oldV = typeOf(profile.contact) === t ? profile.contact.replace(/^[^：]+：/, "") : "";
            const v = await askText((T.contactPh || {})[t] || "聯絡方式", { keep: oldV });
            return v === BACK ? BACK : (t === "其他" ? v : `${t}：${v}`); } }
      ],
      avatar: [{ key: "avatar", run: async () => {
          await botSay(esc(T.askAvatar));
          for (;;) {
            const v = await askPick([[T.avatarUpload, "up"], [T.avatarDefault, ""]]);
            if (v === BACK) return BACK;
            if (v === "") { avatarChanged = true; return ""; }
            const f = await pickAvatarFile();
            if (!f) { await botSay(esc(T.askAvatar)); continue; }
            try {
              const url = await shrinkImage(f);
              userSayHtml(`<img class="chat-avatar" src="${url}" alt="">`);
              avatarChanged = true; return url;
            } catch (e) { await botSay(esc(T.avatarBad)); }
          } } }]
    };
    async function askClassNo() {
      await botSay(esc(T.askClassNo.replace("{grade}", ans.grade)));
      for (;;) { const v = await askText(T.classNoPh, { type: "number" }); if (v === BACK) return BACK; const n = parseInt(v, 10); if (n >= 1 && n <= 40) return n; }
    }
    const items = () => Object.keys(I).filter((k) => (k !== "cls" || ans.homeroom) && (k !== "subjects" || ans.subject));
    try {
      let first = true;
      for (;;) {
        chatCanBack = false;
        await botSay(esc(first ? T.askEdit : T.askEditMore));
        const opts = items().map((k) => [I[k], k]);
        const k = await askPick(first ? opts : [[T.editDone, "done"], ...opts]);
        if (k === "done") break;
        const r = await runSteps(sec[k], ans, T, true);
        if (r === BACK) continue; // 按返回上一題 → 回到「要改哪一項」
        first = false;
      }
      const data = {
        name: ans.name || "", county: ans.county || "", school: ans.school || "", contact: ans.contact || "",
        homeroom: !!ans.homeroom, subject: !!ans.subject,
        grade: ans.homeroom ? ans.grade || "" : "", classNo: ans.homeroom ? ans.classNo || 0 : 0,
        subjects: ans.subject ? ans.subjects || [] : [],
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      if (avatarChanged) data.avatar = ans.avatar || "";
      await db.doc(`users/${user.uid}`).set(data, { merge: true });
      profile = { ...profile, ...data };
      await botSay(esc(T.editSaved));
      renderHeaderAvatar();
      await sleep(700);
      const h = pendingHash || "#me"; pendingHash = "";
      location.hash = h;
    } catch (e) { chatFail(e, startEditChat); }
  }
  function userSayHtml(html) {
    const row = document.createElement("div");
    row.className = "msg-row me"; row.innerHTML = `<div class="bubble">${html}</div>`;
    chatLog().append(row); scrollChat();
  }

  // 前往結帳（申請方案）：試用不走這裡了（按鈕直接開通）；有試用優惠就自動打折
  async function startApplyChat(params) {
    openChat("#apply-chat-slot");
    const T = C.chat, P = C.plans, p = profile || {}, ans = {};
    try {
      if (!p.homeroom) {
        await botSay(esc(T.applyNeedHomeroom));
        setInput(`<div class="chat-chips"><a class="qchip" href="#profile">${esc(C.profile.goProfile)}</a></div>`);
        return;
      }
      const offer = offerOn();
      const planOf = (id) => P.list.find((x) => x.id === id) || P.list[1];
      const want = params.get("plan"), wantOk = P.list.some((x) => x.id === want);
      const wantBill = wantOk && ["month", "year"].includes(params.get("billing"));
      const billOf = (x) => (x.year != null ? ans.billing || "month" : "month");
      const listOf = (x, bill) => (bill === "year" ? x.year : x.month);
      const priceOf = (x, bill) => (offer ? offerPrice(listOf(x, bill), bill) : listOf(x, bill));
      // 例如「年繳 NT$4,319（原價 5,399）」
      const priceText = (x, bill) => `${bill === "year" ? "年繳" : "月繳"} NT$${priceOf(x, bill).toLocaleString("zh-TW")}${offer ? `（原價 ${listOf(x, bill).toLocaleString("zh-TW")}）` : ""}`;
      // 試用後購買、續約：沿用原本的班級代碼，班級資料接著用；新班級才由系統隨機產生（老師申請時看不到，開通後才顯示）
      const base = mine.apps.find((a) => a.status === "approved");
      const classId = base ? base.classId : newClassId();
      const presetPlan = () => { ans.classId = classId; if (wantOk) { ans.plan = want; if (wantBill) ans.billing = params.get("billing"); } };
      presetPlan();
      const steps = [
        // 從方案卡按「前往結帳」進來：第一題確認方案，可以確定繼續，也可以回方案頁重選
        { key: "planOk", when: () => wantOk, run: async () => {
            const x = planOf(want), bill = wantBill && params.get("billing") === "year" && x.year != null ? "year" : "month";
            await botSay(esc(T.askPlanConfirm.replace("{plan}", `${x.name}（${priceText(x, bill)}）`)));
            const v = await askPick([[T.planOk, "ok"], [T.planChange, "change"]]);
            if (v === "change") { location.hash = "#plans"; throw CANCEL; }
            return v; } },
        // 沒帶方案（直接打 #apply 進來）才問
        { key: "plan", when: () => !wantOk, run: async () => {
            await botSay(esc(T.askPlan));
            return askPick(P.list.map((x) => [`${x.name}（NT$${priceOf(x, "month")}／月）`, x.id])); } },
        { key: "billing", when: () => planOf(ans.plan).year != null && !wantBill, run: async () => {
            const x = planOf(ans.plan);
            await botSay(esc(T.askBilling));
            return askPick([[priceText(x, "month"), "month"], [priceText(x, "year"), "year"]]); } },
        { key: "note", run: async () => { await botSay(esc(T.askNote)); const v = await askText(T.notePh, { quick: [T.noNote] }); return v === T.noNote ? "" : v; } },
        { key: "agree", run: async () => {
            await botSay(`${esc(T.askAgree)}<br><a href="#terms" target="_blank" class="chat-link">${esc(C.terms.title)}</a>`);
            return askPick([[T.agree, "yes"]]); } },
        { key: "confirm", run: async () => {
            const x = planOf(ans.plan), bill = billOf(x);
            await botSay(`${esc(T.applySummary)}<ul class="chat-sum">${sumRow("學校", p.school)}${sumRow("班級", `${p.grade}${p.classNo}班`)}${sumRow("方案", x.name)}${sumRow("價格", priceText(x, bill))}${ans.note ? sumRow("備註", ans.note) : ""}</ul>`);
            return askPick([[T.submit, "ok"], [T.redo, "redo"]]); } }
      ];
      steps.onRedo = presetPlan;
      await botSay(esc(T.helloApply.replace("{name}", p.name || "")));
      if (offer) await botSay(esc(T.offerOn));
      await runSteps(steps, ans, T);
      const x = planOf(ans.plan), bill = billOf(x);
      await db.collection("applications").add({
        uid: user.uid, email: user.email || "",
        school: p.school || "", className: `${p.grade}${p.classNo}班`, classId: ans.classId,
        teacher: p.name || "", contact: p.contact || "",
        plan: ans.plan, billing: bill, trial: false, note: ans.note || "",
        offer, price: priceOf(x, bill), listPrice: listOf(x, bill),
        status: "pending", createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      try { await loadMine(); } catch (e) { hasClass = true; }
      $("#nav-my").hidden = false; renderTrialUI();
      await botSay(esc(T.applyDone));
      await sleep(900);
      location.hash = "#my";
    } catch (e) { chatFail(e, () => startApplyChat(params)); }
  }



  function renderProfile() {
    // 第一次填和編輯資料都用小幫手聊天
    $("#profile-form").hidden = true;
    $('[data-page="profile"]').classList.add("chatting");
    startChat(); return;
    const f = $("#profile-form"), p = profile || {}, P = C.profile;
    $("#pf-county").innerHTML = `<option value="">${esc(P.pickCounty)}</option>` + C.counties.map((c) => `<option>${esc(c)}</option>`).join("");
    $("#pf-grade").innerHTML = C.grades.map((g) => `<option>${esc(g)}</option>`).join("");
    $("#pf-subjects").innerHTML = C.subjects.map((x) => `<label class="chip"><input type="checkbox" value="${esc(x)}" ${(p.subjects || []).includes(x) ? "checked" : ""}><span>${esc(x)}</span></label>`).join("");
    f.name.value = p.name || (user && user.displayName) || "";
    f.county.value = p.county || "";
    f.school.value = p.school || "";
    f.contact.value = p.contact || "";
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
  }
  $("#pf-homeroom").addEventListener("change", syncRoleBoxes);
  $("#pf-subject").addEventListener("change", syncRoleBoxes);
  $("#pf-county").addEventListener("change", () => { $("#pf-school").value = ""; fillSchools(); });
  $("#profile-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, P = C.profile, msg = $("#profile-msg");
    const subjects = $$("#pf-subjects input:checked").map((x) => x.value);
    const data = {
      name: f.name.value.trim(), county: f.county.value, school: f.school.value.trim(), contact: f.contact.value.trim(),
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
      profile = data;
      toast(P.saved);
      renderHeaderAvatar();
      const h = pendingHash || "#me"; pendingHash = "";
      location.hash = h;
    } catch (e) { msg.textContent = "儲存失敗：" + e.message; }
  });

  // ---------- 申請 ----------
  function openApply(params) {
    $("#apply-form").hidden = true;
    startApplyChat(params);
    return;
    const f = $("#apply-form"), p = profile || {};
    $("#apply-msg").textContent = "";
    $("#apply-msg").className = "msg";
    // 只有班導能申請；資料從完善資料帶進來
    if (!p.homeroom) { $("#apply-msg").innerHTML = `${esc(C.profile.needHomeroom)}　<a href="#profile">${esc(C.profile.goProfile)}</a>`; }
    if (!f.school.value) f.school.value = p.school || "";
    if (!f.className.value && p.grade) f.className.value = `${p.grade}${p.classNo || ""}班`;
    if (!f.teacher.value) f.teacher.value = p.name || "";
    if (!f.contact.value) f.contact.value = p.contact || "";
    if (params.get("plan")) f.plan.value = params.get("plan");
    if (params.get("billing")) f.billing.value = params.get("billing");
    if (params.get("trial")) f.trial.checked = true;
  }
  $("#apply-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, msg = $("#apply-msg");
    msg.className = "msg";
    if (!user) { msg.textContent = C.apply.needLogin; openLogin(); return; }
    if (!profile || !profile.homeroom) { msg.innerHTML = `${esc(C.profile.needHomeroom)}　<a href="#profile">${esc(C.profile.goProfile)}</a>`; return; }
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
      hasClass = true; $("#nav-my").hidden = false;
      location.hash = "#my";
    } catch (e) { msg.textContent = "送出失敗：" + e.message; }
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
        const expText = exp ? `${fmtDate(exp)}（${days < 0 ? M.expired : M.daysLeft.replace("{n}", days)}）` : "-";
        const approved = a.status === "approved";
        const isTrial = approved && a.trialActive;
        const offer = info && info.offer && info.app.classId === a.classId && !buying;
        const planName = (x) => `${(x.plan || "").toUpperCase()} ${x.billing === "year" ? "年繳" : "月繳"}`;
        return `<div class="card class-card">
          <div class="row"><h3 style="margin:0">${esc(a.school)} ${esc(a.className)}</h3><span class="status ${esc(a.status)}">${esc(M.status[a.status] || a.status)}</span></div>
          <div class="kv">
            ${approved ? `<div><b>${esc(M.classId)}</b><span>${esc(a.classId)}</span></div>` : ""}
            ${approved ? `<div><b>${esc(M.joinKey)}</b><span>${esc(a.joinKey || "-")}</span></div>` : ""}
            <div><b>${esc(M.plan)}</b><span>${isTrial ? `${esc(M.trialNow)}${a.afterPlan ? `<small class="after">${esc(M.after.replace("{plan}", a.afterPlan.toUpperCase()))}</small>` : ""}` : esc((a.plan || "").toUpperCase())}</span></div>
            ${approved ? `<div><b>${esc(M.expires)}</b><span style="font-size:17px">${esc(expText)}</span></div>` : ""}
          </div>
          ${buying ? `<p class="offer-line">${esc(M.buying.replace("{plan}", planName(buying)))}</p>` : ""}
          ${offer ? `<p class="offer-line">${esc(info.trialing ? C.plans.trialOffer : C.plans.offerLeft.replace("{t}", fmtLeft(info.end - Date.now())))}</p>` : ""}
          ${approved ? `<p class="muted" style="margin:0">${esc(M.howto)}</p>
          <div class="row">
            <a class="btn" href="#manage?c=${encodeURIComponent(a.classId)}">${esc(M.manage)}</a>
            <a class="btn btn-outline" href="${esc(window.CLASS_APP_DOWNLOAD_URL)}">${esc(M.download)}</a>
            ${buying ? "" : `<a class="btn ${offer ? "" : "btn-ghost"}" href="#plans">${esc(offer ? M.buyOffer : M.renew)}</a>`}
          </div>` : a.status === "rejected" ? `<div class="row"><a class="btn btn-outline" href="#plans">${esc(M.reapply)}</a></div>` : ""}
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
    const col = { apps: "applications", classes: "plans", teachers: "users" }[tab];
    const snap = await db.collection(col).get();
    adminData[tab] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (tab === "apps") updateBadge();
    return adminData[tab];
  }
  function updateBadge() {
    const n = (adminData.apps || []).filter((a) => a.status === "pending").length, b = $("#admin-badge");
    b.textContent = n; b.hidden = !n;
  }

  // ---------- 小幫手設定（settings/chatbot）：名稱、回覆方式、等待時長、提示文字 ----------
  const BOT_DEFAULT = JSON.parse(JSON.stringify(C.chat));
  const BOT_KEYS = ["botName", "botRole", "mode", "delay", ...C.admin.botTexts.map(([k]) => k)];
  function applyBot(data) { BOT_KEYS.forEach((k) => { C.chat[k] = data && data[k] !== undefined && data[k] !== "" ? data[k] : BOT_DEFAULT[k]; }); }
  async function loadBotSettings() {
    try { const d = await db.doc("settings/chatbot").get(); if (d.exists) applyBot(d.data()); } catch (e) { /* 讀不到就用預設 */ }
  }
  function drawBotSettings() {
    const A = C.admin.bot, c = C.chat;
    $("#admin-list").innerHTML = `<form class="form bot-form" id="bot-form">
      <h3>${esc(A.basic)}</h3>
      <div class="two">
        <label>${esc(A.name)}<input name="botName" maxlength="12" value="${esc(c.botName)}"></label>
        <label>${esc(A.role)}<input name="botRole" maxlength="20" value="${esc(c.botRole)}"></label>
      </div>
      <label>${esc(A.mode)}<select name="mode">${A.modes.map(([v, t]) => `<option value="${v}" ${c.mode === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
      <label>${esc(A.delay)}：<b id="bot-delay-v">${(c.delay / 1000).toFixed(1)}</b> ${esc(A.seconds)}<input type="range" name="delay" min="0" max="3000" step="100" value="${Number(c.delay) || 0}"></label>
      <h3>${esc(A.texts)}</h3>
      <p class="muted small">${esc(A.hint)}</p>
      ${C.admin.botTexts.map(([k, label]) => `<label>${esc(label)}<textarea name="${k}" rows="2" maxlength="200">${esc(c[k])}</textarea></label>`).join("")}
      <div class="row bot-actions">
        <button class="btn" type="submit">${esc(A.save)}</button>
        <button class="btn btn-outline" type="button" id="bot-reset">${esc(A.reset)}</button>
      </div>
    </form>`;
    $("#admin-count").textContent = ""; $("#admin-empty").hidden = true;
    const f = $("#bot-form");
    f.delay.addEventListener("input", () => { $("#bot-delay-v").textContent = (f.delay.value / 1000).toFixed(1); });
    $("#bot-reset").addEventListener("click", () => { applyBot(null); drawBotSettings(); indicator(C.admin.bot.reset + "（還沒儲存）", ""); });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = {};
      BOT_KEYS.forEach((k) => { if (f[k]) data[k] = k === "delay" ? Number(f[k].value) : f[k].value.trim(); });
      try {
        await db.doc("settings/chatbot").set(data);
        applyBot(data); indicator(C.admin.saved, "success");
      } catch (err) { indicator(C.admin.failed + err.message, "error"); }
    });
  }

  async function renderAdmin() {
    const A = C.admin;
    if (!user) return;
    $("#admin-guard").innerHTML = isAdmin ? "" : `<div class="card center-card"><p>${esc(A.notAdmin)}</p><p class="muted">${esc(A.uidHint)}</p><p class="uid">${esc(user.uid)}</p></div>`;
    $("#admin-body").hidden = !isAdmin;
    if (!isAdmin) return;
    $$("[data-admin-tab]").forEach((b) => b.classList.toggle("active", b.dataset.adminTab === adminTab));
    $(".admin-toolbar").hidden = adminTab === "bot";
    if (adminTab === "bot") { drawBotSettings(); return; }
    $("#admin-search").placeholder = A.search[adminTab];
    const f = $("#admin-filter"), keep = f.dataset.tab === adminTab ? f.value : null;
    f.innerHTML = A.filters[adminTab].map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("");
    f.dataset.tab = adminTab; if (keep) f.value = keep;
    $("#admin-list").innerHTML = `<p class="muted">${esc(A.loading)}</p>`;
    try {
      await loadAdmin(adminTab);
      if (!adminData.apps) loadAdmin("apps").catch(() => {}); // 申請分頁的數字徽章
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
            代碼 <b>${esc(a.classId)}</b>｜${a.selfTrial ? `${esc(A.selfTrial)} VIP 14 天` : `${esc((a.afterPlan || a.plan || "").toUpperCase())} ${a.billing === "year" ? "年繳" : "月繳"}${a.trial ? `｜${esc(A.trial)} VIP` : ""}`}｜${esc(fmtDate(toDate(a.createdAt)))}
            ${a.price != null ? `<br>${a.offer ? `${esc(A.offerPrice)} ${money(a.price)}（原價 ${money(a.listPrice)}）` : money(a.price)}` : ""}
            ${a.note ? `<br>備註：${esc(a.note)}` : ""}</div>
          <div class="edit">
            <label>${esc(C.apply.plan)}<select name="plan">${["go", "pro", "vip"].map((p) => `<option value="${p}" ${(a.status === "pending" && a.trial ? "vip" : a.plan) === p ? "selected" : ""}>${p.toUpperCase()}</option>`).join("")}</select></label>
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
          <span class="tenant-head"><strong>${esc(c.id)}</strong><span class="plan-chip ${esc(c.plan)}">${esc((c.plan || "").toUpperCase())}${c.trialActive ? " 試用" : ""}</span></span>
          <span class="tenant-sub">${esc(c.school || "")} ${esc(c.className || "")}</span>
          <span class="tenant-info"><span>${esc(fmtDate(toDate(c.expiresAt)))}</span><b>${esc(left)}</b></span></button>`;
      }).join("") + `</div>`;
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
    const btn = e.target.closest("[data-act]"); if (btn) return adminAction(btn);
    const card = e.target.closest("[data-class]"); if (card) openClassModal(card.dataset.class);
  });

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
        // 試用：先開 VIP 14 天，記下之後要改成的方案（老師申請時選的）；付錢後管理員在班級視窗按「轉正式」
        const afterPlan = app.afterPlan || app.plan, afterBilling = app.billing || "month";
        const trialActive = app.status === "pending" ? !!app.trial && plan === "vip" : !!app.trialActive && plan === "vip";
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
    f.plan.value = c.plan || "pro";
    f.exp.value = isoDate(toDate(c.expiresAt) || new Date());
    f.key.value = ""; $("#class-msg").textContent = "";
    // 試用中：顯示之後的方案，「轉正式」一鍵改成老師選的方案＋繳費期間
    const tb = $("#class-trial");
    tb.hidden = !c.trialActive;
    $("#class-trial-convert").hidden = !c.afterPlan; // 自助試用沒有事先選方案，等老師送購買申請再開通
    if (c.trialActive) $("#class-trial-text").textContent = c.afterPlan ? `VIP 試用中，之後是 ${c.afterPlan.toUpperCase()}（${c.afterBilling === "year" ? "年繳" : "月繳"}）` : "VIP 試用中（老師還沒買方案）";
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
    f.plan.value = c.afterPlan || "pro";
    const d = new Date(); d.setDate(d.getDate() + (c.afterBilling === "year" ? 365 : 31));
    f.exp.value = isoDate(d);
  });
  $("#class-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, c = classEditing; if (!c) return;
    try {
      const ts = firebase.firestore.Timestamp.fromDate(new Date(f.exp.value + "T23:59:59"));
      // 改了方案或到期日 → 試用結束（轉正式）；只改加入碼就還是試用
      const trialActive = !!c.trialActive && f.plan.value === "vip" && isoDate(toDate(c.expiresAt) || new Date()) === f.exp.value;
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
  heroSync();
  layoutCarousel();
  renderPlans();
  route();
  initFirebase().catch((e) => toast("Firebase 載入失敗：" + e.message));
})();
