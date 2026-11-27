import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/noto-sans-tc';
import './styles.css';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import { DemoProvider } from './state/DemoContext';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><AuthProvider><DemoProvider><App /></DemoProvider></AuthProvider></React.StrictMode>,
);
