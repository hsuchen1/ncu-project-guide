/**
 * 全站頂部導覽列（Header）
 * 包含「開工／布告欄」主分頁切換、依登入角色動態組裝的站內通知鈴鐺（支援深層跳轉至指定資源格或媒合面板），
 * 以及會員選單與登入入口。
 */
import { useLive } from '../live/model';
import Modal from './Modal';
import TeamDetails from '../live/TeamDetails';
import { Bell, Layers, Sparkles, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import UserMenu from '../auth/UserMenu';
import { maskName } from '../data/names';
import { scenarios, type Notice } from '../data/scenarios';
import type { ScenarioId } from '../data/workbench';
import { useDemo } from '../state/DemoContext';
import InviteModal, { PARTNER_APPLICATION_ID, partnerCandidate } from './InviteModal';

export type Page = 'project-plan' | 'explore' | 'pick' | 'workbench' | 'bulletin-board' | 'profile';
export const planPages: Page[] = ['project-plan', 'explore', 'pick', 'workbench'];

type Item = Notice & { scenario?: ScenarioId; invite?: boolean; liveId?:string; applicationId?:string };


/** Builds the bell list for whichever demo login is active; matching events appear on both sides. */
function useNotifications(): Item[] {
  const live = useLive();
  const { account, accounts } = useAuth();
  const { scenario, invites, reviews, boardApplications } = useDemo();
  if (live) return [...live.invitations.filter(i => i.recipient === live.userId || i.status !== 'pending').map(i => ({
    id:i.id+'-'+i.status, liveId:i.id, category:'people', page:'workbench',
    title:i.status === 'pending' ? '收到合作邀請' : (i.sender === live.userId ? '對方' : '你') + (i.status === 'accepted' ? '已接受合作邀請' : '已婉拒合作邀請'),
    meta:i.message,
  } as Item)), ...live.applications.filter(r=>r.sender!==live.userId || r.status!=='pending').map(r=>({
    id:'apply-'+r.id+'-'+r.status, applicationId:r.id, category:'people', page:'workbench',
    title:r.status==='pending'?'收到加入申請':(r.sender===live.userId?'你的加入申請':'加入申請')+(r.status==='accepted'?'已獲接受':'已被婉拒'),
    meta:r.message,
  } as Item))];
  const hakka = scenarios.hakka.title;
  const inviteStatus = invites[partnerCandidate.id];
  const application = boardApplications.find(item => item.id === PARTNER_APPLICATION_ID);
  const review = application ? reviews[application.id] : undefined;
  if (account === 'partner') {
    const items: Item[] = [];
    if (inviteStatus) items.push({
      id: `invite-${inviteStatus}`, category: 'people', page: 'workbench', invite: true,
      title: inviteStatus === 'invited' ? `${maskName(accounts.owner.name)}邀請你加入「${hakka}」` : inviteStatus === 'accepted' ? `你已加入「${hakka}」，可查看聯絡方式` : `你已婉拒「${hakka}」的邀請`,
      meta: inviteStatus === 'invited' ? '程式與 AI 串接・符合你的技能・剛剛' : `${hakka}・剛剛`,
    });
    if (review) items.push({ id: `application-${review}`, category: 'people', page: review === 'accepted' ? 'workbench' : 'bulletin-board', scenario: review === 'accepted' ? 'hakka' : undefined, title: review === 'accepted' ? `${accounts.owner.name}接受了你的加入申請` : `「${hakka}」婉拒了你的加入申請`, meta: review === 'accepted' ? '已交換聯絡方式・剛剛' : '剛剛' });
    items.push(
      { id: 'partner-skill', category: 'people', page: 'bulletin-board', title: '布告欄有專案正在找「Python」與 AI 串接', meta: '依你的個人檔案推薦・今天' },
      { id: 'partner-contest', category: 'award', page: 'bulletin-board', title: 'AI 創新應用挑戰賽 12/30 提案截止', meta: '可跨系組隊・昨天' },
    );
    return items;
  }
  const matchingEvents: Item[] = [];
  if (inviteStatus === 'accepted' || inviteStatus === 'declined') matchingEvents.push({
    id: `owner-invite-${inviteStatus}`, category: 'people', page: 'workbench', scenario: 'hakka', target: { key: 'matching' },
    title: inviteStatus === 'accepted' ? `${accounts.partner.name}接受了你的邀請，已交換聯絡方式` : `${maskName(accounts.partner.name)}婉拒了你的邀請`, meta: `${hakka}・剛剛`,
  });
  if (application && !review) matchingEvents.push({ id: 'owner-application', category: 'people', page: 'workbench', scenario: 'hakka', target: { key: 'matching' }, title: `${inviteStatus === 'accepted' ? application.name : maskName(application.name)}申請加入「${hakka}」`, meta: `${application.dept}・剛剛` });
  return [...matchingEvents, ...scenario.notifications];
}

function NotificationMenu({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const { signedIn, notify } = useAuth();
  const live = useLive();
  const [selected,setSelected] = useState('');
  const [replying,setReplying] = useState(false);
  const invitation = live?.invitations.find(i=>i.id===selected);
  const application = live?.applications.find(r=>'apply-'+r.id===selected);
  const request = invitation || application;
  const team = live?.collaborations.find(t=>t.project_id===request?.project_id && t.partner_id===(invitation?.recipient || application?.sender));
  const { jumpToResource, setScenario, scenario } = useDemo();
  const notifications = useNotifications();
  const [open, setOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try { return new Set(live ? JSON.parse(localStorage.getItem('ncu.notify.'+live.userId) || '[]') : []); } catch { return new Set(); }
  });
  useEffect(()=>{ if(live) localStorage.setItem('ncu.notify.'+live.userId,JSON.stringify([...readIds])); },[readIds,live?.userId]);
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
        {!signedIn ? <p className="notify-empty">登入後可收到組隊邀請、加入申請與時程截止提醒。</p>
          : !notifications.length ? <p className="notify-empty">目前沒有新的合作通知。</p> : notifications.map(item => {
            const isUnread = !readIds.has(item.id);
            return <button type="button" key={item.id} className={`notify-item c-${item.category}${isUnread ? ' is-unread' : ''}`} onClick={() => {
              setReadIds(previous => new Set(previous).add(item.id));
              setOpen(false);
              if (item.applicationId) { setSelected('apply-'+item.applicationId); return; }
              if (item.liveId) { setSelected(item.liveId); return; }
              if (item.invite) { setInviteOpen(true); return; }
              if (item.scenario && item.scenario !== scenario.id) setScenario(item.scenario);
              if (item.target) jumpToResource(item.target.key, item.target.draft);
              onNavigate(item.page);
            }}>
              <span className="res-dot" aria-hidden="true" />
              <span><strong>{item.title}</strong><small>{item.meta}</small></span>
              {isUnread && <i className="notify-pip" aria-label="未讀" />}
            </button>;
          })}
      </div>}
      {request && live && <Modal title={application?'加入申請':'合作邀請'} eyebrow="找隊友" onClose={()=>setSelected('')}>
        <p>{request.message}</p>
        {request.status==='pending' && <p>接受後，雙方可查看彼此在個人檔案填寫的姓名與聯絡方式。</p>}
        {team && request.status==='accepted' && <TeamDetails team={team}/>}
        {request.status === 'pending' ? <div className="dialog-actions">{(['accepted','declined'] as const).map(status =>
          <button key={status} type="button" disabled={replying} className={'board-button '+(status==='accepted'?'dark':'ghost')} onClick={async ()=>{
            setReplying(true);
            try { await (application ? live.reviewApplication(application.id,status) : live.respond(request.id,status));setReadIds(previous=>new Set(previous).add(selected+'-'+status));if(status==='declined') setSelected(''); } catch(e){ notify(e instanceof Error?e.message:'回覆失敗'); } finally {setReplying(false);}
          }}>{(status==='accepted'?'接受':'婉拒')+(application?'申請':'邀請')}</button>)}</div> : <strong>{request.status==='accepted'?'已接受':'已婉拒'}</strong>}
      </Modal>}
      {inviteOpen && <InviteModal onClose={() => setInviteOpen(false)} />}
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
