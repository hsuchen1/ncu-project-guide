/**
 * 專案工作台、校園布告欄與雙向媒合的全域狀態管理（Demo Context）
 *
 * 儲存與同步策略：
 * - 工作台個人進度（待辦清單、目前方案、儲存時間、專案列表）保存於 `sessionStorage`，重整不遺失。
 * - 跨帳號協作資料（布告欄刊登／交接卡、組隊邀請、入隊審核）透過 `localStorage` 與 `storage` 事件
 *   即時同步至同瀏覽器的其他分頁，支援發起人與受邀同學雙視窗即時媒合互動。
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { bulletinProjects, type BulletinProject, type ClosedProject, type OpenProject } from '../data/bulletinProjects';
import { ownerProjects, scenarioIds, scenarios, type Applicant, type Scenario, type WorkbenchTarget } from '../data/scenarios';
import type { ApproachId, DraftId, ScenarioId } from '../data/workbench';

export type Todo = { id: string; text: string; source: string; done: boolean };
export type PlanRequest = { version: number; mode: 'idea' | 'res'; prompt: string; files: string[] };
export type ResourceTarget = WorkbenchTarget & { version: number };
export type InviteStatus = 'invited' | 'accepted' | 'declined';
export type ReviewStatus = 'accepted' | 'declined';
export type ReplyProgress = { text: string; applied: boolean };
export type UserProjectEntry = { key: string; scenario: ScenarioId; title: string; state: string };
export type HandoffInput = {
  team: string;
  outcome: string;
  used: string;
  challenge: string;
  improve: string;
  remaining: string;
};

type StoredWorkbenchState = {
  version: 1;
  scenarioId: ScenarioId;
  projectTitle: string;
  todoLists: Record<ScenarioId, Todo[]>;
  customBoardPosts: BulletinProject[];
  plan: PlanRequest;
  invites: Record<string, InviteStatus>;
  inviteMessages: Record<string, string>;
  reviews: Record<string, ReviewStatus>;
  boardApplications: Applicant[];
  savedAtByScenario: Partial<Record<ScenarioId, string>>;
  approachesByScenario: Partial<Record<ScenarioId, ApproachId>>;
  repliesByScenario: Partial<Record<ScenarioId, ReplyProgress>>;
  userProjects?: UserProjectEntry[];
};

type SharedCollabState = {
  version: 1;
  customBoardPosts: BulletinProject[];
  invites: Record<string, InviteStatus>;
  inviteMessages: Record<string, string>;
  reviews: Record<string, ReviewStatus>;
  boardApplications: Applicant[];
};

const WORKBENCH_STORAGE_KEY = 'ncu.demo.workbench.v1';
export const SHARED_COLLAB_KEY = 'ncu.demo.collab.v1';

const defaultUserProjects = (): UserProjectEntry[] => ownerProjects.map(item => ({
  key: `${item.scenario}:${scenarios[item.scenario].title}`,
  scenario: item.scenario,
  title: scenarios[item.scenario].title,
  state: item.state,
}));

function loadSharedCollab(key = SHARED_COLLAB_KEY): SharedCollabState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SharedCollabState>;
    if (parsed?.version !== 1) return null;
    return {
      version: 1,
      customBoardPosts: Array.isArray(parsed.customBoardPosts) ? parsed.customBoardPosts : [],
      invites: parsed.invites && typeof parsed.invites === 'object' ? parsed.invites : {},
      inviteMessages: parsed.inviteMessages && typeof parsed.inviteMessages === 'object' ? parsed.inviteMessages : {},
      reviews: parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : {},
      boardApplications: Array.isArray(parsed.boardApplications) ? parsed.boardApplications : [],
    };
  } catch {
    return null;
  }
}

type DemoValue = {
  scenario: Scenario;
  setScenario: (id: ScenarioId, title?: string) => void;
  projectTitle: string;
  setProjectTitle: (title: string) => void;
  todos: Todo[];
  hasTodo: (id: string) => boolean;
  addTodo: (id: string, text: string, source: string) => boolean;
  toggleTodo: (id: string) => void;
  removeTodo: (id: string) => void;
  boardProjects: BulletinProject[];
  /** Publishes the current project to the bulletin board using its scenario's post. */
  publishProject: () => string | null;
  isPublished: boolean;
  publishedPostId: string | null;
  publishHandoff: (input: HandoffInput) => ClosedProject;
  publishedHandoff: ClosedProject | null;
  highlightedBoardId: string | null;
  setHighlightedBoardId: (id: string | null) => void;
  savedAt: string | null;
  saveProject: () => string;
  userProjects: UserProjectEntry[];
  approach: ApproachId;
  setApproach: (id: ApproachId) => void;
  replyState: ReplyProgress;
  setReplyState: (next: ReplyProgress) => void;
  plan: PlanRequest;
  startPlan: (request: Omit<PlanRequest, 'version'>) => void;
  aiQueue: string[];
  askAi: (text: string) => void;
  consumeAi: () => void;
  resourceTarget: ResourceTarget | null;
  jumpToResource: (key: WorkbenchTarget['key'], draft?: DraftId) => void;
  clearResourceTarget: () => void;
  // Teammate matching — shared by both demo logins so each side sees the other's actions.
  invites: Record<string, InviteStatus>;
  invite: (candidateId: string, message: string) => void;
  inviteMessages: Record<string, string>;
  withdrawInvite: (candidateId: string) => void;
  respondInvite: (candidateId: string, status: Exclude<InviteStatus, 'invited'>) => void;
  reviews: Record<string, ReviewStatus>;
  reviewApplication: (applicationId: string, status: ReviewStatus) => void;
  boardApplications: Applicant[];
  addApplication: (applicant: Applicant) => void;
};

