import React from 'react';
import { motion } from 'framer-motion';

interface HeaderProps {
  variant?: 'light' | 'dark';
}

export const Header: React.FC<HeaderProps> = ({ variant = 'light' }) => {
  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`w-full px-lg py-md border-b ${
        variant === 'light' ? 'bg-ivory border-text-secondary border-opacity-10' : 'bg-white'
      }`}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <h2 className="font-serif text-2xl text-text-primary">LINGUISTICS</h2>
        <nav className="font-sans text-sm text-text-secondary space-x-lg">
          <a href="/" className="hover:text-text-primary transition-colors">
            Home
          </a>
          <a href="/stylist" className="hover:text-text-primary transition-colors">
            Stylist
          </a>
        </nav>
      </div>
    </motion.header>
  );
};
