/**
 * 校園布告欄專案卡片與共用操作按鈕（ResourceTags／ApplicationButton／TodoButton）
 * 依專案狀態（進行中招募／已結案交接卡）與擁有者身分切換卡片色票與對應行動按鈕。
 */
import { ArrowRight, Check, Mail, Plus } from 'lucide-react';
import { resourceCategories, type BulletinProject, type OpenProject, type ResourceTag } from '../data/bulletinProjects';

export function ResourceTags({ tags }: { tags: ResourceTag[] }) {
  return <div className="resource-tags">{tags.map(tag => <span className={`resource-tag tag-${tag.category}`} key={tag.label} title={resourceCategories[tag.category]}>{tag.label}</span>)}</div>;
}

export function ApplicationButton({ project, pending, onApply }: { project: OpenProject; pending: boolean; onApply: () => void }) {
  if (project.mine) return null;
  return <button className="board-button apply-btn" type="button" disabled={pending} onClick={onApply}>{pending ? <><Check aria-hidden="true" />等待確認</> : <>申請加入<ArrowRight aria-hidden="true" /></>}</button>;
}

export function TodoButton({ saved, onSave, fullLabel = false }: { saved: boolean; onSave: () => void; fullLabel?: boolean }) {
  return <button className="board-button" type="button" disabled={saved} onClick={onSave}>{saved ? <><Check aria-hidden="true" />已加入待辦</> : <><Plus aria-hidden="true" />{fullLabel ? '加入我的待辦' : '加入待辦'}</>}</button>;
}

export default function ProjectCard({ project, pending, saved, highlighted = false, onDetail, onApply, onSave, onContact, onOpenWorkbench, onUnpublish, withdrawing }: {
  project: BulletinProject; pending: boolean; saved: boolean; highlighted?: boolean;
  onDetail: () => void; onApply: () => void; onSave: () => void; onContact: () => void; onOpenWorkbench?: () => void;
  onUnpublish?: () => void; withdrawing?: boolean;
}) {
  const open = project.status === 'open';
  const lead = project.tags[0]?.category || 'exp';
  return (
    <article id={`board-card-${project.id}`} className={`project-card c-${lead}${open ? '' : ' is-closed'}${highlighted ? ' is-highlighted' : ''}`} aria-labelledby={`project-${project.id}`}>
      <div className="project-card-content">
        <div className="card-top">
          <span className={`project-status ${open ? 'is-open' : ''}`}>{open ? '進行中' : '已結案'}</span>
          {project.mine && <span className="project-mine">我的專案</span>}
          <span className="project-number" title={project.id}>PROJECT / {/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(project.id) ? project.id.slice(0, 8) : project.id}</span>
        </div>
        <h2 id={`project-${project.id}`}>{project.title}</h2>
        <p className="project-team">{project.team}<span>・</span>{open ? project.collaboration === 'help' ? '短時協助・30 分鐘' : '正式組隊' : '實作經驗'}</p>
        <p className="project-summary">{project.summary}</p>
        {open && project.conditions && <p className="project-conditions"><span>條件</span>{project.conditions.join('・')}</p>}
        <div className="card-resources"><p>{open ? '缺少的技能／資源' : '當時用到的資源'}</p><ResourceTags tags={project.tags} /></div>
        <div className="project-meta"><span>{open ? '截止' : '結案'} {project.date}</span><span>團隊 {project.members}{open && ` / ${project.targetMembers}`} 人</span></div>
        <div className="card-actions">
          {open
            ? <><ApplicationButton project={project} pending={pending} onApply={onApply} />{onOpenWorkbench && <button className="board-button dark" type="button" onClick={onOpenWorkbench}>開啟工作台<ArrowRight aria-hidden="true" /></button>}<button className="board-button" type="button" onClick={onDetail}>查看計畫{project.mine && !onOpenWorkbench && <ArrowRight aria-hidden="true" />}</button></>
            : <><button className="board-button dark" type="button" onClick={onDetail}>查看交接卡<ArrowRight aria-hidden="true" /></button><TodoButton saved={saved} onSave={onSave} />{!project.mine && <button className="board-button ghost" type="button" onClick={onContact}><Mail aria-hidden="true" />聯絡計畫人</button>}</>}
          {onUnpublish && <button type="button" className="board-button ghost" onClick={onUnpublish} disabled={withdrawing}>{withdrawing?'撤下中…':'撤下刊登'}</button>}
        </div>
      </div>
    </article>
  );
}
