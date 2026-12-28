import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/global.css';
import { App } from '@/App';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { installGlobalErrorHandlers } from '@/utils/errorReporter';

installGlobalErrorHandlers();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
