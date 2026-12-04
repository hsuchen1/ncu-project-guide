/**
 * 現有資源選題比較頁（`#pick`）
 * 根據使用者在首頁「我手上有資源」模式輸入的器材、技能與條件，
 * 動態產出 3 個校內可行題目方案，並列比較最小成果、尚缺項目與時間／花費／難度指標。
 */
import { ArrowRight, HelpCircle, MessageSquare, Paperclip, PencilLine, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useEffect, useState } from 'react';
import { useLive } from '../live/model';
import { resolveResourcePick, type Idea } from '../data/workbench';
import { useDemo } from '../state/DemoContext';
import { useExploration } from '../state/ExplorationContext';
import { createRequirement } from '../data/exploration';
import type { Page } from '../components/Header';
import WorkflowStepper from '../components/WorkflowStepper';
import LockedPanel from './LockedPanel';
import './workbench.css';

export default function PickPage({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const { signedIn, notify, profile } = useAuth();
  const { setScenario, plan, askAi } = useDemo();
  const { update } = useExploration();
  const live = useLive();
  const isLive = !!live;
  const [ideas,setIdeas] = useState<Idea[]>([]);
  const [status,setStatus] = useState('');
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    if(!isLive || hidden || !plan.prompt)return;
    if(live?.project?.workflow?.ideas?.length){setIdeas(live.project.workflow.ideas);setStatus('依你提供的資源比較可行題目。');return;}
    let current=true;
    setIdeas([]);setStatus('正在根據你的資源產生題目…');
    void import('../live/client').then(async({cloud})=>{
      const {data,error}=await cloud.functions.invoke('workspace',{body:{action:'ideas',question:plan.prompt}});
      if(error)throw error;
      const choices:Idea[]=data.ideas.map((i:Record<string,string>,index:number)=>({title:i.title,scenario:'panel',result:[i.result,i.reason].filter(Boolean).join('。'),uses:[{category:'equip',label:i.use}],gap:{status:'wait',label:'待確認',text:i.gap},meter:{time:[Number(i.timeScore)||0,i.time],cost:[Number(i.costScore)||0,i.cost],difficulty:[Number(i.difficultyScore)||0,i.difficulty]},recommended:index===0}));
      if(current){await live?.patchWorkflow({ideas:choices});setIdeas(choices);setStatus('依你提供的資源比較可行題目。');}
    }).catch(()=>{if(current)setStatus('題目產生失敗，請重試。');});
    return ()=>{current=false;};
  },[isLive,hidden,plan.prompt,retry,live?.project?.id]);
  const pickSet = live ? {ideas,chips:[],summary:status} : resolveResourcePick(plan.prompt);
  const choose = async (title: string) => {
    if(live){try{const draft=createRequirement(plan.prompt,profile,title);const {cloud}=await import('../live/client');const {data,error}=await cloud.functions.invoke('workspace',{body:{action:'requirements',question:plan.prompt+'\\n題目：'+title}});if(error)throw error;draft.suggestions=data.suggestions;await live.patchWorkflow({draft});update(draft);onNavigate('explore');}catch{notify('題目確認失敗，請重試');}return;}
    update(createRequirement(plan.prompt, profile, title));
    onNavigate('explore');
    notify(`已選擇「${title}」，請先確認方向`);
  };
  return (
    <main className="wb-page" hidden={hidden} aria-labelledby="pick-title">
      <div className="wb-container">
        {!signedIn ? <LockedPanel /> : <>
          <WorkflowStepper current="pick" onNavigate={onNavigate} />
          <div className="wb-head">
            <div>
              <p className="wb-eyebrow"><span aria-hidden="true">//</span> NCU / IDEA PICKER</p>
              <h1 id="pick-title" className="wb-title">用你手上的東西，<span>可以做這些</span></h1>
              <p className="wb-sub">{pickSet.summary}</p>{live && status.includes('失敗') && <button className="wb-btn" onClick={()=>setRetry(v=>v+1)}>重試</button>}
              {plan.prompt && <p className="pick-prompt"><span>你的輸入</span>{plan.prompt}</p>}
              <div className="wb-chips">
                {pickSet.chips.map(chip => <span className="wb-chip" key={chip}>{chip}</span>)}
                {plan.files.map(name => <span className="wb-chip" key={name}><Paperclip aria-hidden="true" />{name}</span>)}
                <button type="button" className="wb-btn ghost" onClick={() => onNavigate('project-plan')}><PencilLine aria-hidden="true" />修改</button>
              </div>
            </div>
          </div>
          <div className="pick-grid">
            {pickSet.ideas.map((idea, index) => <article className={`bp-card idea${idea.recommended ? ' is-rec' : ''}`} key={idea.title} aria-labelledby={`idea-${index}`}>
              <div className="bp-card-body">
                <div className="idea-top"><span className="wb-code">IDEA / 0{index + 1}</span>{idea.recommended && <span className="rec-flag">最貼近你的資源</span>}</div>
                <h2 id={`idea-${index}`}>{idea.title}</h2>
                <div className="idea-row"><b>最小成果</b>{idea.result}</div>
                <div className="idea-row"><b>資源怎麼用</b><div className="wb-tags">{idea.uses.map(use => <span className={`res-tag c-${use.category}`} key={use.label}>{use.label}</span>)}</div></div>
                <div className="idea-row">
                  <b>還缺什麼</b>
                  <span className={`st st-${idea.gap.status}`}>
                    {idea.gap.status === 'wait' ? <HelpCircle aria-hidden="true" /> : <X aria-hidden="true" />}
                    {idea.gap.label}
                  </span>{' '}
                  {idea.gap.text}
                </div>
                <div className="meter">
                  {([['時間', idea.meter.time], ['花費', idea.meter.cost], ['難度', idea.meter.difficulty]] as const).map(([label, [value, text]]) => (
                    <div className="meter-row" key={label}>
                      <span>{label}</span>
                      <div className="meter-bar" role="meter" aria-label={`${label} ${text}`} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${value}%` }} /></div>
                      <strong>{text}</strong>
                    </div>
                  ))}
                </div>
                <div className="idea-acts">
                  <button type="button" className={`wb-btn ${idea.recommended ? 'accent' : 'primary'}`} onClick={() => choose(idea.title)}>選這題・確認方向<ArrowRight aria-hidden="true" /></button>
                  <button type="button" className="wb-btn" onClick={() => { if(live){void import('../live/client').then(async({cloud})=>{const {data,error}=await cloud.functions.invoke('workspace',{body:{action:'candidate',question:plan.prompt+'\\n'+JSON.stringify(idea)}});if(error)throw error;setStatus(data.answer);}).catch(()=>notify('題目說明暫時無法取得'));return;} setScenario(idea.scenario, idea.title); askAi(`想先聊聊「${idea.title}」嗎？我可以說明最小成果怎麼驗收、還缺的「${idea.gap.text}」要先找誰確認。`); onNavigate('workbench'); }}><MessageSquare aria-hidden="true" />問 AI</button>
                </div>
              </div>
            </article>)}
          </div>
        </>}
      </div>
    </main>
  );
}
