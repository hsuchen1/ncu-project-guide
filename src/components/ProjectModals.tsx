/**
 * 布告欄與工作台共用的專案互動彈窗集合：
 * - `ProjectDetailModal`：進行中專案完整計畫與進度檢視
 * - `HandoffModal`：已結案專案經驗交接卡（含 CC BY 4.0 授權與附件清單）
 * - `JoinApplicationModal`：申請加入招募表單（雙向同意前隱藏聯絡方式）
 * - `ContactModal`：聯絡計畫人站內訊息表單
 */
import { ArrowRight, Check, FileText, Mail } from 'lucide-react';
import { useState } from 'react';
import { resourceCategories, type BulletinProject, type ClosedProject, type OpenProject, type ResourceCategory } from '../data/bulletinProjects';
import Modal from './Modal';
import { ApplicationButton, ResourceTags, TodoButton } from './ProjectCard';

const shortCategoryNames: Record<ResourceCategory, string> = {
  people: '人才', learn: '學習', equip: '設備', space: '空間', award: '競賽', exp: '經驗',
};

export function ProjectDetailModal({ project, pending, onClose, onApply, onContact, onOpenWorkbench }: {
  project: OpenProject; pending: boolean; onClose: () => void; onApply: () => void; onContact?: () => void; onOpenWorkbench?: () => void;
}) {
  const counts = project.resourceCounts;
  return (
    <Modal title={project.title} eyebrow={`PROJECT PLAN / ${project.id}`} onClose={onClose}>
      <p className="dialog-byline">{project.team} {project.mine && <span className="project-mine">我的專案</span>}</p>
      <div className="document-meta"><span>截止 {project.date}</span><span>團隊 {project.members} / {project.targetMembers} 人</span><span>{project.collaboration === 'help' ? '短時技術協助' : '正式組隊'}</span>{project.conditions && <span>條件：{project.conditions.join('・')}</span>}</div>
      <div className="document-columns">
        <section className="document-section"><h3>專案目標</h3><p>{project.goal}</p></section>
        <section className="document-section"><h3>預期成果</h3><p>{project.outcome}</p></section>
      </div>
      <section className="document-section"><h3>目前進度</h3><p>{project.progress}</p></section>
      <section className="document-section"><h3>實作路徑與任務</h3><ol className="project-steps">{project.steps.map((step, index) => <li key={step.title}><span className={`step-marker${step.done ? ' done' : ''}`}>{step.done ? <Check size={14} aria-hidden="true" /> : String(index + 1).padStart(2, '0')}</span><span>{step.title}</span><small>{step.done ? '已完成' : '待完成'}</small></li>)}</ol></section>
      {counts && <section className="document-section"><h3>資源摘要</h3><div className="resource-tags">{(Object.keys(resourceCategories) as ResourceCategory[]).filter(key => (counts[key] ?? 0) > 0).map(key => <span key={key} className={`resource-tag tag-${key}`}>{shortCategoryNames[key]} {counts[key]}</span>)}</div></section>}
      <div className="document-columns">
        <section className="document-section"><h3>現有資源</h3><ul className="document-list">{project.existingResources.map(resource => <li key={resource}>{resource}</li>)}</ul></section>
        <section className="document-section"><h3>缺少的技能／資源</h3><ResourceTags tags={project.tags} /></section>
      </div>
      <section className="document-section collaboration-section"><h3>需要協助的具體工作</h3><p>{project.helpNeeded}</p><p className="commitment">預計投入：{project.commitment}</p></section>
      <div className="dialog-actions">
        {project.mine
          ? <>{onOpenWorkbench && <button className="board-button orange" type="button" onClick={onOpenWorkbench}>前往專案工作台<ArrowRight aria-hidden="true" /></button>}<span className="demo-note">這是你的專案，不需要向自己申請。</span></>
          : <><ApplicationButton project={project} pending={pending} onApply={onApply} />{onContact && <button className="board-button" type="button" onClick={onContact}><Mail aria-hidden="true" />聯絡計畫人</button>}</>}
        <button className="board-button" type="button" onClick={onClose}>返回布告欄</button>
      </div>
    </Modal>
  );
}

