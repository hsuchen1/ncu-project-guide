import { aiChallenge, clubInfo, clubVenueRules, courseItem, fromSource, ideaGrant, teacherItem } from '../ncu';
import type { Info, ResGroup } from '../workbench';
import type { Matching, Notice, Scenario } from './types';

// Demo script 3: "I already have resources" — Arduino, Raspberry Pi, a laptop, simple web skills and a
// classmate who designs surveys and events. Two weeks, NT$1,500. The three picked topics share these resources.
// Teachers, courses, clubs, venues and rules are real (../ncu); the equipment-room reply and students are demo data.
const screenRules: Info = {
  eyebrow: 'EQUIPMENT / BORROWING RULES', title: '系學會器材室｜借用規則',
  lines: ['借用身分：本系學生優先，跨系學生需經器材股長同意', '借期：最長 7 天，可續借一次', '押金：學生證或 NT$500', '不可攜出校外；損壞需照價賠償', '查核日期 2026/11/20，實際規則以器材室公告為準。'],
  source: '系學會器材室公告',
};

const kitMatching = (prefix: string, title: string): Matching => ({
  roles: ['活動當天顧攤（必要）', '樹莓派故障排除（加分）'],
  conditions: { minYear: 1, minHours: 2, hoursUnit: '當天', until: '12/14 活動當天', mode: '短時協助' },
  teamLabel: '林〇〇等 2 人',
  pitch: `你好！我們 12/14 中午要在校園辦「${title}」，想找能幫忙顧攤 2 小時的同學，會樹莓派更好。活動結束後會把照片和參與紀錄分享給你，想邀請你一起來！`,
  candidates: [
    { id: `${prefix}-chou`, name: '周品妤', dept: '企業管理學系', year: 2, skills: ['活動企劃', '擺攤經驗'], hours: 3, hoursLabel: '12/14 可 3 小時', reason: '辦過社團擺攤，12/14 中午有空，對上「活動當天顧攤」', email: 'chou.ba@example.com' },
    { id: `${prefix}-lin`, name: '林冠廷', dept: '資訊工程學系', year: 2, skills: ['樹莓派', 'Linux', 'Python'], hours: 2, hoursLabel: '12/14 可 2 小時', reason: '會樹莓派，活動當天可協助排除故障', email: 'lin.csie@example.com' },
    { id: `${prefix}-ho`, name: '何昀蓁', dept: '中國文學系', year: 3, skills: ['攝影', '短影音'], hours: 1, hoursLabel: '12/14 只能 1 小時', reason: '可拍活動照片與短影音，但當天只能待 1 小時', email: 'ho.cl@example.com' },
  ],
  applications: [
    { id: `${prefix}-app-su`, name: '蘇柏翰', dept: '大氣科學學系', year: 1, skills: ['活動主持'], hours: 2, hoursLabel: '12/14 可 2 小時', email: 'su.atm@example.com', message: '我在系上活動當過主持，可以幫忙招呼同學、說明玩法。' },
  ],
});

