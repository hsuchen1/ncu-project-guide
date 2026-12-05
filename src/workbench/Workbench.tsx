/**
 * 專案工作台主頁（`#workbench`）
 * 整合開工流程步驟條、今日首要行動與待辦管理、方案 A／B 比較、互動式實作路徑圖、
 * 六大類校內外資源卡（主次分層與草稿工具）、找隊友雙向媒合、結案交接卡發布，
 * 以及響應式 AI 助手（桌機可收合右側欄／窄螢幕改為底部上滑抽屜 Bottom Sheet）。
 */
import { useGeneration } from '../components/useGeneration';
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
import { scenarioForDirection, type WorkbenchTarget } from '../data/scenarios';
import type { AiQuestion, TodayAction } from '../data/scenarios/types';
import type { Profile } from '../profile/profile';
import {
  wideDrafts,
  type Action, type ActionIcon, type ApproachId, type DraftId, type FlowNode, type Identity, type Info, type ResGroup, type ResItem, type Status,
} from '../data/workbench';
import { useDemo } from '../state/DemoContext';
import {acceptedFiles, readAttachments} from '../live/attachments';
import PlanChanges from '../live/PlanChanges';
import TeacherMail from '../live/TeacherMail';
import { courseFields, useLive, type Project } from '../live/model';
import { useExploration } from '../state/ExplorationContext';
import LockedPanel from './LockedPanel';
import PartnerPanel from '../live/PartnerPanel';
import MatchingPanel from './MatchingPanel';
import campusSoftware from '../../supabase/functions/_shared/software.json';
import './workbench.css';

const softwareGroups = [...new Set(campusSoftware.map(resource => resource.group))];
const groupIcons: Record<ResourceCategory, typeof Users> = { people: Users, learn: BookOpen, equip: Wrench, space: Building2, award: Trophy, exp: BookMarked };
const actionIcons: Record<ActionIcon, typeof Mail> = {
  mail: Mail, pin: Pin, form: FileSpreadsheet, plus: Plus, book: BookMarked,
  reply: ClipboardPaste, eye: Eye, file: FileText, users: Users, bookmark: Bookmark,
};
const statusIcons: Record<Status, typeof Check> = { ok: Check, wait: HelpCircle, no: X, pending: Clock };
const confirmedFieldLabels: Partial<Record<Field, string>> = {
  goal: '目標', outcome: '交付', must: '必要功能', venue: '場地', risk: '策略',
};

type Turn = Project['history'][number];
type Retry = { action: 'ask' | 'revise'; question:string; id?:string; targetApproach?:ApproachId; searchIntent?:'current'|'similar'|'step-resources' };
type Msg = { turn?:Turn; retry?:Retry; id: number; role: 'ai' | 'me'; text: string; options?: string[]; step?: string; used?: boolean };
type MailVariant = 'default' | 'formal' | 'short';

