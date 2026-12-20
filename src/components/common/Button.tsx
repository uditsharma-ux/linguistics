import React from 'react';
import { motion } from 'framer-motion';

interface ButtonProps {
  variant?: 'primary' | 'secondary';
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  children,
  onClick,
  disabled,
  className = '',
}) => {
  const baseClass = 'px-lg py-md rounded-sm font-sans font-medium transition-all';
  const variantClass = variant === 'primary'
    ? 'bg-burgundy text-ivory hover:bg-opacity-90'
    : 'bg-transparent border border-text-primary text-text-primary hover:bg-text-primary hover:text-ivory';

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`${baseClass} ${variantClass} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </motion.button>
  );
};
