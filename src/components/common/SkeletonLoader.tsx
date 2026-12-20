import React from 'react';
import { motion } from 'framer-motion';

interface SkeletonLoaderProps {
  width?: string;
  height?: string;
  variant?: 'text' | 'circle' | 'rect';
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width = '100%',
  height = '20px',
  variant = 'rect',
  className = '',
}) => {
  const shapeClass =
    variant === 'circle'
      ? 'rounded-full'
      : variant === 'rect'
        ? 'rounded-lg'
        : 'rounded';

  return (
    <motion.div
      animate={{
        backgroundPosition: ['0% 0%', '100% 0%'],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: 'linear',
      }}
      style={{
        width,
        height,
        backgroundImage:
          'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
        backgroundSize: '200% 100%',
      }}
      className={`${shapeClass} ${className}`}
    />
  );
};

export const OutfitCardSkeleton: React.FC = () => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    className="border border-gray-200 rounded-lg p-6"
  >
    <SkeletonLoader height="24px" className="mb-6" />

    <div className="grid grid-cols-2 gap-4 mb-6">
      {[1, 2, 3, 4].map((i) => (
        <SkeletonLoader key={i} height="120px" />
      ))}
    </div>

    <div className="flex gap-3 mb-6">
      <SkeletonLoader height="40px" className="flex-1" />
      <SkeletonLoader height="40px" className="flex-1" />
    </div>

    <div className="p-4 bg-gray-50 rounded-lg">
      <SkeletonLoader height="16px" className="mb-3" />
      <SkeletonLoader height="16px" width="80%" />
    </div>
  </motion.div>
);

export const RecommendationsSkeleton: React.FC = () => (
  <div className="space-y-6">
    <SkeletonLoader height="32px" width="60%" />
    <SkeletonLoader height="14px" width="80%" />

    <div className="space-y-6 mt-8">
      {[1, 2].map((i) => (
        <OutfitCardSkeleton key={i} />
      ))}
    </div>
  </div>
);
