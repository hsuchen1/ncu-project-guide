/**
 * 個人檔案頁面（`#profile`）
 * 呈現七大分類個人資料（基本資料、技能與工具、興趣、合作偏好、既有設備、經歷與作品集、備註），
 * 並整合檔案完整度即時計算、格式驗證、編輯中置底儲存列與未儲存離頁保護（beforeunload + App 路由攔截）。
 */
import { useEffect, useState } from 'react';
import { LockKeyhole, Pencil, Clock3, ArrowUpRight, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { profileCompletion, validateProfile, type Profile } from './profile';
import ProfileSection, { profileSections } from './ProfileSection';
import ProfileEditor from './ProfileEditor';
import './profile.css';



export function ProfileTags({ values }: { values: string[] }) { return values.length ? <div className="profile-tags">{values.map(value => <span key={value}>{value}</span>)}</div> : <p className="profile-empty">尚未填寫</p>; }
export function ProfileField({ label, value, privateField = false }: { label: string; value: string; privateField?: boolean }) {
  return <div className="profile-field"><dt>{label}{privateField && <span className="private-label"><LockKeyhole size={12} aria-hidden="true" />僅本人可見</span>}</dt><dd>{value || <span className="profile-empty">尚未填寫</span>}</dd></div>;
}

export function ProfileSidebar({ profile }: { profile: Profile }) {
  const [active, setActive] = useState('about');
  useEffect(() => {
    const layout = document.querySelector<HTMLElement>('.profile-layout');
    if (!layout) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      if (!layout.getClientRects().length) return;
      let current: string = profileSections[0][0];
      for (const [id] of profileSections) {
        const section = layout.querySelector('#profile-' + id);
        if (!section || section.getBoundingClientRect().top > Math.max(25, innerHeight * 0.35)) break;
        current = id;
      }
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const observer = new ResizeObserver(schedule);
    observer.observe(layout);
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    const button = document.querySelector<HTMLElement>('.profile-section-nav [aria-current="location"]');
    const nav = button?.parentElement;
    if (!button || !nav || nav.scrollHeight <= nav.clientHeight) return;
    const item = button.getBoundingClientRect(), bounds = nav.getBoundingClientRect();
    if (item.bottom > bounds.bottom) nav.scrollTop += item.bottom - bounds.bottom + 1;
    else if (item.top < bounds.top) nav.scrollTop -= bounds.top - item.top + 1;
  }, [active]);
  const completion = profileCompletion(profile);
  return <aside className="profile-sidebar"><div className="profile-summary"><span className="profile-avatar" aria-hidden="true">{Array.from(profile.name)[0]}</span><h2>{profile.name}</h2><p>{profile.department}</p><span className={`cooperation-status ${profile.availability}`}>{profile.availability === 'open' ? '開放合作' : profile.availability === 'closed' ? '暫不開放合作' : '尚未選擇'}</span><p className="profile-hours"><Clock3 size={14} aria-hidden="true" />每週 {profile.weeklyHours || '時間尚未填寫'}</p><div className="completion-label"><span>個人檔案完整度</span><strong>{completion.percent}%</strong></div><div className="completion-track" role="progressbar" aria-label="個人檔案完整度" aria-valuenow={completion.percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${completion.percent}%` }} /></div><p className="completion-note">僅代表填寫程度，不代表能力或合作價值。</p>{completion.hints.map(hint => <p className="completion-hint" key={hint}>{hint}</p>)}</div>
    <nav className="profile-section-nav" aria-label="個人資料分類">{profileSections.map(([id, , title], index) => <button className={active === id ? 'active' : ''} key={id} type="button" aria-current={active === id ? 'location' : undefined} onClick={() => { setActive(id); document.getElementById(`profile-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); }}><span>{String(index + 1).padStart(2, '0')}</span>{title}</button>)}</nav>
  </aside>;
}

