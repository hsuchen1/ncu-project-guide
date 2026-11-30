import { Bell, Layers, Sparkles, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import UserMenu from '../auth/UserMenu';
import { notifications } from '../data/workbench';
import { useDemo } from '../state/DemoContext';

export type Page = 'project-plan' | 'explore' | 'pick' | 'workbench' | 'bulletin-board' | 'profile';
export const planPages: Page[] = ['project-plan', 'explore', 'pick', 'workbench'];

function NotificationMenu({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const { signedIn } = useAuth();
  const { jumpToResource } = useDemo();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const unread = signedIn ? notifications.filter(item => !readIds.has(item.id)).length : 0;
  return (
    <div className="notify-root" ref={root}>
      <button className="notification" type="button" aria-label={unread ? `通知，${unread} 則未讀` : '通知'} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bell aria-hidden="true" />{unread > 0 && <span className="notification-count">{unread}</span>}
      </button>
      {open && <div className="notify-menu" role="region" aria-label="通知">
        <div className="notify-bar">
          <p className="notify-head"><span>//</span> NOTIFICATIONS</p>
          {unread > 0 && <button type="button" className="notify-clear" onClick={() => setReadIds(new Set(notifications.map(item => item.id)))}>全部已讀</button>}
        </div>
        {!signedIn ? <p className="notify-empty">登入後可收到借用回覆、加入申請與截止提醒。</p>
          : notifications.map(item => {
            const isUnread = !readIds.has(item.id);
            return <button type="button" key={item.id} className={`notify-item c-${item.category}${isUnread ? ' is-unread' : ''}`} onClick={() => {
              setReadIds(previous => new Set(previous).add(item.id));
              setOpen(false);
              if (item.target) jumpToResource(item.target.key, item.target.draft);
              onNavigate(item.page);
            }}>
              <span className="res-dot" aria-hidden="true" />
              <span><strong>{item.title}</strong><small>{item.meta}</small></span>
              {isUnread && <i className="notify-pip" aria-label="未讀" />}
            </button>;
          })}
      </div>}
    </div>
  );
}

export default function Header({ page, onNavigate, onLogout }: { page: Page; onNavigate: (page: Page) => void; onLogout: () => void }) {
  const { openLogin, signedIn } = useAuth();
  const planSelected = planPages.includes(page);
  return (
    <header className="header">
      <button type="button" className="brand" aria-label="中大開工指南 NCU Innovation Hub，回到首頁" onClick={() => onNavigate('project-plan')}>
        <img className="brand-mark" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />
        <div><div className="brand-name">中大開工指南</div><div className="brand-english">NCU Innovation Hub</div></div>
      </button>
      <span className="header-slash" aria-hidden="true" />
      <nav className="navigation" aria-label="主要導覽">
        <button className={`nav-item${planSelected ? ' selected' : ''}`} type="button" aria-current={planSelected ? 'page' : undefined} onClick={() => onNavigate('project-plan')}><Sparkles aria-hidden="true" /><span>開工</span></button>
        <button className={`nav-item${page === 'bulletin-board' ? ' selected' : ''}`} type="button" aria-current={page === 'bulletin-board' ? 'page' : undefined} onClick={() => onNavigate('bulletin-board')}><Layers aria-hidden="true" /><span>布告欄</span></button>
      </nav>
      <div className="account-actions">
        <span className="header-slash" aria-hidden="true" />
        <NotificationMenu onNavigate={onNavigate} />
        {signedIn ? <UserMenu onProfile={() => onNavigate('profile')} onNavigate={onNavigate} onLogout={onLogout} /> : <button className="login" type="button" onClick={openLogin}><UserRound aria-hidden="true" /><span>登入帳號</span></button>}
      </div>
    </header>
  );
}
