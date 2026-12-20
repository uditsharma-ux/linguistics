import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';
import { generateStylingResponse } from '../../services/aiService';
import { AIPromptComposer } from './AIPromptComposer';
import { Loading } from '../common/Loading';
import { Card } from '../common/Card';

export const ConversationalChat: React.FC = () => {
  const { messages, addMessage, setIsLoading, isLoading } = useStylingStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (prompt: string) => {
    // Add user message
    addMessage('user', prompt);
    setIsLoading(true);

    // Generate AI response
    const response = await generateStylingResponse(prompt);
    addMessage('assistant', response);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-screen bg-ivory">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-md md:p-2xl space-y-md md:space-y-lg">
        <AnimatePresence mode="popLayout">
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full flex items-center justify-center"
            >
              <div className="text-center space-y-md">
                <p className="font-serif text-3xl text-text-primary">Start a conversation</p>
                <p className="font-sans text-text-secondary">
                  Describe an outfit or occasion, and I'll help you style it.
                </p>
              </div>
            </motion.div>
          ) : (
            messages.map((msg, idx) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.1 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <Card
                  className={`max-w-sm md:max-w-lg ${
                    msg.role === 'user'
                      ? 'bg-burgundy text-ivory'
                      : 'bg-white border-text-secondary border-opacity-20'
                  }`}
                >
                  <p className="font-sans text-sm md:text-base leading-relaxed">{msg.content}</p>
                </Card>
              </motion.div>
            ))
          )}

          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-start"
            >
              <Card className="bg-white">
                <Loading />
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Input Section */}
      <div className="border-t border-text-secondary border-opacity-20 bg-ivory p-lg md:p-2xl">
        <div className="max-w-4xl mx-auto">
          <AIPromptComposer onSubmit={handleSubmit} />
        </div>
      </div>
    </div>
  );
};
