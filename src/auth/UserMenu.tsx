import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut, Trash2, UserRound } from 'lucide-react';
import Modal from '../components/Modal';
import TeamDetails from '../live/TeamDetails';
import { useLive } from '../live/model';
import { useAuth } from './AuthContext';
import type { Page } from '../components/Header';
import type { ScenarioId } from '../data/workbench';
import { PARTNER_APPLICATION_ID, partnerCandidate } from '../components/InviteModal';
import { useDemo, type UserProjectEntry } from '../state/DemoContext';

const lead: Record<ScenarioId, string> = { pingpong: 'equip', hakka: 'people', vote: 'learn', reaction: 'learn', quiz: 'learn', panel: 'equip' };

export default function UserMenu({ onProfile, onNavigate, onLogout }: { onProfile: () => void; onNavigate: (page: Page) => void; onLogout: () => void }) {
  const live = useLive();
  const { profile, account, notify } = useAuth();
  const { setScenario, scenario, projectTitle, invites, reviews, userProjects } = useDemo();
  // The invited classmate only sees the project after joining it.
  const joined = invites[partnerCandidate.id] === 'accepted' || reviews[PARTNER_APPLICATION_ID] === 'accepted';
  const projects: UserProjectEntry[] = live ? live.projects.map(p => ({key:p.id,scenario:'panel',title:p.brief.split('\n')[0],state:p.plan?'雲端專案':'草稿'})) : account === 'partner'
    ? joined ? [{ key: 'hakka:客語導讀系統', scenario: 'hakka', title: '客語導讀系統', state: '已加入・程式與 AI 串接' }] : []
    : userProjects;
  const [open, setOpen] = useState(false);
  const [sharedId,setSharedId] = useState('');
  const joinedProjects = live?.collaborations.filter(t=>t.partner_id===live.userId) || [];
  const shared = joinedProjects.find(t=>t.project_id===sharedId);
  const [deleting, setDeleting] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const items = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') || []);
  useEffect(() => {
    if (!open) { setDeleting(false); return; }
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    items()[0]?.focus();
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const select = (action: () => void) => { setOpen(false); trigger.current?.focus(); action(); };
  async function remove(entry: UserProjectEntry) {
    if (!live || live.busy) return;
    if (!window.confirm(`永久刪除「${entry.title}」？\n專案計畫、AI 對話、布告欄刊登及相關邀請與申請都會一併刪除。此操作無法復原。`)) return;
    const current = entry.key === live.project?.id;
    try {
      await live.deleteProject(entry.key);
      setOpen(false);
      if (current) onNavigate('project-plan');
      notify('已刪除專案「' + entry.title + '」');
    } catch (error) { notify(error instanceof Error ? error.message : '無法刪除專案'); }
  }
  return <div className="user-menu-root" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button className="member-trigger" type="button" ref={trigger} aria-label={`${profile.name}，個人選單`} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? menuId : undefined} onClick={() => setOpen(!open)} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}>
      <span className="member-avatar small" aria-hidden="true">{Array.from(profile.name)[0]}</span><span className="member-trigger-name">{profile.name}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div className="user-menu" id={menuId} role="menu" aria-label="個人選單" onKeyDown={event => {
      const buttons = items(); const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus(); }
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    }}>
      <div className="user-menu-summary"><span className="member-avatar" aria-hidden="true">{Array.from(profile.name)[0]}</span><div><strong>{profile.name}</strong><p>{profile.department}</p><small>NCU MEMBER</small></div></div>
      <p className="user-menu-label">{deleting ? '選擇要刪除的專案' : '我的專案'}</p>
      {projects.length === 0 && !joinedProjects.length && <p className="user-menu-empty">{live ? '還沒有專案，可從首頁開始規劃。' : '還沒有加入的專案；接受邀請後會出現在這裡。'}</p>}
      {projects.map(project => deleting ? <button key={project.key} type="button" role="menuitem" className="project-delete" disabled={live?.busy} onClick={() => void remove(project)}><Trash2 size={16} />刪除「{project.title}」</button> : <button key={project.key} role="menuitem" type="button" aria-current={(live ? project.key === live.project?.id : project.scenario === scenario.id && project.title === projectTitle) ? 'true' : undefined} className={`user-menu-project c-${lead[project.scenario]}`} onClick={() => select(() => { if (live) {live.choose(project.key);const row=live.projects.find(p=>p.id===project.key);onNavigate(row?.plan?'workbench':row?.workflow?.mode==='res'&&!row.workflow.draft?.answers?.goal?'pick':'explore');} else {setScenario(project.scenario, project.title);onNavigate('workbench');} })}>
        <span className="res-dot" aria-hidden="true" /><span>{project.title}<small>{project.state}</small></span>
      </button>)}
      {!deleting && joinedProjects.map(t=><button key={t.project_id} role="menuitem" className="user-menu-project c-people" onClick={()=>select(()=>setSharedId(t.project_id))}><span className="res-dot"/><span>{t.title}<small>已加入 · 合作專案</small></span></button>)}
      {live && projects.length > 0 && <button role="menuitem" type="button" disabled={live.busy} onClick={()=>setDeleting(!deleting)}><Trash2 size={16} />{deleting ? '取消刪除' : '刪除專案…'}</button>}
      <hr className="user-menu-rule" />
      <button role="menuitem" type="button" onClick={() => select(onProfile)}><UserRound size={18} aria-hidden="true" />個人檔案</button>
      <button role="menuitem" type="button" onClick={() => select(onLogout)}><LogOut size={18} aria-hidden="true" />登出</button>
    </div>}
    {shared && <Modal title="已加入的專案" eyebrow="我的專案" onClose={()=>setSharedId('')}><TeamDetails team={shared}/></Modal>}
  </div>;
}
