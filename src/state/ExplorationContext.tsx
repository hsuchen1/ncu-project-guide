/**
 * 方向探索狀態管理（Exploration Context）
 * 區分「編輯中草稿（draft）」與「已確認快照（confirmed）」，
 * 確保使用者僅在明確點擊「儲存方向」後，才會更新工作台依據的需求條件。
 */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { directions, EXPLORATION_KEY, type Requirement } from '../data/exploration';

type State = { draft: Requirement | null; confirmed: Requirement | null; revision: number };
const emptyState = (): State => ({ draft: null, confirmed: null, revision: 0 });
/** 清除空白與「待確認」佔位值，僅保留使用者明確選定之條件。 */
function normalize(requirement: Requirement): Requirement {
  return {
    ...requirement,
    answers: Object.fromEntries(Object.entries(requirement.answers).filter(([, value]) =>
      value?.trim() && value !== '待確認' && value !== '尚未確定')),
    explicit: requirement.explicit.filter(value => value !== '待確認' && value !== '尚未確定'),
  };
}
/** 驗證 sessionStorage 還原資料的結構完整性，防止舊版或損毀快取導致執行期錯誤。 */
function valid(value: unknown): value is Requirement {
  if (!value || typeof value !== 'object') return false;
  const r = value as Requirement;
  return r.version === 1 && typeof r.input === 'string' && typeof r.title === 'string'
    && (r.direction === '' || Object.hasOwn(directions, r.direction))
    && !!r.answers && typeof r.answers === 'object' && Object.values(r.answers).every(x => x === undefined || typeof x === 'string')
    && Array.isArray(r.explicit) && r.explicit.every(x => typeof x === 'string')
    && Array.isArray(r.resources) && r.resources.every(x => x && typeof x.label === 'string' && typeof x.active === 'boolean' && ['使用者已確認', '個人檔案帶入'].includes(x.source));
}
function read(key: string): State {
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (valid(stored?.draft)) return {
      draft: normalize(stored.draft), confirmed: valid(stored.confirmed) ? normalize(stored.confirmed) : null,
      revision: Number.isSafeInteger(stored.revision) ? stored.revision : 0,
    };
  } catch { /* Storage unavailable: keep the flow in memory. */ }
  return emptyState();
}
type Value = { state: State; update: (draft: Requirement) => void; confirm: () => void; reset: () => void };
const Context = createContext<Value | null>(null);
export function ExplorationProvider({ children, storageKey = EXPLORATION_KEY, initialDraft, hasPlan }: { children: ReactNode; storageKey?: string; initialDraft?:Requirement; hasPlan?:boolean }) {
  const [state, setState] = useState<State>(() => {const stored=read(storageKey);return stored.draft || !initialDraft ? stored : {draft:initialDraft,confirmed:hasPlan?initialDraft:null,revision:0};});
  const save = (next: State) => {
    setState(next);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* In-memory flow remains usable without browser storage. */ }
  };
  const reset = () => {
    setState(emptyState());
    try { sessionStorage.removeItem(storageKey); } catch { /* No other key is touched. */ }
  };
  return <Context.Provider value={{
    state, update: draft => save({ ...state, draft }),
    // Only this explicit confirmation publishes a new snapshot to the existing workbench route.
    confirm: () => save({ ...state, confirmed: state.draft ? structuredClone(state.draft) : null, revision: state.revision + 1 }),
    reset,
  }}>{children}</Context.Provider>;
}
export function useExploration() {
  const value = useContext(Context);
  if (!value) throw new Error('ExplorationProvider required');
  return value;
}
