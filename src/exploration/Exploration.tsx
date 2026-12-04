/**
 * 方向探索與需求收斂頁（`#explore`）
 * 將使用者的自然語言構想拆解為「目標與成果」與「執行條件」共 9 項選填欄位：
 * - 自動帶入個人檔案技能與既有設備（可單項點擊排除）
 * - 標示 AI 從原句偵測到的建議選項（可單項點擊或一鍵套用）
 * - 「必要功能（must）」支援多選核取方塊搭配自訂「其他」輸入
 */
import { useId, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ListChecks, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { Page } from '../components/Header';
import WorkflowStepper from '../components/WorkflowStepper';
import { answer, mustSelection, requirementChoices, setMustAnswers, suggestAnswersFromInput, type Field } from '../data/exploration';
import { scenarioForDirection } from '../data/scenarios';
import { useExploration } from '../state/ExplorationContext';
import { useDemo } from '../state/DemoContext';
import { useLive } from '../live/model';
import { useAuth } from '../auth/AuthContext';
import { useGeneration } from '../components/useGeneration';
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

/** 單選需求欄位元件：支援預設選項、AI 建議標籤一鍵帶入與「其他」自訂文字。 */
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

/** 複選需求欄位元件（用於必要功能）：支援多項勾選、AI 建議套用與自訂「其他」項目合併輸出。 */
function MultiRequirementField({ label, values, choices, suggested, confirmed, onChange }: {
  label: string; values: string[]; choices: string[]; suggested?: string; confirmed: boolean; onChange: (values: string[]) => void;
}) {
  const id = useId();
  const presetSelected = values.filter(item => choices.includes(item));
  const customSelected = values.find(item => !choices.includes(item)) || '';
  const [otherOpen, setOtherOpen] = useState(() => !!customSelected);
  const [otherText, setOtherText] = useState(() => customSelected);
  const showOther = otherOpen || !!customSelected;
  const hasValue = values.length > 0;
  const hasSuggested = !!suggested && !values.includes(suggested);

  const emit = (nextPresets: string[], nextCustom: string, keepOther: boolean) => {
    const trimmed = nextCustom.trim();
    const combined = keepOther && trimmed ? [...nextPresets, trimmed] : nextPresets;
    onChange(combined);
  };

  return (
    <div className={`requirement-field${hasValue ? ' is-filled-field' : hasSuggested ? ' has-ai-suggestion' : ''}`}>
      <div className="requirement-field-heading">
        <span className="requirement-field-title">
          <span id={id}>{label}</span>
          <small className="requirement-multi-tag">可複選</small>
        </span>
        <span className="requirement-heading-meta">
          {hasSuggested && (
            <button type="button" className="ai-suggest-badge" title="點擊套用此建議" onClick={() => emit([...presetSelected, suggested!], otherText, showOther)}>
              <Sparkles aria-hidden="true" />AI 讀到：{suggested}
            </button>
          )}
          <span className={`requirement-status${hasValue ? ' is-filled' : ''}`} id={`${id}-status`}>
            {hasValue ? (confirmed ? `使用者已確認（${values.length} 項）` : `已選 ${values.length} 項`) : '待確認'}
          </span>
        </span>
      </div>
      <div className="requirement-options" role="group" aria-labelledby={id} aria-describedby={`${id}-status`}>
        {choices.map(choice => {
          const checked = presetSelected.includes(choice);
          return (
            <label className={`requirement-choice requirement-choice--multi${!checked && choice === suggested ? ' is-ai-suggested' : ''}`} key={choice}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {
                  const nextPresets = checked ? presetSelected.filter(item => item !== choice) : [...presetSelected, choice];
                  emit(nextPresets, otherText, showOther);
                }}
              />
              <span><i className="requirement-check-box" aria-hidden="true"><Check /></i>{choice}</span>
            </label>
          );
        })}
        <label className="requirement-choice requirement-choice--multi">
          <input
            type="checkbox"
            checked={showOther}
            onChange={() => {
              const nextOpen = !showOther;
              setOtherOpen(nextOpen);
              if (!nextOpen) {
                setOtherText('');
                emit(presetSelected, '', false);
              }
            }}
          />
          <span><i className="requirement-check-box" aria-hidden="true"><Check /></i>其他</span>
        </label>
      </div>
      {showOther && <label className="requirement-other">
        其他{label}
        <input
          value={customSelected || otherText}
          placeholder={`請輸入其他${label}`}
          onChange={event => {
            const nextText = event.target.value;
            setOtherText(nextText);
            emit(presetSelected, nextText, true);
          }}
        />
      </label>}
    </div>
  );
}

