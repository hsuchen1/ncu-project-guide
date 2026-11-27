import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Boxes, Lightbulb, Paperclip } from 'lucide-react';
import Header, { type Page } from './components/Header';
import BulletinBoard from './components/BulletinBoard';
import { useAuth } from './auth/AuthContext';
import LoginModal from './auth/LoginModal';
import ProfilePage from './profile/ProfilePage';

const pageFromHash = (): Page => window.location.hash === '#profile' ? 'profile' : window.location.hash === '#bulletin-board' ? 'bulletin-board' : 'project-plan';

function ProjectInput() {
  return (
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
        <div className="input-modes" role="group" aria-label="專案輸入模式">
          <button className="mode-button active" type="button" aria-pressed="true"><Lightbulb aria-hidden="true" /><span>我有一個點子</span></button>
          <button className="mode-button" type="button" aria-pressed="false"><Boxes aria-hidden="true" /><span>我手上有資源</span></button>
        </div>
        <div className="input-box">
          <textarea aria-label="描述你的點子" placeholder="描述你的點子，例如想解決的問題、預期目標、時程與目前的能力..." />
          <div className="input-toolbar">
            <button className="attachment" type="button" aria-label="新增附件"><Paperclip aria-hidden="true" /></button>
            <button className="plan-button" type="button"><span>開始規劃</span><ArrowRight aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const { loginOpen, logout } = useAuth();
  const [page, setPage] = useState<Page>(pageFromHash);
  const currentPage = useRef(page);
  const dirty = useRef(false);
  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
  const allowLeave = () => !dirty.current || window.confirm('尚有未儲存的變更，確定放棄並離開？');
  const navigate = (nextPage: Page) => {
    if (nextPage === currentPage.current) return;
    if (!allowLeave()) return;
    dirty.current = false;
    window.location.hash = nextPage;
  };
  useEffect(() => {
    const updatePage = () => {
      const next = pageFromHash();
      if (next !== currentPage.current && dirty.current && !window.confirm('尚有未儲存的變更，確定放棄並離開？')) {
        window.history.replaceState(null, '', `#${currentPage.current}`); return;
      }
      dirty.current = false; currentPage.current = next; setPage(next); window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  return (
    <div className="site-shell">
      <Header page={page} onNavigate={navigate} onLogout={() => { if (!allowLeave()) return; dirty.current = false; logout(); if (page === 'profile') window.location.hash = 'project-plan'; }} />
      <main className="workspace" hidden={page !== 'project-plan'}>
        <div className="left-grid" aria-hidden="true" />
        <div className="coordinates" aria-hidden="true"><span>24.9675° N<br />121.1916° E</span><i className="crosshair" /></div>
        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow"><span className="orange-slashes" aria-hidden="true" />NCU / PROJECT WORKSPACE</p>
          <h1 id="hero-title">有點子，就<span className="highlight">開工</span>。</h1>
          <p className="subtitle">從想法、資源到合作夥伴，找到你的實作路徑。</p>
        </section>
        <div className="campus-art" aria-hidden="true"><i className="crosshair campus-cross" /><img src={`${import.meta.env.BASE_URL}assets/ncu-gate.png`} alt="" /></div>
        <ProjectInput />
        <i className="crosshair left-cross" aria-hidden="true" />
        <footer className="blueprint-footer" aria-label="NCU Innovation Hub">
          <div className="process-label" aria-hidden="true">IDEA /<br />RESOURCE /<br />COLLABORATION /<br />IMPLEMENTATION /</div>
          <span className="footer-hatching left-hatching" aria-hidden="true" />
          <div className="footer-brand"><span className="footer-hatching" aria-hidden="true" /><span>NCU INNOVATION HUB</span></div>
        </footer>
      </main>
      <BulletinBoard hidden={page !== 'bulletin-board'} />
      <ProfilePage hidden={page !== 'profile'} onDirtyChange={onDirtyChange} />
      {loginOpen && <LoginModal />}
    </div>
  );
}
