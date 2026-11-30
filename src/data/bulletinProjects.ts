export type ResourceCategory = 'people' | 'learn' | 'equip' | 'space' | 'award' | 'exp';
export const resourceCategories: Record<ResourceCategory, string> = {
  people: '人才與合作', learn: '學習與指導', equip: '設備與材料',
  space: '空間場地', award: '競賽與補助', exp: '作品與經驗',
};
export type ResourceTag = { category: ResourceCategory; label: string };

type ProjectBase = {
  id: string;
  title: string;
  team: string;
  summary: string;
  tags: ResourceTag[];
  date: string;
  members: number;
};
export type OpenProject = ProjectBase & {
  status: 'open';
  targetMembers: number;
  mine: boolean;
  collaboration: 'team' | 'help';
  commitment: string;
  goal: string;
  outcome: string;
  progress: string;
  steps: { title: string; done: boolean }[];
  existingResources: string[];
  helpNeeded: string;
  resourceCounts?: Partial<Record<ResourceCategory, number>>;
  /** Hard requirements the matching program checks (year, weekly hours, deadline). */
  conditions?: string[];
};
export type ClosedProject = ProjectBase & {
  status: 'closed';
  outcome: string;
  handoff: {
    used: string;
    challenge: string;
    improve: string;
    conditions: string;
    attachments: string[];
    checkedAt: string;
    remaining: string;
  };
};
export type BulletinProject = OpenProject | ClosedProject;

