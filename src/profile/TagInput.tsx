/**
 * 個人檔案標籤編輯輸入元件
 * 支援 Enter（排除輸入法組字中狀態）與失焦自動新增、不分大小寫去重、上限 50 筆檢核與單項移除。
 */
import { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function TagInput({ label, values, onChange, recommended = false, helper }: {
  label: string; values: string[]; onChange: (values: string[]) => void; recommended?: boolean; helper?: string;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const value = text.trim();
    if (!value) return;
    if (values.some(existing => existing.toLocaleLowerCase() === value.toLocaleLowerCase())) { setError('此標籤已存在'); setText(''); return; }
    if (values.length >= 50) { setError('最多可新增 50 個標籤'); return; }
    onChange([...values, value]); setText(''); setError('');
  };
  return <div className="profile-edit-field tag-editor"><label htmlFor={id}>{label}{recommended && <small>建議填寫</small>}</label>{helper && <p className="profile-note">{helper}</p>}<div className="editable-tags">{values.map(value => <span key={value}>{value}<button type="button" aria-label={`移除${label}：${value}`} onClick={() => onChange(values.filter(item => item !== value))}><X size={13} aria-hidden="true" /></button></span>)}</div><div className="tag-entry"><input id={id} value={text} maxLength={80} placeholder="輸入後按 Enter 新增" aria-describedby={error ? `${id}-error` : undefined} onChange={event => { setText(event.target.value); setError(''); }} onBlur={add} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); add(); } }} /><button className="member-button" type="button" aria-label={`新增${label}標籤`} onClick={add}><Plus size={16} aria-hidden="true" />新增</button></div>{error && <p id={`${id}-error`} className="member-error" role="status">{error}</p>}</div>;
}
