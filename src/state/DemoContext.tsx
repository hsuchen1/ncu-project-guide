import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { bulletinProjects, type BulletinProject, type ClosedProject, type OpenProject } from '../data/bulletinProjects';
import { scenarioIds, scenarios, type Applicant, type Scenario, type WorkbenchTarget } from '../data/scenarios';
import type { ApproachId, DraftId, ScenarioId } from '../data/workbench';

export type Todo = { id: string; text: string; source: string; done: boolean };
export type PlanRequest = { version: number; mode: 'idea' | 'res'; prompt: string; files: string[] };
export type ResourceTarget = WorkbenchTarget & { version: number };
export type InviteStatus = 'invited' | 'accepted' | 'declined';
export type ReviewStatus = 'accepted' | 'declined';
export type ReplyProgress = { text: string; applied: boolean };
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
};

const WORKBENCH_STORAGE_KEY = 'ncu.demo.workbench.v1';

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

function loadStoredWorkbench(): StoredWorkbenchState | null {
  try {
    const raw = sessionStorage.getItem(WORKBENCH_STORAGE_KEY);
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
    };
  } catch {
    return null;
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadStoredWorkbench);
  const [scenarioId, setScenarioId] = useState<ScenarioId>(() => initial?.scenarioId ?? 'pingpong');
  const [projectTitle, setProjectTitle] = useState(() => initial?.projectTitle ?? scenarios.pingpong.title);
  const [todoLists, setTodoLists] = useState<Record<ScenarioId, Todo[]>>(() => initial?.todoLists ?? seedTodos());
  const [customBoardPosts, setCustomBoardPosts] = useState<BulletinProject[]>(() => initial?.customBoardPosts ?? []);
  const [plan, setPlan] = useState<PlanRequest>(() => initial?.plan ?? { version: 0, mode: 'idea', prompt: '', files: [] });
  const [aiQueue, setAiQueue] = useState<string[]>([]);
  const [resourceTarget, setResourceTarget] = useState<ResourceTarget | null>(null);
  const [invites, setInvites] = useState<Record<string, InviteStatus>>(() => initial?.invites ?? {});
  const [inviteMessages, setInviteMessages] = useState<Record<string, string>>(() => initial?.inviteMessages ?? {});
  const [reviews, setReviews] = useState<Record<string, ReviewStatus>>(() => initial?.reviews ?? {});
  const [boardApplications, setBoardApplications] = useState<Applicant[]>(() => initial?.boardApplications ?? []);
  const [savedAtByScenario, setSavedAtByScenario] = useState<Partial<Record<ScenarioId, string>>>(() => initial?.savedAtByScenario ?? {});
  const [approachesByScenario, setApproachesByScenario] = useState<Partial<Record<ScenarioId, ApproachId>>>(() => initial?.approachesByScenario ?? {});
  const [repliesByScenario, setRepliesByScenario] = useState<Partial<Record<ScenarioId, ReplyProgress>>>(() => initial?.repliesByScenario ?? {});
  const [highlightedBoardId, setHighlightedBoardId] = useState<string | null>(null);

  const boardProjects = [...customBoardPosts, ...bulletinProjects];
  const scenario = scenarios[scenarioId];
  const todos = todoLists[scenarioId];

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
      };
      sessionStorage.setItem(WORKBENCH_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage may be disabled in privacy-restricted contexts; continue in memory.
    }
  }, [scenarioId, projectTitle, todoLists, customBoardPosts, plan, invites, inviteMessages, reviews, boardApplications, savedAtByScenario, approachesByScenario, repliesByScenario]);

  const setScenario = (id: ScenarioId, title?: string) => { setScenarioId(id); setProjectTitle(title || scenarios[id].title); };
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
    return next;
  };

  const savedAt = savedAtByScenario[scenarioId] ?? null;
  const saveProject = () => {
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setSavedAtByScenario(previous => ({ ...previous, [scenarioId]: stamp }));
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
    scenario, setScenario, projectTitle, setProjectTitle, todos, hasTodo, addTodo, toggleTodo, removeTodo,
    boardProjects, publishProject, isPublished, publishedPostId, publishHandoff, publishedHandoff,
    highlightedBoardId, setHighlightedBoardId, savedAt, saveProject, approach, setApproach, replyState, setReplyState,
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
