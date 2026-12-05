/**
 * 雲端 AI 工作台資料模型、Context 定義與場景轉接器
 * 負責定義雲端專案／媒合／申請型別，並透過 `toScenario` 將後端回傳的計畫與資源格式
 * 轉接為既有工作台元件通用的 `Scenario` 結構（含課程欄位解析、六大類資源分類與拓樸層級排版）。
 */
import { createContext, useContext } from 'react';
import {
  resourceCategories,
  type BulletinProject,
  type ResourceCategory,
} from '../data/bulletinProjects';
import type { Scenario } from '../data/scenarios';
import type { Approach, ResGroup } from '../data/workbench';
import type { Requirement } from '../data/exploration';

export type Collaboration = {project_id:string; owner_id:string; partner_id:string; title:string; steps:string[]; name:string|null; email:string|null; contact:string|null};
export type MembershipRequest = {id:string; project_id:string; sender:string; message:string; kind:'apply'|'contact'; status:'pending'|'accepted'|'declined'};
export type Invitation = {id:string; sender:string; recipient:string; project_id:string; message:string; status:'pending'|'accepted'|'declined'};
export type Resource = {
  id: string;
  name: string;
  category?: string;
  matchedKeyword?: string;
  url?: string;
  limit?: string;
  detail?: string;
  excerpt?: string;
  checkedAt?: string;
};
type Plan = {
  matching?: { skills: string[]; minHours: number; startDate?: string; endDate?: string };
  evidence?: string;
  targetApproach?: 'fast' | 'durable';
  approaches?: {
    title: string;
    summary: string;
    basis?: string;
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
    id?: string;
    claims?: {text:string; sources: {id:string;name:string;url?:string}[]}[];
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
  stage: string;
  begin: (
    mode: 'idea' | 'res',
    input: string,
    files: string[],
    draft: Requirement,
  ) => Promise<void>;
  patchWorkflow: (fields: NonNullable<Project['workflow']>) => Promise<void>;
  posts: BulletinProject[];
  publish: (card: BulletinProject) => Promise<void>;
  unpublish: (id: string) => Promise<void>;
  contact: (
    id: string,
    kind: 'apply' | 'contact',
    message: string,
  ) => Promise<void>;
  choose: (id: string) => void;
  deleteProject: (id: string) => Promise<void>;
  generate: (draft: Requirement) => Promise<boolean>;
  request: (
    action: 'ask' | 'revise' | 'apply',
    question: string,
    id?: string,
    options?: {targetApproach?: "fast" | "durable"; searchIntent?: "similar" | "current" | "step-resources"},
  ) => Promise<Project["history"][number] | undefined>;
  userId: string;
  applications: MembershipRequest[];
  reviewApplication:(id:string, status:'accepted'|'declined')=>Promise<void>;
  invitations: Invitation[];
  withdrawInvitation:(id:string)=>Promise<void>;
  collaborations: Collaboration[];
  respond: (id:string, status:"accepted"|"declined") => Promise<void>;
  invite: (id: string, message?:string) => Promise<boolean>;
}>(null);
export const useLive = () => useContext(LiveContext);
/** 將後端儲存的課程 JSON 字串解析為「學期、授課教師、上課時間、教室」結構化欄位表。 */
export function courseFields(resource: Resource): [string, string][] | undefined {
  const raw = resource.detail?.trim();
  if (!resource.id.startsWith('course-') || !raw?.startsWith('{')) return;
  const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
  try {
    const course = JSON.parse(raw);
    const term = clean(course.semester).replace(/^(\d+)-([12])$/, '$1 學年度第 $2 學期');
    const teachers = Array.isArray(course.teachers) ? course.teachers.map(clean).filter(Boolean) : [];
    const fields: [string, string][] = [['學期', term || '待確認'], ['授課教師', teachers.join('、') || '待確認']];
    for (const slot of Array.isArray(course.times) ? course.times : []) {
      if (!slot) continue;
      const day = clean(slot.day).replace(/^([一二三四五六日天])$/, '週$1');
      const time = [clean(slot.start), clean(slot.end)].filter(Boolean).join('–');
      const room = [...new Set([clean(slot.room), clean(slot.roomName)].filter(Boolean))].join(' ');
      fields.push(['上課時間', [day, time].filter(Boolean).join(' ') || '待確認'], ['教室', room || '待確認']);
    }
    if (fields.length === 2) fields.push(['上課時間', '待確認'], ['教室', '待確認']);
    return fields;
  } catch {
    return [['課程資訊', '請至課程查詢系統確認']];
  }
}
/** 依資源 id 前綴或後端類別名稱，對應至前端六大類資源色票鍵值。 */
function category(r: Resource): ResourceCategory {
  if (r.id.startsWith('handoff-')) return 'exp';
  if (r.id.startsWith('course') || r.category === '正式課程') return 'learn';
  if (/teacher|peer/.test(r.id) || /教師|社團/.test(r.category || ''))
    return 'people';
  if (/空間/.test(r.category || '')) return 'space';
  if (/資金|活動/.test(r.category || '')) return 'award';
  return 'equip';
}
/** 將雲端 `Project` 轉接為工作台共用的 `Scenario` 結構（對同學資源遮罩姓名，並依 `dependsOn` 計算流程圖平行層級）。 */
export function toScenario(project?: Project): Scenario {
  const steps = project?.plan?.steps || [],
    resources = (project?.plan?.resources || []).map(r=>r.id.startsWith('peer-') ? {...r,name:Array.from(r.name)[0]+'〇〇'} : r);
  const title = project?.brief.split('\n')[0] || '我的專案';
  const groups: ResGroup[] = Object.entries(resourceCategories).map(
    ([key, name]) => {
      const items = resources
        .filter((r) => category(r) === key)
        .map((r) => {
          const fields = courseFields(r);
          return {
          id: r.id,
          title: r.name,
          meta: r.detail || r.limit || '',
          courseFields: fields,
          matchedKeyword: r.matchedKeyword,
          actions: [
            {
              kind: 'info' as const,
              label: '查看資料',
              info: {
                eyebrow: name,
                title: r.name,
                lines: [
                  ...(fields?.map(([label, value]) => label + '：' + value) || [r.detail || r.limit || '']),
                  r.excerpt || '',
                  r.checkedAt ? '查核日期：' + r.checkedAt : '',
                ].filter(Boolean),
                url: r.url,
              },
            },
            { kind: 'todo' as const, label: '加入待辦', todo: r.name },
          ],
        }; });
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
