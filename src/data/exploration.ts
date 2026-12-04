/**
 * 方向探索資料模型與規則引擎
 * 負責從使用者原句自動辨識專案方向與標題、彙整個人檔案技能與設備、
 * 偵測原句隱含的建議條件（期限、預算、使用情境等），以及處理「必要功能」複選字串編解碼。
 */
import type { Profile } from '../profile/profile';

// The three main demo scripts, plus the earlier interactive-panel example.
export const PINGPONG_EXAMPLE = '我想在一年內，和有興趣的同學一起做出一台可以操作的桌球發球機。我目前對機構、電路和控制還不太熟，需要從基礎開始學，預算大約 30,000 元，最後能在學校舉辦桌球營隊活動';
export const HAKKA_EXAMPLE = '我們兩個客家系三年級要報名參加Microsoft x NCU｜AI創新應用主題挑戰賽，但不會寫程式，我們目前距離提案時間剩下 1 個月，希望做出一套更好的客語導讀系統，希望找其他同學合作，限定二年級以上，我們一周大約可以花5小時在這個比賽';
export const RESOURCE_EXAMPLE = '我們有一塊 Arduino 控制板、一個樹莓派、一台筆電。我會做簡單的網頁，另一位同學擅長問卷設計和活動企劃。我們有兩週時間，額外預算上限 1,500 元，想做一個能讓校內同學實際參與的小作品，但還沒有確定題目。這些資源可以做什麼？';
export const PANEL_EXAMPLE = '我想在兩週內做一塊社團成果展的互動展板，觀眾敲不同區塊會亮燈，預算 1,500 元。我會寫一點程式，但沒接過電路。';
export const EXPLORATION_KEY = 'ncu.demo.exploration.v1';
export type Direction = 'manual' | 'sort' | 'gesture' | 'panel' | 'vote' | 'reaction' | 'pingpong' | 'hakka' | 'quiz' | 'custom';
export type Field = 'goal' | 'scene' | 'outcome' | 'must' | 'deadline' | 'budget' | 'operation' | 'venue' | 'risk';
export type Requirement = {
  suggestions?:Partial<Record<Field,string>>; version: 1; reconfirmMust?: boolean; input: string; title: string; direction: Direction | ''; answers: Partial<Record<Field, string>>;
  explicit: string[]; resources: { label: string; source: '使用者已確認' | '個人檔案帶入'; active: boolean }[];
};
export const directions: Record<Direction, { title: string; goal: string; outcome: string }> = {
  manual: { title: '人控搬移機械手臂', goal: '將物品搬移到指定位置', outcome: '可將輕量物品從起點移到指定位置的原型' },
  sort: { title: '辨識分類機械手臂', goal: '辨識物品並自動分類搬移', outcome: '能辨識並分到兩個位置的原型與測試紀錄' },
  gesture: { title: '跟隨手勢機械手臂', goal: '讓手臂跟隨人的手勢移動', outcome: '可跟隨兩種手勢並安全停止的示範' },
  panel: { title: '敲擊式互動展板', goal: '讓觀眾敲擊不同區塊觸發燈光', outcome: '可供觀眾試玩的互動展板與接線紀錄' },
  vote: { title: '校園議題投票台', goal: '讓同學按鈕投票並查看票數', outcome: '雙按鈕投票原型、票數畫面與測試紀錄' },
  reaction: { title: '雙人反應挑戰', goal: '燈亮後比較兩位玩家的反應', outcome: '雙人按鈕挑戰原型與計分畫面' },
  pingpong: { title: '桌球發球機', goal: '做出可調轉速與頻率的桌球發球機', outcome: '可操作的發球機與營隊教案' },
  hakka: { title: '客語導讀系統', goal: '讓學習者讀懂客語短文並聽到正確發音', outcome: '可展示的導讀原型與提案簡報' },
  quiz: { title: '校園知識闖關站', goal: '讓同學掃碼答題、答對亮燈集點', outcome: '3 個關卡的闖關原型與活動紀錄' },
  custom: { title: '自訂專案草稿', goal: '', outcome: '' },
};

function detectDirection(text: string): Requirement['direction'] {
  if (/桌球|發球機/.test(text)) return 'pingpong';
  if (/客語|客家/.test(text)) return 'hakka';
  if (/尋寶|闖關/.test(text)) return 'quiz';
  if (/投票/.test(text)) return 'vote';
  if (/反應挑戰/.test(text)) return 'reaction';
  if (/光影故事|展板/.test(text)) return 'panel';
  if (/機械手臂/.test(text)) return /分類|辨識/.test(text) ? 'sort' : /手勢/.test(text) ? 'gesture' : '';
  return 'custom';
}

