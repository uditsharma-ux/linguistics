import React from 'react';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'burgundy';
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'default' }) => {
  const bgClass = variant === 'burgundy' ? 'bg-burgundy text-ivory' : 'bg-gray text-ivory';
  return <span className={`${bgClass} px-md py-xs rounded-sm text-xs font-sans`}>{label}</span>;
};
