import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { BoothPage } from './pages/BoothPage';
import { SharePage } from './pages/SharePage';
import { ThemeAudio } from './components/ThemeAudio';

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ThemeAudio />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/booth" element={<BoothPage />} />
        <Route path="/strip" element={<SharePage />} />
        <Route path="/strip/:id" element={<SharePage />} />
        <Route path="/sample" element={<SharePage isSample />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
