import { clubInfo, clubVenueRules, courseItem, fromSource, ideaGrant, sportsVenue, teacherItem } from '../ncu';
import type { Scenario } from './types';

// Demo script 1: a year-long table-tennis serving machine. Shows the widest range of campus resources,
// with learning resources ordered by the phase that needs them. Teachers, courses, the club, venues and the
// grant are real NCU records (../ncu); the advisor is real (iTeacher), only his reply text is a simulated sample; students are demo personas.
const selfLearnRules = ideaGrant;

export const pingpong: Scenario = {
  id: 'pingpong',
  title: '桌球發球機',
  deadlineChip: '期限 一年（2027/10 營隊）',
  budgetCap: '30,000',
  sceneChip: '桌球營隊',
  team: { group: '一般學生小組・2 人', club: '社團主辦・2 人' },
  defaults: { deadline: '一年', budget: 'NT$30,000' },
  intro: '我把「{deadline}、{budget} 的{title}」拆成 7 個階段，從補基礎開始。下面 6 格是校內外找到的資源，學習資源依「哪個階段會用到」排序。',
  firstQuestion: 'spin',
  afterMustQuestion: 'host',
  questions: [
    { id: 'spin', text: '先確認一件會影響機構與預算的事：\n**營隊需要「可調旋轉」，還是先能穩定發出同一種球就好？**', options: [
      { label: '一定要可調旋轉', reply: '了解。旋轉保留為交付條件，我把發球機構改成雙輪設計，建議改看「方案 B」，電路與控制的學習也往前排一個月。', nodeNotes: { mech: '雙輪可調旋轉 ✎' }, next: 'host' },
      { label: '先穩定發球', reply: '好，我把「單輪穩定發球」設為第一個里程碑，旋轉列為營隊前的加分項。路徑已更新 ✎', nodeNotes: { mech: '單輪先行 ✎' }, next: 'host' },
      { label: '還不確定', reply: '先以單輪為第一個里程碑，2027 年 4 月試打後再依回饋決定要不要升級雙輪。', nodeNotes: { mech: '單輪先行 ✎' }, next: 'host' },
    ] },
    { id: 'host', text: '**營隊由誰主辦？**這會改變體育室桌球室與課外組場地能不能借。', options: [
      { label: '一般學生小組', identity: 'group', reply: '已記錄。空間場地那格有兩條路：先用體育室「運動場地借用申請單」詢問一般小組能否借桌球室，或請社團主辦營隊。' },
      { label: '社團主辦', identity: 'club', reply: '已切換為「社團主辦」（例：機器人研究社協辦），桌球室借用單已幫你填好主辦單位。課外組場地也只開放社團、學生自治組織與校內單位申請。' },
      { label: '還沒安排', identity: 'group', reply: '已記錄。我在人才格標出了機器人研究社（課外組 115 名冊），可以先寄社團詢問信談合作。' },
    ] },
    { id: 'crunch', text: '', options: [
      { label: '套用這個調整', reply: '', crunch: true },
      { label: '先不要', reply: '好的，維持一年的原計畫。' },
    ] },
  ],
  chat: [
    { pattern: /三個月|3\s*個月|半年|縮短|期限/, question: 'crunch', reply: '如果期限縮成三個月：我會先做單輪發球機當交付成果，外殼沿用現成球匣，營隊改成 1 小時體驗攤位；完整營隊若仍必要，就列為阻礙。' },
    { pattern: /預算|省錢|花費|便宜/, effect: 'fast', reply: '若要把預算壓在 **NT$15,000 內**：採「方案 A：先做單輪原型」，鋁擠型與無刷馬達先領前組剩料（NT$0），零件問機械系 3D 列印實驗室能否使用（費用待查），自購馬達驅動與電源約 **NT$9,800**（概估）。115-2 的 ideaNCU 創意社群補助每案 NT$6,000–10,000，可再補材料費。' },
    { pattern: /學|課|基礎|教材/, reply: '學習資源已照用到的時間排好（課程來自 115-1 課程查詢系統）：\n**第 1 月**讀機構入門，問機器人研究社社課（焊接、機構設計、3D 列印）能否旁聽；**機構階段**對照機械系「機構學」ME2035；**控制階段**對照「自動控制 I」ME4061。本學期已過半，正式修課要等 115-2 公告。' },
    { pattern: /信|mail|老師|請教/i, effect: 'mail', reply: '我幫你打開了「人才與合作」格裡寫給張賢廷老師（機械系・機電整合）的詢問信，可以改成更正式或更短再複製。' },
  ],
  quickPrompts: ['期限縮成 3 個月會怎樣？', '怎麼把預算壓到 15,000 內？', '我要先學哪些課？'],
  crunch: {
    toggle: '若縮成 3 個月', chip: '期限 3 個月（急件重排）',
    nodeNotes: { mech: '改單輪 ✎', shell: '沿用現成球匣 ✎', camp: '改體驗攤位 ✎' },
    aiOn: '已切換為 **3 個月急件重排**：機構改做單輪發球、外殼沿用現成球匣，營隊改成 1 小時體驗攤位；若完整營隊仍是必要條件，空間格保留「營隊場地與時段未確認」阻礙。',
    aiOff: '已還原為 **一年計畫**，恢復雙階段機構與 2027/10 正式營隊。',
  },
  approaches: [
    {
      id: 'fast', badge: '先學會・分階段升級', title: '方案 A：先做單輪原型',
      summary: '先用單輪發球驗證轉速與落點，零件以 3D 列印為主；試打穩定後再升級雙輪旋轉。',
      knownCost: 'NT$12,800（馬達、驅動板、電源、3D 列印耗材）', pendingQuote: '無待報價項目',
      timeNeeded: '約 7–8 個月可試打', risk: '旋轉可調範圍有限，營隊前需再升級',
      nodeId: 'mech', boardNote: '單輪＋3D 列印', estimate: 'NT$12,800',
    },
    {
      id: 'durable', badge: '一次到位・可調旋轉', title: '方案 B：雙輪可調旋轉',
      summary: '直接做雙輪機構與鋁件骨架，可調上旋／下旋，營隊時能示範不同球路。',
      knownCost: 'NT$21,000（雙馬達、編碼器、鋁擠型、電源）', pendingQuote: '鋁件代加工（約 NT$3,500 起待報價）',
      timeNeeded: '約 9–10 個月可試打', risk: '機械系工廠需安全訓練與老師簽核，排程較長',
      nodeId: 'mech', boardNote: '雙輪＋鋁件代工', estimate: 'NT$24,500+',
    },
  ],
  flow: [
    { id: 'goal', title: '桌球發球機', note: '專案目標', res: [], goal: true },
    { id: 'confirm', title: '找指導老師與夥伴', note: '本週', res: ['people', 'award'] },
    { id: 'basics', title: '補基礎', note: '第 1–2 月', res: ['learn', 'people'] },
    [
      { id: 'mech', title: '發球機構', note: '第 3–5 月', res: ['equip', 'learn', 'exp'] },
      { id: 'circuit', title: '電路與馬達控制', note: '第 3–6 月', res: ['learn', 'people', 'equip'] },
      { id: 'shell', title: '外殼與球匣', note: '第 5–7 月', res: ['equip', 'space'] },
    ],
    { id: 'test', title: '整合與試打', note: '第 8–9 月', res: ['people', 'space'] },
    { id: 'camp', title: '桌球營隊', note: '2027/10', res: ['space', 'award', 'people'] },
  ],
  today: {
    key: 'people', title: '確認伊泰龍老師能否擔任指導老師（12/4 前）', note: '有指導老師，115-2 才能申請 ideaNCU 創意社群補助、使用系館實驗室',
    actions: [
      { kind: 'info', label: '看補助規定', info: selfLearnRules },
      { kind: 'reply', label: '貼上回覆', doneLabel: '看老師回覆' },
      { kind: 'todo', label: '替代：先問機器人研究社', id: 'pp-alt', text: '備案：先請機器人研究社學長姐看機構草圖', source: '人才與合作' },
    ],
  },
  reply: {
    groupKey: 'people', itemId: 'advisor', sentLabel: '11/27 已寄出・伊泰龍 老師（機械系）',
    sent: '伊老師您好，我們想在一年內做一台可以操作的桌球發球機，並在 2027 年 10 月辦桌球營隊。看到老師在 iTeacher 的專長有平行機構，也開設機構學與機器人學。我們對機構、電路和控制都還不熟，想請問老師是否願意擔任 ideaNCU 創意社群的指導老師？若方便，希望每月約 30 分鐘討論進度。',
    sample: '同學好，我可以擔任指導老師。週四（12/3）15:00 到工程二館研究室談 20 分鐘，建議先看兩輪式發球機構，並帶一份預算表來。下學期 ideaNCU 創意社群申請書我可以簽名。',
    status: ['ok', '願意指導'], meta: '機械系｜12/3（四）15:00 工程二館・可簽 ideaNCU 申請',
    ai: '我從回覆擷取到：**伊老師願意指導、12/3（四）15:00 工程二館面談、可簽 ideaNCU 創意社群申請**。\n已把「伊泰龍 老師」改為願意指導，今天的第一步換成「12/3 帶預算表找老師」，補助申請排進 115-2 學期初。',
    pendingFlag: '1 件等回覆',
    today: { title: '12/3（四）15:00 帶預算表到工程二館找伊老師', note: '面談後就能準備 115-2 ideaNCU 申請；先看兩輪式發球機構再去' },
  },
  identities: {
    group: { label: '一般學生小組', status: ['wait', '申請身分待確認'], next: '下一步：用體育室「運動場地借用申請單」詢問一般學生小組能否借桌球室，或請社團主辦營隊。', org: '〔待確認：合作社團〕' },
    club: { label: '社團主辦', status: ['ok', '可走正式流程'], next: '下一步：由社團向體育室提出營隊場地申請；桌球室也排體育課，學期中與寒暑假檔期要分開查。', org: '機器人研究社' },
  },
  form: { venue: '體育館桌球室', name: '桌球發球機體驗營', date: '2027/10/16（六）09:00–16:00', people: '約 30 人', setup: '桌球桌 4 張、延長線 2 組、發球機 1 台', fileName: '桌球室借用申請草稿.txt' },
  teacherMail: {
    subject: '請教桌球發球機的馬達轉速控制入門',
    default: `張老師您好，我們是中大的學生小組，計畫在一年內做一台桌球發球機，並在 2027 年 10 月辦桌球營隊。我們目前對馬達控制還不熟，想先學會「讓兩顆馬達維持穩定轉速」。看到老師在 iTeacher 的專長有機電整合與感測融合，想請教入門方向。

想請教您：初學者應該先從開迴路的 PWM 調速開始，還是一開始就學 PID？有沒有推薦的入門教材？如果方便，我們可以附上目前的機構草圖。

謝謝老師。
〔林小安／資管二〕`,
    formal: `張老師您好：

冒昧來信打擾。我們是國立中央大學的學生小組，正規劃以一年時間製作一台桌球發球機，並預計於 2027 年 10 月舉辦校內桌球營隊。由於團隊對馬達控制仍屬初學，希望先掌握兩顆直流馬達的穩定轉速控制。

懇請老師指點：初學者宜先從開迴路 PWM 調速入門，抑或直接學習 PID 控制？若有合適的入門教材，也盼老師推薦。如蒙同意，我們可另附機構草圖供您參考。

敬祝 教安
〔林小安／資管系二年級〕敬上`,
    short: `老師您好，我們要在一年內做桌球發球機，想先學會讓兩顆馬達維持穩定轉速。請問初學者該先學 PWM 調速還是 PID？有推薦的入門教材嗎？謝謝老師！
〔林小安／資管二〕`,
  },
  textDrafts: {
    club: { subject: '想和機器人研究社合作桌球發球機與 2027 年 10 月營隊', body: '機器人研究社您好，我們是正在做桌球發球機的學生小組，預計 2027 年 10 月辦一場桌球營隊。看到貴社社課從焊接、機構設計到 3D 列印都有教，想請問是否方便請學長姐看一次機構草圖，並考慮協辦營隊？時間配合貴社。謝謝！\n〔林小安／資管二〕' },
    audit: { subject: '詢問機器人研究社社課能否旁聽', body: '您好，我是資管系二年級的林小安，正在做桌球發球機，需要學焊接、機構設計與馬達控制。想請問貴社這學期的社課時間，以及是否開放非社員旁聽？若需要入社或繳費，也請告訴我流程。謝謝！' },
    quote: { subject: '詢問直流馬達與驅動板報價', body: '您好，想詢問 12V 直流馬達（約 3000 RPM）×2 與雙路馬達驅動板 ×1 是否有現貨？請問建議型號、含稅總價與最快取貨方式？謝謝！\n〔林小安〕' },
  },
  notifications: [
    { id: 'pp1', category: 'people', title: '伊泰龍老師回覆了你的指導詢問', meta: '桌球發球機・10 分鐘前', page: 'workbench', target: { key: 'people', draft: 'reply' } },
    { id: 'pp2', category: 'learn', title: '找到 115-1「機構學」「自動控制 I」的課綱', meta: '課程查詢系統・1 小時前', page: 'workbench', target: { key: 'learn' } },
    { id: 'pp3', category: 'award', title: 'ideaNCU 創意社群 115-2 收件前，先找好指導老師', meta: '115-1 核定 NT$6,000–10,000・今天', page: 'workbench', target: { key: 'award' } },
    { id: 'pp4', category: 'space', title: '體育室「運動場地借用申請單」為 115/6/17 新版', meta: '你的專案正在用這筆資源・昨天', page: 'workbench', target: { key: 'space', draft: 'form' } },
  ],
  matching: {
    roles: ['機構設計（必要）', '電路與馬達控制（必要）', '營隊教案與試打（加分）'],
    conditions: { minYear: 1, minHours: 4, until: '到 2027/10 桌球營隊', mode: '長期夥伴・一年' },
    teamLabel: '林〇〇等 2 人',
    pitch: '你好！我們想在一年內做出一台可以操作的桌球發球機，2027 年 10 月在學校辦桌球營隊。我們對機構、電路和控制都還在學，想找願意一起從基礎做起的夥伴，每週約 4 小時。你的經驗很適合，想邀請你一起加入！',
    candidates: [
      { id: 'pp-hsu', name: '許志豪', dept: '機械工程學系', year: 2, skills: ['SolidWorks', '3D 列印', '機構設計'], hours: 5, hoursLabel: '每週 5 小時', reason: '會 SolidWorks、做過 3D 列印零件，對上「機構設計」；自填想學控制', email: 'hsu.me@example.com' },
      { id: 'pp-cheng', name: '鄭宇翔', dept: '電機工程學系', year: 2, skills: ['Arduino', '馬達驅動', '焊接'], hours: 4, hoursLabel: '每週 4 小時', reason: '機器人研究社社員，做過馬達驅動板，對上「電路與馬達控制」', email: 'cheng.ee@example.com' },
      { id: 'pp-liu', name: '劉家睿', dept: '電機工程學系', year: 1, skills: ['Arduino', 'C 語言'], hours: 6, hoursLabel: '每週 6 小時', reason: '時間充足、想從專題學控制；這次招募不限年級', email: 'liu.ee@example.com' },
      { id: 'pp-kao', name: '高郁婷', dept: '企業管理學系', year: 3, skills: ['桌球', '活動企劃'], hours: 2, hoursLabel: '每週 2 小時', reason: '桌球社社員，可協助試打與營隊教案，但每週只能 2 小時', email: 'kao.ba@example.com' },
    ],
    applications: [
      { id: 'pp-app-yang', name: '楊承翰', dept: '機械工程學系', year: 3, skills: ['機構設計', 'Arduino'], hours: 5, hoursLabel: '每週 5 小時', email: 'yang.me@example.com', message: '我大二做過自走車專題，想一起做發球機的機構和外殼，營隊時也可以帶學弟妹一起參加。' },
    ],
  },
  boardPost: {
    team: '林〇〇等 2 人',
    summary: '一年內做出可操作的桌球發球機，2027/10 辦營隊；找對機構或電控有興趣、可以一起學的夥伴。',
    tags: [{ category: 'people', label: '機構／電控夥伴' }, { category: 'space', label: '營隊場地' }],
    date: '2027/10', members: 2, targetMembers: 4, collaboration: 'team', commitment: '長期組隊，每週約 4 小時，持續一年',
    conditions: ['對機構或電控有興趣', '每週約 4 小時', '可持續一年'],
    goal: '做出可調轉速與頻率的桌球發球機，並在 2027/10 的營隊實際使用。', outcome: '一台可操作的發球機、操作手冊與營隊教案。',
    progress: '已規劃一年分階段時程，正在確認指導老師與第一階段的學習資源。',
    steps: [{ title: '找指導老師與夥伴', done: false }, { title: '補機構、電路與控制基礎', done: false }, { title: '發球機構與馬達控制', done: false }, { title: '整合與試打', done: false }, { title: '桌球營隊', done: false }],
    existingResources: ['一年分階段計畫', '預算約 NT$30,000', '程式與網頁基礎'],
    helpNeeded: '一起學機構或馬達控制，負責其中一個子系統，並在 2027/10 營隊擔任工作人員。',
    resourceCounts: { people: 6, learn: 7, equip: 5, space: 4, award: 4, exp: 3 },
  },
  seedTodos: [
    { id: 'seed-advisor', text: '確認伊泰龍老師能否擔任指導老師', source: '今天先做' },
    { id: 'seed-mech', text: '讀機構入門：齒輪、皮帶與馬達選型（約 6 小時）', source: '學習與指導' },
  ],
  resourceGroups: [
    { key: 'people', name: '人才與合作', countLabel: '6 筆・iTeacher 教師、社團、同學', items: [
      { ...teacherItem('advisor', '伊泰龍', '發球機構選型、平行機構、能否擔任 ideaNCU 指導老師', [
        { label: '看已寄出', icon: 'eye', kind: 'draft', draft: 'sent' },
        { label: '貼上回覆，重新規劃', icon: 'reply', kind: 'draft', draft: 'reply', primary: true },
      ]), status: ['pending', '等待回覆'], meta: '副教授・parallel mechanism、motion capture｜11/27 已寄出指導詢問' },
      teacherItem('ctrl', '張賢廷', '發球輪馬達穩速、PWM 與 PID 入門、感測回授', [{ label: '寫詢問信', icon: 'mail', kind: 'draft', draft: 'mail', primary: true }]),
      { id: 'robotclub', title: '機器人研究社', status: ['wait', '合作意願待確認'], meta: '課外組 115 名冊・學術性社團｜社課教焊接、機構設計、3D 列印', actions: [
        { label: '寫社團詢問', icon: 'mail', kind: 'draft', draft: 'club', primary: true },
        { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('robot') },
      ] },
      { id: 'peer', title: '找同學・長期夥伴', meta: '「找 1–2 位一起學機構或電控，做一年」', actions: [
        { label: '刊登到布告欄', icon: 'pin', kind: 'publish' },
        { label: '前往找隊友', icon: 'users', kind: 'matching', primary: true },
      ] },
    ], more: [
      teacherItem('gear', '蔡錫錚', '發球輪的齒輪、皮帶與傳動選型'),
      { id: 'pe', title: '體育室（桌球室管理）', status: ['ok', '有公開聯絡'], meta: '分機 57251・ncu7250@cc.ncu.edu.tw｜營隊場地、桌球器材借用', actions: [
        { label: '看官方資料', icon: 'file', kind: 'info', info: sportsVenue },
        { label: '加入待辦', icon: 'plus', kind: 'todo', todo: '寫信問體育室：一般學生小組能否以營隊名義借桌球室' },
      ] },
    ] },
    { key: 'learn', name: '學習與指導', countLabel: '7 筆・依用到的階段排序', items: [
      { id: 'mech101', title: '機構入門：齒輪、皮帶與馬達選型', status: ['ok', '第 1 月用得上'], meta: '自學教材・約 6 小時・今天就能開始', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '讀機構入門：齒輪、皮帶與馬達選型（約 6 小時）', primary: true }] },
      { id: 'robotclass', title: '機器人研究社社課（焊接、機構設計、3D 列印）', status: ['wait', '可能限社員'], meta: '社課時間見社團 FB・第 1–3 月用得上', actions: [
        { label: '問能否旁聽', icon: 'mail', kind: 'draft', draft: 'audit', primary: true },
        { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('robot') },
      ] },
      courseItem('course', 'ME2035', 'B', ['wait', '機構階段用得上'], '發球機構階段（第 3–5 月）：連桿、齒輪與凸輪的選型基礎；本學期已過半，可問旁聽或等下學年'),
      courseItem('pid', 'ME4061', 'A', ['wait', '先修與資格看課綱'], '電路與馬達控制階段（第 3–6 月）：回授控制與 PID 的正式課程'),
    ], more: [
      courseItem('elec', 'EE2001', 'A', ['wait', '電機系必修・跨系看課綱'], '電路階段：二極體、電晶體與馬達驅動電路的基礎'),
      courseItem('python', 'ME4301', '*', ['wait', '機械系選修'], '控制程式與試打數據記錄'),
      { id: 'fusion', title: 'Fusion 360 零件設計（校外線上教材）', status: ['ok', '教育版可申請'], meta: 'Autodesk 教育授權・約 10 小時・畫發球輪座與球匣用得上', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '上 Fusion 360 零件設計線上課程（約 10 小時）', primary: true }] },
    ] },
    { key: 'equip', name: '設備與材料', countLabel: '6 筆・校內設備與校外店家', items: [
      { id: 'printer', title: '機械系 3D 列印實驗室（SLA／FDM）', status: ['wait', '跨系資格、費用待查'], meta: '機械系表格下載有 SLA、FDM 使用紀錄表｜可列發球輪座與球匣', actions: [
        { label: '加入待辦', icon: 'plus', kind: 'todo', todo: '向機械系確認 3D 列印實驗室跨系使用資格與費用', primary: true },
        { label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S16', { eyebrow: 'EQUIPMENT / R08–R09', title: '機械系 3D 列印實驗室', lines: ['機械系「表格下載」列有 SLA 樹脂使用紀錄表與 FDM 線材使用紀錄表。', '只證明有公開表單；跨系資格、費用、排程與訓練都要向機械系窗口確認。', '機器人研究社社課也教 3D 列印，可先從社課學。'] }) },
      ] },
      { id: 'motors', title: '直流馬達 ×2＋雙路驅動板', status: ['wait', '報價待詢問'], meta: '校外：集賢科技電子材料型錄（S19）｜型號、價格、庫存須詢問', actions: [
        { label: '詢價草稿', icon: 'mail', kind: 'draft', draft: 'quote', primary: true },
        { label: '看商家來源', icon: 'eye', kind: 'info', info: fromSource('S19', { eyebrow: 'STORE / R11', title: '集賢科技｜電子材料型錄', lines: ['公開頁標示電子材料線上型錄。', '型號、費用與庫存須按商品向商家確認；不推定校園步行距離。'] }) },
      ] },
      { id: 'workshop', title: '機械系工廠｜鋁件加工', status: ['wait', '使用資格待洽機械系'], meta: '跨系使用條件未公開・需指導老師協助詢問', actions: [{ label: '改看替代做法', icon: 'eye', kind: 'info', info: { eyebrow: 'ALTERNATIVE / OUTSOURCE', title: '鋁件加工替代做法', lines: ['改用鋁擠型 20×20：可徒手裁切組裝・前組剩料可領', '校外 CNC 代工：價格與交期需另外詢價', '若之後需要工廠加工，請指導老師協助確認資格與安全訓練。'] } }] },
    ], more: [
      { id: 'daiyang', title: '大洋國際電子材料（中壢）', status: ['wait', '門牌與營業先確認'], meta: '第三方目錄（S20）列中壢區電子零件零售・頁內門牌不一致', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S20', { eyebrow: 'STORE / R12', title: '大洋國際電子材料', lines: ['第三方目錄列為中壢區電子零件零售。', '頁內地址門牌不一致，出發前先電話確認營業、庫存與報價。'] }) }] },
      { id: 'cad', title: '中大校園授權軟體入口', status: ['wait', '授權清單需登入確認'], meta: '計中授權入口（S21）・不先假設有 SolidWorks', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S21', { eyebrow: 'SOFTWARE / S21', title: '校園授權軟體', lines: ['公開頁只有授權入口，登入後才看得到實際軟體清單。', '若沒有 CAD 授權，可改用 Fusion 360 教育版。'] }) }] },
      { id: 'rdinst', title: '研發處校內貴重儀器', status: ['no', '研究設備・不適合初學'], meta: '候選入口（S18）・一般學生資格、代測與收費逐台查', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S18', { eyebrow: 'INSTRUMENTS / S18', title: '研發處校內貴儀', lines: ['列研究設備與管理單位，主要服務研究需求。', '一般學生能否使用、代測與收費要逐台確認；發球機初期用不到。'] }) }] },
    ] },
    { key: 'space', name: '空間場地', countLabel: '4 筆・製作與營隊場地', items: [
      { id: 'ttroom', title: '體育館桌球室（營隊場地）', meta: '體育室｜也是體育課教學場地，檔期與申請身分需確認', ident: true, actions: [
        { label: '幫我填借用單', icon: 'form', kind: 'draft', draft: 'form', primary: true },
        { label: '官方原文', icon: 'file', kind: 'info', info: sportsVenue },
      ] },
      { id: 'lab', title: '機械系專題實驗室一角', status: ['wait', '需指導老師同意'], meta: '可長期放置原型（依各實驗室規定）', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '面談時請指導老師同意使用專題實驗室' }] },
    ], more: [
      { id: 'ideaspace', title: 'ideaNCU 創意空間', status: ['wait', '核定社群可借'], meta: '活動前至少 7 個工作日申請・可辦營隊前工作坊', actions: [{ label: '看借用條件', icon: 'eye', kind: 'info', info: ideaGrant }] },
      { id: 'hall', title: '志道樓一樓大活動室（營隊說明會）', status: ['wait', '需社團或校內單位申請'], meta: '課外組場地・7 日前送場地單・08:30–22:50', actions: [{ label: '看借用規則', icon: 'file', kind: 'info', info: clubVenueRules('志道樓一樓大活動室') }] },
    ] },
    { key: 'award', name: '競賽與補助', countLabel: '4 筆・補助與輔導', items: [
      { id: 'selflearn', title: 'ideaNCU 創意社群補助', status: ['wait', '115-2 學期初收件'], meta: '115-1 核定每案 NT$6,000 或 10,000・需指導老師', actions: [{ label: '看申請規定', icon: 'file', kind: 'info', primary: true, info: selfLearnRules }] },
      { id: 'showcase', title: '115-1 跨域自主學習聯展', status: ['no', '限 ideaNCU 團隊'], meta: '第 16 週前線上舉辦・設有獎項｜下學期核定後可參加', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: ideaGrant }] },
    ], more: [
      { id: 'incubator', title: '研發處產學營運中心', status: ['no', '階段不符'], meta: '產學與新創輔導（S22）・作品完成後再看', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S22', { eyebrow: 'MENTORING / S22', title: '研發處產學營運中心', lines: ['研發處組織架構列有產學營運中心職掌。', '具體學生申請或計畫資格另查；發球機完成、營隊辦完後再評估。'] }) }] },
      { id: 'career', title: '職涯發展中心活動系統', status: ['wait', '逐筆查名額'], meta: '講座與工作坊報名入口（S08）', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S08', { eyebrow: 'EVENTS / S08', title: '職涯發展中心活動系統', lines: ['職涯講座、工作坊與報名入口。', '有無機構、電控相關工作坊需逐筆查，名額與報名條件看各活動頁。'] }) }] },
    ] },
    { key: 'exp', name: '作品與經驗', countLabel: '3 筆・來自前組交接卡', items: [
      { id: 'badminton', title: '「先做單輪驗證轉速，再做雙輪旋轉」', meta: '2025 機械系 羽球自動發球機｜附馬達選型表、測試影片', actions: [
        { label: '加入我的待辦', icon: 'plus', kind: 'todo', todo: '先做單輪驗證轉速，再升級雙輪旋轉', primary: true },
        { label: '看交接卡', icon: 'book', kind: 'handoff', project: '09' },
      ] },
      { id: 'leftover', title: '剩料：鋁擠型 20×20 ×4、無刷馬達 ×1', status: ['ok', '經同意可領'], meta: '羽球發球機組留下・領取期限 12/20', actions: [{ label: '列入領取待辦', icon: 'plus', kind: 'todo', todo: '12/20 前向羽球發球機組領取鋁擠型與無刷馬達' }] },
    ], more: [
      { id: 'reaction', title: '「先用鍵盤跑通判定」', meta: '2026 春・電機系 雙人反應挑戰機｜控制程式可參考', actions: [{ label: '看交接卡', icon: 'book', kind: 'handoff', project: '05' }] },
    ] },
  ],
};
