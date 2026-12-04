import { HAKKA_EXAMPLE, PANEL_EXAMPLE, PINGPONG_EXAMPLE, RESOURCE_EXAMPLE } from './exploration';
import type { ResourceCategory } from './bulletinProjects';

// Shared workbench types plus home / pick-page demo data.
// Per-project content (flow, resource cards, drafts, AI replies) lives in ./scenarios.
// Teachers, courses, clubs, venues, rules and grants come from real public NCU sources (./ncu);
// students, replies, prices and availability remain demo data.

export type ScenarioId = 'pingpong' | 'hakka' | 'vote' | 'reaction' | 'quiz' | 'panel';

export type DraftId = 'mail' | 'club' | 'audit' | 'sent' | 'reply' | 'quote' | 'form';
export const wideDrafts: DraftId[] = ['mail', 'form', 'reply'];

export const resourceDescriptions: Record<ResourceCategory, string> = {
  people: '教師專長、技術社團與校內同學協作',
  learn: '自學教材、社課、工作坊與正式課程',
  equip: '校內借用器材、軟體授權、耗材與校外店家',
  space: '課外組展覽空間、教室、錄音間與創客共用桌',
  award: '校內外競賽、自主學習補助與輔導',
  exp: '前組交接卡、實測紀錄與可領用剩料',
};

export const examplePrompts = {
  idea: [
    { label: '一年做桌球發球機', text: PINGPONG_EXAMPLE },
    { label: '客語導讀系統找隊友', text: HAKKA_EXAMPLE },
    { label: '兩週做互動展板', text: PANEL_EXAMPLE },
    { label: '模糊點子：機械手臂', text: '我想做一個機械手臂。' },
    { label: '校園議題投票台', text: '想辦一場校園議題投票活動，讓同學按按鈕投票，即時看到結果' },
    { label: '黑客松找隊友和場地', text: '參加黑客松，需要找一位會做前端的隊友和可以通宵的場地' },
  ],
  res: [
    { label: 'Arduino＋樹莓派＋筆電', text: RESOURCE_EXAMPLE },
    { label: '控制板＋兩顆按鈕＋筆電', text: '我手上有一塊控制板、兩顆按鈕、一台筆電，一位同學會做網頁，有兩週時間。可以做什麼？' },
    { label: '單眼相機＋3 位社團同學', text: '我們有單眼相機、三腳架、3 位攝影社同學，下個月有社團成果展，預算 1,000 元，能做什麼互動企劃？' },
    { label: '剩料木板＋LED 燈條', text: '手上有前組留下的 LED 燈條兩條、木板邊料，兩週內想做一個低預算的校園互動小裝置' },
  ],
};

export const placeholders = {
  idea: `例如：${PINGPONG_EXAMPLE}`,
  res: `例如：${RESOURCE_EXAMPLE}`,
};

export type Idea = {
  title: string; scenario: ScenarioId; result: string; uses: { category: ResourceCategory; label: string }[];
  gap: { status: 'wait' | 'no'; label: string; text: string };
  meter: { time: [number, string]; cost: [number, string]; difficulty: [number, string] };
  recommended?: boolean;
};
export const haveChips = ['Arduino 控制板 ×1', '樹莓派 ×1', '筆電', '我：簡單網頁', '同學：問卷設計、活動企劃', '兩週', '預算上限 NT$1,500'];
export const ideas: Idea[] = [
  { title: '校園議題投票台', scenario: 'vote', result: '兩顆大按鈕投票，樹莓派即時顯示票數；題目由同學設計、現場擺攤', recommended: true,
    uses: [{ category: 'equip', label: 'Arduino 讀按鈕' }, { category: 'equip', label: '樹莓派跑計票網頁' }, { category: 'people', label: '同學設計題目與擺攤' }, { category: 'space', label: '需要擺攤地點' }],
    gap: { status: 'wait', label: '待確認', text: '顯示螢幕、擺攤場地' },
    meter: { time: [65, '約 10 天'], cost: [24, '約 NT$350'], difficulty: [40, '入門'] } },
  { title: '雙人反應挑戰', scenario: 'reaction', result: '燈亮後兩人比誰先按，網頁即時更新排行榜',
    uses: [{ category: 'equip', label: 'Arduino 讀雙按鈕' }, { category: 'equip', label: '樹莓派排行榜' }, { category: 'people', label: '同學規劃挑戰賽' }],
    gap: { status: 'wait', label: '待確認', text: '兩鍵幾乎同時按下時怎麼判定' },
    meter: { time: [50, '約 7 天'], cost: [20, '約 NT$300'], difficulty: [55, '中等'] } },
  { title: '校園知識闖關站', scenario: 'quiz', result: '掃碼答題、答對亮燈集點，3 個關卡串成一條闖關路線',
    uses: [{ category: 'equip', label: '樹莓派當題庫伺服器' }, { category: 'equip', label: 'Arduino 答對亮燈' }, { category: 'people', label: '同學出題與規劃路線' }],
    gap: { status: 'wait', label: '待確認', text: '3 個關卡擺放點與工作人員' },
    meter: { time: [80, '約 12 天'], cost: [55, '約 NT$800'], difficulty: [60, '中等'] } },
];

