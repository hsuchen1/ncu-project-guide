/**
 * 雲端模式「找隊友」雙向隱私媒合面板
 * 依年級、技能與每週可投入時數查詢 Supabase `partner_profiles` 開放合作名單，
 * 管控招募名額上限與邀請送出／撤回，並在對方接受前遮蔽真實姓名與聯絡方式。
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Users } from 'lucide-react';
import TeamDetails from './TeamDetails';
import Modal from '../components/Modal';
import { maskName } from '../data/names';
import { cloud } from './client';
import { useLive } from './model';

type Partner = {user_id:string; name:string; skills:string; hours:number; period:string; grade:number|null};
type InviteTarget = Pick<Partner,'name'|'user_id'>;
export default function PartnerPanel({onClose,target,clearTarget}:{onClose:()=>void;target?:InviteTarget;clearTarget:()=>void}) {
  const live = useLive()!;
  const [skill,setSkill] = useState('');
  const [hours,setHours] = useState('');
  const [minGrade,setMinGrade] = useState('');
  const [rows,setRows] = useState<Partner[]>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [person,setPerson] = useState<InviteTarget>();
  const [message,setMessage] = useState('');
  const project = live.project!;
  const invitations = live.invitations.filter(i=>i.project_id===project.id && i.sender===live.userId);
  const team = live.collaborations.filter(t=>t.project_id===project.id && t.owner_id===live.userId);
  const post = live.posts.find(p=>p.id===project.id && p.status==='open');
  const capacity = post?.status==='open'?post.targetMembers:undefined;
  const full = !!capacity && team.length+1>=capacity;
  useEffect(()=>{
    if(target) {
      setPerson(target);
      setMessage('邀請你參與「'+project.brief.split('\n')[0].slice(0,200)+'」');
    }
  },[target,project.brief]);
  function closeInvite(){setPerson(undefined);clearTarget();}
  const existing = person && (invitations.find(i=>i.recipient===person.user_id)?.status ||
    (team.some(t=>t.partner_id===person.user_id)?'accepted':undefined));
  async function search(event:FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      let query = cloud.from('partner_profiles').select('user_id,name,skills,hours,period,grade')
        .eq('available',true).neq('user_id',live.userId).gte('hours',Number(hours));
      if(minGrade) query=query.gte('grade',Number(minGrade));
      if(skill.trim()) query=query.ilike('skills','%'+skill.trim().replace(/[\\%_]/g,'\\$&')+'%');
      const {data,error} = await query.order('name').limit(25);
      if(error) throw error;
      setRows(data);
    } catch { setRows(undefined); setError('查詢失敗，請稍後再試。'); }
    finally { setBusy(false); }
  }
  return <section id="wb-matching" className="bp-card mt-panel"><div className="bp-card-body">
    <header className="mt-head"><div><p className="wb-code"><Users/> MATCHING / 找隊友</p><h2>找隊友</h2></div>
      <button className="wb-btn ghost" onClick={onClose}>收起找隊友</button></header>
    <ol className="mt-steps" aria-label="配對進度">{[['刊登招募',!!post],['邀請推薦人選',invitations.length>0],['對方回覆',invitations.some(i=>i.status!=='pending')],['交換聯絡方式',team.length>0]].map(([label,done],i)=><li key={String(label)} className={done?'done':''}><span>{done?'✓':i+1}</span>{label}</li>)}</ol>
    <div className="mt-grid"><form className="mt-recruit wb-draft" onSubmit={search}><h3>招募條件</h3>
      <p>{capacity ? '剩餘 '+Math.max(0,capacity-team.length-1)+' 個招募名額' : '尚未設定招募人數'}</p>
      <label>最低年級<select value={minGrade} onChange={e=>setMinGrade(e.target.value)}><option value="">不限</option>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} 年級以上</option>)}</select></label>
      <label>需要的技能<input value={skill} maxLength={60} placeholder="例如 Arduino，留白可查全部" onChange={e=>setSkill(e.target.value)}/></label>
      <label>每週至少可投入幾小時<input type="number" min="0" max="168" value={hours} placeholder="不限" onChange={e=>setHours(e.target.value)}/></label>
      <button className="wb-btn primary" disabled={busy}>{busy?'查詢中…':'搜尋開放合作的同學'}</button></form>
      <div className="mt-candidates"><h3>符合條件的人選</h3>
      {error && <p role="alert">{error}</p>}
      {!error && !rows && <p>可直接搜尋，或先填入技能與時數。</p>}
      {rows?.length===0 && <p>沒有其他符合條件且開放合作的同學。可放寬條件再查。</p>}
      <ul>{rows?.map(p=>{
        const status=team.some(t=>t.partner_id===p.user_id)?'accepted':invitations.find(i=>i.recipient===p.user_id)?.status;
        return <li key={p.user_id} className="mt-person"><strong>{team.find(t=>t.partner_id===p.user_id)?.name || maskName(p.name)}</strong>
          <p>{p.grade ? p.grade+' 年級' : '年級未填'} · 開放合作</p><p>{p.skills || '未填技能'} · 每週 {p.hours} 小時</p><p>{p.period}</p>
          <button className="wb-btn" disabled={!!status || full} onClick={()=>{setPerson(p);setMessage('邀請你參與「'+project.brief.split('\n')[0].slice(0,200)+'」');}}>
            {status==='accepted'?'已接受':status==='declined'?'已婉拒':status?'等待對方回覆':full?'名額已滿':'邀請合作'}</button></li>;
      })}</ul></div></div>
      {invitations.some(i=>i.status==='pending') && <section><h3>已送出的邀請</h3>{invitations.filter(i=>i.status==='pending').map(i=><p key={i.id}>{i.message} <button className="wb-btn" onClick={()=>void live.withdrawInvitation(i.id)}>撤回邀請</button></p>)}</section>}
      {team.length>0 && <section><h3>已加入的隊友</h3>{team.map(t=><TeamDetails key={t.partner_id} team={t}/>)}</section>}
      </div>
    {person && <Modal title={'邀請 '+maskName(person.name)} eyebrow="合作邀請" onClose={closeInvite}>
      <p>對方接受後，雙方可查看彼此在個人檔案填寫的姓名與聯絡方式。</p><label className="wb-draft">邀請訊息<textarea maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/></label>
      <button className="board-button dark" disabled={busy || !message.trim() || full || !!existing} onClick={async ()=>{
        setBusy(true);try { if(await live.invite('peer-'+person.user_id,message)) closeInvite(); } finally {setBusy(false);}
      }}>{existing==='accepted'?'已加入專案':existing==='declined'?'已婉拒':existing?'等待對方回覆':full?'名額已滿':'送出邀請'}</button></Modal>}
  </section>;
}
