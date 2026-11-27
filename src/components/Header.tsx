import { Bell, Layers, Sparkles, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import UserMenu from '../auth/UserMenu';

export type Page = 'project-plan' | 'bulletin-board' | 'profile';

export default function Header({ page, onNavigate, onLogout }: { page: Page; onNavigate: (page: Page) => void; onLogout: () => void }) {
  const { openLogin, signedIn } = useAuth();
  return (
    <header className="header">
      <div className="brand" aria-label="中大開工指南 NCU Innovation Hub">
        <img className="brand-mark" src={`${import.meta.env.BASE_URL}assets/ncu-logo.png`} alt="" />
        <div><div className="brand-name">中大開工指南</div><div className="brand-english">NCU Innovation Hub</div></div>
      </div>
      <span className="header-slash" aria-hidden="true" />
      <nav className="navigation" aria-label="主要導覽">
        <button className={`nav-item${page === 'project-plan' ? ' selected' : ''}`} type="button" aria-current={page === 'project-plan' ? 'page' : undefined} onClick={() => onNavigate('project-plan')}><Sparkles aria-hidden="true" /><span>Project Plan</span></button>
        <button className={`nav-item${page === 'bulletin-board' ? ' selected' : ''}`} type="button" aria-current={page === 'bulletin-board' ? 'page' : undefined} onClick={() => onNavigate('bulletin-board')}><Layers aria-hidden="true" /><span>Bulletin Board</span></button>
      </nav>
      <div className="account-actions">
        <span className="header-slash" aria-hidden="true" />
        <button className="notification" type="button" aria-label="通知，1 則未讀"><Bell aria-hidden="true" /><span className="notification-count">1</span></button>
        {signedIn ? <UserMenu onProfile={() => onNavigate('profile')} onLogout={onLogout} /> : <button className="login" type="button" onClick={openLogin}><UserRound aria-hidden="true" /><span>登入帳號</span></button>}
      </div>
    </header>
  );
}
