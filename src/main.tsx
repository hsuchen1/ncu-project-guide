/**
 * 前端應用程式進入點
 * 依網址參數（`?workspace=live`）或分頁狀態切換「雲端真實 AI 模式（LiveWorkspace）」與「本機體驗模式」，
 * 並以 React.lazy 延遲載入雲端模組，避免影響預設首屏載入速度。
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/noto-sans-tc';
import './styles.css';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import { DemoProvider } from './state/DemoContext';
import { ExplorationProvider } from './state/ExplorationContext';

const LiveWorkspace = React.lazy(() => import('./live/LiveWorkspace'));
const live = new URLSearchParams(location.search).get('workspace') === 'live' || sessionStorage.getItem('ncu.live.active') === '1';
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{live
    ? <React.Suspense fallback={<p role="status">載入工作區…</p>}><LiveWorkspace /></React.Suspense>
    : <AuthProvider><DemoProvider><ExplorationProvider><App /></ExplorationProvider></DemoProvider></AuthProvider>
  }</React.StrictMode>,
);
