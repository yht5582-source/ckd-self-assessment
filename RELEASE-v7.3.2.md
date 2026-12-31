# v7.3.2 密碼自助復原｜開發版

基準：v7.3.1、commit cebf58bda5acd6e2af62c2dda285a2a931c31037。
範圍：登入頁增加「忘記密碼」連結；獨立 recovery.html 使用 Supabase Auth PKCE S256（原信箱、同一瀏覽器、一次性授權碼）；更新 version.json；新增 Node 模擬測試。未修改 39 條正文、角色、RLS、資料庫結構、既有帳號、送覆核與自動版本更新機制。

## 上線前設定（尚未執行）

1. 在 ckd-team Supabase Dashboard → Authentication → URL Configuration 確認 Site URL 為正式協作室根網址：https://yht5582-source.github.io/ckd-self-assessment/ ，並加入唯一精確 Redirect URL：https://yht5582-source.github.io/ckd-self-assessment/recovery.html 。不要使用萬用字元或移除原有其他必要網址。
2. Authentication → Emails → SMTP Settings，使用院方核准 SMTP 寄信服務，以安全方式在後台設定（不得把密碼或管理金鑰放入 GitHub、瀏覽器程式或文件）。預設 SMTP 有寄送對象與頻率限制，Free 方案若未設定外部 SMTP 亦無法任意自訂郵件模板。保留預設 Password recovery 模板的 ConfirmationURL。
3. 需經管理者同意才合併至主分支。部署後確認 index.html 和 version.json 都是 7.3.2，正式網址 recovery.html 可開啟，並以非病人資料的授權測試帳號完成真實回信、PKCE 驗證、密碼更新及新密碼登入。不得直接覆寫現有成員密碼。正式入口頁不可將授權碼、驗證器或其他祕密附加到外部網址。
4. 測試完成前不能宣稱外部收信或登入復原已完成。若 SMTP 不可用，保留 v7.3.1 生產版本，透過已授權管理 API 及確認本人身分後的安全管道協助原帳號。

## 驗證紀錄

`node tests/recovery.test.cjs`：15 項模擬檢查，包括正確 S256 challenge、固定導向網址、清除回呼網址、用戶驗證、密碼不一致、設定成功後局部登出、遺失或過期驗證器、無效連結、非正式網址禁止操作、429、過期工作階段與密碼強度錯誤。模擬測試沒有實際呼叫 Supabase 或寄信。原 index.html 比對：除新增復原入口與使用說明，以及版本識別字之外完整相同。

## 版本回溯

Git 歷史保留 v7.3.1。若短期復原功能未達上線條件，維持主分支現行版本。若後續上線需停用，先展示影響範圍，由管理者核准新版本以停用入口；不得回退或刪除 CKD 條文資料、送覆核紀錄或帳號資料。

參考：[Supabase password recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail)；[PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow)；[Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)。
