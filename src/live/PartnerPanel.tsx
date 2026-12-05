/**
 * 雲端模式「找隊友」雙向隱私媒合面板
 * 依年級、技能與每週可投入時數查詢 Supabase `partner_profiles` 開放合作名單，
 * 管控招募名額上限與邀請送出／撤回，並在對方接受前遮蔽真實姓名與聯絡方式。
 */
import { useEffect, useState, type FormEvent } from 'react';
import { ChevronUp, LockKeyhole, Mail, Sparkles, Users } from 'lucide-react';
import { Checks } from '../workbench/MatchingPanel';
import { useAuth } from '../auth/AuthContext';
import TeamDetails from './TeamDetails';
import Modal from '../components/Modal';
import { maskName } from '../data/names';
import { cloud } from './client';
import { useLive } from './model';

type Partner = {user_id:string; name:string; skills:string; hours:number; period:string; grade:number|null};
type Match = Partner & { reason:string; score:number; eligible:boolean; checks:Parameters<typeof Checks>[0]['checks'] };
type InviteTarget = Pick<Partner,'name'|'user_id'>;
export default function PartnerPanel({onClose,target,clearTarget,onPublish,onOpenBoard}:{onClose:()=>void;target?:InviteTarget;clearTarget:()=>void;onPublish:()=>Promise<void>;onOpenBoard:()=>void}) {
  const live = useLive()!;
  const {notify} = useAuth();
  const [skill,setSkill] = useState('');
  const [hours,setHours] = useState(String(live.project?.plan?.matching?.minHours || ''));
  const [minGrade,setMinGrade] = useState('');
  const [rows,setRows] = useState<Match[]>();
  const [filters,setFilters] = useState<{skill:string;hours:number;grade:number}>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [person,setPerson] = useState<InviteTarget>();
  const [message,setMessage] = useState('');
  const project = live.project!;
  const criteria = project.plan?.matching;
  const termsKey = (criteria?.skills || []).join('\n');
  const priorKey = (project.plan?.resources || []).filter(r=>r.id.startsWith('peer-')).map(r=>r.id.slice(5)).join(',');
  const taskText = [project.brief,...(project.plan?.steps || []).map(s=>s.title+' '+s.detail)].join(' ').toLowerCase();
  const invitations = live.invitations.filter(i=>i.project_id===project.id && i.sender===live.userId);
  const team = live.collaborations.filter(t=>t.project_id===project.id && t.owner_id===live.userId);
  const post = live.posts.find(p=>p.id===project.id);
  const closed = post?.status==='closed';
  const applications = live.applications.filter(r=>r.project_id===project.id && r.sender!==live.userId);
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
  useEffect(()=>{
    const controller = new AbortController();
    const terms = filters ? [filters.skill].filter(Boolean) : termsKey.split('\n').filter(Boolean);
    const previous = priorKey.split(',').filter(Boolean);
    const minHours = filters?.hours ?? criteria?.minHours ?? 0;
    const grade = filters?.grade || 0;
    function query(){
      return cloud.from('partner_profiles').select('user_id,name,skills,hours,period,grade')
        .eq('available',true).neq('user_id',live.userId);
    }
    async function load(){
      setRows(undefined); setError('');
      const queries = (terms.length ? terms : ['']).flatMap(term=>{
        const bySkill = () => term ? query().ilike('skills','%'+term.replace(/[\\%_]/g,'\\$&')+'%') : query();
        const all = bySkill();
        if(!minHours && !grade) return [all];
        const qualified = bySkill().gte('hours',minHours);
        return [grade ? qualified.gte('grade',grade) : qualified, all];
      });
      if(!filters && !terms.length && previous.length) queries.push(query().in('user_id',previous));
      if(target) queries.push(query().eq('user_id',target.user_id));
      const results = await Promise.all(queries.map(q=>q.order('user_id').limit(25).abortSignal(controller.signal)));
      if(controller.signal.aborted) return;
      const candidates = new Map<string,Match>();
      for(const result of results){
        if(result.error) throw result.error;
        for(const person of result.data as Partner[]){
          const dates = person.period?.match(/\d{4}-\d{2}-\d{2}/g);
          const periodMismatch = dates?.length===2 && ((criteria?.startDate && dates[0]>criteria.startDate) || (criteria?.endDate && dates[1]<criteria.endDate));
          const checks = [
            {label:grade ? grade+' 年級以上' : '不限年級',ok:!grade || (person.grade ?? 0)>=grade,detail:person.grade ? person.grade+' 年級' : '年級未填'},
            {label:minHours ? '每週至少 '+minHours+' 小時' : '不限時數',ok:person.hours>=minHours,detail:''},
            {label:'開放合作',ok:true,detail:''},
          ];
          if(periodMismatch) checks.push({label:'合作期間不符',ok:false,detail:''});
          const matched = terms.length ? terms.filter(t=>person.skills.toLowerCase().includes(t.toLowerCase())) :
            person.skills.split(/[、,，;；\n]/).map(s=>s.trim()).filter(s=>s.length>1 && taskText.includes(s.toLowerCase()));
          const prior = !filters && previous.includes(person.user_id) && !terms.length;
          candidates.set(person.user_id,{...person,checks,eligible:checks.every(c=>c.ok),score:matched.length || Number(prior),
            reason:matched.length ? '符合技能：'+matched.join('、') : prior ? '先前專案計畫已列為人選' : '已開放合作，技能契合度待確認'});
        }
      }
      setRows([...candidates.values()].sort((a,b)=>Number(b.eligible)-Number(a.eligible) || b.score-a.score || a.user_id.localeCompare(b.user_id)));
    }
    void load().catch(()=>{if(!controller.signal.aborted) setError('查詢失敗，請稍後重試。');});
    return ()=>controller.abort();
  },[filters,termsKey,priorKey,taskText,live.userId,criteria?.minHours,criteria?.startDate,criteria?.endDate,target]);
  function search(event:FormEvent){
    event.preventDefault();setFilters({skill:skill.trim(),hours:Number(hours),grade:Number(minGrade)});
  }
  const canInvite = rows?.find(row=>row.user_id===person?.user_id)?.eligible;
  async function review(id:string,status:'accepted'|'declined'){
    setBusy(true);
    try {await live.reviewApplication(id,status);}
    catch(e){notify(e instanceof Error ? e.message : '回覆失敗，請再試一次');}
    finally {setBusy(false);}
  }
  return <section id="wb-matching" className="bp-card mt-panel"><div className="bp-card-body">
    <header className="mt-head"><div><p className="wb-code"><Users/> MATCHING / 找隊友</p><h2>找隊友</h2><p className="mt-sub">依專案技能推薦，雙方同意後交換聯絡方式。</p></div>
      <div className="mt-head-side"><ol className="mt-steps" aria-label="配對進度">{[['刊登招募',!!post],['邀請推薦人選',invitations.length>0],['對方回覆',[...invitations,...applications].some(i=>i.status!=='pending')],['交換聯絡方式',team.length>0]].map(([label,done],i)=><li key={String(label)} className={done?'done':''}><span>{done?'✓':i+1}</span>{label}</li>)}</ol>
      <button className="wb-btn ghost mt-close" onClick={onClose}><ChevronUp/>收起找隊友</button></div></header>
    <div className="mt-grid"><form className="mt-recruit wb-draft" onSubmit={search}><h3>招募條件</h3>
      <p>{capacity ? '剩餘 '+Math.max(0,capacity-team.length-1)+' 個招募名額' : '尚未設定招募人數'}</p>
      <label>最低年級<select value={minGrade} onChange={e=>setMinGrade(e.target.value)}><option value="">不限</option>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} 年級以上</option>)}</select></label>
      <label>需要的技能<input value={skill} maxLength={60} placeholder="例如 Arduino，留白可查全部" onChange={e=>setSkill(e.target.value)}/></label>
      <label>每週至少可投入幾小時<input type="number" min="0" max="168" value={hours} placeholder="不限" onChange={e=>setHours(e.target.value)}/></label>
      <button className="wb-btn primary" disabled={busy}>搜尋開放合作的同學</button>
      <button type="button" className="wb-btn" disabled={busy} onClick={post ? onOpenBoard : async()=>{setBusy(true);try{await onPublish();}finally{setBusy(false);}}}>{post?'前往布告欄查看':'刊登招募到布告欄'}</button></form>
      <div className="mt-people mt-live-people"><h3><Sparkles/>{filters ? '搜尋結果' : '專案推薦人選'} {rows && <small>{rows.length} 位</small>}</h3>
      {!filters && termsKey && <p>專案需要的技能：{termsKey.split('\n').join('、')}</p>}
      {error && <p role="alert">{error}</p>}
      {!error && !rows && <p role="status">正在查詢開放合作的人選…</p>}
      {!filters && !!rows?.length && !rows.some(p=>p.score>0) && <p>目前查到的名單尚無明確技能匹配，以下同學開放洽談。</p>}
      {rows?.length===0 && <p>沒有其他符合條件且開放合作的同學。可放寬條件再查。</p>}
      <ul className="mt-list">{rows?.map(p=>{
        const status=team.some(t=>t.partner_id===p.user_id)?'accepted':invitations.find(i=>i.recipient===p.user_id)?.status;
        return <li key={p.user_id} className={'mt-person'+(p.eligible?'':' is-ineligible')}>
          <span className="mt-avatar" aria-hidden="true">{Array.from(p.name)[0]}</span>
          <div className="mt-body"><p className="mt-name"><strong>{team.find(t=>t.partner_id===p.user_id)?.name || maskName(p.name)}</strong></p>
            <p className="mt-skill-time"><span>{p.skills || '未填技能'}</span><span>· 每週 {p.hours} 小時</span></p>
            <p className="mt-reason"><Sparkles/>{p.reason}</p>
            <Checks checks={p.checks}/>{p.period && <p className="mt-message">{p.period}</p>}
          </div>
          <div className="mt-acts"><button className="wb-btn" disabled={!!status || full || closed || !p.eligible} onClick={()=>{setPerson(p);setMessage('邀請你參與「'+project.brief.split('\n')[0].slice(0,200)+'」');}}>
            {status==='accepted'?'已接受':status==='declined'?'已婉拒':status?'等待對方回覆':closed?'已結案':!p.eligible?'條件不符':full?'名額已滿':'邀請合作'}</button></div></li>;
      })}</ul>
      <h3 className="mt-apps-title"><Mail/>收到的申請 <small>{applications.length} 份</small></h3>
      {!applications.length && <p className="mt-message">目前沒有收到加入申請。</p>}
      <ul className="mt-list">{applications.map(a=><li className="mt-person" key={a.id}>
        <span className="mt-avatar is-applicant" aria-hidden="true"><Mail size={16}/></span>
        <div className="mt-body"><strong>{team.find(t=>t.partner_id===a.sender)?.name || '加入申請'}</strong><p className="mt-message">{a.message}</p></div>
        <div className="mt-acts">{a.status==='pending' ? <>
          <button type="button" className="wb-btn" disabled={busy || full || closed} onClick={()=>void review(a.id,'accepted')}>{full?'名額已滿':'接受申請'}</button>
          <button type="button" className="wb-btn ghost" disabled={busy} onClick={()=>void review(a.id,'declined')}>婉拒申請</button>
        </> : <span>{a.status==='accepted'?'已接受':'已婉拒'}</span>}</div>
      </li>)}</ul>
      <p className="mt-privacy"><LockKeyhole/>接受邀請或申請後，雙方可查看彼此分享的聯絡方式。</p></div></div>
      {invitations.some(i=>i.status==='pending') && <section><h3>已送出的邀請</h3>{invitations.filter(i=>i.status==='pending').map(i=><p key={i.id}>{i.message} <button className="wb-btn" onClick={()=>void live.withdrawInvitation(i.id)}>撤回邀請</button></p>)}</section>}
      {team.length>0 && <section><h3>已加入的隊友</h3>{team.map(t=><TeamDetails key={t.partner_id} team={t}/>)}</section>}
      </div>
    {person && <Modal title={'邀請 '+maskName(person.name)} eyebrow="合作邀請" className="partner-invite-dialog" onClose={closeInvite}>
      <form className="application-form" onSubmit={async event=>{
        event.preventDefault();
        if(busy || !message.trim() || full || closed || !canInvite || existing) return;
        setBusy(true);
        try { if(await live.invite('peer-'+person.user_id,message)) closeInvite(); }
        finally {setBusy(false);}
      }}>
        <label>邀請訊息<textarea required rows={3} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/></label>
        <p className="invite-sharing-note"><LockKeyhole size={16} aria-hidden="true"/>對方接受後，雙方即可查看彼此分享的姓名與聯絡方式。</p>
        <div className="dialog-actions">
          <button type="button" className="board-button" onClick={closeInvite}>取消</button>
          <button type="submit" className="board-button orange" disabled={busy || !message.trim() || full || closed || !canInvite || !!existing}>
            {busy?'送出中…':existing==='accepted'?'已加入專案':existing==='declined'?'已婉拒':existing?'等待對方回覆':closed?'已結案':full?'名額已滿':!rows?'正在核對人選':!canInvite?'目前無法邀請':'送出邀請'}
          </button>
        </div>
      </form></Modal>}
  </section>;
}
