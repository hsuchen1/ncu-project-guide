import { useId, useState } from 'react';
import { ArrowRight, ClipboardCheck, ListChecks, SlidersHorizontal } from 'lucide-react';
import type { Page } from '../components/Header';
import { answer, createRequirement, PANEL_EXAMPLE, requirementChoices, type Field } from '../data/exploration';
import { useExploration } from '../state/ExplorationContext';
import { useDemo } from '../state/DemoContext';
import { useAuth } from '../auth/AuthContext';
import LockedPanel from '../workbench/LockedPanel';
import '../workbench/workbench.css';
import './exploration.css';

const labels: Record<Field, string> = {
  goal: '專案目標', scene: '使用情境', outcome: '預期交付成果', must: '必要功能',
  deadline: '期限', budget: '預算', operation: '操作方式', venue: '場地安排', risk: '整合策略',
};
const goalFields: Field[] = ['goal', 'scene', 'outcome', 'must'];
const conditionFields: Field[] = ['deadline', 'budget', 'operation', 'venue', 'risk'];
const customOption = '__other__';

function RequirementField({ label, value, choices, confirmed, onChange }: {
  label: string; value: string; choices: string[]; confirmed: boolean; onChange: (value: string) => void;
}) {
  const id = useId();
  const [editingOther, setEditingOther] = useState(false);
  const hasValue = !!value.trim() && value !== '待確認' && value !== '尚未確定';
  const showOther = editingOther || (hasValue && !choices.includes(value));
  const selected = showOther ? customOption : hasValue ? value : '';
  const options = [
    ...choices.map(choice => ({ value: choice, label: choice })),
    { value: '', label: '待確認' },
    { value: customOption, label: '其他' },
  ];

  return (
    <div className="requirement-field">
      <div className="requirement-field-heading">
        <span id={id}>{label}</span>
        <span className={`requirement-status${hasValue ? ' is-filled' : ''}`} id={`${id}-status`}>
          {hasValue ? confirmed ? '使用者已確認' : '已填寫' : '待確認'}
        </span>
      </div>
      <div className="requirement-options" role="radiogroup" aria-labelledby={id} aria-describedby={`${id}-status`}>
        {options.map(option => <label className="requirement-choice" key={option.value}>
          <input type="radio" name={id} value={option.value} checked={option.value === selected} onChange={() => {
            const custom = option.value === customOption;
            setEditingOther(custom);
            if (!custom) onChange(option.value);
          }} />
          <span>{option.label}</span>
        </label>)}
      </div>
      {showOther && <label className="requirement-other">
        其他{label}
        <input value={value} placeholder={`請輸入${label}`} onChange={event => onChange(event.target.value)} />
      </label>}
    </div>
  );
}

export default function Exploration({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const { state, update, confirm, reset } = useExploration();
  const { setProjectTitle, startPlan, plan } = useDemo();
  const { notify, profile, signedIn } = useAuth();
  const draft = state.draft;

  if (hidden) return null;
  if (!signedIn) return <main className="wb-page"><div className="wb-container"><LockedPanel /></div></main>;
  if (!draft) return <main className="wb-page"><div className="wb-container"><h1>尚未開始探索</h1><button className="wb-btn" onClick={() => onNavigate('project-plan')}>回首頁輸入構想</button></div></main>;

  const choices = requirementChoices(draft);
  const isPanel = draft.direction === 'panel';
  const confirmed = state.confirmed;
  const field = (key: Field) => <RequirementField
    key={key} label={labels[key]} value={draft.answers[key] || ''} choices={choices[key]}
    confirmed={confirmed?.input === draft.input && confirmed?.answers[key] === draft.answers[key]}
    onChange={value => update(answer(draft, key, value))}
  />;
  const generate = () => {
    confirm();
    if (!isPanel) {
      notify('已儲存方向草稿，可繼續修改需求。');
      return;
    }
    setProjectTitle(draft.title.trim() || '敲擊式互動展板');
    startPlan({ mode: plan.mode, prompt: draft.input, files: plan.files });
    onNavigate('workbench');
  };

  return (
    <main className="wb-page">
      <div className="wb-container explore">
        <header className="wb-head">
          <div>
            <h1 className="wb-title">先找到方向，<span>再開工</span>。</h1>
            <p className="wb-sub">構想輸入 → 專案方向探索 → 確認需求 → 實作路徑</p>
          </div>
        </header>

        <section className="explore-card explore-idea" aria-labelledby="explore-idea-heading">
          <div><h2 id="explore-idea-heading">你的最初構想</h2><p>{draft.input || '尚未輸入構想'}</p></div>
          <button className="wb-btn ghost" onClick={() => onNavigate('project-plan')}>返回構想輸入</button>
        </section>

        <p className="explore-instructions">已有的資訊會先帶入。選擇符合需求的項目，或選「其他」自行輸入。還沒決定的項目可留在「待確認」。</p>
        <div className="explore-grid" key={draft.input}>
          <section className="explore-card explore-card--goals" aria-labelledby="explore-goals-heading">
            <div className="explore-card-heading"><ListChecks aria-hidden="true" /><h2 id="explore-goals-heading">目標與成果</h2></div>
            {goalFields.map(field)}
          </section>
          <section className="explore-card explore-card--conditions" aria-labelledby="explore-conditions-heading">
            <div className="explore-card-heading"><SlidersHorizontal aria-hidden="true" /><h2 id="explore-conditions-heading">執行條件</h2></div>
            {conditionFields.map(field)}
          </section>
        </div>

        <section className="explore-card explore-card--confirm" aria-labelledby="explore-confirm-heading">
          <div className="explore-card-heading"><ClipboardCheck aria-hidden="true" /><h2 id="explore-confirm-heading">確認專案需求</h2></div>
          <p>{isPanel ? '確認後會儲存這份需求並開啟互動展板的示範實作路徑。' : '本方向可儲存為草稿。完整實作路徑以互動展板為示例。'}</p>
          <div className="explore-actions">
            <button className="wb-btn primary explore-continue" onClick={generate}>
              {isPanel ? '確認需求，前往實作路徑' : '儲存方向草稿'}<ArrowRight aria-hidden="true" />
            </button>
            {!isPanel && <button className="wb-btn" onClick={() => update(createRequirement(PANEL_EXAMPLE, profile))}>體驗互動展板完整流程</button>}
          </div>
        </section>
        <button className="wb-btn ghost" onClick={() => {
          if (!window.confirm('重設本次探索？個人檔案、布告欄與其他專案資料會保留。')) return;
          reset();
          onNavigate('project-plan');
        }}>重設本次探索</button>
      </div>
    </main>
  );
}
