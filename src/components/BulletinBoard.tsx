/**
 * 校園布告欄頁面（`#bulletin-board`）
 * 集中展示「進行中」招募專案與「已結案」經驗交接卡，支援狀態篩選、六類資源色票篩選、
 * 關鍵字搜尋，以及登入者直連工作台、申請加入、聯絡計畫人與交接卡一鍵加入待辦。
 */
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { resourceCategories, type BulletinProject, type OpenProject, type ResourceCategory } from '../data/bulletinProjects';
import { scenarioIds, scenarios } from '../data/scenarios';
import { useAuth } from '../auth/AuthContext';
import type { Page } from './Header';
import { PARTNER_APPLICATION_ID } from './InviteModal';
import { useLive } from '../live/model';
import { useDemo } from '../state/DemoContext';
import ProjectCard from './ProjectCard';
import { ContactModal, HandoffModal, JoinApplicationModal, ProjectDetailModal, type ApplicationValues } from './ProjectModals';
import './bulletin-board.css';

type Filter = 'all' | 'open' | 'closed';
type ResFilter = 'all' | ResourceCategory;
type ActiveModal =
  | { kind: 'detail'; project: BulletinProject }
  | { kind: 'application'; project: OpenProject }
  | { kind: 'contact'; project: BulletinProject }
  | null;
const formatCount = (count: number) => String(count).padStart(2, '0');

