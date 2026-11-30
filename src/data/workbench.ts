import { PANEL_EXAMPLE } from './exploration';
import type { Page } from '../components/Header';
import type { ResourceCategory } from './bulletinProjects';

// All people, units, dates, prices and availability below are fictional demo data.

export type DraftId = 'mail' | 'club' | 'audit' | 'sent' | 'reply' | 'quote' | 'form';
export const wideDrafts: DraftId[] = ['mail', 'form', 'reply'];

export const resourceDescriptions: Record<ResourceCategory, string> = {
  people: '教師專長、技術社團與校內同學協作',
  learn: '自學教材、社課、工作坊與正式課程',
  equip: '校內借用器材、耗材與校外店家加工',
  space: '課外組展覽空間、教室與創客共用桌',
  award: '校內實作競賽、自主學習補助與輔導',
  exp: '前組交接卡、實測紀錄與可領用剩料',
};

export const notifications: {
  id: string; category: ResourceCategory; title: string; meta: string; page: Page;
  target?: { key: ResourceCategory; draft?: DraftId };
}[] = [
  { id: 'n1', category: 'equip', title: '系學會器材室回覆了你的控制板借用詢問', meta: '敲擊式互動展板・10 分鐘前', page: 'workbench', target: { key: 'equip', draft: 'reply' } },
  { id: 'n2', category: 'people', title: '王同學想加入「敲擊式互動展板」', meta: '協助多區觸發除錯・1 小時前', page: 'bulletin-board' },
  { id: 'n3', category: 'award', title: '校內創意實作競賽 3 天後截止報名', meta: '12/10 截止・今天', page: 'workbench', target: { key: 'award' } },
  { id: 'n4', category: 'space', title: '游藝館展覽室借用規則有更新', meta: '你的專案正在用這筆資源・昨天', page: 'workbench', target: { key: 'space', draft: 'form' } },
];

export const myProjects: { title: string; category: ResourceCategory; state: string; page: Page }[] = [
  { title: '敲擊式互動展板', category: 'equip', state: '進行中', page: 'workbench' },
  { title: '校園議題投票台', category: 'learn', state: '草稿・選題中', page: 'pick' },
];

export const examplePrompts = {
  idea: [
    { label: '模糊點子：機械手臂', text: '我想做一個機械手臂。' },
    { label: '兩週做互動展板', text: PANEL_EXAMPLE },
    { label: '校園議題投票台', text: '想辦一場校園議題投票活動，讓同學按按鈕投票，即時看到結果' },
    { label: '黑客松找隊友和場地', text: '參加黑客松，需要找一位會做前端的隊友和可以通宵的場地' },
  ],
  res: [
    { label: '控制板＋兩顆按鈕＋筆電', text: '我手上有一塊控制板、兩顆按鈕、一台筆電，一位同學會做網頁，有兩週時間。可以做什麼？' },
    { label: '單眼相機＋3 位社團同學', text: '我們有單眼相機、三腳架、3 位攝影社同學，下個月有社團成果展，預算 1,000 元，能做什麼互動企劃？' },
    { label: '剩料木板＋LED 燈條', text: '手上有前組留下的 LED 燈條兩條、木板邊料，兩週內想做一個低預算的校園互動小裝置' },
  ],
};

export const placeholders = {
  idea: '例如：我想在兩週內做一塊社團成果展的互動展板，觀眾敲不同區塊會亮燈，預算 1,500 元。我會寫一點程式，但沒接過電路。',
  res: '例如：我手上有一塊控制板、兩顆按鈕、一台筆電，一位同學會做網頁，有兩週時間。可以做什麼？',
};

