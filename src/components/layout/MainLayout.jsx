import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

function PageFallback() {
  return (
    <div
      className="page-loading"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
        opacity: 0.5,
        fontSize: '0.95rem',
      }}
    >
      Loading…
    </div>
  );
}

export default function MainLayout() {
  return (
    <div className="app-layout">
      <Suspense fallback={<PageFallback />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
