import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';
import { generateStylingResponse } from '../../services/aiService';
import { AIPromptComposer } from './AIPromptComposer';
import { Loading } from '../common/Loading';
import { Card } from '../common/Card';

export const FloatingChatBot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { messages, addMessage, setIsLoading, isLoading } = useStylingStore();
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (prompt: string) => {
    addMessage('user', prompt);
    setIsLoading(true);
    const response = await generateStylingResponse(prompt);
    addMessage('assistant', response);
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-0 right-0 z-40 md:bottom-8 md:right-8">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute bottom-20 md:bottom-24 right-0 md:right-0 bg-white rounded-lg shadow-2xl border border-gray-200 w-full md:w-96 h-96 md:h-[500px] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <motion.div
              className="bg-burgundy text-ivory p-4 flex items-center justify-between"
              layoutId="chat-header"
            >
              <div>
                <h3 className="font-serif text-lg">AI Stylist</h3>
                <p className="text-xs opacity-80">Your personal fashion guide</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(false)}
                className="text-ivory hover:opacity-80 font-bold text-xl"
              >
                ×
              </motion.button>
            </motion.div>

            {/* Messages Container */}
            <motion.div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory">
              {messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex items-center justify-center text-center"
                >
                  <div>
                    <p className="font-serif text-sm text-text-primary mb-1">
                      Hi! 👋
                    </p>
                    <p className="text-xs text-text-secondary">
                      Ask me for styling advice or tell me about an occasion.
                    </p>
                  </div>
                </motion.div>
              ) : (
                messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs px-3 py-2 rounded-lg ${
                        msg.role === 'user'
                          ? 'bg-burgundy text-ivory'
                          : 'bg-white border border-text-secondary border-opacity-20'
                      }`}
                    >
                      <p className="font-sans text-xs md:text-sm leading-relaxed">
                        {msg.content}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <Card className="bg-white p-2">
                    <Loading />
                  </Card>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </motion.div>

            {/* Input Section */}
            <motion.div className="border-t border-text-secondary border-opacity-20 bg-ivory p-3">
              <AIPromptComposer onSubmit={handleSubmit} isCompact={true} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-16 h-16 md:w-14 md:h-14 rounded-full bg-burgundy text-ivory shadow-2xl flex items-center justify-center font-serif text-2xl hover:shadow-lg transition-shadow"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ opacity: 0, rotate: -90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: 90 }}
              transition={{ duration: 0.2 }}
            >
              ✕
            </motion.div>
          ) : (
            <motion.div
              key="open"
              initial={{ opacity: 0, rotate: 90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: -90 }}
              transition={{ duration: 0.2 }}
            >
              💬
            </motion.div>
          )}
        </AnimatePresence>

        {/* Unread indicator */}
        {messages.length > 0 && !isOpen && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-5 h-5 bg-gold rounded-full flex items-center justify-center text-xs font-bold text-burgundy"
          >
            {messages.filter((m) => m.role === 'assistant').length}
          </motion.div>
        )}
      </motion.button>
    </div>
  );
};
