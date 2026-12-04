# 中大開工指南安全審查

本次檢查 Google 工作區的 Edge Function、React 呈現、資料表政策與 Supabase Security Advisor。以下是程式與設定審查；尚未以兩個真實帳號逐項驗證隔離，也未量測真實模型受不可信內容影響的比例。

## 優先處理

1. **AI 費用與服務可用性，高優先。** `reserve_ai_call` 依帳號每分鐘最多接受八個請求，但一個請求可能呼叫多次模型。除了 `question` 的字數，仍需在後端限制完整請求大小、專案上下文、歷史對話、資源摘錄和輸出 token。加上每人每日用量，以及專案總額告警或停用門檻。驗收時應確認超額請求在呼叫模型前就被拒絕。
2. **外部文字影響推薦，高優先。** 附件、校方網頁、公開布告和其他使用者填寫的技能可能含有誤導指示。這次已統一各模型呼叫的不可信資料規則，並限制步驟只能採用本次候選資源的精確 ID。合法 ID 仍可能與任務無關。下一步應把每項重要結論綁定可核對的原文摘錄，以固定測試集檢查無關推薦、錯引及資料不足時的回答。發信、公開貼文或套用版本的授權繼續由應用程式處理。
3. **跨帳號資料隔離，高優先驗收。** Edge Function 驗證 Google 身分，專案讀寫使用使用者身分及 RLS。建議以兩個專用測試帳號，在測試環境驗證專案、對話、待套用版本、邀請與私人檔案各自的讀寫權限，並另外驗證刻意公開的布告與可被搜尋的隊友欄位。將這些測試納入資料庫政策變更的驗收。

## 其餘加強項目

4. **資料驗證與外部連結。** 已對工作台詳細資料的來源按鈕限制 HTTP(S)。公開布告仍以 JSON 物件儲存，前端直接展開其欄位；建議替公開卡片、專案計畫及 AI 回傳值加上執行期結構、型別與長度驗證，對不完整的舊資料做降級呈現。來源的可信程度另依來源網域與實際摘錄判定。
5. **瀏覽器儲存與部署。** 教師草稿保存在本機，OAuth 前輸入可能包含附件文字。建議提供清除本機草稿、保存期限，以及共用電腦的登出清理。部署時驗證 CSP、Referrer-Policy 與允許的 OAuth 回呼網址。CORS 可縮小到正式前端和本機開發來源，授權仍須以 JWT 與 RLS 判定。
6. **正式資料庫提醒。** 本次 Security Advisor 回報 `reserve_ai_call` 可由 authenticated 呼叫、外洩密碼防護未啟用，以及 `ai_calls` 啟用 RLS 但沒有政策。現行程式刻意以受限 RPC 記錄配額，SQL 已撤銷用戶端直接存取計數表的權限；保留此隔離，確認函式只依 `auth.uid()` 操作。若開放 Supabase 密碼登入，再優先處理外洩密碼檢查。兩組本機展示帳密與 Supabase 密碼登入是不同流程。

相關程式為 `supabase/functions/workspace/index.ts`、`supabase/migrations/`、`src/live/LiveWorkspace.tsx`、`src/live/TeacherMail.tsx` 及 `src/workbench/Workbench.tsx`。[OWASP 提示詞注入防護指引](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)
