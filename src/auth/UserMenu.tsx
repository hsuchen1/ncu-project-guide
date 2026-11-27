import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, FolderKanban, LogOut, UserRound } from 'lucide-react';
import { useAuth } from './AuthContext';

export default function UserMenu({ onProfile, onLogout }: { onProfile: () => void; onLogout: () => void }) {
  const { profile, notify } = useAuth();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const items = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') || []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    items()[0]?.focus();
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const select = (action: () => void) => { setOpen(false); trigger.current?.focus(); action(); };
  return <div className="user-menu-root" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button className="member-trigger" type="button" ref={trigger} aria-label={`${profile.name}，個人選單`} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? menuId : undefined} onClick={() => setOpen(!open)} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}>
      <span className="member-avatar small" aria-hidden="true">{Array.from(profile.name)[0]}</span><span className="member-trigger-name">{profile.name}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div className="user-menu" id={menuId} role="menu" aria-label="個人選單" onKeyDown={event => {
      const buttons = items(); const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus(); }
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    }}>
      <div className="user-menu-summary"><span className="member-avatar" aria-hidden="true">{Array.from(profile.name)[0]}</span><div><strong>{profile.name}</strong><p>{profile.department}{profile.grade && `・${profile.grade}`}</p><small>DEMO MEMBER</small></div></div>
      <button role="menuitem" type="button" onClick={() => select(onProfile)}><UserRound size={18} aria-hidden="true" />個人檔案</button>
      <button role="menuitem" type="button" onClick={() => select(() => notify('我的專案尚未開放，目前為 Demo 預留入口。'))}><FolderKanban size={18} aria-hidden="true" />我的專案<span>SOON</span></button>
      <button role="menuitem" type="button" onClick={() => select(onLogout)}><LogOut size={18} aria-hidden="true" />登出</button>
    </div>}
  </div>;
}