// All projects, people, dates and resource availability below are fictional demo data.
export const bulletinProjects: BulletinProject[] = [
  {
    id: '01', status: 'open', title: '校園議題投票台', team: '資管系小組', mine: false,
    summary: '兩顆按鈕投票，網頁即時顯示票數。單區計票已完成，下一步進行擺放測試。',
    tags: [{ category: 'people', label: '前端網頁' }, { category: 'equip', label: '按鈕接線檢查' }, { category: 'space', label: '擺放地點' }],
    date: '12/12', members: 3, targetMembers: 4, collaboration: 'team', commitment: '每週約 2 小時，持續至 12/12 展示',
    goal: '讓路過的同學用兩顆實體按鈕，表達對校園議題的選擇。',
    outcome: '一座可操作的雙選項投票台，以及同步呈現累積票數的網頁。',
    progress: '單區按鈕讀取與計票已完成；目前準備確認展示位置與整合網頁。',
    steps: [{ title: '確認議題與雙選項互動方式', done: true }, { title: '完成按鈕接線、單區讀取與計票', done: true }, { title: '串接前端票數畫面並檢查連續按壓', done: false }, { title: '確認擺放地點、進行現場測試', done: false }, { title: '完成整合測試與成果展示', done: false }],
    existingResources: ['雙按鈕試作模型', '可讀取按鍵的控制板', '單區計票程式與測試紀錄'],
    helpNeeded: '協助製作即時票數網頁、檢查按鈕去彈跳與接線，並一起尋找合適的展示位置。',
    resourceCounts: { people: 3, learn: 2, equip: 4, space: 2, award: 1, exp: 2 },
  },
  {
    id: '02', status: 'open', title: '敲擊式互動展板', team: '林小安等 2 人', mine: true,
    summary: '單區亮燈已完成，需要協助檢查多區觸發問題。',
    tags: [{ category: 'equip', label: '多區觸發除錯' }, { category: 'space', label: '成果展場地' }],
    date: '12/11', members: 2, targetMembers: 3, collaboration: 'help', commitment: '短時技術協助，約 30 分鐘',
    goal: '讓觀眾敲擊展板不同區域時，對應的燈光能獨立回應。',
    outcome: '可穩定辨識多區敲擊的互動展板，以及一份觸發測試清單。',
    progress: '單區感測與亮燈已完成；多區同時觸發時仍會發生誤判。',
    steps: [{ title: '製作單區感測試片', done: true }, { title: '完成單區亮燈程式', done: true }, { title: '檢查線長、接地與觸發門檻', done: false }, { title: '逐區與同時敲擊測試', done: false }, { title: '確認成果展場地並完成安裝', done: false }],
    existingResources: ['壓電感測片與控制板', '單區亮燈程式', '紙板展板與初步接線圖'],
    helpNeeded: '請協助檢查多區感測的線路干擾，陪同完成一次逐區觸發測試，預計約 30 分鐘。',
    resourceCounts: { people: 5, learn: 8, equip: 6, space: 4, award: 3, exp: 4 },
  },
  {
    id: '03', status: 'open', title: '社團成果展 AR 導覽', team: '攝影社', mine: false,
    summary: '用手機掃描海報查看作品介紹，目前需要 Unity 與 3D 建模人才。',
    tags: [{ category: 'learn', label: 'Unity' }, { category: 'people', label: '3D 建模' }, { category: 'award', label: '補助申請' }],
    date: '12/20', members: 4, targetMembers: 5, collaboration: 'team', commitment: '每週約 3 小時，展前安排一次現場測試',
    goal: '讓成果展的攝影海報成為入口，透過手機呈現作品背後的故事。',
    outcome: '三張可辨識的 AR 展示海報、作品介紹場景與手機操作說明。',
    progress: '作品與介紹文字已整理完成，正在測試圖像辨識與場景載入。',
    steps: [{ title: '選定展示作品與導覽腳本', done: true }, { title: '完成海報辨識初步測試', done: true }, { title: '建立 Unity 場景與輕量 3D 模型', done: false }, { title: '整理補助需求與申請資料', done: false }, { title: '測試不同手機與現場光線', done: false }],
    existingResources: ['三組作品影像與介紹文字', '初版海報', '社團測試手機與展示規劃'],
    helpNeeded: '協助 Unity 場景整合或製作輕量模型；也歡迎協助整理成果展補助申請資料。',
    resourceCounts: { people: 2, learn: 5, equip: 1, space: 1, award: 2, exp: 1 },
  },
  {
    id: '04', status: 'open', title: '宿舍二手物交換小站', team: '經濟系小組', mine: false,
    summary: '期末在宿舍區辦兩天二手交換活動，需要場地與宣傳協助。',
    tags: [{ category: 'space', label: '擺攤空間' }, { category: 'people', label: '行銷宣傳' }],
    date: '12/18', members: 2, targetMembers: 4, collaboration: 'team', commitment: '籌備每週約 2 小時，活動兩天可輪班',
    goal: '讓宿舍閒置物品找到新主人，降低期末搬離時的丟棄量。',
    outcome: '兩天的實體交換活動、物品分類指引與活動成果紀錄。',
    progress: '交換規則與物品分類已完成草案，尚待確認場地與宣傳排程。',
    steps: [{ title: '訂定交換規則與可收物品範圍', done: true }, { title: '製作物品分類與登記草稿', done: true }, { title: '洽詢宿舍區場地與桌椅', done: false }, { title: '完成宣傳圖與社群公告', done: false }, { title: '活動執行、剩餘物處理與紀錄', done: false }],
    existingResources: ['交換活動規則草案', '物品登記表', '兩位籌備成員與宣傳文案初稿'],
    helpNeeded: '一起確認可擺攤的空間、製作社群宣傳素材，或協助活動當日分類與輪班。',
    resourceCounts: { people: 2, learn: 1, equip: 1, space: 3, award: 0, exp: 2 },
  },
  {
    id: '05', status: 'closed', title: '雙人反應挑戰機', team: '2026 春・電機系',
    summary: '先用鍵盤跑通判定，再換實體按鈕，最後測試幾乎同時按下的情況。',
    tags: [{ category: 'exp', label: '交接卡' }, { category: 'equip', label: '控制板借用' }, { category: 'equip', label: '剩料' }],
    date: '2026/05', members: 3,
    outcome: '完成可供雙人挑戰的反應時間裝置，包含燈號提示、搶按判定與結果顯示。',
    handoff: {
      used: '控制板、兩顆大型按鈕、LED 燈與木板外殼。先用鍵盤驗證判定程式，再接上實體按鈕；設備借用流程另整理為示例。',
      challenge: '兩人幾乎同時按下時，原本的判定順序會偏向先讀取的按鈕；另外，按鈕彈跳也會產生重複訊號。',
      improve: '先寫好同時按壓與誤觸的測試案例，以時間戳記判定，再逐顆加入硬體並測試去彈跳；最後才固定外殼。',
      conditions: '適合有基礎程式與控制板接線經驗的小組，以室內、低電壓的按鈕互動原型為前提。',
      attachments: ['接線圖.pdf', '材料清單.csv', '雙按鈕測試紀錄.pdf', '控制板借用經驗.md'],
      checkedAt: '2026/05/30', remaining: '示例剩料：按鈕、短導線與木板邊料。僅作 Demo，不代表目前可領取。',
    },
  },
  {
    id: '06', status: 'closed', title: '中大夜市互動燈籠', team: '2025 秋・光影社',
    summary: '戶外展出先確認場地電源，燈條防水預留兩天測試。',
    tags: [{ category: 'exp', label: '交接卡' }, { category: 'space', label: '場地申請範例' }],
    date: '2025/12', members: 5,
    outcome: '製作一組能隨觀眾靠近改變燈光的燈籠，完成夜間展示及拆場紀錄。',
    handoff: {
      used: '低電壓 LED 燈條、距離感測器、控制板與燈籠骨架；先以室內桌面原型確認互動，再帶至戶外測試。',
      challenge: '原先規劃的位置距離電源過遠，延長線路徑又與人流交錯；燈條接頭遇濕也需要重新處理。',
      improve: '場勘時先畫出電源與人流路徑，向場地管理單位確認供電方式；防水與夜間亮度至少預留兩天測試。',
      conditions: '適合短期戶外展覽規劃參考；現場供電、天候與使用規範需向管理單位重新確認。',
      attachments: ['場地申請範例.pdf', '燈籠材料清單.csv', '戶外測試紀錄.pdf', '電源配置示意.pdf'],
      checkedAt: '2025/12/22', remaining: '示例資源：燈籠骨架尺寸與燈條裁切紀錄；不提供實際器材借用。',
    },
  },
  {
    id: '07', status: 'closed', title: '校園植物 QR 解說牌', team: '2025 秋・生科系',
    summary: '解說內容先給老師審閱，掛牌前先詢問總務處。',
    tags: [{ category: 'exp', label: '交接卡' }, { category: 'learn', label: '網頁模板' }],
    date: '2025/11', members: 2,
    outcome: '完成一組植物介紹網頁與 QR 解說牌原型，整理內容審閱及掛牌前的確認流程。',
    handoff: {
      used: '靜態網頁模板、QR Code、植物照片與耐候標牌。以手機掃描測試文字大小，再製作實體樣牌。',
      challenge: '植物俗名與學名需要反覆核對；原先選的固定方式也未確認是否符合校園植栽管理規範。',
      improve: '先請老師審閱內容並記錄圖片授權，再向總務處確認可放置位置與固定方式，核可後才批次印製。',
      conditions: '適合靜態資訊導覽，須有植物知識審閱者；使用照片、文字及校園空間前應另行確認授權與申請。',
      attachments: ['植物解說網頁模板.zip', '內容審閱清單.pdf', '樣牌尺寸圖.pdf'],
      checkedAt: '2025/11/28', remaining: '示例資源：網頁模板與樣牌尺寸；沒有可下載的真實檔案或可領材料。',
    },
  },
  {
    id: '08', status: 'closed', title: 'LED 敲擊互動牆', team: '2026 春・光影社',
    summary: '先測一區，確認穩定再擴到多區；每擴一區就重跑一次測試清單。',
    tags: [{ category: 'exp', label: '交接卡' }, { category: 'equip', label: '壓電感測片' }, { category: 'space', label: '展覽室試展' }],
    date: '2026/05', members: 4,
    outcome: '完成四區敲擊即亮燈的互動牆，於社團成果展展出兩天。',
    handoff: {
      used: '系學會器材室控制板 ×2、壓電片 ×8，先用紙板試作單區，穩定後改用椴木板製作四區展板。',
      challenge: '多區同時敲擊會互相干擾，花了 4 天才找到是感測線太長、未共地造成誤觸發。',
      improve: '先測一區、確認穩定再擴到多區；每擴一區就重跑一次測試清單，並把線長控制在 30 公分內。',
      conditions: '適合室內、低電壓的敲擊互動展板；借用器材與展覽場地前請先確認申請身分。',
      attachments: ['接線圖.pdf', '材料清單.csv', '多區測試紀錄.pdf', '場地申請範例.pdf'],
      checkedAt: '2026/05/30', remaining: '示例剩料：LED 燈條 ×2（雙人反應挑戰組另留）。僅作 Demo，不代表目前可領取。',
    },
  },
  {
    id: '09', status: 'closed', title: '羽球自動發球機', team: '2025・機械系專題',
    summary: '先做單輪驗證轉速與落點，再升級雙輪做出旋轉；馬達選型先算再買。',
    tags: [{ category: 'exp', label: '交接卡' }, { category: 'equip', label: '鋁擠型剩料' }, { category: 'learn', label: '馬達選型' }],
    date: '2025/06', members: 3,
    outcome: '完成可調頻率的單輪羽球發球機，並在系上成果展供觀眾試打。',
    handoff: {
      used: '鋁擠型 20×20 骨架、無刷馬達 ×2、3D 列印輪座，先用單輪驗證轉速，再試做雙輪。',
      challenge: '一開始馬達扭力估太小，換了兩次馬達；雙輪轉速差太大時落點很不穩定。',
      improve: '先用公式估算轉速與扭力再買馬達；單輪穩定後才做雙輪，每次只改一個變數並記錄落點。',
      conditions: '適合一學期以上、有指導老師的機構專題；使用工廠前需完成安全講習。',
      attachments: ['馬達選型表.xlsx', '機構草圖.pdf', '落點測試影片清單.pdf'],
      checkedAt: '2025/06/30', remaining: '示例剩料：鋁擠型 20×20 ×4、無刷馬達 ×1。僅作 Demo。',
    },
  },
  {
    id: '10', status: 'closed', title: '客語繪本有聲導讀', team: '2025・客家系＋資工系',
    summary: '先用 10 篇短文做原型，比整本書可行；母語者錄音比合成語音更自然。',
    tags: [{ category: 'exp', label: '交接卡' }, { category: 'learn', label: '客語語料' }, { category: 'people', label: '跨系組隊' }],
    date: '2025/12', members: 4,
    outcome: '完成 10 篇客語短文的有聲導讀原型，並訪談 8 位客語初學者。',
    handoff: {
      used: '客家學院錄音間、10 篇自編短文、拼音標註表；網頁由資工系隊友製作。',
      challenge: '一開始想做整本繪本，兩週只完成 3 頁；不同腔調的拼音標註也來回修改多次。',
      improve: '先確定腔調與拼音方案，再從 10 篇短文做起；第一週就找到技術隊友，分工會順很多。',
      conditions: '適合短期提案或競賽原型；語料與錄音的使用需先取得授權並標註出處。',
      attachments: ['客語短文語料表.xlsx', '使用者訪談紀錄.pdf', '錄音流程說明.pdf'],
      checkedAt: '2025/12/20', remaining: '示例資源：30 篇已標拼音的短文語料，使用需標註出處。僅作 Demo。',
    },
  },
];