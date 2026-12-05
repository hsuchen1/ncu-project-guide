/**
 * AI 計畫修訂差異檢視元件（Proposal Diff）
 * 比對目前版本（`project.plan`）與待套用修訂提案（`project.proposal`）的步驟增刪、
 * 順序異動、前置依賴與資源綁定變化，並顯示本次重排的依據說明。
 */
import type { Project } from './model';

export default function PlanChanges({ project }: { project: Project }) {
  const previous = project.plan?.steps || [];
  const proposed = project.proposal?.steps || [];
  const names = new Map([...(project.plan?.resources || []), ...(project.proposal?.resources || [])].map(r => [r.id, r.name]));
  const removed = previous.filter(step => !proposed.some(next => next.id === step.id));
  const changes = proposed.map((step, index) => {
    const oldIndex = previous.findIndex(old => old.id === step.id);
    const old = previous[oldIndex];
    const fields: [string, string][] = [];
    if (old && oldIndex !== index) fields.push(['順序', `第 ${oldIndex + 1} 步 → 第 ${index + 1} 步`]);
    if (old && step.title !== old.title) fields.push(['原步驟名稱', old.title]);
    if (!old || old.detail !== step.detail) fields.push(['調整後的做法', step.detail]);
    if (JSON.stringify(old?.dependsOn || []) !== JSON.stringify(step.dependsOn || []))
      fields.push(['前置步驟', (step.dependsOn || []).map(id => proposed.find(s => s.id === id)?.title || id).join('、') || '無']);
    if (JSON.stringify(old?.resourceIds || []) !== JSON.stringify(step.resourceIds || []))
      fields.push(['使用資源', (step.resourceIds || []).map(id => names.get(id) || id).join('、') || '無']);
    return { step, index, added: !old, fields };
  }).filter(row => row.added || row.fields.length);
  const added = changes.filter(row => row.added).length;
  const updated = changes.length - added;
  const summary = [added && `新增 ${added} 步`, updated && `調整 ${updated} 步`, removed.length && `移除 ${removed.length} 步`].filter(Boolean).join(' · ');
  return <>
    <p>{summary || '步驟與資源配置相同'}</p>
    {!!summary && <details><summary>查看步驟變更</summary>
      {changes.map(({ step, index, added, fields }) => <details key={step.id} className="wb-proposal-step">
        <summary>{added ? '新增' : '調整'}第 {index + 1} 步 · {step.title}</summary>
        <dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </details>)}
      {removed.map(step => <p key={step.id}>移除 · {step.title}</p>)}
    </details>}
    {project.proposal?.evidence && <details><summary>查看重排依據</summary><p>{project.proposal.evidence}</p></details>}
  </>;
}
