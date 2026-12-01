import { useCallback, useEffect, useRef, useState } from 'react';
import Header, { type Page } from './components/Header';
import BulletinBoard from './components/BulletinBoard';
import { useAuth } from './auth/AuthContext';
import LoginModal from './auth/LoginModal';
import ProfilePage from './profile/ProfilePage';
import HomePage from './home/HomePage';
import PickPage from './workbench/PickPage';
import Workbench from './workbench/Workbench';
import Exploration from './exploration/Exploration';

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
  const currentPage = useRef(page);
  const dirty = useRef(false);
  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
  const allowLeave = () => !dirty.current || window.confirm('尚有未儲存的變更，確定放棄並離開？');
  const navigate = (nextPage: Page) => {
    if (nextPage === currentPage.current) return;
    if (!allowLeave()) return;
    dirty.current = false;
    currentPage.current = nextPage;
    setPage(nextPage);
    window.location.hash = nextPage;
    window.scrollTo(0, 0);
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
      <Header page={page} onNavigate={navigate} onLogout={() => {
        if (!allowLeave()) return;
        dirty.current = false; logout();
        if (page === 'profile' || page === 'pick' || page === 'explore' || page === 'workbench') window.location.hash = 'project-plan';
      }} />
      <HomePage hidden={page !== 'project-plan'} onNavigate={navigate} />
      <PickPage hidden={page !== 'pick'} onNavigate={navigate} />
      <Exploration hidden={page !== 'explore'} onNavigate={navigate} />
      <Workbench hidden={page !== 'workbench'} onNavigate={navigate} />
      <BulletinBoard hidden={page !== 'bulletin-board'} onNavigate={navigate} />
      <ProfilePage hidden={page !== 'profile'} onDirtyChange={onDirtyChange} />
      {loginOpen && <LoginModal />}
    </div>
  );
}
