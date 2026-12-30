// 班級資料下載（v1.0.3）：方案到期後 7 天內，班導可以從「我的班級」把雲端資料存到手機或電腦
//  - 閱讀檔（.html）：手機、電腦都能直接打開，也能列印
//  - 備份檔（.json）：續約後，從班級管理「設定 → 匯入備份」匯回來
// 只挑下面列出的欄位；加入碼、PIN 碼、Chrome 帳號設定都不會放進檔案
window.ClassExport = (() => {
  const T = window.CONTENT.export, DAYS = 7, DAY = 86400000;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []), two = (n) => String(n).padStart(2, "0");
  const FIELDS = ["seats", "scheduleEntries", "timePeriods", "diaryEntries", "autoNotices", "attendanceRecords", "studentRecords", "reminders", "materialFolders"];

  /** 到期後還能下載嗎：還沒到期或超過 7 天回傳 null；startAt 是自動刪除的開啟時間，更早到期的班級從那天重新算 7 天 */
  function windowOf(exp, startAt) {
    if (!exp) return null; const end = new Date(Math.max(exp.getTime(), startAt ? startAt.getTime() : 0) + DAYS * DAY), now = Date.now();
    return exp.getTime() < now && now < end.getTime() ? { end, left: Math.max(1, Math.ceil((end - now) / DAY)) } : null;
  }
  // 按月拆開的紀錄照 pos 排回原本順序；沒有月份文件就用舊欄位
  function listOf(field, shards, priv, pub) {
    const parts = [];
    shards.filter((d) => d.field === field).forEach((d) => arr(d.items).forEach((it, i) => parts.push([d.pos && typeof d.pos[i] === "number" ? d.pos[i] : 1e9, it])));
    if (parts.length) return parts.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return arr(Array.isArray(priv[field]) ? priv[field] : pub[field]);
  }
  async function load(db, app) {
    const ref = db.collection("classes").doc(app.classId), all = async (n) => (await ref.collection(n).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
    const [pubS, privS, voteS, shards, subs, ratings, chat] = await Promise.all([ref.get(), ref.collection("private").doc("state").get(), ref.collection("votes").doc("presets").get(), all("records"), all("submissions"), all("ratings"), all("chat")]);
    const pub = (pubS.exists && pubS.data()) || {}, priv = (privS.exists && privS.data()) || {}, out = { version: 1, school: app.school || "", className: app.className || "", classId: app.classId, exportedAt: new Date().toISOString() };
    FIELDS.forEach((f) => { out[f] = listOf(f, shards, priv, pub); });
    const seen = new Set(out.studentRecords.map((r) => r.id)); // 大屏剛送出、還沒整理進紀錄的也要帶走
    subs.forEach((r) => { if (!seen.has(r.id)) out.studentRecords.push(Object.fromEntries(["id", "studentNumber", "studentName", "date", "time", "type", "note"].map((k) => [k, r[k] || ""]))); });
    out.ratings = ratings.sort((a, b) => (a.at || 0) - (b.at || 0)); out.votes = arr(voteS.exists ? (voteS.data() || {}).items : []);
    out.chat = chat.sort((a, b) => (a.at || 0) - (b.at || 0)).map((m) => ({ from: m.from || "", text: m.text || "", at: m.at || 0 }));
    return out;
  }
  function html(d) {
    const H = T.doc, name = Object.fromEntries(d.seats.map((s) => [s.number, s.name])), num = (s) => parseInt(s, 10) || 9999;
    const table = (title, heads, rows) => `<section><h2>${esc(title)}<small>${rows.length}</small></h2>${rows.length ? `<div class="w"><table><thead><tr>${heads.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td${String(c == null ? "" : c).length > 12 ? ' class="l"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p>${esc(H.none)}</p>`}</section>`;
    const when = (n) => { const t = new Date(n); return isNaN(t) || !n ? "" : `${t.getFullYear()}/${two(t.getMonth() + 1)}/${two(t.getDate())} ${two(t.getHours())}:${two(t.getMinutes())}`; };
    const newest = (a, b) => `${b.date || ""}${b.time || ""}`.localeCompare(`${a.date || ""}${a.time || ""}`), students = d.seats.filter((s) => s.name).sort((a, b) => num(a.number) - num(b.number));
    const lessons = [...new Set(d.scheduleEntries.map((e) => Number(e.lesson) || 0))].sort((a, b) => a - b), days = [...new Set(d.scheduleEntries.map((e) => Number(e.weekday) || 0).concat([0, 1, 2, 3, 4]))].sort();
    const cell = (w, l) => { const e = d.scheduleEntries.find((x) => (Number(x.weekday) || 0) === w && (Number(x.lesson) || 0) === l); return e ? [e.subject, e.teacher].filter(Boolean).join("　") : ""; };
    return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.school)} ${esc(d.className)} ${esc(H.title)}</title><style>
body{margin:0;background:#e3f6f5;color:#272343;font:16px/1.6 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif}main{max-width:980px;margin:auto;padding:28px 16px 60px}h1{margin:0;font-size:32px}h1+p{margin:4px 0 24px}section{margin:0 0 18px;padding:20px;border-radius:22px;background:#fff}h2{margin:0 0 10px;font-size:22px}h2 small{margin-left:10px;font-size:15px;font-weight:400;color:#6f6c89}section>p{margin:0;color:#6f6c89}.w{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{padding:8px 10px;border-bottom:1px solid #dfe9ea;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{white-space:nowrap;font-size:14px;color:#6f6c89}td{white-space:nowrap}td.l{white-space:normal;min-width:15em}
@media print{body{background:#fff}main{max-width:none;padding:0}section{padding:0;border-radius:0}tr{break-inside:avoid}}</style></head><body><main><h1>${esc(d.school)} ${esc(d.className)}</h1><p>${esc(H.at)} ${esc(when(d.exportedAt))}</p>
${table(H.roster, H.rosterCols, students.map((s) => [s.number, s.name, s.gender, s.label, s.slot >= 0 ? H.seat.replace("{r}", Number(s.row) + 1).replace("{s}", Number(s.slot) + 1) : "", s.note]))}
${table(H.schedule, [H.lesson, ...days.map((w) => H.week[w] || "")], lessons.map((l) => [H.lessonNo.replace("{n}", l + 1), ...days.map((w) => cell(w, l))]))}
${table(H.diary, H.diaryCols, [...d.diaryEntries].sort(newest).map((x) => [x.date, x.tag, x.content]))}
${table(H.attendance, H.attendanceCols, [...d.attendanceRecords].sort(newest).map((x) => { const n = x.studentNumber || x.number || ""; return [x.date, n, x.studentName || x.name || name[n] || "", x.time, x.status || (x.late ? H.late : "")]; }))}
${table(H.records, H.recordsCols, [...d.studentRecords].sort(newest).map((x) => [x.date, x.time, x.studentNumber, x.studentName || name[x.studentNumber] || "", x.type, x.note]))}
${table(H.ratings, H.ratingsCols, [...d.ratings].sort((a, b) => newest(a, b) || (a.lesson || 0) - (b.lesson || 0)).map((x) => [x.date, H.lessonNo.replace("{n}", (Number(x.lesson) || 0) + 1), x.subject, typeof x.score === "number" ? x.score : `${x.stars || 0} ${H.star}`]))}
${table(H.votes, H.votesCols, d.votes.flatMap((v) => arr(v.questions).map((q) => [v.title, q.topic, (Array.isArray(q.options) ? q.options : []).join("、")])))}
${table(H.chat, H.chatCols, d.chat.map((m) => [when(m.at), m.from === "teacher" ? H.teacher : H.screen, m.text]))}
</main></body></html>`;
  }
  async function run(db, app, kind) {
    const d = await load(db, app), t = new Date(), base = `${d.school}${d.className}_${kind === "html" ? T.fileRead : T.fileBackup}_${t.getFullYear()}${two(t.getMonth() + 1)}${two(t.getDate())}`.replace(/[\\/:*?"<>|\s]/g, "");
    const blob = kind === "html" ? new Blob([html(d)], { type: "text/html;charset=utf-8" }) : new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
    const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = `${base}.${kind}`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return { windowOf, run };
})();
