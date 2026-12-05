/**
 * 雲端模式教師聯繫元件（iTeacher 公開信箱查詢＋AI 詢問信草稿）
 * 透過 `workspace` Edge Function 即時查詢教師公開信箱並生成一般／正式／精簡三種語氣草稿，
 * 自動填入目前登入者的系所與姓名署名，草稿即時暫存於 localStorage 並支援一鍵開啟 Gmail。
 */
import { useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, Mail } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { cloud } from './client';

type Variant = 'default' | 'formal' | 'short';
type Draft = Record<Variant | 'subject', string>;
const variants = { default: '一般版', formal: '更正式一點', short: '更短' } as const;

export default function TeacherMail({ projectId, teacherId }: { projectId: string; teacherId: string }) {
  const { profile, notify } = useAuth();
  const [email, setEmail] = useState<string>();
  const [loadingContact, setLoadingContact] = useState(false);
  const [contactError, setContactError] = useState('');
  const contactPending = useRef(false);
  const storageKey = 'ncu.mail.' + projectId + '.' + teacherId;
  const [saved] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { return null; }
  });
  const [draft, setDraft] = useState<Draft | undefined>(() =>
    saved?.draft && ['default','formal','short','subject'].every(k => typeof saved.draft[k] === 'string') ? saved.draft : undefined);
  const [variant, setVariant] = useState<Variant>(saved?.variant in variants ? saved.variant : 'default');
  useEffect(() => {
    if (!draft) return;
    try { localStorage.setItem(storageKey, JSON.stringify({draft, variant})); }
    catch { notify('瀏覽器無法保存草稿，請先複製內容'); }
  }, [storageKey, draft, variant]);
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const [draftError, setDraftError] = useState('');
  const source = 'https://cis.ncu.edu.tw/iTeacher/home/' + teacherId.slice('teacher-'.length);

  async function request(action: 'teacher-contact' | 'teacher-mail') {
    const { data, error } = await cloud.functions.invoke('workspace', {
      body: { projectId, selectedId: teacherId, action, question: '', requestId: crypto.randomUUID() },
    });
    if (error) {
      const details = await error.context?.json?.().catch(() => null);
      throw Error(details?.error || '連線失敗，請重試');
    }
    return data;
  }

  async function lookup() {
    if (contactPending.current || email !== undefined) return;
    contactPending.current = true;
    setLoadingContact(true);
    setContactError('');
    try {
      const result = await request('teacher-contact');
      setEmail(result.email);
    } catch (error) {
      setContactError(error instanceof Error ? error.message : '讀取信箱失敗');
    } finally {
      contactPending.current = false;
      setLoadingContact(false);
    }
  }

  async function compose() {
    setOpen(true);
    void lookup();
    if (draft || writing) return;
    setWriting(true);
    setDraftError('');
    try {
      const result: Draft = await request('teacher-mail');
      const signature = [profile.department, profile.name].filter(Boolean).join(' ') || '【署名】';
      for (const key of Object.keys(variants) as Variant[]) {
        result[key] = result[key].replaceAll('【署名】', () => signature);
      }
      setDraft(result);
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : '產生草稿失敗');
    } finally {
      setWriting(false);
    }
  }

  const gmail = draft && new URLSearchParams({ view: 'cm', fs: '1', to: email || '', su: draft.subject, body: draft[variant] });
  return <>
    <div className="wb-item-acts">
      {email === undefined && <button type="button" className="wb-btn" disabled={loadingContact} onClick={lookup}>{loadingContact ? '查詢信箱中…' : '顯示公開信箱'}</button>}
      <button type="button" className="wb-btn res" aria-expanded={open} disabled={writing} onClick={compose}>
        {writing ? <i className="generation-spinner" aria-hidden="true" /> : <Mail aria-hidden="true" />}
        {writing ? '正在撰寫詢問信…' : draft ? '繼續編輯詢問信' : '寫詢問信'}
      </button>
    </div>
    {(email !== undefined || contactError) && <p className="wb-item-meta" role="status">
      {email || contactError || '教師頁未列出公開信箱，可在 Gmail 自行填入收件人。'}{' '}
      <a href={source} target="_blank" rel="noopener noreferrer">iTeacher 教師頁</a>
    </p>}
    {draftError && <p role="alert">{draftError}</p>}
    {open && draft && <div className="wb-draft wb-teacher-draft">
      <label>主旨<input value={draft.subject} onChange={e => setDraft({ ...draft, subject: e.target.value })} /></label>
      <label>內容（可直接修改）<textarea value={draft[variant]} onChange={e => setDraft({ ...draft, [variant]: e.target.value })} /></label>
      <div className="wb-draft-acts">
        <button type="button" className="wb-btn primary" onClick={async () => {
          try { await navigator.clipboard.writeText(draft.subject + '\n\n' + draft[variant]); notify('已複製信件'); }
          catch { notify('無法存取剪貼簿，請選取信件手動複製'); }
        }}><Copy aria-hidden="true" />複製到 Gmail</button>
        {!loadingContact && <a className="wb-btn" href={'https://mail.google.com/mail/?' + gmail} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />在 Gmail 開啟</a>}
        {(Object.keys(variants) as Variant[]).filter(key => key !== variant).map(key =>
          <button key={key} type="button" className="wb-btn" onClick={() => setVariant(key)}>{variants[key]}</button>)}
        <button type="button" className="wb-btn ghost" onClick={() => setOpen(false)}>收起</button>
      </div>
    </div>}
  </>;
}
