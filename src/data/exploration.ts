import type { Profile } from '../profile/profile';

export const PANEL_EXAMPLE = '我想在兩週內做一塊社團成果展的互動展板，觀眾敲不同區塊會亮燈，預算 1,500 元。我會寫一點程式，但沒接過電路。';
export const EXPLORATION_KEY = 'ncu.demo.exploration.v1';
export type Direction = 'manual' | 'sort' | 'gesture' | 'panel' | 'vote' | 'reaction' | 'custom';
export type Field = 'goal' | 'scene' | 'outcome' | 'must' | 'deadline' | 'budget' | 'operation' | 'venue' | 'risk';
export type Requirement = {
  version: 1; reconfirmMust?: boolean; input: string; title: string; direction: Direction | ''; answers: Partial<Record<Field, string>>;
  explicit: string[]; resources: { label: string; source: '使用者已確認' | '個人檔案帶入'; active: boolean }[];
};
export const directions: Record<Direction, { title: string; goal: string; outcome: string }> = {
  manual: { title: '人控搬移機械手臂', goal: '將物品搬移到指定位置', outcome: '可將輕量物品從起點移到指定位置的原型' },
  sort: { title: '辨識分類機械手臂', goal: '辨識物品並自動分類搬移', outcome: '能辨識並分到兩個位置的原型與測試紀錄' },
  gesture: { title: '跟隨手勢機械手臂', goal: '讓手臂跟隨人的手勢移動', outcome: '可跟隨兩種手勢並安全停止的示範' },
  panel: { title: '敲擊式互動展板', goal: '讓觀眾敲擊不同區塊觸發燈光', outcome: '可供觀眾試玩的互動展板與接線紀錄' },
  vote: { title: '校園議題投票台', goal: '讓同學按鈕投票並查看票數', outcome: '雙按鈕投票原型、票數畫面與測試紀錄' },
  reaction: { title: '雙人反應挑戰', goal: '燈亮後比較兩位玩家的反應', outcome: '雙人按鈕挑戰原型與計分畫面' },
  custom: { title: '自訂專案草稿', goal: '', outcome: '' },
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
const armDirections = ['manual', 'sort', 'gesture'] as const;
const isArmProject = (direction: Requirement['direction']) => direction === '' || armDirections.some(key => key === direction);

export function requirementChoices(r: Requirement): Record<Field, string[]> {
  const preset = directions[r.direction || 'custom'];
  const panel = r.direction === 'panel';
  return {
    goal: isArmProject(r.direction)
      ? armDirections.map(direction => directions[direction].goal)
      : [panel ? '讓觀眾敲擊區塊觸發燈光' : preset.goal, '展示專案的核心功能'].filter(Boolean),
    scene: ['社團成果展觀眾試玩', '課堂桌面展示', '校園活動觀眾試玩'],
    outcome: [panel ? '可在成果展試玩的敲擊亮燈展板' : preset.outcome, '可操作的功能原型', '操作流程影片與測試紀錄'].filter(Boolean),
    must: panel
      ? ['不同區塊敲擊時分別亮燈（多區互動）', '單區敲擊後亮燈']
      : [preset.goal, '核心功能可重複操作', '提供操作結果或回饋'].filter(Boolean),
    deadline: ['一週內', '兩週內', '一個月內'],
    budget: ['NT$500', 'NT$1,000', 'NT$1,500', 'NT$2,000'],
    operation: panel
      ? ['由觀眾敲擊觸發', '由工作人員操作', '自動播放展示']
      : ['由人操作即可', '一定要自動完成', '手動與自動皆可'],
    venue: ['已有安排，使用規則待查', '尚未安排', '不需要另外安排場地'],
    risk: ['先完成核心功能，再整合其他功能', '各部分並行，最後一起測試', '保留原目標，列出風險'],
  };
}

export function answer(r: Requirement, field: Field, value: string): Requirement {
  const answers = { ...r.answers, [field]: value || undefined };
  const armDirection = field === 'goal' && isArmProject(r.direction)
    ? armDirections.find(key => directions[key].goal === value)
    : undefined;
  if (armDirection) {
    const defaultTitle = r.direction ? directions[r.direction].title : '機械手臂方向探索';
    const title = r.title === defaultTitle ? directions[armDirection].title : r.title;
    return { ...r, answers, direction: armDirection, title };
  }
  if (field === 'must') {
    return { ...r, answers, explicit: value ? [value] : [], reconfirmMust: false };
  }
  return { ...r, answers };
}
