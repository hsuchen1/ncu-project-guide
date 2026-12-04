/**
 * 會員登入驗證與個人檔案 Context
 * 採用「sessionStorage 單分頁優先＋localStorage 預設同步」雙層儲存策略：
 * 讓兩個瀏覽器分頁可同時以不同身分（發起人／受邀同學）登入，實測雙向隱私媒合流程。
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { mockProfile, partnerProfile } from '../data/mockProfile';
import { parseProfile, parseStoredProfile, profileEnvelope, validateProfile, type Profile } from '../profile/profile';

export const SESSION_KEY = 'ncu.demo.session.v1';
export const PROFILE_KEY = 'ncu.demo.profile.v1';
/** 單一分頁專屬登入狀態鍵，避免同瀏覽器多視窗切換帳號時互相覆蓋。 */
const TAB_SESSION_KEY = 'ncu.demo.tab-session.v1';
/** owner = test（林小安，發起人）; partner = test2（陳柏宇，被邀請的同學）. */
export type Account = 'owner' | 'partner';
const DEMO_PASSWORD = '299792458';
const demoAccounts: Record<string, Account> = { test: 'owner', test2: 'partner' };

function read(key: string): unknown { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function readTabSession(): { version?: number; signedIn?: boolean; account?: string } | null {
  try { return JSON.parse(sessionStorage.getItem(TAB_SESSION_KEY) || 'null'); } catch { return null; }
}
function writeTabSession(value: unknown) {
  try { sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(value)); } catch { /* 瀏覽器停用儲存時改以記憶體運作 */ }
}
function initialProfile() { return parseStoredProfile(read(PROFILE_KEY)) || structuredClone(mockProfile); }
/** 優先讀取分頁獨立 Session，若尚未建立則回退讀取 localStorage 既有的登入狀態。 */
function initialSession(): { signedIn: boolean; account: Account } {
  const tabStored = readTabSession();
  const stored = tabStored?.version === 1 ? tabStored : (read(SESSION_KEY) as { version?: number; signedIn?: boolean; account?: string } | null);
  const signedIn = stored?.version === 1 && stored.signedIn === true;
  return { signedIn, account: signedIn && stored?.account === 'partner' ? 'partner' : 'owner' };
}

type AuthValue = {
  signedIn: boolean; account: Account; profile: Profile; accounts: Record<Account, Profile>;
  loginOpen: boolean; notice: string;
  openLogin: () => void; closeLogin: () => void; login: (account: string, password: string) => boolean;
  logout: () => void; saveProfile: (profile: Profile) => boolean | Promise<boolean>; notify: (message: string) => void;
};
export const AuthContext = createContext<AuthValue | null>(null);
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
    const payload = account === 'partner' ? { version: 1, signedIn: true, account } : { version: 1, signedIn: true };
    const stored = write(SESSION_KEY, payload);
    writeTabSession(payload);
    setSession({ signedIn: true, account }); setLoginOpen(false);
    const who = account === 'partner' ? `登入成功，歡迎回來，${partner.name}！` : '登入成功，歡迎回來！';
    setNotice(stored ? who : '登入成功；瀏覽器無法儲存狀態，重新整理後需再次登入。');
    return true;
  };
  const logout = () => {
    const payload = { version: 1, signedIn: false };
    const stored = write(SESSION_KEY, payload);
    writeTabSession(payload);
    setSession({ signedIn: false, account: 'owner' }); setLoginOpen(false);
    setNotice(stored ? '已登出，下次登入時會保留你的個人檔案。' : '本次頁面已登出；瀏覽器無法更新儲存的登入狀態。');
  };
  const saveProfile = (next: Profile) => {
    if (!session.signedIn || Object.keys(validateProfile(next)).length) return false;
    const clean = parseProfile(next);
    if (!clean) return false;
    if (session.account === 'partner') {
      setPartner(clean);
      setNotice('個人資料已更新');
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