function deriveCustomTitle(input: string): string {
  const clauses = input.trim().split(/[，,。！？!?\n；;]+/).map(part => part.trim()).filter(Boolean);
  const intentClause = clauses.find(part => /想做|想辦|要做|做出|設計|開發|建立|打造|舉辦|參加/.test(part))
    || clauses.find(part => !/^(我們有|我手上有|手上有|目前有|我們是|我是|我想在.+?內$)/.test(part))
    || clauses[0]
    || '';
  const cleaned = intentClause
    .replace(/^(我們?想在.+?內|我想|我們想|希望能夠?|想要|計畫|預計)/, '')
    .replace(/^想?(做出?一個|做出?一套|做出?一台|做一個|做一套|做一塊|辦一場|舉辦一場|開發一套|開發一個|設計一個|打造一個|建立一個)/, '')
    .trim();
  if (cleaned.length >= 2 && cleaned.length <= 18) return cleaned;
  if (cleaned.length > 18) return `${cleaned.slice(0, 16)}…`;
  return directions.custom.title;
}

// Equipment words the user says they already have. Longer names win over the generic ones they contain.
const ownedLabels = ['Arduino 控制板', '樹莓派', '控制板', '單眼相機', '按鈕', '筆電', '相機', '三腳架', 'LED 燈條', '木板'];

export function createRequirement(input: string, profile?: Profile, topic = ''): Requirement {
  // A picked idea (topic) decides the direction; otherwise the free-text input does.
  const direction = detectDirection(topic || input);
  const answers: Requirement['answers'] = {};
  // Choices remain empty until the user explicitly selects or enters an answer.
  const resources: Requirement['resources'] = [];
  const add = (label: string) => { if (!resources.some(r => r.label === label)) resources.push({ label, source: '使用者已確認', active: true }); };
  if (/手上|有一|已有|我們有|留下/.test(input)) {
    for (const label of ownedLabels) if (input.includes(label) && !resources.some(r => r.label.includes(label))) add(label);
  }
  if (/攝影社.*同學|3\s*位.*攝影/.test(input)) add('攝影社同學 ×3');
  if (/不會寫?程式/.test(input)) add('目前團隊沒有程式能力');
  else if (/會.*程式/.test(input)) add(/沒接過電路/.test(input) ? '基礎程式能力；無接線經驗' : '程式能力');
  if (/同學會做網頁/.test(input)) add('一位會做網頁的同學（投入時間待確認）');
  if (/會做簡單的網頁/.test(input)) add('簡單網頁製作');
  if (/問卷設計/.test(input)) add('同學：問卷設計、活動企劃');
  if (/客家系/.test(input)) add('客家系三年級 ×2（客語與文化專業）');
  if (/一[周週].*5\s*小時|每[周週].*5\s*小時/.test(input)) add('每週約 5 小時');
  if (/不太熟|從基礎開始/.test(input)) add('機構、電路、控制需從基礎學起');
  if (profile) for (const label of [...profile.skills, ...profile.equipment, ...profile.tools]) if (!resources.some(r => r.label === label)) resources.push({ label, source: '個人檔案帶入', active: true });
  const title = topic || (direction === 'custom' ? deriveCustomTitle(input) : direction ? directions[direction].title : '機械手臂方向探索');
  // A template is a suggestion until explicitly accepted in exploration.
  return { version: 1, input, title, direction, answers, explicit: answers.must ? [answers.must] : [], resources };
}
const armDirections = ['manual', 'sort', 'gesture'] as const;
const isArmProject = (direction: Requirement['direction']) => direction === '' || armDirections.some(key => key === direction);

