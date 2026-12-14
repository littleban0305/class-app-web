// 網站上所有文字都在這裡（跟 ShareACC 一樣：改文案只改這個檔）
window.CONTENT = {
  version: "v0.1.0",
  brand: "班級軟體",
  nav: { home: "首頁", plans: "方案", my: "我的班級", admin: "管理", terms: "服務條款", login: "登入", logout: "登出" },
  home: {
    title: "讓教室的大屏\n變成班級小幫手",
    lead: "簽到、座位表、選號、投票、聯絡簿、蓋章，全部放在教室大屏上。老師用網頁就能管理。",
    cta: "看方案",
    cta2: "免費試用 14 天",
    features: [
      ["座位表", "點同學就看詳細資料，選號抽人一鍵完成"],
      ["簽到", "早上在大屏簽到，遲到自動標記"],
      ["聯絡簿", "老師寫好，大屏翻頁顯示"],
      ["蓋章", "加章、扣章、兌換獎勵，紀錄都在雲端"],
      ["教師評分", "下課跳出小視窗，任課老師幫班級打星星"],
      ["自訂外觀", "換背景圖，大屏變成你們班的樣子"]
    ]
  },
  plans: {
    title: "選擇方案",
    lead: "所有方案都有 PIN 碼和安全功能。新班級可以免費試用 14 天。",
    month: "月繳", year: "年繳",
    perMonth: "／月", perYear: "／年", noYear: "沒有年繳",
    choose: "申請這個方案",
    list: [
      { id: "go", name: "Go", month: 199, year: null, tag: "",
        points: ["一般功能：座位表、課表、選號、聯絡簿、投票、簽到", "只有本機儲存", "沒有雲端和手機管理"] },
      { id: "pro", name: "Pro", month: 399, year: 4299, tag: "最多人選",
        points: ["Go 的全部功能", "雲端儲存、網頁管理", "教師詢問、教師評分、即時通知", "自動開電子書和 Chrome"] },
      { id: "vip", name: "VIP", month: 499, year: 5399, tag: "",
        points: ["Pro 的全部功能", "解鎖所有功能", "自訂軟體名稱和圖示"] }
    ]
  },
  apply: {
    title: "申請方案",
    lead: "填好資料送出後，我們確認付款（試用不用付款）就會開通，並給你班級代碼和加入碼。",
    school: "學校", className: "班級（例如 七年九班）", classId: "想用的班級代碼（英文和數字）",
    teacher: "老師稱呼", contact: "聯絡方式（LINE ID 或電話）",
    plan: "方案", billing: "繳費方式", trial: "先免費試用 14 天",
    note: "備註（選填）", agree: "我已閱讀並同意服務條款",
    submit: "送出申請", needLogin: "要先登入才能申請",
    sent: "申請已送出，開通後會在「我的班級」顯示", trialUsed: "這個帳號已經試用過了"
  },
  my: {
    title: "我的班級",
    empty: "還沒有申請，先去選一個方案吧",
    status: { pending: "審核中", approved: "已開通", rejected: "沒有通過" },
    classId: "班級代碼", joinKey: "加入碼", plan: "方案", expires: "到期日",
    expired: "已到期", daysLeft: "還有 {n} 天",
    manage: "進入班級管理", download: "下載大屏軟體",
    howto: "大屏軟體第一次打開時，到設定輸入班級代碼和加入碼，就會連上你的班級。",
    reapply: "重新申請", renew: "續約或升級"
  },
  admin: {
    title: "管理",
    notAdmin: "你不是管理員",
    uidHint: "你的帳號 UID（要設成管理員，在 Firebase Console 建 admins/這串 UID）：",
    pending: "待審核", all: "全部申請",
    approve: "開通", reject: "不通過", save: "儲存",
    expiresAt: "到期日", joinKey: "加入碼", regen: "重新產生",
    done: "已開通，班級代碼和加入碼已經給老師", empty: "目前沒有申請"
  },
  login: {
    title: "登入", google: "用 Google 登入", email: "Email", password: "密碼",
    signin: "登入", signup: "註冊新帳號", or: "或",
    hint: "登入後才能申請方案、查看你的班級"
  },
  terms: {
    title: "服務條款",
    body: [
      "一、本服務提供教室大屏軟體與網頁管理功能，方案內容以方案頁為準。",
      "二、試用期 14 天，每個帳號只能試用一次。試用期滿沒有續約，雲端功能會停止。",
      "三、付款確認後開通，到期日顯示在「我的班級」。到期前可以續約或升級。",
      "四、班級資料（學生姓名、紀錄）只用來提供本服務，不會提供給其他人。",
      "五、請勿把加入碼給班級以外的人。發現異常使用，我們可以停止服務。",
      "六、條款若有修改，會在網站上公告。"
    ]
  },
  footer: "製作人 張以樂"
};
