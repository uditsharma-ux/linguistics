import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HomePage } from './components/pages/HomePage';
import { StudioPage } from './components/studio/StudioPage';
import { Header } from './components/layout/Header';
import { NotFoundPage } from './components/pages/NotFoundPage';
import { PageTransition } from './components/common/PageTransition';

/** Reset scroll to the top whenever the route changes. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    // reducedMotion="user": Framer Motion drops transform/layout animation when the OS asks for it.
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <Header />
      <PageTransition key={pathname}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/atelier" element={<StudioPage />} />
        <Route path="/stylist" element={<Navigate to="/atelier" replace />} />
        <Route path="/workspace" element={<Navigate to="/atelier" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </PageTransition>
    </MotionConfig>
  );
}
