import { Routes, Route } from 'react-router-dom';
import { HomePage } from './components/pages/HomePage';
import { StylistPage } from './components/pages/StylistPage';
import { AtelierPage } from './components/pages/AtelierPage';
import { AIWorkspacePage } from './components/pages/AIWorkspacePage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/stylist" element={<StylistPage />} />
      <Route path="/atelier" element={<AtelierPage />} />
      <Route path="/workspace" element={<AIWorkspacePage />} />
    </Routes>
  );
}
