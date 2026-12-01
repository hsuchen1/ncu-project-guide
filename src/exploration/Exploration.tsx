import { useId, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ListChecks, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { Page } from '../components/Header';
import WorkflowStepper from '../components/WorkflowStepper';
import { answer, requirementChoices, suggestAnswersFromInput, type Field } from '../data/exploration';
import { scenarioForDirection } from '../data/scenarios';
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
const allFields: Field[] = [...goalFields, ...conditionFields];
const customOption = '__other__';
// Show the first few carried-over resources; the rest stay one click away.
const RESOURCE_PREVIEW = 6;

function RequirementField({ label, value, choices, suggested, confirmed, onChange }: {
  label: string; value: string; choices: string[]; suggested?: string; confirmed: boolean; onChange: (value: string) => void;
}) {
  const id = useId();
  const [editingOther, setEditingOther] = useState(false);
  const hasValue = !!value.trim() && value !== '待確認' && value !== '尚未確定';
  const showOther = editingOther || (hasValue && !choices.includes(value));
  const selected = showOther ? customOption : hasValue ? value : '';
  const options = [
    ...choices.map(choice => ({ value: choice, label: choice })),
    { value: customOption, label: '其他' },
  ];

  return (
    <div className={`requirement-field${hasValue ? ' is-filled-field' : suggested ? ' has-ai-suggestion' : ''}`}>
      <div className="requirement-field-heading">
        <span id={id}>{label}</span>
        <span className="requirement-heading-meta">
          {!hasValue && suggested && (
            <button type="button" className="ai-suggest-badge" title="點擊套用此建議" onClick={() => { setEditingOther(false); onChange(suggested); }}>
              <Sparkles aria-hidden="true" />AI 讀到：{suggested}
            </button>
          )}
          <span className={`requirement-status${hasValue ? ' is-filled' : ''}`} id={`${id}-status`}>
            {hasValue ? confirmed ? '使用者已確認' : '已填寫' : '待確認'}
          </span>
        </span>
      </div>
      <div className="requirement-options" role="radiogroup" aria-labelledby={id} aria-describedby={`${id}-status`}>
        {options.map(option => <label className={`requirement-choice${!hasValue && option.value === suggested ? ' is-ai-suggested' : ''}`} key={option.value}>
          <input type="radio" name={id} value={option.value} checked={option.value === selected} onChange={() => {
            const custom = option.value === customOption;
            setEditingOther(custom);
            if (!custom) onChange(option.value);
            else if (choices.includes(value)) onChange('');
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
  const { setScenario, startPlan, plan } = useDemo();
  const { notify, signedIn } = useAuth();
  const [showAllResources, setShowAllResources] = useState(false);
  const draft = state.draft;

  if (hidden) return null;
  if (!signedIn) return <main className="wb-page"><div className="wb-container"><LockedPanel /></div></main>;
  if (!draft) return <main className="wb-page"><div className="wb-container"><h1>尚未開始探索</h1><button className="wb-btn" onClick={() => onNavigate('project-plan')}>回首頁輸入構想</button></div></main>;

  const choices = requirementChoices(draft);
  const suggestions = suggestAnswersFromInput(draft);
  const pendingSuggestions = (Object.entries(suggestions) as [Field, string][]).filter(([key, val]) => {
    const current = draft.answers[key] || '';
    return !!val && (!current.trim() || current === '待確認' || current === '尚未確定');
  });
  const confirmed = state.confirmed;
  const filledCount = allFields.filter(key => {
    const val = draft.answers[key] || '';
    return !!val.trim() && val !== '待確認' && val !== '尚未確定';
  }).length;

  const visibleResources = showAllResources ? draft.resources : draft.resources.slice(0, RESOURCE_PREVIEW);

  const applyAllSuggestions = () => {
    let next = draft;
    for (const [key, val] of pendingSuggestions) next = answer(next, key, val);
    update(next);
    notify(`已帶入 ${pendingSuggestions.length} 項從描述讀到的建議條件。`);
  };

  const toggleResource = (label: string) => {
    update({
      ...draft,
      resources: draft.resources.map(resource => resource.label === label ? { ...resource, active: !resource.active } : resource),
    });
  };

  const field = (key: Field) => <RequirementField
    key={key} label={labels[key]} value={draft.answers[key] || ''} choices={choices[key]} suggested={suggestions[key]}
    confirmed={confirmed?.input === draft.input && confirmed?.answers[key] === draft.answers[key]}
    onChange={value => update(answer(draft, key, value))}
  />;
  const saveDirection = () => {
    confirm();
    setScenario(scenarioForDirection(draft.direction), draft.title);
    startPlan({ mode: plan.mode, prompt: draft.input, files: plan.files });
    notify('已儲存方向。');
    onNavigate('workbench');
  };

  return (
    <main className="wb-page wb-page--explore">
      <div className="wb-container explore">
        <WorkflowStepper current="explore" onNavigate={onNavigate} />
        <header className="wb-head">
          <div>
            <p className="wb-eyebrow"><span aria-hidden="true">//</span> NCU / DIRECTION EXPLORATION</p>
            <h1 className="wb-title">先找到方向，<span>再開工</span>。</h1>
            <p className="wb-sub">勾選已確定的目標與條件，未決定的留在「待確認」，儲存後直接帶入工作台。</p>
          </div>
        </header>

        <section className="explore-card explore-idea" aria-labelledby="explore-idea-heading">
          <div className="explore-idea-top">
            <div><h2 id="explore-idea-heading">你的最初構想</h2><p>{draft.input || '尚未輸入構想'}</p></div>
            <button className="wb-btn ghost" onClick={() => onNavigate('project-plan')}>返回構想輸入</button>
          </div>
          {draft.resources.length > 0 && (
            <div className="explore-resources">
              <span className="explore-res-label">已帶入資源與技能（點選可暫時排除）：</span>
              <div className="explore-res-list">
                {visibleResources.map(resource => (
                  <button
                    key={resource.label}
                    type="button"
                    className={`explore-res-chip${resource.active ? ' is-active' : ''}`}
                    aria-pressed={resource.active}
                    onClick={() => toggleResource(resource.label)}
                  >
                    {resource.active && <Check aria-hidden="true" />}
                    <span>{resource.label}</span>
                    <small>{resource.source === '個人檔案帶入' ? '個人檔案' : '輸入'}</small>
                  </button>
                ))}
                {draft.resources.length > RESOURCE_PREVIEW && (
                  <button type="button" className="explore-res-more" aria-expanded={showAllResources} onClick={() => setShowAllResources(!showAllResources)}>
                    {showAllResources ? <>收合<ChevronUp aria-hidden="true" /></> : <>顯示全部 {draft.resources.length} 項<ChevronDown aria-hidden="true" /></>}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {pendingSuggestions.length > 0 && (
          <div className="explore-ai-banner">
            <p>
              <Sparkles aria-hidden="true" />
              <strong>AI 已從你的描述標出 {pendingSuggestions.length} 項條件建議</strong>
              <span>（下方橘色虛線框選項，可逐一確認或一次帶入）</span>
            </p>
            <button type="button" className="wb-btn" onClick={applyAllSuggestions}>採用 AI 讀到的建議（{pendingSuggestions.length} 項）</button>
          </div>
        )}
        <p className="explore-instructions">所有欄位皆為選填，未選擇的項目會顯示「待確認」。可以選擇選項或用「其他」自行輸入，也可以直接儲存方向，前往下一步。</p>
        <div className="explore-grid" key={draft.input}>
          <section className="explore-card explore-card--goals" aria-labelledby="explore-goals-heading">
            <div className="explore-card-heading"><ListChecks aria-hidden="true" /><h2 id="explore-goals-heading">目標與成果</h2><span className="explore-sec-code">01 / GOALS</span></div>
            {goalFields.map(field)}
          </section>
          <section className="explore-card explore-card--conditions" aria-labelledby="explore-conditions-heading">
            <div className="explore-card-heading"><SlidersHorizontal aria-hidden="true" /><h2 id="explore-conditions-heading">執行條件</h2><span className="explore-sec-code">02 / CONDITIONS</span></div>
            {conditionFields.map(field)}
          </section>
        </div>

        <div className="explore-footer-bar">
          <span className="explore-progress" aria-live="polite">
            <Sparkles aria-hidden="true" />已決定 <strong>{filledCount} / {allFields.length}</strong> 項
            <span className="explore-progress-bar" aria-hidden="true"><i style={{ width: `${(filledCount / allFields.length) * 100}%` }} /></span>
          </span>
          <button className="wb-btn ghost explore-reset" onClick={() => {
            if (!window.confirm('重設本次探索？個人檔案、布告欄與其他專案資料會保留。')) return;
            reset();
            onNavigate('project-plan');
          }}><RotateCcw aria-hidden="true" />重設本次探索</button>
          <div className="explore-actions">
            <button className="wb-btn primary explore-continue" onClick={saveDirection}>儲存方向</button>
          </div>
        </div>
      </div>
    </main>
  );
}
