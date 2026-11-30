import { aiChallenge, clubInfo, courseItem, fromSource, ideaGrant, teacherItem } from '../ncu';
import type { Scenario } from './types';

// Demo script 2: two Hakka-studies juniors with no coding background, one month before the
// Microsoft x NCU AI challenge final. Emphasises two-sided teammate matching.
// Teachers, courses, clubs, the challenge dates and the grant are real (../ncu); students and replies are demo data.
const challengeRules = aiChallenge;

export const hakka: Scenario = {
  id: 'hakka',
  title: '客語導讀系統',
  deadlineChip: '期限 1 個月（12/30 決賽・12/4 報名）',
  budgetCap: '不需經費',
  sceneChip: 'AI 創新應用挑戰賽',
  team: '客家系三年級 ×2',
  defaults: { deadline: '一個月', budget: '不需經費' },
  intro: '我把「{deadline}、{budget} 的{title}」拆成 6 個任務。競賽辦法寫的報名截止是 12/4 23:59，決賽是 12/30；你們缺的是程式能力，所以「找技術隊友」要趕在報名前。下面是招募、推薦人選和 6 格資源。',
  firstQuestion: 'role',
  afterMustQuestion: 'role',
  questions: [
    { id: 'role', text: '先確認一件會影響招募條件的事：\n**你們希望隊友負責哪一塊？**', options: [
      { label: '程式與 AI 串接', reply: '好，招募角色設為「程式與 AI 串接」，推薦人選依 Python、API 經驗排序。陳柏宇（資工二）最符合。', nodeNotes: { team: '程式＋AI ✎' }, next: 'scope' },
      { label: '介面設計', reply: '好，招募角色設為「介面設計」，推薦人選改以 Figma 與 App 經驗排序；程式部分改用無程式碼工具。', nodeNotes: { team: '介面設計 ✎' }, next: 'scope' },
      { label: '兩個都需要', reply: '我會分兩個角色各招 1 人：程式與 AI 串接、介面設計。團隊上限 5 人，名額足夠。', nodeNotes: { team: '招 2 人 ✎' }, next: 'scope' },
    ] },
    { id: 'scope', text: '**提案時要有能實際操作的原型，還是可點擊的畫面就好？**', options: [
      { label: '要能實際操作', reply: '了解。原型要能逐句朗讀並由 AI 解釋詞彙，需要隊友第 2 週加入；我把「導讀原型」排在第 2–3 週。', nodeNotes: { proto: '可操作原型 ✎' } },
      { label: '可點擊畫面就好', reply: '好，原型改成可點擊畫面，你們可以先用無程式碼工具做，隊友加入後再補 AI 功能。', nodeNotes: { proto: '可點擊畫面 ✎' } },
      { label: '還不確定', reply: '先以可點擊畫面為底線，隊友確定加入後再升級成可操作原型。', nodeNotes: { proto: '先做可點擊 ✎' } },
    ] },
    { id: 'crunch', text: '', options: [
      { label: '套用這個調整', reply: '', crunch: true },
      { label: '先不要', reply: '好的，維持 12/30 提案的原計畫。' },
    ] },
  ],
  chat: [
    { pattern: /隊友|找人|合作|同學|招募/, effect: 'matching', reply: '我幫你捲到「找隊友」。符合「二年級以上、每週 5 小時」的有 2 位推薦人選，另有 1 份收到的申請；李〇〇是一年級、蔡〇〇每週只有 2 小時，程式已標為不符。' },
    { pattern: /兩週|2\s*週|縮短|期限/, question: 'crunch', reply: '如果只剩兩週：原型改做可點擊畫面、使用者測試縮成 3 位；若技術隊友來不及加入，改用無程式碼工具自己完成。\n（Demo 回覆）' },
    { pattern: /預算|費用|錢/, effect: 'fast', reply: '這個專案可以 **NT$0** 完成：AI 服務用 Azure for Students 免費額度，原型用校園授權清單內的工具，錄音先用手機，再問客家學院有沒有可借的錄音空間。' },
    { pattern: /信|老師|請教/, effect: 'mail', reply: '我幫你打開了「人才與合作」格裡寫給陳秀琪老師（客家系，iTeacher 專長：客語、客語復振）的詢問信，請教客語拼音與語料來源。' },
  ],
  quickPrompts: ['幫我找符合條件的隊友', '只剩兩週要怎麼調整？', '幫我寫信問客語老師'],
  crunch: {
    toggle: '模擬只剩 2 週', chip: '期限 2 週（急件重排）',
    nodeNotes: { proto: '改可點擊畫面 ✎', test: '3 位使用者 ✎' },
    aiOn: '已切換為 **2 週急件重排**：原型改做可點擊畫面、使用者測試縮成 3 位；若技術隊友來不及加入，改用無程式碼工具自己完成。',
    aiOff: '已還原為 **12/30 提案** 的原定時程。',
  },
  approaches: [
    {
      id: 'fast', badge: '不寫程式・自己就能做', title: '方案 A：無程式碼原型',
      summary: '用校園授權的無程式碼工具做導讀畫面與 AI 對話，你們專心整理客語內容；隊友加入後再強化。',
      knownCost: 'NT$0（校園授權＋學生免費額度）', pendingQuote: '無待報價項目',
      timeNeeded: '約 2 週', risk: '客語朗讀品質需實測，可能要改用自己錄音',
      nodeId: 'proto', boardNote: '無程式碼工具', estimate: 'NT$0',
    },
    {
      id: 'durable', badge: '找隊友・功能完整', title: '方案 B：隊友寫網頁＋AI 服務',
      summary: '由技術隊友做網頁並串接 AI 服務，支援逐句朗讀、詞彙解釋與拼音；你們負責內容與使用者測試。',
      knownCost: 'NT$0（Azure 學生額度）', pendingQuote: '超出免費額度的語音用量（依用量計費）',
      timeNeeded: '約 3 週', risk: '取決於隊友第 1 週能否加入',
      nodeId: 'proto', boardNote: '網頁＋AI 服務', estimate: 'NT$0–600',
    },
  ],
  flow: [
    { id: 'goal', title: '客語導讀系統', note: '專案目標', res: [], goal: true },
    { id: 'confirm', title: '確認使用者與情境', note: '已確認', res: ['people', 'exp'], done: true },
    [
      { id: 'team', title: '找技術隊友', note: '第 1 週', res: ['people'] },
      { id: 'content', title: '客語內容整理', note: '第 1 週・你們', res: ['people', 'learn', 'exp'] },
      { id: 'tool', title: 'AI 工具選型', note: '第 1–2 週', res: ['learn', 'equip'] },
    ],
    { id: 'proto', title: '導讀原型', note: '第 2–3 週', res: ['equip', 'people', 'space'] },
    { id: 'test', title: '使用者測試', note: '第 3 週', res: ['people', 'space'] },
    { id: 'pitch', title: '提案簡報', note: '12/30', res: ['award', 'exp'] },
  ],
  today: {
    key: 'people', title: '刊登招募並邀請符合條件的同學（12/4 報名前）', note: '競賽報名 12/4 23:59 截止；先找到技術隊友一起報名，原型才排得進 12/30 決賽前',
    actions: [
      { kind: 'info', label: '看競賽規定', info: challengeRules },
      { kind: 'matching', label: '去找隊友' },
      { kind: 'todo', label: '替代：先自己做無程式碼原型', id: 'hk-alt', text: '備案：先用無程式碼工具做可點擊的導讀原型', source: '學習與指導' },
    ],
  },
  reply: {
    groupKey: 'space', itemId: 'studio', sentLabel: '11/27 已寄出・客家學院',
    sent: '請問 12 月中旬可否借用客家學院錄音間 2 小時，錄製 10 篇客語短文朗讀？是否需要老師簽名？',
    sample: '同學好，錄音間 12/8（二）14:00–16:00 可借，需指導老師簽名，可另借錄音筆 2 支，免費。',
    status: ['ok', '12/8 可借'], meta: '客家學院｜範例回覆（模擬）：12/8（二）14:00–16:00・需老師簽名・可借錄音筆',
    ai: '我從回覆擷取到：**12/8（二）14:00–16:00 可借、需指導老師簽名、可借錄音筆 2 支**。\n已把錄音排進第 2 週，並在待辦加入「請指導老師簽借用單」。',
    pendingFlag: '1 件等回覆',
  },
  teacherMail: {
    subject: '請教客語導讀系統的拼音標註與語料來源',
    default: `陳老師您好，我們是客家系三年級的學生，要報名 Microsoft x NCU AI 創新應用主題挑戰賽，想做一套讓初學者讀懂客語短文的導讀系統。

想請教老師：短文的客語拼音應該以哪一種腔調與拼音方案為準？另外，有沒有可以合法使用的客語語料或例句來源？如果方便，我們可以附上目前整理的 10 篇短文。

謝謝老師。
〔客家系三年級・林小安〕`,
    formal: `陳老師您好：

冒昧來信打擾。我們是客家語文暨社會科學學系三年級學生，預計參加 Microsoft x NCU AI 創新應用主題挑戰賽，主題為協助初學者理解客語短文的導讀系統。

懇請老師指點兩項問題：其一，短文之客語拼音宜以何種腔調及拼音方案為準；其二，是否有可合法使用之客語語料或例句來源。如蒙同意，我們可另附目前整理之 10 篇短文供您參考。

敬祝 教安
〔客家系三年級・林小安〕敬上`,
    short: `老師您好，我們要參加 AI 創新應用挑戰賽，做客語導讀系統。想請教：拼音該以哪個腔調與方案為準？有哪些可合法使用的客語語料？謝謝老師！
〔客家系三年級・林小安〕`,
  },
  textDrafts: {
    club: { subject: '請教客語語音辨識與合成的可行性', body: '王老師您好，我們是客家系三年級學生，正在準備 Microsoft × NCU AI 創新應用主題挑戰賽，題目是客語導讀系統。看到老師的 iTeacher 專長有語音辨識，想請問是否方便給我們 30 分鐘，請教用現有服務處理客語朗讀與辨識的可行性、大約需要多少錄音資料？時間配合老師。謝謝！\n〔林小安〕' },
  },
  notifications: [
    { id: 'hk1', category: 'people', title: 'AI 找到 2 位符合條件的同學', meta: '客語導讀系統・剛剛', page: 'workbench', target: { key: 'matching' } },
    { id: 'hk2', category: 'people', title: '吳〇〇（中文系三年級）申請加入「客語導讀系統」', meta: '1 小時前', page: 'workbench', target: { key: 'matching' } },
    { id: 'hk3', category: 'space', title: '客家學院回覆了錄音間借用詢問', meta: '昨天', page: 'workbench', target: { key: 'space', draft: 'reply' } },
    { id: 'hk4', category: 'award', title: 'AI 創新應用挑戰賽 12/4 23:59 報名截止', meta: '剩 4 天・決賽 12/30・今天', page: 'workbench', target: { key: 'award' } },
  ],
  matching: {
    roles: ['程式與 AI 串接（必要）', '介面設計（加分）'],
    conditions: { minYear: 2, minHours: 5, until: '12/30 提案前', mode: '正式組隊' },
    teamLabel: '客家系三年級 ×2',
    pitch: '你好！我們是兩位客家系三年級學生，要報名 Microsoft x NCU AI 創新應用主題挑戰賽，想做一套更好的客語導讀系統。我們負責客語內容與使用者訪談，想找會寫程式、能串接 AI 服務的夥伴，每週約 5 小時，到 12/30 提案前。你的技能很符合，想邀請你一起參加！',
    candidates: [
      { id: 'hk-chen', name: '陳柏宇', dept: '資訊工程學系', year: 2, skills: ['Python', 'FastAPI', 'Azure AI 服務', 'React'], hours: 6, hoursLabel: '每週 6 小時', reason: 'Python 與語音 API 經驗對上「程式與 AI 串接」；自填興趣有「語言科技」', email: 'partner.ncu.student@example.com', account: 'partner' },
      { id: 'hk-huang', name: '黃〇〇', dept: '資訊管理學系', year: 3, skills: ['UI/UX', 'Figma', '前端'], hours: 5, hoursLabel: '每週 5 小時', reason: '做過兩個 App 介面，可補上「介面設計」', email: 'huang.demo@example.com' },
      { id: 'hk-lee', name: '李〇〇', dept: '資訊工程學系', year: 1, skills: ['Python', '機器學習'], hours: 8, hoursLabel: '每週 8 小時', reason: '技能符合，但年級未達「二年級以上」', email: 'lee.demo@example.com' },
      { id: 'hk-tsai', name: '蔡〇〇', dept: '數學系', year: 3, skills: ['Python', '資料分析'], hours: 2, hoursLabel: '每週 2 小時', reason: '會 Python，但可投入時間少於每週 5 小時', email: 'tsai.demo@example.com' },
    ],
    applications: [
      { id: 'hk-app-wu', name: '吳〇〇', dept: '中國文學系', year: 3, skills: ['Python 入門', '文案企劃'], hours: 5, hoursLabel: '每週 5 小時', email: 'wu.demo@example.com', message: '我修過 Python 入門，也很喜歡客家文化，想負責對話內容設計與提案簡報。' },
    ],
  },
  boardPost: {
    team: '客家系三年級 ×2',
    summary: '要報名 Microsoft x NCU AI 創新應用主題挑戰賽（12/4 報名、12/30 決賽），做客語導讀系統；找會寫程式、能串接 AI 服務的同學。',
    tags: [{ category: 'people', label: '程式與 AI 串接' }, { category: 'learn', label: '介面設計' }],
    date: '12/30', members: 2, targetMembers: 3, collaboration: 'team', commitment: '正式組隊，每週約 5 小時，至 12/30 提案',
    conditions: ['二年級以上', '每週約 5 小時', '12/30 提案前'],
    goal: '讓客語初學者讀懂短文、聽到正確發音，並由 AI 解釋詞彙與文化背景。', outcome: '可展示的導讀原型、提案簡報與 3 分鐘示範影片。',
    progress: '已確認使用者與 10 篇短文，正在找技術隊友並選 AI 工具。',
    steps: [{ title: '確認使用者與情境', done: true }, { title: '找技術隊友、整理客語內容', done: false }, { title: 'AI 工具選型與導讀原型', done: false }, { title: '使用者測試', done: false }, { title: '12/30 提案簡報', done: false }],
    existingResources: ['客語專業與母語者人脈', '10 篇已整理的客語短文', '使用者訪談對象 5 位'],
    helpNeeded: '負責導讀原型的程式與 AI 服務串接，和我們一起完成 12/30 的提案示範。',
    resourceCounts: { people: 5, learn: 5, equip: 4, space: 3, award: 3, exp: 2 },
  },
  seedTodos: [
    { id: 'seed-recruit', text: '刊登招募：程式與 AI 串接隊友（二年級以上）', source: '今天先做' },
    { id: 'seed-nocode', text: '讀無程式碼 AI 對話工具入門（約 3 小時）', source: '學習與指導' },
  ],
  resourceGroups: [
    { key: 'people', name: '人才與合作', countLabel: '5 筆・iTeacher 教師與社群（找隊友見上方）', items: [
      teacherItem('liu', '陳秀琪', '腔調選擇、客語記音與拼音標註、可合法使用的語料', [{ label: '寫詢問信', icon: 'mail', kind: 'draft', draft: 'mail', primary: true }]),
      teacherItem('ailab', '王家慶', '客語語音辨識與合成的可行性、需要多少錄音資料', [{ label: '寫諮詢信', icon: 'mail', kind: 'draft', draft: 'club', primary: true }]),
      { id: 'gdg', title: 'Google Developer Groups on Campus NCU', status: ['wait', '可請教技術・待聯繫'], meta: '課外組 115 名冊・全校性技術社群｜找會寫程式的同學', actions: [
        { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('gdg') },
        { label: '加入待辦', icon: 'plus', kind: 'todo', todo: '到 GDG on Campus NCU 活動頁找技術同學', primary: true },
      ] },
      { id: 'recruit', title: '找技術隊友（正式組隊）', meta: '「二年級以上・每週 5 小時・12/30 前」', actions: [{ label: '前往找隊友', icon: 'users', kind: 'matching', primary: true }] },
    ], more: [
      teacherItem('tsai', '蔡宗翰', '客語文本斷詞、詞彙解釋與 NLP 處理流程'),
      { id: 'hakkaclub', title: '客家系學會', status: ['wait', '合作意願待確認'], meta: '課外組 115 名冊・系學會｜可協助找客語母語者參加使用者測試', actions: [
        { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('hakka') },
        { label: '加入待辦', icon: 'plus', kind: 'todo', todo: '詢問客家系學會能否協助找 5 位測試者' },
      ] },
    ] },
    { key: 'learn', name: '學習與指導', countLabel: '6 筆・依提案前用得上排序', items: [
      { id: 'nocode', title: '無程式碼 AI 對話工具入門', status: ['ok', '第 1 週用得上'], meta: '自學教材・約 3 小時・不寫程式也能做對話原型', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '讀無程式碼 AI 對話工具入門（約 3 小時）', primary: true }] },
      { id: 'speech', title: '語音服務能否處理客語（實測）', status: ['wait', '支援程度待確認'], meta: '先用 10 句短文測朗讀與辨識品質', actions: [{ label: '看實測方法', icon: 'eye', kind: 'info', info: { eyebrow: 'FEASIBILITY CHECK', title: '客語語音｜實測方法', lines: ['挑 10 句涵蓋不同聲調的短句', '分別測：文字轉語音是否可用、語音辨識正確率', '若品質不足，改用自己錄音＋AI 只負責文字解釋', '各服務對客語的支援程度請以官方文件與實測為準。'] } }] },
      { id: 'hakkanews', title: '客語新聞播報與主持實務（ideaNCU 115-1 社群）', status: ['wait', '可詢問能否交流'], meta: '115-1 核定 NT$6,000 的學生社群・錄音與播報經驗可參考', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: ideaGrant }] },
    ], more: [
      { id: 'dict', title: '教育部臺灣客家語常用詞辭典（公開資料）', status: ['wait', '授權條款待確認'], meta: '可查詞彙、拼音與例句', actions: [{ label: '看使用注意', icon: 'eye', kind: 'info', info: { eyebrow: 'OPEN DATA', title: '客家語辭典｜使用注意', lines: ['可作為詞彙與拼音查核來源', '大量擷取或放進系統前，需確認授權條款', '引用時標註出處'] } }] },
      courseItem('python', 'GS4719', 'A', ['wait', '決賽後再補'], '想自己補程式：通識「程式設計-Python」，週一晚上'),
      courseItem('ai-course', 'CE7024', '*', ['no', '提案前來不及'], '隊友若想深入客語文本處理，可參考的自然語言處理課'),
    ] },
    { key: 'equip', name: '設備與材料', countLabel: '4 筆・軟體授權與數位資源', items: [
      { id: 'azure', title: 'Azure for Students 免費額度', status: ['ok', '學生信箱可申請'], meta: '微軟學生方案・含 AI 服務試用額度（以官方頁為準）', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '用學生信箱申請 Azure for Students', primary: true }] },
      { id: 'm365', title: '中大校園授權軟體', status: ['wait', '授權清單需登入確認'], meta: '計中授權入口（S21）・簡報、表單等工具以清單為準', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S21', { eyebrow: 'SOFTWARE / S21', title: '校園授權軟體', lines: ['公開頁只有授權入口，登入後才看得到實際軟體清單。', '使用者測試問卷、簡報可先用清單內的工具。'] }) }] },
      { id: 'recorder', title: '圖書館視聽設備', status: ['wait', '規章較早・向館方確認'], meta: '圖書館視聽設備借用細則（S17）・可錄或聽示範音檔', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S17', { eyebrow: 'EQUIPMENT / S17', title: '圖書館視聽設備', lines: ['公開細則列使用資格、團體視聽、預約與限制。', '規章較早，現行實施狀態與可借項目請向圖書館確認。'] }) }] },
    ], more: [
      { id: 'mic', title: '手機錄音＋外接麥克風（自備）', status: ['ok', '今天就能做'], meta: '錄 10 篇短文的最低成本做法', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '用手機在安靜教室試錄 2 篇短文' }] },
    ] },
    { key: 'space', name: '空間場地', countLabel: '3 筆・錄音與測試空間', items: [
      { id: 'studio', title: '客家學院錄音空間', status: ['pending', '等待回覆'], meta: '客家學院｜11/27 已寄出借用詢問・有無錄音間以學院回覆為準', actions: [
        { label: '看已寄出', icon: 'eye', kind: 'draft', draft: 'sent' },
        { label: '貼上回覆，重新規劃', icon: 'reply', kind: 'draft', draft: 'reply', primary: true },
      ] },
      { id: 'libroom', title: '圖書館團體視聽小區', status: ['wait', '現行運作待確認'], meta: '3 人以上・可現場借用或線上預約｜適合使用者測試與排練', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S17', { eyebrow: 'SPACE / R10', title: '圖書館團體視聽小區', lines: ['公開細則列 3 人以上，可現場借用或線上預約。', '限視聽用途；現行運作與空位請向圖書館確認。'] }) }] },
    ], more: [
      { id: 'pitchroom', title: '決賽發表會場', status: ['ok', '主辦提供'], meta: '12/30 決賽由主辦安排・可詢問彩排', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '向主辦確認決賽會場與彩排時間' }] },
    ] },
    { key: 'award', name: '競賽與補助', countLabel: '3 筆資源', items: [
      { id: 'challenge', title: 'Microsoft × NCU｜AI 創新應用主題挑戰賽', status: ['wait', '12/4 前要報名'], meta: '報名 12/4（五）23:59 截止・決賽 12/30', actions: [{ label: '看競賽規定', icon: 'eye', kind: 'info', primary: true, info: challengeRules }] },
      { id: 'selflearn', title: 'ideaNCU 創意社群補助', status: ['wait', '115-2 學期初收件'], meta: '每案 NT$6,000 或 10,000・需指導老師｜適合決賽後延續', actions: [{ label: '看申請重點', icon: 'file', kind: 'info', info: ideaGrant }] },
    ], more: [
      { id: 'aiexhibit', title: '「AI時代，誰決定了我的性別？」展覽', status: ['ok', '展期至 2027/1/31'], meta: '中大校園活動（R03）・可參考 AI 議題的呈現方式', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S07', { eyebrow: 'EVENT / R03', title: 'AI時代，誰決定了我的性別？', lines: ['官方公告期間 2026/11/03～2027/01/31。', '到場方式依原公告確認。'] }) }] },
    ] },
    { key: 'exp', name: '作品與經驗', countLabel: '2 筆・來自前組交接卡', items: [
      { id: 'picturebook', title: '「先用 10 篇短文做原型，不要一開始就做整本書」', meta: '2025 客家系＋資工 客語繪本有聲導讀｜附語料表、使用者訪談', actions: [
        { label: '加入我的待辦', icon: 'plus', kind: 'todo', todo: '原型先用 10 篇短文，不做整本書', primary: true },
        { label: '看交接卡', icon: 'book', kind: 'handoff', project: '10' },
      ] },
      { id: 'corpus', title: '剩料：客語短文語料 30 篇（已標拼音）', status: ['ok', '經同意可用'], meta: '繪本有聲導讀組整理・使用時需標註出處', actions: [{ label: '列入待辦', icon: 'plus', kind: 'todo', todo: '向繪本有聲導讀組申請使用 30 篇語料' }] },
    ], more: [] },
  ],
};
