import {StrictMode, lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import { ErrorBoundary } from './ErrorBoundary.tsx';
import './index.css';

// Fix for libraries that expect process to be defined
if (typeof window !== 'undefined' && typeof (window as any).process === 'undefined') {
  (window as any).process = { env: {} };
}

import App from './App.tsx';

console.log("main.tsx loading... Calorie Tracker Core");

const rootElement = document.getElementById('root');

// Watchdog - Detects persistent environment hangs
const startWatchdog = () => {
  setTimeout(() => {
    if (!(window as any).__APP_READY__) {
      console.error("WATCHDOG: Initialization timeout triggered.");
      showPanicUI("The application is taking longer than expected to start. This might be due to a slow network connection. Please try refreshing.");
    }
  }, 60000);
};

// Global error handlers for catastrophic failure
const showPanicUI = (msg: string, error?: any) => {
  const root = document.getElementById('root');
  if (root) {
    const errorDetails = error instanceof Error ? error.stack : (error ? JSON.stringify(error) : 'No additional details available');
    root.innerHTML = `
      <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0f172a; font-family: sans-serif; padding: 20px;">
        <div style="background: white; padding: 40px; border-radius: 40px; box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.5); max-width: 450px; width: 100%; border: 2px solid #f97316;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="background: #fff7ed; width: 80px; height: 80px; border-radius: 24px; display: flex; align-items: center; justify-content: center; color: #f97316; margin: 0 auto 20px; animation: bounce 2s infinite;">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <h2 style="font-size: 28px; font-weight: 800; color: #0f172a; margin-bottom: 8px; letter-spacing: -0.02em;">RECOVERY SESSION</h2>
            <p style="font-size: 15px; color: #64748b; line-height: 1.5;">${msg}</p>
          </div>

          <div style="background: #f8fafc; padding: 20px; border-radius: 24px; margin-bottom: 24px; border: 1px solid #e2e8f0;">
            <p style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; margin-bottom: 10px; letter-spacing: 0.1em;">System Diagnostic</p>
            <pre style="font-size: 10px; color: #f97316; margin: 0; white-space: pre-wrap; word-break: break-all; max-height: 120px; overflow-y: auto; font-family: ui-monospace, monospace;">${errorDetails}</pre>
          </div>

          <div style="display: flex; flex-direction: column; gap: 12px;">
            <button onclick="localStorage.clear(); sessionStorage.clear(); window.location.reload();" style="width: 100%; background: #f97316; color: white; border: none; padding: 18px; border-radius: 20px; font-weight: 800; cursor: pointer; font-size: 16px;">
              FULL RESET
            </button>
            <button onclick="window.location.reload();" style="width: 100%; background: #0f172a; color: white; border: none; padding: 18px; border-radius: 20px; font-weight: 700; cursor: pointer; font-size: 16px;">
              RELOAD
            </button>
          </div>
          <p style="text-align: center; font-size: 10px; color: #94a3b8; margin-top: 24px; font-family: ui-monospace, monospace; font-weight: 600;">CALORIE TRACKER STABLE</p>
        </div>
      </div>
      <style>@keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }</style>
    `;
  }
};

  window.onerror = (message, source, lineno, colno, error) => {
  console.error("GLOBAL ERROR intercepted", { message, source, lineno, colno, error });
  showPanicUI(String(message), error);
};

window.onunhandledrejection = (event) => {
  console.error("Unhandled Promise Rejection", event.reason);
  showPanicUI("The application encountered a background error.", event.reason);
};

if (rootElement) {
  startWatchdog();
  // Pre-React Health Check
  const runHealthCheck = () => {
    try {
      localStorage.setItem('__health_check__', 'ok');
      localStorage.removeItem('__health_check__');
      return true;
    } catch (e) {
      console.warn("LocalStorage health check failed", e);
      return false;
    }
  };

  const isHealthy = runHealthCheck();

  try {
    if (!isHealthy) {
      console.warn("App starting in degraded mode due to storage issues.");
    }
    
    createRoot(rootElement).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
  } catch (error) {
    console.error("Fatal startup error", error);
    showPanicUI("The app failed to initialize. This is usually due to a browser incompatibility or corrupted data.");
  }
}