const kitGroups = (handoffTip: { title: string; meta: string; todo: string }): ResGroup[] => [
  { key: 'people', name: '人才與合作', countLabel: '5 筆・iTeacher 教師、社團、同學', items: [
    teacherItem('teacher', '黃子菱', '題目怎麼問才中立、選項設計、現場抽樣偏誤', [{ label: '寫詢問信', icon: 'mail', kind: 'draft', draft: 'mail', primary: true }]),
    { id: 'su', title: '學生會', status: ['wait', '合作意願待確認'], meta: '學生自治組織（課外組 115 名冊）・可向課外組申請場地', actions: [
      { label: '寫合作詢問', icon: 'mail', kind: 'draft', draft: 'club', primary: true },
      { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('su') },
    ] },
    { id: 'peer', title: '找同學・短時協助', meta: '「活動當天幫忙顧攤 2 小時」', actions: [
      { label: '刊登到布告欄', icon: 'pin', kind: 'publish' },
      { label: '前往找隊友', icon: 'users', kind: 'matching', primary: true },
    ] },
  ], more: [
    teacherItem('shih', '施皇嘉', '樹莓派與感測裝置串接、互動裝置怎麼展示'),
    { id: 'csclub', title: '資工系學會', status: ['wait', '合作意願待確認'], meta: '課外組 115 名冊・系學會｜可請教樹莓派連校園網路的設定', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '向資工系學會請教樹莓派連校園網路的設定' }] },
  ] },
  { key: 'learn', name: '學習與指導', countLabel: '6 筆・依活動日排序', items: [
    { id: 'flask', title: '樹莓派架網頁伺服器入門', status: ['ok', '第 1 週用得上'], meta: '自學教材・約 3 小時・你會網頁就能上手', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '讀樹莓派架網頁伺服器入門（約 3 小時）', primary: true }] },
    { id: 'debounce', title: 'Arduino 按鈕去彈跳', status: ['ok', '交件前用得上'], meta: '自學影片・約 15 分鐘・避免一次按下算兩票', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '看 Arduino 按鈕去彈跳影片（15 分鐘）' }] },
    { id: 'survey', title: '中立題目設計 10 個原則', status: ['ok', '同學可先讀'], meta: '自學整理・約 30 分鐘', actions: [{ label: '看重點', icon: 'eye', kind: 'info', info: { eyebrow: 'GUIDE', title: '中立題目設計｜重點', lines: ['一題只問一件事，避免引導語', '兩個選項要互斥且說明一樣長', '加上「我還不確定」可降低硬選', '現場投票者不代表全校，報告時要寫清楚'] } }] },
  ], more: [
    { id: 'rpiclass', title: 'GDG on Campus NCU 技術活動', status: ['wait', '活動時間見社群頁'], meta: '全校性技術社群・可問樹莓派與網頁部署', actions: [
      { label: '問能否參加', icon: 'mail', kind: 'draft', draft: 'audit' },
      { label: '看社團資料', icon: 'eye', kind: 'info', info: clubInfo('gdg') },
    ] },
    courseItem('iot', 'IM5032', '*', ['no', '活動後再深入'], '活動後想把投票站做成長期物聯網裝置時參考；授課為施皇嘉老師'),
    courseItem('design', 'GS4504', 'A', ['wait', '通識選修・下學期再看'], '設計思考與行動 APP：把現場活動延伸成長期服務的方法'),
  ] },
  { key: 'equip', name: '設備與材料', countLabel: '6 筆資源', items: [
    { id: 'screen', title: '7 吋螢幕＋HDMI 線', status: ['pending', '等待回覆'], meta: '系學會器材室｜11/27 已寄出詢問・跨系可否借用待確認', actions: [
      { label: '看已寄出', icon: 'eye', kind: 'draft', draft: 'sent' },
      { label: '貼上回覆，重新規劃', icon: 'reply', kind: 'draft', draft: 'reply', primary: true },
    ] },
    { id: 'buttons', title: '大型街機按鈕 ×2', status: ['wait', '報價待詢問'], meta: '校外：集賢科技電子材料型錄（S19）｜價格與庫存須詢問', actions: [
      { label: '詢價草稿', icon: 'mail', kind: 'draft', draft: 'quote' },
      { label: '看商家來源', icon: 'eye', kind: 'info', info: fromSource('S19', { eyebrow: 'STORE / R11', title: '集賢科技｜電子材料型錄', lines: ['公開頁標示電子材料線上型錄。', '型號、費用與庫存須按商品向商家確認。'] }) },
    ] },
    { id: 'laser', title: '機械系 3D 列印實驗室（外殼）', status: ['no', '兩週內來不及確認'], meta: '有 SLA／FDM 使用表・跨系資格與費用待查', actions: [{ label: '改看替代做法', icon: 'eye', kind: 'info', info: { eyebrow: 'ALTERNATIVE', title: '外殼替代做法', lines: ['紙箱＋貼紙外殼：當天完成', '前組剩料的木板外殼可直接改用', '機械系 3D 列印實驗室跨系資格與費用需另外確認（S16），兩週內不建議依賴。'] } }] },
  ], more: [
    { id: 'leftover-btn', title: '前組剩料：大型按鈕 ×4', status: ['ok', '經同意可領'], meta: '雙人反應挑戰機組留下・領取期限 12/20', actions: [{ label: '看交接卡', icon: 'book', kind: 'handoff', project: '05' }] },
    { id: 'daiyang', title: '大洋國際電子材料（中壢）', status: ['wait', '門牌與營業先確認'], meta: '第三方目錄（S20）・出發前先電話確認', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S20', { eyebrow: 'STORE / R12', title: '大洋國際電子材料', lines: ['第三方目錄列為中壢區電子零件零售。', '頁內地址門牌不一致，出發前先確認營業、庫存與報價。'] }) }] },
  ] },
  { key: 'space', name: '空間場地', countLabel: '4 筆資源', items: [
    { id: 'lobby', title: '志道樓一樓大活動室', meta: '課外活動組｜只開放社團、學生自治組織與校內單位申請', ident: true, actions: [
      { label: '幫我填借用單', icon: 'form', kind: 'draft', draft: 'form', primary: true },
      { label: '官方原文', icon: 'file', kind: 'info', info: clubVenueRules('志道樓一樓大活動室') },
    ] },
    { id: 'lakeside', title: '中大湖畔步道', status: ['wait', '戶外擺攤規定待確認'], meta: '人流多・無電源，需自備行動電源', actions: [{ label: '看注意事項', icon: 'eye', kind: 'info', info: { eyebrow: 'OUTDOOR', title: '湖畔步道｜擺攤注意', lines: ['戶外擺攤是否需申請，請先問課外組', '沒有插座，樹莓派與螢幕要用行動電源', '下雨備案：改到室內場地'] } }] },
  ], more: [
    { id: 'library', title: '圖書館團體視聽小區（排練）', status: ['wait', '現行運作待確認'], meta: '3 人以上・可現場借用或線上預約（S17）', actions: [{ label: '看來源', icon: 'eye', kind: 'info', info: fromSource('S17', { eyebrow: 'SPACE / R10', title: '圖書館團體視聽小區', lines: ['公開細則列 3 人以上，可現場借用或線上預約。', '限視聽用途；適合活動前看影片排練，不適合擺攤。'] }) }] },
    { id: 'classroom', title: '課堂試投（通識課 5 分鐘）', status: ['wait', '需授課老師同意'], meta: '適合正式活動前試營運', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '詢問通識課老師能否借 5 分鐘試投' }] },
  ] },
  { key: 'award', name: '競賽與補助', countLabel: '3 筆資源', items: [
    { id: 'sufund', title: 'ideaNCU 創意社群補助', status: ['wait', '115-2 學期初收件'], meta: '每案 NT$6,000 或 10,000・需指導老師｜活動後延續', actions: [{ label: '看補助條件', icon: 'eye', kind: 'info', primary: true, info: ideaGrant }] },
    { id: 'contest', title: 'Microsoft × NCU AI 創新應用主題挑戰賽', status: ['no', '需 AI 應用・12/4 報名'], meta: '報名 12/4 23:59・決賽 12/30｜投票台沒有 AI 功能時不符', actions: [{ label: '看競賽規定', icon: 'eye', kind: 'info', info: aiChallenge }] },
  ], more: [
    { id: 'startup', title: '研發處產學營運中心', status: ['no', '階段不符'], meta: '產學與新創輔導（S22）・活動後有使用數據再看', actions: [{ label: '加入待辦', icon: 'plus', kind: 'todo', todo: '活動後整理參與數據，再看研發處產學營運中心的輔導' }] },
  ] },
  { key: 'exp', name: '作品與經驗', countLabel: '3 筆・來自前組交接卡', items: [
    { id: 'handoff', title: handoffTip.title, meta: handoffTip.meta, actions: [
      { label: '加入我的待辦', icon: 'plus', kind: 'todo', todo: handoffTip.todo, primary: true },
      { label: '看交接卡', icon: 'book', kind: 'handoff', project: '05' },
    ] },
    { id: 'leftover', title: '剩料：木板外殼 ×1、短導線一包', status: ['ok', '經同意可領'], meta: '雙人反應挑戰組留下・領取期限 12/20', actions: [{ label: '列入領取待辦', icon: 'plus', kind: 'todo', todo: '12/20 前向雙人反應挑戰組領取木板外殼' }] },
  ], more: [
    { id: 'lantern', title: '「戶外先問電源」', meta: '2025 秋・光影社 中大夜市互動燈籠', actions: [{ label: '看交接卡', icon: 'book', kind: 'handoff', project: '06' }] },
  ] },
];

