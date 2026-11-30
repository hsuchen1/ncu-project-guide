import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight, BookMarked, Bookmark, BookOpen, Building2, Check, ChevronDown, ChevronUp,
  ChevronsRight, ClipboardPaste, Clock, Copy, Download, ExternalLink, Eye, FileSpreadsheet,
  FileText, Flag, HelpCircle, Mail, Minimize2, Paperclip, PencilLine, Pin, Plus, Save, Send,
  SlidersHorizontal, Sparkles, Sun, Trophy, Users, Wallet, Wrench, X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import type { Page } from '../components/Header';
import Modal from '../components/Modal';
import { ContactModal, HandoffModal } from '../components/ProjectModals';
import WorkflowStepper from '../components/WorkflowStepper';
import type { BulletinProject, ClosedProject, ResourceCategory } from '../data/bulletinProjects';
import type { Field } from '../data/exploration';
import {
  approaches, borrowRules, flow, identities, quickPrompts, resourceGroups, sampleReply, sentInquiry,
  teacherMail, textDrafts, wideDrafts,
  type Action, type ActionIcon, type ApproachId, type DraftId, type FlowNode, type Identity, type Info, type ResGroup, type ResItem, type Status,
} from '../data/workbench';
import { useDemo } from '../state/DemoContext';
import { useExploration } from '../state/ExplorationContext';
import LockedPanel from './LockedPanel';
import './workbench.css';

const groupIcons: Record<ResourceCategory, typeof Users> = { people: Users, learn: BookOpen, equip: Wrench, space: Building2, award: Trophy, exp: BookMarked };
const actionIcons: Record<ActionIcon, typeof Mail> = {
  mail: Mail, pin: Pin, form: FileSpreadsheet, plus: Plus, book: BookMarked,
  reply: ClipboardPaste, eye: Eye, file: FileText, users: Users, bookmark: Bookmark,
};
const statusIcons: Record<Status, typeof Check> = { ok: Check, wait: HelpCircle, no: X, pending: Clock };
const confirmedFieldLabels: Partial<Record<Field, string>> = {
  goal: '目標', outcome: '交付', must: '必要功能', venue: '場地', risk: '策略',
};

type Msg = { id: number; role: 'ai' | 'me'; text: string; options?: string[]; step?: string; used?: boolean };
type MailVariant = 'default' | 'formal' | 'short';