/** 將簡易 Markdown 粗體（`**文字**`）與換行符安全轉為 React 節點，避免使用 dangerouslySetInnerHTML。 */
function rich(text: string): ReactNode {
  return text.split('\n').map((line, lineIndex) => <Fragment key={lineIndex}>{lineIndex > 0 && <br />}{line.split(/\*\*(.+?)\*\*/g).map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : part)}</Fragment>);
}
const gmailUrl = (subject: string, body: string) => `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

const profileDeptShort: [RegExp, string][] = [
  [/資訊管理學系/, '資管系'], [/資訊工程學系/, '資工系'], [/機械工程學系/, '機械系'],
  [/電機工程學系/, '電機系'], [/客家語文暨社會科學學系/, '客家系'], [/企業管理學系/, '企管系'],
];
/** 依目前登入使用者的個人檔案（姓名、系所），即時替換信件與聯繫草稿中的預設署名。 */
function personalizeDraft(raw: string, profile: Profile): string {
  if (!raw) return raw;
  const dept = profile.department || '中央大學';
  const shortDept = profileDeptShort.find(([pattern]) => pattern.test(dept))?.[1] || dept;
  const name = profile.name || '同學';
  const isHakkaDept = /客家/.test(dept);
  return raw
    .replace(/我們是客家語文暨社會科學學系三年級學生/g, isHakkaDept ? `我們是${dept}的學生` : `我們是國立中央大學跨系組隊的學生（${dept}與客家系夥伴）`)
    .replace(/我們是客家系三年級的?學生/g, isHakkaDept ? `我們是${shortDept}的學生` : `我們是跨系組隊的中大學生（${shortDept}與客家系夥伴）`)
    .replace(/〔客家系三年級・林小安〕/g, isHakkaDept ? `〔${shortDept}・${name}〕` : `〔${shortDept}・${name}（與客家系夥伴）〕`)
    .replace(/〔林小安／資管系二年級〕/g, `〔${name}／${dept}〕`)
    .replace(/〔林小安／資管二〕/g, `〔${name}／${shortDept}〕`)
    .replace(/我是資管系二年級的林小安/g, `我是${dept}的${name}`)
    .replace(/〔林小安〕/g, `〔${name}／${shortDept}〕`);
}

function StatusBadge({ status, label, className = '' }: { status: Status; label: string; className?: string }) {
  const Icon = statusIcons[status];
  return <span className={`st st-${status}${className ? ` ${className}` : ''}`}><Icon aria-hidden="true" />{label}</span>;
}

function InfoModal({ info, onClose }: { info: Info; onClose: () => void }) {
  return <Modal title={info.title} eyebrow={info.url ? `${info.eyebrow} · PUBLIC SOURCE` : info.eyebrow} onClose={onClose}>
    <ul className="info-list">{info.lines.map((line, index) => <li key={index}>{line}</li>)}</ul>
    {info.source && <p className="demo-note">來源：{info.source}。實際資格、費用與檔期請以官方公告為準。</p>}
    <div className="dialog-actions">
      {info.url && /^https?:\/\//i.test(info.url) && <a className="board-button orange" href={info.url} target="_blank" rel="noreferrer">開啟原始頁面</a>}
      <button className="board-button" type="button" onClick={onClose}>返回工作台</button>
    </div>
  </Modal>;
}

export default function Workbench({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const { signedIn } = useAuth();
  const { scenario } = useDemo();
  const live = useLive();
  return (
    <main className="wb-page wb-page--workbench" hidden={hidden} aria-labelledby="wb-title">
      <div className="wb-container">
        {/* Keyed by project so drafts, AI messages and toggles reset when switching projects. */}
        {!signedIn ? <LockedPanel /> : live && !live.project?.plan
          ? <button className="wb-btn" onClick={() => onNavigate('project-plan')}>回首頁輸入構想</button>
          : <WorkbenchBody key={live?.project?.id ?? scenario.id} hidden={hidden} onNavigate={onNavigate} />}
      </div>
    </main>
  );
}

function WorkbenchBody({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const live = useLive();
  const [resourceId,setResourceId] = useState('');
  const [softwareOpen, setSoftwareOpen] = useState(false);
  const [fieldKey,setFieldKey]=useState('');
  const [reading,setReading]=useState(false);
  const { signedIn, notify, profile } = useAuth();
  const {
    scenario: s, projectTitle, todos, addTodo, toggleTodo, removeTodo, hasTodo,
    publishProject, isPublished:demoPublished, publishedPostId:demoPostId, publishHandoff, publishedHandoff:demoHandoff, setHighlightedBoardId,
    savedAt, saveProject, approach: localApproach, setApproach, replyState, setReplyState,
    boardProjects, plan, aiQueue, consumeAi, resourceTarget, clearResourceTarget, invites, reviews, boardApplications,
  } = useDemo();
  const publicCard=live?.posts.find(p=>p.id===live.project?.id);
  const isPublished=live?publicCard?.status==='open':demoPublished;
  const publishedPostId=live?publicCard?.id:demoPostId;
  const publishedHandoff=live?(publicCard?.status==='closed'?publicCard:null):demoHandoff;
  const { state: exploreState } = useExploration();
  // Only use confirmed exploration answers that belong to this project.
  const confirmed = exploreState.confirmed && (live || scenarioForDirection(exploreState.confirmed.direction) === s.id) ? exploreState.confirmed : null;
  const confirmedAnswers = confirmed?.answers || {};

  const [selected, setSelected] = useState<string | null>(null);
  const [pathView, setPathView] = useState<'graph' | 'list'>('graph');
  const [openDrafts, setOpenDrafts] = useState<Set<DraftId>>(new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [allItemsExpanded, setAllItemsExpanded] = useState(false);
  const [revealed, setRevealed] = useState<Set<ResourceCategory>>(new Set());
  const [searching, setSearching] = useState<ResourceCategory | null>(null);
  const [flashKey, setFlashKey] = useState<WorkbenchTarget['key'] | null>(null);
  const approach = live?.project?.workflow?.approach ?? localApproach;
  const [operation, setOperation] = useState('');
  const [compareOpen, setCompareOpen] = useState(false);
  const [threeDay, setThreeDay] = useState(false);
  const [ident, setIdent] = useState<Identity>('group');
  const [mailVariant, setMailVariant] = useState<MailVariant>('default');
  const [mailDirty, setMailDirty] = useState(false);
  const [textsDirty, setTextsDirty] = useState<Set<string>>(new Set());
  const [mail, setMail] = useState(() => ({
    subject: s.teacherMail?.subject || '',
    body: personalizeDraft(s.teacherMail?.default || '', profile),
  }));
  const [texts, setTexts] = useState(() => Object.fromEntries(
    Object.entries(s.textDrafts || {}).map(([key, val]) => [key, val ? { subject: val.subject, body: personalizeDraft(val.body, profile) } : val]),
  ) as typeof s.textDrafts & Record<string, { subject: string; body: string }>);
  const [form, setForm] = useState(() => ({ name: s.form?.name || '', org: s.identities?.group.org || '', date: s.form?.date || '', people: s.form?.people || '', setup: s.form?.setup || '' }));
  const generationScope = [plan.version, exploreState.revision].join(':');
  const chatGeneration = useGeneration(generationScope);
  const replyGeneration = useGeneration(hidden ? 'hidden' : generationScope);
  const reply = replyState.text;
  const replyApplied = replyState.applied;
  const setReply = (text: string) => setReplyState({ ...replyState, text });
  const [nodeNotes, setNodeNotes] = useState<Record<string, string>>({});
  const [dockOpen, setDockOpen] = useState(true);
  const [mobileDockOpen, setMobileDockOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 1040px)').matches);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [chat, setChat] = useState('');
  const [todoOpen, setTodoOpen] = useState(false);
  const [newTodo, setNewTodo] = useState('');
  const [info, setInfo] = useState<Info | null>(null);
  const [handoff, setHandoff] = useState<ClosedProject | null>(null);
  const [handoffModalOpen, setHandoffModalOpen] = useState(false);
  const [handoffForm, setHandoffForm] = useState(() => ({
    outcome: s.boardPost.outcome,
    used: s.boardPost.existingResources.join('、'),
    challenge: s.approaches[0]?.risk || '跨單位借用與整合測試時程需要提前預留緩衝',
    improve: '先完成最小可展示單點原型，確認關鍵資源到位後再擴充規模。',
    remaining: '可參考資源：實作步驟紀錄與材料測試筆記，可聯絡計畫人交流。',
  }));
  const [contactProject, setContactProject] = useState<BulletinProject | null>(null);
  // The teammate panel stays hidden until asked for, unless matching for this project is already under way.
  const [inviteTarget,setInviteTarget] = useState<{user_id:string;name:string}>();
  const [matchingOpen, setMatchingOpen] = useState(() => !!s.matching && (
    s.matching.candidates.some(candidate => invites[candidate.id])
    || s.matching.applications.some(item => reviews[item.id])
    || boardApplications.some(item => item.projectTitle === projectTitle)));
  const msgId = useRef(0);
  const msgList = useRef<HTMLDivElement>(null);
  const chatFile = useRef<HTMLInputElement>(null);
  const todoInput = useRef<HTMLInputElement>(null);

  const question = (id?: string): AiQuestion | undefined => s.questions.find(item => item.id === id);
  const push = (role: Msg['role'], text: string, options?: string[], step?: string) => setMessages(previous => [...previous, { id: ++msgId.current, role, text, options, step }]);
  const later = (fn: () => void) => chatGeneration.start(['正在整理回答'], 1100, fn);
  const flash = (key: WorkbenchTarget['key'], duration = 1600) => { setFlashKey(key); window.setTimeout(() => setFlashKey(null), duration); };
  const scrollToTarget = (key: WorkbenchTarget['key']) => window.setTimeout(() => document.getElementById(key === 'matching' ? 'wb-matching' : `r-${key}`)?.scrollIntoView({ behavior: 'smooth', block: key === 'matching' ? 'start' : 'center' }), 60);

  useEffect(() => {
    const initial: Msg[] = [];
    if (live?.project) {
      setMessages(live.project.history.flatMap(h => [
        {id:++msgId.current,role:'me' as const,text:h.question},
        {id:++msgId.current,role:'ai' as const,turn:h,text:h.answer},
      ]));
      return;
    }
    const add = (role: Msg['role'], text: string, options?: string[], step?: string) => initial.push({ id: ++msgId.current, role, text, options, step });
    if (plan.prompt) add('me', plan.prompt);
    if (plan.files.length) add('me', `已附上文件：${plan.files.join('、')}`);
    add('ai', fill(s.intro, { deadline: confirmedAnswers.deadline || s.defaults.deadline, budget: confirmedAnswers.budget || s.defaults.budget, title: projectTitle }));
    const followUp = confirmedAnswers.must && s.afterMustQuestion ? question(s.afterMustQuestion) : question(s.firstQuestion);
    if (followUp) {
      const text = confirmedAnswers.must ? `已套用你在方向確認勾選的必要功能：**${confirmedAnswers.must}**。\n${followUp.text}` : followUp.text;
      add('ai', text, followUp.options.map(option => option.label), followUp.id);
    }
    setMessages(initial);
    setNodeNotes({});
    setThreeDay(false);
    // Reset only when a new plan or confirmed exploration snapshot is published.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.version, exploreState.revision]);
  // Re-personalize unedited email/inquiry drafts whenever the user updates their profile name or department.
  useEffect(() => {
    if (!mailDirty && s.teacherMail) {
      setMail(previous => ({ ...previous, body: personalizeDraft(s.teacherMail![mailVariant], profile) }));
    }
    if (s.textDrafts) {
      setTexts(previous => {
        const next = { ...previous };
        for (const [key, val] of Object.entries(s.textDrafts!)) {
          if (val && !textsDirty.has(key)) next[key] = { ...next[key], body: personalizeDraft(val.body, profile) };
        }
        return next;
      });
    }
  }, [profile.name, profile.department]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1040px)');
    const onChange = (event: MediaQueryListEvent) => setIsNarrow(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (hidden || !mobileDockOpen || !isNarrow) return;
    const prior = document.activeElement as HTMLElement | null;
    const panel = msgList.current?.closest<HTMLElement>('.wb-dock');
    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],textarea,select,summary') || []).filter(el=>el.getClientRects().length);
    focusables()[0]?.focus();
    const viewport = window.visualViewport;
    const resizePanel = () => {
      if (!viewport || !panel) return;
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      panel.style.setProperty('--keyboard-inset', inset + 'px');
      panel.style.setProperty('--visible-height', viewport.height + 'px');
    };
    resizePanel();
    viewport?.addEventListener('resize', resizePanel);
    viewport?.addEventListener('scroll', resizePanel);
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusables();
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown',trap);
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileDockOpen(false); };
    document.addEventListener('keydown', onEscape);
    return () => {
      viewport?.removeEventListener('resize',resizePanel);
      viewport?.removeEventListener('scroll',resizePanel);
      panel?.style.removeProperty('--keyboard-inset');
      panel?.style.removeProperty('--visible-height');
      document.removeEventListener('keydown',trap); document.removeEventListener('keydown',onEscape);
      const target = prior?.isConnected && prior !== document.body ? prior : document.querySelector<HTMLElement>('.wb-fab--mobile');
      target?.focus({preventScroll:true});
    };
  }, [mobileDockOpen,isNarrow,hidden]);

  useEffect(() => { if (aiQueue.length) { aiQueue.forEach(text => push('ai', text)); consumeAi(); setDockOpen(true); setMobileDockOpen(true); } }, [aiQueue]); // eslint-disable-line react-hooks/exhaustive-deps
  const replyStatus = live?.busy ? live.stage || operation || '正在整理回答…' : chatGeneration.status;
  useEffect(() => { msgList.current?.scrollTo({ top: msgList.current.scrollHeight }); }, [messages, replyStatus, dockOpen, mobileDockOpen]);

  // Deep-link from header notifications to a resource card, a draft, or the matching panel.
  useEffect(() => {
    if (hidden || !signedIn || !resourceTarget) return;
    const { key, draft } = resourceTarget;
    clearResourceTarget();
    setSelected(null);
    if (draft) toggleDraft(draft, true);
    if (key === 'matching') setMatchingOpen(true);
    scrollToTarget(key);
    flash(key, 1800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, signedIn, resourceTarget?.version]);

  const changeIdent = (next: Identity) => { setIdent(next); if (s.identities) setForm(previous => ({ ...previous, org: s.identities![next].org })); };
  const toggleDraft = (draft: DraftId, force?: boolean) => setOpenDrafts(previous => { const next = new Set(previous); const open = force ?? !next.has(draft); if (open) next.add(draft); else next.delete(draft); return next; });
  const copy = (text: string, message = '已複製，可以貼到 Gmail 自行寄出') => { navigator.clipboard?.writeText(text).catch(() => undefined); notify(message); };
  const todo = (id: string, text: string, source: string) => notify(addTodo(id, text, source) ? `已加入我的待辦：${text}` : '這件事已經在待辦裡了');
  const goMatching = () => { if (!s.matching) return; setMatchingOpen(true); scrollToTarget('matching'); flash('matching'); };

  /** 急件模式切換：縮短期限時自動切往快速方案並覆寫路徑節點提醒，同時於 AI 側欄說明調整原因。 */
  const applyCrunch = (enabled: boolean) => {
    if (!s.crunch) return;
    const crunch = s.crunch;
    setThreeDay(enabled);
    if (enabled) {
      setApproach('fast');
      setNodeNotes(previous => ({ ...previous, ...crunch.nodeNotes }));
      push('ai', crunch.aiOn);
    } else {
      setNodeNotes(previous => { const next = { ...previous }; Object.keys(crunch.nodeNotes).forEach(key => delete next[key]); return next; });
      push('ai', crunch.aiOff);
    }
  };

  /** 切換實作方案（A／B）並同步更新對應流程節點備註。 */
  async function runRequest(request: Retry, echo = true) {
    if (!live || live.busy || !request.question.trim()) return;
    setDockOpen(true);
    setMobileDockOpen(true);
    if (echo) push('me', request.question);
    setOperation(request.action === 'revise' ? '正在整理路徑變更…' : request.searchIntent === 'similar' ? '正在搜尋相關資源…' : '正在整理回答…');
    try {
      const turn = await live.request(request.action, request.question, request.id, {
        targetApproach: request.targetApproach, searchIntent: request.searchIntent,
      });
      if (turn) setMessages(rows => [...rows, {id: ++msgId.current, role:'ai', text:turn.answer, turn}]);
    } catch (error) {
      const text = error instanceof Error ? error.message : '連線失敗，請重試';
      setMessages(rows => [...rows, {id: ++msgId.current, role:'ai', text, retry:request}]);
    } finally { setOperation(''); }
  }
  function requestRevision(text:string, targetApproach?:ApproachId, id?:string) {
    if (!targetApproach) setChat('');
    return runRequest({action:'revise',question:text,targetApproach,id});
  }
  const selectApproach = (id: ApproachId) => {
    if (live) {
      const option = s.approaches.find(a => a.id === id);
      if (option) void requestRevision(`我想改用方案 ${option.badge}「${option.title}」，請依這個做法調整路徑。\n${option.summary}`, id);
      return;
    }
    setApproach(id);
    const chosen = s.approaches.find(item => item.id === id)!;
    setNodeNotes(previous => ({ ...previous, [chosen.nodeId]: `${chosen.boardNote} ✎` }));
    notify(`已切換為「${chosen.title}」`);
  };

  /** 處理 AI 對話中的快速選擇按鈕，並依選項連動場地身分、節點備註或急件重排。 */
  const pick = (message: Msg, choice: string) => {
    setMessages(previous => previous.map(item => item.id === message.id ? { ...item, used: true } : item));
    push('me', choice);
    const option = question(message.step)?.options.find(item => item.label === choice);
    if (!option) return;
    later(() => {
      if (option.identity) changeIdent(option.identity);
      if (option.nodeNotes) setNodeNotes(previous => ({ ...previous, ...option.nodeNotes }));
      if (option.crunch) applyCrunch(true);
      else if (option.reply) push('ai', option.reply);
      const next = question(option.next);
      if (next) push('ai', next.text, next.options.map(item => item.label), next.id);
    });
  };
  /** 處理使用者在 AI 助手的自由提問，依關鍵字規則觸發方案切換、開啟信件草稿或跳轉找隊友。 */
  const sendChat = (preset?: string, searchIntent?: 'current'|'similar') => {
    const text = (preset ?? chat).trim(); if (!text || chatGeneration.status) return;
    if(live){
      if(live.busy||reading)return;
      if (!preset) setChat('');
      void runRequest({action:'ask', question:fieldKey?'【'+fieldKey+'】'+text:text, id:resourceId || selected || undefined, searchIntent});
      return;
    }
    push('me', text);
    if (preset === undefined) setChat('');
    later(() => {
      const rule = s.chat.find(item => item.pattern.test(text));
      if (!rule) { push('ai', `收到：「${text}」。我會把它記到計畫備註，並檢查哪些資源格需要更新。`); return; }
      if (rule.effect === 'fast') setApproach('fast');
      if (rule.effect === 'mail') { toggleDraft('mail', true); scrollToTarget('people'); flash('people'); }
      if (rule.effect === 'matching') goMatching();
      const follow = question(rule.question);
      push('ai', rule.reply, follow?.options.map(item => item.label), follow?.id);
    });
  };
  /** 解析使用者貼上的外部回信內容，套用新的前置條件並重排工作台待辦順序。 */
  const applyReply = () => {
    if (!s.reply) return;
    if (!reply.trim()) { notify('請先貼上收到的回覆內容'); return; }
    const response = s.reply.ai;
    replyGeneration.start(['整理回覆內容', '更新任務順序'], 800, () => {
      setReplyState({ text: reply, applied: true });
      toggleDraft('reply', false);
      push('ai', response);
      setDockOpen(true);
      setMobileDockOpen(true);
    });
  };
  const jumpTo = (key: ResourceCategory, draft?: DraftId) => {
    document.getElementById(`r-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (draft) toggleDraft(draft, true);
  };
  const openBoard = (boardId?: string | null) => {
    if (boardId) setHighlightedBoardId(boardId);
    onNavigate('bulletin-board');
  };
  const publish = async () => {
    if(live?.project){try{const card={...s.boardPost,id:live.project.id,status:'open' as const,mine:true,title:projectTitle};if(!window.confirm('公開招募「'+projectTitle+'」？將分享專案名稱、任務標題與資源名稱。'))return;await live.publish(card);notify('專案已刊登');}catch(e){notify(e instanceof Error?e.message:'刊登失敗');}return;}
    const id = publishProject();
    if (id) notify(`已將「${projectTitle}」刊登到布告欄，可點「前往布告欄查看」檢視`);
    else openBoard(publishedPostId);
  };
  const toggleExpandItem = (id: string) => setExpandedItems(previous => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const runAction = (action: Action, item: ResItem, group: ResGroup) => {
    switch (action.kind) {
      case 'draft': toggleDraft(action.draft); break;
      case 'todo': todo(`wb-${item.id}`, action.todo, group.name); break;
      case 'toast': notify(action.message); break;
      case 'info': setInfo(action.info); break;
      case 'handoff': { const project = boardProjects.find(entry => entry.id === action.project && entry.status === 'closed'); if (project && project.status === 'closed') setHandoff(project); break; }
      case 'publish': publish(); break;
      case 'matching': goMatching(); break;
    }
  };
  const downloadForm = () => {
    if (!s.form) return;
    const content = `${s.form.venue}借用申請（草稿）\n\n活動名稱：${form.name}\n主辦單位：${form.org}\n使用日期：${form.date}\n預估人數：${form.people}\n設置需求：${form.setup}\n申請人：${profile.name}（${profile.department}）\n\n※ 指定日期的檔期、費用與核准狀態仍需向管理單位確認。`;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = s.form.fileName; anchor.click();
    URL.revokeObjectURL(url); notify('已下載申請表草稿');
  };

  const selectedNode = (s.flow.flat() as FlowNode[]).find(node => node.id === selected);
  const livePlan = live?.project?.plan;
  const linkedIds = livePlan?.steps.find(step => step.id === selected)?.resourceIds || [];
  const linkedResources = livePlan?.resources.filter(resource => linkedIds.includes(resource.id)) || [];
  function graphNode(node: FlowNode) {
    return <FlowButton key={node.id} node={node} compact={!!live} note={nodeNotes[node.id]} selected={selected === node.id}
      onSelect={() => { setResourceId(''); setSelected(selected === node.id || (!live && !node.res.length) ? null : node.id); }} />;
  }
  const dimmed = (key: ResourceCategory) => !!selectedNode && selectedNode.res.length > 0 && !selectedNode.res.includes(key);
  const isReplyItem = (item: ResItem) => !!s.reply && item.id === s.reply.itemId;
  const statusOf = (item: ResItem): [Status, string] | undefined => item.ident && s.identities ? s.identities[ident].status : isReplyItem(item) && replyApplied ? s.reply!.status : item.status;
  const metaOf = (item: ResItem) => isReplyItem(item) && replyApplied ? s.reply!.meta : item.meta;
  const today = replyApplied && s.reply?.today ? s.reply.today : s.today;
  const activeApproach = s.approaches.find(item => item.id === approach)!;
  const otherApproach = s.approaches.find(item => item.id !== approach)!;
  const openTodos = todos.filter(item => !item.done).length;

  const deadlineChipLabel = threeDay && s.crunch
    ? s.crunch.chip
    : confirmedAnswers.deadline ? `期限 ${confirmedAnswers.deadline}` : s.deadlineChip;
  const scopedResource = live?.project?.plan?.resources.find(r=>r.id===resourceId) ??
    campusSoftware.find(resource => resource.id === resourceId);
  const prompts = scopedResource ? [resourceId.startsWith('course-') ? '這門課和我的哪一步有關？' : resourceId.startsWith('teacher-') ? '適合向這位老師請教什麼？' : '這項資源怎麼用？','再找相似資源'] : selectedNode ? ['這一步要怎麼開始？','再找相似資源'] : s.quickPrompts;
  const budgetCap = confirmedAnswers.budget || s.budgetCap;
  const budgetChipLabel = `預估 ${activeApproach.estimate} / 上限 ${budgetCap}`;
  const sceneChipLabel = confirmedAnswers.scene || s.sceneChip;
  const joined = s.matching ? s.matching.candidates.filter(candidate => invites[candidate.id] === 'accepted').length : 0;
  const teamChipLabel = (typeof s.team === 'string' ? s.team : s.team[ident]) + (joined ? ` ＋ 隊友 ${joined} 人` : '');
  const confirmedSummary = (Object.keys(confirmedFieldLabels) as Field[])
    .filter(key => !!confirmedAnswers[key])
    .map(key => ({ label: confirmedFieldLabels[key]!, value: confirmedAnswers[key]! }));
  const activeCarriedResources = (confirmed?.resources || []).filter(item => item.active).map(item => item.label);
  const resourceSummaryText = activeCarriedResources.length > 5
    ? `${activeCarriedResources.slice(0, 5).join('、')} 等 ${activeCarriedResources.length} 項`
    : activeCarriedResources.join('、');

  const visibleItems = s.resourceGroups.flatMap(group => revealed.has(group.key) ? [...group.items, ...group.more] : group.items);
  const confirmedResourceCount = visibleItems.filter(item => statusOf(item)?.[0] === 'ok').length;

  const renderDraft = (draft: DraftId) => {
    switch (draft) {
      case 'mail': if (!s.teacherMail) return null; return <div className="wb-draft" key={draft}>
        <label>主旨<input value={mail.subject} onChange={event => { setMailDirty(true); setMail({ ...mail, subject: event.target.value }); }} /></label>
        <label>內容（可直接修改）<textarea value={mail.body} onChange={event => { setMailDirty(true); setMail({ ...mail, body: event.target.value }); }} /></label>
        <div className="wb-draft-acts">
          <button type="button" className="wb-btn primary" onClick={() => copy(`${mail.subject}\n\n${mail.body}`)}><Copy aria-hidden="true" />複製到 Gmail</button>
          <a className="wb-btn" href={gmailUrl(mail.subject, mail.body)} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />在 Gmail 開啟</a>
          {(['formal', 'short', 'default'] as const).filter(variant => variant !== mailVariant).map(variant => <button type="button" className="wb-btn" key={variant} onClick={() => { setMailDirty(false); setMailVariant(variant); setMail({ ...mail, body: personalizeDraft(s.teacherMail![variant], profile) }); }}>{variant === 'formal' ? '更正式一點' : variant === 'short' ? '更短' : '還原原稿'}</button>)}
          <button type="button" className="wb-btn ghost" onClick={() => toggleDraft('mail', false)}>收起</button>
        </div>
      </div>;
      case 'club': case 'audit': case 'quote': { const value = texts[draft]; if (!value) return null; return <div className="wb-draft" key={draft}>
        <label>主旨<input value={value.subject} onChange={event => { setTextsDirty(previous => new Set(previous).add(draft)); setTexts({ ...texts, [draft]: { ...value, subject: event.target.value } }); }} /></label>
        <label>內容（可直接修改）<textarea className="short" value={value.body} onChange={event => { setTextsDirty(previous => new Set(previous).add(draft)); setTexts({ ...texts, [draft]: { ...value, body: event.target.value } }); }} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={() => copy(`${value.subject}\n\n${value.body}`)}><Copy aria-hidden="true" />複製內容</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft(draft, false)}>收起</button></div>
      </div>; }
      case 'sent': if (!s.reply) return null; return <div className="wb-draft" key={draft}><p className="wb-draft-label">{s.reply.sentLabel}</p><p className="wb-sent">{s.reply.sent}</p>{replyApplied && <><p className="wb-draft-label">收到的回覆</p><p className="wb-sent">{reply}</p></>}<div className="wb-draft-acts"><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('sent', false)}>收起</button></div></div>;
      case 'reply': if (!s.reply) return null; return <div className="wb-draft" key={draft}>
        <label>貼上收到的回覆<textarea className="short" readOnly={!!replyGeneration.status} value={reply} placeholder="把老師、窗口或店家的回覆貼在這裡" onChange={event => setReply(event.target.value)} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" disabled={!!replyGeneration.status} onClick={applyReply}>{replyGeneration.status ? <i className="generation-spinner" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}<span aria-live="polite">{replyGeneration.status || '擷取並重新規劃'}</span></button><button type="button" className="wb-btn" disabled={!!replyGeneration.status} onClick={() => setReply(s.reply!.sample)}>帶入回信範例</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('reply', false)}>收起</button></div>
      </div>;
      case 'form': if (!s.form) return null; return <div className="wb-draft" key={draft}>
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

  const renderActionButton = (action: Action, item: ResItem, group: ResGroup) => {
    const done = action.kind === 'todo' && hasTodo(`wb-${item.id}`);
    const open = action.kind === 'draft' && openDrafts.has(action.draft);
    const ActionIconComponent = action.icon ? actionIcons[action.icon] : null;
    const label = action.kind === 'publish' && isPublished ? '前往布告欄查看' : action.label;
    return <button type="button" key={action.label} className={`wb-btn${action.primary ? ' res' : ''}${open ? ' is-open' : ''}`} disabled={done} aria-expanded={action.kind === 'draft' ? open : undefined} onClick={() => runAction(action, item, group)}>
      {done ? <><Check aria-hidden="true" />已加入待辦</> : <>{ActionIconComponent && <ActionIconComponent aria-hidden="true" />}{label}</>}
    </button>;
  };

  const renderItem = (item: ResItem, group: ResGroup, itemIndex: number) => {
    const status = statusOf(item);
    const drafts = item.actions.flatMap(action => action.kind === 'draft' && openDrafts.has(action.draft) ? [action.draft] : []);
    const isLead = itemIndex === 0;
    const expanded = isLead || allItemsExpanded || expandedItems.has(item.id) || drafts.length > 0;
    if (!expanded) {
      const compactAction = item.actions.find(action => action.primary) ?? item.actions[0];
      return <div className="wb-item is-compact" key={item.id}>
        <div className="wb-item-compact-bar">
          <button type="button" className="wb-item-toggle" aria-expanded={false} onClick={() => toggleExpandItem(item.id)}>
            <ChevronDown aria-hidden="true" />
            <span>{item.title}{live && (item.courseFields || item.id.startsWith('teacher-')) && <small className="wb-resource-sub">{item.courseFields ? item.courseFields.filter(([key])=>key==='授課教師'||key==='上課時間').map(([,value])=>value).join(' · ') : [item.meta.split('、')[0], item.matchedKeyword ? '符合專長：' + item.matchedKeyword : item.meta.split('、').slice(1,3).join('、')].filter(Boolean).join(' · ')}</small>}</span>
          </button>
          {status && <StatusBadge status={status[0]} label={status[1]} />}
          {compactAction && <div className="wb-item-acts">{renderActionButton(compactAction, item, group)}</div>}
        </div>
      </div>;
    }
    return <div className="wb-item" key={item.id}>
      <div className="wb-item-title">
        {!isLead && !allItemsExpanded
          ? <button type="button" className="wb-item-toggle" aria-expanded={true} onClick={() => toggleExpandItem(item.id)}><ChevronUp aria-hidden="true" /><span>{item.title}</span></button>
          : item.title}
        {status && <StatusBadge status={status[0]} label={status[1]} />}
      </div>
      {item.matchedKeyword && <div className="wb-item-meta">符合專長：{item.matchedKeyword}</div>}
      {item.courseFields ? <dl className="wb-course-fields">{item.courseFields.map(([label, value], index) =>
        <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <div className="wb-item-meta">{metaOf(item)}</div>}
      {item.ident && s.identities && <>
        <div className="wb-ident">主辦身分<div className="wb-seg" role="group" aria-label="主辦身分">{(['group', 'club'] as const).map(key => <button type="button" key={key} className={ident === key ? 'on' : ''} aria-pressed={ident === key} onClick={() => changeIdent(key)}>{s.identities![key].label}</button>)}</div></div>
        <div className="wb-next">{s.identities[ident].next}</div>
      </>}
      <div className="wb-item-acts">{item.actions.map(action => renderActionButton(action, item, group))}</div>
      {live && <div className="wb-item-acts"><button className="wb-btn" onClick={()=>{setSelected(null);setResourceId(item.id);setDockOpen(true);setMobileDockOpen(true);}}>詢問 AI</button>{item.id.startsWith('peer-') && <button className="wb-btn" onClick={()=>{setSelected(null);setInviteTarget({user_id:item.id.slice(5),name:item.title});setMatchingOpen(true);scrollToTarget('matching');}}>邀請合作</button>}</div>}
      {live?.project && /^teacher-0x[0-9a-f]{32}$/.test(item.id) &&
        <TeacherMail key={live.project.id + item.id} projectId={live.project.id} teacherId={item.id} />}
      {drafts.map(renderDraft)}
    </div>;
  };

  const renderTodayAction = (action: TodayAction) => {
    switch (action.kind) {
      case 'info': return <button type="button" key={action.label} className="wb-btn" onClick={() => setInfo(action.info)}>{action.label}</button>;
      case 'reply': return <button type="button" key={action.label} className={`wb-btn ${replyApplied ? 'res' : 'accent'}`} onClick={() => jumpTo(s.reply!.groupKey, replyApplied ? 'sent' : 'reply')}>{replyApplied ? action.doneLabel : action.label}</button>;
      case 'matching': return <button type="button" key={action.label} className="wb-btn accent" onClick={goMatching}><Users aria-hidden="true" />{action.label}</button>;
      case 'todo': return <button type="button" key={action.label} className="wb-btn" onClick={() => todo(action.id, action.text, action.source)}>{action.label}</button>;
    }
  };

  const closeDock = () => {
    if (window.matchMedia('(max-width: 1040px)').matches) setMobileDockOpen(false);
    else setDockOpen(false);
  };

  return <>
    <WorkflowStepper current="workbench" onNavigate={onNavigate} />
    <div className={`wb-layout${dockOpen ? '' : ' dock-off'}${mobileDockOpen ? ' mobile-dock-open' : ''}`}>
      <div className="wb-main">
        <div className="wb-head">
          <div>
            <p className="wb-eyebrow"><span aria-hidden="true">//</span> NCU / PROJECT WORKBENCH</p>
            <h1 id="wb-title" className="wb-title"><span>{projectTitle}</span></h1>
            <div className="wb-chips">
              {s.crunch
                ? <button type="button" className={`wb-chip wb-chip-btn${threeDay ? ' is-active' : ''}`} aria-pressed={threeDay} title="點擊查看期限縮短後的重排" onClick={() => applyCrunch(!threeDay)}>
                  <Clock aria-hidden="true" />{deadlineChipLabel}
                  <span className="wb-chip-action"><ArrowLeftRight aria-hidden="true" />{threeDay ? '還原期限' : s.crunch.toggle}</span>
                </button>
                : <span className="wb-chip"><Clock aria-hidden="true" />{deadlineChipLabel}</span>}
              <span className="wb-chip"><Wallet aria-hidden="true" />{budgetChipLabel}</span>
              <span className="wb-chip"><Users aria-hidden="true" />{teamChipLabel}</span>
              <span className="wb-chip"><Flag aria-hidden="true" />{sceneChipLabel}</span>
            </div>
          </div>
          <div className="wb-head-acts">
            <button type="button" className="wb-btn" onClick={() => { setTodoOpen(true); window.setTimeout(() => todoInput.current?.focus(), 0); }}><Plus aria-hidden="true" />新增任務</button>
            {isPublished
              ? <button type="button" className="wb-btn" onClick={() => openBoard(publishedPostId)}><ExternalLink aria-hidden="true" />前往布告欄查看</button>
              : <button type="button" className="wb-btn" onClick={publish}><Pin aria-hidden="true" />刊登到布告欄</button>}
            {publishedHandoff
              ? <button type="button" className="wb-btn" onClick={() => openBoard(publishedHandoff.id)}><BookMarked aria-hidden="true" />查看已發交接卡</button>
              : <button type="button" className="wb-btn" onClick={() => setHandoffModalOpen(true)}><BookMarked aria-hidden="true" />結案交接</button>}
            <button type="button" className="wb-btn primary" onClick={async () => { if(live){try{const stamp=new Date().toLocaleString('zh-TW');await live.patchWorkflow({todos,approach,savedAt:stamp});saveProject();notify('專案進度已儲存至雲端');}catch(e){notify(e instanceof Error?e.message:'儲存失敗');}return;}const stamp = saveProject(); notify(`專案進度已儲存（${stamp}）`); }}><Save aria-hidden="true" />儲存專案</button>
            {savedAt && <span className="wb-saved-at" aria-live="polite">已儲存 {savedAt}</span>}
          </div>
        </div>

        {confirmed?.direction === 'custom' && confirmed.input && (
          <div className="wb-custom-note">
            <p><strong>你的構想：</strong>{confirmed.input} <span>（已帶入校內常用器材、場地與補助規劃骨架，可直接在下方增刪任務）</span></p>
            <button type="button" className="wb-btn ghost" onClick={() => onNavigate('explore')}><PencilLine aria-hidden="true" />調整條件</button>
          </div>
        )}

        {(confirmedSummary.length > 0 || activeCarriedResources.length > 0) && (
          <div className="wb-confirmed-bar">
            <span className="wb-code">CONFIRMED /</span>
            <div className="wb-confirmed-items">
              {confirmedSummary.map(item => <span key={item.label}><b>{item.label}</b>：{item.value}</span>)}
              {activeCarriedResources.length > 0 && <span><b>已投入資源</b>：{resourceSummaryText}</span>}
            </div>
            <button type="button" className="wb-btn ghost" onClick={() => onNavigate('explore')}><PencilLine aria-hidden="true" />修改方向</button>
          </div>
        )}

        <section className={`bp-card wb-today c-${s.today.key}`} aria-label="今天先做這一件">
          <div className="bp-card-body">
            <div className="wb-today-row">
              <div>
                <p className="wb-code"><Sun aria-hidden="true" />TODAY / 今天先做這一件</p>
                <p className="wb-today-title">{today.title}</p>
                <p className="wb-today-note">{today.note}</p>
              </div>
              <div className="wb-today-acts">{s.today.actions.map(renderTodayAction)}</div>
            </div>
            <button type="button" className="wb-todo-toggle" aria-expanded={todoOpen} onClick={() => setTodoOpen(!todoOpen)}>{todoOpen ? '收起其他待辦' : `其他待辦與備案（${openTodos}）`}</button>
            {todoOpen && <div className="wb-todos">
              <ul>{todos.map(item => <li key={item.id} className={item.done ? 'done' : ''}>
                <label><input type="checkbox" checked={item.done} onChange={() => toggleTodo(item.id)} /><span>{item.text}</span></label>
                <small>{item.source}</small>
                <button type="button" aria-label={`刪除 ${item.text}`} onClick={() => removeTodo(item.id)}><X aria-hidden="true" /></button>
              </li>)}</ul>
              <form className="wb-todo-add" onSubmit={event => { event.preventDefault(); const text = newTodo.trim(); if (!text) return; addTodo(`custom-${Date.now()}`, text, '自訂任務'); setNewTodo(''); }}>
                <input ref={todoInput} value={newTodo} onChange={event => setNewTodo(event.target.value)} placeholder="新增任務，例如：週三前寄出詢問信" aria-label="新增任務" />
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
              <span className="wb-compare-meta">{live ? '預估費用：' + activeApproach.knownCost.split(/[。；]/)[0] : activeApproach.knownCost}・{live ? activeApproach.timeNeeded.split(/[。；]/)[0] : activeApproach.timeNeeded}</span>
            </div>
            <div className="wb-compare-acts">
              <button type="button" className="wb-btn" disabled={live?.busy} onClick={() => selectApproach(otherApproach.id)}>改用{otherApproach.id === 'durable' ? '方案 B' : '方案 A'}</button>
              <button type="button" className="wb-btn ghost" aria-expanded={compareOpen} onClick={() => setCompareOpen(!compareOpen)}>
                {compareOpen ? <><ChevronUp aria-hidden="true" />收合比較</> : <><ChevronDown aria-hidden="true" />展開比較 2 個方案</>}
              </button>
            </div>
          </div>
          {compareOpen && live && <div className="wb-live-compare">
            <p>預算上限　<strong>{budgetCap}</strong></p>
            <table><thead><tr><th scope="col">比較項目</th>{s.approaches.map(a=><th key={a.id} scope="col">方案 {a.badge}<br/>{a.title}</th>)}</tr></thead><tbody>
              {([['交付成果','summary'],['預估費用','knownCost'],['所需時間','timeNeeded'],['主要風險','risk']] as const).map(([label,key])=><tr key={key}><th scope="row">{label}</th>{s.approaches.map(a=><td key={a.id}>{a[key].split(/[。；\n]/).find(Boolean) || '待確認'}</td>)}</tr>)}
              <tr><th scope="row">採用方案</th>{s.approaches.map(a=><td key={a.id}><button className="wb-btn" disabled={live.busy || approach===a.id} onClick={()=>selectApproach(a.id)}>{approach===a.id?'目前採用':'改用此方案'}</button></td>)}</tr>
            </tbody></table>
            <details><summary>查看完整說明與估算依據</summary>{s.approaches.map((a,i)=><section key={a.id}><strong>方案 {a.badge}</strong><p>{a.summary}</p><p>{a.knownCost}</p><p>{a.timeNeeded}</p><p>{a.risk}</p><p>{live.project?.plan?.approaches?.[i]?.basis}</p></section>)}</details>
          </div>}
          {compareOpen && !live && <div className="wb-compare-grid">
            {s.approaches.map(item => {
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
            <div className="wb-sec-title"><h2 id="flow-title">實作路徑</h2><small>{live ? '點選步驟，查看相關資源' : '點節點，只亮出這一步用得到的資源'}</small>
              {live && <div className="wb-seg wb-path-switch" role="group" aria-label="實作路徑檢視">
                {(['graph', 'list'] as const).map(view => <button type="button" key={view} className={pathView === view ? 'on' : ''}
                  aria-pressed={pathView === view} onClick={() => setPathView(view)}>{view === 'graph' ? '路徑圖' : '步驟列表'}</button>)}
              </div>}
            </div>
            {live && pathView === 'list' ? <ol className="wb-live-path">
              {s.flow.map((stage, index) => {
                const nodes = Array.isArray(stage) ? stage : [stage];
                const active = nodes.find(node => node.id === selected);
                return <li key={nodes[0].id}>
                  <div className="wb-path-marker" aria-label={`階段 ${index + 1}`}>{index + 1}</div>
                  <div className="wb-path-stage">
                    {nodes.length > 1 && <small>可平行進行</small>}
                    <div className="wb-path-options">{nodes.map(node =>
                      <button type="button" className="wb-node" key={node.id} aria-expanded={node.id === selected}
                        onClick={() => { setResourceId(''); setSelected(node.id === selected ? null : node.id); }}>
                        <span>{node.title}</span><ChevronDown size={16} aria-hidden="true" />
                      </button>
                    )}</div>
                    {active && <div className="wb-path-detail"><strong>{active.title}</strong><p>{nodeNotes[active.id] || active.note}</p></div>}
                  </div>
                </li>;
              })}
            </ol> : <div className={live ? 'wb-flow wb-live-graph' : 'wb-flow'}>
              {s.flow.map((step, index) => <Fragment key={index}>
                {index > 0 && <span className="wb-arrow" aria-hidden="true" />}
                {Array.isArray(step) ? <div className="wb-stack">{step.map(graphNode)}</div> : graphNode(step)}
              </Fragment>)}
            </div>}
            {live && selectedNode && <div className="wb-path-detail" aria-label="步驟相關資源">
              <strong>{pathView === 'graph' ? selectedNode.title + ' · 相關資源' : '相關資源'}</strong>
              {linkedResources.length ? <div className="wb-item-acts">{linkedResources.map(resource =>
                <button type="button" key={resource.id} className="wb-btn" onClick={() => setInfo({
                  eyebrow: '步驟相關資源', title: resource.name, url: resource.url,
                  lines: [...(courseFields(resource)?.map(([label, value]) => label + '：' + value) || [resource.detail]), resource.limit, resource.excerpt].filter((line): line is string => !!line),
                })}>{resource.name}</button>)}</div> : <><p>這一步尚未連結資源。</p>
                  <button type="button" className="wb-btn" disabled={live.busy} onClick={() => void runRequest({
                    action:'ask', id:selectedNode.id, searchIntent:'step-resources', question:'請為「'+selectedNode.title+'」尋找並連結直接用得到的資源。'
                  })}>為這一步找資源</button></>}
            </div>}
          </div>
        </section>

        <div className="wb-sec-title">
          <h2>資源與下一步</h2>
          <small>每一格各自進行——等回覆的時候，可以先做別格</small>
          <div className="wb-res-controls">
            <span className="wb-res-stat">已確認 {confirmedResourceCount} / {visibleItems.length} 項</span>
            <button type="button" className="wb-btn ghost wb-expand-toggle" onClick={() => setAllItemsExpanded(!allItemsExpanded)}>
              {allItemsExpanded ? <><ChevronUp aria-hidden="true" />收合次要項目</> : <><ChevronDown aria-hidden="true" />展開全部細節</>}
            </button>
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
          {s.resourceGroups.map((group, index) => {
            const Icon = groupIcons[group.key];
            const items = revealed.has(group.key) ? [...group.items, ...group.more] : group.items;
            const wide = items.some(item => item.actions.some(action => action.kind === 'draft' && openDrafts.has(action.draft) && wideDrafts.includes(action.draft)));
            return <section key={group.key} id={`r-${group.key}`} className={`bp-card wb-res c-${group.key}${wide ? ' wide' : ''}${dimmed(group.key) ? ' dim' : ''}${flashKey === group.key ? ' is-flash' : ''}`} aria-labelledby={`res-${group.key}`}>
              <div className="bp-card-body">
                <header className="wb-res-head">
                  <span className="wb-res-ico"><Icon aria-hidden="true" /></span>
                  <div><h3 id={`res-${group.key}`}>{group.name}</h3><small>{group.countLabel}</small></div>
                  {s.reply && group.key === s.reply.groupKey && !replyApplied && <StatusBadge status="pending" label={s.reply.pendingFlag} className="wb-res-flag" />}
                  <span className="wb-res-code">R / 0{index + 1}</span>
                </header>
                <div className="wb-items">{items.map((item, itemIndex) => renderItem(item, group, itemIndex))}</div>
                <footer className="wb-res-foot">
                  <span>{revealed.has(group.key) || !group.more.length ? '已顯示全部' : `還有 ${group.more.length} 筆`}</span>
                  {live && group.key==='people' && <button className="wb-btn" onClick={()=>{setMatchingOpen(true);scrollToTarget('matching');}}>找隊友</button>}
                  {live && group.key === 'equip' && <button type="button" className="wb-btn" onClick={() => setSoftwareOpen(true)}>瀏覽校園軟體</button>}
                  {live && <button className="wb-btn" disabled={live.busy} onClick={()=>sendChat('再找其他「'+group.name+'」資源，略過已列出的項目','similar')}>＋ 讓 AI 再找</button>}{!revealed.has(group.key) && group.more.length > 0 && <button type="button" disabled={searching === group.key} onClick={() => { setSearching(group.key); window.setTimeout(() => { setRevealed(previous => new Set(previous).add(group.key)); setSearching(null); }, 650); }}>{searching === group.key ? 'AI 搜尋中…' : '＋ 讓 AI 再找'}</button>}
                </footer>
              </div>
            </section>;
          })}
        </div>

        {softwareOpen && <Modal title="中央大學校園軟體" eyebrow="設備與工具" onClose={() => setSoftwareOpen(false)}>
          <p>請用中大帳號登入校方平台，依身分確認授權資格、適用版本與安裝方式。</p>
          <a href="https://software.ncu.edu.tw/softwareList" target="_blank" rel="noopener noreferrer">校方授權軟體清單</a>
          {softwareGroups.map(group => <details className="wb-item" key={group}>
            <summary>{group}</summary>
            <ul>
              {campusSoftware.filter(resource => resource.group === group).map(resource => <li key={resource.id}>
                <h4>{resource.name}</h4>
                <p>{resource.limit}</p>
                <div className="wb-item-acts">
                  <a className="wb-btn" href={resource.url} target="_blank" rel="noopener noreferrer">查看來源</a>
                  <button type="button" className="wb-btn" onClick={() => {
                    setSoftwareOpen(false);
                    setSelected(null);
                    setResourceId(resource.id);
                    setDockOpen(true);
                    setMobileDockOpen(true);
                  }}>詢問 AI</button>
                </div>
              </li>)}
            </ul>
          </details>)}
          <p>校方的 VMware Horizon Client 對應舊版 VDI 服務，該服務已於 2026 年 8 月 31 日停止。 <a href="https://www.cc.ncu.edu.tw/p/406-1033-11257%2Cr19.php?Lang=zh-tw" target="_blank" rel="noopener noreferrer">查看計中公告</a></p>
        </Modal>}

        {live?.project && matchingOpen && <PartnerPanel key={live.project.id} target={inviteTarget} clearTarget={()=>setInviteTarget(undefined)} onPublish={publish} onOpenBoard={()=>openBoard(publishedPostId)} onClose={()=>{setInviteTarget(undefined);setMatchingOpen(false);scrollToTarget('people');}}/>}
        {s.matching && matchingOpen && <MatchingPanel matching={s.matching} flashing={flashKey === 'matching'} onClose={() => { setMatchingOpen(false); scrollToTarget('people'); }} onOpenBoard={() => openBoard(publishedPostId)} />}
      </div>

      {mobileDockOpen && <div className="wb-dock-backdrop" aria-hidden="true" onClick={() => setMobileDockOpen(false)} />}
      <aside className="wb-dock" role={mobileDockOpen && isNarrow ? 'dialog' : undefined} aria-modal={mobileDockOpen && isNarrow || undefined} aria-label="詢問 AI">
        <div className="wb-dock-body">
          <div className="wb-dock-head"><Sparkles aria-hidden="true" /><h2>詢問 AI</h2><button type="button" className="wb-btn ghost" onClick={closeDock}>收合<ChevronsRight aria-hidden="true" /></button></div>
          <div className="wb-msgs" ref={msgList} aria-live="polite">
            {messages.map(message => <div key={message.turn?.id || message.id} className={`wb-msg ${message.role}`}>
              {rich(message.text)}
              {message.turn?.claims?.map((claim,i)=><p key={i}>{claim.text} {claim.sources.map(c=><Source key={c.id} source={c}/>)}</p>)}
              {!!message.turn?.citations?.length && <details><summary>參考來源</summary>{message.turn.citations.map(c=><Source key={c.id} source={c}/>)}</details>}
              {!!message.turn?.warnings?.length && <details><summary>查詢紀錄與待確認事項</summary>{message.turn.warnings.map((w,i)=><p key={i}>{w}</p>)}</details>}
              {message.retry && <button className="wb-btn" disabled={live?.busy} onClick={()=>void runRequest(message.retry!, false)}>重試</button>}
              {message.options && <div className={`wb-opts${message.used ? ' used' : ''}`}>{message.options.map(option => <button type="button" key={option} disabled={message.used || !!chatGeneration.status} onClick={() => pick(message, option)}>{option}</button>)}</div>}
            </div>)}
            {replyStatus && <div className="wb-msg ai generation-message"><i className="generation-spinner" aria-hidden="true" />{replyStatus}</div>}
            {live?.project?.proposal && <section className="wb-proposal" aria-label="待套用的路徑">
              <h3>待套用的路徑</h3>
              <PlanChanges key={live.project.revision} project={live.project} />
              <button type="button" className="wb-btn primary" disabled={live.busy} onClick={() => void live.request('apply','').then(() => {
                if (live.project?.proposal?.targetApproach) setApproach(live.project.proposal.targetApproach);
                push('ai', '已套用新路徑。');
              }).catch(e => notify(e.message))}>確認套用</button>
            </section>}
          </div>
          <div className="wb-quick-prompts" aria-label="快速提問">
            {prompts.map(text => <button type="button" key={text} disabled={reading||live?.busy||!!chatGeneration.status} onClick={() => sendChat(text,text==='再找相似資源'?'similar':scopedResource||selectedNode?'current':undefined)}>{text}</button>)}
          </div>
          <div className={live ? "wb-dock-in wb-live-composer" : "wb-dock-in"}>
            {live && <div><label>追問欄位<select aria-label="追問欄位" value={fieldKey} onChange={e=>setFieldKey(e.target.value)}><option value="">整張卡或任務</option>{['期限','預算','資格','檔期','申請方式'].map(f=><option key={f}>{f}</option>)}</select></label><span>詢問範圍：{scopedResource || selectedNode ? <button className="wb-btn" onClick={()=>{setResourceId('');setSelected(null);setFieldKey('');}}>{scopedResource?.name || selectedNode?.title} ×</button> : '整個專案'}</span>
              <button className="wb-btn" disabled={!chat.trim()||live.busy||reading} onClick={() => void requestRevision(chat.trim(), undefined, resourceId || selected || undefined)}>建議重排</button></div>}
            <button type="button" className="wb-btn" aria-label="附上文件" title="附上文件" disabled={reading||live?.busy||!!chatGeneration.status} onClick={() => chatFile.current?.click()}><Paperclip aria-hidden="true" /></button>
            <input ref={chatFile} type="file" multiple hidden accept={live?acceptedFiles:undefined} onChange={async event => { if(live){const files=Array.from(event.target.files||[]);event.target.value='';setReading(true);try{const extracted=await readAttachments(files);setChat(old=>[old,extracted].filter(Boolean).join('\n\n'));}catch(e){notify(e instanceof Error?e.message:'附件讀取失敗');}finally{setReading(false);}return;} const names = Array.from(event.target.files || []).map(file => file.name); event.target.value = ''; if (!names.length) return; push('me', `已附上文件：${names.join('、')}`); later(() => push('ai', `收到 ${names.length} 份文件，我會從裡面擷取規格、日期與費用，更新相關的資源格。`)); }} />
            <textarea value={chat} aria-label="輸入給 AI 的訊息" placeholder={`例如：${prompts[0]}`} onChange={event => setChat(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && !event.shiftKey) { event.preventDefault(); sendChat(); } }} />
            <button type="button" className="wb-btn primary" disabled={reading||live?.busy||!!chatGeneration.status} onClick={() => sendChat()}><Send aria-hidden="true" />送出</button>
          </div>
        </div>
      </aside>
    </div>
    {(isNarrow ? !mobileDockOpen : !dockOpen) && (
      <button
        type="button"
        className={`wb-btn primary wb-fab${isNarrow ? ' wb-fab--mobile' : ''}`}
        onClick={() => isNarrow ? setMobileDockOpen(true) : setDockOpen(true)}
      >
        <Sparkles aria-hidden="true" />{isNarrow ? `詢問 AI（${messages.length}）` : '詢問 AI'}
      </button>
    )}
    {info && <InfoModal info={info} onClose={() => setInfo(null)} />}
    {handoff && <HandoffModal project={handoff} saved={hasTodo(`board-${handoff.id}`)} onClose={() => setHandoff(null)} onSave={() => todo(`board-${handoff.id}`, `參考交接卡：${handoff.title}`, '作品與經驗')} onContact={() => { setContactProject(handoff); setHandoff(null); }} closeLabel="返回工作台" />}
    {handoffModalOpen && (
      <Modal title={`結案並建立交接卡：${projectTitle}`} eyebrow="EXPERIENCE HANDOFF / PUBLISH" onClose={() => setHandoffModalOpen(false)}>
        <p className="demo-note application-notice">記錄這次實作實際用到的資源與踩坑經驗，發布後會公開在校園布告欄「已結案」，讓下一組學弟妹直接受惠。</p>
        <form className="application-form" onSubmit={async event => {
          event.preventDefault();
          if(live?.project){try{await live.publish({id:live.project.id,status:'closed',mine:true,title:projectTitle,team:profile.name,summary:handoffForm.improve,tags:[{category:'exp',label:'交接卡'}],date:new Date().toISOString().slice(0,10),members:1,outcome:handoffForm.outcome,handoff:{...handoffForm,attachments:[],conditions:'依專案條件確認',checkedAt:new Date().toISOString().slice(0,10)}});setHandoffModalOpen(false);notify('交接卡已刊登');}catch(e){notify(e instanceof Error?e.message:'刊登失敗');}return;}
          const created = publishHandoff({
            team: `${new Date().getFullYear()}・${profile.department || '中央大學'}・${profile.name}`,
            ...handoffForm,
          });
          setHandoffModalOpen(false);
          notify(`已發布「${created.title}」交接卡到布告欄！`);
        }}>
          <label>專案最終成果 <span>必填</span><input required maxLength={300} value={handoffForm.outcome} onChange={event => setHandoffForm({ ...handoffForm, outcome: event.target.value })} /></label>
          <label>01 實際用了什麼（器材、場地、課程或協助） <span>必填</span><textarea required maxLength={800} rows={3} value={handoffForm.used} onChange={event => setHandoffForm({ ...handoffForm, used: event.target.value })} /></label>
          <label>02 哪一步卡最久 <span>必填</span><textarea required maxLength={800} rows={3} value={handoffForm.challenge} onChange={event => setHandoffForm({ ...handoffForm, challenge: event.target.value })} /></label>
          <label>03 重做會怎麼改（給下一組的一句話建議） <span>必填</span><textarea required maxLength={800} rows={2} value={handoffForm.improve} onChange={event => setHandoffForm({ ...handoffForm, improve: event.target.value })} /></label>
          <label>可交接的剩餘器材或參考資料 <span>選填</span><input maxLength={300} value={handoffForm.remaining} onChange={event => setHandoffForm({ ...handoffForm, remaining: event.target.value })} /></label>
          <div className="dialog-actions">
            <button className="board-button orange" type="submit"><BookMarked aria-hidden="true" />發布交接卡到布告欄</button>
            <button className="board-button" type="button" onClick={() => setHandoffModalOpen(false)}>取消</button>
          </div>
        </form>
      </Modal>
    )}
    {contactProject && <ContactModal project={contactProject} onClose={() => setContactProject(null)} onSubmit={async message => { if(live){try{await live.contact(contactProject.id,'contact',message);}catch(e){notify(e instanceof Error?e.message:'送出失敗');return;}}setContactProject(null); notify(`已傳訊給「${contactProject.title}」計畫人（對方同意後才顯示聯絡方式）`); }} />}
  </>;
}

function Source({source}:{source:{id:string;name:string;url?:string}}) {
  return <span className="wb-source">{source.url && /^https?:\/\//.test(source.url) ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a> : source.name}</span>;
}

function FlowButton({ node, note, selected, onSelect, compact }: { node: FlowNode; note?: string; selected: boolean; onSelect: () => void; compact?: boolean }) {
  return <button type="button" className={`wb-node${node.goal ? ' goal' : ''}${node.done ? ' done' : ''}${selected ? ' sel' : ''}${note ? ' changed' : ''}`} aria-pressed={selected} onClick={onSelect}>
    {compact ? <span className="wb-graph-label" title={node.title}>{node.title}</span> : <>{node.title}<small>{note || node.note}</small></>}
    {node.res.length > 0 && <span className="wb-node-dots">{[...new Set(node.res)].map(key => <i key={key} className={`res-dot c-${key}`} />)}</span>}
  </button>;
}
