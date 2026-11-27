import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { bulletinProjects, type BulletinProject, type OpenProject } from '../data/bulletinProjects';
import ProjectCard from './ProjectCard';
import { HandoffModal, JoinApplicationModal, ProjectDetailModal } from './ProjectModals';
import './bulletin-board.css';

type Filter = 'all' | 'open' | 'closed';
type ActiveModal = { kind: 'detail'; project: BulletinProject } | { kind: 'application'; project: OpenProject } | null;
const formatCount = (count: number) => String(count).padStart(2, '0');

function BoardFilters({ filter, onFilter, search, onSearch }: {
  filter: Filter; onFilter: (filter: Filter) => void; search: string; onSearch: (search: string) => void;
}) {
  const filters: { key: Filter; label: string }[] = [{ key: 'all', label: '全部' }, { key: 'open', label: '未結案' }, { key: 'closed', label: '已結案' }];
  return (
    <div className="board-toolbar">
      <div className="board-filters" role="group" aria-label="專案狀態篩選">{filters.map(({ key, label }) => <button key={key} type="button" className={filter === key ? 'is-selected' : ''} aria-pressed={filter === key} onClick={() => onFilter(key)}>{label}<span>{formatCount(bulletinProjects.filter(project => key === 'all' || project.status === key).length)}</span></button>)}</div>
      <label className="board-search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="搜尋專案、團隊、技能或資源" placeholder="搜尋專案、技能或資源" value={search} onChange={event => onSearch(event.target.value)} /></label>
    </div>
  );
}

export default function BulletinBoard({ hidden }: { hidden: boolean }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(timeout);
  }, [toast]);
  useEffect(() => { if (hidden) { setModal(null); setToast(''); } }, [hidden]);

  const query = search.trim().toLocaleLowerCase();
  const projects = bulletinProjects.filter(project => (filter === 'all' || project.status === filter)
    && [project.title, project.team, project.summary, ...project.tags.map(tag => tag.label)].join(' ').toLocaleLowerCase().includes(query));
  const save = (project: BulletinProject) => {
    if (saved.has(project.id)) return;
    setSaved(previous => new Set(previous).add(project.id));
    setToast(`已將「${project.title}」加入我的待辦（模擬），僅保留於本次頁面。`);
  };
  const apply = (project: BulletinProject) => {
    if (project.status === 'open' && !project.mine && !pending.has(project.id)) setModal({ kind: 'application', project });
  };
  const submit = (project: OpenProject) => {
    if (project.mine || pending.has(project.id)) return;
    setPending(previous => new Set(previous).add(project.id));
    setModal(null);
    setToast('已送出模擬申請，等待團隊確認');
  };

  return (
    <main className="bulletin-page" hidden={hidden} aria-labelledby="board-title">
      <div className="board-container">
        <div className="board-head">
          <div><p className="board-eyebrow"><span aria-hidden="true">//</span> NCU / BULLETIN BOARD</p><h1 id="board-title" className="board-title">校園<span>布告欄</span></h1><p className="board-subtitle">找到一起開工的夥伴，讓每一份實作經驗被下一組接續。</p></div>
          <aside className="board-archive" aria-label="展示用模擬資料，共七筆；不代表真實招募資訊"><span>PROJECT ARCHIVE / 02</span><span>DEMO DATA · {formatCount(bulletinProjects.length)} RECORDS</span></aside>
        </div>
        <BoardFilters filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} />
        <span className="sr-only" role="status">目前顯示 {projects.length} 個專案</span>
        <div className="project-grid">{projects.map(project => <ProjectCard key={project.id} project={project} pending={pending.has(project.id)} saved={saved.has(project.id)} onDetail={() => setModal({ kind: 'detail', project })} onApply={() => apply(project)} onSave={() => save(project)} />)}</div>
        {projects.length === 0 && <div className="board-empty"><p>找不到符合條件的專案</p><span>試試其他關鍵字，或重設篩選條件。</span><button className="board-button" type="button" onClick={() => { setFilter('all'); setSearch(''); }}>顯示全部專案</button></div>}
        <footer className="board-footer"><span>IDEA / RESOURCE / COLLABORATION / EXPERIENCE</span><span>////&nbsp; NCU INNOVATION HUB</span></footer>
      </div>
      <div className={`board-toast${toast ? ' is-visible' : ''}`} role="status">{toast}</div>
      {modal?.kind === 'detail' && (modal.project.status === 'open' ? <ProjectDetailModal project={modal.project} pending={pending.has(modal.project.id)} onClose={() => setModal(null)} onApply={() => apply(modal.project)} /> : <HandoffModal project={modal.project} saved={saved.has(modal.project.id)} onClose={() => setModal(null)} onSave={() => save(modal.project)} />)}
      {modal?.kind === 'application' && <JoinApplicationModal project={modal.project} onClose={() => setModal(null)} onSubmit={() => submit(modal.project)} />}
    </main>
  );
}