export function ProfileReadView({ profile }: { profile: Profile }) {
  const experienceLabels = { project: '專題經驗', competition: '競賽經驗', activity: '社團與活動經驗' };
  return <div className="profile-document">
    <ProfileSection index={0}><dl className="profile-fields"><ProfileField label="姓名／暱稱" value={profile.name} /><ProfileField label="系所" value={profile.department} />{profile.grade && <ProfileField label="在學年級" value={profile.grade+' 年級'} />}<ProfileField label="Gmail" value={profile.email} privateField /><ProfileField label="其他聯絡方式" value={profile.contact} privateField /></dl><dl><ProfileField label="自我介紹" value={profile.bio} /></dl></ProfileSection>
    <ProfileSection index={1}><div className="profile-field"><h3>已具備的技能</h3><ProfileTags values={profile.skills} /></div><div className="profile-field"><h3>熟悉的工具與軟體</h3><ProfileTags values={profile.tools} /></div></ProfileSection>
    <ProfileSection index={2}><div className="profile-field"><h3>感興趣的領域</h3><ProfileTags values={profile.interests} /></div></ProfileSection>
    <ProfileSection index={3}><dl className="profile-fields"><ProfileField label="是否開放合作" value={profile.availability === 'open' ? '開放合作' : '暫不開放合作'} /><ProfileField label="每週可投入時間" value={profile.weeklyHours} /><ProfileField label="可合作的期間" value={profile.startDate || profile.endDate ? `${profile.startDate || '起始日未填'} 至 ${profile.endDate || '結束日未填'}` : ''} /></dl></ProfileSection>
    <ProfileSection index={4}><div className="profile-field"><h3>已有的設備與器材</h3><ProfileTags values={profile.equipment} /></div><div className="profile-field"><h3>可使用的軟體與工具</h3><ProfileTags values={profile.software} /></div><p className="profile-note">這裡記錄實際可使用的資源與授權；擁有設備不代表同意出借。</p></ProfileSection>
    <ProfileSection index={5}>{(['project', 'competition', 'activity'] as const).map(kind => <div className="profile-experience-group" key={kind}><h3>{experienceLabels[kind]}</h3>{profile.experiences.filter(entry => entry.kind === kind).length ? profile.experiences.filter(entry => entry.kind === kind).map(entry => <article className="profile-experience" key={entry.id}><strong>{entry.title || '經歷紀錄'}</strong><p>{entry.description || '尚未填寫說明'}</p></article>) : <p className="profile-empty">尚未填寫</p>}</div>)}
      <div className="profile-experience-group"><h3>個人作品集</h3>{profile.portfolio.length ? profile.portfolio.map(entry => <article className="profile-experience" key={entry.id}><strong>{entry.title || '作品紀錄'}</strong><p>{entry.description}</p>{entry.url ? <a href={entry.url} target="_blank" rel="noopener noreferrer">查看作品<ArrowUpRight size={14} aria-hidden="true" /></a> : <small>尚未提供外部連結</small>}</article>) : <p className="profile-empty">尚未填寫</p>}</div>
      <div className="profile-experience-group"><h3>GitHub、個人網站等連結</h3>{profile.links.length ? <ul className="profile-links">{profile.links.map(link => <li key={link.id}>{link.url ? <a href={link.url} target="_blank" rel="noopener noreferrer">{link.label || link.url}<ArrowUpRight size={14} aria-hidden="true" /></a> : <span>{link.label || '尚未填寫'}</span>}</li>)}</ul> : <p className="profile-empty">尚未填寫</p>}</div>
    </ProfileSection>
    <ProfileSection index={6}><dl><ProfileField label="備註" value={profile.notes} /></dl></ProfileSection>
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
  const save = async () => {
    if (!draft) return;
    const next = { ...draft, name: draft.name.trim(), department: draft.department.trim(), email: draft.email.trim() };
    const validation = validateProfile(next);
    setErrors(validation);
    if (Object.keys(validation).length) { requestAnimationFrame(() => document.querySelector<HTMLElement>('.profile-editor [aria-invalid="true"]')?.focus()); return; }
    if (await saveProfile(next)) { setDraft(null); setErrors({}); }
    else setErrors({ storage: '無法儲存此份資料，請檢查欄位格式與日期。' });
  };
  return <main className="profile-page" hidden={hidden} aria-labelledby="profile-title"><div className="profile-container"><div className="profile-page-head"><div><p className="profile-eyebrow">// NCU / PERSONAL PROFILE</p><h1 id="profile-title">個人檔案</h1><p>讓 AI 了解你的能力、資源與合作偏好，找到更適合你的實作路徑。</p></div>{signedIn && !draft && <button className="member-button primary" type="button" onClick={() => { setDraft(structuredClone(profile)); setErrors({}); }}><Pencil size={16} aria-hidden="true" />編輯資料</button>}</div>
    {signedIn ? <><p className="profile-demo-note"><LockKeyhole size={14} aria-hidden="true" />本人檔案・聯絡方式只在雙方同意合作後才會提供給對方。</p><div className="profile-layout"><ProfileSidebar profile={draft || profile} />{draft ? <ProfileEditor draft={draft} setDraft={setDraft} errors={errors} onSave={save} onCancel={() => { if (!dirty || window.confirm('尚有未儲存的變更，確定取消編輯？')) { setDraft(null); setErrors({}); } }} /> : <ProfileReadView profile={profile} />}</div><aside className="profile-ai-note"><h2>這些資訊已經連動哪些功能？</h2><ul><li>方向探索時自動帶入你已具備的技能、設備與工具，可一鍵勾選是否投入該次專案。</li><li>找隊友媒合時，程式會依開放合作狀態與每週可投入時間自動核對招募門檻。</li><li>工作台的詢問信草稿與場地借用單會自動帶入你的姓名與系所署名。</li><li>Gmail 與其他聯絡方式預設隱藏，只在雙方都同意合作後才會解鎖交換。</li></ul></aside></> : <section className="profile-gate"><UserRound size={36} aria-hidden="true" /><h2>登入後查看你的個人檔案</h2><p>登入後即可編輯；首頁與布告欄仍可自由瀏覽。</p><button className="member-button primary" type="button" onClick={openLogin}>登入帳號</button></section>}
    <footer className="profile-footer"><span>NCU INNOVATION HUB / PROFILE</span><span>MEMBER PROFILE / 03</span></footer>
  </div></main>;
}
