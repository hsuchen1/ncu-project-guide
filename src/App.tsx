import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Header, { type Page } from './components/Header';
import { useAuth } from './auth/AuthContext';
import LoginModal from './auth/LoginModal';
import HomePage from './home/HomePage';
import PickPage from './workbench/PickPage';
import ProfilePage from './profile/ProfilePage';

const loadExploration = () => import('./exploration/Exploration');
const loadWorkbench = () => import('./workbench/Workbench');
const loadBulletinBoard = () => import('./components/BulletinBoard');

const Exploration = lazy(loadExploration);
const Workbench = lazy(loadWorkbench);
const BulletinBoard = lazy(loadBulletinBoard);

const pageFromHash = (): Page => {
  switch (window.location.hash) {
    case '#profile': return 'profile';
    case '#bulletin-board': return 'bulletin-board';
    case '#explore': return 'explore';
    case '#pick': return 'pick';
    case '#workbench': return 'workbench';
    default: return 'project-plan';
  }
};

export default function App() {
  const { loginOpen, logout } = useAuth();
  const [page, setPage] = useState<Page>(pageFromHash);
  const [visited, setVisited] = useState<Set<Page>>(() => new Set(['project-plan', pageFromHash()]));
  const currentPage = useRef(page);
  const dirty = useRef(false);
  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
  const allowLeave = () => !dirty.current || window.confirm('尚有未儲存的變更，確定放棄並離開？');
  const activatePage = (nextPage: Page) => {
    currentPage.current = nextPage;
    setPage(nextPage);
    setVisited(previous => previous.has(nextPage) ? previous : new Set(previous).add(nextPage));
  };
  const navigate = (nextPage: Page) => {
    if (nextPage === currentPage.current) return;
    if (!allowLeave()) return;
    dirty.current = false;
    activatePage(nextPage);
    window.location.hash = nextPage;
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const updatePage = () => {
      const next = pageFromHash();
      if (next !== currentPage.current && dirty.current && !window.confirm('尚有未儲存的變更，確定放棄並離開？')) {
        window.history.replaceState(null, '', `#${currentPage.current}`); return;
      }
      dirty.current = false; activatePage(next); window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);
  useEffect(() => {
    const preload = () => {
      void loadExploration();
      void loadWorkbench();
      void loadBulletinBoard();
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload);
      return () => window.cancelIdleCallback(id);
    }
    const timer = globalThis.setTimeout(preload, 80);
    return () => globalThis.clearTimeout(timer);
  }, []);

  return (
    <div className="site-shell">
      <Header page={page} onNavigate={navigate} onLogout={() => {
        if (!allowLeave()) return;
        dirty.current = false; logout();
        if (page === 'profile' || page === 'pick' || page === 'explore' || page === 'workbench') window.location.hash = 'project-plan';
      }} />
      <HomePage hidden={page !== 'project-plan'} onNavigate={navigate} />
      {visited.has('pick') && <PickPage hidden={page !== 'pick'} onNavigate={navigate} />}
      <Suspense fallback={null}>
        {visited.has('explore') && <Exploration hidden={page !== 'explore'} onNavigate={navigate} />}
        {visited.has('workbench') && <Workbench hidden={page !== 'workbench'} onNavigate={navigate} />}
        {visited.has('bulletin-board') && <BulletinBoard hidden={page !== 'bulletin-board'} onNavigate={navigate} />}
      </Suspense>
      {visited.has('profile') && <ProfilePage hidden={page !== 'profile'} onDirtyChange={onDirtyChange} />}
      {loginOpen && <LoginModal />}
    </div>
  );
}
