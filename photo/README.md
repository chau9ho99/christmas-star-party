# Swire Snap Shop 聖誕貼紙相館

[一鍵部署到 Render](https://render.com/deploy?repo=https://github.com/chau9ho99/christmas-star-party)

在 Render 後台設定 API_KEY_72AGI 及 PARTY_CODE（8 至 100 個英文字母、數字、底線或連字號，請用隨機長碼）。切勿把金鑰放入 GitHub、派對碼或網址。開啟 Render 提供的 HTTPS 網址，按「派對碼」輸入並套用，再按「派對碼」複製賓客連結。取得連結的人可使用你的額度。活動後停用服務或更改派對碼。單一伺服器程序每小時限制 40 次提交，重啟後會重設次數。新版任務在原分頁可繼續查詢最多 10 小時，期間請勿更換金鑰或關閉分頁。請另在供應商限制消費。免費服務閒置後首次開啟可能較慢。

本機使用 Node.js 22 或以上。在儲存庫根目錄複製 .env.example 為 .env，填入以上設定，再執行 node --env-file=.env server.mjs 。只用此伺服器提供相機，不要用靜態伺服器公開包含 .env 的目錄。

GitHub Pages 的 /photo/ 只提供原相加框及打印。AI 只在伺服器版啟用。確認生成後，所選照片和提示詞經伺服器送往 72agi。伺服器不將相片寫入磁碟。完成後儲存成品，按「清相換下一位」。
