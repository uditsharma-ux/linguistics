import { motion } from 'framer-motion';

export const Loading = () => (
  <div className="flex gap-md">
    {[0, 1, 2].map((i) => (
      <motion.div
        key={i}
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.4, delay: i * 0.2, repeat: Infinity }}
        className="w-2 h-2 bg-burgundy rounded-full"
      />
    ))}
  </div>
);
