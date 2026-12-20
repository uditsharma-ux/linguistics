import React from 'react';
import { motion } from 'framer-motion';

interface WorkspaceLayoutProps {
  conversation: React.ReactNode;
  recommendations: React.ReactNode;
  style?: React.CSSProperties;
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  conversation,
  recommendations,
  style,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      style={style}
      className="h-screen flex"
    >
      {/* Conversation Panel - 55% */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="w-[55%] bg-ivory border-r border-gray-200 flex flex-col overflow-hidden"
      >
        {conversation}
      </motion.div>

      {/* Recommendations Panel - 45% */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="w-[45%] bg-white overflow-y-auto"
      >
        {recommendations}
      </motion.div>
    </motion.div>
  );
};
