import type { Profile } from '../profile/profile';

export const mockProfile: Profile = {
  name: '林小安', department: '資訊管理學系', email: 'demo.ncu.student@example.com', contact: '',
  bio: '喜歡 AI 應用、網頁開發與校園創新，希望透過跨領域合作，將有趣的點子實際做出來。',
  skills: ['Python', 'React', 'SQL', 'UI/UX 設計', '資料分析'], tools: ['VS Code', 'GitHub', 'Figma', 'Canva'],
  interests: ['人工智慧', '智慧校園', 'IoT', '黑客松'],
  availability: 'open', weeklyHours: '6–8 小時', startDate: '2026-12-01', endDate: '2027-01-15',
  equipment: ['筆記型電腦', 'Arduino Uno ×1', '麵包板 ×1', 'LED 與按鈕模組'],
  software: ['VS Code', 'Google Workspace', 'Figma 免費版', 'GitHub'],
  experiences: [
    { id: 'demo-project', kind: 'project', title: '校園議題投票台', description: '負責前端網頁及即時計票畫面。' },
    { id: 'demo-competition', kind: 'competition', title: '校園 AI 創新提案競賽', description: '負責需求分析與前端原型。' },
    { id: 'demo-activity', kind: 'activity', title: '校園科技工作坊', description: '參與基礎 Arduino 實作。' },
  ],
  portfolio: [{ id: 'demo-portfolio', title: '校園議題投票台 Demo', description: '虛擬展示作品，暫未提供外部連結。', url: '' }],
  links: [], notes: '平日晚間及週末較方便合作，希望優先參與具有明確實作目標的專案。',
};

// Second demo login (test2): the classmate who receives the Hakka-reader invitation.
// Kept in memory only, so it never touches the stored profile of the main demo account.
export const partnerProfile: Profile = {
  name: '陳柏宇', department: '資訊工程學系', email: 'partner.ncu.student@example.com', contact: '',
  bio: '資工系二年級，喜歡用 AI 做語言相關的應用，想找跨領域的隊友一起參加競賽。',
  skills: ['Python', 'FastAPI', 'Azure AI 服務', 'React'], tools: ['VS Code', 'GitHub', 'Postman'],
  interests: ['語言科技', '人工智慧', '黑客松'],
  availability: 'open', weeklyHours: '6 小時', startDate: '2026-12-01', endDate: '2027-01-31',
  equipment: ['筆記型電腦'], software: ['VS Code', 'Azure for Students'],
  experiences: [
    { id: 'partner-project', kind: 'project', title: '課程助教聊天機器人', description: '用 Python 串接語言模型 API，回答課程常見問題。' },
  ],
  portfolio: [], links: [], notes: '平日晚上可以線上討論。',
};
