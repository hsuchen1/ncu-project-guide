/**
 * 雲端 Supabase 用戶端設定與 Google OAuth（PKCE）登入入口
 * 驗證 Session 保存於 sessionStorage，並於登入導回時帶入 `?workspace=live` 啟用真實 AI 模式。
 */
import { createClient } from '@supabase/supabase-js';

export const cloud = createClient(
  'https://rynbaicaryyrvpwzsqrt.supabase.co',
  'sb_publishable_rcqJZaNDdFRj1Im26ho0sw_Uk7vcyoy',
  {
    auth: {
      flowType: 'pkce',
      storageKey: 'ncu.live.auth',
      storage: sessionStorage,
    },
  },
);

/** 導向 Google OAuth 登入流程，完成後自動回到目前頁面並開啟雲端 AI 工作台。 */
export async function loginWithGoogle() {
  const redirect = new URL(window.location.pathname, window.location.origin);
  redirect.searchParams.set('workspace', 'live');
  const { error } = await cloud.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirect.href },
  });
  if (error) throw error;
}