export default function Exploration({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const { state, update, confirm, reset } = useExploration();
  const { setScenario, startPlan, plan } = useDemo();
  const { notify, signedIn } = useAuth();
  const [showAllResources, setShowAllResources] = useState(false);
  const live = useLive();
  const draft = state.draft;
  const generation = useGeneration(signedIn && !hidden);

  if (hidden) return null;
  if (!signedIn) return <main className="wb-page"><div className="wb-container"><LockedPanel /></div></main>;
  if (!draft) return <main className="wb-page"><div className="wb-container"><h1>尚未開始探索</h1><button className="wb-btn" onClick={() => onNavigate('project-plan')}>回首頁輸入構想</button></div></main>;

  const choices = requirementChoices(draft);
  const suggestions = live ? draft.suggestions||{} : suggestAnswersFromInput(draft);
  if(live){for(const field of allFields){const suggestion=suggestions[field];if(suggestion&&!choices[field].includes(suggestion))choices[field]=[suggestion,...choices[field]];}}
  const pendingSuggestions = (Object.entries(suggestions) as [Field, string][]).filter(([key, val]) => {
    if (!val) return false;
    if (key === 'must') return !mustSelection(draft).includes(val);
    const current = draft.answers[key] || '';
    return !current.trim() || current === '待確認' || current === '尚未確定';
  });
  const confirmed = state.confirmed;
  const filledCount = allFields.filter(key => {
    const val = draft.answers[key] || '';
    return !!val.trim() && val !== '待確認' && val !== '尚未確定';
  }).length;

  const visibleResources = showAllResources ? draft.resources : draft.resources.slice(0, RESOURCE_PREVIEW);

  const applyAllSuggestions = () => {
    let next = draft;
    for (const [key, val] of pendingSuggestions) {
      next = key === 'must' ? setMustAnswers(next, [...mustSelection(next), val]) : answer(next, key, val);
    }
    update(next);
    notify(`已帶入 ${pendingSuggestions.length} 項從描述讀到的建議條件。`);
  };

  const toggleResource = (label: string) => {
    update({
      ...draft,
      resources: draft.resources.map(resource => resource.label === label ? { ...resource, active: !resource.active } : resource),
    });
  };

  const field = (key: Field) => key === 'must'
    ? <MultiRequirementField
        key={key}
        label={labels[key]}
        values={mustSelection(draft)}
        choices={choices[key]}
        suggested={suggestions[key]}
        confirmed={confirmed?.input === draft.input && confirmed?.answers.must === draft.answers.must}
        onChange={items => update(setMustAnswers(draft, items))}
      />
    : <RequirementField
        key={key} label={labels[key]} value={draft.answers[key] || ''} choices={choices[key]} suggested={suggestions[key]}
        confirmed={confirmed?.input === draft.input && confirmed?.answers[key] === draft.answers[key]}
        onChange={value => update(answer(draft, key, value))}
      />;
  const saveDirection = () => {
    if (live) { void live.generate(draft).then(saved => { if (saved) { confirm(); onNavigate('workbench'); } }); return; }
    generation.start(['比對專案資源', '編排任務步驟', '準備工作台'], 700, () => {
    confirm();
    setScenario(scenarioForDirection(draft.direction), draft.title);
    startPlan({ mode: plan.mode, prompt: draft.input, files: plan.files });
    notify('已儲存方向。');
    onNavigate('workbench');
  });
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
              <div className="explore-res-list" inert={!!generation.status}>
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
          <div className="explore-ai-banner" inert={!!generation.status}>
            <p>
              <Sparkles aria-hidden="true" />
              <strong>AI 已從你的描述標出 {pendingSuggestions.length} 項條件建議</strong>
              <span>（下方橘色虛線框選項，可逐一確認或一次帶入）</span>
            </p>
            <button type="button" className="wb-btn" onClick={applyAllSuggestions}>採用 AI 讀到的建議（{pendingSuggestions.length} 項）</button>
          </div>
        )}
        <p className="explore-instructions">所有欄位皆為選填，未選擇的項目會顯示「待確認」。可以選擇選項或用「其他」自行輸入，也可以直接儲存方向，前往下一步。</p>
        <div className="explore-grid" inert={!!generation.status} key={draft.input}>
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
            <button className="wb-btn primary explore-continue" disabled={!!generation.status || live?.busy} onClick={saveDirection}>{generation.status && <i className="generation-spinner" aria-hidden="true" />}<span aria-live="polite">{generation.status || (live?.busy ? live.stage || '產生實作路徑中…' : live ? '確認方向並產生路徑' : '儲存方向')}</span></button>
          </div>
        </div>
      </div>
    </main>
  );
}
