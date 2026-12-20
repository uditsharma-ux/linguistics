import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`bg-white border border-gray border-opacity-20 rounded-sm p-lg ${className}`}>
    {children}
  </div>
);
