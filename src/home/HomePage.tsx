/**
 * 首頁開工入口（`#project-plan`）
 * 提供「我有一個點子」與「我手上有資源」雙模式輸入、附件上傳、範例快速帶入、
 * 空白輸入防呆提醒，以及登入後的「繼續上次專案」捷徑。
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Boxes, FileText, Lightbulb, LockKeyhole, Paperclip, X } from 'lucide-react';
import { useLive } from '../live/model';
import { acceptedFiles,readAttachments } from '../live/attachments';
import { useAuth } from '../auth/AuthContext';
import { resourceCategories, type ResourceCategory } from '../data/bulletinProjects';
import { examplePrompts, placeholders, resourceDescriptions } from '../data/workbench';
import { useDemo } from '../state/DemoContext';
import { useExploration } from '../state/ExplorationContext';
import { createRequirement } from '../data/exploration';
import type { Page } from '../components/Header';
import CampusIllustration from '../components/CampusIllustration';
import { useGeneration } from '../components/useGeneration';
import './home.css';

type Mode = 'idea' | 'res';

const homeSteps: Record<Mode, { title: string; text: string }[]> = {
  idea: [
    { title: '說出構想', text: '一句話寫下想做什麼、期限和預算' },
    { title: '確認方向', text: 'AI 補問會影響結果的條件' },
    { title: '開工', text: '拿到任務、校內資源與今天的第一步' },
  ],
  res: [
    { title: '列出手上的資源', text: '器材、技能、時間和預算' },
    { title: '比較題目', text: 'AI 反推做得完的題目，挑一個' },
    { title: '確認方向後開工', text: '帶入同一份任務計畫與校內資源' },
  ],
};

export default function HomePage({ hidden, onNavigate }: { hidden: boolean; onNavigate: (page: Page) => void }) {
  const live=useLive();
  const { signedIn, openLogin, profile,notify } = useAuth();
  const { startPlan, projectTitle, plan } = useDemo();
  const { state: exploreState, update } = useExploration();
  const [restored]=useState(()=>{try{return live?JSON.parse(sessionStorage.getItem('ncu.oauth.input')||'null'):null;}catch{return null;}});
  const [mode, setMode] = useState<Mode>(restored?.mode||'idea');
  const [attachment,setAttachment]=useState<string>(restored?.attachment||'');
  const [working,setWorking]=useState(false);
  const lock=useRef(false);
  const [prompt, setPrompt] = useState<string>(restored?.prompt||'');
  const [files, setFiles] = useState<string[]>(restored?.files||[]);
  const [gate, setGate] = useState(false);
  const [emptyWarn, setEmptyWarn] = useState(false);
  const generation = useGeneration(signedIn && !hidden);
  const fileInput = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gateRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (signedIn) setGate(false); }, [signedIn]);
  useEffect(()=>{if(!signedIn){if(prompt||attachment)sessionStorage.setItem('ncu.oauth.input',JSON.stringify({mode,prompt,attachment,files}));else sessionStorage.removeItem('ncu.oauth.input');}},[signedIn,mode,prompt,attachment,files]);
  useEffect(() => { if (gate) gateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [gate]);

  /** 提交專案構想：驗證登入與非空輸入後，依所選模式分流至「選題比較」或「方向探索」。 */
  const submit = async () => {
    if(lock.current)return;
    if (!signedIn) { sessionStorage.setItem('ncu.oauth.input',JSON.stringify({mode,prompt,attachment,files}));setGate(true); return; }
    if (!prompt.trim() && files.length === 0 && !attachment.trim()) {
      setEmptyWarn(true);
      textareaRef.current?.focus();
      return;
    }
    setEmptyWarn(false);
    if(live){
      lock.current=true;setWorking(true);
      try{
        const input=[prompt.trim(),attachment].filter(Boolean).join('\n\n');
        const draft=createRequirement(input,profile);
        if(mode==='idea'){
          const {cloud}=await import('../live/client');
          const {data,error}=await cloud.functions.invoke('workspace',{body:{action:'requirements',question:input,requestId:crypto.randomUUID()}});
          if(error)throw Error('需求分析未完成，請重試。');
          draft.title=data.title||draft.title;draft.suggestions=data.suggestions;
        }
        await live.begin(mode,input,files,draft);
        sessionStorage.removeItem('ncu.oauth.input');
        onNavigate(mode==='res'?'pick':'explore');
      }catch(e){notify(e instanceof Error?e.message:'開工失敗');}
      finally{lock.current=false;setWorking(false);}
      return;
    }
    const steps = mode === 'res' ? ['盤點資源', '準備選題'] : ['整理構想', '梳理條件'];
    generation.start(steps, 900, () => {
      startPlan({ mode, prompt: prompt.trim(), files });
      if (mode === 'res') {
        onNavigate('pick');
        return;
      }
      update(createRequirement(prompt.trim(), profile));
      onNavigate('explore');
    });
  };

  return (
    <main className="workspace" hidden={hidden}>
      <div className="left-grid" aria-hidden="true" />
      <div className="coordinates" aria-hidden="true"><span>24.9675° N<br />121.1916° E</span><i className="crosshair" /></div>
      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow"><span className="orange-slashes" aria-hidden="true" />NCU / PROJECT WORKSPACE</p>
        <h1 id="hero-title">有點子，就<span className="highlight">開工</span>。</h1>
        <p className="subtitle">從想法、資源到合作夥伴，找到你的實作路徑。</p>
      </section>
      <CampusIllustration />
      <section className="project-panel" aria-label="專案規劃輸入區">
        <svg className="panel-frame" viewBox="0 0 1093 410" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id="hatching" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3 3 0" stroke="#202020" strokeWidth=".55" /></pattern></defs>
          <path d="M49 26 72 15H1040L1090 57V384Q1090 389 1084 395L1075 404Q1070 408 1062 408H81L49 375Z" fill="url(#hatching)" stroke="currentColor" />
          <path d="M66 398H1075M72 402H1070" fill="none" stroke="currentColor" strokeWidth=".5" />
          <path d="M0 171V43" fill="none" stroke="currentColor" strokeDasharray="7 6" />
          <path d="M0 43 43 0h27" fill="none" stroke="currentColor" />
          <path d="M69 0H1040Q1048 0 1054 6L1087 39Q1092 44 1092 52V363Q1092 371 1086 377L1068 389Q1063 394 1055 394H82Q74 394 68 388L47 367Q41 361 41 353V32Q41 23 47 17L64 2Q66 0 69 0Z" fill="var(--paper)" stroke="currentColor" strokeWidth="1.3" />
        </svg>
        <span className="panel-accent" aria-hidden="true" />
        <div className="panel-content">
          <div className="input-modes" role="group" aria-label="專案輸入模式" inert={!!generation.status}>
            <button className={`mode-button${mode === 'idea' ? ' active' : ''}`} type="button" aria-pressed={mode === 'idea'} onClick={() => { setMode('idea'); setEmptyWarn(false); }}><Lightbulb aria-hidden="true" /><span>我有一個點子</span></button>
            <button className={`mode-button${mode === 'res' ? ' active' : ''}`} type="button" aria-pressed={mode === 'res'} onClick={() => { setMode('res'); setEmptyWarn(false); }}><Boxes aria-hidden="true" /><span>我手上有資源</span></button>
          </div>
          <div className={`input-box${emptyWarn ? ' is-empty-warn' : ''}`}>
            <textarea readOnly={!!generation.status} ref={textareaRef} aria-label="描述你的點子" placeholder={placeholders[mode]} value={prompt} onChange={event => { setPrompt(event.target.value); if (emptyWarn && event.target.value.trim()) setEmptyWarn(false); }} onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit(); }} />
            <div className="input-toolbar">
              <button className="attachment" disabled={working || !!generation.status} type="button" aria-label="附上文件" title="附上文件" onClick={() => fileInput.current?.click()}><Paperclip aria-hidden="true" /></button>
              <input ref={fileInput} type="file" multiple hidden accept={live||!signedIn?acceptedFiles:undefined} onChange={async event => { if(live||!signedIn){const selected=Array.from(event.target.files||[]);event.target.value='';if(!selected.length)return;setWorking(true);lock.current=true;try{const names = selected.map(f => f.name);
                if (names.some(name => files.includes(name)) || new Set(names).size !== names.length) throw Error('已有同名附件，請先移除或重新命名。');
                const combined = [attachment, await readAttachments(selected)].filter(Boolean).join('\n\n');
                if (combined.length > 24000) throw Error('附件文字合計超過 24,000 字，請刪減後再加入。');
                setAttachment(combined);setFiles(previous => [...previous, ...names]);setEmptyWarn(false);}catch(e){notify(e instanceof Error?e.message:'讀取附件失敗');}finally{setWorking(false);lock.current=false;}return;} const picked = Array.from(event.target.files || []).map(file => file.name); setFiles(picked); if (picked.length) setEmptyWarn(false); event.target.value = ''; }} />
              <div className="input-meta" inert={!!generation.status}>
                {files.length ? files.map(name => <span className="file-chip" key={name}><FileText aria-hidden="true" />{name}<button type="button" aria-label={`移除 ${name}`} onClick={() => {if(live||!signedIn){const parts=attachment.split(/(?=【附件：)/);setAttachment(parts.filter(part=>!part.startsWith('【附件：'+name+'】')).join('').trim());}setFiles(files.filter(file=>file!==name));}}><X aria-hidden="true" /></button></span>)
                  : <span className={`input-hint${emptyWarn ? ' is-warn' : ''}`}>{emptyWarn ? '請先輸入一段描述，或直接點選下方範例快速體驗' : mode === 'res' ? '填上現有器材、技能、時間，幫你反推能做的題目' : '寫進期限、預算、申請身分，結果會更準'}</span>}
              </div>
              <button className="plan-button" type="button" disabled={working || !!generation.status} onClick={submit}><span aria-live="polite">{generation.status || (working?'處理中…':'開始規劃')}</span>{generation.status ? <i className="generation-spinner" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}</button>
            </div>
          </div>
        </div>
      </section>
      <div className="home-extras">{attachment && <details><summary>檢視並編輯送給 AI 的附件文字</summary><textarea aria-label="附件文字" value={attachment} onChange={e=>setAttachment(e.target.value)}/></details>}
        {gate && <div ref={gateRef} className="home-gate" role="alert">
          <LockKeyhole aria-hidden="true" />
          <p><strong>登入後才能使用 AI 拆解計畫。</strong><span>AI 會依你的身分（一般學生／社團）判斷能借的資源。</span></p>
          <button className="member-button primary" type="button" onClick={openLogin}>登入帳號</button>
        </div>}
        {signedIn && (exploreState.draft || exploreState.confirmed || plan.version > 0) && (
          <div className="home-resume">
            <span className="home-label">RESUME /</span>
            <span className="home-resume-title">繼續上次專案：<strong>{exploreState.draft?.title || projectTitle}</strong></span>
            <div className="home-resume-acts">
              {exploreState.draft && <button type="button" className="example-chip" onClick={() => onNavigate('explore')}>確認方向</button>}
              <button type="button" className="example-chip is-primary" onClick={() => onNavigate('workbench')}>前往工作台<ArrowRight aria-hidden="true" /></button>
            </div>
          </div>
        )}
        <div className="home-examples" inert={!!generation.status}>
          <span className="home-label">{mode === 'res' ? 'RES /' : 'TRY /'}</span>
          {examplePrompts[mode].map(example => <button type="button" className="example-chip" key={example.label} onClick={() => { setPrompt(example.text); setEmptyWarn(false); }}>{example.label}</button>)}
        </div>
        <div className="home-legend" aria-label="資源代表色">
          <span className="home-label">LEGEND /</span>
          {(Object.keys(resourceCategories) as ResourceCategory[]).map(key => (
            <span key={key} className={`legend-item c-${key}`} tabIndex={0} data-tip={resourceDescriptions[key]} title={resourceDescriptions[key]}>
              <i className="res-dot" aria-hidden="true" />{resourceCategories[key]}
            </span>
          ))}
        </div>
        <ol className="home-steps" aria-label="使用流程">
          {homeSteps[mode].map((step, index) => (
            <li key={step.title}><b aria-hidden="true">0{index + 1}</b><p><strong>{step.title}</strong><span>{step.text}</span></p></li>
          ))}
        </ol>
      </div>
      <i className="crosshair left-cross" aria-hidden="true" />
      <footer className="blueprint-footer" aria-label="NCU Innovation Hub">
        <div className="process-label" aria-hidden="true">IDEA /<br />RESOURCE /<br />COLLABORATION /<br />IMPLEMENTATION /</div>
        <span className="footer-hatching left-hatching" aria-hidden="true" />
        <div className="footer-brand"><span className="footer-hatching" aria-hidden="true" /><span>NCU INNOVATION HUB</span></div>
      </footer>
    </main>
  );
}
