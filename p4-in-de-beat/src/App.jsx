import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PwaStatus from './pwa/PwaStatus.jsx';

const Landing = lazy(() => import('./landing/Landing.jsx'));
const Studio = lazy(() => import('./studio/Studio.jsx'));
const InstrumentsPage = lazy(() => import('./instruments/InstrumentsPage.jsx'));
const InstrumentPage = lazy(() => import('./instruments/InstrumentPage.jsx'));
const LearnPage = lazy(() => import('./learn/LearnPage.jsx'));
const LessonPage = lazy(() => import('./learn/LessonPage.jsx'));
const TestPage = lazy(() => import('./learn/TestPage.jsx'));
const TrainListPage = lazy(() => import('./train/TrainListPage.jsx'));
const TrainPage = lazy(() => import('./train/TrainPage.jsx'));
const GlossaryPage = lazy(() => import('./learn/GlossaryPage.jsx'));
const BreakdownPage = lazy(() => import('./learn/BreakdownPage.jsx'));
const DJPage = lazy(() => import('./dj/DJPage.jsx'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="boot">P4 IN DE BEAT</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/instruments" element={<InstrumentsPage />} />
          <Route path="/instruments/:id" element={<InstrumentPage />} />
          <Route path="/apprendre" element={<LearnPage />} />
          <Route path="/apprendre/:id" element={<LessonPage />} />
          <Route path="/apprendre/test/:level" element={<TestPage />} />
          <Route path="/apprendre/entrainement" element={<TrainListPage />} />
          <Route path="/apprendre/entrainement/:id" element={<TrainPage />} />
          <Route path="/lexique" element={<GlossaryPage />} />
          <Route path="/dj" element={<DJPage />} />
          <Route path="/decortiquer/:style" element={<BreakdownPage />} />
          <Route path="/decortiquer" element={<BreakdownPage />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </Suspense>
      <PwaStatus />
    </BrowserRouter>
  );
}