export function HandoffModal({ project, saved, onClose, onSave, onContact, closeLabel = '返回布告欄' }: {
  project: ClosedProject; saved: boolean; onClose: () => void; onSave: () => void; onContact?: () => void; closeLabel?: string;
}) {
  const sections = [
    ['實際用了什麼', project.handoff.used],
    ['哪一步卡最久', project.handoff.challenge],
    ['重做會怎麼改', project.handoff.improve],
  ];
  return (
    <Modal title={project.title} eyebrow={`EXPERIENCE HANDOFF / ${project.id}`} onClose={onClose}>
      <p className="dialog-byline">{project.team} · 專案交接紀錄</p>
      <div className="document-meta"><span>結案 {project.date}</span><span>原團隊 {project.members} 人</span><span>已結案</span></div>
      <section className="document-section"><h3>專案成果</h3><p>{project.outcome}</p></section>
      <div className="handoff-sections">{sections.map(([title, content], index) => <section className="handoff-section" key={title}><span className="handoff-number">0{index + 1}</span><div><h3>{title}</h3><p>{content}</p></div></section>)}</div>
      <section className="document-section"><h3>附件清單</h3><p className="demo-note">附件由原團隊上傳，可聯絡計畫人索取完整檔案。</p><ul className="attachment-list">{project.handoff.attachments.map(name => <li key={name}><FileText size={18} aria-hidden="true" /><span>{name}</span><small>{name.split('.').pop()?.toUpperCase()}</small></li>)}</ul></section>
      <section className="document-section"><h3>資源與剩餘材料</h3><ResourceTags tags={project.tags} /><p>{project.handoff.remaining}</p></section>
      <section className="document-section"><h3>適用條件</h3><p>{project.handoff.conditions}</p><p className="demo-note">資源查核日期：{project.handoff.checkedAt}。實際資格、費用與檔期請以官方公告為準。</p></section>
      <div className="handoff-license"><span>署名：{project.team}</span><span>授權：CC BY 4.0 · 可見範圍：公開</span></div>
      <div className="dialog-actions">
        <TodoButton saved={saved} onSave={onSave} fullLabel />
        {onContact && <button className="board-button" type="button" onClick={onContact}><Mail aria-hidden="true" />聯絡計畫人</button>}
        <button className="board-button" type="button" onClick={onClose}>{closeLabel}</button>
      </div>
      {saved && <p className="demo-note" role="status">已將這份經驗加入我的待辦，可在專案工作台查看。</p>}
    </Modal>
  );
}

export type ApplicationValues = { help: string; availability: string; introduction: string };
export function JoinApplicationModal({ project, onClose, onSubmit }: {
  project: OpenProject; onClose: () => void; onSubmit: (values: ApplicationValues) => void;
}) {
  return (
    <Modal title="申請加入" eyebrow={`APPLICATION / ${project.id}`} onClose={onClose}>
      <p className="application-project">{project.title}<span>{project.team}</span></p>
      <p className="demo-note application-notice">送出後，團隊會在通知中看到你的申請；雙方都同意後才會交換聯絡方式。</p>
      <form className="application-form" onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); onSubmit({ help: String(data.get('help') || ''), availability: String(data.get('availability') || ''), introduction: String(data.get('introduction') || '') }); }}>
        {project.conditions && <p className="demo-note">招募條件：{project.conditions.join('・')}；程式會依你的個人檔案核對。</p>}
        <label>我可以提供的協助 <span>必填</span><textarea name="help" required maxLength={1000} rows={3} placeholder="例如：製作前端畫面、協助接線或活動宣傳" /></label>
        <label>可投入的時間 <span>必填</span><input name="availability" required maxLength={150} placeholder="例如：每週三晚上 2 小時" /></label>
        <label>自我介紹或補充說明 <span>選填</span><textarea name="introduction" maxLength={1500} rows={3} placeholder="簡單介紹你的相關經驗或想一起嘗試的事" /></label>
        <div className="dialog-actions"><button className="board-button orange" type="submit">確認送出申請</button><button className="board-button" type="button" onClick={onClose}>取消</button></div>
      </form>
    </Modal>
  );
}

export function ContactModal({ project, onClose, onSubmit }: {
  project: BulletinProject; onClose: () => void; onSubmit: (message:string) => void;
}) {
  const defaultMsg = project.status === 'closed'
    ? `你們好！我們正在做類似的專案，看到「${project.title}」的交接卡很有幫助，想請教你們當時實作與測試的細節（或剩料領取方式），方便聊聊嗎？`
    : `你們好！我們在布告欄看到「${project.title}」，對這個題目很有興趣，想先了解目前的分工與時程細節。`;
  const [message, setMessage] = useState(defaultMsg);
  return (
    <Modal title="聯絡計畫人" eyebrow={`MESSAGE / ${project.id}`} onClose={onClose}>
      <p className="application-project">{project.title}<span>{project.team}</span></p>
      <p className="demo-note application-notice">訊息會送到計畫人的通知；雙方同意後系統才會交換聯絡方式。</p>
      <form className="application-form" onSubmit={event => { event.preventDefault(); onSubmit(message); }}>
        <label>想問計畫人的內容 <span>必填</span><textarea name="message" required maxLength={1000} rows={4} value={message} onChange={event => setMessage(event.target.value)} /></label>
        <div className="dialog-actions"><button className="board-button orange" type="submit"><Mail aria-hidden="true" />送出訊息</button><button className="board-button" type="button" onClick={onClose}>取消</button></div>
      </form>
    </Modal>
  );
}