// Scenario-specific options for the three main demo scripts; other directions use the generic lists.
const choiceOverrides: Partial<Record<Direction, Partial<Record<Field, string[]>>>> = {
  pingpong: {
    goal: ['做出可調轉速與頻率的桌球發球機', '從基礎學會機構、電路與控制'],
    scene: ['桌球營隊學員練習', '系隊或社團日常練習', '校內成果展示範'],
    outcome: ['可操作的發球機與操作手冊', '營隊教案與試打回饋紀錄', '學習歷程與測試影片'],
    must: ['可調整發球速度與頻率', '可調整旋轉（上旋／下旋）', '有安全停止按鈕'],
    deadline: ['半年內', '一年內', '一年半內'],
    budget: ['NT$15,000', 'NT$30,000', 'NT$45,000'],
    operation: ['教練操作', '學員自行操作', '手機遙控'],
    venue: ['體育館桌球室，使用規則待查', '尚未安排', '由社團或系學會協助借場'],
  },
  hakka: {
    goal: ['讓學習者讀懂客語短文並聽到正確發音', '提出 AI 輔助客語導讀的提案與原型'],
    scene: ['客語初學者自學', '國小本土語課堂', '客家文化館導覽'],
    outcome: ['可展示的導讀原型（網頁或 App）', '提案簡報與示範影片', '使用者測試回饋'],
    must: ['逐句客語朗讀與華語對照', 'AI 解釋詞彙與文化背景', '客語拼音標註'],
    deadline: ['兩週內', '一個月內（12/30 提案前）', '兩個月內'],
    budget: ['不需經費', 'NT$1,000 內', 'NT$3,000 內'],
    operation: ['學習者自行操作', '老師帶領使用', '展場導覽員操作'],
    venue: ['線上展示即可', '需要錄音空間', '需要使用者測試的教室'],
    risk: ['先完成提案與可點擊原型', '先找到技術隊友再定範圍', '保留原目標，列出風險'],
  },
  vote: {
    scene: ['志道樓活動擺攤', '社團博覽會', '課堂互動'],
    outcome: ['雙按鈕投票原型、票數畫面與測試紀錄', '一場議題投票活動與參與數據', '題目設計說明'],
    must: ['兩個選項即時計票', '網頁即時顯示票數', '防止連按重複計票'],
    operation: ['同學自行按鈕投票', '工作人員引導投票', '現場與線上並行'],
    venue: ['志道樓一樓大活動室，需社團或學生會主辦', '尚未安排', '不需要另外安排場地'],
  },
  reaction: {
    scene: ['挑戰賽擺攤', '社團迎新活動', '課堂互動'],
    must: ['燈亮後判定誰先按', '網頁即時排行榜', '防止搶跑（燈亮前按下）'],
  },
  quiz: {
    scene: ['社團博覽會闖關', '新生週校園導覽', '圖書館活動'],
    must: ['掃碼即可答題', '答對亮燈並集點', '3 個關卡串成路線'],
  },
};

export function requirementChoices(r: Requirement): Record<Field, string[]> {
  const preset = directions[r.direction || 'custom'];
  const panel = r.direction === 'panel';
  const base: Record<Field, string[]> = {
    goal: isArmProject(r.direction)
      ? armDirections.map(direction => directions[direction].goal)
      : [panel ? '讓觀眾敲擊區塊觸發燈光' : preset.goal, '展示專案的核心功能'].filter(Boolean),
    scene: ['社團成果展觀眾試玩', '課堂桌面展示', '校園活動觀眾試玩'],
    outcome: [panel ? '可在成果展試玩的敲擊亮燈展板' : preset.outcome, '可操作的功能原型', '操作流程影片與測試紀錄'].filter(Boolean),
    must: panel
      ? ['不同區塊敲擊時分別亮燈（多區互動）', '防止單次敲擊重複誤觸（去抖動）', '敲擊即時燈光回饋']
      : [preset.goal, '核心功能可重複操作', '提供操作結果或回饋'].filter(Boolean),
    deadline: ['一週內', '兩週內', '一個月內'],
    budget: ['NT$500', 'NT$1,000', 'NT$1,500', 'NT$2,000'],
    operation: panel
      ? ['由觀眾敲擊觸發', '由工作人員操作', '自動播放展示']
      : ['由人操作即可', '一定要自動完成', '手動與自動皆可'],
    venue: ['已有安排，使用規則待查', '尚未安排', '不需要另外安排場地'],
    risk: ['先完成核心功能，再整合其他功能', '各部分並行，最後一起測試', '保留原目標，列出風險'],
  };
  return { ...base, ...(r.direction ? choiceOverrides[r.direction] : undefined) };
}

export function mustSelection(r: Requirement): string[] {
  if (r.explicit.length > 0) return r.explicit;
  const raw = r.answers.must?.trim();
  if (!raw || raw === '待確認' || raw === '尚未確定') return [];
  return raw.split('、').map(item => item.trim()).filter(Boolean);
}