const kitNotices = (title: string): Notice[] => [
  { id: 'kit1', category: 'equip', title: '系學會器材室回覆了你的螢幕借用詢問', meta: `${title}・10 分鐘前`, page: 'workbench', target: { key: 'equip', draft: 'reply' } },
  { id: 'kit2', category: 'people', title: '學生會想了解你的活動', meta: '可能共同主辦・1 小時前', page: 'workbench', target: { key: 'people' } },
  { id: 'kit3', category: 'space', title: '12/14 活動要在 12/4 前送課外組場地單', meta: '活動 7 日前（不含例假日）・今天', page: 'workbench', target: { key: 'space' } },
  { id: 'kit4', category: 'space', title: '課外組場地：預約成功仍需活動申請核准', meta: '你的專案正在用這筆資源・昨天', page: 'workbench', target: { key: 'space', draft: 'form' } },
];

const kitBase = {
  budgetCap: '1,500',
  defaults: { deadline: '兩週', budget: 'NT$1,500' },
  team: { group: '一般學生小組・2 人', club: '學生會主辦・2 人' },
  today: {
    key: 'equip' as const, title: '確認 7 吋螢幕與 HDMI 線能否在 12/3 前借到', note: '確認螢幕後，才能在樹莓派上測試即時畫面',
    actions: [
      { kind: 'info' as const, label: '看借用規則', info: screenRules },
      { kind: 'reply' as const, label: '貼上回覆', doneLabel: '看器材室回覆' },
      { kind: 'todo' as const, label: '替代：先用筆電當螢幕', id: 'kit-alt', text: '備案：先用筆電當顯示螢幕測試', source: '設備與材料' },
    ],
  },
  reply: {
    groupKey: 'equip' as const, itemId: 'screen', sentLabel: '11/27 已寄出・系學會器材室',
    sent: '一般學生小組可否在 12/3 前借用 7 吋螢幕和 HDMI 線各 1 組？是否須受訓、可否攜出、需要多少費用或押金？',
    sample: '同學你好，7 吋螢幕和 HDMI 線跨系可借，12/3（四）下午可取件，需押學生證，免費，借期 7 天。',
    status: ['ok', '12/3 可取件'] as ['ok', string], meta: '系學會器材室｜跨系可借・押學生證・免費・借期 7 天',
    ai: '我從回覆擷取到：**跨系可借、12/3 下午可取件、押學生證、免費、借期 7 天**。\n已把「7 吋螢幕＋HDMI 線」改為可借用，今天的第一步換成「12/3 到器材室取件」。',
    pendingFlag: '1 件等回覆',
    today: { title: '12/3 下午到器材室取螢幕與 HDMI 線', note: '取件後就能在樹莓派上測即時畫面；記得帶學生證押件' },
  },
  identities: {
    group: { label: '一般學生小組', status: ['wait', '申請身分待確認'] as ['wait', string], next: '下一步：課外組場地只開放社團、學生自治組織與校內單位申請；請學生會或社團共同主辦。', org: '〔待確認：合作單位〕' },
    club: { label: '學生會主辦', status: ['ok', '可走正式流程'] as ['ok', string], next: '下一步：由學生會在課外組網站預約，活動 7 日前送場地單、3 日前到游藝館登記；檔期與用電仍需查詢。', org: '學生會' },
  },
  textDrafts: {
    club: { subject: '想和學生會合辦校園議題活動', body: '學生會您好，我們是兩位學生，想在 12/14 中午辦一場現場按鈕投票活動，讓同學表達對校園議題的看法。想請問是否有意願共同主辦，並以學生會名義向課外組申請志道樓一樓大活動室？題目可以一起討論。謝謝！\n〔林小安〕' },
    audit: { subject: '詢問 GDG on Campus NCU 近期技術活動', body: '您好，我是資管系二年級的林小安，正在用樹莓派和網頁做校園互動小作品。想請問 GDG on Campus NCU 最近有沒有開放非成員參加的技術活動，或可以請教網頁部署的時段？謝謝！' },
    quote: { subject: '詢問大型街機按鈕報價', body: '您好，想詢問 60mm 大型街機按鈕（含微動開關）×2 是否有現貨？請問單價、含稅總價與最快取貨方式？謝謝！\n〔林小安〕' },
  },
  teacherMail: {
    subject: '請教校園議題投票的題目設計',
    default: `黃老師您好，我們是兩位中大學生，想在 12/14 中午於志道樓一樓大活動室辦一場現場按鈕投票，讓同學表達對一個校園議題的看法。

想請教老師：兩選一的題目要怎麼寫才不會引導作答？另外，現場投票的結果在報告時，應該怎麼說明它的代表性？如果方便，我們可以附上目前的 3 個題目草稿。

謝謝老師。
〔林小安／資管二〕`,
    formal: `黃老師您好：

冒昧來信打擾。我們是國立中央大學的學生，預計於 12/14 中午在志道樓一樓大活動室舉辦一場現場按鈕投票活動，邀請同學針對校園議題表達意見。

懇請老師指點兩項問題：其一，兩選一題目應如何措辭以避免引導作答；其二，現場投票結果於報告時應如何說明其代表性。如蒙同意，我們可另附題目草稿供您參考。

敬祝 教安
〔林小安／資管系二年級〕敬上`,
    short: `老師您好，我們 12/14 要辦現場按鈕投票。想請教：兩選一題目怎麼寫才不會引導作答？現場結果的代表性要怎麼說明？謝謝老師！
〔林小安／資管二〕`,
  },
};

