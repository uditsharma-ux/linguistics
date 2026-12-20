import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HeroSection } from '../features/HeroSection';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="bg-ivory min-h-screen">
      <HeroSection onGetStarted={() => navigate('/stylist')} />
    </div>
  );
};