/** 更新「必要功能（must）」複選項目：去重並以全形頓號（`、`）串接儲存，供工作台與 AI 對話讀取。 */
export function setMustAnswers(r: Requirement, items: string[]): Requirement {
  const unique = [...new Set(items.map(item => item.trim()).filter(item => item && item !== '待確認' && item !== '尚未確定'))];
  const joined = unique.join('、');
  return {
    ...r,
    answers: { ...r.answers, must: joined || undefined },
    explicit: unique,
    reconfirmMust: false,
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
    return setMustAnswers(r, value ? [value] : []);
  }
  return { ...r, answers };
}

/** Extracts high-confidence option suggestions mentioned in the user's free-text prompt without pre-checking answers. */
export function suggestAnswersFromInput(r: Requirement): Partial<Record<Field, string>> {
  const text = r.input || '';
  if (!text.trim()) return {};
  const choices = requirementChoices(r);
  const pickMatch = (field: Field, pattern: RegExp) => choices[field].find(option => pattern.test(option));
  const out: Partial<Record<Field, string>> = {};

  if (/桌球發球機/.test(text)) out.goal = pickMatch('goal', /發球機/);
  else if (/客語導讀/.test(text)) out.goal = pickMatch('goal', /客語/);
  else if (/敲.*亮燈|光影故事/.test(text)) out.goal = pickMatch('goal', /敲擊|核心/);
  else if (/投票/.test(text) && r.direction === 'vote') out.goal = pickMatch('goal', /投票/);

  if (/桌球營隊|營隊/.test(text)) out.scene = pickMatch('scene', /營隊/);
  else if (/成果展/.test(text)) out.scene = pickMatch('scene', /成果展/);
  else if (/擺攤/.test(text)) out.scene = pickMatch('scene', /擺攤/);

  if (/不同區塊.*亮燈|多區/.test(text)) out.must = pickMatch('must', /多區|不同區塊/);
  else if (/即時看到結果|即時.*票數/.test(text)) out.must = pickMatch('must', /即時/);

  if (/一年半/.test(text)) out.deadline = pickMatch('deadline', /一年半/);
  else if (/一年/.test(text)) out.deadline = pickMatch('deadline', /一年內/);
  else if (/半年/.test(text)) out.deadline = pickMatch('deadline', /半年/);
  else if (/兩個月|2\s*個月/.test(text)) out.deadline = pickMatch('deadline', /兩個月/);
  else if (/一個月|1\s*個月|下個月/.test(text)) out.deadline = pickMatch('deadline', /一個月/);
  else if (/兩週|二週|2\s*週|14\s*天/.test(text)) out.deadline = pickMatch('deadline', /兩週內/);
  else if (/一週|1\s*週|7\s*天/.test(text)) out.deadline = pickMatch('deadline', /一週內/);

  if (/不需經費|零預算|免費/.test(text)) out.budget = pickMatch('budget', /不需經費/);
  else if (/45,?000/.test(text)) out.budget = pickMatch('budget', /45,000/);
  else if (/30,?000|三萬|3\s*萬/.test(text)) out.budget = pickMatch('budget', /30,000/);
  else if (/15,?000/.test(text)) out.budget = pickMatch('budget', /15,000/);
  else if (/3,?000/.test(text)) out.budget = pickMatch('budget', /3,000/);
  else if (/2,?000/.test(text)) out.budget = pickMatch('budget', /2,000/);
  else if (/1,?500/.test(text)) out.budget = pickMatch('budget', /1,500/);
  else if (/1,?000/.test(text)) out.budget = pickMatch('budget', /1,000/);
  else if (/\b500\b|500\s*元/.test(text)) out.budget = pickMatch('budget', /500/);

  if (/觀眾敲/.test(text)) out.operation = pickMatch('operation', /觀眾敲擊/);
  else if (/按按鈕投票/.test(text)) out.operation = pickMatch('operation', /自行按鈕/);

  if (/場地已有安排|已有安排/.test(text)) out.venue = pickMatch('venue', /已有安排/);
  if (/不會寫?程式[\s\S]*找.*合作/.test(text)) out.risk = pickMatch('risk', /找到技術隊友/);

  return Object.fromEntries(Object.entries(out).filter(([, value]) => !!value)) as Partial<Record<Field, string>>;
}