const DemoContext = createContext<DemoValue | null>(null);
const seedTodos = () => Object.fromEntries(scenarioIds.map(id => [id, scenarios[id].seedTodos.map(todo => ({ ...todo, done: false }))])) as Record<ScenarioId, Todo[]>;

function loadStoredWorkbench(key = WORKBENCH_STORAGE_KEY): StoredWorkbenchState | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredWorkbenchState>;
    if (parsed?.version !== 1 || !parsed.scenarioId || !scenarioIds.includes(parsed.scenarioId)) return null;
    const defaults = seedTodos();
    const mergedTodos = Object.fromEntries(
      scenarioIds.map(id => [id, Array.isArray(parsed.todoLists?.[id]) ? parsed.todoLists![id] : defaults[id]]),
    ) as Record<ScenarioId, Todo[]>;
    return {
      version: 1,
      scenarioId: parsed.scenarioId,
      projectTitle: typeof parsed.projectTitle === 'string' && parsed.projectTitle ? parsed.projectTitle : scenarios[parsed.scenarioId].title,
      todoLists: mergedTodos,
      customBoardPosts: Array.isArray(parsed.customBoardPosts) ? parsed.customBoardPosts : [],
      plan: parsed.plan && typeof parsed.plan.version === 'number' ? parsed.plan : { version: 0, mode: 'idea', prompt: '', files: [] },
      invites: parsed.invites && typeof parsed.invites === 'object' ? parsed.invites : {},
      inviteMessages: parsed.inviteMessages && typeof parsed.inviteMessages === 'object' ? parsed.inviteMessages : {},
      reviews: parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : {},
      boardApplications: Array.isArray(parsed.boardApplications) ? parsed.boardApplications : [],
      savedAtByScenario: parsed.savedAtByScenario && typeof parsed.savedAtByScenario === 'object' ? parsed.savedAtByScenario : {},
      approachesByScenario: parsed.approachesByScenario && typeof parsed.approachesByScenario === 'object' ? parsed.approachesByScenario : {},
      repliesByScenario: parsed.repliesByScenario && typeof parsed.repliesByScenario === 'object' ? parsed.repliesByScenario : {},
      userProjects: Array.isArray(parsed.userProjects) && parsed.userProjects.length > 0 ? parsed.userProjects : defaultUserProjects(),
    };
  } catch {
    return null;
  }
}

