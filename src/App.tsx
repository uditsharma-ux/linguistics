import { Routes, Route } from 'react-router-dom';
import { HomePage } from './components/pages/HomePage';
import { StylistPage } from './components/pages/StylistPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/stylist" element={<StylistPage />} />
    </Routes>
  );
}
