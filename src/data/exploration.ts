import type { Profile } from '../profile/profile';

export const PANEL_EXAMPLE = '我想在兩週內做一塊社團成果展的互動展板，觀眾敲不同區塊會亮燈，預算 1,500 元。我會寫一點程式，但沒接過電路。';
export const EXPLORATION_KEY = 'ncu.demo.exploration.v1';
export type Direction = 'manual' | 'sort' | 'gesture' | 'panel' | 'vote' | 'reaction' | 'custom';
export type Field = 'goal' | 'scene' | 'outcome' | 'must' | 'deadline' | 'budget' | 'operation' | 'venue' | 'risk';
export type Requirement = {
  version: 1; reconfirmMust?: boolean; input: string; title: string; direction: Direction | ''; answers: Partial<Record<Field, string>>;
  explicit: string[]; resources: { label: string; source: '使用者已確認' | '個人檔案帶入'; active: boolean }[];
};
export const directions: Record<Direction, { title: string; goal: string; outcome: string; gap: string; tasks: string[] }> = {
  manual: { title: '人控搬移機械手臂', goal: '將物品搬移到指定位置', outcome: '可將輕量物品從起點移到指定位置的原型', gap: '手臂機構、操作安全與負載待測', tasks: ['界定物品大小與搬移距離', '確認機構與安全停止方式', '測試人工操作與夾取', '記錄搬移成功率', '展示搬移流程'] },
  sort: { title: '辨識分類機械手臂', goal: '辨識物品並自動分類搬移', outcome: '能辨識並分到兩個位置的原型與測試紀錄', gap: '影像辨識、相機定位與自動控制整合尚未確認', tasks: ['定義兩類物品與分類標準', '蒐集影像並測試辨識', '校正相機與手臂位置', '整合自動夾取與安全停止', '驗收分類正確率與搬移成功率'] },
  gesture: { title: '跟隨手勢機械手臂', goal: '讓手臂跟隨人的手勢移動', outcome: '可跟隨兩種手勢並安全停止的示範', gap: '手勢辨識延遲與移動範圍安全待測', tasks: ['定義手勢與動作對應', '測試手勢辨識', '限制手臂移動範圍', '整合跟隨與停止', '展示延遲與安全測試'] },
  panel: { title: '敲擊式互動展板', goal: '讓觀眾敲擊不同區塊觸發燈光', outcome: '可供觀眾試玩的互動展板與接線紀錄', gap: '感測接線、多區誤觸與展出條件待驗證', tasks: ['列出各區敲擊與燈光對應', '完成單區感測亮燈試作', '依必要功能整合互動區塊', '測試誤觸與連續敲擊', '確認場地並展示成果'] },
  vote: { title: '校園議題投票台', goal: '讓同學按鈕投票並查看票數', outcome: '雙按鈕投票原型、票數畫面與測試紀錄', gap: '重複投票規則、計票正確性與擺放地點待確認', tasks: ['確認投票議題與計票規則', '以現有按鈕讀取投票', '製作票數顯示頁面', '驗證連按與重設票數', '邀請同學試投並記錄'] },
  reaction: { title: '雙人反應挑戰', goal: '燈亮後比較兩位玩家的反應', outcome: '雙人按鈕挑戰原型與計分畫面', gap: '同時按鍵判定與計時精度待驗證', tasks: ['定義起跑與勝負規則', '連接現有按鈕與提示燈', '實作計時與計分', '測試同時按鍵與搶按', '邀請雙人試玩'] },
  custom: { title: '自訂專案草稿', goal: '', outcome: '', gap: '此輸入尚無對應情境模板，需自行確認需求與技術可行性', tasks: ['釐清最小成果與驗收方式', '盤點既有資源', '詢問關鍵可行性條件', '製作最小試作', '記錄測試與下一步'] },
};
export function createRequirement(input: string, profile?: Profile, topic = ''): Requirement {
  const text = input + ' ' + topic;
  let direction: Requirement['direction'] = /投票/.test(text) ? 'vote' : /反應挑戰/.test(text) ? 'reaction' : /展板/.test(text) ? 'panel' : /機械手臂/.test(text) ? '' : 'custom';
  if (/機械手臂/.test(text) && /分類|辨識/.test(text)) direction = 'sort';
  else if (/機械手臂/.test(text) && /手勢/.test(text)) direction = 'gesture';
  const answers: Requirement['answers'] = {};
  const deadline = input.match(/(?:[一二三四五六七八九十兩\d]+\s*(?:週|周|天|個月))(?:內|時間)?/);
  const budget = input.match(/(?:預算\s*)([\d,]+)\s*元/);
  if (deadline) answers.deadline = deadline[0];
  if (budget) answers.budget = `NT$${budget[1]}`;
  if (direction === 'panel' && /敲|亮/.test(input)) { answers.goal = '讓觀眾敲擊區塊觸發燈光'; answers.outcome = '可在成果展試玩的敲擊亮燈展板'; }
  if (/場地已有安排|已有場地/.test(input)) answers.venue = '已有安排，使用規則待查';
  if (/社團成果展/.test(input)) answers.scene = '社團成果展觀眾試玩';
  if (/不同區塊|多區/.test(input)) answers.must = '不同區塊敲擊時分別亮燈（多區互動）';
  const resources: Requirement['resources'] = [];
  for (const label of ['控制板', '按鈕', '筆電', '相機', '三腳架', 'LED 燈條', '木板']) if (input.includes(label) && /手上|有一|已有|我們有|留下/.test(input)) resources.push({ label, source: '使用者已確認', active: true });
  if (/會.*程式/.test(input)) resources.push({ label: /沒接過電路/.test(input) ? '基礎程式能力；無接線經驗' : '程式能力', source: '使用者已確認', active: true });
  if (/同學會做網頁/.test(input)) resources.push({ label: '一位會做網頁的同學（投入時間待確認）', source: '使用者已確認', active: true });
  if (profile) for (const label of [...profile.skills, ...profile.equipment, ...profile.tools]) if (!resources.some(r => r.label === label)) resources.push({ label, source: '個人檔案帶入', active: true });
  // A template is a suggestion until explicitly accepted in exploration.
  return { version: 1, input, title: topic || (direction ? directions[direction].title : '機械手臂方向探索'), direction, answers, explicit: answers.must ? [answers.must] : [], resources };
}
export function changeDirection(r: Requirement, direction: Direction): Requirement {
  if (r.direction === direction) return r;
  const { deadline, budget, scene } = r.answers;
  return { ...r, reconfirmMust: !!r.answers.must, direction, title: directions[direction].title, answers: { deadline, budget, scene, must: [...new Set([...r.explicit, r.answers.must || ''].filter(Boolean))].join('；') || undefined } };
}
export function answer(r: Requirement, field: Field, value: string): Requirement {
  const answers = { ...r.answers, [field]: value };
  if (field === 'goal') { delete answers.outcome; delete answers.operation; delete answers.risk; }
  if (field === 'scene') delete answers.venue;
  if (field === 'operation') { delete answers.risk; delete answers.outcome; }
  if (field === 'must') answers.must = [...new Set([...r.explicit, value].filter(Boolean))].join('；');
  return { ...r, reconfirmMust: field === 'must' ? false : r.reconfirmMust, title: field === 'operation' && r.direction === 'manual' && value === '一定要自動完成' ? '自動搬移機械手臂' : field === 'operation' && r.direction === 'manual' && value === '由人操作即可' ? directions.manual.title : r.title, answers };
}
export type Question = { field: Field; title: string; choices: string[]; why: string };
export function nextQuestion(r: Requirement): Question | null {
  if (!r.direction) return null;
  const a = r.answers;
  const questions: Question[] = [
    { field: 'goal', title: '這次最想完成什麼？', choices: [directions[r.direction].goal].filter(Boolean), why: '決定後續的技術路徑；建議需由你接受才成為需求。' },
    { field: 'scene', title: '誰會在什麼情境使用？', choices: ['課堂桌面展示', '校園活動觀眾試玩', '社團成果展觀眾試玩'], why: '影響操作安全與展示測試方式。' },
    ...(r.direction === 'manual' ? [{ field: 'operation' as Field, title: '最後展示時，由人操作搬移即可，還是一定要自動完成？', choices: ['由人操作即可', '一定要自動完成'], why: '自動搬移需要定位與控制測試，與人工操作的路徑不同。' }] : []),
    { field: 'outcome', title: '最後要交出什麼成果？', choices: [directions[r.direction].outcome, '操作流程影片與測試紀錄'], why: '決定完成標準，影片不代表已完成實體原型。' },
    { field: 'must', title: r.direction === 'panel' ? '多區互動是交付條件嗎？' : '哪些功能一定要完成？', choices: r.direction === 'panel' ? ['一定要多區敲擊分別亮燈', '單區亮燈即可'] : [directions[r.direction].goal, '先完成可重複展示的最小功能'], why: '必要功能會保留在計畫中，簡化版本不會自動移除。' },
    ...((r.direction === 'sort' || r.direction === 'gesture' || a.operation === '一定要自動完成') ? [{ field: 'risk' as Field, title: '整合難度較高，你想怎麼取捨？', choices: ['保留原目標，列出風險', '先做分段試作，最終必要成果維持'], why: 'Demo 無法確認硬體交期和整合難度；兩種策略都保留必要成果。' }] : []),
    { field: 'deadline', title: '這次有期限嗎？', choices: ['兩週', '一個月', '尚未確定'], why: '影響先做哪些驗證；未定仍可建立草稿。' },
    { field: 'budget', title: '可以投入多少預算？', choices: ['NT$1,500', '尚未確定'], why: '價格與借用費用尚未查證，不會視為零元。' },
    ...(r.direction === 'panel' ? [{ field: 'venue' as Field, title: '展出場地已有安排嗎？', choices: ['已有安排，使用規則待查', '尚未安排'], why: '有場地線索仍不等於可使用或有檔期。' }] : []),
  ];
  return questions.find(q => !a[q.field] || (q.field === 'must' && r.reconfirmMust)) || null;
}
export function unknowns(r: Requirement) {
  const names: Partial<Record<Field, string>> = { goal: '專案目標', scene: '使用情境', outcome: '交付成果', must: '必要功能', deadline: '期限', budget: '預算' };
  return [...(r.reconfirmMust ? ['方向已修改，原必要功能需重新確認'] : []), ...Object.entries(names).filter(([key]) => !r.answers[key as Field] || /尚未/.test(r.answers[key as Field]!)).map(([, name]) => `${name}待確認`), directions[r.direction || 'custom'].gap, '資源費用、借用資格與檔期待查'];
}
export function buildPlan(r: Requirement) {
  const d = directions[r.direction || 'custom'];
  const active = r.resources.filter(x => x.active).map(x => x.label);
  let tasks = [...d.tasks];
  if (r.direction === 'manual' && r.answers.operation === '一定要自動完成') tasks = ['定義起點與終點定位', '確認機構與安全停止', '實作自動搬移控制', '測試定位誤差與搬移成功率', '展示自動搬移'];
  if (r.answers.risk?.startsWith('先做')) tasks.unshift('分段驗證辨識／控制，再確認整合可行性');
  return {
    tasks, active, unknown: unknowns(r), summary: `${r.answers.goal || '目標待確認'}；交付：${r.answers.outcome || '待確認'}。必要功能：${r.answers.must || '待確認'}。`,
    resources: [
      { key: 'people', name: '人才與合作', items: [`${r.direction === 'sort' ? '影像辨識與機構整合' : r.direction === 'manual' || r.direction === 'gesture' ? '機構安全與控制' : '接線與互動測試'}協助：校內技術社團（示例線索，尚未取得協助）`] },
      { key: 'learn', name: '學習與指導', items: [`先學習「${tasks[1]}」：校園工作坊資料（示例，開課時間待查）`] },
      { key: 'equip', name: '設備與材料', items: [active.length ? `優先使用本次已有：${active.join('、')}；不重複建議借用已有設備。` : '尚無已確認設備，先盤點可取得的材料。', `缺口：${d.gap}；型號與價格待確認。`] },
      { key: 'space', name: '空間與場地', items: [`用途：${r.answers.scene || '待確認'}；${r.answers.venue || '尚無已確認場地'}。校園共用桌為示例線索，需確認資格、檔期與安全規範。`] },
      { key: 'award', name: '競賽與補助', items: [] },
      { key: 'exp', name: '經驗與交接', items: [] },
    ],
  };
}
