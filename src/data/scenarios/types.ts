import type { Page } from '../../components/Header';
import type { OpenProject, ResourceCategory } from '../bulletinProjects';
import type {
  Approach, DraftId, FlowNode, IdentityConfig, Identity, Info, ResGroup, ScenarioId, Status,
} from '../workbench';

/** Where a notification or AI reply should take the user inside the workbench. */
export type WorkbenchTarget = { key: ResourceCategory | 'matching'; draft?: DraftId };

export type Notice = { id: string; category: ResourceCategory; title: string; meta: string; page: Page; target?: WorkbenchTarget };

export type TodayAction =
  | { kind: 'info'; label: string; info: Info }
  /** Opens the reply draft of `scenario.reply`, or the sent inquiry once a reply has been applied. */
  | { kind: 'reply'; label: string; doneLabel: string }
  | { kind: 'matching'; label: string }
  | { kind: 'todo'; label: string; id: string; text: string; source: string };

export type AiOption = {
  label: string; reply: string;
  nodeNotes?: Record<string, string>; identity?: Identity; crunch?: boolean; next?: string;
};
export type AiQuestion = { id: string; text: string; options: AiOption[] };
export type ChatRule = { pattern: RegExp; reply: string; question?: string; effect?: 'fast' | 'mail' | 'matching' };

export type Candidate = {
  id: string; name: string; dept: string; year: number; skills: string[];
  hours: number; hoursLabel: string; reason: string; email: string;
  /** The candidate can be played by the second demo login (test2). */
  account?: 'partner';
};
export type Applicant = Omit<Candidate, 'reason' | 'account'> & { message: string; projectTitle?: string };

export type Matching = {
  roles: string[];
  /** minYear 1 means any year; hoursUnit defaults to 每週 (use 當天 for one-day help). */
  conditions: { minYear: number; minHours: number; until: string; mode: string; hoursUnit?: string };
  teamLabel: string;
  pitch: string;
  candidates: Candidate[];
  applications: Applicant[];
};

export type Scenario = {
  id: ScenarioId;
  title: string;
  deadlineChip: string;
  budgetCap: string;
  sceneChip: string;
  team: string | Record<Identity, string>;
  defaults: { deadline: string; budget: string };
  /** First AI message; {deadline} {budget} {title} are filled in. */
  intro: string;
  firstQuestion: string;
  /** Asked instead of `firstQuestion` when the user already confirmed a must-have in exploration. */
  afterMustQuestion?: string;
  questions: AiQuestion[];
  chat: ChatRule[];
  quickPrompts: string[];
  crunch?: { toggle: string; chip: string; nodeNotes: Record<string, string>; aiOn: string; aiOff: string };
  approaches: [Approach, Approach];
  flow: (FlowNode | FlowNode[])[];
  resourceGroups: ResGroup[];
  today: { key: ResourceCategory; title: string; note: string; actions: TodayAction[] };
  reply?: {
    groupKey: ResourceCategory; itemId: string; sentLabel: string; sent: string; sample: string;
    status: [Status, string]; meta: string; ai: string; pendingFlag: string;
    today?: { title: string; note: string };
  };
  identities?: IdentityConfig;
  form?: { venue: string; name: string; date: string; people: string; setup: string; fileName: string };
  teacherMail?: { subject: string; default: string; formal: string; short: string };
  textDrafts?: Partial<Record<'club' | 'audit' | 'quote', { subject: string; body: string }>>;
  notifications: Notice[];
  matching?: Matching;
  boardPost: Omit<OpenProject, 'id' | 'status' | 'title' | 'mine'>;
  seedTodos: { id: string; text: string; source: string }[];
};