const cameraIdeas: Idea[] = [
  { title: '成果展光影故事展板', scenario: 'panel', result: '將單眼拍攝作品結合觸發燈光背板，觀眾靠近或輕敲展區時點亮對應攝影故事', recommended: true,
    uses: [{ category: 'equip', label: '單眼與腳架拍素材' }, { category: 'people', label: '3 位攝影社同學分工策展' }, { category: 'space', label: '游藝館展覽室佈展' }],
    gap: { status: 'wait', label: '待確認', text: '控制板借用與展場插座位置' },
    meter: { time: [68, '約 14 天'], cost: [48, '約 NT$650'], difficulty: [40, '入門'] } },
  { title: '觀展人氣即時投票站', scenario: 'vote', result: '展場出口設置實體雙鍵投票盒，即時統計並投影觀眾最有共鳴的攝影系列',
    uses: [{ category: 'people', label: '社團同學設計題目與顧展' }, { category: 'equip', label: '借用控制板與螢幕顯示' }, { category: 'space', label: '成果展動線出口' }],
    gap: { status: 'wait', label: '待確認', text: '顯示螢幕與計票控制板借用' },
    meter: { time: [55, '約 10 天'], cost: [35, '約 NT$350'], difficulty: [38, '入門'] } },
  { title: '校園攝影點位尋寶闖關', scenario: 'quiz', result: '串聯 3 個中大取景地標，觀眾手機掃碼比對實景答題並回主展場領明信片',
    uses: [{ category: 'equip', label: '單眼拍攝取景對照圖' }, { category: 'people', label: '3 位同學分駐關卡引導' }, { category: 'award', label: '明信片小獎品印製' }],
    gap: { status: 'wait', label: '待確認', text: '戶外立牌固定規範與題庫網頁' },
    meter: { time: [62, '約 12 天'], cost: [50, '約 NT$500'], difficulty: [45, '中等'] } },
];

const leftoverIdeas: Idea[] = [
  { title: '敲擊式互動展板', scenario: 'panel', result: '直接利用木板邊料與前組 LED 燈條做四區敲擊亮燈裝置，只需補壓電片與借控制板', recommended: true,
    uses: [{ category: 'exp', label: '前組 LED 燈條 ×2' }, { category: 'equip', label: '木板邊料裁切底座' }, { category: 'equip', label: '補借控制板＋壓電片' }],
    gap: { status: 'wait', label: '待確認', text: '系學會控制板跨系借用與多區共地測試' },
    meter: { time: [60, '約 10 天'], cost: [22, '約 NT$290'], difficulty: [40, '入門'] } },
  { title: '雙人反應挑戰', scenario: 'reaction', result: 'LED 燈條隨機亮起後雙人搶按比反應速度，木板邊料直接做成桌面機台外殼',
    uses: [{ category: 'exp', label: 'LED 燈條做倒數燈號' }, { category: 'equip', label: '木板邊料做雙鍵底座' }, { category: 'learn', label: '時間戳記防搶跑判定' }],
    gap: { status: 'wait', label: '待確認', text: '大型按鈕 ×2 與控制板借用' },
    meter: { time: [48, '約 7 天'], cost: [25, '約 NT$300'], difficulty: [50, '中等'] } },
  { title: '校園議題投票台', scenario: 'vote', result: '兩條 LED 燈條即時顯示正反方票數高度比例，擺在公共空間讓路過同學按鈕表態',
    uses: [{ category: 'exp', label: '雙燈條顯示票數比例' }, { category: 'equip', label: '木板立牌外殼' }, { category: 'space', label: '室內外擺放位置與電源' }],
    gap: { status: 'wait', label: '待確認', text: '擺攤申請身分與行動電源續航' },
    meter: { time: [65, '約 10 天'], cost: [28, '約 NT$350'], difficulty: [42, '入門'] } },
];

