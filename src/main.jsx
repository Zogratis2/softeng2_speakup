// main.jsx or index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './pages/ErrorBoundary/ErrorBoundary';
import './index.css';
import { TranslationProvider } from './contexts/TranslationContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <TranslationProvider>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </TranslationProvider>
  </React.StrictMode>
);