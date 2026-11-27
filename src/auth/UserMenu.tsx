import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useAuth } from './AuthContext';
import type { Page } from '../components/Header';
import { myProjects } from '../data/workbench';
import { useDemo } from '../state/DemoContext';

export default function UserMenu({ onProfile, onNavigate, onLogout }: { onProfile: () => void; onNavigate: (page: Page) => void; onLogout: () => void }) {
  const { profile } = useAuth();
  const { setProjectTitle, todos } = useDemo();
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
  const openTodos = todos.filter(todo => !todo.done).length;
  return <div className="user-menu-root" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button className="member-trigger" type="button" ref={trigger} aria-label={`${profile.name}，個人選單`} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? menuId : undefined} onClick={() => setOpen(!open)} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}>
      <span className="member-avatar small" aria-hidden="true">{Array.from(profile.name)[0]}</span><span className="member-trigger-name">{profile.name}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div className="user-menu" id={menuId} role="menu" aria-label="個人選單" onKeyDown={event => {
      const buttons = items(); const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus(); }
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    }}>
      <div className="user-menu-summary"><span className="member-avatar" aria-hidden="true">{Array.from(profile.name)[0]}</span><div><strong>{profile.name}</strong><p>{profile.department}</p><small>DEMO MEMBER</small></div></div>
      <p className="user-menu-label">我的專案</p>
      {myProjects.map(project => <button key={project.title} role="menuitem" type="button" className={`user-menu-project c-${project.category}`} onClick={() => select(() => { setProjectTitle(project.title); onNavigate(project.page); })}>
        <span className="res-dot" aria-hidden="true" /><span>{project.title}<small>{project.page === 'workbench' ? `進行中・${openTodos} 件待辦` : project.state}</small></span>
      </button>)}
      <hr className="user-menu-rule" />
      <button role="menuitem" type="button" onClick={() => select(onProfile)}><UserRound size={18} aria-hidden="true" />個人檔案</button>
      <button role="menuitem" type="button" onClick={() => select(onLogout)}><LogOut size={18} aria-hidden="true" />登出</button>
    </div>}
  </div>;
}
