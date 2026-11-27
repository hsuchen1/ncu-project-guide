import { useEffect, useState } from 'react';
import { LockKeyhole, Pencil, Clock3, ArrowUpRight, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { profileCompletion, validateProfile, type Profile } from './profile';
import ProfileSection, { profileSections } from './ProfileSection';
import ProfileEditor from './ProfileEditor';
import './profile.css';

export const cooperationLabels = { '': '尚未填寫', help: '短時技術協助', team: '正式專案組隊', both: '短時技術協助與正式組隊皆可' };

export function ProfileTags({ values }: { values: string[] }) { return values.length ? <div className="profile-tags">{values.map(value => <span key={value}>{value}</span>)}</div> : <p className="profile-empty">尚未填寫</p>; }
export function ProfileField({ label, value, privateField = false }: { label: string; value: string; privateField?: boolean }) {
  return <div className="profile-field"><dt>{label}{privateField && <span className="private-label"><LockKeyhole size={12} aria-hidden="true" />僅本人可見</span>}</dt><dd>{value || <span className="profile-empty">尚未填寫</span>}</dd></div>;
}

export function ProfileSidebar({ profile }: { profile: Profile }) {
  const [active, setActive] = useState('about');
  const completion = profileCompletion(profile);
  return <aside className="profile-sidebar"><div className="profile-summary"><span className="profile-avatar" aria-hidden="true">{Array.from(profile.name)[0]}</span><h2>{profile.name}</h2><p>{profile.department}{profile.grade && `・${profile.grade}`}</p><span className={`cooperation-status ${profile.availability}`}>{profile.availability === 'open' ? '開放合作' : profile.availability === 'closed' ? '暫不開放合作' : '尚未選擇'}</span><p className="profile-hours"><Clock3 size={14} aria-hidden="true" />每週 {profile.weeklyHours || '時間尚未填寫'}</p><div className="completion-label"><span>個人檔案完整度</span><strong>{completion.percent}%</strong></div><div className="completion-track" role="progressbar" aria-label="個人檔案完整度" aria-valuenow={completion.percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${completion.percent}%` }} /></div><p className="completion-note">僅代表填寫程度，不代表能力或合作價值。</p>{completion.hints.map(hint => <p className="completion-hint" key={hint}>{hint}</p>)}</div>
    <nav className="profile-section-nav" aria-label="個人資料分類">{profileSections.map(([id, , title], index) => <button className={active === id ? 'active' : ''} key={id} type="button" aria-current={active === id ? 'location' : undefined} onClick={() => { setActive(id); document.getElementById(`profile-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); }}><span>{String(index + 1).padStart(2, '0')}</span>{title}</button>)}</nav>
  </aside>;
}

export function ProfileReadView({ profile }: { profile: Profile }) {
  const experienceLabels = { project: '專題經驗', competition: '競賽經驗', activity: '社團與活動經驗' };
  return <div className="profile-document">
    <ProfileSection index={0}><dl className="profile-fields"><ProfileField label="姓名／暱稱" value={profile.name} /><ProfileField label="系所" value={profile.department} /><ProfileField label="年級" value={profile.grade} /><ProfileField label="Gmail" value={profile.email} privateField /><ProfileField label="其他聯絡方式" value={profile.contact} privateField /></dl><dl><ProfileField label="自我介紹" value={profile.bio} /></dl></ProfileSection>
    <ProfileSection index={1}><div className="profile-field"><h3>已具備的技能</h3><ProfileTags values={profile.skills} /></div><div className="profile-field"><h3>熟悉的工具與軟體</h3><ProfileTags values={profile.tools} /></div></ProfileSection>
    <ProfileSection index={2}><div className="profile-field"><h3>感興趣的領域</h3><ProfileTags values={profile.interests} /></div></ProfileSection>
    <ProfileSection index={3}><dl className="profile-fields"><ProfileField label="是否開放合作" value={profile.availability === 'open' ? '開放合作' : '暫不開放合作'} /><ProfileField label="每週可投入時間" value={profile.weeklyHours} /><ProfileField label="合作方式" value={cooperationLabels[profile.collaboration]} /><ProfileField label="可合作期間" value={profile.startDate || profile.endDate ? `${profile.startDate || '起始日未填'} 至 ${profile.endDate || '結束日未填'}` : ''} /></dl></ProfileSection>
    <ProfileSection index={4}><div className="profile-field"><h3>已有的設備與器材</h3><ProfileTags values={profile.equipment} /></div><div className="profile-field"><h3>可使用的軟體與工具</h3><ProfileTags values={profile.software} /></div><p className="profile-note">這裡記錄實際可使用的資源與授權；擁有設備不代表同意出借。</p></ProfileSection>
    <ProfileSection index={5}>{(['project', 'competition', 'activity'] as const).map(kind => <div className="profile-experience-group" key={kind}><h3>{experienceLabels[kind]}</h3>{profile.experiences.filter(entry => entry.kind === kind).length ? profile.experiences.filter(entry => entry.kind === kind).map(entry => <article className="profile-experience" key={entry.id}><strong>{entry.title}</strong>{entry.period && <span>{entry.period}</span>}<p>{entry.description || '尚未填寫說明'}</p>{entry.role && <small>擔任角色：{entry.role}</small>}</article>) : <p className="profile-empty">尚未填寫</p>}</div>)}
      <div className="profile-experience-group"><h3>個人作品集</h3>{profile.portfolio.length ? profile.portfolio.map(entry => <article className="profile-experience" key={entry.id}><strong>{entry.title}</strong><p>{entry.description}</p>{entry.url ? <a href={entry.url} target="_blank" rel="noopener noreferrer">查看作品<ArrowUpRight size={14} aria-hidden="true" /></a> : <small>尚未提供外部連結</small>}</article>) : <p className="profile-empty">尚未填寫</p>}</div>
      <div className="profile-experience-group"><h3>GitHub、個人網站等連結</h3>{profile.links.length ? <ul className="profile-links">{profile.links.map(link => <li key={link.id}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight size={14} aria-hidden="true" /></a></li>)}</ul> : <p className="profile-empty">尚未填寫</p>}</div>
    </ProfileSection>
    <ProfileSection index={6}><dl><ProfileField label="其他說明與個人限制" value={profile.notes} /></dl></ProfileSection>
  </div>;
}

