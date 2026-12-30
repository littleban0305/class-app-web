# 班級軟體網站 v1.0.14

以 ShareACC 的一頁式架構改的官網，純 HTML/CSS/JS，可以直接放 GitHub Pages。

| 檔案 | 用途 |
|---|---|
| index.html | 所有頁面（首頁、方案、申請、我的班級、管理、登入、服務條款） |
| content.js | 網站上所有文字、方案價格（改文案只改這裡） |
| styles.css | 外觀（跟大屏同色系） |
| app.js | 切換頁面、登入、申請、審核 |
| export.js | 到期後 7 天內下載班級資料（閱讀檔、備份檔） |
| flow.js | 訂購、填寫資料的逐題滑動 |
| legal.js | 條款、隱私權、Cookie、常見問答草稿（有【待確認】，正式網站還沒載入） |
| manage.js | 班級管理（#manage）：取代 Flutter 教師後台，讀寫格式跟大屏 App 一樣（名單、座位、簽到＋登記紀錄、課表、時間、聯絡簿、評分、設定（含匯入備份）、外觀） |
| firebase-config.js | Firebase 設定、管理網址、下載網址 |
| firestore.rules | 完整的 Firestore 規則（大屏 App＋官網），放到 class_app 資料夾部署 |

製作人 張以樂
