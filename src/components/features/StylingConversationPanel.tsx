import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';
import { generateStylingResponse } from '../../services/aiService';
import { HeadingMd, BodyMd, BodySm, Caption } from '../common/Typography';
import { Input } from '../common/Input';
import { Loading } from '../common/Loading';

interface StylingConversationPanelProps {
  onRecommendationsUpdate?: (recommendations: any[]) => void;
}

const QUICK_REQUESTS = [
  'Date night elegance',
  'Business meeting',
  'Casual weekend',
  'Evening event',
  'Work from home',
];

export const StylingConversationPanel: React.FC<StylingConversationPanelProps> = ({
  onRecommendationsUpdate,
}) => {
  const { messages, addMessage, setIsLoading, isLoading } = useStylingStore();
  const [input, setInput] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (customInput?: string) => {
    const textToSubmit = customInput || input;
    if (!textToSubmit.trim()) return;

    addMessage('user', textToSubmit);
    if (!customInput) {
      setInput('');
    }
    setIsLoading(true);

    const response = await generateStylingResponse(textToSubmit);
    addMessage('assistant', response);
    setIsLoading(false);

    // Simulate recommendations update
    onRecommendationsUpdate?.([
      { id: '1', name: 'Recommended Outfit', items: [] },
      { id: '2', name: 'Alternative Style', items: [] },
    ]);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col h-full bg-ivory">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-gray-200 p-8"
      >
        <HeadingMd>Your Personal AI Stylist</HeadingMd>
        <Caption className="mt-2 text-text-secondary">
          Describe your style, occasion, or mood. Upload images for inspiration.
        </Caption>
      </motion.div>

      {/* Messages */}
      <motion.div className="flex-1 overflow-y-auto p-8 space-y-6">
        {messages.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full flex flex-col items-center justify-center text-center"
          >
            <BodyMd className="text-text-secondary mb-8 max-w-sm">
              Tell me about your style, an occasion, or how you want to feel.
              I'll create personalized outfit recommendations.
            </BodyMd>

            <motion.div
              className="space-y-3 w-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <Caption>Quick options:</Caption>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_REQUESTS.map((request, idx) => (
                  <motion.button
                    key={request}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 + idx * 0.05 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = '#58252D';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = '#D1D5DB';
                    }}
                    onClick={() => {
                      handleSubmit(request);
                    }}
                    className="px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm font-medium text-text-primary hover:bg-gray-50 transition cursor-pointer"
                  >
                    {request}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-sm px-5 py-4 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-burgundy text-ivory'
                      : 'bg-white border border-gray-200 text-text-primary'
                  }`}
                >
                  <BodySm className={msg.role === 'user' ? 'text-ivory' : ''}>
                    {msg.content}
                  </BodySm>
                </div>
              </motion.div>
            ))}

            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="bg-white border border-gray-200 px-5 py-4 rounded-lg">
                  <Loading />
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </motion.div>

      {/* Input Section */}
      <motion.div className="border-t border-gray-200 bg-ivory p-8 space-y-4">
        {/* Image Upload Preview */}
        {uploadedImage && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="relative w-20 h-20 rounded-lg overflow-hidden"
          >
            <img
              src={uploadedImage}
              alt="Uploaded"
              className="w-full h-full object-cover"
            />
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setUploadedImage(null)}
              className="absolute -top-2 -right-2 w-6 h-6 bg-burgundy text-ivory rounded-full flex items-center justify-center text-sm"
            >
              ×
            </motion.button>
          </motion.div>
        )}

        {/* Quick Action Buttons */}
        {!input.trim() && messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-wrap gap-2 pb-2 border-b border-gray-200"
          >
            {QUICK_REQUESTS.map((request) => (
              <motion.button
                key={request}
                type="button"
                onClick={() => handleSubmit(request)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-3 py-1 text-xs font-medium text-burgundy border border-burgundy rounded-full hover:bg-burgundy/5 transition"
              >
                {request}
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* Input Controls */}
        <div className="flex gap-3 items-end">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:border-burgundy hover:text-burgundy transition text-lg"
            title="Upload image"
          >
            🖼️
          </motion.button>

          <Input
            value={input}
            onChange={setInput}
            onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSubmit()}
            placeholder="Describe your style, occasion, mood, or upload an image..."
            className="flex-1"
          />

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleSubmit()}
            disabled={!input.trim() || isLoading}
            className="px-6 py-3 bg-burgundy text-ivory rounded-lg font-medium hover:opacity-90 disabled:opacity-50 transition"
          >
            Send
          </motion.button>
        </div>

        <BodySm className="text-text-tertiary text-center">
          🤖 DEMO MODE • AI responses are simulated. Connect your Claude API key for real recommendations.
        </BodySm>
      </motion.div>
    </div>
  );
};
