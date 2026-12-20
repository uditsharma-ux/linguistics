import React from 'react';

interface InputProps {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onKeyPress?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  className?: string;
  id?: string;
  'aria-label'?: string;
}

export const Input: React.FC<InputProps> = ({
  placeholder,
  value,
  onChange,
  onKeyPress,
  className = '',
  id,
  'aria-label': ariaLabel,
}) => (
  <input
    id={id}
    aria-label={ariaLabel}
    type="text"
    placeholder={placeholder}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    onKeyPress={onKeyPress}
    className={`w-full px-md py-md bg-transparent border border-text-secondary rounded-sm focus:outline-none focus:border-burgundy transition-colors ${className}`}
  />
);
