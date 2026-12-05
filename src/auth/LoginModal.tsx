/**
 * 會員登入對話框
 * 提供本機示範帳號密碼登入（搭配密碼顯示切換），以及「使用 Google 登入」銜接雲端 AI 工作台。
 */
import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import Modal from '../components/Modal';
import { useAuth } from './AuthContext';
import './member.css';

export default function LoginModal() {
  const { login, closeLogin } = useAuth();
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  return <Modal title="登入中大開工指南" eyebrow="NCU / MEMBER ACCESS" onClose={closeLogin} className="login-dialog">
    <p className="member-intro">建立你的個人檔案，讓 AI 更了解你的能力與資源。</p>
    <p className="member-demo"><LockKeyhole size={16} aria-hidden="true" />登入後可儲存專案、接收組隊邀請與時程提醒</p>
    <form className="member-form" onSubmit={event => { event.preventDefault(); if (!login(account, password)) setError('帳號或密碼錯誤，請重新確認'); setPassword(''); }}>
      <label>帳號<input name="demo-account" autoComplete="off" value={account} required onChange={event => { setAccount(event.target.value); setError(''); }} placeholder="輸入帳號" /></label>
      <label>密碼<span className="password-control"><input name="demo-password" type={visible ? 'text' : 'password'} autoComplete="off" value={password} required onChange={event => { setPassword(event.target.value); setError(''); }} placeholder="輸入密碼" /><button type="button" aria-label={visible ? '隱藏密碼' : '顯示密碼'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button></span></label>
      {error && <p className="member-error" role="alert">{error}</p>}
      <button className="member-button primary login-submit" type="submit">登入</button>
    </form>
    <button type="button" className="member-button" onClick={async () => {
      try { await (await import('../live/client')).loginWithGoogle(); }
      catch { setError('目前無法連線到 Google 登入服務，請稍後再試。'); }
    }}>使用 Google 登入</button>
  </Modal>;
}