export type Idea = {
  title: string; result: string; uses: { category: ResourceCategory; label: string }[];
  gap: { status: 'wait' | 'no'; label: string; text: string };
  meter: { time: [number, string]; cost: [number, string]; difficulty: [number, string] };
  recommended?: boolean;
};
export const haveChips = ['控制板 ×1', '按鈕 ×2', '筆電', '1 位同學會做網頁', '兩週', '預算未定'];
export const ideas: Idea[] = [
  { title: '校園議題投票台', result: '兩顆按鈕投票，網頁即時顯示票數', recommended: true,
    uses: [{ category: 'equip', label: '控制板讀按鈕' }, { category: 'people', label: '同學做票數網頁' }, { category: 'space', label: '需要擺放地點' }],
    gap: { status: 'wait', label: '待確認', text: '題目設計、計票測試、擺放場地' },
    meter: { time: [65, '約 10 天'], cost: [12, '約 NT$150'], difficulty: [40, '入門'] } },
  { title: '雙人反應挑戰', result: '燈亮後，兩人比誰先按下',
    uses: [{ category: 'equip', label: '同一批按鈕與控制板' }, { category: 'people', label: '同學做計分畫面' }],
    gap: { status: 'wait', label: '待確認', text: '兩鍵幾乎同時觸發時怎麼判定' },
    meter: { time: [45, '約 6 天'], cost: [8, '約 NT$100'], difficulty: [55, '中等'] } },
  { title: '敲擊式互動展板', result: '敲一個區塊就亮燈的單區試作',
    uses: [{ category: 'equip', label: '需另購感測片與 LED' }, { category: 'learn', label: '要學基本接線' }, { category: 'exp', label: '有前組交接卡' }],
    gap: { status: 'no', label: '不符', text: '現有按鈕用不到，需約 NT$600 材料' },
    meter: { time: [85, '約 14 天'], cost: [60, '約 NT$600'], difficulty: [70, '進階'] } },
];

export type ApproachId = 'fast' | 'durable';
export type Approach = {
  id: ApproachId; badge: string; title: string; summary: string;
  knownCost: string; pendingQuote: string; timeNeeded: string; risk: string;
  boardNote: string; budgetChip: string;
};
export const approaches: Approach[] = [
  {
    id: 'fast', badge: '省錢・快速試作', title: '方案 A：先做出效果',
    summary: '借控制板與麵包板，先用紙板試作單區亮燈，效果穩定再買感測元件擴成多區。',
    knownCost: 'NT$490（壓電片＋珍珠板）', pendingQuote: '無待報價項目',
    timeNeeded: '約 8–10 天', risk: '控制板跨系借用需等器材室回覆',
    boardNote: '紙板／珍珠板', budgetChip: '預估 NT$490 / 上限 1,500',
  },
  {
    id: 'durable', badge: '耐操・重複展出', title: '方案 B：可重複使用的成品',
    summary: '採用椴木板與代加工裁切，搭配穩定外殼與多區走線，適合未來社團重複展示。',
    knownCost: 'NT$680（感測片＋LED＋木板）', pendingQuote: '代切加工（約 NT$250 起待報價）',
    timeNeeded: '約 12–14 天', risk: '機械系雷切訓練晚於展出，須改找校外代加工',
    boardNote: '木板代加工', budgetChip: '預估 NT$930+ / 上限 1,500',
  },
];

export const quickPrompts = [
  '期限縮成 3 天會怎樣？',
  '怎麼把預算壓到 500 元內？',
  '幫我寫信問老師觸發問題',
];

export type FlowNode = { id: string; title: string; note: string; res: ResourceCategory[]; goal?: boolean; done?: boolean };
export const flow: (FlowNode | FlowNode[])[] = [
  { id: 'goal', title: '互動展板', note: '專案目標', res: [], goal: true },
  { id: 'confirm', title: '確認互動方式', note: '已確認', res: ['people', 'exp'], done: true },
  [
    { id: 'sensor', title: '感測電路', note: '第 1 週', res: ['equip', 'learn', 'people'] },
    { id: 'code', title: '控制程式', note: '可同時進行', res: ['learn', 'people'] },
    { id: 'board', title: '展板製作', note: '可同時進行', res: ['equip', 'exp'] },
  ],
  { id: 'test', title: '整合測試', note: '第 2 週', res: ['people', 'exp'] },
  { id: 'show', title: '成果展示', note: '12/11', res: ['space', 'award'] },
];

