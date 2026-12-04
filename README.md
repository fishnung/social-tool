# Social Tool｜社會探究工具箱

老師可以套用策略、儲存多份題目、為各班建立場次並下載 CSV。活動和教師場次索引保存在使用的瀏覽器中。

## 預覽

使用 Node.js 22.13 或更新版本，執行 `npm start` 後開啟 `http://127.0.0.1:8766`，可測試線上收件流程。

若僅需預覽靜態模式，在此資料夾執行 `python3 -m http.server 8000`，開啟 `http://localhost:8000`。GitHub Pages 可直接發布此資料夾的靜態前端。

## 收件方式

- 靜態模式：學生連結包含題目。學生下載 JSON 回覆檔，老師在場次頁批次匯入後下載 CSV。每輪使用該輪的連結。
- 線上模式：在 Cloudflare 建立 D1 資料庫 `social-tool`，將其 `database_id` 填入 `wrangler.toml`，執行 `npx wrangler d1 migrations apply social-tool --remote`、`npx wrangler deploy`，並將部署的 Worker URL 寫入 `config.js` 的 `classroomApi`。用其他網域時，更新 `FRONTEND_ORIGINS`。老師可按班收件、開放同儕理由、切換輪次和下載結果。教師編輯權限由瀏覽器保留的場次密鑰取得。

課堂輸入只需要組別或座號。儲存在 GitHub 的是網站原始碼。線上模式的回覆儲存在 D1。