const crunchQuestion = (keep: string) => ({ id: 'crunch', text: '', options: [
  { label: '套用這個調整', reply: '', crunch: true },
  { label: '先不要', reply: keep },
] });

export const vote: Scenario = {
  ...kitBase,
  id: 'vote',
  title: '校園議題投票台',
  deadlineChip: '期限 兩週（12/14 活動）',
  sceneChip: '校內議題活動',
  intro: '我把「{deadline}、{budget} 的{title}」拆成 6 個任務：你負責網頁與樹莓派，同學負責題目與擺攤。下面 6 格是找到的資源。',
  firstQuestion: 'topic',
  afterMustQuestion: 'host',
  questions: [
    { id: 'topic', text: '先確認一件會影響題目與畫面的事：\n**議題要一題定案，還是每天換一題？**', options: [
      { label: '一題定案', reply: '好，題目由同學在第 1–2 天定案，網頁只需要一個即時票數畫面。', nodeNotes: { topic: '一題定案 ✎' }, next: 'host' },
      { label: '每天換一題', reply: '了解。我在網頁任務加了「題目管理頁」，同學可以自己換題，不用改程式。', nodeNotes: { topic: '每天換題 ✎', page: '加題目管理頁 ✎' }, next: 'host' },
      { label: '還不確定', reply: '先以一題定案，活動前一天再決定要不要加題。', nodeNotes: { topic: '先一題 ✎' }, next: 'host' },
    ] },
    { id: 'host', text: '**擺攤由誰主辦？**課外組場地只開放社團、學生自治組織與校內單位申請。', options: [
      { label: '一般學生小組', identity: 'group', reply: '已記錄。一般小組不能直接借課外組場地，空間場地那格建議找學生會共同主辦；湖畔步道可當備案，但戶外擺攤規定要先問課外組。' },
      { label: '學生會主辦', identity: 'club', reply: '已切換為「學生會主辦」，志道樓一樓大活動室的借用單已幫你填好主辦單位；記得活動 7 日前送場地單。' },
      { label: '還沒安排', identity: 'group', reply: '已記錄。我在人才格標出學生會，可以先寄合作詢問。' },
    ] },
    crunchQuestion('好的，維持兩週的原計畫。'),
  ],
  chat: [
    { pattern: /三天|3\s*天|縮短|期限/, question: 'crunch', reply: '如果期限縮成三天：樹莓派改用筆電顯示票數、外殼用紙箱，正式活動先改成課堂試投；擺攤若仍必要，就列為阻礙。' },
    { pattern: /預算|省錢|500|花費/, effect: 'fast', reply: '若要把預算壓在 **NT$500 內**：按鈕改領前組剩料（NT$0）、外殼用紙箱（NT$50），螢幕向器材室借（NT$0），只需印立牌約 NT$150，總計約 **NT$200**。' },
    { pattern: /題目|問卷|議題|中立/, reply: '題目可以先讓同學讀「中立題目設計 10 個原則」，一題只問一件事、兩個選項說明一樣長，再加上「我還不確定」。需要的話我可以幫你寫信請教黃子菱老師（資管系，iTeacher 專長含 survey）。' },
    { pattern: /信|mail|老師|詢問/i, effect: 'mail', reply: '我幫你打開了「人才與合作」格裡寫給黃子菱老師的詢問信，請教題目怎麼問才中立。' },
  ],
  quickPrompts: ['期限縮成 3 天會怎樣？', '怎麼把預算壓到 500 元內？', '議題題目怎麼問才中立？'],
  crunch: {
    toggle: '若改 3 天', chip: '期限 3 天（急件重排）',
    nodeNotes: { server: '改用筆電 ✎', trial: '課堂試投 ✎', event: '3 天後 ✎' },
    aiOn: '已切換為 **3 天急件重排**：票數改用筆電顯示、外殼用紙箱，正式活動先改成課堂試投；若擺攤仍是必要條件，場地格保留「擺攤場地未確認」阻礙。',
    aiOff: '已還原為 **兩週計畫**，恢復樹莓派現場投票站與 12/14 擺攤。',
  },
  approaches: [
    { id: 'fast', badge: '用現有資源・快速', title: '方案 A：樹莓派現場投票站', summary: 'Arduino 讀兩顆大按鈕、樹莓派跑計票網頁並接 7 吋螢幕，現場即時看到票數。', knownCost: 'NT$350（大按鈕 ×2、外殼材料、立牌）', pendingQuote: '無待報價項目', timeNeeded: '約 8–10 天', risk: '螢幕需等器材室回覆', nodeId: 'server', boardNote: '樹莓派＋螢幕', estimate: 'NT$350' },
    { id: 'durable', badge: '最省事・備案', title: '方案 B：筆電＋線上表單', summary: '筆電直接顯示票數，現場改掃 QR 填線上表單，按鈕只當吸睛裝置。', knownCost: 'NT$150（立牌）', pendingQuote: '無待報價項目', timeNeeded: '約 5 天', risk: '現場互動感較弱，參與率可能較低', nodeId: 'server', boardNote: '筆電顯示', estimate: 'NT$150' },
  ],
  flow: [
    { id: 'goal', title: '校園議題投票台', note: '專案目標', res: [], goal: true },
    { id: 'topic', title: '確認議題與題目', note: '第 1–2 天・同學', res: ['people', 'learn'] },
    [
      { id: 'button', title: '按鈕讀取', note: 'Arduino', res: ['equip', 'learn', 'exp'] },
      { id: 'server', title: '計票伺服器', note: '樹莓派', res: ['equip', 'learn', 'people'] },
      { id: 'page', title: '票數網頁', note: '你・可同時進行', res: ['learn', 'people'] },
    ],
    { id: 'trial', title: '試營運', note: '第 2 週', res: ['space', 'people'] },
    { id: 'event', title: '正式活動', note: '12/14', res: ['space', 'award'] },
  ],
  form: { venue: '志道樓一樓大活動室', name: '校園議題投票站', date: '2026/12/14（一）11:00–14:00', people: '約 150 人（流動）', setup: '桌子 1 張、插座 1 組、立牌 1 個', fileName: '志道樓大活動室借用申請草稿.txt' },
  notifications: kitNotices('校園議題投票台'),
  matching: kitMatching('vt', '校園議題投票台'),
  resourceGroups: kitGroups({ title: '「先用鍵盤跑通計票，再換成實體按鈕」', meta: '2026 春・電機系 雙人反應挑戰機｜附判定程式、測試紀錄', todo: '先用鍵盤跑通計票，再換成實體按鈕' }),
  boardPost: {
    team: '林〇〇等 2 人',
    summary: '12/14 中午在志道樓辦現場按鈕投票；找活動當天能幫忙顧攤 2 小時的同學。',
    tags: [{ category: 'people', label: '活動顧攤' }, { category: 'space', label: '擺攤場地' }],
    date: '12/14', members: 2, targetMembers: 3, collaboration: 'help', commitment: '短時協助，活動當天約 2 小時',
    goal: '讓同學用兩顆實體按鈕，為一個校園議題投票並即時看到結果。', outcome: '一座現場投票站、票數網頁與活動參與紀錄。',
    progress: '題目設計中，正在確認螢幕借用與擺攤場地。',
    steps: [{ title: '確認議題與題目', done: false }, { title: '按鈕讀取與計票伺服器', done: false }, { title: '票數網頁', done: false }, { title: '試營運', done: false }, { title: '12/14 正式活動', done: false }],
    existingResources: ['Arduino 控制板、樹莓派、筆電', '網頁製作能力', '問卷設計與活動企劃能力'],
    helpNeeded: '12/14 中午幫忙顧攤 2 小時，引導同學投票。',
    resourceCounts: { people: 5, learn: 5, equip: 5, space: 4, award: 3, exp: 3 },
  },
  seedTodos: [
    { id: 'seed-screen', text: '確認 7 吋螢幕能否在 12/3 前借到', source: '今天先做' },
    { id: 'seed-topic', text: '同學：草擬 3 個校園議題題目', source: '確認議題與題目' },
  ],
};

