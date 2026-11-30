import { createContext, useContext, useState, type ReactNode } from 'react';
import { bulletinProjects, type BulletinProject, type OpenProject, type ResourceCategory } from '../data/bulletinProjects';
import type { DraftId } from '../data/workbench';

export type Todo = { id: string; text: string; source: string; done: boolean };
export type PlanRequest = { version: number; mode: 'idea' | 'res'; prompt: string; files: string[] };
export type ResourceTarget = { version: number; key: ResourceCategory; draft?: DraftId };

type DemoValue = {
  projectTitle: string;
  setProjectTitle: (title: string) => void;
  todos: Todo[];
  hasTodo: (id: string) => boolean;
  addTodo: (id: string, text: string, source: string) => boolean;
  toggleTodo: (id: string) => void;
  removeTodo: (id: string) => void;
  boardProjects: BulletinProject[];
  publishProject: (title: string) => boolean;
  plan: PlanRequest;
  startPlan: (request: Omit<PlanRequest, 'version'>) => void;
  aiQueue: string[];
  askAi: (text: string) => void;
  consumeAi: () => void;
  resourceTarget: ResourceTarget | null;
  jumpToResource: (key: ResourceCategory, draft?: DraftId) => void;
  clearResourceTarget: () => void;
};

const DemoContext = createContext<DemoValue | null>(null);

// Demo-only, in-memory state shared by the workbench, bulletin board and menus.
export function DemoProvider({ children }: { children: ReactNode }) {
  const [projectTitle, setProjectTitle] = useState('敲擊式互動展板');
  const [todos, setTodos] = useState<Todo[]>([
    { id: 'seed-borrow', text: '確認控制板能否在 12/4 前借到', source: '今天先做', done: false },
    { id: 'seed-learn', text: '讀感測器＋點亮 LED 入門（約 2 小時）', source: '學習與指導', done: false },
  ]);
  const [boardProjects, setBoardProjects] = useState<BulletinProject[]>(bulletinProjects);
  const [plan, setPlan] = useState<PlanRequest>({ version: 0, mode: 'idea', prompt: '', files: [] });
  const [aiQueue, setAiQueue] = useState<string[]>([]);
  const [resourceTarget, setResourceTarget] = useState<ResourceTarget | null>(null);

  const hasTodo = (id: string) => todos.some(todo => todo.id === id);
  const addTodo = (id: string, text: string, source: string) => {
    if (hasTodo(id)) return false;
    setTodos(previous => [...previous, { id, text, source, done: false }]);
    return true;
  };
  const toggleTodo = (id: string) => setTodos(previous => previous.map(todo => todo.id === id ? { ...todo, done: !todo.done } : todo));
  const removeTodo = (id: string) => setTodos(previous => previous.filter(todo => todo.id !== id));
  const publishProject = (title: string) => {
    if (boardProjects.some(project => project.title === title && project.status === 'open')) return false;
    const next: OpenProject = {
      id: String(boardProjects.length + 1).padStart(2, '0'), status: 'open', title, team: '林小安等 2 人', mine: true,
      summary: '由專案工作台刊登：正在找短時協助，詳細任務見完整計畫。',
      tags: [{ category: 'people', label: '短時協助' }, { category: 'space', label: '測試場地' }],
      date: '12/11', members: 2, targetMembers: 3, collaboration: 'help', commitment: '短時協助，約 30 分鐘',
      goal: `完成「${title}」的最小可展示成果。`, outcome: '可現場試玩的原型與一份測試紀錄。',
      progress: 'AI 已拆解任務，正在確認器材與場地。',
      steps: [{ title: '確認互動方式', done: true }, { title: '器材借用與單區測試', done: false }, { title: '程式與畫面整合', done: false }, { title: '整合測試', done: false }, { title: '成果展示', done: false }],
      existingResources: ['AI 生成的任務計畫', '筆電與基本程式能力'],
      helpNeeded: '陪我們檢查接線與第一次整合測試，約 30 分鐘。',
      resourceCounts: { people: 3, learn: 4, equip: 5, space: 2, award: 1, exp: 2 },
    };
    setBoardProjects(previous => [next, ...previous]);
    return true;
  };
  const startPlan = (request: Omit<PlanRequest, 'version'>) => setPlan(previous => ({ ...request, version: previous.version + 1 }));
  const askAi = (text: string) => setAiQueue(previous => [...previous, text]);
  const consumeAi = () => setAiQueue([]);
  const jumpToResource = (key: ResourceCategory, draft?: DraftId) => setResourceTarget(previous => ({ version: (previous?.version ?? 0) + 1, key, draft }));
  const clearResourceTarget = () => setResourceTarget(null);

  return <DemoContext.Provider value={{
    projectTitle, setProjectTitle, todos, hasTodo, addTodo, toggleTodo, removeTodo,
    boardProjects, publishProject, plan, startPlan, aiQueue, askAi, consumeAi,
    resourceTarget, jumpToResource, clearResourceTarget,
  }}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error('DemoProvider is required');
  return context;
}
