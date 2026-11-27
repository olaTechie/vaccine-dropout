import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Shell from './components/layout/Shell.jsx';
import Story from './routes/Story.jsx';

// The explorer carries the charts library; load it only when opened.
const Explorer = lazy(() => import('./routes/Explorer.jsx'));

export function Loader({ label = 'page' }) {
  return (
    <div className="min-h-[50vh] flex items-center justify-center px-6 text-muted">
      <div role="status" aria-live="polite" className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm">
        Loading {label}...
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Shell><Story /></Shell>} />
      <Route
        path="/explorer"
        element={<Shell><Suspense fallback={<Loader label="results explorer" />}><Explorer /></Suspense></Shell>}
      />
      {/* Links from the earlier version of the site */}
      <Route path="/story" element={<Navigate to="/" replace />} />
      <Route path="/story/transcript" element={<Navigate to="/" replace />} />
      <Route path="/policy" element={<Navigate to="/explorer?tab=economics" replace />} />
      <Route path="/simulation" element={<Navigate to="/explorer?tab=simulation" replace />} />
      <Route path="/explorer/methods" element={<Navigate to="/explorer?tab=methods" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