export const reaction: Scenario = {
  ...vote,
  id: 'reaction',
  title: '雙人反應挑戰',
  deadlineChip: '期限 兩週（12/14 挑戰賽）',
  sceneChip: '校內挑戰賽',
  intro: '我把「{deadline}、{budget} 的{title}」拆成 6 個任務：你負責排行榜網頁與樹莓派，同學負責挑戰賽規則與擺攤。',
  firstQuestion: 'tie',
  questions: [
    { id: 'tie', text: '先確認一件會影響判定程式的事：\n**兩人幾乎同時按下時要怎麼判？**', options: [
      { label: '算平手', reply: '好，判定規則設為「相差 10 毫秒內算平手」，我在判定任務加了平手測試案例。', nodeNotes: { judge: '10ms 內平手 ✎' }, next: 'host' },
      { label: '一定分勝負', reply: '了解。改用時間戳記比較，並加上「燈亮前按下算犯規」。', nodeNotes: { judge: '時間戳記判定 ✎' }, next: 'host' },
      { label: '還不確定', reply: '先以平手處理，試玩時再請同學觀察玩家感受。', nodeNotes: { judge: '先算平手 ✎' }, next: 'host' },
    ] },
    ...vote.questions.filter(question => question.id !== 'topic'),
  ],
  approaches: [
    { ...vote.approaches[0], title: '方案 A：樹莓派排行榜', summary: 'Arduino 讀雙按鈕與燈號、樹莓派跑排行榜網頁並接 7 吋螢幕，現場即時更新。' },
    { ...vote.approaches[1], title: '方案 B：筆電顯示排行榜', summary: '筆電直接跑判定與排行榜，省去樹莓派設定；適合時間不夠時使用。' },
  ],
  flow: [
    { id: 'goal', title: '雙人反應挑戰', note: '專案目標', res: [], goal: true },
    { id: 'rule', title: '確認挑戰規則', note: '第 1–2 天・同學', res: ['people', 'exp'] },
    [
      { id: 'button', title: '雙按鈕與燈號', note: 'Arduino', res: ['equip', 'learn', 'exp'] },
      { id: 'judge', title: '判定與計分', note: '可同時進行', res: ['learn', 'exp'] },
      { id: 'server', title: '排行榜網頁', note: '你・樹莓派', res: ['equip', 'learn', 'people'] },
    ],
    { id: 'trial', title: '試玩', note: '第 2 週', res: ['space', 'people'] },
    { id: 'event', title: '挑戰賽', note: '12/14', res: ['space', 'award'] },
  ],
  form: { ...vote.form!, name: '雙人反應挑戰賽' },
  notifications: kitNotices('雙人反應挑戰'),
  matching: kitMatching('rx', '雙人反應挑戰'),
  resourceGroups: kitGroups({ title: '「先用鍵盤跑通判定，再換成實體按鈕」', meta: '2026 春・電機系 雙人反應挑戰機｜附判定程式、同時按壓測試', todo: '先用鍵盤跑通判定，再換成實體按鈕' }),
  boardPost: { ...vote.boardPost, summary: '12/14 中午辦雙人反應挑戰賽；找活動當天能幫忙主持與顧攤的同學。', goal: '燈亮後讓兩位同學比誰先按，網頁即時更新排行榜。', outcome: '一座雙人挑戰機、排行榜網頁與活動紀錄。' },
  seedTodos: [
    { id: 'seed-screen', text: '確認 7 吋螢幕能否在 12/3 前借到', source: '今天先做' },
    { id: 'seed-rule', text: '同學：寫好挑戰賽規則與獎勵', source: '確認挑戰規則' },
  ],
};