export function resolveResourcePick(prompt: string): { summary: string; chips: string[]; ideas: Idea[] } {
  const text = prompt.trim();
  if (/單眼相機|三腳架|攝影社/.test(text)) {
    return {
      summary: 'AI 依你的單眼相機、3 位攝影社同學、下個月成果展與 NT$1,000 預算提出 3 個題目。選一題，就能進一步確認需求。',
      chips: ['單眼相機 ×1', '三腳架 ×1', '攝影社同學 ×3', '下個月社團成果展', '預算上限 NT$1,000'],
      ideas: cameraIdeas,
    };
  }
  if (/LED\s*燈條|木板邊料|剩料/.test(text)) {
    return {
      summary: 'AI 依你手上的前組剩料 LED 燈條、木板邊料與兩週低預算條件提出 3 個題目。選一題，就能進一步確認需求。',
      chips: ['前組剩料 LED 燈條 ×2', '木板邊料', '兩週時間', '低預算自製'],
      ideas: leftoverIdeas,
    };
  }
  if (/控制板.*兩顆按鈕|兩顆按鈕/.test(text)) {
    return {
      summary: 'AI 依你的控制板、兩顆按鈕、筆電、網頁協作同學與兩週時間提出 3 個題目。選一題，就能進一步確認需求。',
      chips: ['控制板 ×1', '按鈕 ×2', '筆電 ×1', '同學：網頁製作', '兩週時間'],
      ideas: ideas.map((item, idx) => idx === 0
        ? { ...item, uses: [{ category: 'equip', label: '控制板讀雙按鈕' }, { category: 'equip', label: '筆電顯示即時票數' }, { category: 'people', label: '同學協作網頁與擺攤' }, { category: 'space', label: '需要擺攤地點' }] }
        : item),
    };
  }
  if (!text || /Arduino|樹莓派/.test(text)) {
    return {
      summary: 'AI 依你的器材、技能、兩週時間和 NT$1,500 預算提出 3 個題目。選一題，就能進一步確認需求。',
      chips: haveChips,
      ideas,
    };
  }
  const parsedChips = text
    .split(/[，,、。；;！？!?\n＋+]+/)
    .map(part => part.replace(/^(我們有|我手上有|手上有|目前有|還有|可以做什麼)/, '').trim())
    .filter(part => part.length >= 2 && part.length <= 18)
    .slice(0, 6);
  return {
    summary: 'AI 依你盤點的現有器材、技能與時間條件，反推 3 個可在校內快速落地的題目。選一題，就能進一步確認需求。',
    chips: parsedChips.length ? parsedChips : haveChips,
    ideas,
  };
}

export type ApproachId = 'fast' | 'durable';
export type Approach = {
  id: ApproachId; badge: string; title: string; summary: string;
  knownCost: string; pendingQuote: string; timeNeeded: string; risk: string;
  /** Flow node whose note changes when this approach is chosen. */
  nodeId: string; boardNote: string; estimate: string;
};

export type FlowNode = { id: string; title: string; note: string; res: ResourceCategory[]; goal?: boolean; done?: boolean };
/** `url` marks a real public source (opened from the info dialog); without it the panel is demo data. */
export type Info = { eyebrow: string; title: string; lines: string[]; source?: string; url?: string };
export type ActionIcon = 'mail' | 'pin' | 'form' | 'plus' | 'book' | 'reply' | 'eye' | 'file' | 'users' | 'bookmark';
export type Action = { label: string; primary?: boolean; icon?: ActionIcon } & (
  | { kind: 'draft'; draft: DraftId }
  | { kind: 'todo'; todo: string }
  | { kind: 'toast'; message: string }
  | { kind: 'info'; info: Info }
  | { kind: 'handoff'; project: string }
  | { kind: 'publish' }
  | { kind: 'matching' }
);
export type Status = 'ok' | 'wait' | 'no' | 'pending';
export type ResItem = { id: string; title: string; status?: [Status, string]; meta: string; courseFields?: [string, string][]; matchedKeyword?: string; actions: Action[]; ident?: boolean };
export type ResGroup = { key: ResourceCategory; name: string; countLabel: string; items: ResItem[]; more: ResItem[] };

export type Identity = 'group' | 'club';
export type IdentityConfig = Record<Identity, { label: string; status: [Status, string]; next: string; org: string }>;
