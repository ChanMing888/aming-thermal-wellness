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

## 3. 綁定至 LINE LIFF 與圖文選單（Rich Menu）
1. 前往 [LINE Developers Console](https://developers.line.biz/) → 建立/選擇你的 LINE Login Channel → 新增 **LIFF App**。
2. Size 選擇 **Full**，Endpoint URL 填入你部署好的 `https://` 網址，開啟 `chat_message.write` 權限。
3. 把產生的 **LIFF ID** 貼回 `web/data.js` 的 `liffId` 欄位並重新上傳。
4. 在 LINE Official Account Manager 設定 **6 格圖文選單** 時，可以直接帶參數導向指定頁面：
   - 左上（免費快篩）：`https://liff.line.me/你的LIFF_ID?tab=quiz`
   - 中上（預約阿銘）：`https://liff.line.me/你的LIFF_ID?tab=booking`
   - 右上（熱能好物）：`https://liff.line.me/你的LIFF_ID?tab=shop`
   - 左下（認識阿銘）：`https://liff.line.me/你的LIFF_ID?tab=home`
   - 中下（養生乾貨）：`https://liff.line.me/你的LIFF_ID?tab=articles`
   - 右下（真人私訊）：類型選「文字」，填入關鍵字 `找阿銘`