export type Info = { eyebrow: string; title: string; lines: string[]; source?: string };
export type ActionIcon = 'mail' | 'pin' | 'form' | 'plus' | 'book' | 'reply' | 'eye' | 'file' | 'users' | 'bookmark';
export type Action = { label: string; primary?: boolean; icon?: ActionIcon } & (
  | { kind: 'draft'; draft: DraftId }
  | { kind: 'todo'; todo: string }
  | { kind: 'toast'; message: string }
  | { kind: 'info'; info: Info }
  | { kind: 'handoff'; project: string }
  | { kind: 'publish' }
);
export type Status = 'ok' | 'wait' | 'no' | 'pending';
export type ResItem = { id: string; title: string; status?: [Status, string]; meta: string; actions: Action[]; ident?: boolean };
export type ResGroup = { key: ResourceCategory; name: string; countLabel: string; items: ResItem[]; more: ResItem[] };

export const teacherMail = {
  subject: '請教互動展板單次敲擊出現多次觸發的問題',
  default: `老師您好，我們是中大的學生小組，正在做一塊供社團成果展試玩的互動展板。目前已做出一個會亮的敲擊區，接到展板後偶爾會在敲一次時記成兩三次。我們預計在〔12/6〕前完成第一輪測試。

想請教您，若要區分是感測訊號本身反覆變動，還是程式把同一次敲擊算成多次，您建議我們先觀察哪項資料？如果方便，我們可以附上接線圖和實測紀錄。

謝謝老師。
〔林小安／資管二〕`,
  formal: `陳老師您好：

冒昧來信打擾。我們是國立中央大學資管系的學生小組，目前正製作一塊預計於社團成果展展出的敲擊式互動展板。現階段已完成單一敲擊區的亮燈測試，然而安裝於展板後，偶有單次敲擊被記錄為兩至三次的情形。

我們預計於〔12/6〕前完成第一輪測試。懇請老師指點：若欲判斷問題源自感測訊號的反覆變動，抑或程式將同一次敲擊重複計算，應優先觀察哪一項資料？如蒙同意，我們可另附接線圖與實測紀錄供您參考。

敬祝 教安
〔林小安／資管系二年級〕敬上`,
  short: `老師您好，我們在做社團成果展的敲擊互動展板，敲一次偶爾會被記成兩三次。想請教：要分辨是感測訊號抖動還是程式重複計算，建議先觀察哪項資料？可附接線圖與實測紀錄。謝謝老師！
〔林小安／資管二〕`,
};

export const textDrafts: Record<'club' | 'audit' | 'quote', { subject: string; body: string }> = {
  club: { subject: '想請教 LED 互動牆的多區觸發經驗', body: '電子研究社您好，我們是資管系的學生小組，正在做社團成果展的敲擊互動展板。看到貴社做過 LED 互動牆，想請教多區同時敲擊時如何避免誤觸發？若方便，希望能約 30 分鐘請教，時間配合貴社。謝謝！\n〔林小安／資管二〕' },
  audit: { subject: '詢問「LED 控制」社課能否旁聽', body: '您好，我是資管系二年級的林小安，正在做一塊敲擊亮燈的展板。想請問 12/3（三）19:00 的「LED 控制」社課是否開放非社員旁聽？若需要先報名或繳費，也請告訴我流程。謝謝！' },
  quote: { subject: '詢問壓電感測片報價與取貨時間', body: '老闆您好，想詢問壓電感測片（直徑 27mm）×6 片是否有現貨？型錄價為 NT$35／片，請問含稅總價為何，最快哪一天可以到店自取？謝謝！\n〔林小安〕' },
};

export const sentInquiry = '一般學生小組可否在 12/4 前借用控制板和麵包板各 1 組？是否須受訓、可否攜出、需要多少費用或押金？';
export const sampleReply = '同學你好，控制板和麵包板跨系可借，週五（12/4）下午可取件，需押學生證，免費，不可攜出校外。';

