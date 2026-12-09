import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

const Landing = lazy(() => import('./landing/Landing.jsx'));
const Studio = lazy(() => import('./studio/Studio.jsx'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="boot">P4 IN DE BEAT</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
