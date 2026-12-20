// 網站上所有文字都在這裡（跟 ShareACC 一樣：改文案只改這個檔）
window.CONTENT = {
  version: "v0.9.86",
  brand: "班級軟體",
  nav: { home: "首頁", plans: "方案", my: "我的班級", admin: "管理", terms: "服務條款", login: "登入 / 註冊", logout: "登出" },
  home: {
    titleA: "讓教室的電子螢幕",
    titleB: "成為數位化工具",
    lead: "座位、選號、聯絡簿，一個大屏全搞定。",
    featuresTitle: "功能介紹",
    perksTitle: "購買福利",
    perksBtn: "前往購買",
    perks: ["座位表、選號、投票、聯絡簿全部能用", "早上大屏簽到，遲到自動標記", "雲端儲存，換電腦資料還在", "老師用手機或網頁就能管理", "教師評分、即時通知", "新版本自動更新", "新班級免費試用 VIP 14 天"],
    cta: "看方案",
    cta2: "免費試用",
    manage: "管理班級", me: "個人頁面", // 已經有方案時首頁兩個按鈕
    features: [
      ["seats", "座位表"], ["pick", "選號"], ["diary", "聯絡簿"],
      ["checkin", "簽到"], ["vote", "投票"], ["rating", "教師評分"], ["theme", "自訂外觀"]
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
      points: ["VIP 全部功能都能用", "不用綁卡、不用選方案", "每個帳號一次"],
      btn: "免費試用",
      nowTag: "試用中", left: "剩 {n} 天", manage: "管理班級",
      endedName: "試用結束", seeOffer: "看年繳優惠"
    },
    trialOffer: "現在購買享優惠：年繳 8 折、月繳 9 折",
    offerLeft: "試用結束了！優惠還剩 {t}", offerDesc: "年繳 8 折、月繳 9 折（第一期）",
    list: [
      { id: "go", name: "Go", month: 199, year: null, tag: "",
        points: ["座位表、選號、投票", "聯絡簿、課表、簽到", "大屏通知", "PIN 碼和安全功能"] },
      { id: "pro", name: "Pro", month: 399, year: 4299, tag: "最多人選",
        points: ["Go 的全部功能", "雲端儲存、網頁管理", "教師詢問、教師評分", "即時通知", "自動開電子書和 Chrome"] },
      { id: "vip", name: "VIP", month: 499, year: 5399, tag: "",
        points: ["Pro 的全部功能", "解鎖所有功能", "自訂軟體名稱和圖示"] }
    ]
  },
  apply: {
    title: "申請方案",
    lead: "審核通過後會給你班級代碼和加入碼。",
    school: "學校", className: "班級（例如 七年九班）", classId: "想用的班級代碼（英文和數字）",
    teacher: "老師稱呼", contact: "聯絡方式（LINE、Email…）",
    plan: "方案", billing: "繳費方式", trial: "先免費試用 VIP 14 天",
    note: "備註（選填）", agree: "我已閱讀並同意服務條款",
    submit: "送出申請", needLogin: "要先登入才能申請",
    sent: "申請已送出，開通後會在「我的班級」顯示", trialUsed: "這個帳號已經試用過了"
  },
  me: {
    title: "個人頁面", edit: "編輯資料", back: "← 個人頁面", editTitle: "編輯資料",
    basic: "基本資料", county: "縣市", school: "學校", contact: "聯絡方式",
    homeroomTitle: "我帶的班級", grade: "班級", plan: "方案", viewClass: "查看班級",
    subjectTitle: "任教科目", changeAvatar: "換頭像", resetAvatar: "用預設頭像",
    roleHomeroom: "班導", roleSubject: "科任老師",
    providerGoogle: "Google 帳號", providerEmail: "電子郵件帳號"
  },
  // 按「免費試用 VIP 14 天」跳出的確認視窗（不用審核，按「開始」馬上開通）
  trial: {
    title: "開始免費試用？",
    desc: "14 天內 VIP 全部功能都能用，不用綁卡、不用選方案。每個帳號限一次。",
    start: "開始試用", cancel: "取消",
    done: "開通了！班級代碼和加入碼在「我的班級」",
    used: "這個帳號已經試用過了", hasClass: "你已經有班級了，到「我的班級」看看",
    needHomeroom: "只有班導可以試用，先在資料裡勾「我是班導」"
  },
  // 試用結束後登入跳出的視窗
  offer: {
    title: "試用結束了！要繼續用嗎？",
    desc: "7 天內購買，第一期年繳 8 折、月繳 9 折",
    left: "優惠還剩 {t}",
    buy: "看優惠方案", later: "之後再說"
  },
  chat: {
    botName: "小班", botRole: "班級軟體小幫手",
    mode: "typing", delay: 800, // 回覆方式（typing 先打字再出現／typewriter 一個字一個字／instant 直接出現）、等待時長（毫秒）
    hello: "嗨！我是小班，幫你把帳號設定好，回答幾個問題就可以了。",
    helloEdit: "要更新資料嗎？沒有要改的題目，按「沿用」就好。",
    keep: "沿用：{v}", retry: "再試一次",
    askEdit: "要修改哪一項？", askEditMore: "改好了！還要改別的嗎？", editDone: "沒有了，儲存",
    editItems: { name: "稱呼", school: "學校", roles: "身分", cls: "班級", subjects: "科目", contact: "聯絡方式", avatar: "頭像" },
    askAvatar: "要換成哪張照片？", avatarUpload: "上傳照片", avatarDefault: "用預設頭像", avatarSet: "頭像換好了！", avatarBad: "這張照片讀不到，換一張試試看。",
    editSaved: "都存好了！",
    editAskName: "要改成什麼稱呼？", editAskCounty: "現在在哪個縣市教書？", editAskContactType: "要換成哪種聯絡方式？",
    helloApply: "{name}，我們來申請方案吧！",
    applyNeedHomeroom: "只有班導可以申請方案喔，先到資料裡勾「我是班導」吧。",
    askPlan: "想要哪個方案？", askPlanConfirm: "你選的是 {plan}，確定要這個方案嗎？", planOk: "確定，繼續", planChange: "回去重選",
    askBilling: "要月繳還是年繳？",
    offerOn: "你的試用優惠還在，價格已經幫你打折了！",
    askNote: "有什麼要備註的嗎？", notePh: "備註", noNote: "沒有",
    askAgree: "送出前請看一下服務條款：", agree: "我同意服務條款",
    applySummary: "幫你整理一下申請內容：", submit: "送出申請",
    applyDone: "申請送出了！開通之後會在「我的班級」看到班級代碼和加入碼。",
    askName: "先問一下，要怎麼稱呼你呢？",
    namePh: "例如 王老師",
    askCounty: "{name}，你好！你在哪個縣市教書？",
    askSchool: "學校是哪一間？可以直接選，或在上面打字搜尋。",
    schoolPh: "搜尋學校",
    askRole: "你的身分是？可以兩個都選喔。",
    roleHomeroom: "我是班導", roleSubject: "我有教科目", ok: "確定",
    askGrade: "你帶的是幾年級？",
    askClassNo: "{grade}的第幾班？",
    classNoPh: "輸入數字，例如 9",
    askSubjects: "你教哪些科目？可以複選。",
    askContactType: "最後一題！開通班級的時候要怎麼聯絡你？",
    askContact: "請留下你的{type}：",
    contactTypes: ["LINE", "Email", "Instagram", "Facebook", "Discord", "其他"],
    contactPh: { LINE: "LINE ID", Email: "Email 地址", Instagram: "Instagram 帳號", Facebook: "Facebook 名稱或網址", Discord: "Discord 使用者名稱", "其他": "聯絡方式" },
    summary: "幫你整理一下，沒問題的話我就存起來囉：",
    save: "沒問題，儲存", redo: "重新填", again: "好，我們從頭再來一次！",
    saved: "設定完成！",
    needOne: "至少要選一個喔",
    send: "送出", back: "返回上一題", noSchool: "找不到，直接按送出也可以"
  },
  profile: {
    title: "完善資料",
    name: "稱呼（例如 王老師）", county: "縣市", school: "學校", contact: "聯絡方式（LINE、Email…）",
    pickCounty: "請選縣市", schoolHint: "打字搜尋學校",
    roleTitle: "你的身分（可以兩個都勾）",
    homeroom: "我是班導", subject: "我有教科目",
    myClass: "帶的班級", grade: "年級", classNo: "第幾班",
    mySubjects: "教的科目（可複選）",
    save: "儲存", saved: "資料已儲存",
    needRole: "至少要勾一個身分", needClass: "請填帶的班級", needSubject: "至少選一個科目",
    needHomeroom: "只有班導可以申請方案，先到完善資料勾「我是班導」", goProfile: "前往完善資料"
  },
  counties: ["臺北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "臺中市", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "臺南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣"],
  grades: ["一年級", "二年級", "三年級", "四年級", "五年級", "六年級", "七年級", "八年級", "九年級", "高一", "高二", "高三"],
  subjects: ["國文", "英文", "數學", "自然", "生物", "理化", "地科", "社會", "歷史", "地理", "公民", "體育", "健康", "音樂", "美術", "表演藝術", "家政", "童軍", "輔導", "資訊", "生活科技", "本土語", "其他"],
  my: {
    title: "我的班級",
    empty: "還沒有申請，先去選一個方案吧",
    needLogin: "登入後就能看到你的班級",
    status: { pending: "審核中", approved: "已開通", rejected: "沒有通過" },
    classId: "班級代碼", joinKey: "加入碼", plan: "方案", expires: "到期日",
    expired: "已到期", daysLeft: "還有 {n} 天",
    trialNow: "VIP 試用中", after: "之後是 {plan}",
    buying: "購買申請審核中：{plan}", buyOffer: "購買（優惠中）",
    manage: "進入班級管理", download: "下載大屏軟體", oldManage: "舊版教師後台",
    howto: "大屏軟體第一次打開時輸入班級代碼和加入碼就會連上；之後班級的設定都在這個網站管理。",
    reapply: "重新申請", renew: "續約或升級"
  },
  admin: {
    title: "管理",
    notAdmin: "你不是管理員",
    uidHint: "你的帳號 UID（要設成管理員，在 Firebase Console 建 admins/這串 UID）：",
    tabApps: "申請", tabClasses: "班級", tabTeachers: "老師", tabBot: "小幫手",
    reload: "重新整理", reloaded: "已更新", loading: "讀取中…", saved: "已儲存", failed: "失敗：",
    search: { apps: "搜尋學校、班級、老師", classes: "搜尋班級代碼、學校", teachers: "搜尋名字、學校、Email" },
    filters: {
      apps: [["pending", "待審核"], ["approved", "已開通"], ["rejected", "不通過"], ["all", "全部"]],
      classes: [["all", "全部"], ["active", "使用中"], ["soon", "7 天內到期"], ["expired", "已到期"]],
      teachers: [["all", "全部"], ["homeroom", "班導"], ["subject", "科任"]]
    },
    count: "{n} 筆",
    approve: "開通", reject: "不通過", save: "儲存",
    expiresAt: "到期日", joinKey: "加入碼",
    done: "已開通，班級代碼和加入碼已經給老師", empty: "沒有資料",
    daysLeft: "剩 {n} 天", expired: "已到期", trial: "試用", trialNow: "VIP 試用中", after: "之後是 {plan}",
    selfTrial: "自助試用", offerPrice: "優惠價",
    homeroom: "班導", subject: "科任",
    bot: {
      basic: "基本設定", name: "名稱", role: "名稱下面的小字",
      mode: "回覆方式", modes: [["typing", "先顯示「…」再整段出現"], ["typewriter", "一個字一個字打出來"], ["instant", "直接出現"]],
      delay: "等待時長", seconds: "秒",
      texts: "提示文字", hint: "{name} 會換成老師的稱呼、{grade} 換成年級、{type} 換成聯絡方式種類、{plan} 換成方案和價格",
      save: "儲存設定", reset: "恢復預設", preview: "試聊看看"
    },
    botTexts: [
      ["hello", "打招呼"], ["askName", "問稱呼"], ["namePh", "稱呼輸入框提示"],
      ["askCounty", "問縣市"], ["askSchool", "問學校"], ["schoolPh", "學校搜尋框提示"],
      ["askRole", "問身分"], ["askGrade", "問年級"], ["askClassNo", "問第幾班"], ["classNoPh", "班級輸入框提示"],
      ["askSubjects", "問科目"], ["askContactType", "問聯絡方式種類"], ["askContact", "問聯絡方式"],
      ["summary", "整理答案"], ["again", "重新填"], ["saved", "完成"], ["helloEdit", "編輯資料開頭"],
      ["helloApply", "申請方案開頭"], ["askPlanConfirm", "確認方案"], ["askPlan", "問方案"], ["askBilling", "問繳費方式"],
      ["offerOn", "有試用優惠"], ["askNote", "問備註"],
      ["askAgree", "服務條款"], ["applySummary", "整理申請"], ["applyDone", "申請完成"],
      ["askEdit", "編輯：問改哪一項"], ["askEditMore", "編輯：還要改嗎"], ["askAvatar", "問頭像"], ["editSaved", "編輯完成"],
      ["editAskName", "編輯：問稱呼"], ["editAskCounty", "編輯：問縣市"], ["editAskContactType", "編輯：問聯絡方式種類"]
    ]
  },

  login: {
    title: "登入 / 註冊", emailTitle: "電子郵件", go: "繼續", autoHint: "沒有帳號會自動幫你註冊",
    google: "使用 Google 繼續", email: "電子郵件", password: "密碼", confirm: "確認密碼",
    signin: "登入", signup: "註冊", reset: "忘記密碼？",
    created: "已經幫你建立新帳號", needEmail: "先填電子郵件", resetSent: "重設密碼信已寄出"
  },
  terms: {
    title: "服務條款",
    body: [
      "一、本服務提供教室大屏軟體與網頁管理功能，方案內容以方案頁為準。",
      "二、班導可以免費試用 VIP 14 天，不用付款、不用先選方案，每個帳號只能試用一次。試用期間到試用結束後 7 天內購買，第一期年繳 8 折、月繳 9 折。試用結束沒有購買，雲端功能會停止，班級資料會保留；VIP 才有的設定（例如自訂名稱、圖示）要升級 VIP 才能再使用。",
      "三、付款確認後開通，到期日顯示在「我的班級」。到期前可以續約或升級。",
      "四、班級資料（學生姓名、紀錄）只用來提供本服務，不會提供給其他人。",
      "五、請勿把加入碼給班級以外的人。發現異常使用，我們可以停止服務。",
      "六、條款若有修改，會在網站上公告。"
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
    oldHint: "還沒搬到網站的功能，暫時在舊版教師後台：",
    tabs: { roster: "名單", seats: "座位", attendance: "簽到", stamp: "加扣章", records: "紀錄", rules: "懲罰與獎勵", policy: "政策", settings: "設定", appearance: "外觀" },
    stamp: {
      pick: "點同學來選擇（可以多選）", picked: "已選 {n} 人", all: "全選", none: "取消全選",
      plus: "蓋章", minus: "扣章", score: "{n} 章", minusTotal: "累積扣章 {n}", warn: "反省單",
      done: "已幫 {n} 位同學{t}", noStudents: "請先在「名單」填入同學姓名"
    },
    records: {
      title: "蓋章紀錄", add: "新增紀錄", clear: "全部刪除",
      periods: ["今天", "本週", "全部"], allTypes: "全部類型", types: ["蓋章", "扣章", "兌換"],
      head: ["座號", "姓名", "類型・備註", "時間"],
      empty: "還沒有任何紀錄，按「新增紀錄」開始登記", noMatch: "這個篩選條件下沒有紀錄",
      detail: "詳細資料", type: "類型", note: "備註", time: "時間", nowScore: "目前分數", total: "累計紀錄", count: "{n} 筆",
      edit: "編輯", editTitle: "編輯 {name} 的紀錄", del: "刪除", delAsk: "刪除這筆紀錄？（蓋章／扣章會自動退回章數）",
      cancel: "取消", save: "儲存", close: "關閉",
      clearTitle: "刪除全部蓋章紀錄？", clearBody: "會刪掉 {n} 筆蓋章／扣章／兌換紀錄，刪了不能復原。（不乖、遲到等登記不會刪）",
      clearScores: "所有同學的章數也一起歸零", clearGo: "全部刪除", cleared: "已刪除 {n} 筆蓋章紀錄{z}", zeroed: "，章數已歸零",
      newTitle: "新增紀錄", formManager: "管理者登記表", formOfficer: "重要幹部登記表", officer: "幹部名稱",
      student: "座號", reason: "事件 / 理由", choose: "請選擇", delta: "章數調整",
      signer: "管理者簽名（必填）", witness: "證人（選填）", noteNeed: "理由（必填）", noteOpt: "備註（選填）",
      rule: "注意：所有加扣章皆須登記，尚未登記者則不列入計算。", submit: "登記", needAll: "請把必填的欄位填完",
      managerTag: "管理者", witnessTag: "證人：", signerTag: "管理者："
    },
    rules: {
      punish: "懲罰抽籤", punishHint: "新增一支籤，例如：掃走廊一週", reward: "兌換獎勵", rewardHint: "獎勵名稱，例如：免寫一次作業",
      add: "新增", empty: "還沒有項目", edit: "修改", del: "刪除", cost: "{n} 章", costLabel: "需要幾個章",
      editPunish: "修改懲罰", editReward: "修改獎勵", rewardName: "獎勵名稱", less: "少一章", more: "多一章"
    },
    policy: {
      hint: "第一行是標題；「一、」「二、」開頭的行是段落標題；其他每一行是一條規定。改完會自動儲存並同步到大屏。",
      clear: "清空", clearAsk: "清空政策？清空後大屏就不會顯示「政策」按鈕。", preview: "預覽", saving: "儲存中…", saved: "已儲存"
    },
    roster: {
      add: "新增學生", count: "共 {n} 人　男 {b}　女 {g}", empty: "還沒有學生",
      head: ["座號", "姓名", "性別", "職位", "章數", "備註"], vacant: "空位",
      edit: "編輯座位", number: "座號", name: "姓名", label: "同學標籤／職位", labelHint: "例如：資訊股長",
      note: "備註", noteHint: "可填寫同學備註", gender: "性別", genders: [["", "未設定"], ["男", "男生"], ["女", "女生"]],
      del: "刪除座位", delAsk: "確定要刪除這個座位嗎？", cancel: "取消", save: "儲存"
    },
    seats: {
      left: "每排桌子向左挪", right: "每排桌子向右挪", podium: "講台", vacant: "空位",
      hint: "拖曳座位可以換位置（手機：先點一個座位，再點要換過去的位置）。新增、刪除、編輯同學在「名單」。",
      picked: "已選 {n} 號，點要換過去的位置；再點一次取消"
    },
    attendance: {
      title: "簽到紀錄", filters: ["全部", "已到", "未到", "遲到"],
      signed: "已到", absent: "未到", late: "遲到", notYet: "尚未簽到",
      noStudents: "請先在「名單」填入同學姓名", noMatch: "沒有符合的同學"
    },
    saveFail: "儲存失敗：{e}",
    saved: "已儲存，大屏幾秒內會更新",
    info: { title: "班級資訊", classId: "班級代碼", joinKey: "加入碼", plan: "方案", expires: "到期日" },
    pin: {
      title: "管理者 PIN 碼",
      desc: "大屏上進入「蓋章」要輸入這組 PIN 碼（給幹部、管理者用）。",
      now: "目前：已設定 {n} 位數", none: "目前：還沒設定",
      input: "新的 PIN 碼（4～8 位數字）", confirm: "再輸入一次",
      save: "儲存 PIN 碼", bad: "PIN 碼必須是 4 至 8 位數字", mismatch: "兩次輸入的 PIN 碼不一樣"
    },
    display: {
      title: "大屏顯示",
      dark: "深色模式",
      diary: "聯絡簿文字大小",
      diaryHint: "一頁大約 {n} 行"
    },
    look: {
      title: "大屏背景",
      desc: "換大屏的背景圖，還有座位表底板的透明度。沒有設定背景圖時，大屏是原本的單色、底板不透明。",
      pick: "選擇背景圖片", reset: "恢復預設背景", compressing: "正在壓縮圖片…",
      bad: "讀不出這張圖片，換一張試試看", done: "背景已更新，大屏幾秒內會換成新背景", resetDone: "已恢復預設背景",
      opacity: "座位表底板透明度", opacityHint: "0% = 完全看得到背景，100% = 不透明（只有設定背景圖時才有用）",
      sample: "座位表"
    }
  },
  footer: "製作人 張以樂"
};
