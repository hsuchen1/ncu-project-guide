import { createContext, useContext, useState, type ReactNode } from 'react';
import { bulletinProjects, type BulletinProject, type OpenProject } from '../data/bulletinProjects';
import { scenarioIds, scenarios, type Applicant, type Scenario, type WorkbenchTarget } from '../data/scenarios';
import type { DraftId, ScenarioId } from '../data/workbench';

export type Todo = { id: string; text: string; source: string; done: boolean };
export type PlanRequest = { version: number; mode: 'idea' | 'res'; prompt: string; files: string[] };
export type ResourceTarget = WorkbenchTarget & { version: number };
export type InviteStatus = 'invited' | 'accepted' | 'declined';
export type ReviewStatus = 'accepted' | 'declined';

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
  publishProject: () => boolean;
  isPublished: boolean;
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

// Demo-only, in-memory state shared by the workbench, bulletin board and menus.
export function DemoProvider({ children }: { children: ReactNode }) {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('pingpong');
  const [projectTitle, setProjectTitle] = useState(scenarios.pingpong.title);
  const [todoLists, setTodoLists] = useState<Record<ScenarioId, Todo[]>>(seedTodos);
  const [boardProjects, setBoardProjects] = useState<BulletinProject[]>(bulletinProjects);
  const [plan, setPlan] = useState<PlanRequest>({ version: 0, mode: 'idea', prompt: '', files: [] });
  const [aiQueue, setAiQueue] = useState<string[]>([]);
  const [resourceTarget, setResourceTarget] = useState<ResourceTarget | null>(null);
  const [invites, setInvites] = useState<Record<string, InviteStatus>>({});
  const [inviteMessages, setInviteMessages] = useState<Record<string, string>>({});
  const [reviews, setReviews] = useState<Record<string, ReviewStatus>>({});
  const [boardApplications, setBoardApplications] = useState<Applicant[]>([]);
  const scenario = scenarios[scenarioId];
  const todos = todoLists[scenarioId];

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
  const isPublished = boardProjects.some(project => project.status === 'open' && project.mine && project.title === projectTitle);
  const publishProject = () => {
    if (isPublished) return false;
    const next: OpenProject = { ...scenario.boardPost, id: String(boardProjects.length + 1).padStart(2, '0'), status: 'open', title: projectTitle, mine: true };
    setBoardProjects(previous => [next, ...previous]);
    return true;
  };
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
    boardProjects, publishProject, isPublished, plan, startPlan, aiQueue, askAi, consumeAi,
    resourceTarget, jumpToResource, clearResourceTarget,
    invites, invite, inviteMessages, withdrawInvite, respondInvite, reviews, reviewApplication, boardApplications, addApplication,
  }}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error('DemoProvider is required');
  return context;
}