function BoardFilters({ projects, filter, onFilter, resFilter, onResFilter, search, onSearch }: {
  projects: BulletinProject[]; filter: Filter; onFilter: (filter: Filter) => void;
  resFilter: ResFilter; onResFilter: (filter: ResFilter) => void;
  search: string; onSearch: (search: string) => void;
}) {
  const filters: { key: Filter; label: string }[] = [{ key: 'all', label: '全部' }, { key: 'open', label: '進行中' }, { key: 'closed', label: '已結案' }];
  return (
    <div className="board-controls">
      <div className="board-toolbar">
        <div className="board-filters" role="group" aria-label="專案狀態篩選">{filters.map(({ key, label }) => <button key={key} type="button" className={filter === key ? 'is-selected' : ''} aria-pressed={filter === key} onClick={() => onFilter(key)}>{label}<span>{formatCount(projects.filter(project => key === 'all' || project.status === key).length)}</span></button>)}</div>
        <label className="board-search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="搜尋專案、團隊、技能或資源" placeholder="搜尋專案、技能或資源" value={search} onChange={event => onSearch(event.target.value)} /></label>
      </div>
      <div className="board-res-filters" role="group" aria-label="資源類別篩選">
        <span className="board-res-label">RESOURCE /</span>
        <button type="button" className={resFilter === 'all' ? 'is-selected' : ''} aria-pressed={resFilter === 'all'} onClick={() => onResFilter('all')}>全部資源</button>
        {(Object.keys(resourceCategories) as ResourceCategory[]).map(key => (
          <button type="button" key={key} className={`c-${key}${resFilter === key ? ' is-selected' : ''}`} aria-pressed={resFilter === key} onClick={() => onResFilter(resFilter === key ? 'all' : key)}>
            <i className="res-dot" aria-hidden="true" />{resourceCategories[key]}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function BulletinBoard({ hidden, onNavigate }: { hidden: boolean; onNavigate?: (page: Page) => void }) {
  const { boardProjects: storedProjects, hasTodo, addTodo, addApplication, setScenario, highlightedBoardId, setHighlightedBoardId } = useDemo();
  const live=useLive();
  const { signedIn, account, profile } = useAuth();
  // "Mine" belongs to the main demo login; the second login (test2) sees those posts as someone else's.
  const ownerTitles = new Set(storedProjects.filter(project => project.status === 'open' && project.mine).map(project => project.title));
  const boardProjects = live ? live.posts : account === 'partner' ? storedProjects.map(project => ({ ...project, mine: false })) : storedProjects;
  const [filter, setFilter] = useState<Filter>('all');
  const [resFilter, setResFilter] = useState<ResFilter>('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState('');
  const [withdrawing, setWithdrawing] = useState<string>();
  async function withdraw(project: BulletinProject) {
    if (!live || !project.mine || withdrawing) return;
    if (!window.confirm(`從布告欄撤下「${project.title}」？工作台專案與既有合作紀錄會保留，之後可以重新刊登。`)) return;
    setWithdrawing(project.id);
    try {
      await live.unpublish(project.id);
      setToast('已從布告欄撤下，可在「我的專案」開啟工作台。');
    } catch (e) {
      setToast(e instanceof Error ? e.message : '撤下失敗，請再試一次。');
    } finally {
      setWithdrawing(undefined);
    }
  }
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(timeout);
  }, [toast]);
  useEffect(() => { if (hidden) { setModal(null); setToast(''); } }, [hidden]);
  useEffect(() => {
    if (hidden || !highlightedBoardId) return;
    setFilter('all');
    setResFilter('all');
    setSearch('');
    const scrollTimer = window.setTimeout(() => {
      document.getElementById(`board-card-${highlightedBoardId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    const clearTimer = window.setTimeout(() => setHighlightedBoardId(null), 2600);
    return () => { window.clearTimeout(scrollTimer); window.clearTimeout(clearTimer); };
  }, [hidden, highlightedBoardId, setHighlightedBoardId]);

  const openWorkbench = (project: BulletinProject) => {
    if (!onNavigate) return;
    if(live){live.choose(project.id);setModal(null);onNavigate('workbench');return;}
    const matched = scenarioIds.find(id => scenarios[id].title === project.title) ?? 'panel';
    setScenario(matched, project.title);
    setModal(null);
    onNavigate('workbench');
  };

  const query = search.trim().toLocaleLowerCase();
  const projects = boardProjects.filter(project =>
    (filter === 'all' || project.status === filter)
    && (resFilter === 'all' || project.tags.some(tag => tag.category === resFilter))
    && [project.title, project.team, project.summary, ...project.tags.map(tag => tag.label)].join(' ').toLocaleLowerCase().includes(query),
  );
  const save = (project: BulletinProject) => {
    const todoId = `board-${project.id}`;
    if (hasTodo(todoId)) return;
    addTodo(todoId, `參考交接卡：${project.title}`, '布告欄經驗');
    setToast(`已將「${project.title}」加入我的待辦，可至專案工作台查看。`);
  };
  const openContact = (project: BulletinProject) => setModal({ kind: 'contact', project });
  const submitContact = async (project: BulletinProject,message:string) => {
    if(live){try{await live.contact(project.id,'contact',message);setModal(null);setToast('訊息已送達');}catch(e){setToast(e instanceof Error?e.message:'送出失敗');}return;}
    setModal(null);
    setToast(`已傳訊給「${project.title}」計畫人（對方同意後才顯示聯絡方式）`);
  };
  const apply = (project: BulletinProject) => {
    if (project.status === 'open' && !project.mine && !pending.has(project.id)) setModal({ kind: 'application', project });
  };
  const submit = async (project: OpenProject, values: ApplicationValues) => {
    if (project.mine || pending.has(project.id)) return;
    if(live){try{await live.contact(project.id,'apply',[values.introduction,values.help,values.availability].join('\n'));}catch(e){setToast(e instanceof Error?e.message:'送出失敗');return;}}
    setPending(previous => new Set(previous).add(project.id));
    setModal(null);
    // A test2 application to the main account's project shows up in that project's matching panel.
    if (account === 'partner' && ownerTitles.has(project.title)) {
      const hours = Number.parseInt(profile.weeklyHours, 10) || 0;
      addApplication({ id: PARTNER_APPLICATION_ID, projectTitle: project.title, name: profile.name, dept: profile.department, year: 2, skills: profile.skills.slice(0, 4), hours, hoursLabel: `每週 ${profile.weeklyHours || '未填'}`, email: profile.email, message: values.help || values.introduction });
    }
    setToast('已送出申請，等待團隊確認');
  };

  return (
    <main className="bulletin-page" hidden={hidden} aria-labelledby="board-title">
      <div className="board-container">
        <div className="board-head">
          <div><p className="board-eyebrow"><span aria-hidden="true">//</span> NCU / BULLETIN BOARD</p><h1 id="board-title" className="board-title">校園<span>布告欄</span></h1><p className="board-subtitle">進行中的專案可以加入；已結案的留下經驗，讓下一組接得起。</p></div>
          <aside className="board-archive" aria-label={`共 ${boardProjects.length} 筆專案`}><span>PROJECT ARCHIVE / 02</span><span>ALL PROJECTS · {formatCount(boardProjects.length)} RECORDS</span></aside>
        </div>
        <BoardFilters projects={boardProjects} filter={filter} onFilter={setFilter} resFilter={resFilter} onResFilter={setResFilter} search={search} onSearch={setSearch} />
        <span className="sr-only" role="status">目前顯示 {projects.length} 個專案</span>
        <div className="project-grid">{projects.map(project => <ProjectCard key={project.id} project={project} pending={pending.has(project.id)} saved={hasTodo(`board-${project.id}`)} highlighted={highlightedBoardId === project.id} withdrawing={!!withdrawing} onUnpublish={live && project.mine ? () => void withdraw(project) : undefined} onDetail={() => setModal({ kind: 'detail', project })} onApply={() => apply(project)} onSave={() => save(project)} onContact={() => openContact(project)} onOpenWorkbench={signedIn && project.mine && onNavigate ? () => openWorkbench(project) : undefined} />)}</div>
        {projects.length === 0 && <div className="board-empty"><p>找不到符合條件的專案</p><span>試試其他關鍵字，或重設篩選條件。</span><button className="board-button" type="button" onClick={() => { setFilter('all'); setResFilter('all'); setSearch(''); }}>顯示全部專案</button></div>}
        <footer className="board-footer"><span>IDEA / RESOURCE / COLLABORATION / EXPERIENCE</span><span>////&nbsp; NCU INNOVATION HUB</span></footer>
      </div>
      <div className={`board-toast${toast ? ' is-visible' : ''}`} role="status">{toast}</div>
      {modal?.kind === 'detail' && (modal.project.status === 'open'
        ? <ProjectDetailModal project={modal.project} pending={pending.has(modal.project.id)} onClose={() => setModal(null)} onApply={() => apply(modal.project)} onContact={() => openContact(modal.project)} onOpenWorkbench={signedIn && modal.project.mine && onNavigate ? () => openWorkbench(modal.project) : undefined} />
        : <HandoffModal project={modal.project} saved={hasTodo(`board-${modal.project.id}`)} onClose={() => setModal(null)} onSave={() => save(modal.project)} onContact={() => openContact(modal.project)} />)}
      {modal?.kind === 'application' && <JoinApplicationModal project={modal.project} onClose={() => setModal(null)} onSubmit={values => submit(modal.project, values)} />}
      {modal?.kind === 'contact' && <ContactModal project={modal.project} onClose={() => setModal(null)} onSubmit={message => submitContact(modal.project,message)} />}
    </main>
  );
}