export default function ProfilePage({ hidden, onDirtyChange }: { hidden: boolean; onDirtyChange: (dirty: boolean) => void }) {
  const { signedIn, profile, openLogin, saveProfile } = useAuth();
  const [draft, setDraft] = useState<Profile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(profile);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => { if (hidden || !signedIn) { setDraft(null); setErrors({}); } }, [hidden, signedIn]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const save = () => {
    if (!draft) return;
    const next = { ...draft, name: draft.name.trim(), department: draft.department.trim(), email: draft.email.trim() };
    const validation = validateProfile(next);
    setErrors(validation);
    if (Object.keys(validation).length) { requestAnimationFrame(() => document.querySelector<HTMLElement>('.profile-editor [aria-invalid="true"]')?.focus()); return; }
    if (saveProfile(next)) { setDraft(null); setErrors({}); }
    else setErrors({ storage: '無法儲存此份資料，請檢查欄位格式與日期。' });
  };
  return <main className="profile-page" hidden={hidden} aria-labelledby="profile-title"><div className="profile-container"><div className="profile-page-head"><div><p className="profile-eyebrow">// NCU / PERSONAL PROFILE</p><h1 id="profile-title">個人檔案</h1><p>讓 AI 了解你的能力、資源與合作偏好，找到更適合你的實作路徑。</p></div>{signedIn && !draft && <button className="member-button primary" type="button" onClick={() => { setDraft(structuredClone(profile)); setErrors({}); }}><Pencil size={16} aria-hidden="true" />編輯資料</button>}</div>
    {signedIn ? <><p className="profile-demo-note"><LockKeyhole size={14} aria-hidden="true" />本人檔案・僅限虛擬資料展示，請勿填寫真實私人聯絡資訊。</p><div className="profile-layout"><ProfileSidebar profile={draft || profile} />{draft ? <ProfileEditor draft={draft} setDraft={setDraft} errors={errors} onSave={save} onCancel={() => { if (!dirty || window.confirm('尚有未儲存的變更，確定取消編輯？')) { setDraft(null); setErrors({}); } }} /> : <ProfileReadView profile={profile} />}</div><aside className="profile-ai-note"><h2>這些資訊如何幫助你？</h2><ul><li>未來 AI 規劃專案時，可參考你的既有技能，避免重複詢問。</li><li>優先利用你手上已有的設備與工具。</li><li>依興趣及合作偏好推薦相關專案。</li><li>聯絡方式不對外公開。</li></ul><p>本階段僅提供 UI 與資料結構，尚未串接 AI 或推薦服務。Demo 登入與本機儲存不是正式的資料隔離機制。</p></aside></> : <section className="profile-gate"><UserRound size={36} aria-hidden="true" /><h2>登入後查看你的個人檔案</h2><p>使用 Demo 帳號即可體驗；首頁與布告欄仍可自由瀏覽。</p><button className="member-button primary" type="button" onClick={openLogin}>登入帳號</button></section>}
    <footer className="profile-footer"><span>NCU INNOVATION HUB / PROFILE</span><span>DEMO DATA / 03</span></footer>
  </div></main>;
}
