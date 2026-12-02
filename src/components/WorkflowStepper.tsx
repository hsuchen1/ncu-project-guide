/**
 * 開工流程步驟條（Workflow Stepper）
 * 依使用者選擇的輸入模式動態顯示 3 步（點子模式：構想輸入 → 確認方向 → 專案工作台）
 * 或 4 步（資源模式：現有資源 → 選題比較 → 確認方向 → 專案工作台），並控制可返回與已解鎖步驟。
 */
import { Check, ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import type { Page } from './Header';
import { useDemo } from '../state/DemoContext';
import { useExploration } from '../state/ExplorationContext';

type StepPage = 'project-plan' | 'pick' | 'explore' | 'workbench';

export default function WorkflowStepper({ current, onNavigate }: { current: StepPage; onNavigate: (page: Page) => void }) {
  const { plan } = useDemo();
  const { state } = useExploration();
  const hasDraft = !!state.draft;
  const hasWorkbench = !!state.confirmed || current === 'workbench';

  const steps: { page: StepPage; num: string; label: string; enabled: boolean }[] = plan.mode === 'res'
    ? [
        { page: 'project-plan', num: '01', label: '現有資源', enabled: true },
        { page: 'pick', num: '02', label: '選題比較', enabled: true },
        { page: 'explore', num: '03', label: '確認方向', enabled: hasDraft || current === 'explore' },
        { page: 'workbench', num: '04', label: '專案工作台', enabled: hasWorkbench },
      ]
    : [
        { page: 'project-plan', num: '01', label: '構想輸入', enabled: true },
        { page: 'explore', num: '02', label: '確認方向', enabled: hasDraft || current === 'explore' },
        { page: 'workbench', num: '03', label: '專案工作台', enabled: hasWorkbench },
      ];

  const activeIndex = steps.findIndex(step => step.page === current);

  return (
    <nav className="wb-stepper" aria-label="開工流程步驟">
      {steps.map((step, index) => {
        const isCurrent = step.page === current;
        const isDone = activeIndex > index;
        return (
          <Fragment key={step.page}>
            {index > 0 && <ChevronRight className="wb-step-sep" aria-hidden="true" />}
            <button
              type="button"
              className={`wb-step${isCurrent ? ' is-current' : ''}${isDone ? ' is-done' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              disabled={!step.enabled || isCurrent}
              onClick={() => onNavigate(step.page)}
            >
              <span className="wb-step-num">{isDone ? <Check aria-hidden="true" /> : step.num}</span>
              <span>{step.label}</span>
            </button>
          </Fragment>
        );
      })}
    </nav>
  );
}
