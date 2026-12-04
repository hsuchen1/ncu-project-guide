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

export async function loginWithGoogle() {
  const redirect = new URL(window.location.pathname, window.location.origin);
  redirect.searchParams.set('workspace', 'live');
  const { error } = await cloud.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirect.href },
  });
  if (error) throw error;
}
