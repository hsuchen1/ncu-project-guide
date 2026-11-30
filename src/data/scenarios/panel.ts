import { aiChallenge, clubInfo, clubVenueRules, courseItem, fromSource, ideaGrant, teacherItem } from '../ncu';
import type { Info } from '../workbench';
import type { Scenario } from './types';

// The original two-week interactive panel case (資料.xlsx 試辦題目), kept as a secondary example.
// Teachers, courses, clubs, venues (R06/R07) and rules are real (../ncu); the equipment-room reply is demo data.

export const borrowRules: Info = {
  eyebrow: 'EQUIPMENT / BORROWING RULES', title: '系學會器材室｜借用規則',
  lines: ['借用身分：本系學生優先，跨系學生需經器材股長同意', '借期：最長 7 天，可續借一次', '押金：學生證或 NT$500', '不可攜出校外；損壞需照價賠償', '查核日期 2026/11/20，實際規則以器材室公告為準。'],
  source: '系學會器材室公告',
};

export const panel: Scenario = {
  id: 'panel',
  title: '敲擊式互動展板',
  deadlineChip: '期限 14 天（12/11）',
  budgetCap: '1,500',
  sceneChip: '社團成果展',
  team: { group: '一般學生小組・2 人', club: '社團主辦・2 人' },
  defaults: { deadline: '兩週', budget: 'NT$1,500' },
  intro: '我把「{deadline}、{budget} 的{title}」拆成 5 個任務，下面 6 格是找到的資源。',
  firstQuestion: 'multi',
  afterMustQuestion: 'host',
  questions: [
    { id: 'multi', text: '先確認一件會影響做法的事：\n**多區互動是驗收條件，還是可以先做一區試作？**', options: [
      { label: '一定要多區', reply: '了解。多區保留為交付條件，我把「單區測試」排在第 1 週當試作，第 2 週擴到 4 區，並把感測片數量改為 ×6。', nodeNotes: { sensor: '單區→4 區 ✎' }, next: 'host' },
      { label: '先做一區試作', reply: '好，我把「單區能亮」設為第一個里程碑，多區列為加分項。路徑已更新 ✎', nodeNotes: { sensor: '單區先行 ✎' }, next: 'host' },
      { label: '還不確定', reply: '好，我把「單區能亮」設為第一個里程碑，多區列為加分項。路徑已更新 ✎', nodeNotes: { sensor: '單區先行 ✎' }, next: 'host' },
    ] },
    { id: 'host', text: '**展出場地由誰主辦？**這會改變游藝館展覽室能不能借。', options: [
      { label: '一般學生小組', identity: 'group', reply: '已記錄。空間場地那格有兩條路：先問課外組，或找社團共同主辦。我也可以幫你寫詢問信。' },
      { label: '社團主辦', identity: 'club', reply: '已切換為「社團主辦」，空間場地那格的借用單已幫你填好主辦單位，可以直接下載。' },
      { label: '還沒安排', identity: 'group', reply: '已記錄。空間場地那格有兩條路：先問課外組，或找社團共同主辦。我也可以幫你寫詢問信。' },
    ] },
    { id: 'crunch', text: '', options: [
      { label: '套用這個調整', reply: '', crunch: true },
      { label: '先不要', reply: '好的，維持原計畫。' },
    ] },
  ],
  chat: [
    { pattern: /三天|3\s*天|縮短|期限/, question: 'crunch', reply: '如果期限縮成三天：我會先把「單區桌面試玩」當交付成果，展板製作改用紙板；多區若仍必須，就標記為阻礙並列出待確認的器材交期。' },
    { pattern: /預算|省錢|500|花費/, effect: 'fast', reply: '若要把預算壓在 **NT$500 內**：建議採「方案 A：先做出效果」，控制板向系學會器材室借用（NT$0）、LED 改領前組剩料（NT$0），只需自購壓電片 ×6（NT$210）與珍珠板（NT$80），總計約 **NT$290**。' },
    { pattern: /信|mail|老師|詢問/i, effect: 'mail', reply: '我幫你打開了「人才與合作」格裡寫給陳慶瀚老師（資工系・嵌入式系統）的詢問信，可以先改成更正式或更短的版本再複製。' },
  ],
  quickPrompts: ['期限縮成 3 天會怎樣？', '怎麼把預算壓到 500 元內？', '幫我寫信問老師觸發問題'],
  crunch: {
    toggle: '若改 3 天', chip: '期限 3 天（急件重排）',
    nodeNotes: { board: '改用紙板 ✎', test: '桌面試玩 ✎', show: '3 天後 ✎' },
    aiOn: '已切換為 **3 天急件重排**：展板改用紙板試作、整合測試改為桌面試玩；若公開展出仍為必要條件，場地格將保留「場地尚未確認」阻礙。',
    aiOff: '已還原為 **原定期限計畫**，恢復原定展板製作與正式展示時程。',
  },
  approaches: [
    {
      id: 'fast', badge: '省錢・快速試作', title: '方案 A：先做出效果',
      summary: '借控制板與麵包板，先用紙板試作單區亮燈，效果穩定再買感測元件擴成多區。',
      knownCost: 'NT$490（壓電片＋珍珠板）', pendingQuote: '無待報價項目',
      timeNeeded: '約 8–10 天', risk: '控制板跨系借用需等器材室回覆',
      nodeId: 'board', boardNote: '紙板／珍珠板', estimate: 'NT$490',
    },
    {
      id: 'durable', badge: '耐操・重複展出', title: '方案 B：可重複使用的成品',
      summary: '採用椴木板與代加工裁切，搭配穩定外殼與多區走線，適合未來社團重複展示。',
      knownCost: 'NT$680（感測片＋LED＋木板）', pendingQuote: '代切加工（約 NT$250 起待報價）',
      timeNeeded: '約 12–14 天', risk: '機械系雷切訓練晚於展出，須改找校外代加工',
      nodeId: 'board', boardNote: '木板代加工', estimate: 'NT$930+',
    },
  ],
  flow: [
    { id: 'goal', title: '互動展板', note: '專案目標', res: [], goal: true },
    { id: 'confirm', title: '確認互動方式', note: '已確認', res: ['people', 'exp'], done: true },
    [
      { id: 'sensor', title: '感測電路', note: '第 1 週', res: ['equip', 'learn', 'people'] },
      { id: 'code', title: '控制程式', note: '可同時進行', res: ['learn', 'people'] },
      { id: 'board', title: '展板製作', note: '可同時進行', res: ['equip', 'exp'] },
    ],
    { id: 'test', title: '整合測試', note: '第 2 週', res: ['people', 'exp'] },
    { id: 'show', title: '成果展示', note: '12/11', res: ['space', 'award'] },
  ],
  today: {
    key: 'equip', title: '確認控制板能否在 12/4 前借到', note: '確認器材後，才能開始單區測試',
    actions: [
      { kind: 'info', label: '看借用規則', info: borrowRules },
      { kind: 'reply', label: '貼上回覆', doneLabel: '看器材室回覆' },
      { kind: 'todo', label: '替代：自購 約 NT$390', id: 'wb-buy', text: '備案：自購控制板＋麵包板（約 NT$390）', source: '設備與材料' },
    ],
  },
  reply: {
    groupKey: 'equip', itemId: 'board', sentLabel: '11/27 已寄出・系學會器材室',
    sent: '一般學生小組可否在 12/4 前借用控制板和麵包板各 1 組？是否須受訓、可否攜出、需要多少費用或押金？',
    sample: '同學你好，控制板和麵包板跨系可借，週五（12/4）下午可取件，需押學生證，免費，不可攜出校外。',
    status: ['ok', '12/4 可取件'], meta: '系學會器材室｜跨系可借・押學生證・免費・不可攜出',
    ai: '我從回覆擷取到：**跨系可借、12/4 下午可取件、押學生證、免費、不可攜出**。\n已把「控制板＋麵包板」改為可借用，今天的第一步也換成「12/4 到器材室取件」。個案回覆先保留在本組，不會變成共用規則。',
    pendingFlag: '1 件等回覆',
    today: { title: '12/4 下午到器材室取控制板', note: '取件後就能開始單區測試；記得帶學生證押件' },
  },
  identities: {
    group: { label: '一般學生小組', status: ['wait', '申請身分待確認'], next: '下一步：先詢問課外組一般小組能否申請，或找合資格社團共同主辦。', org: '〔待確認：合作社團名稱〕' },
    club: { label: '社團主辦', status: ['ok', '可走正式流程'], next: '下一步：由登記社團向課外組提出場地申請；指定日期的檔期與費用仍需查詢。', org: '機器人研究社' },
  },
  form: { venue: '游藝館展覽室', name: '互動展板試玩展', date: '2026/12/11（五）13:00–17:00', people: '約 60 人（流動）', setup: '展板 1 座、桌子 2 張、插座 1 組', fileName: '場地借用申請草稿.txt' },
  teacherMail: {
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
  },
  textDrafts: {
    club: { subject: '想請教互動展板的感測與焊接', body: '機器人研究社您好，我們是資管系的學生小組，正在做社團成果展的敲擊互動展板。看到貴社社課有教焊接電路板與感測器，想請教多區同時敲擊時如何避免誤觸發？若方便，希望能約 30 分鐘請教，時間配合貴社。謝謝！\n〔林小安／資管二〕' },
    audit: { subject: '詢問機器人研究社社課能否旁聽', body: '您好，我是資管系二年級的林小安，正在做一塊敲擊亮燈的展板。想請問貴社這學期教焊接與感測器的社課時間，是否開放非社員旁聽？若需要先報名或繳費，也請告訴我流程。謝謝！' },
    quote: { subject: '詢問壓電感測片報價與取貨時間', body: '老闆您好，想詢問壓電感測片（直徑 27mm）×6 片是否有現貨？請問單價、含稅總價，以及最快哪一天可以到店自取？謝謝！\n〔林小安〕' },
  },
  notifications: [
    { id: 'n1', category: 'equip', title: '系學會器材室回覆了你的控制板借用詢問', meta: '敲擊式互動展板・10 分鐘前', page: 'workbench', target: { key: 'equip', draft: 'reply' } },
    { id: 'n2', category: 'people', title: '王同學想加入「敲擊式互動展板」', meta: '協助多區觸發除錯・1 小時前', page: 'bulletin-board' },
    { id: 'n3', category: 'space', title: '12/11 展出要在 12/2 前送課外組場地單', meta: '活動 7 日前（不含例假日）・今天', page: 'workbench', target: { key: 'space' } },
    { id: 'n4', category: 'space', title: '游藝館展覽室：室內飲食需事前申請並付清潔費', meta: '你的專案正在用這筆資源・昨天', page: 'workbench', target: { key: 'space', draft: 'form' } },
  ],
  matching: {
    roles: ['接線檢查（必要）', '感測器除錯（加分）'],
    conditions: { minYear: 1, minHours: 1, until: '12/11 成果展前', mode: '短時協助' },
    teamLabel: '林〇〇等 2 人',
    pitch: '你好！我們在做「敲擊式互動展板」，12/11 成果展要展出。想請你週三陪我們檢查接線約 30 分鐘，看看感測器為什麼會誤觸發。方便的話想邀請你來幫忙！',
    candidates: [
      { id: 'pn-wang', name: '王建宏', dept: '電機工程學系', year: 3, skills: ['LED 矩陣', '焊接'], hours: 2, hoursLabel: '每週 2 小時', reason: '做過 LED 矩陣，週三晚上有空，對上「接線檢查」', email: 'wang.ee@example.com' },
      { id: 'pn-chang', name: '張書瑋', dept: '物理學系', year: 2, skills: ['Arduino', '社課助教'], hours: 1, hoursLabel: '每週 1 小時', reason: 'Arduino 社課助教，週三下午有空', email: 'chang.phy@example.com' },
      { id: 'pn-wu', name: '吳俊廷', dept: '資訊工程學系', year: 3, skills: ['感測器', 'Python'], hours: 1, hoursLabel: '每週 1 小時', reason: '做過感測器專題，可線上協助除錯，對上「感測器除錯」', email: 'wu.csie@example.com' },
      { id: 'pn-hsieh', name: '謝欣怡', dept: '光電科學與工程學系', year: 2, skills: ['電路學'], hours: 0, hoursLabel: '本週沒有空檔', reason: '技能符合，但成果展前沒有可用時間', email: 'hsieh.op@example.com' },
    ],
    applications: [
      { id: 'pn-app-lai', name: '賴彥廷', dept: '電機工程學系', year: 1, skills: ['Arduino'], hours: 1, hoursLabel: '每週 1 小時', email: 'lai.ee@example.com', message: '我剛開始學 Arduino，想來幫忙順便學怎麼查接線問題。' },
    ],
  },
  boardPost: {
    team: '林〇〇等 2 人',
    summary: '由專案工作台刊登：正在找短時協助，詳細任務見完整計畫。',
    tags: [{ category: 'people', label: '短時協助' }, { category: 'space', label: '測試場地' }],
    date: '12/11', members: 2, targetMembers: 3, collaboration: 'help', commitment: '短時協助，約 30 分鐘',
    goal: '完成「敲擊式互動展板」的最小可展示成果。', outcome: '可現場試玩的原型與一份測試紀錄。',
    progress: 'AI 已拆解任務，正在確認器材與場地。',
    steps: [{ title: '確認互動方式', done: true }, { title: '器材借用與單區測試', done: false }, { title: '程式與畫面整合', done: false }, { title: '整合測試', done: false }, { title: '成果展示', done: false }],
    existingResources: ['AI 生成的任務計畫', '筆電與基本程式能力'],
    helpNeeded: '陪我們檢查接線與第一次整合測試，約 30 分鐘。',
    resourceCounts: { people: 3, learn: 4, equip: 5, space: 2, award: 1, exp: 2 },
  },
  seedTodos: [
    { id: 'seed-borrow', text: '確認控制板能否在 12/4 前借到', source: '今天先做' },
    { id: 'seed-learn', text: '讀感測器＋點亮 LED 入門（約 2 小時）', source: '學習與指導' },
  ],
  resourceGroups: [
    { key: 'people', name: '人才與合作', countLabel: '5 筆資源', items: [
      teacherItem('teacher', '陳慶瀚', '感測訊號去抖動、多通道觸發判斷', [{ label: '寫詢問信', icon: 'mail', kind: 'draft', draft: 'mail', primary: true }]),
      { id: 'club', title: '機器人研究社', status: ['wait', '合作意願待確認'], meta: '課外組 115 名冊｜社課教焊接電路板、感測器', actions: [
        { label: '寫社團詢問', icon: 'mail', kind: 'draft', draft: 'club' },
        { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('robot') },
      ] },
      { id: 'peer', title: '找同學・短時協助', meta: '「陪我們檢查接線，週三約 30 分鐘」', actions: [
        { label: '刊登到布告欄', icon: 'pin', kind: 'publish' },
        { label: '前往找隊友', icon: 'users', kind: 'matching', primary: true },
      ] },
    ], more: [
      { id: 'wang', title: '王〇〇 同學（電機三）', status: ['ok', '開放合作'], meta: '自填：LED 矩陣、焊接｜週三晚上 2 小時', actions: [{ label: '邀請協助', icon: 'users', kind: 'toast', message: '已送出邀請，對方接受後會交換聯絡方式', primary: true }] },
      teacherItem('lab', '施皇嘉', '互動展板的感測方式與展示設計'),
    ] },
    { key: 'learn', name: '學習與指導', countLabel: '8 筆・依組裝日 12/5 排序', items: [
      { id: 'tutorial', title: '讀感測器＋點亮 LED 入門', status: ['ok', '交件前用得上'], meta: '自學教材・約 2 小時・今天就能開始', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '讀感測器＋點亮 LED 入門（約 2 小時）', primary: true }] },
      { id: 'clubclass', title: '機器人研究社社課（焊接、感測器）', status: ['wait', '可能限社員'], meta: '社課時間見社團 FB', actions: [{ label: '問能否旁聽', icon: 'mail', kind: 'draft', draft: 'audit' }] },
      courseItem('course', 'EE3046', '*', ['no', '交件後再深入'], '感測與控制板的正式課程；兩週內來不及，交件後再看'),
    ], more: [
      { id: 'video', title: '壓電感測去抖動 15 分鐘影片', status: ['ok', '交件前用得上'], meta: '自學影片・約 15 分鐘', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '看壓電感測去抖動影片（15 分鐘）', primary: true }] },
      courseItem('workshop', 'CE5045', '*', ['no', '交件後再深入'], '多區感測的嵌入式架構；授課為陳慶瀚老師'),
    ] },
    { key: 'equip', name: '設備與材料', countLabel: '6 筆資源', items: [
      { id: 'board', title: '控制板＋麵包板', status: ['pending', '等待回覆'], meta: '系學會器材室｜11/27 已寄出詢問・跨系可否借用待確認', actions: [
        { label: '看已寄出', icon: 'eye', kind: 'draft', draft: 'sent' },
        { label: '貼上回覆，重新規劃', icon: 'reply', kind: 'draft', draft: 'reply', primary: true },
      ] },
      { id: 'piezo', title: '壓電感測片 ×6', status: ['wait', '有貨待確認'], meta: '校外：集賢科技電子材料型錄（S19）｜價格與庫存須詢問', actions: [{ label: '詢價草稿', icon: 'mail', kind: 'draft', draft: 'quote' }] },
      { id: 'laser', title: '雷射切割｜機械系設備', status: ['no', '兩週內來不及確認'], meta: '跨系資格、訓練與費用未公開', actions: [{ label: '改看代加工', icon: 'eye', kind: 'info', info: { eyebrow: 'ALTERNATIVE / OUTSOURCE', title: '代加工與替代材料', lines: ['校外壓克力行代切：NT$250 起・約 3 個工作天・待報價', '改用 5mm 珍珠板：可徒手裁切・NT$80／張・當天可買', '若木板是交付條件，保留「加工資格未確認」這個阻礙。'] } }] },
    ], more: [
      { id: 'led', title: 'LED 燈條 1m', status: ['ok', '前組剩料可領'], meta: '雙人反應挑戰組留下・領取期限 12/20', actions: [{ label: '申請領取', icon: 'plus', kind: 'toast', message: '已送出領取申請，原團隊同意後通知你' }] },
      { id: 'buy', title: '自購控制板套組', status: ['ok', '有現貨'], meta: '網路書店・約 NT$390・2 天到貨', actions: [{ label: '列為備案', icon: 'plus', kind: 'todo', todo: '備案：自購控制板＋麵包板（約 NT$390）' }] },
    ] },
    { key: 'space', name: '空間場地', countLabel: '4 筆資源', items: [
      { id: 'hall', title: '游藝館展覽室', meta: '課外活動組｜登記社團優先，其次校內單位', ident: true, actions: [
        { label: '幫我填借用單', icon: 'form', kind: 'draft', draft: 'form', primary: true },
        { label: '官方原文', icon: 'file', kind: 'info', info: clubVenueRules('游藝館展覽室') },
      ] },
      { id: 'room', title: '志道樓一樓大活動室', status: ['wait', '需社團主辦'], meta: '課外組場地（R06）・有附屬展板', actions: [{ label: '看借用規則', icon: 'eye', kind: 'info', info: clubVenueRules('志道樓一樓大活動室') }] },
    ], more: [
      { id: 'activity', title: '志道樓大活動室附屬展板', status: ['wait', '數量與可用性待確認'], meta: '附屬於場地・限場內使用（R07）', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S15', { eyebrow: 'EQUIPMENT / R07', title: '志道樓一樓大活動室附屬展板', lines: ['課外組文件列出展板，附屬於場地並限場內使用。', '依賴大活動室的場地申請；當天數量與可用性待確認。'] }) }] },
      { id: 'maker', title: 'ideaNCU 創意空間', status: ['no', '需核定社群'], meta: '核定團隊於活動前 7 個工作日申請', actions: [{ label: '看借用條件', icon: 'eye', kind: 'info', info: ideaGrant }] },
    ] },
    { key: 'award', name: '競賽與補助', countLabel: '3 筆資源', items: [
      { id: 'contest', title: 'ideaNCU 創意社群補助', status: ['wait', '115-2 學期初收件'], meta: '每案 NT$6,000 或 10,000・需指導老師', actions: [{ label: '看申請規定', icon: 'eye', kind: 'info', primary: true, info: ideaGrant }] },
      { id: 'grant', title: 'Microsoft × NCU AI 創新應用主題挑戰賽', status: ['no', '需 AI 應用'], meta: '報名 12/4 23:59・決賽 12/30', actions: [{ label: '看競賽規定', icon: 'file', kind: 'info', info: aiChallenge }] },
    ], more: [
      { id: 'startup', title: '研發處產學營運中心', status: ['no', '階段不符'], meta: '產學與新創輔導（S22）・需已有原型與使用者測試', actions: [{ label: '收藏', icon: 'bookmark', kind: 'toast', message: '已收藏，原型完成後提醒你' }] },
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
  ],
};
