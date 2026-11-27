import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { mockProfile } from '../data/mockProfile';
import { parseProfile, parseStoredProfile, profileEnvelope, validateProfile, type Profile } from '../profile/profile';

export const SESSION_KEY = 'ncu.demo.session.v1';
export const PROFILE_KEY = 'ncu.demo.profile.v1';
function read(key: string): unknown { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function initialProfile() { return parseStoredProfile(read(PROFILE_KEY)) || structuredClone(mockProfile); }
function initialSession() { const stored = read(SESSION_KEY) as { version?: number; signedIn?: boolean } | null; return stored?.version === 1 && stored.signedIn === true; }

type AuthValue = {
  signedIn: boolean; profile: Profile; loginOpen: boolean; notice: string;
  openLogin: () => void; closeLogin: () => void; login: (account: string, password: string) => boolean;
  logout: () => void; saveProfile: (profile: Profile) => boolean; notify: (message: string) => void;
};
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(initialSession);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [loginOpen, setLoginOpen] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const stored = read(PROFILE_KEY);
    const migrated = parseStoredProfile(stored);
    if (migrated && JSON.stringify(stored) !== JSON.stringify(profileEnvelope(migrated))) write(PROFILE_KEY, profileEnvelope(migrated));
  }, []);
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 5000); return () => window.clearTimeout(timer); } }, [notice]);
  const login = (account: string, password: string) => {
    // Public demo credentials only. Never store or send the supplied password.
    if (account !== 'test' || password !== '299792458') return false;
    const stored = write(SESSION_KEY, { version: 1, signedIn: true });
    setSignedIn(true); setLoginOpen(false);
    setNotice(stored ? '登入成功，歡迎回來！' : '登入成功；瀏覽器無法儲存狀態，重新整理後需再次登入。');
    return true;
  };
  const logout = () => {
    const stored = write(SESSION_KEY, { version: 1, signedIn: false });
    setSignedIn(false); setLoginOpen(false);
    setNotice(stored ? '已登出，已儲存的 Demo 個人資料仍會保留。' : '本次頁面已登出；瀏覽器無法更新儲存的登入狀態。');
  };
  const saveProfile = (next: Profile) => {
    if (!signedIn || Object.keys(validateProfile(next)).length) return false;
    const clean = parseProfile(next);
    if (!clean) return false;
    const stored = write(PROFILE_KEY, profileEnvelope(clean));
    setProfile(clean);
    setNotice(stored ? '個人資料已更新' : '個人資料已更新（僅本次頁面）；瀏覽器無法儲存資料。');
    return true;
  };
  return <AuthContext.Provider value={{ signedIn, profile, loginOpen, notice, openLogin: () => setLoginOpen(true), closeLogin: () => setLoginOpen(false), login, logout, saveProfile, notify: setNotice }}>{children}<div className={`member-toast${notice ? ' visible' : ''}`} role="status">{notice}</div></AuthContext.Provider>;
}
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('AuthProvider is required'); return context; }
