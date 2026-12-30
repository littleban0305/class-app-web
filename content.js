// 網站上所有文字都在這裡（跟 ShareACC 一樣：改文案只改這個檔）
window.CONTENT = {
  version: "v1.0.5",
  brand: "班級軟體",
  nav: { home: "首頁", plans: "方案", my: "我的班級", admin: "管理", terms: "服務條款", login: "登入 / 註冊", logout: "登出" },
  home: {
    titleA: "把班級事務",
    titleB: "放上教室大屏",
    lead: "座位表、簽到、投票和聯絡簿，都在同一個畫面。",
    prev: "上一個動畫", next: "下一個動畫",
    perksTitle: "主要功能",
    perksBtn: "查看方案",
    perks: ["座位表、選號、投票、聯絡簿", "大屏簽到，自動標記遲到", "雲端儲存，換電腦也能用", "手機和電腦都能管理", "教師評分與即時通知", "軟體自動更新", "新班級免費試用 VIP 14 天"],
    cta: "查看方案",
    cta2: "免費試用",
    manage: "管理班級", me: "個人頁面", // 已經有方案時首頁兩個按鈕
    phoneTitle: "傳到大屏", phoneMsg: "請第 5 組到辦公室搬作業", phoneSend: "傳送",
    // 首頁往下滑的故事，順序和 story.js 的動畫一樣
    story: [
      ["座位表", "依照教室的實際座位排列，換座位時拖曳就能調整。"],
      ["選號", "可以抽一人或多人，抽到的座位會亮起。"],
      ["簽到", "學生到校後在大屏點自己的名字，逾時會記為遲到。"],
      ["投票", "先在網站設定題目，投完直接顯示票數。"],
      ["聯絡簿", "老師在網站輸入，學生看著大屏抄寫。"],
      ["教師評分", "下課時由任課老師評分，班導可以查看各科紀錄。"],
      ["自訂外觀", "內建五種風格，也可以換上自己的背景圖。"],
      ["用手機管理", "在辦公室也能用手機傳通知到大屏。"]
    ]
  },
  plans: {
    title: "選擇方案",
    lead: "所有方案都有 PIN 碼和安全功能。新班級可以免費試用 VIP 14 天。",
    month: "月繳", year: "年繳",
    perMonth: "／月", perYear: "／年", noYear: "沒有年繳",
    choose: "前往結帳",
    // 試用優惠：試用開始到試用結束後 7 天內購買，第一期年繳 8 折、月繳 9 折
    offer: { year: 0.8, month: 0.9, days: 7 },
    offerTag: "試用優惠",
    // 方案頁最上面的「免費試用」卡片
    trialCard: {
      name: "免費試用", price: "NT$0", per: "／14 天",
      points: ["可使用 VIP 全部功能", "不需綁定信用卡", "每個帳號限用一次"],
      btn: "免費試用",
      nowTag: "試用中", left: "剩 {n} 天", manage: "管理班級",
      endedName: "試用結束", seeOffer: "看年繳優惠"
    },
    trialOffer: "現在購買享優惠：年繳 8 折、月繳 9 折",
    offerLeft: "試用已結束，優惠剩餘 {t}", offerDesc: "年繳 8 折、月繳 9 折（第一期）",
    list: [
      { id: "go", name: "Go", month: 199, year: null, tag: "",
        points: ["座位表、選號、投票", "聯絡簿、課表、簽到", "大屏通知", "PIN 碼和安全功能"] },
      { id: "pro", name: "Pro", month: 399, year: 4299, tag: "最多人選",
        points: ["Go 的全部功能", "雲端儲存、網頁管理", "教師詢問、教師評分", "即時通知", "自動開啟電子書和 Chrome"] },
      { id: "vip", name: "VIP", month: 499, year: 5399, tag: "",
        points: ["Pro 的全部功能", "解鎖所有功能", "自訂軟體名稱和圖示"] }
    ]
  },
  apply: {
    title: "確認方案", lead: "送出後由我們審核，通過後可在「我的班級」查看班級代碼和加入碼。",
    qPlan: "要使用哪個方案？", qBill: "要怎麼繳費？", qNote: "有需要備註的事項嗎？", qSum: "確認申請內容",
    plan: "方案", billing: "繳費方式", note: "備註（選填）", agree: "我已閱讀並同意",
    summary: "申請內容", school: "學校", className: "班級", teacher: "老師", contact: "聯絡方式",
    month: "月繳", year: "年繳", was: "原價 {p}", submit: "送出申請", sending: "送出中…",
    sent: "申請已送出", fail: "送出失敗：{e}"
  },
  // 一題一題往下滑的頁面（訂購、填寫資料）
  // 回報表單：show 改成 false 就會整個藏起來
  report: {
    show: true,
    title: "回報問題",
    qKind: "想回報什麼？", qText: "發生了什麼事？", qReply: "要怎麼回覆你？",
    kinds: [["bug", "功能有問題", "畫面異常、按鈕沒反應"], ["idea", "功能建議", "想增加或調整的功能"], ["account", "帳號和方案", "登入、申請、付款"], ["other", "其他", "其他問題或意見"]],
    text: "內容", hint: { bug: "例如：在我的班級按「產生加入碼」，畫面沒有反應", idea: "例如：希望座位表可以列印", account: "例如：申請送出後沒有看到班級代碼", other: "" },
    reply: "Email 或 LINE ID", note: "會一起附上網站版本和瀏覽器資訊，方便找出原因。",
    submit: "送出", sending: "送出中…", sent: "已收到回報", fail: "送出失敗：{e}"
  },
  // 申請刪除帳號和資料（#delete）：管理員核准後，由每天 00:00 的清理程式刪除
  remove: {
    title: "申請刪除資料", back: "← 個人頁面", qWhat: "想刪除什麼？", qSure: "送出前，請先確認",
    account: "帳號和全部資料", accountDesc: "包含所有班級、個人資料和申請紀錄", classDesc: "只刪除這個班級，保留帳號",
    listClass: ["名單、座位、課表和聯絡簿", "簽到、登記、評分、投票和詢問", "方案會同時結束，剩餘天數不保留"],
    listAccount: ["上面列出的所有班級資料和方案", "稱呼、學校、聯絡方式等個人資料", "方案申請和問題回報紀錄"],
    willClass: "會刪除「{c}」的：", willAccount: "會刪除：", noClass: "你的帳號和登入資料", screen: "教室大屏電腦裡的資料要另外清除。",
    save: "先下載資料", saveDesc: "刪除後無法復原，也無法再下載。", agree: "我了解刪除後無法復原", needAgree: "請先勾選「我了解刪除後無法復原」",
    submit: "送出申請", sending: "送出中…", sent: "已收到申請", fail: "送出失敗：{e}",
    me: "刪除帳號和資料", meDesc: "可以只刪除一個班級，或刪除帳號和全部資料。送出後 7 個工作日內處理。", start: "申請刪除", again: "再次申請",
    what: "申請刪除：{x}", undo: "撤回申請", undoAsk: "確定要撤回刪除申請嗎？", undone: "已撤回申請", oldClass: "班級 {id}",
    state: { new: "{d} 送出，處理前可以撤回。", approved: "申請已核准，資料會在下一個 00:00 刪除。", failed: "處理中，完成後會更新狀態。", cleared: "資料已刪除，正在移除登入帳號。", done: "資料已經刪除。", rejected: "這次申請沒有核准，資料都還在。有問題可以回報。" }
  },
  flow: { next: "下一題", prev: "上一題", count: "第 {n} 題，共 {t} 題", need: "請先填「{x}」", bad: "「{x}」的格式不正確", agree: "請先閱讀並勾選同意服務條款", edit: "修改", pick: "請先選一個" },
  me: {
    title: "個人頁面", edit: "編輯資料", back: "← 個人頁面", editTitle: "編輯資料",
    basic: "基本資料", county: "縣市", school: "學校", contact: "聯絡方式",
    homeroomTitle: "我帶的班級", grade: "班級", plan: "方案", viewClass: "查看班級",
    subjectTitle: "任教科目", changeAvatar: "換頭像", avatarSet: "頭像已更新", avatarBad: "無法讀取這張照片，請換一張。", resetAvatar: "用預設頭像",
    roleHomeroom: "班導", roleSubject: "科任老師",
    providerGoogle: "Google 帳號", providerEmail: "電子郵件帳號"
  },
  // 按「免費試用 VIP 14 天」跳出的確認視窗（不用審核，按「開始」馬上開通）
  trial: {
    title: "開始 14 天免費試用？",
    desc: "試用期間可使用 VIP 全部功能，不需綁定信用卡。每個帳號限用一次。",
    start: "開始試用", cancel: "取消",
    done: "已開通，請到「我的班級」查看班級代碼和加入碼",
    used: "這個帳號已經使用過試用", hasClass: "你已經有班級，請到「我的班級」查看",
    needHomeroom: "只有班導可以試用，請先在個人資料勾選「我是班導」"
  },
  // 首頁的試用時間條：[第幾天, 說明]
  timeline: {
    marks: [[1, "開始試用"], [11, "到期前提醒"], [14, "試用結束"], [21, "優惠結束"]], day: "第 {n} 天", today: "今天",
    use: "免費使用 VIP 全部功能", more: "優惠多留 7 天", deal: "這 21 天內購買，第一期年繳 8 折、月繳 9 折",
    now: "試用還有 {n} 天", ended: "試用已結束，優惠還有 {n} 天", see: "看優惠方案"
  },
  // 試用結束前 3 天內、試用結束後登入跳出的視窗
  offer: {
    title: "試用已結束，要繼續使用嗎？",
    desc: "7 天內購買，第一期年繳 8 折、月繳 9 折",
    left: "優惠還剩 {t}",
    soonDays: 3, soonTitle: "試用再 {n} 天就結束了", soonDesc: "{d} 結束後，雲端功能會停止。現在購買可以接著使用，第一期年繳 8 折、月繳 9 折。",
    buy: "看優惠方案", later: "之後再說"
  },
  profile: {
    title: "填寫資料",
    qName: "老師怎麼稱呼？", qSchool: "在哪間學校任教？", qContact: "用什麼方式聯絡你？", qRole: "在學校的身分是？", qClass: "帶哪一個班？", qSub: "教哪些科目？", qDone: "確認資料",
    role: "身分",
    name: "稱呼（例如 王老師）", county: "縣市", school: "學校", contactType: "聯絡方式", contact: "帳號或號碼",
    contactTypes: ["LINE", "Email", "Instagram", "Facebook", "Discord", "其他"],
    pickCounty: "請選縣市", schoolHint: "打字搜尋學校",
    roleTitle: "你的身分（可以兩個都勾）",
    homeroom: "我是班導", subject: "我有教科目",
    myClass: "帶的班級", grade: "年級", classNo: "第幾班",
    mySubjects: "教的科目（可複選）",
    save: "儲存", saved: "資料已儲存",
    needRole: "請至少勾選一個身分", needClass: "請填帶的班級", needSubject: "請至少選擇一個科目",
    badgeName: "你的稱呼", badgeSchool: "學校", needHomeroom: "只有班導可以申請方案，請先在個人資料勾選「我是班導」", goProfile: "前往填寫資料"
  },
  counties: ["臺北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "臺中市", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "臺南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣"],
  grades: ["一年級", "二年級", "三年級", "四年級", "五年級", "六年級", "七年級", "八年級", "九年級", "高一", "高二", "高三"],
  subjects: ["國文", "英文", "數學", "自然", "生物", "理化", "地科", "社會", "歷史", "地理", "公民", "體育", "健康", "音樂", "美術", "表演藝術", "家政", "童軍", "輔導", "資訊", "生活科技", "本土語", "其他"],
  // 到期後下載班級資料（export.js）
  export: {
    title: "下載班級資料", left: "{d} 前可以下載，還有 {n} 天", purge: "期限過後，雲端的班級資料會刪除，請先下載需要的內容。",
    desc: "檔案會存到你現在使用的手機或電腦，兩種都可以下載。",
    read: "下載閱讀檔", readHint: "手機和電腦都能打開，可以列印", backup: "下載備份檔", backupHint: "續約後可以匯回網站",
    busy: "準備中…", done: "已開始下載", fail: "下載失敗：{e}", fileRead: "班級資料", fileBackup: "備份",
    doc: {
      title: "班級資料", at: "下載時間", none: "沒有資料", roster: "名單和座位", rosterCols: ["座號", "姓名", "性別", "職位", "座位", "備註"], seat: "第 {r} 排第 {s} 個",
      schedule: "課表", lesson: "節次", lessonNo: "第 {n} 節", week: ["週一", "週二", "週三", "週四", "週五", "週六", "週日"],
      diary: "聯絡簿", diaryCols: ["日期", "分類", "內容"], attendance: "簽到", attendanceCols: ["日期", "座號", "姓名", "時間", "狀態"], late: "遲到",
      records: "登記紀錄", recordsCols: ["日期", "時間", "座號", "姓名", "類型", "備註"], ratings: "教師評分", ratingsCols: ["日期", "節次", "科目", "評分"], star: "顆星",
      votes: "投票題目", votesCols: ["投票", "題目", "選項"], chat: "詢問", chatCols: ["時間", "傳送者", "內容"], teacher: "老師", screen: "大屏"
    }
  },
  my: {
    title: "我的班級",
    empty: "目前沒有班級，請先選擇方案",
    needLogin: "登入後即可查看你的班級",
    status: { pending: "審核中", approved: "已開通", rejected: "未通過" },
    classId: "班級代碼", joinKey: "加入碼", plan: "方案", expires: "到期日",
    expired: "已到期", daysLeft: "還有 {n} 天",
    trialNow: "VIP 試用中", after: "之後是 {plan}",
    buying: "購買申請審核中：{plan}", buyOffer: "用優惠價購買",
    manage: "進入班級管理", download: "下載大屏軟體", oldManage: "舊版教師後台",
    howto: "第一次開啟大屏時，輸入這兩組代碼",
    reapply: "重新申請", renew: "續約或升級"
  },
  admin: {
    title: "管理",
    notAdmin: "你不是管理員",
    uidHint: "你的帳號 UID（要設成管理員，在 Firebase Console 建 admins/這串 UID）：",
    tabApps: "申請", tabClasses: "班級", tabTeachers: "老師", tabReports: "回報", tabRemovals: "刪除申請", tabCleanup: "到期清理",
    reload: "重新整理", reloaded: "已更新", loading: "讀取中…", saved: "已儲存", failed: "失敗：",
    search: { apps: "搜尋學校、班級、老師", classes: "搜尋班級代碼、學校", teachers: "搜尋名字、學校、Email", reports: "搜尋內容、Email", removals: "搜尋 Email、學校", cleanup: "搜尋學校、班級代碼" },
    filters: {
      apps: [["pending", "待審核"], ["approved", "已開通"], ["rejected", "不通過"], ["all", "全部"]],
      classes: [["all", "全部"], ["active", "使用中"], ["soon", "7 天內到期"], ["expired", "已到期"]],
      teachers: [["all", "全部"], ["homeroom", "班導"], ["subject", "科任"]],
      reports: [["new", "未處理"], ["done", "已處理"], ["all", "全部"]],
      removals: [["open", "處理中"], ["new", "待核准"], ["done", "已刪除"], ["rejected", "不核准"], ["all", "全部"]],
      cleanup: [["all", "全部"], ["due", "準備刪除"], ["wait", "7 天內"], ["pending", "續約審核中"], ["deleted", "已刪除"], ["failed", "刪除失敗"]]
    },
    count: "{n} 筆",
    approve: "開通", reject: "不通過", save: "儲存",
    expiresAt: "到期日", joinKey: "加入碼",
    done: "已開通，班級代碼和加入碼已經給老師", empty: "沒有資料",
    daysLeft: "剩 {n} 天", expired: "已到期", trial: "試用", trialNow: "VIP 試用中", after: "之後是 {plan}",
    selfTrial: "自助試用", offerPrice: "優惠價",
    removals: {
      state: { new: "待核准", approved: "等待刪除", failed: "刪除失敗", cleared: "待移除帳號", done: "已刪除", rejected: "不核准" },
      due: "請在 {d} 前處理", sentAt: "{d} 申請", account: "帳號和全部資料", none: "沒有班級", gone: "已移除 Email",
      approve: "核准刪除", retry: "重新刪除", reject: "不核准", cancel: "取消核准", finish: "已移除帳號",
      approvedHint: "會在下一個 00:00 刪除，在那之前可以取消。", failedHint: "上次沒有刪除完成，可以再試一次。", clearedHint: "資料已刪除。最後請到 Firebase 搜尋這個 Email，刪除登入帳號。", openAuth: "開啟 Firebase",
      ask: "核准後，下一個 00:00 會永久刪除，無法復原：\n\n{x}\n{e}\n\n確定要核准嗎？", changed: "這筆申請剛剛有變更，請重新整理後再確認"
    },
    cleanup: {
      on: "自動刪除已開啟", off: "自動刪除已關閉", onDesc: "{d} 開啟。到期超過 7 天的班級，每天凌晨會刪除雲端資料。", offDesc: "每天只列出名單，不會刪除資料。",
      turnOn: "開啟自動刪除", turnOff: "關閉自動刪除", last: "上次檢查：{t}", never: "還沒有檢查紀錄", stopped: "準備刪除的班級超過 20 個，這次全部沒有刪除，請先確認名單。", expired: "{d} 到期",
      ask: "開啟後，到期超過 7 天的班級資料會永久刪除，無法復原。\n\n已經到期的班級會從今天重新計算 7 天。確定要開啟嗎？"
    },
    homeroom: "班導", subject: "科任", markDone: "標示已處理", markNew: "改回未處理", replyTo: "回覆到"
  },

  login: {
    title: "登入 / 註冊", emailTitle: "電子郵件", go: "繼續", autoHint: "沒有帳號會自動註冊",
    google: "使用 Google 繼續", email: "電子郵件", password: "密碼", confirm: "確認密碼",
    signin: "登入", signup: "註冊", reset: "忘記密碼？",
    created: "已建立新帳號", needEmail: "請先填寫電子郵件", resetSent: "重設密碼信已寄出"
  },
  terms: {
    title: "服務條款",
    body: [
      ["服務內容", "本服務提供教室大屏軟體和網頁管理功能，各方案的內容以方案頁為準。"],
      ["免費試用與優惠", "班導可以免費試用 VIP 14 天，不需付款，每個帳號限用一次。從試用開始到試用結束後 7 天內購買，第一期年繳 8 折、月繳 9 折。試用結束後若未購買，雲端功能會停止；VIP 專屬的設定（例如自訂名稱、圖示）需升級 VIP 才能繼續使用。"],
      ["開通與續約", "確認付款後開通，到期日顯示在「我的班級」。到期前可以續約或升級。"],
      ["到期後的資料", "方案或試用到期後 7 天內，班導可以從「我的班級」下載班級資料。超過 7 天，雲端上的班級資料會自動刪除，無法復原；老師帳號和申請紀錄會保留。續約申請審核期間不會刪除。"],
      ["申請刪除", "可以從「個人頁面」申請刪除班級，或刪除帳號和全部資料，我們會在 7 個工作日內處理。刪除後無法復原。"],
      ["資料使用", "班級資料（學生姓名、紀錄）只用來提供本服務，不會提供給其他人。"],
      ["加入碼", "請勿將加入碼提供給班級以外的人。如發現異常使用，我們可以停止服務。"],
      ["條款修改", "條款如有修改，會在網站上公告。"]
    ]
  },
  // 班級管理（#manage?c=班級代碼）：取代原本的 Flutter 教師後台，分階段搬過來
  manage: {
    title: "班級管理",
    back: "回我的班級",
    loading: "讀取中…",
    notFound: "找不到這個班級，或還沒開通",
    joinFail: "連不上班級資料：{e}",
    expired: "方案已到期，續約後才能管理班級",
    oldHint: "部分功能仍在舊版教師後台：",
    tabs: { roster: "名單", seats: "座位", attendance: "簽到", schedule: "課表", time: "時間", diary: "聯絡簿", vote: "投票", rating: "評分", materials: "教材", chat: "詢問", settings: "設定", appearance: "外觀" },
    groups: { people: "同學", lesson: "上課", interact: "互動", system: "大屏" },
    close: "關閉", cancel: "取消", save: "儲存",
    roster: {
      add: "新增學生", count: "共 {n} 人　男 {b}　女 {g}", empty: "還沒有學生",
      head: ["座號", "姓名", "性別", "職位", "備註"], vacant: "空位",
      edit: "編輯座位", number: "座號", name: "姓名", label: "同學標籤／職位", labelHint: "例如：資訊股長",
      note: "備註", noteHint: "可填寫同學備註", gender: "性別", genders: [["", "未設定"], ["男", "男生"], ["女", "女生"]],
      del: "刪除座位", delAsk: "確定要刪除這個座位嗎？", cancel: "取消", save: "儲存"
    },
    seats: {
      left: "每排桌子向左挪", right: "每排桌子向右挪", podium: "講台", vacant: "空位",
      hint: "拖曳座位即可交換位置；使用手機時，先點一個座位，再點目的地。學生資料請到「名單」編輯。",
      picked: "已選 {n} 號，點要換過去的位置；再點一次取消"
    },
    attendance: {
      title: "簽到紀錄", filters: ["全部", "已到", "未到", "遲到"],
      signed: "已到", absent: "未到", late: "遲到", notYet: "尚未簽到",
      noStudents: "請先在「名單」填入同學姓名", noMatch: "沒有符合的同學"
    },
    reg: {
      title: "登記紀錄", desc: "任課老師上課時在大屏登記的紀錄", bad: "不乖", late: "遲到",
      ranges: [[1, "今天"], [7, "最近 7 天"]], empty: "沒有登記",
      del: "刪除", delAsk: "確定要刪除這筆登記嗎？"
    },
    schedule: {
      days: ["週一", "週二", "週三", "週四", "週五"], lesson: "第 {n} 節",
      addDay: "這天新增一節", removeDay: "移除這天最後一節",
      addAll: "全週加一節", removeAll: "全週移除最後一節", removeAllAsk: "確定要移除整週的第 {n} 節嗎？",
      empty: "新增",
      hint: "點選格子可編輯科目、老師和時間。同一節的時間會套用到整週。",
      editTitle: "{d}・第 {n} 節", subject: "科目", teacher: "老師名稱", start: "開始時間", end: "結束時間",
      timeHint: "時間格式 08:00；這節的時間會套用到週一到週五", badTime: "時間格式要像 08:00"
    },
    time: {
      todayTitle: "今天的上課時間（來自課表）", noLesson: "今天課表沒有排課", lessonPill: "第 {n} 節　{s}–{e}　{sub}",
      title: "特殊顯示", desc: "設定早自習、午休、打掃等非上課時段，大屏要顯示的文字和黃色按鈕。簽到時段請選「打開簽到頁」。",
      add: "新增時段", defaults: "加入預設時段", empty: "還沒有特殊顯示", start: "開始", end: "結束", text: "大屏顯示文字",
      button: "黃色按鈕", del: "刪除這個時段", saving: "儲存中…", saved: "已儲存，大屏幾秒內會更新",
      partial: "已儲存；有 {n} 個時段還沒填完整（時間格式 08:00、要有文字），填好就會自動存",
      actions: { minimize: "開始上課（最小化）", attendance: "打開簽到頁", diary: "打開聯絡簿", schedule: "打開課表", pick: "開始選號", none: "不顯示按鈕" }
    },
    diary: {
      date: "{m} 月 {d} 日　星期{w}", prev: "前一天", next: "後一天", today: "回到今天", count: "{n} 項",
      hint: "輸入聯絡簿內容，按 Enter 新增", add: "新增", empty: "這天還沒有聯絡簿",
      up: "往上", down: "往下", edit: "修改", del: "刪除", editAsk: "修改聯絡簿內容", delAsk: "確定要刪除這一項嗎？"
    },
    rating: {
      total: "總平均", count: "{n} 節", noSubject: "（沒有科目）", empty: "還沒有評分紀錄。任課老師下課時在大屏評分後，會顯示在這裡。",
      del: "刪除", delAsk: "刪除這筆評分？"
    },
    imp: {
      title: "匯入備份", desc: "選擇從大屏軟體「設定 → 匯出資料」存下的 .json 檔，可匯入座位、課表、時間、聯絡簿、簽到和登記紀錄，其他項目不會匯入。",
      pick: "選擇備份檔（.json）", bad: "這不是班級軟體的備份檔",
      parts: { seats: "座位＋名單", scheduleEntries: "課表", timePeriods: "時間（特殊顯示）", diaryEntries: "聯絡簿",
        autoNotices: "自動大屏通知", attendanceRecords: "簽到紀錄", studentRecords: "登記紀錄（不乖、遲到）" },
      count: "{n} 筆", warn: "勾選的項目會取代這個班原本的資料，無法復原。",
      go: "開始匯入", ask: "確定要匯入 {n} 項？這個班原本的這些資料會被蓋掉。",
      doing: "正在匯入：{t}…", notReady: "紀錄還沒讀完，請重新整理後再試一次", fail: "匯入失敗，請檢查網路後再試",
      done: "匯入完成，大屏幾秒內會更新"
    },
    plus: {
      materials: {
        title: "自動開教材", desc: "依照課表，自動開啟下一節課要用的電子書或網頁。",
        when: "開啟時間", atStart: "上課的時候", after: "下課後 {n} 分鐘",
        atLesson: "上「{s}」時打開", atTimes: "每天 {t} 打開", steps: "{n} 個步驟", onlyPath: "打開資料夾",
        empty: "還沒有教材。請按「新增教材」，填寫科目和要開啟的檔案或網址。", add: "新增教材", edit: "編輯教材", del: "刪除教材", delAsk: "確定要刪除這個教材嗎？", untitled: "教材",
        name: "名稱", namePh: "例如：英語電子書", mode: "什麼時候開", modeLesson: "照課表的科目", modeTimed: "每天指定時間",
        keywords: "科目名稱（多個用逗號分開）", keywordsPh: "例如：英語, 英文", times: "時間（多個用逗號分開）",
        stepTitle: "要做的步驟", noSteps: "還沒有步驟，按下面的按鈕加一個。", up: "往上移", rmStep: "刪除步驟",
        types: { open: "開檔案或資料夾", web: "開網頁", wait: "等幾秒", key: "按鍵", click: "點位置" },
        ph: { open: "例如：D:\\電子書\\英語.exe", web: "https://" },
        clickAt: "{w}（左 {x}%、上 {y}%）", clickHint: "「點位置」要在教室電腦上錄製，這裡只能調整順序或刪除。",
        badKeywords: "請填科目名稱", badTimes: "時間請寫成 12:40 這樣", badSteps: "至少要有一個步驟，檔案和網址不能空白"
      },
      chat: {
        title: "詢問", desc: "學生從大屏傳來的訊息會顯示在這裡，回覆後會立即出現在大屏上。",
        me: "我", screen: "大屏", read: "已讀", ph: "輸入要傳到大屏的訊息", send: "傳送", empty: "還沒有訊息", fail: "讀取失敗：{e}"
      },
      style: {
        title: "美術風格", desc: "選擇後，大屏會在幾秒內換成新的配色。「電競」固定為深色。",
        names: { default: "經典", minimal: "極簡", esports: "電競", cute: "可愛", candy: "糖果" },
        descs: { default: "黃色和薄荷綠", minimal: "黑白灰", esports: "深色底配藍紫", cute: "粉紅色系", candy: "薄荷綠和淡紫" }
      },
      pro: "PRO", proOnly: "這是 PRO 方案的功能。升級 PRO（或試用期間）就能使用。",
      join: {
        title: "新增大屏（一次性加入碼）",
        desc: "大屏第一次加入班級時，需要輸入班級代碼和這裡的 6 位數加入碼。加入碼 {m} 分鐘內有效，限用一次。",
        make: "產生加入碼", left: "剩下 {s} 秒", expired: "已經過期，請重新產生", fail: "產生失敗：{e}"
      },
      rules: {
        title: "班規", desc: "內容會顯示在大屏的「其他 → 班規」，留空則不顯示。PRO 方案可聯絡客服，設定專屬的班級政策。",
        ph: "例如：\n1. 上課鐘響前回到座位\n2. 作業隔天早上交", save: "儲存班規"
      },
      rate: {
        title: "評分設定", scale: "分數制", s5: "5 顆星", s100: "100 分制（滑桿）",
        delay: "下課幾分鐘後跳出", delayHint: "填 0 表示下課時立即跳出",
        display: "顯示方式", dAuto: "自動（Windows 跳小視窗）", dPopup: "小視窗", dFull: "大屏全螢幕",
        subjects: "要評分的科目", subjectsHint: "都不勾選表示每一科都評分", noSubjects: "課表還沒有科目",
        save: "儲存評分設定", score: "{n} 分"
      },
      vote: {
        title: "預先設定的投票", desc: "事先設定題目，上課時按「立即開始」，大屏就會開啟投票。一個投票可以包含多題，大屏需保持開啟。",
        add: "新增投票", empty: "還沒有預先設定的投票", edit: "編輯", del: "刪除", delAsk: "刪除這個投票？",
        start: "立即開始", started: "大屏已開始投票", qCount: "{n} 題",
        name: "投票名稱", topic: "第 {n} 題題目", opts: "選項（一行一個，2～8 個；選人最多 60 個）",
        people: "從名單帶入（選人）", peopleHint: "按「從名單帶入」會把全班名字放進最後一題的選項，例如選班長。", noPeople: "名單還沒有學生", addQ: "再加一題", rmQ: "刪除這題",
        save: "儲存", bad: "每一題都要有題目和至少 2 個選項", untitled: "未命名投票"
      }
    },
    saveFail: "儲存失敗：{e}",
    saved: "已儲存，大屏幾秒內會更新",
    info: { title: "班級資訊", classId: "班級代碼", joinKey: "加入碼", plan: "方案", expires: "到期日" },
    display: {
      title: "大屏顯示",
      dark: "深色模式",
      diary: "聯絡簿文字大小",
      diaryHint: "一頁大約 {n} 行"
    },
    look: {
      title: "大屏背景",
      desc: "更換大屏的背景圖，並調整座位表底板的透明度。",
      pick: "選擇背景圖片", reset: "恢復預設背景", compressing: "正在壓縮圖片…",
      bad: "無法讀取這張圖片，請換一張", done: "背景已更新，大屏幾秒內會換成新背景", resetDone: "已恢復預設背景",
      opacity: "座位表底板透明度", opacityHint: "0% 會完全透出背景，100% 為不透明。設定背景圖後才會套用。",
      sample: "座位表", lesson: "數學課", go: "開始上課"
    }
  },
  footer: "製作人 張以樂",
  // v0.9.91：頁尾快速跳頁
  footLinks: [
    ["網站", [["首頁", "#home"], ["方案", "#plans"], ["我的班級", "#my"], ["支持開發", "#support"], ["即將推出", "#soon"]]],
    ["說明", [["回報問題", "#report"], ["服務條款", "#terms"]]]
  ],
  // 第一次進網站時左下角的小卡片；按「同意」後就不再出現
  cookie: {
    title: "Cookie 使用說明",
    text: "這個網站會在瀏覽器儲存登入狀態和必要設定，沒有廣告或流量追蹤。",
    ok: "同意", more: "查看說明"
  },
  // v0.9.91：支持開發（抖內）。url 填好收款頁網址（綠界贊助頁、Buy Me a Coffee 等）按鈕才會打開
  support: {
    title: "支持開發",
    lead: "班級軟體由學生自行開發。如果你願意贊助，款項會用在以下項目。",
    uses: ["網域和雲端主機的費用", "開發新功能", "修正問題和客服回覆"],
    usesTitle: "贊助用途",
    btn: "支持開發",
    soon: "收款方式設定中，尚未開放",
    note: "贊助不會變更你的方案，也不開立發票。如需購買方案，請到「方案」頁。",
    url: ""
  },
  // 即將推出：show 改成 true，頁面、首頁橫幅和頁尾連結就會一起出現（v0.9.99 先收起來）
  soon: {
    show: false,
    banner: "即將推出：班級社群、私訊和群組",
    bannerBtn: "查看全部",
    title: "即將推出",
    lead: "以下功能還在規劃，完成後會公布在大屏的「這次更新了什麼」。",
    items: [
      ["班級社群", "老師、學生和家長共用的公告與動態"],
      ["私訊和群組", "老師可以直接聯絡家長和其他老師"],
      ["班級網站", "學生和家長可查看聯絡簿、通知和課表"],
      ["LINE 通知家長", "重要通知會同步傳到家長的 LINE"],
      ["音效", "簽到、通知和選號時播放提示音"],
      ["班級遊戲", "下課時間可以在大屏玩的小遊戲"]
    ]
  }
};