export const identities = {
  group: { status: ['wait', '申請身分待確認'] as [Status, string], next: '下一步：先詢問課外組一般小組能否申請，或找合資格社團共同主辦。', org: '〔待確認：合作社團名稱〕' },
  club: { status: ['ok', '可走正式流程'] as [Status, string], next: '下一步：由登記社團向課外組提出場地申請；指定日期的檔期與費用仍需查詢。', org: '電子研究社' },
};
export type Identity = keyof typeof identities;

const venueSource = '中大課外組 FAQ · 社團活動與場地申請指引（示例連結）';

export const resourceGroups: ResGroup[] = [
  { key: 'people', name: '人才與合作', countLabel: '5 筆資源', items: [
    { id: 'teacher', title: '陳〇〇 老師', status: ['ok', '有公開信箱'], meta: '電機系・嵌入式感測｜曾開「感測器實務」', actions: [
      { label: '寫詢問信', icon: 'mail', kind: 'draft', draft: 'mail', primary: true },
      { label: '看專長', icon: 'eye', kind: 'info', info: { eyebrow: 'TEACHER / PUBLIC PROFILE', title: '陳〇〇 老師｜公開專長', lines: ['研究領域：嵌入式系統、感測訊號處理', '近年課程：感測器實務（大三選修）、微處理機實驗', '可請教的具體問題：感測訊號去抖動、多通道干擾', '公開師資名冊只代表有查到專長與聯絡線索，能否接洽由老師回覆。'], source: '電機系師資介紹頁（示例）' } },
    ] },
    { id: 'club', title: '電子研究社', status: ['wait', '合作意願待確認'], meta: '做過 LED 互動牆｜粉專公開聯絡', actions: [{ label: '寫社團詢問', icon: 'mail', kind: 'draft', draft: 'club' }] },
    { id: 'peer', title: '找同學・短時協助', meta: '「陪我們檢查接線，週三約 30 分鐘」', actions: [
      { label: '刊登到布告欄', icon: 'pin', kind: 'publish' },
      { label: '看推薦人選 (3)', icon: 'users', kind: 'info', info: { eyebrow: 'MATCHING / 3 CANDIDATES', title: '推薦人選｜短時接線協助', lines: ['王〇〇（電機三）・曾做 LED 矩陣・週三晚上有空', '張〇〇（物理二）・Arduino 社課助教・週三下午有空', '吳〇〇（資工三）・做過感測器專題・可線上協助', '雙方接受後才交換聯絡方式；可隨時撤回邀請。'] } },
    ] },
  ], more: [
    { id: 'wang', title: '王〇〇 同學（電機三）', status: ['ok', '開放合作'], meta: '自填：LED 矩陣、焊接｜週三晚上 2 小時', actions: [{ label: '邀請協助', icon: 'users', kind: 'toast', message: '已送出邀請，對方接受後會交換聯絡方式', primary: true }] },
    { id: 'lab', title: '互動設計實驗室', status: ['wait', '是否開放外部諮詢'], meta: '資工系・研究互動裝置', actions: [{ label: '寫詢問信', icon: 'mail', kind: 'toast', message: '已用教師詢問草稿為範本，改寫給實驗室窗口（Demo）' }] },
  ] },
  { key: 'learn', name: '學習與指導', countLabel: '8 筆・依組裝日 12/5 排序', items: [
    { id: 'tutorial', title: '讀感測器＋點亮 LED 入門', status: ['ok', '交件前用得上'], meta: '自學教材・約 2 小時・今天就能開始', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '讀感測器＋點亮 LED 入門（約 2 小時）', primary: true }] },
    { id: 'clubclass', title: '電研社社課「LED 控制」', status: ['wait', '可能限社員'], meta: '12/3（三）19:00・工程一館', actions: [{ label: '問能否旁聽', icon: 'mail', kind: 'draft', draft: 'audit' }] },
    { id: 'course', title: '微處理機實驗（正式課程）', status: ['no', '交件後再深入'], meta: '下學期開課・先修：計算機概論', actions: [{ label: '收藏', icon: 'bookmark', kind: 'toast', message: '已收藏，交件後會提醒你加選時間' }] },
  ], more: [
    { id: 'video', title: '壓電感測去抖動 15 分鐘影片', status: ['ok', '交件前用得上'], meta: '自學影片・約 15 分鐘', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '看壓電感測去抖動影片（15 分鐘）', primary: true }] },
    { id: 'workshop', title: '創客基地「焊接入門」工作坊', status: ['wait', '名額未知'], meta: '12/4（四）14:00・需事先報名', actions: [{ label: '看報名方式', icon: 'eye', kind: 'toast', message: '已開啟報名說明（Demo）' }] },
  ] },
  { key: 'equip', name: '設備與材料', countLabel: '6 筆資源', items: [
    { id: 'board', title: '控制板＋麵包板', status: ['pending', '等待回覆'], meta: '系學會器材室｜11/27 已寄出詢問・跨系可否借用待確認', actions: [
      { label: '看已寄出', icon: 'eye', kind: 'draft', draft: 'sent' },
      { label: '貼上回覆，重新規劃', icon: 'reply', kind: 'draft', draft: 'reply', primary: true },
    ] },
    { id: 'piezo', title: '壓電感測片 ×6', status: ['wait', '有貨待確認'], meta: '校外電子材料行｜型錄價 NT$35／片・可自取', actions: [{ label: '詢價草稿', icon: 'mail', kind: 'draft', draft: 'quote' }] },
    { id: 'laser', title: '雷射切割｜機械系工坊', status: ['no', '條件不符'], meta: '需入場訓練（12/15，晚於展出）', actions: [{ label: '改看代加工', icon: 'eye', kind: 'info', info: { eyebrow: 'ALTERNATIVE / OUTSOURCE', title: '代加工與替代材料', lines: ['校外壓克力行代切：NT$250 起・約 3 個工作天・待報價', '改用 5mm 珍珠板：可徒手裁切・NT$80／張・當天可買', '若木板是交付條件，保留「工坊訓練晚於展出」這個阻礙。'] } }] },
  ], more: [
    { id: 'led', title: 'LED 燈條 1m', status: ['ok', '前組剩料可領'], meta: '雙人反應挑戰組留下・領取期限 12/20', actions: [{ label: '申請領取', icon: 'plus', kind: 'toast', message: '已送出領取申請，原團隊同意後通知你' }] },
    { id: 'buy', title: '自購控制板套組', status: ['ok', '有現貨'], meta: '網路書店・約 NT$390・2 天到貨', actions: [{ label: '列為備案', icon: 'plus', kind: 'todo', todo: '備案：自購控制板＋麵包板（約 NT$390）' }] },
  ] },
  { key: 'space', name: '空間場地', countLabel: '4 筆資源', items: [
    { id: 'hall', title: '游藝館展覽室', meta: '課外活動組｜登記社團優先，其次校內單位', ident: true, actions: [
      { label: '幫我填借用單', icon: 'form', kind: 'draft', draft: 'form', primary: true },
      { label: '官方原文', icon: 'file', kind: 'info', info: { eyebrow: 'OFFICIAL SOURCE', title: '游藝館展覽室｜借用規則摘要', lines: ['管理單位：課外活動組', '申請順序：課外組輔導之登記學生社團優先，其次為校內單位。', '一般學生小組需先確認可用的申請身分，或由合資格社團主辦。', '指定日期的檔期、費用、用途與核准狀態仍須查詢。'], source: venueSource } },
    ] },
    { id: 'room', title: '志道樓二樓多功能教室', status: ['wait', '檔期待查'], meta: '適合整合測試・桌面試玩', actions: [{ label: '查檔期方式', icon: 'eye', kind: 'info', info: { eyebrow: 'HOW TO CHECK', title: '志道樓多功能教室｜查檔期', lines: ['線上場地系統查詢可借時段（需校園帳號）', '一般小組可借用時段：平日 18:00 前', '測試若需插座，請在申請單備註用電需求。'], source: venueSource } }] },
  ], more: [
    { id: 'activity', title: '志道樓一樓大活動室', status: ['wait', '需社團主辦'], meta: '容量約 80 人・適合正式展出', actions: [{ label: '查檔期方式', icon: 'eye', kind: 'toast', message: '已開啟場地系統說明（Demo）' }] },
    { id: 'maker', title: '創客基地共用桌', status: ['ok', '一般學生可用'], meta: '開放時段免預約・可焊接', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '到創客基地共用桌做單區測試' }] },
  ] },
  { key: 'award', name: '競賽與補助', countLabel: '3 筆資源', items: [
    { id: 'contest', title: '校內創意實作競賽', status: ['ok', '一般小組可報'], meta: '報名截止 12/10・成果可直接當參賽作品', actions: [{ label: '看報名條件', icon: 'eye', kind: 'info', primary: true, info: { eyebrow: 'COMPETITION', title: '校內創意實作競賽｜報名條件', lines: ['對象：本校在學學生，2–5 人一組，一般小組可報名', '報名截止：12/10（四）23:59', '繳交：作品說明 2 頁、展示影片 1 分鐘', '成果展當天可同時作為現場評審。'] } }] },
    { id: 'grant', title: '學生自主學習補助', status: ['wait', '需指導老師'], meta: '上限 NT$3,000・可補材料費', actions: [{ label: '整理申請重點', icon: 'file', kind: 'info', info: { eyebrow: 'GRANT / CHECKLIST', title: '自主學習補助｜申請重點', lines: ['需有一位校內指導老師簽名（可詢問陳〇〇老師）', '材料費需檢附發票，上限 NT$3,000', '計畫書需列出學習目標與時程', '核定約需 2 週，可能晚於本次展出。'] } }] },
  ], more: [
    { id: 'startup', title: '創業工作坊入門輔導', status: ['no', '階段不符'], meta: '需已有原型與使用者測試', actions: [{ label: '收藏', icon: 'bookmark', kind: 'toast', message: '已收藏，原型完成後提醒你' }] },
  ] },
  { key: 'exp', name: '作品與經驗', countLabel: '4 筆・來自前組交接卡', items: [
    { id: 'handoff', title: '「先測一區，再擴到多區」', meta: '2026 春・光影社 LED 敲擊互動牆｜附接線圖、測試紀錄', actions: [
      { label: '加入我的待辦', icon: 'plus', kind: 'todo', todo: '整合測試前先測一區，再擴到多區', primary: true },
      { label: '看交接卡', icon: 'book', kind: 'handoff', project: '08' },
    ] },
    { id: 'leftover', title: '剩料：LED 燈條 ×2', status: ['ok', '經同意可領'], meta: '雙人反應挑戰組留下・領取期限 12/20', actions: [{ label: '申請領取', icon: 'plus', kind: 'toast', message: '已送出領取申請，原團隊同意後通知你' }] },
  ], more: [
    { id: 'reaction', title: '「先用鍵盤跑通判定」', meta: '2026 春・電機系 雙人反應挑戰機', actions: [{ label: '看交接卡', icon: 'book', kind: 'handoff', project: '05' }] },
    { id: 'lantern', title: '「戶外先問電源」', meta: '2025 秋・光影社 中大夜市互動燈籠', actions: [{ label: '看交接卡', icon: 'book', kind: 'handoff', project: '06' }] },
  ] },
];

export const borrowRules: Info = {
  eyebrow: 'EQUIPMENT / BORROWING RULES', title: '系學會器材室｜借用規則',
  lines: ['借用身分：本系學生優先，跨系學生需經器材股長同意', '借期：最長 7 天，可續借一次', '押金：學生證或 NT$500', '不可攜出校外；損壞需照價賠償', '查核日期 2026/11/20，實際規則以器材室公告為準。'],
  source: '系學會器材室公告（示例）',
};
