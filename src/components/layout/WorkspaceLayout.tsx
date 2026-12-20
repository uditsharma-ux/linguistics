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
      className="h-screen flex flex-col lg:flex-row"
    >
      {/* Conversation Panel - 55% on desktop, full on mobile */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="w-full lg:w-[55%] bg-ivory border-r-0 lg:border-r border-gray-200 border-b lg:border-b-0 flex flex-col overflow-hidden min-h-[50vh] lg:min-h-screen"
      >
        {conversation}
      </motion.div>

      {/* Recommendations Panel - 45% on desktop, full on mobile */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="w-full lg:w-[45%] bg-white overflow-y-auto min-h-[50vh] lg:min-h-screen"
      >
        {recommendations}
      </motion.div>
    </motion.div>
  );
};