function rich(text: string): ReactNode {
  return text.split('\n').map((line, lineIndex) => <Fragment key={lineIndex}>{lineIndex > 0 && <br />}{line.split(/\*\*(.+?)\*\*/g).map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : part)}</Fragment>);
}
const gmailUrl = (subject: string, body: string) => `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

function StatusBadge({ status, label, className = '' }: { status: Status; label: string; className?: string }) {
  const Icon = statusIcons[status];
  return <span className={`st st-${status}${className ? ` ${className}` : ''}`}><Icon aria-hidden="true" />{label}</span>;
}

function InfoModal({ info, onClose }: { info: Info; onClose: () => void }) {
  return <Modal title={info.title} eyebrow={`${info.eyebrow} · DEMO DATA`} onClose={onClose}>
    <ul className="info-list">{info.lines.map(line => <li key={line}>{line}</li>)}</ul>
    {info.source && <p className="demo-note">來源：{info.source}。實際資格、費用與檔期請以官方公告為準。</p>}
    <div className="dialog-actions"><button className="board-button" type="button" onClick={onClose}>返回工作台</button></div>
  </Modal>;
}

export default function Workbench({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const { signedIn, notify, profile } = useAuth();
  const {
    projectTitle, todos, addTodo, toggleTodo, removeTodo, hasTodo, publishProject,
    boardProjects, plan, aiQueue, consumeAi, resourceTarget, clearResourceTarget,
  } = useDemo();
  const { state: exploreState } = useExploration();
  const confirmed = exploreState.confirmed;
  const confirmedAnswers = confirmed?.answers || {};

  const [selected, setSelected] = useState<string | null>(null);
  const [openDrafts, setOpenDrafts] = useState<Set<DraftId>>(new Set());
  const [revealed, setRevealed] = useState<Set<ResourceCategory>>(new Set());
  const [searching, setSearching] = useState<ResourceCategory | null>(null);
  const [flashKey, setFlashKey] = useState<ResourceCategory | null>(null);
  const [approach, setApproach] = useState<ApproachId>('fast');
  const [compareOpen, setCompareOpen] = useState(false);
  const [threeDay, setThreeDay] = useState(false);
  const [ident, setIdent] = useState<Identity>('group');
  const [mailVariant, setMailVariant] = useState<MailVariant>('default');
  const [mail, setMail] = useState({ subject: teacherMail.subject, body: teacherMail.default });
  const [texts, setTexts] = useState(textDrafts);
  const [form, setForm] = useState({ name: '互動展板試玩展', org: identities.group.org, date: '2026/12/11（五）13:00–17:00', people: '約 60 人（流動）', setup: '展板 1 座、桌子 2 張、插座 1 組' });
  const [reply, setReply] = useState('');
  const [replyApplied, setReplyApplied] = useState(false);
  const [nodeNotes, setNodeNotes] = useState<Record<string, string>>({});
  const [dockOpen, setDockOpen] = useState(true);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [chat, setChat] = useState('');
  const [todoOpen, setTodoOpen] = useState(false);
  const [newTodo, setNewTodo] = useState('');
  const [info, setInfo] = useState<Info | null>(null);
  const [handoff, setHandoff] = useState<ClosedProject | null>(null);
  const [contactProject, setContactProject] = useState<BulletinProject | null>(null);
  const msgId = useRef(0);
  const msgList = useRef<HTMLDivElement>(null);
  const chatFile = useRef<HTMLInputElement>(null);
  const todoInput = useRef<HTMLInputElement>(null);

  const push = (role: Msg['role'], text: string, options?: string[], step?: string) => setMessages(previous => [...previous, { id: ++msgId.current, role, text, options, step }]);
  const later = (fn: () => void, delay = 450) => window.setTimeout(fn, delay);

  useEffect(() => {
    const initial: Msg[] = [];
    const add = (role: Msg['role'], text: string, options?: string[], step?: string) => initial.push({ id: ++msgId.current, role, text, options, step });
    if (plan.prompt) add('me', plan.prompt);
    if (plan.files.length) add('me', `已附上文件：${plan.files.join('、')}`);
    const deadlineText = confirmedAnswers.deadline || '兩週';
    const budgetText = confirmedAnswers.budget || 'NT$1,500';
    add('ai', `我把「${deadlineText}、${budgetText} 的${projectTitle}」拆成 5 個任務，左邊 6 格是找到的資源。`);
    if (confirmedAnswers.must) {
      add('ai', `已套用你在方向確認勾選的必要功能：**${confirmedAnswers.must}**。\n接著確認會影響場地申請的條件：**展出場地由誰主辦？**`, ['一般學生小組', '社團主辦', '還沒安排'], 'host');
    } else {
      add('ai', '先確認一件會影響做法的事：\n**多區互動是驗收條件，還是可以先做一區試作？**', ['一定要多區', '先做一區試作', '還不確定'], 'multi');
    }
    setMessages(initial);
    setNodeNotes({});
    setThreeDay(false);
    // Reset only when a new plan or confirmed exploration snapshot is published.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.version, exploreState.revision]);
  useEffect(() => { if (aiQueue.length) { aiQueue.forEach(text => push('ai', text)); consumeAi(); setDockOpen(true); } }, [aiQueue]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { msgList.current?.scrollTo({ top: msgList.current.scrollHeight }); }, [messages]);

  // Deep-link from header notifications to a specific resource card & draft.
  useEffect(() => {
    if (hidden || !signedIn || !resourceTarget) return;
    const { key, draft } = resourceTarget;
    clearResourceTarget();
    setSelected(null);
    if (draft) toggleDraft(draft, true);
    setFlashKey(key);
    window.setTimeout(() => document.getElementById(`r-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    const timer = window.setTimeout(() => setFlashKey(null), 1800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, signedIn, resourceTarget?.version]);

  const changeIdent = (next: Identity) => { setIdent(next); setForm(previous => ({ ...previous, org: identities[next].org })); };
  const toggleDraft = (draft: DraftId, force?: boolean) => setOpenDrafts(previous => { const next = new Set(previous); const open = force ?? !next.has(draft); if (open) next.add(draft); else next.delete(draft); return next; });
  const copy = (text: string, message = '已複製，可以貼到 Gmail 自行寄出') => { navigator.clipboard?.writeText(text).catch(() => undefined); notify(message); };
  const todo = (id: string, text: string, source: string) => notify(addTodo(id, text, source) ? `已加入我的待辦：${text}` : '這件事已經在待辦裡了');

  const applyThreeDay = (enabled: boolean) => {
    setThreeDay(enabled);
    if (enabled) {
      setApproach('fast');
      setNodeNotes(previous => ({ ...previous, board: '改用紙板 ✎', test: '桌面試玩 ✎', show: '3 天後 ✎' }));
      push('ai', '已切換為 **3 天急件重排**：展板改用紙板試作、整合測試改為桌面試玩；若公開展出仍為必要條件，場地格將保留「場地尚未確認」阻礙。');
    } else {
      setNodeNotes(previous => { const next = { ...previous }; delete next.board; delete next.test; delete next.show; return next; });
      push('ai', '已還原為 **原定期限計畫**，恢復原定展板製作與正式展示時程。');
    }
  };

  const selectApproach = (id: ApproachId) => {
    setApproach(id);
    const chosen = approaches.find(item => item.id === id)!;
    setNodeNotes(previous => ({ ...previous, board: `${chosen.boardNote} ✎` }));
    notify(`已切換為「${chosen.title}」`);
  };

  const pick = (message: Msg, choice: string) => {
    setMessages(previous => previous.map(item => item.id === message.id ? { ...item, used: true } : item));
    push('me', choice);
    later(() => {
      if (message.step === 'multi') {
        const multi = choice === '一定要多區';
        setNodeNotes(previous => ({ ...previous, sensor: multi ? '單區→4 區 ✎' : '單區先行 ✎' }));
        push('ai', multi ? '了解。多區保留為交付條件，我把「單區測試」排在第 1 週當試作，第 2 週擴到 4 區，並把感測片數量改為 ×6。' : '好，我把「單區能亮」設為第一個里程碑，多區列為加分項。路徑已更新 ✎');
        push('ai', '**展出場地由誰主辦？**這會改變游藝館展覽室能不能借。', ['一般學生小組', '社團主辦', '還沒安排'], 'host');
      } else if (message.step === 'host') {
        changeIdent(choice === '社團主辦' ? 'club' : 'group');
        push('ai', choice === '社團主辦' ? '已切換為「社團主辦」，空間場地那格的借用單已幫你填好主辦單位，可以直接下載。' : '已記錄。空間場地那格有兩條路：先問課外組，或找社團共同主辦。我也可以幫你寫詢問信。');
      } else if (message.step === 'three') {
        if (choice === '套用這個調整') applyThreeDay(true);
        else push('ai', '好的，維持原計畫。');
      }
    });
  };
  const sendChat = (preset?: string) => {
    const text = (preset ?? chat).trim(); if (!text) return;
    push('me', text);
    if (preset === undefined) setChat('');
    later(() => {
      if (/三天|3\s*天|縮短|期限/.test(text)) push('ai', '如果期限縮成三天：我會先把「單區桌面試玩」當交付成果，展板製作改用紙板；多區若仍必須，就標記為阻礙並列出待確認的器材交期。\n（Demo 回覆）', ['套用這個調整', '先不要'], 'three');
      else if (/預算|省錢|500|花費/.test(text)) {
        setApproach('fast');
        push('ai', '若要把預算壓在 **NT$500 內**：建議採「方案 A：先做出效果」，控制板向系學會器材室借用（NT$0）、LED 改領前組剩料（NT$0），只需自購壓電片 ×6（NT$210）與珍珠板（NT$80），總計約 **NT$290**。');
      } else if (/信|mail|老師|詢問/i.test(text)) {
        toggleDraft('mail', true);
        setFlashKey('people');
        window.setTimeout(() => setFlashKey(null), 1600);
        push('ai', '我幫你打開了「人才與合作」格裡寫給陳〇〇老師的詢問信，可以先改成更正式或更短的版本再複製。');
      } else push('ai', `收到：「${text}」。我會把它記到計畫備註，並檢查哪些資源格需要更新。\n（Demo 回覆）`);
    }, 450);
  };
  const applyReply = () => {
    if (!reply.trim()) { notify('請先貼上器材室的回覆內容'); return; }
    setReplyApplied(true); toggleDraft('reply', false);
    push('ai', '我從回覆擷取到：**跨系可借、12/4 下午可取件、押學生證、免費、不可攜出**。\n已把「控制板＋麵包板」改為可借用，今天的第一步也換成「12/4 到器材室取件」。個案回覆先保留在本組，不會變成共用規則。');
    setDockOpen(true);
  };
  const jumpTo = (key: ResourceCategory, draft?: DraftId) => {
    document.getElementById(`r-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (draft) toggleDraft(draft, true);
  };
  const runAction = (action: Action, item: ResItem, group: ResGroup) => {
    switch (action.kind) {
      case 'draft': toggleDraft(action.draft); break;
      case 'todo': todo(`wb-${item.id}`, action.todo, group.name); break;
      case 'toast': notify(action.message); break;
      case 'info': setInfo(action.info); break;
      case 'handoff': { const project = boardProjects.find(entry => entry.id === action.project && entry.status === 'closed'); if (project && project.status === 'closed') setHandoff(project); break; }
      case 'publish': notify(publishProject(projectTitle) ? `已將「${projectTitle}」刊登到布告欄，可到布告欄查看` : '這個專案已經在布告欄上了'); break;
    }
  };
  const downloadForm = () => {
    const content = `游藝館展覽室借用申請（草稿・Demo）\n\n活動名稱：${form.name}\n主辦單位：${form.org}\n使用日期：${form.date}\n預估人數：${form.people}\n設置需求：${form.setup}\n申請人：${profile.name}\n\n※ 指定日期的檔期、費用與核准狀態仍需向課外活動組確認。`;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = '場地借用申請草稿.txt'; anchor.click();
    URL.revokeObjectURL(url); notify('已下載申請表草稿');
  };

  const selectedNode = (flow.flat() as FlowNode[]).find(node => node.id === selected);
  const dimmed = (key: ResourceCategory) => !!selectedNode && selectedNode.res.length > 0 && !selectedNode.res.includes(key);
  const statusOf = (item: ResItem): [Status, string] | undefined => item.ident ? identities[ident].status : item.id === 'board' && replyApplied ? ['ok', '12/4 可取件'] : item.status;
  const metaOf = (item: ResItem) => item.id === 'board' && replyApplied ? '系學會器材室｜跨系可借・押學生證・免費・不可攜出' : item.meta;
  const today = replyApplied
    ? { title: '12/4 下午到器材室取控制板', note: '取件後就能開始單區測試；記得帶學生證押件' }
    : { title: '確認控制板能否在 12/4 前借到', note: '確認器材後，才能開始單區測試' };
  const activeApproach = approaches.find(item => item.id === approach)!;
  const otherApproach = approaches.find(item => item.id !== approach)!;
  const openTodos = todos.filter(item => !item.done).length;

  const deadlineChipLabel = threeDay
    ? '期限 3 天（急件重排）'
    : confirmedAnswers.deadline
      ? `期限 ${confirmedAnswers.deadline}`
      : '期限 14 天（12/11）';
  const budgetCap = confirmedAnswers.budget || '1,500';
  const budgetChipLabel = approach === 'fast' ? `預估 NT$490 / 上限 ${budgetCap}` : `預估 NT$930+ / 上限 ${budgetCap}`;
  const sceneChipLabel = confirmedAnswers.scene || '社團成果展';
  const confirmedSummary = (Object.keys(confirmedFieldLabels) as Field[])
    .filter(key => !!confirmedAnswers[key])
    .map(key => ({ label: confirmedFieldLabels[key]!, value: confirmedAnswers[key]! }));

  const visibleItems = resourceGroups.flatMap(group => revealed.has(group.key) ? [...group.items, ...group.more] : group.items);
  const confirmedResourceCount = visibleItems.filter(item => statusOf(item)?.[0] === 'ok').length;

  const renderDraft = (draft: DraftId) => {
    switch (draft) {
      case 'mail': return <div className="wb-draft" key={draft}>
        <label>主旨<input value={mail.subject} onChange={event => setMail({ ...mail, subject: event.target.value })} /></label>
        <label>內容（可直接修改）<textarea value={mail.body} onChange={event => setMail({ ...mail, body: event.target.value })} /></label>
        <div className="wb-draft-acts">
          <button type="button" className="wb-btn primary" onClick={() => copy(`${mail.subject}\n\n${mail.body}`)}><Copy aria-hidden="true" />複製到 Gmail</button>
          <a className="wb-btn" href={gmailUrl(mail.subject, mail.body)} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />在 Gmail 開啟</a>
          {(['formal', 'short', 'default'] as const).filter(variant => variant !== mailVariant).map(variant => <button type="button" className="wb-btn" key={variant} onClick={() => { setMailVariant(variant); setMail({ ...mail, body: teacherMail[variant] }); }}>{variant === 'formal' ? '更正式一點' : variant === 'short' ? '更短' : '還原原稿'}</button>)}
          <button type="button" className="wb-btn ghost" onClick={() => toggleDraft('mail', false)}>收起</button>
        </div>
      </div>;
      case 'club': case 'audit': case 'quote': { const value = texts[draft]; return <div className="wb-draft" key={draft}>
        <label>主旨<input value={value.subject} onChange={event => setTexts({ ...texts, [draft]: { ...value, subject: event.target.value } })} /></label>
        <label>內容（可直接修改）<textarea className="short" value={value.body} onChange={event => setTexts({ ...texts, [draft]: { ...value, body: event.target.value } })} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={() => copy(`${value.subject}\n\n${value.body}`)}><Copy aria-hidden="true" />複製內容</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft(draft, false)}>收起</button></div>
      </div>; }
      case 'sent': return <div className="wb-draft" key={draft}><p className="wb-draft-label">11/27 已寄出・系學會器材室</p><p className="wb-sent">{sentInquiry}</p><div className="wb-draft-acts"><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('sent', false)}>收起</button></div></div>;
      case 'reply': return <div className="wb-draft" key={draft}>
        <label>貼上收到的回覆<textarea className="short" value={reply} placeholder="把器材室、場地窗口或店家的回覆貼在這裡" onChange={event => setReply(event.target.value)} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={applyReply}><Sparkles aria-hidden="true" />擷取並重新規劃</button><button type="button" className="wb-btn" onClick={() => setReply(sampleReply)}>貼上範例回覆</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('reply', false)}>收起</button></div>
      </div>;
      case 'form': return <div className="wb-draft" key={draft}>
        <div className="wb-two">
          <label>活動名稱<input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
          <label>主辦單位<input value={form.org} onChange={event => setForm({ ...form, org: event.target.value })} /></label>
          <label>使用日期<input value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} /></label>
          <label>預估人數<input value={form.people} onChange={event => setForm({ ...form, people: event.target.value })} /></label>
        </div>
        <label>設置需求<input value={form.setup} onChange={event => setForm({ ...form, setup: event.target.value })} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={downloadForm}><Download aria-hidden="true" />下載申請表</button><button type="button" className="wb-btn" onClick={() => copy(Object.values(form).join('\n'), '已複製申請內容')}><Copy aria-hidden="true" />複製內容</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('form', false)}>收起</button></div>
      </div>;
    }
  };

  const renderItem = (item: ResItem, group: ResGroup) => {
    const status = statusOf(item);
    const drafts = item.actions.flatMap(action => action.kind === 'draft' && openDrafts.has(action.draft) ? [action.draft] : []);
    return <div className="wb-item" key={item.id}>
      <div className="wb-item-title">{item.title}{status && <StatusBadge status={status[0]} label={status[1]} />}</div>
      <div className="wb-item-meta">{metaOf(item)}</div>
      {item.ident && <>
        <div className="wb-ident">主辦身分<div className="wb-seg" role="group" aria-label="主辦身分">{(['group', 'club'] as const).map(key => <button type="button" key={key} className={ident === key ? 'on' : ''} aria-pressed={ident === key} onClick={() => changeIdent(key)}>{key === 'group' ? '一般學生小組' : '社團主辦'}</button>)}</div></div>
        <div className="wb-next">{identities[ident].next}</div>
      </>}
      <div className="wb-item-acts">{item.actions.map(action => {
        const done = action.kind === 'todo' && hasTodo(`wb-${item.id}`);
        const open = action.kind === 'draft' && openDrafts.has(action.draft);
        const ActionIconComponent = action.icon ? actionIcons[action.icon] : null;
        return <button type="button" key={action.label} className={`wb-btn${action.primary ? ' res' : ''}${open ? ' is-open' : ''}`} disabled={done} aria-expanded={action.kind === 'draft' ? open : undefined} onClick={() => runAction(action, item, group)}>
          {done ? <><Check aria-hidden="true" />已加入待辦</> : <>{ActionIconComponent && <ActionIconComponent aria-hidden="true" />}{action.label}</>}
        </button>;
      })}</div>
      {drafts.map(renderDraft)}
    </div>;
  };

  return (
    <main className="wb-page wb-page--workbench" hidden={hidden} aria-labelledby="wb-title">
      <div className="wb-container">
        {!signedIn ? <LockedPanel /> : <>
          <WorkflowStepper current="workbench" onNavigate={onNavigate} />
          <div className={`wb-layout${dockOpen ? '' : ' dock-off'}`}>
            <div className="wb-main">
              <div className="wb-head">
                <div>
                  <p className="wb-eyebrow"><span aria-hidden="true">//</span> NCU / PROJECT WORKBENCH</p>
                  <h1 id="wb-title" className="wb-title"><span>{projectTitle}</span></h1>
                  <div className="wb-chips">
                    <button type="button" className={`wb-chip wb-chip-btn${threeDay ? ' is-active' : ''}`} aria-pressed={threeDay} title="點擊模擬期限縮短為 3 天重排" onClick={() => applyThreeDay(!threeDay)}>
                      <Clock aria-hidden="true" />{deadlineChipLabel}
                      <span className="wb-chip-action"><ArrowLeftRight aria-hidden="true" />{threeDay ? '還原期限' : '模擬改 3 天'}</span>
                    </button>
                    <span className="wb-chip"><Wallet aria-hidden="true" />{budgetChipLabel}</span>
                    <span className="wb-chip"><Users aria-hidden="true" />{ident === 'club' ? '社團主辦・2 人' : '一般學生小組・2 人'}</span>
                    <span className="wb-chip"><Flag aria-hidden="true" />{sceneChipLabel}</span>
                  </div>
                </div>
                <div className="wb-head-acts">
                  <button type="button" className="wb-btn" onClick={() => { setTodoOpen(true); window.setTimeout(() => todoInput.current?.focus(), 0); }}><Plus aria-hidden="true" />新增任務</button>
                  <button type="button" className="wb-btn" onClick={() => notify(publishProject(projectTitle) ? `已將「${projectTitle}」刊登到布告欄` : '這個專案已經在布告欄上了')}><Pin aria-hidden="true" />刊登到布告欄</button>
                  <button type="button" className="wb-btn primary" onClick={() => notify('專案已儲存（Demo，僅保留於本次頁面）')}><Save aria-hidden="true" />儲存專案</button>
                </div>
              </div>

              {confirmedSummary.length > 0 && (
                <div className="wb-confirmed-bar">
                  <span className="wb-code">CONFIRMED /</span>
                  <div className="wb-confirmed-items">
                    {confirmedSummary.map(item => <span key={item.label}><b>{item.label}</b>：{item.value}</span>)}
                  </div>
                  <button type="button" className="wb-btn ghost" onClick={() => onNavigate('explore')}><PencilLine aria-hidden="true" />修改方向</button>
                </div>
              )}

              <section className="bp-card wb-today c-equip" aria-label="今天先做這一件">
                <div className="bp-card-body">
                  <div className="wb-today-row">
                    <div>
                      <p className="wb-code"><Sun aria-hidden="true" />TODAY / 今天先做這一件</p>
                      <p className="wb-today-title">{today.title}</p>
                      <p className="wb-today-note">{today.note}</p>
                    </div>
                    <div className="wb-today-acts">
                      <button type="button" className="wb-btn" onClick={() => setInfo(borrowRules)}>看借用規則</button>
                      <button type="button" className="wb-btn res" onClick={() => jumpTo('equip', replyApplied ? 'sent' : 'reply')}>{replyApplied ? '看器材室回覆' : '貼上回覆'}</button>
                      <button type="button" className="wb-btn" onClick={() => todo('wb-buy', '備案：自購控制板＋麵包板（約 NT$390）', '設備與材料')}>替代：自購 約 NT$390</button>
                    </div>
                  </div>
                  <button type="button" className="wb-todo-toggle" aria-expanded={todoOpen} onClick={() => setTodoOpen(!todoOpen)}>{todoOpen ? '收起其他待辦' : `其他待辦與備案（${openTodos}）`}</button>
                  {todoOpen && <div className="wb-todos">
                    <ul>{todos.map(item => <li key={item.id} className={item.done ? 'done' : ''}>
                      <label><input type="checkbox" checked={item.done} onChange={() => toggleTodo(item.id)} /><span>{item.text}</span></label>
                      <small>{item.source}</small>
                      <button type="button" aria-label={`刪除 ${item.text}`} onClick={() => removeTodo(item.id)}><X aria-hidden="true" /></button>
                    </li>)}</ul>
                    <form className="wb-todo-add" onSubmit={event => { event.preventDefault(); const text = newTodo.trim(); if (!text) return; addTodo(`custom-${Date.now()}`, text, '自訂任務'); setNewTodo(''); }}>
                      <input ref={todoInput} value={newTodo} onChange={event => setNewTodo(event.target.value)} placeholder="新增任務，例如：週三前買好麵包板" aria-label="新增任務" />
                      <button type="submit" className="wb-btn primary"><Plus aria-hidden="true" />加入</button>
                    </form>
                  </div>}
                </div>
              </section>

              <section className="wb-compare-wrap" aria-label="做法比較">
                <div className="wb-compare-bar">
                  <div className="wb-compare-summary">
                    <span className="wb-code"><SlidersHorizontal aria-hidden="true" />做法比較</span>
                    <strong>{activeApproach.title}</strong>
                    <span className="wb-compare-meta">{activeApproach.knownCost}・{activeApproach.timeNeeded}</span>
                  </div>
                  <div className="wb-compare-acts">
                    <button type="button" className="wb-btn" onClick={() => selectApproach(otherApproach.id)}>改用{otherApproach.id === 'durable' ? '方案 B' : '方案 A'}</button>
                    <button type="button" className="wb-btn ghost" aria-expanded={compareOpen} onClick={() => setCompareOpen(!compareOpen)}>
                      {compareOpen ? <><ChevronUp aria-hidden="true" />收合比較</> : <><ChevronDown aria-hidden="true" />展開比較 2 個方案</>}
                    </button>
                  </div>
                </div>
                {compareOpen && <div className="wb-compare-grid">
                  {approaches.map(item => {
                    const active = item.id === approach;
                    return <article key={item.id} className={`bp-card wb-approach${active ? ' is-active' : ''}`}>
                      <div className="bp-card-body">
                        <div className="wb-approach-top">
                          <span className="wb-code">{item.badge}</span>
                          <button type="button" className={`wb-btn${active ? ' primary' : ''}`} aria-pressed={active} onClick={() => selectApproach(item.id)}>
                            {active ? <><Check aria-hidden="true" />目前採用</> : '改用此方案'}
                          </button>
                        </div>
                        <h3>{item.title}</h3>
                        <p className="wb-approach-sum">{item.summary}</p>
                        <dl className="wb-approach-meta">
                          <div><dt>已知支出</dt><dd>{item.knownCost}</dd></div>
                          <div><dt>待報價</dt><dd>{item.pendingQuote}</dd></div>
                          <div><dt>所需時間</dt><dd>{item.timeNeeded}</dd></div>
                          <div><dt>最容易卡住</dt><dd>{item.risk}</dd></div>
                        </dl>
                      </div>
                    </article>;
                  })}
                </div>}
              </section>

              <section className="bp-card wb-flow-wrap" aria-labelledby="flow-title">
                <div className="bp-card-body">
                  <div className="wb-sec-title"><h2 id="flow-title">實作路徑</h2><small>點節點，只亮出這一步用得到的資源</small></div>
                  <div className="wb-flow">
                    {flow.map((step, index) => <Fragment key={index}>
                      {index > 0 && <span className="wb-arrow" aria-hidden="true" />}
                      {Array.isArray(step) ? <div className="wb-stack">{step.map(node => <FlowButton key={node.id} node={node} note={nodeNotes[node.id]} selected={selected === node.id} onSelect={() => setSelected(selected === node.id || !node.res.length ? null : node.id)} />)}</div>
                        : <FlowButton node={step} note={nodeNotes[step.id]} selected={selected === step.id} onSelect={() => setSelected(selected === step.id || !step.res.length ? null : step.id)} />}
                    </Fragment>)}
                  </div>
                </div>
              </section>

              <div className="wb-sec-title">
                <h2>資源與下一步</h2>
                <small>每一格各自進行——等回覆的時候，可以先做別格</small>
                <div className="wb-res-controls">
                  <span className="wb-res-stat">已確認 {confirmedResourceCount} / {visibleItems.length} 項</span>
                  {openDrafts.size > 0 && (
                    <button type="button" className="wb-btn ghost wb-collapse-all" onClick={() => setOpenDrafts(new Set())}>
                      <Minimize2 aria-hidden="true" />收合全部草稿（{openDrafts.size}）
                    </button>
                  )}
                  {selectedNode && <button type="button" className="wb-filter-pill" onClick={() => setSelected(null)}>
                    篩選：{selectedNode.title}<span>顯示全部</span><X aria-hidden="true" />
                  </button>}
                </div>
              </div>
              <div className="wb-res-grid">
                {resourceGroups.map((group, index) => {
                  const Icon = groupIcons[group.key];
                  const wide = group.items.concat(revealed.has(group.key) ? group.more : []).some(item => item.actions.some(action => action.kind === 'draft' && openDrafts.has(action.draft) && wideDrafts.includes(action.draft)));
                  const items = revealed.has(group.key) ? [...group.items, ...group.more] : group.items;
                  return <section key={group.key} id={`r-${group.key}`} className={`bp-card wb-res c-${group.key}${wide ? ' wide' : ''}${dimmed(group.key) ? ' dim' : ''}${flashKey === group.key ? ' is-flash' : ''}`} aria-labelledby={`res-${group.key}`}>
                    <div className="bp-card-body">
                      <header className="wb-res-head">
                        <span className="wb-res-ico"><Icon aria-hidden="true" /></span>
                        <div><h3 id={`res-${group.key}`}>{group.name}</h3><small>{group.countLabel}</small></div>
                        {group.key === 'equip' && !replyApplied && <StatusBadge status="pending" label="1 件等回覆" className="wb-res-flag" />}
                        <span className="wb-res-code">R / 0{index + 1}</span>
                      </header>
                      <div className="wb-items">{items.map(item => renderItem(item, group))}</div>
                      <footer className="wb-res-foot">
                        <span>{revealed.has(group.key) ? '已顯示全部' : `還有 ${group.more.length} 筆`}</span>
                        {!revealed.has(group.key) && <button type="button" disabled={searching === group.key} onClick={() => { setSearching(group.key); window.setTimeout(() => { setRevealed(previous => new Set(previous).add(group.key)); setSearching(null); }, 650); }}>{searching === group.key ? 'AI 搜尋中…' : '＋ 讓 AI 再找'}</button>}
                      </footer>
                    </div>
                  </section>;
                })}
              </div>
            </div>

            <aside className="wb-dock" aria-label="詢問 AI">
              <div className="wb-dock-body">
                <div className="wb-dock-head"><Sparkles aria-hidden="true" /><h2>詢問 AI</h2><button type="button" className="wb-btn ghost" onClick={() => setDockOpen(false)}>收合<ChevronsRight aria-hidden="true" /></button></div>
                <div className="wb-msgs" ref={msgList} aria-live="polite">
                  {messages.map(message => <div key={message.id} className={`wb-msg ${message.role}`}>
                    {rich(message.text)}
                    {message.options && <div className={`wb-opts${message.used ? ' used' : ''}`}>{message.options.map(option => <button type="button" key={option} disabled={message.used} onClick={() => pick(message, option)}>{option}</button>)}</div>}
                  </div>)}
                </div>
                <div className="wb-quick-prompts" aria-label="快速提問">
                  {quickPrompts.map(text => <button type="button" key={text} onClick={() => sendChat(text)}>{text}</button>)}
                </div>
                <div className="wb-dock-in">
                  <button type="button" className="wb-btn" aria-label="附上文件" title="附上文件" onClick={() => chatFile.current?.click()}><Paperclip aria-hidden="true" /></button>
                  <input ref={chatFile} type="file" multiple hidden onChange={event => { const names = Array.from(event.target.files || []).map(file => file.name); event.target.value = ''; if (!names.length) return; push('me', `已附上文件：${names.join('、')}`); later(() => push('ai', `收到 ${names.length} 份文件，我會從裡面擷取規格、日期與費用，更新相關的資源格。\n（Demo 回覆）`)); }} />
                  <textarea value={chat} aria-label="輸入給 AI 的訊息" placeholder="例如：期限改成三天會怎樣？" onChange={event => setChat(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendChat(); } }} />
                  <button type="button" className="wb-btn primary" onClick={() => sendChat()}><Send aria-hidden="true" />送出</button>
                </div>
              </div>
            </aside>
          </div>
          {!dockOpen && <button type="button" className="wb-btn primary wb-fab" onClick={() => setDockOpen(true)}><Sparkles aria-hidden="true" />詢問 AI</button>}
        </>}
      </div>
      {info && <InfoModal info={info} onClose={() => setInfo(null)} />}
      {handoff && <HandoffModal project={handoff} saved={hasTodo(`board-${handoff.id}`)} onClose={() => setHandoff(null)} onSave={() => todo(`board-${handoff.id}`, `參考交接卡：${handoff.title}`, '作品與經驗')} onContact={() => { setContactProject(handoff); setHandoff(null); }} closeLabel="返回工作台" />}
      {contactProject && <ContactModal project={contactProject} onClose={() => setContactProject(null)} onSubmit={() => { setContactProject(null); notify(`已傳訊給「${contactProject.title}」計畫人（對方同意後才顯示聯絡方式）`); }} />}
    </main>
  );
}

function FlowButton({ node, note, selected, onSelect }: { node: FlowNode; note?: string; selected: boolean; onSelect: () => void }) {
  return <button type="button" className={`wb-node${node.goal ? ' goal' : ''}${node.done ? ' done' : ''}${selected ? ' sel' : ''}${note ? ' changed' : ''}`} aria-pressed={selected} onClick={onSelect}>
    {node.title}<small>{note || node.note}</small>
    {node.res.length > 0 && <span className="wb-node-dots">{node.res.map(key => <i key={key} className={`res-dot c-${key}`} />)}</span>}
  </button>;
}
