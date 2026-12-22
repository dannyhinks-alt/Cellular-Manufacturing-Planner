import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ErrorBoundary } from './ErrorBoundary';

const FALLBACK_HTML = `
  <div style="display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif;background:#fff;">
    <div style="max-width:28rem;text-align:center;border:1px solid #e2e8f0;border-radius:16px;padding:24px;">
      <h1 style="font-size:15px;font-weight:600;color:#0f172a;margin:0 0 8px;">Cellular Manufacturing Planner couldn't start</h1>
      <p style="font-size:12.5px;line-height:1.5;color:#475569;margin:0 0 16px;">
        This browser could not load the application. Your saved cell study is untouched.
      </p>
      <button onclick="window.location.reload()" style="height:36px;padding:0 16px;border:0;border-radius:8px;background:#0f172a;color:#fff;font-size:12.5px;cursor:pointer;">
        Reload
      </button>
    </div>
  </div>`;

/** Plain-DOM fallback for failures the React tree can never catch: a missing
 * #root element, or createRoot/render itself throwing before React takes over. */
function showFallback(message: string): void {
  // eslint-disable-next-line no-console
  console.error('Cellular-Manufacturing-Planner failed to start:', message);
  const target = document.body ?? document.documentElement;
  target.innerHTML = FALLBACK_HTML;
}

/** Mount once the DOM exists. A `type="module"` script is deferred by the
 * spec and only ever runs once parsing is done, but the offline build's
 * classic script is not — it can execute while `<body>` (and `#root`) is
 * still being parsed, so this always waits for that explicitly. */
function mount(): void {
  try {
    const el = document.getElementById('root');
    if (!el) throw new Error('#root element is missing from the page.');
    createRoot(el).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
  } catch (err) {
    showFallback(err instanceof Error ? err.message : String(err));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, { once: true });
} else {
  mount();
}
