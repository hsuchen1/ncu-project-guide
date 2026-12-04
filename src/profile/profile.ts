/**
 * 個人檔案資料型別、欄位格式驗證、完整度計算與白名單儲存序列化工具
 */
export type ExperienceKind = 'project' | 'competition' | 'activity';
export type Experience = { id: string; kind: ExperienceKind; title: string; description: string };
export type PortfolioItem = { id: string; title: string; description: string; url: string };
export type ProfileLink = { id: string; label: string; url: string };
export type Profile = {
  grade?: string; name: string; department: string; email: string; contact: string; bio: string;
  skills: string[]; tools: string[]; interests: string[];
  availability: '' | 'open' | 'closed';
  weeklyHours: string; startDate: string; endDate: string;
  equipment: string[]; software: string[];
  experiences: Experience[]; portfolio: PortfolioItem[]; links: ProfileLink[]; notes: string;
};

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
export function isHttpUrl(value: string) {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !!url.hostname && !url.username && !url.password; }
  catch { return false; }
}

/** 驗證個人檔案必填項目、Email、日期起迄順序與 HTTP(S) 外部連結格式，回傳欄位錯誤表。 */
export function validateProfile(profile: Profile): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!profile.name.trim()) errors.name = '請填寫姓名／暱稱';
  if (!profile.department.trim()) errors.department = '請填寫系所';
  if (!isEmail(profile.email.trim())) errors.email = '請填寫有效的電子郵件格式';
  if (!['open', 'closed'].includes(profile.availability)) errors.availability = '請選擇是否開放合作';
  if (profile.startDate && !isDate(profile.startDate)) errors.startDate = '請填寫有效的起始日期';
  if (profile.endDate && !isDate(profile.endDate)) errors.endDate = '請填寫有效的結束日期';
  if (profile.startDate && profile.endDate && profile.endDate < profile.startDate) errors.endDate = '結束日不得早於起始日';
  profile.portfolio.forEach(entry => {
    if (entry.url && !isHttpUrl(entry.url)) errors[`portfolio-${entry.id}`] = '作品連結僅接受有效的 HTTP／HTTPS 網址';
  });
  profile.links.forEach(entry => {
    if (entry.url && !isHttpUrl(entry.url)) errors[`link-${entry.id}`] = '連結僅接受有效的 HTTP／HTTPS 網址';
  });
  return errors;
}

/** 計算 6 項關鍵個人資料的填寫完整度百分比，並回傳尚未補齊欄位的引導提示。 */
export function profileCompletion(profile: Profile) {
  const checks = [
    { filled: !!profile.name.trim(), hint: '填寫姓名／暱稱。' },
    { filled: !!profile.department.trim(), hint: '填寫你的系所。' },
    { filled: isEmail(profile.email.trim()), hint: '填寫有效格式的電子郵件。' },
    { filled: ['open', 'closed'].includes(profile.availability), hint: '選擇是否開放合作。' },
    { filled: profile.skills.length > 0, hint: '新增你的技能，讓 AI 更了解你能完成哪些任務。' },
    { filled: profile.interests.length > 0, hint: '新增感興趣的領域，讓未來的專案建議更貼近你的目標。' },
  ];
  return { percent: Math.round(checks.filter(check => check.filled).length / checks.length * 100), hints: checks.filter(check => !check.filled).map(check => check.hint) };
}

// Validate and whitelist persisted data. Unknown fields (including credentials) are discarded.
export function parseProfile(value: unknown): Profile | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const strings = ['name', 'department', 'email', 'contact', 'bio', 'weeklyHours', 'startDate', 'endDate', 'notes'] as const;
  if (strings.some(key => typeof data[key] !== 'string' || (data[key] as string).length > 5000)) return null;
  const arrays = ['skills', 'tools', 'interests', 'equipment', 'software'] as const;
  if (arrays.some(key => !Array.isArray(data[key]) || data[key].length > 50 || data[key].some(item => typeof item !== 'string' || !item.trim() || item.length > 80))) return null;
  if (!['', 'open', 'closed'].includes(String(data.availability))) return null;
  const validRows = (rows: unknown, fields: string[]) => Array.isArray(rows) && rows.length <= 50 && rows.every(row => row && typeof row === 'object' && fields.every(key => typeof row[key] === 'string' && row[key].length <= 5000)) && new Set(rows.map(row => row.id)).size === rows.length;
  if (!validRows(data.experiences, ['id', 'kind', 'title', 'description']) || !validRows(data.portfolio, ['id', 'title', 'description', 'url']) || !validRows(data.links, ['id', 'label', 'url'])) return null;
  const experiences = (data.experiences as Experience[]).map(({ id, kind, title, description }) => ({ id, kind, title, description }));
  if (experiences.some(entry => !['project', 'competition', 'activity'].includes(entry.kind))) return null;
  const profile: Profile = {
    ...Object.fromEntries(strings.map(key => [key, data[key]])) as Pick<Profile, typeof strings[number]>,
    ...Object.fromEntries(arrays.map(key => [key, [...new Set((data[key] as string[]).map(item => item.trim()))]])) as Pick<Profile, typeof arrays[number]>,
    ...(typeof data.grade === 'string' && /^[1-6]$/.test(data.grade) ? { grade:data.grade } : {}),
    availability: data.availability as Profile['availability'],
    experiences,
    portfolio: (data.portfolio as PortfolioItem[]).map(({ id, title, description, url }) => ({ id, title, description, url })),
    links: (data.links as ProfileLink[]).map(({ id, label, url }) => ({ id, label, url })),
  };
  if (Object.keys(validateProfile(profile)).length) return null;
  return profile;
}

// Keep the existing storage key; upgrade only this profile's payload in place.
// v1 fields that are no longer approved are dropped by parseProfile's whitelist.
export const PROFILE_STORAGE_VERSION = 2;
export function parseStoredProfile(value: unknown): Profile | null {
  if (!value || typeof value !== 'object') return null;
  const stored = value as Record<string, unknown>;
  return stored.version === 1 || stored.version === PROFILE_STORAGE_VERSION ? parseProfile(stored.profile) : null;
}
export const profileEnvelope = (profile: Profile) => ({ version: PROFILE_STORAGE_VERSION, profile });