export const quiz: Scenario = {
  ...vote,
  id: 'quiz',
  title: '校園知識闖關站',
  deadlineChip: '期限 兩週（12/14 闖關活動）',
  sceneChip: '社團闖關活動',
  intro: '我把「{deadline}、{budget} 的{title}」拆成 6 個任務：你負責題庫網頁與樹莓派，同學負責出題與闖關路線。',
  firstQuestion: 'stations',
  questions: [
    { id: 'stations', text: '先確認一件會影響人力與場地的事：\n**3 個關卡要放在同一區，還是分散在校園？**', options: [
      { label: '同一區', reply: '好，3 關放在志道樓一樓大活動室同一區，只需要 2 位工作人員。', nodeNotes: { route: '同一區 3 關 ✎' }, next: 'host' },
      { label: '分散在校園', reply: '了解。我把路線改成志道樓、圖書館、中大湖畔各一關，並把「找工作人員」列為必要任務。', nodeNotes: { route: '校園 3 點 ✎' }, next: 'host' },
      { label: '還不確定', reply: '先以同一區為底線，試營運後再決定要不要分散。', nodeNotes: { route: '先同一區 ✎' }, next: 'host' },
    ] },
    ...vote.questions.filter(question => question.id !== 'topic'),
  ],
  approaches: [
    { ...vote.approaches[0], title: '方案 A：樹莓派題庫＋亮燈', summary: '樹莓派當題庫伺服器，同學掃 QR 答題，答對時 Arduino 亮燈並記點。', knownCost: 'NT$800（LED、QR 立牌 ×3、小獎品）', estimate: 'NT$800' },
    { ...vote.approaches[1], title: '方案 B：線上表單闖關', summary: '改用線上表單出題，現場只放 QR 立牌，不做亮燈。', knownCost: 'NT$300（QR 立牌 ×3）', estimate: 'NT$300' },
  ],
  flow: [
    { id: 'goal', title: '校園知識闖關站', note: '專案目標', res: [], goal: true },
    { id: 'topic', title: '設計題目與關卡', note: '第 1–3 天・同學', res: ['people', 'learn'] },
    [
      { id: 'server', title: '掃碼答題頁', note: '你・樹莓派', res: ['equip', 'learn', 'people'] },
      { id: 'button', title: '答對亮燈', note: 'Arduino', res: ['equip', 'learn', 'exp'] },
      { id: 'route', title: '闖關路線', note: '同學・可同時進行', res: ['space', 'people'] },
    ],
    { id: 'trial', title: '試營運', note: '第 2 週', res: ['space', 'people'] },
    { id: 'event', title: '闖關活動', note: '12/14', res: ['space', 'award'] },
  ],
  form: { ...vote.form!, name: '校園知識闖關站', setup: '桌子 3 張、插座 1 組、QR 立牌 3 個' },
  notifications: kitNotices('校園知識闖關站'),
  matching: kitMatching('qz', '校園知識闖關站'),
  resourceGroups: kitGroups({ title: '「先用一關跑通，再擴成三關」', meta: '2026 春・電機系 雙人反應挑戰機｜分段測試的做法可參考', todo: '先用一關跑通答題與亮燈，再擴成三關' }),
  boardPost: { ...vote.boardPost, summary: '12/14 辦校園知識闖關活動；找能顧關卡 2 小時的同學。', goal: '讓同學掃碼答題、答對亮燈集點，走完 3 個關卡。', outcome: '3 個關卡的闖關原型、題庫網頁與活動紀錄。' },
  seedTodos: [
    { id: 'seed-screen', text: '確認 7 吋螢幕能否在 12/3 前借到', source: '今天先做' },
    { id: 'seed-quiz', text: '同學：每關各出 5 題校園知識題', source: '設計題目與關卡' },
  ],
};
