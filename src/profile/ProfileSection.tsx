/**
 * 個人檔案七大分類章節定義與共用外框（供檢視模式、編輯模式與側欄目錄錨點共用）
 */
import type { ReactNode } from 'react';

export const profileSections = [
  ['about', 'ABOUT ME', '基本資料'], ['skills', 'SKILL SET', '專業能力'], ['interests', 'INTERESTS', '興趣與目標'],
  ['collaboration', 'COLLABORATION', '合作偏好'], ['resources', 'RESOURCES', '個人資源'], ['experience', 'EXPERIENCE', '經歷與作品'], ['notes', 'NOTES', '備註'],
] as const;
export default function ProfileSection({ index, children }: { index: number; children: ReactNode }) {
  const [id, english, title] = profileSections[index];
  return <section id={`profile-${id}`} className="profile-section" aria-labelledby={`profile-heading-${id}`}><header><h2 id={`profile-heading-${id}`}><span>{String(index + 1).padStart(2, '0')}</span>{title}</h2><span>{english}</span></header>{children}</section>;
}
