import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../common/Button';
import { Input } from '../common/Input';

const EXAMPLE_PROMPTS = [
  'Style me for a dinner date',
  'Build an old-money aesthetic outfit',
  'Find outfits that complement my wardrobe',
  'Help me style this jacket',
];

interface AIPromptComposerProps {
  onSubmit?: (prompt: string) => void;
  isCompact?: boolean;
}

export const AIPromptComposer: React.FC<AIPromptComposerProps> = ({ onSubmit, isCompact = false }) => {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = () => {
    if (prompt.trim()) {
      onSubmit?.(prompt);
      setPrompt('');
    }
  };

  const handleExampleClick = (example: string) => {
    setPrompt(example);
  };

  if (isCompact) {
    return (
      <div className="flex gap-2">
        <Input
          id="style-prompt"
          placeholder="Ask me..."
          value={prompt}
          onChange={setPrompt}
          className="flex-1 !text-xs !px-2 !py-1"
        />
        <Button
          variant="primary"
          onClick={handleSubmit}
          className="!px-3 !py-1 !text-xs"
        >
          Send
        </Button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="w-full space-y-lg"
    >
      <div className="space-y-md">
        <label htmlFor="style-prompt" className="font-sans text-sm text-text-secondary uppercase tracking-wide">
          Describe your style
        </label>
        <div className="flex gap-md">
          <Input
            id="style-prompt"
            placeholder="Style me for..."
            value={prompt}
            onChange={setPrompt}
            className="flex-1"
          />
          <Button variant="primary" onClick={handleSubmit}>
            Send
          </Button>
        </div>
      </div>

      <div className="space-y-md">
        <p className="font-sans text-xs text-text-secondary uppercase tracking-wide">
          Try these prompts
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {EXAMPLE_PROMPTS.map((example) => (
            <motion.button
              key={example}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleExampleClick(example)}
              className="text-left p-md border border-text-secondary border-opacity-30 rounded-sm hover:border-burgundy hover:bg-opacity-5 transition-all"
            >
              <p className="font-sans text-sm text-text-primary">{example}</p>
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
