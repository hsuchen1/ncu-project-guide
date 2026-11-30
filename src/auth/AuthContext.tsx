import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { mockProfile, partnerProfile } from '../data/mockProfile';
import { parseProfile, parseStoredProfile, profileEnvelope, validateProfile, type Profile } from '../profile/profile';

export const SESSION_KEY = 'ncu.demo.session.v1';
export const PROFILE_KEY = 'ncu.demo.profile.v1';
/** owner = test（林小安，發起人）; partner = test2（陳柏宇，被邀請的同學）. */
export type Account = 'owner' | 'partner';
const DEMO_PASSWORD = '299792458';
const demoAccounts: Record<string, Account> = { test: 'owner', test2: 'partner' };

function read(key: string): unknown { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function initialProfile() { return parseStoredProfile(read(PROFILE_KEY)) || structuredClone(mockProfile); }
function initialSession(): { signedIn: boolean; account: Account } {
  const stored = read(SESSION_KEY) as { version?: number; signedIn?: boolean; account?: string } | null;
  const signedIn = stored?.version === 1 && stored.signedIn === true;
  return { signedIn, account: signedIn && stored?.account === 'partner' ? 'partner' : 'owner' };
}

type AuthValue = {
  signedIn: boolean; account: Account; profile: Profile; accounts: Record<Account, Profile>;
  loginOpen: boolean; notice: string;
  openLogin: () => void; closeLogin: () => void; login: (account: string, password: string) => boolean;
  logout: () => void; saveProfile: (profile: Profile) => boolean; notify: (message: string) => void;
};
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(initialSession);
  const [ownerProfile, setOwnerProfile] = useState<Profile>(initialProfile);
  const [partner, setPartner] = useState<Profile>(() => structuredClone(partnerProfile));
  const [loginOpen, setLoginOpen] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const stored = read(PROFILE_KEY);
    const migrated = parseStoredProfile(stored);
    if (migrated && JSON.stringify(stored) !== JSON.stringify(profileEnvelope(migrated))) write(PROFILE_KEY, profileEnvelope(migrated));
  }, []);
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 5000); return () => window.clearTimeout(timer); } }, [notice]);
  const login = (name: string, password: string) => {
    // Public demo credentials only. Never store or send the supplied password.
    const account = Object.hasOwn(demoAccounts, name) ? demoAccounts[name] : undefined;
    if (!account || password !== DEMO_PASSWORD) return false;
    const stored = write(SESSION_KEY, account === 'partner' ? { version: 1, signedIn: true, account } : { version: 1, signedIn: true });
    setSession({ signedIn: true, account }); setLoginOpen(false);
    const who = account === 'partner' ? `已用 Demo 同學帳號登入（${partner.name}）` : '登入成功，歡迎回來！';
    setNotice(stored ? who : '登入成功；瀏覽器無法儲存狀態，重新整理後需再次登入。');
    return true;
  };
  const logout = () => {
    const stored = write(SESSION_KEY, { version: 1, signedIn: false });
    setSession({ signedIn: false, account: 'owner' }); setLoginOpen(false);
    setNotice(stored ? '已登出，已儲存的 Demo 個人資料仍會保留。' : '本次頁面已登出；瀏覽器無法更新儲存的登入狀態。');
  };
  const saveProfile = (next: Profile) => {
    if (!session.signedIn || Object.keys(validateProfile(next)).length) return false;
    const clean = parseProfile(next);
    if (!clean) return false;
    if (session.account === 'partner') {
      setPartner(clean);
      setNotice('個人資料已更新（Demo 同學帳號只保留在本次頁面）');
      return true;
    }
    const stored = write(PROFILE_KEY, profileEnvelope(clean));
    setOwnerProfile(clean);
    setNotice(stored ? '個人資料已更新' : '個人資料已更新（僅本次頁面）；瀏覽器無法儲存資料。');
    return true;
  };
  const profile = session.account === 'partner' ? partner : ownerProfile;
  return <AuthContext.Provider value={{
    signedIn: session.signedIn, account: session.account, profile, accounts: { owner: ownerProfile, partner },
    loginOpen, notice, openLogin: () => setLoginOpen(true), closeLogin: () => setLoginOpen(false), login, logout, saveProfile, notify: setNotice,
  }}>{children}<div className={`member-toast${notice ? ' visible' : ''}`} role="status">{notice}</div></AuthContext.Provider>;
}
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('AuthProvider is required'); return context; }
