# feat: implement demo authentication and personal profile

目標：`feature/auth-profile` → `main`。等待畫面與功能確認後，使用 **Create a merge commit** 合併，保留各階段開發紀錄。

## 新增功能

Header 的登入按鈕現在可開啟 Demo 登入視窗。登入後維持所在頁面，以姓名與頭像開啟個人選單；個人檔案提供七個資訊區塊的瀏覽、編輯與儲存。

- 全站共用登入狀態與虛擬個人資料，重新整理後保留，登出不清除檔案。
- 支援密碼顯示／隱藏、Enter 送出、錯誤帳密提示、Escape 及遮罩關閉。
- 個人選單支援外部點擊、鍵盤上下鍵／Home／End／Escape；「我的專案」顯示預留提示。
- 七區塊包含基本資料、專業能力、興趣與目標、合作偏好、個人資源、經歷與作品、備註。
- 技能／興趣／資源標籤及多筆經歷、作品、連結可新增與刪除。
- 驗證必填、Email、有效日期與日期順序、HTTP／HTTPS 網址；取消不覆蓋原資料，未儲存離頁或登出前提醒。
- 完整度依六個主要欄位自動計算，不要求選填聯絡資訊即可達到 100%。
- localStorage 資料含版本、結構驗證及欄位白名單，損壞或停用儲存不會令頁面當掉。
- 沿用既有首頁、布告欄與共用 Header；桌面雙欄、手機單欄，使用 Hash 路徑相容 GitHub Pages。

## 主要檔案

- `src/auth/AuthContext.tsx`、`LoginModal.tsx`、`UserMenu.tsx`、`member.css`：共用登入狀態及會員介面。
- `src/data/mockProfile.ts`：虛擬學生資料。
- `src/profile/profile.ts`：型別、驗證、儲存資料解析與完整度。
- `src/profile/ProfilePage.tsx`、`ProfileSection.tsx`、`ProfileEditor.tsx`、`TagInput.tsx`、`profile.css`：瀏覽、編輯及響應式排版。
- `src/App.tsx`、`src/main.tsx`、`src/components/Header.tsx`：共用狀態、Hash 導覽及未儲存保護整合。
- `src/components/Modal.tsx`：增加可選的樣式類別，保留原布告欄視窗行為。
- `scripts/verify-profile.mjs`、`verify-profile-model.mjs`：瀏覽器及資料模型驗證。

## Demo 操作

1. `npm install`，然後 `npm run dev`。
2. 點擊「登入帳號」，輸入公開 Demo 帳號 `test`、密碼 `299792458`。
3. 從右上姓名選單進入「個人檔案」，點擊「編輯資料」。
4. 更改姓名、標籤或合作狀態並儲存，重新整理確認保留；取消或離頁測試未儲存提醒。
5. 登出後重新登入，確認已儲存的 Demo 檔案仍存在。

Windows 若封鎖 `npm.ps1`，可使用 `npm.cmd`，不需修改系統執行原則。

## 驗證結果

- `npm run build`：通過，含 TypeScript 檢查。
- `node scripts/verify-profile-model.mjs`：通過，包含完整度、選填欄位、損壞資料、日期、網址與儲存白名單。
- `node scripts/verify-profile.mjs`：開發版與正式版 `/ncu-project-guide/` 通過登入、選單、編輯、持久化、離頁提醒及登出測試。
- `node scripts/verify-bulletin.mjs`：開發版與正式版通過首頁切換、篩選搜尋、七份詳情及交接卡、申請／待辦回歸測試。
- 1440／1024／768／390／360px 瀏覽與編輯版面無水平溢出；測試中無 Console 或 HTTP 資源錯誤。
- 首頁主內容、原 CSS、圖片、Vite base、依賴鎖定檔與 GitHub Pages workflow 保持不變。

## 已知限制

此功能僅為競賽展示，不是正式身分驗證。帳密為公開的前端測試常數，使用者輸入的密碼不會被儲存或傳送。個人資料僅限虛擬內容，localStorage 不提供正式的存取控制；「僅本人可見」是本次 Demo 介面的呈現範圍。

沒有真實後端、OAuth、SSO、AI 推薦、檔案上傳或完整「我的專案」頁面。資料只存在目前瀏覽器，清除網站資料會移除；停用儲存時僅保留本次頁面狀態。功能分支不觸發現有 main 的 Pages 部署，合併後才由原 workflow 發布。

## 畫面

登入視窗：

![Demo 登入視窗](../screenshots/auth-profile-login.png)

桌面個人檔案：

![桌面個人檔案](../screenshots/auth-profile-desktop.png)

手機個人檔案：

![手機個人檔案](../screenshots/auth-profile-mobile.png)
