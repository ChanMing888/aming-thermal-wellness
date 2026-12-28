# 「熱能養生找阿銘」LINE 官方網頁／LIFF 上線指南

這套官方網頁採用**純靜態前端架構（零主機月費）**，並已內建 **LINE LIFF SDK 橋接介面**，可直接對應 LINE 官方帳號的 6 格圖文選單。

## 1. 修改品牌資料（只需改 1 個檔案）
打開 `web/data.js`，即可輕鬆修改：
- `BRAND_CONFIG.lineOfficialId`：填入你的 LINE 專屬 ID（例如 `"@amingheat"`）
- `BRAND_CONFIG.liffId`：填入你在 LINE Developers 申請到的 LIFF ID
- `SERVICES`：調整諮詢、到府服務縣市與課程價格
- `PRODUCTS`：替換成你實際販售的熱能儀器／好物照片與價目
- `ARTICLES`：新增每週養生專欄文章

## 2. 零月費免費部署上線（任選其一）
- **Cloudflare Pages** 或 **Netlify** 或 **Vercel**：直接把整個 `web/` 資料夾拖拉上傳，1 分鐘內就會得到一個免費 `https://` 網址。
- **GitHub Pages**：將 `web/` 推送至 GitHub 專案並開啟 Pages 功能。

## 3. 已綁定之 LINE LIFF 與 6 格圖文選單（Rich Menu）正式連結
- **正式官方網站（GitHub Pages）**：`https://chanming888.github.io/aming-thermal-wellness/`
- **LINE 官方帳號 ID**：`@424znlyf`
- **LIFF ID**：`2013472416-hStSxW6e`

在 LINE Official Account Manager 設定 **6 格圖文選單** 時，直接貼上以下正式連結即可一鍵開啟對應頁面：
- 左上（免費快篩）：`https://liff.line.me/2013472416-hStSxW6e?tab=quiz`
- 中上（預約阿銘）：`https://liff.line.me/2013472416-hStSxW6e?tab=booking`
- 右上（熱能好物）：`https://liff.line.me/2013472416-hStSxW6e?tab=shop`
- 左下（認識阿銘）：`https://liff.line.me/2013472416-hStSxW6e?tab=home`
- 中下（養生乾貨）：`https://liff.line.me/2013472416-hStSxW6e?tab=articles`
- 右下（真人私訊）：類型選「文字」，填入關鍵字 `找阿銘`
