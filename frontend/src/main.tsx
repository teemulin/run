import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SharedApp } from './SharedApp';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');

createRoot(root).render(
  <StrictMode>
    {document.querySelector(
      'meta[name="run-progress-mode"][content="shared"]',
    ) ? (
      <SharedApp />
    ) : (
      <App />
    )}
  </StrictMode>,
);