export function DemoProvider({ children, scope, liveScenario, initialPlan, progress }: { children: ReactNode; scope?: string; liveScenario?: Scenario; initialPlan?:PlanRequest; progress?:{todos?:Todo[];approach?:ApproachId;savedAt?:string} }) {
  const key = scope || WORKBENCH_STORAGE_KEY;
  const sharedKey = scope ? scope + ".board" : SHARED_COLLAB_KEY;
  const [initial] = useState(() => loadStoredWorkbench(key));
  const [sharedInitial] = useState(() => loadSharedCollab(sharedKey));
  const [scenarioId, setScenarioId] = useState<ScenarioId>(() => liveScenario?.id ?? initial?.scenarioId ?? 'pingpong');
  const [projectTitle, setProjectTitle] = useState(() => initial?.projectTitle ?? scenarios.pingpong.title);
  const [todoLists, setTodoLists] = useState<Record<ScenarioId, Todo[]>>(() => progress?.todos && liveScenario ? {...seedTodos(),[liveScenario.id]:progress.todos} : initial?.todoLists ?? (scope ? Object.fromEntries(scenarioIds.map(id => [id, []])) as unknown as Record<ScenarioId, Todo[]> : seedTodos()));
  const [customBoardPosts, setCustomBoardPosts] = useState<BulletinProject[]>(() => sharedInitial?.customBoardPosts ?? initial?.customBoardPosts ?? []);
  const [plan, setPlan] = useState<PlanRequest>(() => initial?.plan ?? initialPlan ?? { version: 0, mode: 'idea', prompt: '', files: [] });
  const [aiQueue, setAiQueue] = useState<string[]>([]);
  const [resourceTarget, setResourceTarget] = useState<ResourceTarget | null>(null);
  const [invites, setInvites] = useState<Record<string, InviteStatus>>(() => sharedInitial?.invites ?? initial?.invites ?? {});
  const [inviteMessages, setInviteMessages] = useState<Record<string, string>>(() => sharedInitial?.inviteMessages ?? initial?.inviteMessages ?? {});
  const [reviews, setReviews] = useState<Record<string, ReviewStatus>>(() => sharedInitial?.reviews ?? initial?.reviews ?? {});
  const [boardApplications, setBoardApplications] = useState<Applicant[]>(() => sharedInitial?.boardApplications ?? initial?.boardApplications ?? []);
  const [savedAtByScenario, setSavedAtByScenario] = useState<Partial<Record<ScenarioId, string>>>(() => progress?.savedAt && liveScenario ? {[liveScenario.id]:progress.savedAt} : initial?.savedAtByScenario ?? {});
  const [approachesByScenario, setApproachesByScenario] = useState<Partial<Record<ScenarioId, ApproachId>>>(() => progress?.approach && liveScenario ? {[liveScenario.id]:progress.approach} : initial?.approachesByScenario ?? {});
  const [repliesByScenario, setRepliesByScenario] = useState<Partial<Record<ScenarioId, ReplyProgress>>>(() => initial?.repliesByScenario ?? {});
  const [userProjects, setUserProjects] = useState<UserProjectEntry[]>(() => initial?.userProjects ?? (scope ? [] : defaultUserProjects()));
  const [highlightedBoardId, setHighlightedBoardId] = useState<string | null>(null);

  const boardProjects = [...customBoardPosts, ...(scope ? [] : bulletinProjects)];
  const scenario = liveScenario ?? scenarios[scenarioId];
  const todos = todoLists[scenarioId];

  const upsertUserProject = (id: ScenarioId, title: string, stateText?: string) => {
    const cleanTitle = title || scenarios[id].title;
    const key = `${id}:${cleanTitle}`;
    setUserProjects(previous => {
      const existing = previous.find(item => item.key === key);
      if (existing) {
        if (!stateText || existing.state === stateText) return previous;
        return previous.map(item => item.key === key ? { ...item, state: stateText } : item);
      }
      return [{ key, scenario: id, title: cleanTitle, state: stateText || `進行中・${scenarios[id].sceneChip}` }, ...previous];
    });
  };

  useEffect(() => {
    try {
      const payload: StoredWorkbenchState = {
        version: 1,
        scenarioId,
        projectTitle,
        todoLists,
        customBoardPosts,
        plan,
        invites,
        inviteMessages,
        reviews,
        boardApplications,
        savedAtByScenario,
        approachesByScenario,
        repliesByScenario,
        userProjects,
      };
      sessionStorage.setItem(key, JSON.stringify(payload));
    } catch {
      // Storage may be disabled in privacy-restricted contexts; continue in memory.
    }
  }, [scenarioId, projectTitle, todoLists, customBoardPosts, plan, invites, inviteMessages, reviews, boardApplications, savedAtByScenario, approachesByScenario, repliesByScenario, userProjects]);

  // Sync shared matching & bulletin board state across browser tabs/windows via localStorage.
  useEffect(() => {
    try {
      const shared: SharedCollabState = { version: 1, customBoardPosts, invites, inviteMessages, reviews, boardApplications };
      localStorage.setItem(sharedKey, JSON.stringify(shared));
    } catch {
      // Ignore storage write failures when blocked.
    }
  }, [customBoardPosts, invites, inviteMessages, reviews, boardApplications]);

  // 跨分頁即時同步：監聽其他分頁寫入 localStorage 的媒合邀請與布告欄變動
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== sharedKey) return;
      const incoming = loadSharedCollab(sharedKey);
      if (!incoming) return;
      setCustomBoardPosts(incoming.customBoardPosts);
      setInvites(incoming.invites);
      setInviteMessages(incoming.inviteMessages);
      setReviews(incoming.reviews);
      setBoardApplications(incoming.boardApplications);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setScenario = (id: ScenarioId, title?: string) => {
    const resolvedTitle = title || scenarios[id].title;
    setScenarioId(id);
    setProjectTitle(resolvedTitle);
    upsertUserProject(id, resolvedTitle);
  };
  const updateTodos = (update: (list: Todo[]) => Todo[]) => setTodoLists(previous => ({ ...previous, [scenarioId]: update(previous[scenarioId]) }));
  const hasTodo = (id: string) => todos.some(todo => todo.id === id);
  const addTodo = (id: string, text: string, source: string) => {
    if (hasTodo(id)) return false;
    updateTodos(list => [...list, { id, text, source, done: false }]);
    return true;
  };
  const toggleTodo = (id: string) => updateTodos(list => list.map(todo => todo.id === id ? { ...todo, done: !todo.done } : todo));
  const removeTodo = (id: string) => updateTodos(list => list.filter(todo => todo.id !== id));

  const openMatch = boardProjects.find(project => project.status === 'open' && project.mine && project.title === projectTitle) ?? null;
  const isPublished = !!openMatch;
  const publishedPostId = openMatch?.id ?? null;
  const publishProject = () => {
    if (openMatch) return null;
    const id = String(boardProjects.length + 1).padStart(2, '0');
    const next: OpenProject = { ...scenario.boardPost, id, status: 'open', title: projectTitle, mine: true };
    setCustomBoardPosts(previous => [next, ...previous]);
    setHighlightedBoardId(id);
    return id;
  };

  /** 結案交接：將本次實作成果、踩坑經驗與剩餘材料打包成「已結案交接卡」發布至校園布告欄。 */
  const publishedHandoff = (customBoardPosts.find(project => project.status === 'closed' && project.mine && project.title === projectTitle) as ClosedProject | undefined) ?? null;
  const publishHandoff = (input: HandoffInput): ClosedProject => {
    const id = publishedHandoff?.id ?? String(boardProjects.length + 1).padStart(2, '0');
    const now = new Date();
    const ym = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    const ymd = `${ym}/${String(now.getDate()).padStart(2, '0')}`;
    const next: ClosedProject = {
      id,
      status: 'closed',
      mine: true,
      title: projectTitle,
      team: input.team,
      summary: input.improve,
      tags: [{ category: 'exp', label: '交接卡' }, ...scenario.boardPost.tags.slice(0, 2)],
      date: ym,
      members: scenario.boardPost.members,
      outcome: input.outcome,
      handoff: {
        used: input.used,
        challenge: input.challenge,
        improve: input.improve,
        remaining: input.remaining,
        conditions: `${scenario.sceneChip}・適合校內團隊參考；借用身分、費用與檔期請依當學期官方公告重新核對。`,
        attachments: [`${projectTitle}-實作紀錄.pdf`, `${projectTitle}-資源與材料清單.csv`],
        checkedAt: ymd,
      },
    };
    setCustomBoardPosts(previous => [next, ...previous.filter(item => item.id !== id)]);
    setHighlightedBoardId(id);
    upsertUserProject(scenarioId, projectTitle, '已結案・交接卡已發');
    return next;
  };

  const savedAt = savedAtByScenario[scenarioId] ?? null;
  const saveProject = () => {
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setSavedAtByScenario(previous => ({ ...previous, [scenarioId]: stamp }));
    upsertUserProject(scenarioId, projectTitle, `進行中・已儲存 ${stamp}`);
    return stamp;
  };

  const approach = approachesByScenario[scenarioId] ?? 'fast';
  const setApproach = (id: ApproachId) => setApproachesByScenario(previous => ({ ...previous, [scenarioId]: id }));
  const replyState = repliesByScenario[scenarioId] ?? { text: '', applied: false };
  const setReplyState = (next: ReplyProgress) => setRepliesByScenario(previous => ({ ...previous, [scenarioId]: next }));

  const startPlan = (request: Omit<PlanRequest, 'version'>) => setPlan(previous => ({ ...request, version: previous.version + 1 }));
  const askAi = (text: string) => setAiQueue(previous => [...previous, text]);
  const consumeAi = () => setAiQueue([]);
  const jumpToResource = (key: WorkbenchTarget['key'], draft?: DraftId) => setResourceTarget(previous => ({ version: (previous?.version ?? 0) + 1, key, draft }));
  const clearResourceTarget = () => setResourceTarget(null);
  const invite = (id: string, message: string) => { setInvites(previous => ({ ...previous, [id]: 'invited' })); setInviteMessages(previous => ({ ...previous, [id]: message })); };
  const withdrawInvite = (id: string) => setInvites(previous => { const next = { ...previous }; delete next[id]; return next; });
  const respondInvite = (id: string, status: Exclude<InviteStatus, 'invited'>) => setInvites(previous => ({ ...previous, [id]: status }));
  const reviewApplication = (id: string, status: ReviewStatus) => setReviews(previous => ({ ...previous, [id]: status }));
  const addApplication = (applicant: Applicant) => setBoardApplications(previous => [...previous.filter(item => item.id !== applicant.id), applicant]);

  return <DemoContext.Provider value={{
    scenario, setScenario, projectTitle: liveScenario?.title ?? projectTitle, setProjectTitle, todos, hasTodo, addTodo, toggleTodo, removeTodo,
    boardProjects, publishProject, isPublished, publishedPostId, publishHandoff, publishedHandoff,
    highlightedBoardId, setHighlightedBoardId, savedAt, saveProject, userProjects, approach, setApproach, replyState, setReplyState,
    plan, startPlan, aiQueue, askAi, consumeAi,
    resourceTarget, jumpToResource, clearResourceTarget,
    invites, invite, inviteMessages, withdrawInvite, respondInvite, reviews, reviewApplication, boardApplications, addApplication,
  }}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error('DemoProvider is required');
  return context;
}
