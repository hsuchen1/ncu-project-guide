import { createContext, useContext } from 'react';
import {
  resourceCategories,
  type BulletinProject,
  type ResourceCategory,
} from '../data/bulletinProjects';
import type { Scenario } from '../data/scenarios';
import type { Approach, ResGroup } from '../data/workbench';
import type { Requirement } from '../data/exploration';

export type Resource = {
  id: string;
  name: string;
  category?: string;
  url?: string;
  limit?: string;
  detail?: string;
  excerpt?: string;
  checkedAt?: string;
};
type Plan = {
  evidence?: string;
  approaches?: {
    title: string;
    summary: string;
    cost: string;
    time: string;
    risk: string;
  }[];
  steps: {
    dependsOn?: string[];
    id: string;
    title: string;
    detail: string;
    resourceIds: string[];
  }[];
  resources: Resource[];
};
export type Project = {
  id: string;
  brief: string;
  revision: number;
  workflow?: {
    mode?: 'res' | 'idea';
    input?: string;
    files?: string[];
    draft?: Requirement;
    todos?: import('../state/DemoContext').Todo[];
    approach?: import('../data/workbench').ApproachId;
    savedAt?: string;
    ideas?: import('../data/workbench').Idea[];
  };
  plan: Plan | null;
  proposal: Plan | null;
  history: {
    question: string;
    answer: string;
    warnings?: string[];
    citations?: { id: string; name: string; url?: string }[];
  }[];
};
export const LiveContext = createContext<null | {
  project?: Project;
  projects: Project[];
  busy: boolean;
  begin: (
    mode: 'idea' | 'res',
    input: string,
    files: string[],
    draft: Requirement,
  ) => Promise<void>;
  patchWorkflow: (fields: NonNullable<Project['workflow']>) => Promise<void>;
  posts: BulletinProject[];
  publish: (card: BulletinProject) => Promise<void>;
  contact: (
    id: string,
    kind: 'apply' | 'contact',
    message: string,
  ) => Promise<void>;
  choose: (id: string) => void;
  generate: (draft: Requirement) => Promise<boolean>;
  request: (
    action: 'ask' | 'revise' | 'apply',
    question: string,
    id?: string,
  ) => Promise<string>;
  invite: (id: string) => Promise<void>;
}>(null);
export const useLive = () => useContext(LiveContext);
function category(r: Resource): ResourceCategory {
  if (r.id.startsWith('handoff-')) return 'exp';
  if (r.id.startsWith('course')) return 'learn';
  if (/teacher|peer/.test(r.id) || /教師|社團/.test(r.category || ''))
    return 'people';
  if (/空間/.test(r.category || '')) return 'space';
  if (/資金|活動/.test(r.category || '')) return 'award';
  return 'equip';
}
export function toScenario(project?: Project): Scenario {
  const steps = project?.plan?.steps || [],
    resources = project?.plan?.resources || [];
  const title = project?.brief.split('\n')[0] || '我的專案';
  const groups: ResGroup[] = Object.entries(resourceCategories).map(
    ([key, name]) => {
      const items = resources
        .filter((r) => category(r) === key)
        .map((r) => ({
          id: r.id,
          title: r.name,
          meta: r.detail || r.limit || '',
          actions: [
            {
              kind: 'info' as const,
              label: '查看資料',
              info: {
                eyebrow: name,
                title: r.name,
                lines: [
                  r.detail || r.limit || '',
                  r.excerpt || '',
                  r.checkedAt ? '查核日期：' + r.checkedAt : '',
                ].filter(Boolean),
                url: r.url,
              },
            },
            { kind: 'todo' as const, label: '加入待辦', todo: r.name },
          ],
        }));
      return {
        key: key as ResourceCategory,
        name,
        countLabel: items.length + ' 筆',
        items,
        more: [],
      };
    },
  );
  const approach = (id: Approach['id']): Approach => {
    const a = project?.plan?.approaches?.[id === 'fast' ? 0 : 1];
    return {
      id,
      badge: id === 'fast' ? 'A' : 'B',
      title: a?.title || (id === 'fast' ? '按步驟實作' : '先確認資源'),
      summary:
        a?.summary ||
        (id === 'fast'
          ? steps[0]?.detail || ''
          : resources
              .map((r) => r.name)
              .slice(0, 3)
              .join('、')),
      knownCost: a?.cost || '待確認',
      pendingQuote: '待確認',
      timeNeeded: a?.time || '依專案期限',
      risk: a?.risk || '依資源回覆調整',
      nodeId: steps[0]?.id || '',
      boardNote: id === 'fast' ? '先完成第一個步驟' : '先確認可用資源',
      estimate: a?.cost || '待確認',
    };
  };
  const levels = new Map<string, number>();
  const layers: import('../data/workbench').FlowNode[][] = [];
  for (const [i, step] of steps.entries()) {
    const depth = step.dependsOn
      ? Math.max(0, ...step.dependsOn.map((id) => (levels.get(id) ?? 0) + 1))
      : i;
    levels.set(step.id, depth);
    (layers[depth] ??= []).push({
      id: step.id,
      title: step.title,
      note: step.detail,
      res: resources
        .filter((r) => step.resourceIds.includes(r.id))
        .map(category),
    });
  }
  return {
    id: 'panel',
    title,
    deadlineChip: '依專案條件',
    budgetCap: '依專案條件',
    sceneChip: '進行中',
    team: '我的團隊',
    defaults: { deadline: '待確認', budget: '待確認' },
    intro: project?.history[0]?.answer || '',
    firstQuestion: '',
    questions: [],
    chat: [],
    quickPrompts: ['下一步可以先做什麼？', '哪些資源需要先確認？'],
    approaches: [approach('fast'), approach('durable')],
    flow: layers
      .filter(Boolean)
      .map((row) => (row.length === 1 ? row[0] : row)),
    resourceGroups: groups,
    today: {
      key: 'equip',
      title: steps[0]?.title || '確認專案目標',
      note: steps[0]?.detail || '',
      actions: [],
    },
    notifications: [],
    seedTodos: [],
    boardPost: {
      team: '我的團隊',
      summary: title,
      tags: [],
      date: '',
      members: 1,
      targetMembers: 2,
      collaboration: 'team',
      commitment: '待確認',
      goal: title,
      outcome: steps.at(-1)?.title || title,
      progress: '進行中',
      steps: steps.map((s) => ({ title: s.title, done: false })),
      existingResources: resources.map((r) => r.name),
      helpNeeded: '尋找合作夥伴',
    },
  };
}
